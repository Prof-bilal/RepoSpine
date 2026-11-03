# Real-repository agent benchmark

## Goal evaluation extension (in progress)

The separate `lib/goal-evaluation.mjs` reuses the repair/comprehension scorers for
four named conditions: `baseline`, `plan`, `goal-contract`, and
`adaptive-verification`. It reports independent oracle satisfaction, false agent
completion claims, false SATISFIED verdicts, regression failures, scope violations,
unresolved intent counts, measured verification milliseconds and observed handoff
success. False-admission rates use positive claims with known oracle results as
their denominator. Missing observations remain null with explicit unknown counts.
Rows marked `fixture` and `live` are never pooled. Unknown oracle results cannot
establish either a false admission or a successful one.

Use `node experiments/real-repo-benchmark/goal-analyze.mjs --input measured-runs.json`
to analyze a JSON array. Each row supplies `runId`, `condition`, `evidenceKind`,
`completionClaim` (boolean or null), `agentOk`, the existing task definition,
`changed`, `verifyResults`, and `regressionResults`. Optional `goalStatus`,
`intentDebtCount`, and `handoffSuccess` provide goal-specific observations. Every
command measurement supplies `exitCode` and optionally measured `durationMs`.
The adapter must bind these observations to the actual run; this analyzer does
not authenticate externally supplied results or execute agents.

Run `node --test --test-isolation=none experiments/real-repo-benchmark/goal-evaluation.test.mjs`
for adversarial measurement tests. These scripted fixtures check reporting logic;
they are not agent trajectories or evidence of improvement. The legacy two-arm
collector below remains operational. `--condition goals` now selects the four
arms in the existing collector, writing independent measurements to
`goal-report.json` after grading (and rebuilding it during `--analyze`). Use a new
output directory; legacy attempts cannot serve as goal-study resume records.
The existing `report.md` is the legacy two-arm view; use `goal-report.json` for
goal comparisons.

All goal-study arms request an explicit `GOAL_COMPLETION` marker; a missing or
unknown marker stays unmeasured. Each uses the same OpenCode executable/model
protocol and pinned task. Plan adds planning instructions. Goal-contract adopts
a public-brief draft; adaptive-verification additionally executes declared public
checks and may request one repair follow-up within the remaining agent timeout.
Only the independent grader receives hidden patches and gold evidence. Each
attempt starts with fresh proof state in its disposable worktree.

The current contract adapter uses `lib/goal-criteria.mjs`: three curated public
criteria for each of the 12 pinned tasks, including preservation and read-only
requirements. It records behavioral intent as review-only, excludes test
modifications for repairs, and keeps public checks in a separate SHOULD outcome.
It cannot establish semantic satisfaction: model
output and passing public checks do not promote that intent to verified behavior.
Matched live results and executable behavioral predicates remain open.
Add `--handoff-trial` to a goal study to continue each arm in a new agent session
within the remaining timeout. Goal arms export/rebind intent, verify that imported
evidence and adoption are absent, then explicitly re-adopt locally for the recipient.
The recipient receives original task/scope plus a bounded, untrusted prior summary.
Only the final recipient answer is graded; prior answers cannot inflate recall.
`handoffSuccess` requires successful delivery plus independent final grading and
scope checks. Unattempted trials stay unknown. Resume rejects changing the trial
policy. This tests new sessions using the same pinned agent/model, not arbitrary
cross-vendor live interoperability. Fixture collector checks use an injected transport and the
real built SDK; run `node --test --test-isolation=none experiments/real-repo-benchmark/goal-collector.test.mjs`.

Live evaluation rows must include `model`, a 40-character `baseCommit`, and a
positive integer `repetition`. The analyzer rejects pooling different live models
or different revisions of the same task. This guards identity, not statistical
adequacy; report missing conditions/repetitions and do not infer improvement from
an unmatched or tiny pilot.

`protocolHash` fingerprints collector, curated criteria, scoring/analysis helpers,
driver and built SDK. Live rows require this hash and the declared timeout. Resume
compares the locked dataset/model/tool version/budget/timeout/handoff policy/hash
before replacing the lock. Duplicate task-condition-repetition cells are rejected;
`comparisonCoverage` lists missing arms and `matchedComparisons` counts complete
four-arm task/repetition cells. None of these checks turns an incomplete study into
quality evidence.

The goal oracle treats forbidden agent test edits as scope violations even if
unchanged hidden checks pass. `verificationMs` measures independent grader checks;
`controllerVerificationMs` separately measures host verification overhead in the
adaptive arm (zero for conditions that do not perform those checks, unknown after
an incomplete controller run). Do not compare only grader time when estimating
the total evaluation cost.

This is an **opt-in, directional experiment**, not a product feature, a CI gate,
or a claim that CodeAtlas improves agents in general. It compares one OpenCode
agent working from a task brief (`baseline`) with the same agent, model, task,
revision, permissions, and timeout working from a CodeAtlas WorkPacket
(`codeatlas`).

The experiment lives entirely under `experiments/real-repo-benchmark/`. It adds
no package, port, CLI command, server, or SDK export. The former benchmark
subsystem remains removed (ADR-023); this experiment consumes the public SDK and
the installed OpenCode CLI instead. See
[ADR-030](../../docs/decisions/ADR-030-real-repository-agent-benchmark.md).

## What it measures

- **Repair:** six tasks derived from merged pull requests in `sindresorhus/ky`,
  `pmndrs/zustand`, and `unjs/ofetch`. Every hidden-test patch must fail on the
  base commit and pass after the source gold patch. An agent attempt counts as
  solved only if the same hidden tests and the task’s curated regression command
  pass.
- **Repository comprehension:** six questions over the same repositories.
  Answers are scored by deterministic recall of declared gold file paths and
  symbols, and the worktree must remain read-only. There is no LLM judge.

The pilot is 3 repositories × 4 tasks × 2 conditions × 2 repetitions = 48 runs.

## Requirements

- Node.js `>=22.13.0` (the repository engine floor; `node:sqlite` is used by
  the SDK).
- `pnpm` and Corepack.
- An installed `opencode` CLI with the pinned model available:
  `opencode/deepseek-v4.1-flash-free`.
- Network access for the first clone/package install and for the agent model.
- A built SDK (`pnpm build` at the repository root) for the `codeatlas`
  condition.
- Enough disk for disposable worktrees and `node_modules`. The worktree and
  package caches are ignored by Git.

Repository setup commands come from the pinned manifest and run inside the
disposable worktree. They are ordinary package-manager installs from the pinned
commit; treat them as third-party build code. The agent is isolated in a
worktree but is **not sandboxed**, and it may use the network if the local
OpenCode configuration allows it. See `docs/reference/SECURITY.md`.

## Dataset

| Repository | License | Repair tasks | Comprehension tasks |
| --- | --- | --- | --- |
| [`sindresorhus/ky`](https://github.com/sindresorhus/ky) | MIT | `ky-progress-empty-bodies`, `ky-replace-signal` | `ky-options-hooks-comprehension`, `ky-timeout-retry-comprehension` |
| [`pmndrs/zustand`](https://github.com/pmndrs/zustand) | MIT | `zustand-devtools-persist-actions`, `zustand-clearstorage-hydration-race` | `zustand-persist-hydration-comprehension`, `zustand-devtools-comprehension` |
| [`unjs/ofetch`](https://github.com/unjs/ofetch) | MIT | `ofetch-form-urlencoded-body`, `ofetch-headers-after-onrequest` | `ofetch-pipeline-comprehension`, `ofetch-retry-abort-comprehension` |

Every task records its base commit, brief, scope paths, and grading evidence in
`manifest.json`. Repair tasks also record the hidden-test and gold patches under
`patches/`. The dataset is hashed for every report.

Repair tasks are derived from merged upstream changes: ky
[#881](https://github.com/sindresorhus/ky/pull/881) and
[#880](https://github.com/sindresorhus/ky/pull/880); zustand
[#3592](https://github.com/pmndrs/zustand/pull/3592) and
[#3555](https://github.com/pmndrs/zustand/pull/3555); ofetch
[#482](https://github.com/unjs/ofetch/pull/482) and
[#524](https://github.com/unjs/ofetch/pull/524). The hidden-test patch captures
the upstream test change, and the gold patch captures the non-test source
change, both rebased onto the pinned base commit.

## Usage

From the repository root:

```bash
pnpm build

# 1. Verify that every repair task fails on base and passes with gold, and that
#    every comprehension task's gold paths/symbols exist at its revision.
node experiments/real-repo-benchmark/run.mjs --validate

# 2. Run the 48-run pilot. The output directory is ignored by Git.
node experiments/real-repo-benchmark/run.mjs --run \
  --model opencode/deepseek-v4.1-flash-free \
  --repetitions 2 \
  --validation experiments/real-repo-benchmark/.work/validation-final/validation.json

# 3. Rebuild the report from existing results without running agents.
node experiments/real-repo-benchmark/run.mjs --analyze
```

Useful options:

```text
--task <ids>       comma-separated task ids
--repo <id>        ky, zustand, or ofetch
--family <name>    repair or comprehension
--condition <name> baseline, codeatlas, or both
--repetitions <n>  1–5
--out <dir>        artifacts (default: results/latest)
--cache <dir>      bare clones and package cache (default: .cache)
--resume           reuse completed keys from results.jsonl
--skip-setup       assume node_modules is already installed
--keep-worktrees   keep run worktrees for inspection
```

The runner refuses a model other than the pinned one. Worktrees are created
under the output directory; package installs use `--ignore-workspace` because
the worktrees are nested inside this pnpm workspace.

A provider quota, authentication, or rate-limit error is **not** recorded as an
unsolved attempt. The runner stops immediately, writes `agent-unavailable.json`
with the provider error and retry time, and leaves the completed results intact.
After the provider is available again, rerun the same command with `--resume`.

## Artifacts

A run writes:

- `validation.json` — per-task base/gold validation status and details.
- `manifest.lock.json` — model, dataset hash, OpenCode version, repetitions,
  budget, timeout, and pinned task revisions.
- `results.jsonl` — one JSON record per run (agent output capped, patch, tests,
  score, packet metrics, duration).
- `logs/<run-id>.log` and optional `<run-id>.patch` — human-readable evidence.
- `report.json` and `report.md` — paired summaries and limitations.

`results/latest/` is ignored. To publish a pilot, copy its report, validation,
and manifest lock into a timestamped directory under `results/`.

## Conditions

- **baseline:**
  `opencode run <brief> --model <pinned> --format json --auto`.
- **codeatlas:** index the worktree with the public SDK, then call
  `buildWorkPacket()` with the same brief, scope paths, token budget, and
  freshness policy, and launch OpenCode through
  `createContextIntegration()`/`SessionPort` with `deliveryMode: "workPacket"`.
  The same model, format, and auto-approval flags are used.

The CodeAtlas condition records WorkPacket id, budget, evidence/deferred counts,
freshness state, index time, and packet time. If the index is stale for any
indexed source file (changed, added, or deleted), the run fails closed. The
freshness probe has a known limitation: files the indexer does not admit (for
example `package.json` or README files) appear as additions. The benchmark
accepts that stale state only when no indexed source file changed; the report
records `freshnessAccepted` and the raw freshness state.

## Scoring

- **Repair solved:** the hidden-test patch applies, all verify commands exit 0,
  all curated regression commands exit 0, and the agent process exited cleanly.
- **Comprehension solved:** the answer includes every gold path and symbol
  (after normalization) and the worktree has no changes.
- **Diagnostics:** gold-file recall, scope violations, touched test files,
  evidence recall, durations, and packet size are reported but do not replace
  the solved definition.

Paired deltas are CodeAtlas minus baseline for the same task and repetition.
Confidence intervals are deterministic bootstrap intervals; solve-rate intervals
are Wilson intervals. At 48 runs these are descriptive, not significance tests.

## Validation status

The manifest was validated on 2026-10-29: **12/12 tasks valid** (6 repair tasks
failed on base and passed with gold; 6 comprehension tasks had all gold paths and
symbols at their pinned revisions). See `validation.json` in the published pilot
directory.

## Known limitations

- One model, one agent CLI, three small TypeScript repositories, two
  repetitions. No generalization claim is possible.
- Hidden tests measure the behavior encoded by the original merged change, not
  complete semantic correctness.
- Comprehension evidence recall can be gamed by listing names; it is not proof
  of understanding.
- Upstream lockfile drift and repository setup scripts can break tasks; pinned
  commits and cached bare clones make this visible but do not eliminate it.
- OpenCode did not expose provider token accounting on this path. The report
  records packet size and any session token usage the session layer exposes.
- The built SDK must be rebuilt after product changes that affect the indexing
  or context-integration path.

## Relationship to the removed benchmark

This experiment does **not** restore `@prof-bilal/atlas-benchmark`,
`BenchmarkPort`, `apps/server`, `atlas benchmark`, the old corpus, or its CI
gates. It is a script plus pinned data. Reintroducing a product benchmark
subsystem still requires superseding ADR-023.
