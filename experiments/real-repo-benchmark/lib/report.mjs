import { hashText, MAX_REPORT_TEXT, sanitize } from "./core.mjs";

function mean(values) {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function median(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
}

function percent(value) {
  return value === null || value === undefined ? "—" : `${(value * 100).toFixed(1)}%`;
}

function number(value, digits = 0) {
  return value === null || value === undefined ? "—" : value.toFixed(digits);
}

function wilson(successes, total) {
  if (total === 0) return null;
  const z = 1.96;
  const p = successes / total;
  const denominator = 1 + (z * z) / total;
  const center = (p + (z * z) / (2 * total)) / denominator;
  const margin =
    (z * Math.sqrt((p * (1 - p)) / total + (z * z) / (4 * total * total))) / denominator;
  return [Math.max(0, center - margin), Math.min(1, center + margin)];
}

function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function bootstrapCi(values, seedText) {
  if (values.length < 2) return null;
  const random = mulberry32(Number.parseInt(hashText(seedText).slice(0, 8), 16));
  const means = [];
  for (let index = 0; index < 5000; index += 1) {
    let total = 0;
    for (let sample = 0; sample < values.length; sample += 1) {
      total += values[Math.floor(random() * values.length)];
    }
    means.push(total / values.length);
  }
  means.sort((a, b) => a - b);
  return [means[Math.floor(means.length * 0.025)], means[Math.floor(means.length * 0.975)]];
}

function solvedValue(result) {
  return result.score?.solved === true ? 1 : 0;
}

function evidenceValue(result) {
  return typeof result.score?.evidenceRecall === "number" ? result.score.evidenceRecall : null;
}

function groupStats(results) {
  const byCondition = {};
  for (const condition of ["baseline", "codeatlas"]) {
    const selected = results.filter((result) => result.condition === condition);
    const solved = selected.filter((result) => result.score?.solved === true).length;
    const evidence = selected.map(evidenceValue).filter((value) => value !== null);
    const durations = selected.map(
      (result) => result.agent?.durationMs ?? result.agentDurationMs ?? 0,
    );
    const tokenRuns = selected.filter((result) => result.agent?.session?.tokenUsage);
    const ci = wilson(solved, selected.length);
    byCondition[condition] = {
      runs: selected.length,
      solved,
      solveRate: selected.length === 0 ? null : solved / selected.length,
      solveRateCi: ci,
      meanEvidenceRecall: mean(evidence),
      meanAgentDurationMs: mean(durations),
      reportedTokenRuns: tokenRuns.length,
    };
  }
  return byCondition;
}

function groupBy(results, key) {
  const groups = new Map();
  for (const result of results) {
    const value = key(result);
    if (!groups.has(value)) groups.set(value, []);
    groups.get(value).push(result);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => String(a).localeCompare(String(b)))
    .map(([value, selected]) => ({
      key: value,
      runs: selected.length,
      ...groupStats(selected),
    }));
}

function pairedMetric(pairs, name, valueOf) {
  const values = [];
  let wins = 0;
  let losses = 0;
  let ties = 0;
  const baselineValues = [];
  const codeatlasValues = [];
  for (const pair of pairs) {
    const baseline = valueOf(pair.baseline);
    const codeatlas = valueOf(pair.codeatlas);
    if (baseline === null || codeatlas === null) continue;
    baselineValues.push(baseline);
    codeatlasValues.push(codeatlas);
    const delta = codeatlas - baseline;
    values.push(delta);
    if (delta > 0) wins += 1;
    else if (delta < 0) losses += 1;
    else ties += 1;
  }
  return {
    metric: name,
    pairs: values.length,
    baselineMean: mean(baselineValues),
    codeatlasMean: mean(codeatlasValues),
    meanDelta: mean(values),
    medianDelta: median(values),
    ci95: bootstrapCi(values, name),
    wins,
    losses,
    ties,
    deltas: values,
  };
}

function buildPairs(results) {
  const byKey = new Map();
  for (const result of results) {
    const key = `${result.taskId}\u0000${result.repetition}`;
    if (!byKey.has(key)) byKey.set(key, {});
    byKey.get(key)[result.condition] = result;
  }
  return [...byKey.values()].filter((pair) => pair.baseline && pair.codeatlas);
}

function publicResult(result) {
  return {
    runId: result.runId,
    taskId: result.taskId,
    repo: result.repo,
    family: result.family,
    condition: result.condition,
    repetition: result.repetition,
    solved: result.score?.solved === true,
    score: result.score,
    agentExitCode: result.agent?.exitCode ?? null,
    agentTimedOut: result.agent?.timedOut === true,
    agentDurationMs: result.agent?.durationMs ?? null,
    indexMs: result.agent?.indexMs ?? null,
    packetMs: result.agent?.packetMs ?? null,
    packetTokens: result.agent?.packet?.budget?.estimatedTokens ?? null,
    packetFreshness: result.agent?.packet?.freshness ?? null,
    packetFreshnessAccepted: result.agent?.packet?.freshnessAccepted ?? null,
    packetEvidence: result.agent?.packet?.evidence ?? null,
    packetDeferred: result.agent?.packet?.deferred ?? null,
    tokenUsage: result.agent?.session?.tokenUsage ?? null,
    test: {
      patchApplied: result.test?.patchApplied ?? null,
      patchError: result.test?.patchError ?? null,
      verify: (result.test?.verify ?? []).map((item) => ({
        command: item.command,
        exitCode: item.exitCode,
        timedOut: item.timedOut,
        durationMs: item.durationMs,
      })),
      regression: (result.test?.regression ?? []).map((item) => ({
        command: item.command,
        exitCode: item.exitCode,
        timedOut: item.timedOut,
        durationMs: item.durationMs,
      })),
    },
    answerChars: result.agent?.answer?.length ?? 0,
    changedFiles: result.changedFiles ?? [],
  };
}

export function buildReport({ manifest, results, validation, generatedAt }) {
  const pairs = buildPairs(results);
  const repairResults = results.filter((result) => result.family === "repair");
  const comprehensionResults = results.filter((result) => result.family === "comprehension");
  const pairMetrics = [
    pairedMetric(pairs, "repair.solved", (result) =>
      result.family === "repair" ? solvedValue(result) : null,
    ),
    pairedMetric(pairs, "repair.goldFileRecall", (result) =>
      result.family === "repair" ? (result.score?.goldFileRecall ?? 0) : null,
    ),
    pairedMetric(pairs, "comprehension.evidenceRecall", (result) =>
      result.family === "comprehension" ? evidenceValue(result) : null,
    ),
    pairedMetric(pairs, "comprehension.solved", (result) =>
      result.family === "comprehension" ? solvedValue(result) : null,
    ),
    pairedMetric(pairs, "agent.durationMs", (result) => result.agent?.durationMs ?? null),
  ];
  return {
    benchmark: manifest.benchmark,
    model: manifest.model,
    generatedAt,
    datasetHash: manifest.datasetHash,
    scale: {
      repos: new Set(manifest.tasks.map((task) => task.repo)).size,
      tasks: manifest.tasks.length,
      repairTasks: manifest.tasks.filter((task) => task.family === "repair").length,
      comprehensionTasks: manifest.tasks.filter((task) => task.family === "comprehension").length,
      repetitions: manifest.repetitions,
      conditions: 2,
      plannedRuns: manifest.tasks.length * manifest.repetitions * 2,
      observedRuns: results.length,
    },
    validation: validation ?? null,
    summary: {
      overall: groupStats(results),
      byFamily: groupBy(results, (result) => result.family),
      byRepo: groupBy(results, (result) => result.repo),
      repair: groupStats(repairResults),
      comprehension: groupStats(comprehensionResults),
      paired: pairMetrics,
      resources: {
        meanSetupMs: mean(results.map((result) => result.setupMs ?? 0)),
        meanIndexMs: mean(
          results
            .filter((result) => result.condition === "codeatlas")
            .map((result) => result.agent?.indexMs ?? 0),
        ),
        meanPacketMs: mean(
          results
            .filter((result) => result.condition === "codeatlas")
            .map((result) => result.agent?.packetMs ?? 0),
        ),
        meanPacketTokens: mean(
          results
            .filter((result) => result.condition === "codeatlas")
            .map((result) => result.agent?.packet?.budget?.estimatedTokens)
            .filter((value) => typeof value === "number"),
        ),
        meanTestMs: mean(results.map((result) => result.test?.durationMs ?? 0)),
        packetFreshness: results
          .filter((result) => result.condition === "codeatlas")
          .reduce((counts, result) => {
            const state = result.agent?.packet?.freshness ?? "unavailable";
            counts[state] = (counts[state] ?? 0) + 1;
            return counts;
          }, {}),
      },
    },
    results: results.map(publicResult),
  };
}

function conditionTable(stats) {
  const lines = [
    "| Condition | Runs | Solved | Solve rate (95% Wilson) | Mean evidence recall | Mean agent time |",
    "| --- | ---: | ---: | ---: | ---: | ---: |",
  ];
  for (const condition of ["baseline", "codeatlas"]) {
    const item = stats[condition];
    const ci = item.solveRateCi
      ? `${percent(item.solveRateCi[0])}–${percent(item.solveRateCi[1])}`
      : "—";
    lines.push(
      `| ${condition} | ${item.runs} | ${item.solved} | ${percent(item.solveRate)} (${ci}) | ${percent(item.meanEvidenceRecall)} | ${number(item.meanAgentDurationMs / 1000, 1)}s |`,
    );
  }
  return lines.join("\n");
}

function familyTable(report) {
  const lines = [
    "| Family | Condition | Runs | Solved | Solve rate | Mean evidence recall |",
    "| --- | --- | ---: | ---: | ---: | ---: |",
  ];
  for (const family of ["repair", "comprehension"]) {
    const stats = report.summary[family];
    for (const condition of ["baseline", "codeatlas"]) {
      const item = stats[condition];
      lines.push(
        `| ${family} | ${condition} | ${item.runs} | ${item.solved} | ${percent(item.solveRate)} | ${percent(item.meanEvidenceRecall)} |`,
      );
    }
  }
  return lines.join("\n");
}

function repoTable(report) {
  const lines = [
    "| Repository | Family | Condition | Runs | Solved | Solve rate |",
    "| --- | --- | --- | ---: | ---: | ---: |",
  ];
  for (const group of report.summary.byRepo) {
    for (const family of ["repair", "comprehension"]) {
      const stats = groupStats(
        report.results.filter((result) => result.repo === group.key && result.family === family),
      );
      for (const condition of ["baseline", "codeatlas"]) {
        const item = stats[condition];
        if (item.runs === 0) continue;
        lines.push(
          `| ${group.key} | ${family} | ${condition} | ${item.runs} | ${item.solved} | ${percent(item.solveRate)} |`,
        );
      }
    }
  }
  return lines.join("\n");
}

function pairedTable(report) {
  const lines = [
    "| Paired metric | Pairs | Baseline | CodeAtlas | Mean delta | 95% bootstrap CI | W / L / T |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
  ];
  for (const metric of report.summary.paired) {
    if (metric.pairs === 0) continue;
    const ci = metric.ci95 ? `${number(metric.ci95[0], 3)} to ${number(metric.ci95[1], 3)}` : "—";
    lines.push(
      `| ${metric.metric} | ${metric.pairs} | ${number(metric.baselineMean, 3)} | ${number(metric.codeatlasMean, 3)} | ${number(metric.meanDelta, 3)} | ${ci} | ${metric.wins} / ${metric.losses} / ${metric.ties} |`,
    );
  }
  return lines.join("\n");
}

function taskTable(report) {
  const lines = [
    "| Task | Repo | Family | Baseline solved | CodeAtlas solved | Baseline evidence | CodeAtlas evidence |",
    "| --- | --- | --- | ---: | ---: | ---: | ---: |",
  ];
  const taskIds = [...new Set(report.results.map((result) => result.taskId))];
  for (const taskId of taskIds) {
    const selected = report.results.filter((result) => result.taskId === taskId);
    const baseline = selected.filter((result) => result.condition === "baseline");
    const codeatlas = selected.filter((result) => result.condition === "codeatlas");
    const first = selected[0];
    const baselineSolved = baseline.filter((result) => result.solved).length;
    const codeatlasSolved = codeatlas.filter((result) => result.solved).length;
    const baselineEvidence = mean(
      baseline
        .map((result) => result.score?.evidenceRecall)
        .filter((value) => typeof value === "number"),
    );
    const codeatlasEvidence = mean(
      codeatlas
        .map((result) => result.score?.evidenceRecall)
        .filter((value) => typeof value === "number"),
    );
    lines.push(
      `| ${taskId} | ${first.repo} | ${first.family} | ${baselineSolved}/${baseline.length} | ${codeatlasSolved}/${codeatlas.length} | ${percent(baselineEvidence)} | ${percent(codeatlasEvidence)} |`,
    );
  }
  return lines.join("\n");
}

function validationTable(validation) {
  if (!validation) return "No validation artifact was supplied.";
  const lines = ["| Task | Family | Valid | Detail |", "| --- | --- | --- | --- |"];
  for (const item of validation.tasks ?? []) {
    lines.push(
      `| ${item.taskId} | ${item.family} | ${item.valid ? "yes" : "no"} | ${sanitize(item.detail ?? "").slice(0, 240)} |`,
    );
  }
  return lines.join("\n");
}

export function renderMarkdown(report) {
  const overall = report.summary.overall;
  return `# CodeAtlas real-repository agent benchmark — pilot report

Generated: ${report.generatedAt}  
Model: \`${report.model}\`  
Dataset: \`${report.datasetHash}\`

This is a **directional, opt-in pilot**, not a general claim that CodeAtlas or the
model is better. It compares the same agent model and the same task on the same
pinned repository revision under two conditions:

- **baseline** — the task brief only;
- **codeatlas** — the same brief delivered as a CodeAtlas WorkPacket through the
  existing context-integration path.

## Scale

${report.scale.repos} repositories × ${report.scale.tasks} tasks
(${report.scale.repairTasks} repair, ${report.scale.comprehensionTasks} comprehension)
× ${report.scale.repetitions} repetitions × 2 conditions =
**${report.scale.observedRuns} observed runs** (planned ${report.scale.plannedRuns}).

## Validation

Every repair task is checked independently: the held-out test patch must fail on
the base revision and pass when the gold source patch is applied. Comprehension
tasks are checked against the pinned revision for the existence of their gold
paths and symbols.

${validationTable(report.validation)}

## Headline

${conditionTable(overall)}

### By task family

${familyTable(report)}

### By repository

${repoTable(report)}

## Paired results

Pairs are the same task and repetition in both conditions. For binary outcomes,
the delta is CodeAtlas minus baseline. Confidence intervals are deterministic
bootstrap intervals over the paired deltas; with a pilot of this size they are
wide and should not be read as significance tests.

${pairedTable(report)}

## Per-task outcomes

${taskTable(report)}

## Resources

| Measure | Mean |
| --- | ---: |
| Setup | ${number(report.summary.resources.meanSetupMs / 1000, 1)}s |
| CodeAtlas indexing | ${number(report.summary.resources.meanIndexMs / 1000, 1)}s |
| WorkPacket assembly | ${number(report.summary.resources.meanPacketMs / 1000, 1)}s |
| WorkPacket estimated tokens | ${number(report.summary.resources.meanPacketTokens, 0)} |
| Held-out verification | ${number(report.summary.resources.meanTestMs / 1000, 1)}s |

CodeAtlas packet freshness states: ${
    Object.entries(report.summary.resources.packetFreshness ?? {})
      .map(([state, count]) => `${state}: ${count}`)
      .join(", ") || "—"
  }.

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
`;
}

export function stripForJson(report) {
  return {
    ...report,
    results: report.results.map((result) => ({
      ...result,
      score: result.score
        ? {
            ...result.score,
            changedFiles: result.score.changedFiles
              ? result.score.changedFiles.slice(0, 200)
              : undefined,
          }
        : null,
    })),
    rawTextLimit: MAX_REPORT_TEXT,
  };
}
