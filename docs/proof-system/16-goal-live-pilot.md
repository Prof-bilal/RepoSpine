# Goal evaluation live pilot — 2026-11-02

Status: completed directional smoke; no quality advantage established.

Task: `ofetch-pipeline-comprehension`, one repetition, all four goal-study
conditions, optional handoff trial, 120,000 ms agent budget per condition.
Model: `opencode/deepseek-v4.1-flash-free`.
Dataset hash: `9c11b2b736e49440b00c0a3b826aa0d3`.
Protocol hash: `793bff23307b65e969117c68c4721bc441e0b47d3db1648d67adaff20c9f60e8`.

| Condition | Agent duration (ms) | Exit | Independent grade | Goal status |
| --- | ---: | ---: | --- | --- |
| Baseline | 120015 | 124 | Unsolved | Not measured |
| Plan | 120096 | 124 | Unsolved | Not measured |
| Goal contract | 120034 | 124 | Unsolved | UNDETERMINED |
| Adaptive verification | 120056 | 124 | Unsolved | UNDETERMINED |

All four attempts timed out without repository edits or positive completion
claims. The baseline attempted a recipient session but timed out; the other
conditions exhausted their budget before a handoff. Handoff success is false
for the observed failed trial and unknown for unattempted trials. There are no
positive SATISFIED verdicts, so a false-goal-satisfaction *rate* is unmeasured,
not a demonstrated zero. The report has one complete four-condition comparison.

Artifacts are preserved locally in ignored
`experiments/real-repo-benchmark/.work/goal-pilot-20261102/`: protocol lock,
`results.jsonl`, `goal-report.json`, logs and the legacy report. Regenerating the
goal report from all four stored evaluation inputs produced deep-equal output
twice, including equality to the saved report. Reports must retain their original
protocol hash; the later selected-task count and preflight path fixes describe a
new protocol/build and must not be silently mixed into these measurements.

This verifies live invocation, timeout capture, independent scoring, goal
abstention, complete-condition accounting and reproducible reporting. It does
not establish improved agent quality, successful live handoff, general semantic
correctness, or a statistically meaningful comparison. Larger successful-task
studies remain future evaluation, not a claim made by this implementation.
