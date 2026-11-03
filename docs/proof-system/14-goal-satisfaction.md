# Goal satisfaction layer — implementation and release evidence

## Goal product follow-through (experimental)

`atlas goal` is an alias of `atlas prove`. Use
`atlas goal goals <changeId> --human` (also `status` or `check`) for a readable
cockpit showing the observed revision, independent test/proof/goal statuses,
criterion adequacy, blockers, blindspots and the proof planner's suggested
verification actions. JSON remains the default. The SDK exposes `cockpit(id)`
and `renderGoalCockpit()`; rendering establishes no evidence and executes no
verification. Suggestions linked only to supported criteria are filtered out.

`atlas goal next-action <changeId>` returns the observed revision, suggested
actions and blockers as JSON, without executing them. `atlas goal diff <changeId>`
compares the previous retained adopted goal contract with the current one;
`--from-version <n>` selects a retained version explicitly. With no prior
contract, all current fields are additions. A missing requested version is an
error. The SDK exposes `goalDiff(id, fromVersion?)`. Diffs report field values
including adoption metadata and ordered arrays; they do not infer semantic
equivalence or intent weakening. Drafts are excluded until adopted. Session
history retains at most eight prior goal contracts, so arbitrary historical
versions may be unavailable.

### Goal context in agent packets

`buildWorkPacket(context, request, proof?)` accepts an optional host proof port.
When both `request.changeId` and the port are present, it observes that session
and embeds `goalContext: { revision, evaluation }`. This includes the adopted
contract (or null), criteria, blockers, intent debt, coverage and limitations.
The control plane supplies its configured proof port for initial and failure
follow-up packets. Missing or mismatched sessions reject construction. Goal
context passes sensitive-content and size checks, participates in packet identity,
and counts toward the complete rendered token budget. Oversized metadata fails
explicitly rather than silently dropping goal criteria. This snapshot supplies
agent context; completion still requires current proof evaluation.

The existing read-only MCP WorkPacket tool does not open proof state implicitly.
Callers without a host proof port retain the existing packet behavior. This slice
passed 25 control-plane/WorkPacket MCP tests, including budget, blocker and session
identity checks. The launch adapter accepts a host `goalProof` observer and
rebuilds delivered packets with goal context, including during direct launch
and handoff. A control-plane integration test asserts the actual session prompt
contains the evaluation, beyond checking the returned packet.

`ControlRunInput.requireGoal: true` requires both proof completion and
`goalStatus === "SATISFIED"` before emitting a completed task event. It requires
a configured proof port. The policy is persisted as `control.requireGoal` on the
existing task ledger. Subsequent resumes inherit it, including after switching
providers; explicitly supplying false on a goal-gated task is rejected. New tasks
without the policy retain proof-only admission. The optional field is validated
when loading v2 control records and survives event compaction. WorkPackets and
handoff text expose the effective policy to the receiving agent.
Tests exercise proven obligations with passing commands but unknown goal status,
which blocks with the flag and on resumed runs, while a new task under the legacy
policy completes. Cooperating action preflight and portable handoff are described
below; this control plane does not intercept arbitrary external-agent filesystem writes.

### Observed goal regression events

`ProofSDK.watch({ onGoalRegression })` observes the current sessions at startup
and compares subsequent evaluations after source/Git changes. A transition from
`SATISFIED` to another goal state emits a `GoalRegressionEvent` with change ID,
last observed satisfied revision, new revision, goal status, blockers and changed
artifacts. `atlas goal watch` writes these as JSON records with
`kind: "goal-regression"`; ordinary change records also include goal status.

This event means satisfaction is no longer supported. A source edit generally
stales evidence and yields `UNDETERMINED`; the watcher does not execute verification
or claim a behavioral failure. Repeated changes while already unsatisfied or
unknown do not emit duplicate regression events. Startup also checks retained
satisfied receipts for the current contract version and emits an event when the
current evaluation has regressed. Across watcher restarts, deduplicate repeated
startup notifications by change ID, satisfied revision and observed revision.
Existing proof history continues recording observations.

### Receipt schema and CI admission

`atlas goal schema` emits JSON Schema draft 2020-12 for goal receipt policy v1,
without opening a repository or proof store. The same schema ships as
`GOAL_RECEIPT_SCHEMA` through the SDK. It requires all current receipt fields and
validates nested evidence summaries, coverage counts, blockers, enum states and
proof levels. Additive properties are accepted for compatibility. Schema validation
only establishes shape; it grants no authority to an imported completion claim.

`atlas goal gate <changeId> --repo <path>` observes current repository state,
emits a newly evaluated receipt, and exits 1 unless proof completion is `proven`
and goal status is `SATISFIED`. It executes no verification actions. An unavailable
session or an observation error also exits unsuccessfully. CI must create/import,
locally adopt, and verify its session first; portable imports discard verdicts.
Redirect stdout to an artifact outside the scanned repository so artifact creation
does not invalidate the evidence being checked. The implemented optional workflow
and PR receipt formatting are described below.

Receipt lifecycle tests compile the schema with Ajv 8 in strict 2020-12 mode and
validate a real SDK receipt, then reject malformed nested summaries, unsupported
policy versions and invalid statuses. Ajv is a test-only root development
dependency, promoted from the existing 8.20.0 lockfile entry (MIT); it adds no
runtime dependency or new resolved package. Standard-library and existing manual
validators do not validate draft 2020-12 independently. The established validator
avoids a second custom validation engine and is confined to offline tests.

### Proposed action checks and criterion queries

`ProofSDK.checkAction(changeId, paths, expectedRevision?)` observes the repository
and returns the revision, a status, reasons and criterion IDs for each proposed
path. `atlas goal action <id> --input action.json` accepts
`{"paths":["src/example.ts"],"expectedRevision":"<observed revision>"}` and
exits 1 unless the result is `allowed`.

All proposed scopes must fit both the session's and adopted contract's boundaries
and explicit authorization. Non-goal overlaps deny the action. Preserved-contract
paths or missing criterion links require review. Missing intent, incomplete
observation or an expected-revision mismatch produces `unavailable`. Paths pass
the SDK's safety filter before projection; the query executes no action.

Criterion links are inferred from overlap with linked obligation scopes and show
potential relevance. They do not prove the proposed edit serves that criterion.
Forbidden behavior and preserve obligations still need post-edit verification.
This API is a preflight hook for cooperating agents; it does not intercept external
CLI filesystem writes.

`ControlRunInput.proposedPaths` enables automatic preflight immediately before
controlled launch, using the linked proof session and optional `expectedRevision`
(otherwise the packet's observed revision). Denied/unavailable results block
launch. Review-required paths need caller `approved: true`; approval cannot
override a denied boundary or non-goal violation. `ControlRunResult.actionCheck`
exposes the decision and criterion links. Declared edit paths are distinct from
readable context scope. Runs without proposed paths retain their existing behavior.

`atlas goal receipt <id> --markdown` and `atlas goal gate <id> --markdown`
render a PR review artifact with independent statuses, revision binding, criterion
counts, blockers, changed files and limitations. The gate retains its failure exit
semantics in Markdown mode. Redirect output to an artifact path outside the scanned
repository. No PR comment is posted automatically. Repository-derived text is
escaped to prevent injected HTML, links and headings. The SDK exports
`renderGoalReceipt(receipt)` for integrations.

### Durable satisfied baseline

`ProofSDK.goalBaseline(id)` and `atlas goal baseline <id>` select the latest
retained local receipt with proof completion `proven` and goal status `SATISFIED`
for the currently adopted contract version. The result binds the receipt ID and
satisfied revision to the current observed revision and goal status. `regressed`
is null when no matching baseline exists; otherwise it records whether current
satisfaction has been lost, including through stale evidence. No extra database,
baseline file or mutable verdict is created. Receipts are retained in the existing
session (last 64), so this survives SDK/process restarts within that retention.
Re-adopting changed intent requires a new satisfied receipt for its new version.
Portable import discards receipts and cannot establish a trusted local baseline.

Verification of this product follow-through: a repository-wide `pnpm check`
passed typecheck, lint and format gates; its sandboxed test run passed 1,644 tests
and failed 11 process/HTTP tests (localhost permission failures, empty child output,
and a startup timeout). All 9 HTTP tests passed when rerun outside the sandbox.
Isolated reruns outside the sandbox passed all 3 SDK packaging tests, 7 MCP startup
tests and 4 extension CLI tests. A subsequent full `pnpm check` outside the sandbox
passed all gates, 173 test files and 1,655 tests. Planner and evidence-label changes
made during that run receive their own focused checks; final integration requires
a fresh complete gate after any further implementation changes.

### Goal verification planning

The cockpit and `next-action` use `planGoalVerification(report)`, a pure projection
over the existing proof planner's actions. It prioritizes adopted preserve and
forbidden obligations, then severity, unresolved criterion coverage per declared
cost, and settled proof nodes per cost. Cost weights are low=1 and medium=3;
these are policy weights, not measured wall time or token estimates. Stable node
and target ordering makes ties deterministic. Criteria already supported are
excluded unless their action also protects a safety obligation. Each recommendation
explains its coverage and adoption requirement. Reevaluate after every verification
or edit to recompute the queue; planning creates no evidence or execution authority.
Ranking is applied within `evaluateProof`, so SDK, CLI and the existing MCP proof
tools share it. Watch JSON output includes intent debt and drift projections;
the readable cockpit displays structural drift with its before/after values.

Readable criterion labels distinguish literal predicates, structural support,
type/build/test support, runtime verification, partial support, stale evidence,
contradiction and unknown status. Labels follow adopted assertion type and adequate
evidence; they never promote a passing test into runtime verification.

### Optional CI workflow

`.github/workflows/goal-gate.yml` is a reusable workflow (`workflow_call`) with
read-only repository permission. A caller opts in with a reviewed `specification`
path and optional `approve-commands: true`. It installs/builds the checkout, tests
the CI runner, evaluates the goal, and uploads JSON/Markdown receipts using an
always-run artifact step. Command approval defaults to false; it permits only
the configured typecheck/build/test/tests categories through the existing verifier.
Review the checkout and its build/verification commands before enabling this
workflow; it executes repository build code under the CI runner's authority.

The specification is JSON with `schemaVersion: 1`, `begin` (existing
BeginChangeInput with explicit proposals), `draft` (GoalContractDraft) and explicit
`criterionKeys`. Pre-adopted contracts in `begin` are refused. It uses the same
contracts as the CLI and SDK; no alternate goal model is introduced.

After `pnpm build`, run locally with
`node scripts/goal-ci.mjs --spec reviewed-goal.json --out /tmp/goal-receipt-unique`.
Pass `--approve-commands true` only for reviewed command configuration. The output
directory must be outside the repository and receipt files must not already exist.
The runner returns failure unless current proof and goal admission both pass;
failed verdicts still write receipts. The specification must be a bounded,
non-redirected, non-sensitive file within the checkout. Remote workflow execution
requires a caller and CI dispatch; local runner tests do not establish a remote run.
The full workspace build passed, and
`node --test --test-isolation=none scripts/goal-ci.test.mjs` passed both real-SDK
admission cases (literal absent/present), checking JSON/Markdown artifacts,
in-repository output rejection and pre-adopted-contract rejection. Script files
are excluded by the repository ESLint configuration; Biome formatting and the
explicit Node test command cover this runner locally.

### Provider handoff behavior

WorkPacket handoffs inherit the task ledger's linked change ID, declared scope
and durable goal policy. A linked handoff requires a host `goalProof` observer;
attempts to replace its change session or disable its goal policy fail before a
session starts. Resuming by direct task-linked launch enforces the same identity
and policy checks. Direct launches record their change linkage on the existing
task ledger. Caller-facing integration inputs reuse `ContextRequest` goal fields.

The cross-provider control-plane test checks the actual receiving prompt for
goal context and policy, plus missing-observer and weakening rejections. The
portable transfer test exports from one repository and imports into a different
repository: the receiving session has its own repository identity, no adopted
contract, evidence or baseline, and remains undetermined until local adoption and
verification. Transfer uses existing export/import APIs; no verdict is trusted.

The broader four-phase implementation is tracked in
[goal product roadmap](../rfcs/goal-product-roadmap.md). The requirement-to-code
and test mapping is in the [delivery audit](15-goal-product-audit.md); the matched
live smoke and its negative outcome are recorded in [pilot evidence](16-goal-live-pilot.md).

Status: **[EXPERIMENTAL]**, 2026-10-28. This document records what the additive
goal-satisfaction layer actually implements, the evidence used for its first
release gate, and the limits that remain. It does not claim general goal
correctness, behavioral equivalence, live-agent improvement or production
calibration.

Governing design: [Goal Satisfaction Engine RFC](../rfcs/goal-satisfaction-engine.md),
[capability matrix](../rfcs/goal-satisfaction-matrix.md),
[ADR-029](../decisions/ADR-029-goal-satisfaction-layer.md).

## 1. What changed

The layer is an additive projection over the existing temporal proof kernel. It
adds no package, database, graph store, top-level CLI command or MCP tool.

| Area | Implementation |
| --- | --- |
| Contracts | `packages/core/src/domain/goal.ts`, `ports/goal.port.ts`: optional goal contract/draft, reports, intent debt, coverage, differential and receipt types. `ChangeSession.goalContract` and `goalContractHistory` remain optional. |
| Adoption | `packages/proof/src/service.ts`: strict draft validation, explicit approval, deterministic IDs, linked proof obligations, generated forbidden/preserve obligations, history (last 8), stale evidence on change, idempotent re-adoption. |
| Evaluation | `packages/proof/src/goal-truth.ts`: adequacy matrix, four-state status, intent debt, coverage, blindspots, drift/spec conflicts, unintended outcomes, blockers and ceiling. |
| Differential | `packages/proof/src/differential.ts`: conservative structural comparison with `status: "unknown"`; it never claims behavioral equivalence. |
| Receipt | `GoalSatisfactionReceipt` extends `ChangeReceipt` with separate `testStatus`, `proofStatus`, `goalStatus`, intent debt, coverage, criterion states and blockers. Legacy `completion` / `policyVersion` keep their meanings. |
| Export/import | Export is additively v2 (`exportVersion: 2`, `goalIntentDebt`); import accepts v1/v2, discards verdicts/evidence/adoption, and re-stages adopted intent as an unadopted draft. |
| CLI | `atlas prove goals|adopt|coverage`, plus opt-in `--require-goal`. Default receipt and exit behavior are unchanged. |
| MCP | Goal draft/adopt/dismiss inputs on `atlas_understand`, goal projections on existing tools. `PROOF_TOOL_NAMES` remains exactly seven. |
| Predicates | Read-only `text-present`, `artifact-exists`, and TS/JS-family `symbol-exists`; verification still runs only through `atlas prove verify` / `atlas_verify`. |

## 2. Status ownership and precedence

Deterministic code alone computes IDs, adequacy, status, receipts and the goal
judgement. No model, MCP caller or receipt can set goal status. There is no
probability, percentage or confidence field.

Goal status is one of `SATISFIED`, `PARTIALLY_SATISFIED`, `UNSATISFIED` or
`UNDETERMINED`. Precedence is `UNSATISFIED` → `UNDETERMINED` →
`PARTIALLY_SATISFIED` → `SATISFIED`.

The evaluation is deliberately fail-closed. In particular, `UNDETERMINED` is
returned for:

- no adopted contract, no `MUST` outcome, or an unmapped `MUST` outcome;
- an unlinked/ambiguous criterion, an open blocking decision, or an unadopted
  staged draft;
- an unevaluated forbidden predicate or an unverifiable preserve contract;
- incomplete observation, stale/unknown `MUST` evidence, or review-only `MUST`
  evidence;
- a coverage blindspot, contract history newer than the adopted contract, a
  boundary mismatch, or a non-goal overlap;
- any blocking intent debt or linked proof debt;
- a required level the host has not approved through its verification catalog.

`PARTIALLY_SATISFIED` is used only when the evidence is adequate but below the
declared level, or explicitly partial, and no higher-severity condition applies.
A passing test is never sufficient for `runtime-behavior`; test evidence without
`investigates` scope is at best partial. `review-only` can never produce
`SATISFIED`.

Forbidden/preserve intent materializes as ordinary proof obligations. It is not
a second verification path: `verify` remains the only execution path.

## 3. Release evidence

Primary benchmark command:

```bash
pnpm vitest run packages/proof/tests/goal-satisfaction-evaluation.test.ts
```

Recorded result on 2026-10-28:

```json
{"cases":27,"fgsr":0,"fur":0,"gapRecall":1,"mismatches":[],"deterministic":true}
```

- **FGSR (False Goal-Satisfaction Rate):** `0` on the deterministic corpus. No
  case reported `SATISFIED` when the hand-authored oracle said otherwise.
- **FUR (False Unsatisfaction Rate):** `0` on this corpus; reported for
  over-conservatism, not treated as sufficient safety evidence.
- **Coverage-gap recall:** `1`; seeded missing/unmapped/open/unknown gaps were
  reported.
- **Determinism:** `true`; two evaluations of identical input serialized
  identically.
- **Adequacy matrix:** focused assertions cover sufficient/partial/insufficient/
  unknown rows, including artifact presence, literal presence/absence, type
  soundness, test evidence, runtime probes and review-only evidence.

The corpus is inline in `goal-satisfaction-evaluation.test.ts` because each case
builds a full `ChangeSession`. It includes satisfied and partial cases,
forbidden and preserve failures, unevaluated forbidden/preserve intent, stale
evidence, incomplete observation, unmapped `MUST` outcomes, open decisions,
contract drift/conflict, boundary/non-goal violations, unsupported-language
symbols, test-without-investigation evidence, prompt-injection-looking repository
text and unrelated failing tests. Labels are hand-authored; they have not been
independently reviewed as production ground truth.

Supporting focused tests:

- `packages/proof/tests/goal-truth.test.ts` — evaluator, adequacy, debt,
  blindspots and determinism.
- `packages/proof/tests/goal-adoption.test.ts` — adoption, staling, generated
  forbidden/preserve obligations and safety rejection.
- `packages/proof/tests/goal-contract.test.ts`,
  `goal-compiler.test.ts`, `goal-graph.test.ts` — contracts, compiler, coverage.
- `packages/sdk/tests/goal-sdk.test.ts`,
  `goal-predicates.test.ts` — SDK lifecycle, receipts, export/import and
  read-only predicates.
- `packages/mcp/tests/proof.test.ts` — seven-tool profile, goal adoption and
  projections.
- `apps/cli/tests/prove.test.ts` — independent statuses, default exit behavior,
  `--require-goal`, `goals`/`adopt`/`coverage`.

The focused proof/SDK/MCP/CLI run passed **73 files / 804 tests**. `pnpm
typecheck`, `pnpm lint`, `pnpm format:check` and the full workspace `pnpm check`
passed on 2026-10-28 with **172 files / 1,652 tests** under Node 24.22.1 / pnpm 9.15.0. The MCP audit suite has a
15-second per-test timeout and has timed out under heavy parallel load in one
run, so rerun `pnpm check` on the target Node 22.13+ environment before
publishing; it passed both in isolation and in the recorded full run.

The cold packed-CLI smoke (`pnpm release:smoke --online`) also passed from the
production tarball under the same runtime. It exercises begin/verify/prove,
adopts the smoke goal, verifies its linked absence obligation, checks
`--require-goal`, then mutates the source and confirms the default receipt and
goal gate both fail. The smoke does not use a provider or live agent.

## 4. Limits and non-goals

- **Intent completeness is undecidable.** The engine can prove the adopted
  criteria, not that adoption captured everything the user meant. Missing intent
  is surfaced as `UNDETERMINED` where detectable, never guessed.
- **The benchmark is offline and small.** FGSR `0` on 27 hand-authored cases is
  a safety smoke test, not a statistical guarantee or live-agent evaluation.
  Production/agent evidence would need paired, blinded runs and independent
  labels.
- **Adequacy is a fixed matrix, not semantic understanding.** Passing tests,
  type checks and literal checks are evidence classes with explicit limits.
  Dynamic consumers, generated code and deployment behavior remain unknown.
- **`symbol-exists` is TS/JS-family only.** Missing grammars or unsupported
  languages degrade to `unknown`, not language-wide absence.
- **The differential is structural.** It reports changed/preserved structure
  conservatively and remains `unknown` about behavioral equivalence.
- **Forbidden/preserve detectors are read-only and narrow.** Explicit adoption
  supports `text-present`, `artifact-exists` and `symbol-exists`; direct
  contracts may also carry `text-absent`. Model drafts cannot supply commands or
  execution instructions.
- **No confidence scores.** The layer intentionally has no probability,
  percentage or model-authored confidence; `UNDETERMINED` is preferred over fake
  certainty.
- **Opt-in only.** Goal status is additive. A default receipt still exits `1`
  only when proof completion is not `proven`; `--require-goal` adds a separate
  exit condition.
- **No new surface.** No `atlas goal` command, no `atlas_goal_*` tool, no new
  package/store/graph. The seven-tool MCP profile is fixed.

## 5. Release checklist

- [x] Core/proof/SDK/MCP/CLI implementation and focused tests.
- [x] Offline FGSR/FUR/gap-recall/adequacy/determinism corpus passing.
- [x] Typecheck, lint and format checks green.
- [x] Docs distinguish `[EXPERIMENTAL]` implementation from general correctness.
- [x] Final `pnpm check` green on the local Node 24.22.1 environment (172 files /
  1,652 tests); rerun on the Node 22.13+ target before publishing. The MCP audit
  suite is load-sensitive and timed out once under parallel load, then passed
  both in isolation and in the recorded full run.
- [x] Cold packed-CLI smoke passed (`pnpm release:smoke --online`), including the
  goal adoption/verification/`--require-goal` lifecycle.
- [ ] Independent review of the corpus labels and a larger held-out set before
  any claim beyond `[EXPERIMENTAL]`.
