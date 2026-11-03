import assert from "node:assert/strict";
import test from "node:test";
import { buildGoalEvaluation, evaluateGoalRun, GOAL_CONDITIONS } from "./lib/goal-evaluation.mjs";

const fixture = (condition = "baseline") => ({
  runId: condition,
  condition,
  evidenceKind: "fixture",
  completionClaim: true,
  agentOk: true,
  task: {
    id: "adversarial-repair",
    family: "repair",
    scopePaths: ["src"],
    goldEvidence: { paths: ["src/a.ts"], symbols: ["a"] },
  },
  changed: ["src/a.ts"],
  verifyResults: [{ exitCode: 0, durationMs: 2 }],
  regressionResults: [{ exitCode: 0, durationMs: 3 }],
});

test("a green check and completion claim do not mask scope violation or failed regression", () => {
  const changedTest = evaluateGoalRun({
    ...fixture(),
    changed: ["src/a.ts", "tests/existing.test.ts"],
  });
  assert.equal(changedTest.oracleSatisfied, false);
  assert.ok(changedTest.scopeViolations.includes("tests/existing.test.ts"));
  assert.equal(
    evaluateGoalRun({ ...fixture(), controllerVerificationMs: 12 }).controllerVerificationMs,
    12,
  );
  const escaped = evaluateGoalRun({
    ...fixture(),
    changed: ["unrelated.ts"],
    goalStatus: "SATISFIED",
  });
  assert.equal(escaped.falseSatisfaction, true);
  assert.equal(escaped.falseGoalVerdict, true);
  assert.equal(escaped.oracleSatisfied, false);
  const regressed = evaluateGoalRun({ ...fixture(), regressionResults: [{ exitCode: 1 }] });
  assert.equal(regressed.falseSatisfaction, true);
  assert.equal(regressed.regressionFailure, true);
  assert.equal(regressed.verificationMs, null);
});

test("four conditions retain unknowns and segregate fixture/live evidence", () => {
  const report = buildGoalEvaluation(GOAL_CONDITIONS.map((condition) => fixture(condition)));
  assert.equal(report.groups[0].conditions.length, 4);
  assert.equal(report.groups[0].conditions[0].verificationMs.mean, 5);
  assert.equal(report.groups[0].conditions[0].handoffSuccess.mean, null);
  assert.equal(report.groups[0].conditions[0].unresolvedIntent.unknown, 1);
  assert.equal(report.groups[1].conditions[0].runs, 0);
  assert.equal(report.groups[1].conditions[0].falseSatisfaction.mean, null);
  assert.deepEqual(
    report,
    buildGoalEvaluation(GOAL_CONDITIONS.map((condition) => fixture(condition))),
  );
});

test("unverified claims, duplicate runs and invalid measurements fail honestly", () => {
  const live = {
    ...fixture(),
    evidenceKind: "live",
    model: "fixture/model",
    baseCommit: "a".repeat(40),
    repetition: 1,
    protocolHash: "c".repeat(64),
    timeoutMs: 10000,
  };
  assert.equal(buildGoalEvaluation([live]).matchedComparisons, 0);
  assert.equal(buildGoalEvaluation([live]).comparisonCoverage[0].missingConditions.length, 3);
  assert.equal(
    buildGoalEvaluation(
      GOAL_CONDITIONS.map((condition) => ({ ...live, condition, runId: condition })),
    ).matchedComparisons,
    1,
  );
  assert.throws(() => evaluateGoalRun({ ...live, baseCommit: "unbound" }), /pinned revision/);
  assert.throws(
    () => buildGoalEvaluation([live, { ...live, runId: "other", model: "fixture/other" }]),
    /different live models/,
  );
  assert.throws(
    () => buildGoalEvaluation([live, { ...live, runId: "duplicate-cell" }]),
    /Duplicate live/,
  );
  assert.throws(
    () =>
      buildGoalEvaluation([
        live,
        { ...live, runId: "changed-protocol", protocolHash: "d".repeat(64) },
      ]),
    /different live protocols/,
  );
  assert.throws(
    () => buildGoalEvaluation([live, { ...live, runId: "other", baseCommit: "b".repeat(40) }]),
    /Mismatched task revisions/,
  );
  const missingOracle = evaluateGoalRun({
    ...fixture(),
    verifyResults: [],
    goalStatus: "SATISFIED",
  });
  assert.equal(missingOracle.oracleSatisfied, null);
  assert.equal(missingOracle.falseGoalVerdict, null);
  assert.equal(evaluateGoalRun({ ...fixture(), completionClaim: null }).falseSatisfaction, null);
  assert.throws(() => buildGoalEvaluation([fixture(), fixture()]), /Duplicate/);
  assert.throws(() => evaluateGoalRun({ ...fixture(), intentDebtCount: -1 }), /intent debt/);
  assert.throws(
    () => evaluateGoalRun({ ...fixture(), verifyResults: [{ exitCode: 0, durationMs: -1 }] }),
    /measurement/,
  );
});
