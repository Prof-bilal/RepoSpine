import type { ProofReport } from "@prof-bilal/atlas-core";
import { forbiddenObligationId } from "./goal-truth";

const severity = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 } as const;
const costWeight = { low: 1, medium: 3 } as const;

/** Re-rank existing actions using current intent and evidence; execute nothing. */
export function planGoalVerification(report: ProofReport): ProofReport["nextActions"] {
  const contract = report.session.goalContract;
  if (!contract || !report.goal) return report.nextActions;
  const pending = new Set(
    report.goal.criteria
      .filter((criterion) => criterion.status !== "supported")
      .map((criterion) => criterion.criterionId),
  );
  const safety = new Set([
    ...contract.preserveContracts.flatMap((item) => item.obligationIds),
    ...contract.forbiddenOutcomes.map((item) => forbiddenObligationId(report.session, item)),
  ]);
  const candidates = report.nextActions.flatMap((item) => {
    const linked = [
      ...new Set([
        ...(item.coversCriteria ?? []),
        ...contract.criteria
          .filter((criterion) => criterion.obligationIds.includes(item.nodeId))
          .map((criterion) => criterion.id),
      ]),
    ].sort();
    const coversCriteria = linked.filter((id) => pending.has(id));
    if (linked.length && !coversCriteria.length && !safety.has(item.nodeId)) return [];
    const reason = [
      safety.has(item.nodeId)
        ? "Checks an adopted preserve/forbidden constraint."
        : "Checks unresolved proof obligations.",
      `Covers ${coversCriteria.length} unresolved criteria at ${item.cost} declared cost.`,
      item.requiresAdoption
        ? "Explicit adoption is required before execution."
        : "Execute only the stored action through verification.",
      item.reason ?? "",
    ]
      .filter(Boolean)
      .join(" ");
    return [{ ...item, coversCriteria, reason }];
  });
  return candidates.sort(
    (a, b) =>
      Number(safety.has(b.nodeId)) - Number(safety.has(a.nodeId)) ||
      severity[a.priority] - severity[b.priority] ||
      b.coversCriteria.length / costWeight[b.cost] - a.coversCriteria.length / costWeight[a.cost] ||
      b.settles.length / costWeight[b.cost] - a.settles.length / costWeight[a.cost] ||
      a.nodeId.localeCompare(b.nodeId) ||
      a.action.target.localeCompare(b.action.target),
  );
}
