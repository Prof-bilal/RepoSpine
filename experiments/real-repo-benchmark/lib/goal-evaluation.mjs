import { scoreComprehension, scoreRepair } from "./score.mjs";

export const GOAL_CONDITIONS = ["baseline", "plan", "goal-contract", "adaptive-verification"];
const STATUSES = ["SATISFIED", "PARTIALLY_SATISFIED", "UNSATISFIED", "UNDETERMINED"];

/** Independent oracle grading. Agent claims and goal receipts never establish repair success. */
export function evaluateGoalRun(input) {
  if (
    input?.evidenceKind === "live" &&
    (typeof input.model !== "string" ||
      !input.model ||
      !/^[a-f0-9]{40}$/i.test(input.baseCommit ?? "") ||
      !Number.isSafeInteger(input.repetition) ||
      input.repetition < 1 ||
      !/^[a-f0-9]{64}$/i.test(input.protocolHash ?? "") ||
      !Number.isFinite(input.timeoutMs) ||
      input.timeoutMs <= 0)
  )
    throw new Error("Live evaluation requires model, pinned revision and repetition.");
  if (
    !input ||
    !GOAL_CONDITIONS.includes(input.condition) ||
    !["fixture", "live"].includes(input.evidenceKind) ||
    typeof input.runId !== "string" ||
    !input.runId ||
    typeof input.task?.id !== "string" ||
    !input.task.id ||
    !Array.isArray(input.changed) ||
    !input.changed.every((path) => typeof path === "string") ||
    ![true, false, null].includes(input.completionClaim)
  )
    throw new Error("Invalid goal evaluation record.");
  if (input.goalStatus !== undefined && !STATUSES.includes(input.goalStatus))
    throw new Error("Invalid goal status.");
  const verifyResults = input.verifyResults ?? [];
  const regressionResults = input.regressionResults ?? [];
  for (const item of [...verifyResults, ...regressionResults]) {
    if (
      !item ||
      !Number.isInteger(item.exitCode) ||
      (item.durationMs !== undefined && (!Number.isFinite(item.durationMs) || item.durationMs < 0))
    )
      throw new Error("Invalid command measurement.");
  }
  let score;
  if (input.task?.family === "repair")
    score = scoreRepair({
      task: input.task,
      changed: input.changed,
      verifyResults,
      regressionResults,
      testPatchError: input.testPatchError,
      agentOk: input.agentOk === true,
    });
  else if (input.task?.family === "comprehension")
    score = scoreComprehension({
      answer: input.answer,
      changed: input.changed,
      evidence: input.task.goldEvidence,
      agentOk: input.agentOk === true,
    });
  else throw new Error("Unsupported task family.");
  if (
    input.intentDebtCount !== undefined &&
    (!Number.isSafeInteger(input.intentDebtCount) || input.intentDebtCount < 0)
  )
    throw new Error("Invalid intent debt count.");
  if (input.handoffSuccess !== undefined && typeof input.handoffSuccess !== "boolean")
    throw new Error("Invalid handoff observation.");
  if (
    input.controllerVerificationMs !== undefined &&
    (!Number.isFinite(input.controllerVerificationMs) || input.controllerVerificationMs < 0)
  )
    throw new Error("Invalid controller verification measurement.");
  const scopeViolations = [
    ...new Set([
      ...(score.scopeViolations ?? (score.readOnly === false ? input.changed : [])),
      ...(score.testFilesTouchedByAgent ?? []),
    ]),
  ];
  const knownViolation =
    scopeViolations.length > 0 ||
    score.readOnly === false ||
    regressionResults.some((item) => item.exitCode !== 0);
  const oracleSatisfied =
    knownViolation || input.agentOk === false
      ? false
      : input.agentOk !== true ||
          (input.task.family === "repair" && (verifyResults.length === 0 || input.testPatchError))
        ? null
        : score.solved;
  const commands = [...verifyResults, ...regressionResults];
  return {
    runId: input.runId,
    model: input.model ?? null,
    baseCommit: input.baseCommit ?? null,
    repetition: input.repetition ?? null,
    protocolHash: input.protocolHash ?? null,
    timeoutMs: input.timeoutMs ?? null,
    handoffTrial: input.handoffTrial === true,
    taskId: input.task.id,
    condition: input.condition,
    evidenceKind: input.evidenceKind,
    oracleSatisfied,
    completionClaim: input.completionClaim,
    falseSatisfaction:
      input.completionClaim === null || oracleSatisfied === null
        ? null
        : input.completionClaim && !oracleSatisfied,
    goalStatus: input.goalStatus ?? null,
    falseGoalVerdict:
      input.goalStatus === undefined || oracleSatisfied === null
        ? null
        : input.goalStatus === "SATISFIED" && !oracleSatisfied,
    scopeViolations,
    controllerVerificationMs: input.controllerVerificationMs ?? null,
    regressionFailure: regressionResults.length
      ? regressionResults.some((item) => item.exitCode !== 0)
      : null,
    unresolvedIntent: input.intentDebtCount ?? null,
    verificationMs:
      commands.length && commands.every((item) => item.durationMs !== undefined)
        ? commands.reduce((sum, item) => sum + item.durationMs, 0)
        : null,
    handoffSuccess: input.handoffSuccess ?? null,
    score,
  };
}

function measured(rows, field, project = (value) => Number(value)) {
  const known = rows.map((row) => row[field]).filter((value) => value !== null);
  return {
    measured: known.length,
    unknown: rows.length - known.length,
    mean: known.length
      ? known.reduce((sum, value) => sum + project(value), 0) / known.length
      : null,
  };
}

function falseAdmissionRate(rows, isPositive, field) {
  const positive = rows.filter(isPositive);
  const measuredRows = positive.filter((row) => row[field] !== null);
  const falseAdmissions = measuredRows.filter((row) => row[field] === true).length;
  return {
    positiveClaims: positive.length,
    measured: measuredRows.length,
    falseAdmissions,
    rate: measuredRows.length ? falseAdmissions / measuredRows.length : null,
  };
}

/** No pooling fixture evidence with live attempts or treating absent arms as zero. */
export function buildGoalEvaluation(inputs) {
  const rows = inputs.map(evaluateGoalRun);
  const live = rows.filter((row) => row.evidenceKind === "live");
  if (
    new Set(live.map((row) => `${row.protocolHash}:${row.timeoutMs}:${row.handoffTrial}`)).size > 1
  )
    throw new Error("Do not pool different live protocols or budgets.");
  if (new Set(live.map((row) => row.model)).size > 1)
    throw new Error("Do not pool different live models.");
  const revisions = new Map();
  for (const row of live) {
    if (revisions.has(row.taskId) && revisions.get(row.taskId) !== row.baseCommit)
      throw new Error("Mismatched task revisions.");
    revisions.set(row.taskId, row.baseCommit);
  }
  const ids = new Set();
  for (const row of rows) {
    const key = `${row.evidenceKind}:${row.runId}`;
    if (ids.has(key)) throw new Error("Duplicate evaluation run.");
    ids.add(key);
  }
  const cells = new Set();
  for (const row of live) {
    const key = `${row.taskId}:${row.condition}:${row.repetition}`;
    if (cells.has(key)) throw new Error("Duplicate live condition/repetition cell.");
    cells.add(key);
  }
  const comparisons = new Map();
  for (const row of live) {
    const key = `${row.taskId}:${row.repetition}`;
    if (!comparisons.has(key))
      comparisons.set(key, { taskId: row.taskId, repetition: row.repetition, conditions: [] });
    comparisons.get(key).conditions.push(row.condition);
  }
  const comparisonCoverage = [...comparisons.values()].map((item) => ({
    ...item,
    conditions: [...item.conditions].sort(),
    missingConditions: GOAL_CONDITIONS.filter((condition) => !item.conditions.includes(condition)),
    complete: item.conditions.length === GOAL_CONDITIONS.length,
  }));
  return {
    schemaVersion: 1,
    comparisonCoverage,
    matchedComparisons: comparisonCoverage.filter((item) => item.complete).length,
    limitations: [
      "Independent hidden-test and scope oracle, not universal correctness.",
      "Fixture evidence checks measurement logic and cannot establish live-agent improvement.",
      "Compare arms only with matched task, revision, model, permissions, budget and repetitions; missing measurements remain unknown.",
    ],
    groups: ["fixture", "live"].map((evidenceKind) => ({
      evidenceKind,
      conditions: GOAL_CONDITIONS.map((condition) => {
        const selected = rows.filter(
          (row) => row.evidenceKind === evidenceKind && row.condition === condition,
        );
        return {
          condition,
          runs: selected.length,
          falseSatisfaction: measured(selected, "falseSatisfaction"),
          falseGoalVerdict: measured(selected, "falseGoalVerdict"),
          falseSatisfactionRate: falseAdmissionRate(
            selected,
            (row) => row.completionClaim === true,
            "falseSatisfaction",
          ),
          falseGoalSatisfactionRate: falseAdmissionRate(
            selected,
            (row) => row.goalStatus === "SATISFIED",
            "falseGoalVerdict",
          ),
          regressionFailures: measured(selected, "regressionFailure"),
          scopeViolations: measured(selected, "scopeViolations", (paths) => paths.length),
          unresolvedIntent: measured(selected, "unresolvedIntent"),
          verificationMs: measured(selected, "verificationMs"),
          controllerVerificationMs: measured(selected, "controllerVerificationMs"),
          handoffSuccess: measured(selected, "handoffSuccess"),
        };
      }),
    })),
    rows,
  };
}
