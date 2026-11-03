import type {
  GoalSatisfactionReceipt,
  GoalSatisfactionReport,
  ProofReport,
} from "@prof-bilal/atlas-core";

/** Escape repository-derived text so a review artifact cannot inject links or HTML. */
const markdownText = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/[\\`*_{}[\]()#+.!|~-]/g, "\\$&")
    .replace(/[\r\n]+/g, " ");

export function renderGoalReceipt(receipt: GoalSatisfactionReceipt): string {
  const line = (key: string, value: string) => `| ${key} | ${markdownText(value)} |`;
  return [
    "## Goal satisfaction receipt",
    "",
    "| Check | Result |",
    "| --- | --- |",
    line("Tests", receipt.testStatus.outcome),
    line("Proof", receipt.completion),
    line("Goal", receipt.goalStatus),
    "",
    `Change: ${markdownText(receipt.sessionId)}`,
    `Baseline: ${markdownText(receipt.baselineRevision)}`,
    `Observed revision: ${markdownText(receipt.finalRevision)}`,
    `Goal contract version: ${receipt.goalContractVersion ?? "unadopted"}`,
    "",
    "### Criteria",
    "",
    `Supported: ${receipt.satisfiedCriteria.length}; partial: ${receipt.partialCriteria.length}; contradicted: ${receipt.unsatisfiedCriteria.length}; undetermined: ${receipt.undeterminedCriteria.length}.`,
    "",
    "### Blockers",
    "",
    ...(receipt.blockers.length
      ? receipt.blockers.map((item) => `- ${markdownText(item.reason)}`)
      : ["No blocking items reported."]),
    "",
    "### Changed files",
    "",
    ...(receipt.changedArtifacts.length
      ? receipt.changedArtifacts.map((path) => `- ${markdownText(path)}`)
      : ["No changed files reported."]),
    "",
    "### Limits",
    "",
    ...receipt.limitations.map((item) => `- ${markdownText(item)}`),
    "",
    "This receipt records an observation at the stated revision. Reevaluate the goal after further changes.",
  ].join("\n");
}

/** A presentation projection of an observed report; never establishes new evidence. */
export interface GoalCockpit {
  readonly changeId: string;
  readonly revision: string;
  readonly goal: string;
  readonly evaluation: GoalSatisfactionReport;
  readonly nextActions: ProofReport["nextActions"];
}

/** Reuse the proof planner's priority and cost ordering, skipping settled criteria. */
export function projectGoalCockpit(report: ProofReport): GoalCockpit {
  if (!report.goal) throw new Error("Goal evaluation is missing from the proof report.");
  return {
    changeId: report.session.id,
    revision: report.session.current.id,
    goal: report.session.goal,
    evaluation: report.goal,
    nextActions: report.nextActions,
  };
}

export function renderGoalCockpit(cockpit: GoalCockpit): string {
  const goal = cockpit.evaluation;
  const assertions = new Map(
    goal.contract?.criteria.map((item) => [item.id, item.assertion]) ?? [],
  );
  const evidenceLabel = (item: GoalSatisfactionReport["criteria"][number]): string => {
    if (item.status === "contradicted") return "Contradicted";
    if (item.status === "stale") return "Stale evidence";
    if (item.status === "unknown") return "Unknown";
    if (item.status === "partial" || item.adequacy !== "sufficient") return "Partial support";
    switch (assertions.get(item.criterionId)) {
      case "runtime-behavior":
        return "Runtime verified";
      case "test-suite-passes":
        return "Test supported";
      case "literal-presence":
      case "literal-absence":
        return "Literal predicate verified";
      case "artifact-presence":
      case "symbol-presence":
      case "contract-unchanged":
        return "Structurally supported";
      case "type-sound":
        return "Type check supported";
      case "build-succeeds":
        return "Build supported";
      default:
        return "Supported under adopted policy";
    }
  };
  const statements = new Map(
    goal.contract?.criteria.map((item) => [item.id, item.statement]) ?? [],
  );
  const lines = [
    `Goal: ${cockpit.goal}`,
    `Change: ${cockpit.changeId}`,
    `Revision: ${cockpit.revision}`,
    `Tests: ${goal.testStatus.outcome} | Proof: ${goal.proofStatus.completion} | Goal: ${goal.status}`,
    "",
    "Criteria:",
    ...goal.criteria.map(
      (item) =>
        `  ${item.status}: ${statements.get(item.criterionId) ?? item.criterionId} [${evidenceLabel(item)}; ${item.adequacy}; level ${item.level}]${item.reasons.length ? ` — ${item.reasons.join("; ")}` : ""}`,
    ),
  ];
  if (!goal.criteria.length) lines.push("  No adopted criteria.");
  if (goal.blockers.length)
    lines.push("", "Blockers:", ...goal.blockers.map((item) => `  ${item.reason}`));
  if (goal.drifts?.length)
    lines.push(
      "",
      "Intent drift:",
      ...goal.drifts.map((item) => `  ${item.kind}: ${item.reason} (${item.from} → ${item.to})`),
    );
  if (goal.blindspots?.length)
    lines.push(
      "",
      "Blindspots:",
      ...goal.blindspots.map((item) => `  ${item.artifact}: ${item.reasons.join("; ")}`),
    );
  lines.push("", "Next verification:");
  lines.push(
    ...cockpit.nextActions.map(
      (item) =>
        `  ${item.priority} ${item.cost}: ${item.action.kind} ${item.action.target} (node ${item.nodeId})${item.requiresAdoption ? " — adoption required" : ""}${item.reason ? ` — ${item.reason}` : ""}`,
    ),
  );
  if (!cockpit.nextActions.length)
    lines.push(
      "  No executable verification suggested; review blockers and remaining intent debt.",
    );
  if (goal.limitations.length)
    lines.push("", "Limits:", ...goal.limitations.map((item) => `  ${item}`));
  return lines.join("\n");
}
