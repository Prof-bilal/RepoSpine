# Goal product delivery audit

Status: implementation and offline verification complete for phases 1–3;
phase 4 collection/reporting implemented with a completed matched live smoke.
Audit date: 2026-11-02. Working tree delivery; no commit, publication or remote
workflow run is implied.

| Requirement | Implementation evidence | Verification |
| --- | --- | --- |
| Goal facade and cockpit | CLI `prove.ts` alias/operations; SDK `proof/cockpit.ts` | CLI and goal SDK lifecycle tests |
| Evidence labels and independent statuses | Cockpit assertion/adequacy labels; existing goal evaluator | Goal SDK and goal-truth tests |
| Adaptive verification suggestions | Proof `goal-plan.ts`, applied by `truth.ts` to every consumer | Goal-contract safety/cost/order/recomputation test; MCP proof tests |
| Contract diff and intent drift | `goal-diff.ts`; goal evaluation drift; cockpit/watch projections | SDK adoption/history/diff tests; goal-truth drift tests |
| Receipt schema and PR artifact | `receipt-schema.ts`; SDK Markdown renderer; CLI schema/receipt/gate | Strict Ajv validation against real receipt; invalid nested data and markup tests |
| Criterion/action query | `goal-action.ts`; SDK `checkAction`; CLI action operation | Authorized/unmapped/non-goal/revision/traversal checks |
| Agent packets and action hooks | Host proof observer in packet construction and actual launch; control-plane proposedPaths preflight | Receiving prompt assertions and zero-launch denial test |
| Completion policy | Optional durable `TaskControlRecord.requireGoal`; control-state validation; completion admission | Proven obligations + unknown goal blocked; resume/weakening compatibility tests |
| Portable handoff | Task linkage/policy preservation; existing export/import re-adoption | Mock provider handoff and transfer into a different repository |
| Durable baselines and regression watch | Retained matching satisfied receipts; `goalBaseline`; watcher startup and transition events | SDK reopen, mutation, event deduplication and restarted watcher tests |
| Opt-in CI admission | Reusable goal-gate workflow; SDK-backed runner with reviewed spec and explicit command opt-in | Workspace build; two real-SDK admission tests and artifact/path/adoption checks |
| Four-condition evaluation | Existing experiment collector extended with baseline/plan/goal/adaptive arms | Injected agent transport + real SDK; all four arms with/without handoff |
| Task criteria and adversarial metrics | Curated public criteria for 12 pinned tasks; independent oracle/analyzer | Missing evidence, forbidden test edits, scope/regression failures, duplicate/mixed live data tests |
| Reproducibility | Task/patch dataset hash plus collector/criteria/scorer/built-SDK protocol hash; locked resume configuration | Stable hash and matched/missing comparison tests |
| Live evaluation pipeline | One-task four-condition pilot completed on retry | Four timeouts; one matched comparison; reproducible saved report; no improvement claim |
| Remote workflow execution | Reusable workflow is present | **Unverified:** no caller dispatch was requested or performed |

## Recorded checks

- Workspace build passed.
- `pnpm check` outside the filesystem/network sandbox passed typecheck, lint,
  formatting, 173 Vitest files and 1,656 tests.
- Standalone Node checks passed seven tests across goal CI admission and the
  collector/evaluation modules. Later protocol-hash/coverage additions also pass
  focused experiment lint/format and the five evaluation/collector tests.
- `git diff --check` passes.

Final review follow-up: action/packet scopes now resolve missing children through
canonical existing ancestors, rejecting symlink escapes even for proposed new
files. Repeated canonical resolution initially caused the 200-case packet
evaluation to exceed its original 60-second limit. A cache confined to one
synchronous packet compilation restored the unchanged evaluation to 28.3 seconds;
28 goal/control-plane/evaluation tests passed together. There is no cross-packet
path cache or stale preflight authorization.

Final combined gate (2026-11-02): `pnpm build` passed, followed by `pnpm check`
using the repository's existing CI Vitest worker limits (max 2, min 1 for both
threads and forks). Typecheck, lint and formatting passed; all 173 Vitest files
and 1,656 tests passed, including the unchanged 200-case evaluation in 28.1
seconds. The chained standalone Node command then passed all seven CI admission,
collector and measurement tests. No source changes followed this gate; only this
verification record and the roadmap completion status were updated.

## Limits and remaining evidence

The independent repair oracle is hidden-test/regression/scope based, not universal
correctness. Behavioral criteria derived from public task briefs remain review-only
when no adequate predicate exists. A green suite does not promote them. Fixture
results validate mechanics and reporting, not measured agent improvement.

The initial live pilot used the pinned configured free model and stopped with
`provider.free-limit` / HTTP 429 before grading. The stop artifact is
`/tmp/repospine-goal-pilot-20261101/agent-unavailable.json` (historical path; the
temporary directory was no longer present on 2026-11-02). The resumed pilot with
the same model completed all four conditions under the ignored
`experiments/real-repo-benchmark/.work/goal-pilot-20261102/`. All timed out with no
edits or positive completion claims; goal conditions stayed UNDETERMINED. The
saved goal report reproduced exactly from its inputs twice. See
[live pilot evidence](16-goal-live-pilot.md). No paid or alternative model was
selected. Successful live handoff and statistical advantage remain unverified;
neither is claimed by the implemented evaluation pipeline.
