# ADR-030: Opt-in real-repository agent benchmark

Status:     Accepted — experimental, opt-in
Date:       2026-10-29
Related:    [ADR-008](./ADR-008.md), [ADR-023](./ADR-023-remove-browser-and-benchmark-subsystems.md),
            [ADR-026](./ADR-026-token-efficient-model-strategy.md)

## Context

CodeAtlas is a context engine, so a change to retrieval, ranking, WorkPacket
assembly, or freshness policy should be evaluated against the work developers
actually ask an agent to do. The repository currently has no way to measure
whether a CodeAtlas WorkPacket helps an agent compared with the same agent
working from a task brief alone.

ADR-023 removed the former `@prof-bilal/atlas-benchmark` package, its HTTP app,
the `atlas benchmark` CLI surface, its corpus, and its CI gates. That decision
still applies. What is needed is not a product benchmark subsystem, but a
small, reproducible experiment that consumes the public SDK and the installed
OpenCode CLI from outside the product architecture.

The comparison must hold the task, agent, model, repository revision,
permissions, and timeout constant. It must cover both repair and repository
comprehension, use real merged changes rather than synthetic fixtures, and
report uncertainty honestly at pilot scale.

## Decision

Add a standalone, opt-in benchmark experiment under
`experiments/real-repo-benchmark/`. It is not a workspace package, not a CLI
command, not an SDK export, not a new port, and not a CI gate. It does not
reintroduce the removed benchmark package or server.

The experiment:

1. **Pins a dataset.** `manifest.json` records three real MIT-licensed
   repositories (`sindresorhus/ky`, `pmndrs/zustand`, `unjs/ofetch`), twelve
   tasks (six repair, six comprehension), exact base commits, task briefs,
   scope paths, hidden-test patches, gold patches, gold evidence, and curated
   regression commands. The dataset is hashed for the report.
2. **Pins the treatment.** Both conditions use the same OpenCode binary and
   model (`opencode/deepseek-v4.1-flash-free`), the same brief, the same
   revision, `--auto`, and the same timeout. The baseline receives only the
   brief through `opencode run`; the CodeAtlas condition indexes the worktree
   with the public SDK, builds a WorkPacket through `buildWorkPacket()`, and
   launches the same CLI through `createContextIntegration()` /
   `SessionPort` with `deliveryMode: "workPacket"`.
3. **Grades repair deterministically.** Each repair task comes from a merged
   pull request. The hidden test patch is required to fail on the base revision
   and pass with the gold source patch. Agent attempts are graded by the same
   hidden tests plus a curated regression command; scope and gold-file hits are
   recorded.
4. **Grades comprehension deterministically.** A comprehension answer is scored
   by exact repository-relative path and symbol recall against declared gold
   evidence, with a read-only check. No LLM judge is used.
5. **Reports paired evidence.** The reporter pairs the same task and
   repetition across conditions, reports solve rates with Wilson intervals,
   evidence recall, duration, packet size/freshness, and deterministic bootstrap
   intervals over paired deltas. The Markdown report states that a pilot of this
   size is directional evidence only.

The benchmark runs in disposable Git worktrees and stores artifacts under an
ignored output directory. It does not run automatically, does not alter
`.codeatlas/` in the host repository, and does not upload repository content
except through the user's configured OpenCode model. The harness uses argument
arrays with `shell: false`; repository setup commands are run only from the
pinned manifest.

While building the harness, captured OpenCode sessions were found to hang when
the child inherited a pipe as stdin. The product-side process boundary now maps
captured stdio to `["ignore", "pipe", "pipe"]`, preserving captured stdout and
stderr while keeping the child non-interactive. This is a process-safety fix,
not a benchmark subsystem.

## Alternatives

- **Restore the former benchmark package/server.** Rejected: ADR-023 removed it
  for product-focus and maintenance reasons; a full product surface would
  repeat those costs for an experiment that only needs a script and the public
  SDK.
- **Use synthetic repository fixtures or unit-level retrieval tests.** Rejected:
  they do not measure whether an agent can use context on real code, real tests,
  and real merged changes.
- **Use an LLM judge for comprehension.** Rejected: it adds cost, variance, and
  hidden prompt sensitivity; deterministic path/symbol evidence is narrower but
  auditable and reproducible.
- **Grade repair only by whether the agent changed the gold file.** Rejected:
  file location is not correctness. Hidden tests and regressions decide solved;
  gold-file recall is reported only as a diagnostic.
- **Run it in CI as a release gate.** Rejected for now: real repositories,
  network installs, and a hosted model make the pilot slow, credential-bound,
  and noisy. It remains opt-in until there is a stable evaluation plan.
- **Treat the benchmark as proof that CodeAtlas improves agents.** Rejected:
  the pilot uses one model, one agent, three TypeScript repositories, and two
  repetitions. It cannot support a general improvement claim.

## Consequences

- There is now a reproducible way to compare baseline and WorkPacket conditions
  without expanding the product architecture. The harness consumes only the
  public SDK and existing process/session seams.
- The dataset is maintainable but not free: repository setup, lockfile drift,
  and upstream changes can break tasks. Pinned commits and cached bare clones
  mitigate this; the manifest hash and validation artifact make drift visible.
- Repair grading depends on hidden-test patches remaining applicable to the
  pinned bases. Validation must be rerun if a patch or base changes.
- Comprehension recall can be gamed by listing plausible names; the report
  labels it as evidence recall, not semantic correctness.
- CodeAtlas freshness has a known probe limitation: files the indexer does not
  admit (for example `package.json` or README files) appear as additions. The
  benchmark accepts a stale packet only when no indexed source file changed,
  was added, or was deleted; otherwise it fails closed and records the stale
  source paths.
- The benchmark does not sandbox the agent beyond an isolated worktree. Users
  must treat repository setup scripts and agent network access according to
  `docs/reference/SECURITY.md`.
- Future benchmark work requires changing the manifest and, if it affects the
  product or ownership boundary, a new ADR. Reintroducing a product benchmark
  package/server still requires superseding ADR-023.
