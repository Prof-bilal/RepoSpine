# CodeAtlas real-repository agent benchmark — pilot report

Generated: 2026-11-03T09:15:09.779Z  
Model: `codex/gpt-5.6-luna`  
Dataset: `9c11b2b736e49440b00c0a3b826aa0d3`

This is a **directional, opt-in pilot**, not a general claim that CodeAtlas or the
model is better. It compares the same agent model and the same task on the same
pinned repository revision under two conditions:

- **baseline** — the task brief only;
- **codeatlas** — the same brief delivered as a CodeAtlas WorkPacket through the
  existing context-integration path.

## Scale

3 repositories × 12 tasks
(6 repair, 6 comprehension)
× 2 repetitions × 2 conditions =
**48 observed runs** (planned 48).

## Validation

Every repair task is checked independently: the held-out test patch must fail on
the base revision and pass when the gold source patch is applied. Comprehension
tasks are checked against the pinned revision for the existence of their gold
paths and symbols.

No validation artifact was supplied.

## Headline

| Condition | Runs | Solved | Solve rate (95% Wilson) | Mean evidence recall | Mean agent time |
| --- | ---: | ---: | ---: | ---: | ---: |
| baseline | 24 | 17 | 70.8% (50.8%–85.1%) | 70.8% | 49.8s |
| codeatlas | 24 | 20 | 83.3% (64.1%–93.3%) | 66.7% | 57.4s |

### By task family

| Family | Condition | Runs | Solved | Solve rate | Mean evidence recall |
| --- | --- | ---: | ---: | ---: | ---: |
| repair | baseline | 12 | 10 | 83.3% | — |
| repair | codeatlas | 12 | 12 | 100.0% | — |
| comprehension | baseline | 12 | 7 | 58.3% | 70.8% |
| comprehension | codeatlas | 12 | 8 | 66.7% | 66.7% |

### By repository

| Repository | Family | Condition | Runs | Solved | Solve rate |
| --- | --- | --- | ---: | ---: | ---: |
| ky | repair | baseline | 4 | 4 | 100.0% |
| ky | repair | codeatlas | 4 | 4 | 100.0% |
| ky | comprehension | baseline | 4 | 4 | 100.0% |
| ky | comprehension | codeatlas | 4 | 4 | 100.0% |
| ofetch | repair | baseline | 4 | 4 | 100.0% |
| ofetch | repair | codeatlas | 4 | 4 | 100.0% |
| ofetch | comprehension | baseline | 4 | 1 | 25.0% |
| ofetch | comprehension | codeatlas | 4 | 0 | 0.0% |
| zustand | repair | baseline | 4 | 2 | 50.0% |
| zustand | repair | codeatlas | 4 | 4 | 100.0% |
| zustand | comprehension | baseline | 4 | 2 | 50.0% |
| zustand | comprehension | codeatlas | 4 | 4 | 100.0% |

## Paired results

Pairs are the same task and repetition in both conditions. For binary outcomes,
the delta is CodeAtlas minus baseline. Confidence intervals are deterministic
bootstrap intervals over the paired deltas; with a pilot of this size they are
wide and should not be read as significance tests.

| Paired metric | Pairs | Baseline | CodeAtlas | Mean delta | 95% bootstrap CI | W / L / T |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| repair.solved | 12 | 0.833 | 1.000 | 0.167 | 0.000 to 0.417 | 2 / 0 / 10 |
| repair.goldFileRecall | 12 | 0.667 | 0.833 | 0.167 | 0.000 to 0.417 | 2 / 0 / 10 |
| comprehension.evidenceRecall | 12 | 0.708 | 0.667 | -0.042 | -0.229 to 0.083 | 2 / 1 / 9 |
| comprehension.solved | 12 | 0.583 | 0.667 | 0.083 | -0.167 to 0.333 | 2 / 1 / 9 |
| agent.durationMs | 24 | 49819.833 | 57409.625 | 7589.792 | -6063.958 to 22835.125 | 10 / 14 / 0 |

## Per-task outcomes

| Task | Repo | Family | Baseline solved | CodeAtlas solved | Baseline evidence | CodeAtlas evidence |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| ky-progress-empty-bodies | ky | repair | 2/2 | 2/2 | — | — |
| ky-replace-signal | ky | repair | 2/2 | 2/2 | — | — |
| ky-options-hooks-comprehension | ky | comprehension | 2/2 | 2/2 | 100.0% | 100.0% |
| ky-timeout-retry-comprehension | ky | comprehension | 2/2 | 2/2 | 100.0% | 100.0% |
| zustand-persist-hydration-comprehension | zustand | comprehension | 2/2 | 2/2 | 100.0% | 100.0% |
| zustand-devtools-comprehension | zustand | comprehension | 0/2 | 2/2 | 75.0% | 100.0% |
| ofetch-form-urlencoded-body | ofetch | repair | 2/2 | 2/2 | — | — |
| ofetch-headers-after-onrequest | ofetch | repair | 2/2 | 2/2 | — | — |
| ofetch-pipeline-comprehension | ofetch | comprehension | 1/2 | 0/2 | 50.0% | 0.0% |
| ofetch-retry-abort-comprehension | ofetch | comprehension | 0/2 | 0/2 | 0.0% | 0.0% |
| zustand-devtools-persist-actions | zustand | repair | 0/2 | 2/2 | — | — |
| zustand-clearstorage-hydration-race | zustand | repair | 2/2 | 2/2 | — | — |

## Resources

| Measure | Mean |
| --- | ---: |
| Setup | 2.5s |
| CodeAtlas indexing | 1.7s |
| WorkPacket assembly | 1.0s |
| WorkPacket estimated tokens | 8996 |
| Held-out verification | 6.1s |

CodeAtlas packet freshness states: stale: 24.

Provider token usage is recorded when the selected CLI reports it. Context
packet size is recorded separately when present; these are not interchangeable.

## Notes and limitations

- Two repetitions per task are enough to exercise the harness, not to establish
  statistical significance or stable per-task effects.
- The benchmark uses one model, one agent CLI, and three small TypeScript
  repositories. Results do not generalize to other models, languages,
  repositories, or task distributions.
- Repair grading uses held-out tests from the original change, so it measures
  the behavior encoded by those tests; it does not prove complete semantic
  correctness or absence of regressions outside the selected regression suite.
- Comprehension grading is deterministic **evidence recall** over gold paths and
  symbols, not an LLM judge and not proof that the explanation is correct. The
  answer format asks for explicit evidence, but recall can still be gamed by
  listing names without understanding them.
- CodeAtlas treats a repository as stale when files it did not index are added.
  For non-source additions such as package.json or README files this pilot
  records the packet as accepted (freshnessAccepted) only after checking that
  no indexed source file changed, was added, or was deleted; any stale indexed
  source fails the run closed.
- Agents may use network during their own run if the underlying OpenCode
  configuration permits it. The harness pins repository revisions, but it does
  not sandbox the agent beyond an isolated worktree.
- The model and tool configuration are part of the treatment. This is a
  baseline-vs-CodeAtlas comparison, not a model benchmark.
