import type { GoalSatisfactionReport, ProofReport } from "@prof-bilal/atlas-core";

export interface GoalBaselineReport {
  readonly changeId: string;
  readonly contractVersion: number | null;
  readonly observedRevision: string;
  readonly goalStatus: GoalSatisfactionReport["status"];
  readonly baseline: { readonly receiptId: string; readonly revision: string } | null;
  readonly regressed: boolean | null;
  readonly limitations: readonly string[];
}

/** Select a locally retained satisfied receipt for the currently adopted contract. */
export function projectGoalBaseline(report: ProofReport): GoalBaselineReport {
  const contractVersion = report.session.goalContract?.version ?? null;
  const receipt =
    contractVersion === null
      ? undefined
      : [...report.session.receipts]
          .reverse()
          .find(
            (item) =>
              "receiptKind" in item &&
              item.receiptKind === "goal-satisfaction" &&
              "goalPolicyVersion" in item &&
              item.goalPolicyVersion === 1 &&
              "goalContractVersion" in item &&
              item.goalContractVersion === contractVersion &&
              "goalStatus" in item &&
              item.goalStatus === "SATISFIED" &&
              item.completion === "proven",
          );
  const status = report.goal?.status ?? "UNDETERMINED";
  return {
    changeId: report.session.id,
    contractVersion,
    observedRevision: report.session.current.id,
    goalStatus: status,
    baseline: receipt ? { receiptId: receipt.id, revision: receipt.finalRevision } : null,
    regressed: receipt ? status !== "SATISFIED" : null,
    limitations: [
      "Baseline comes from the most recent retained satisfied receipt for the current contract version; at most 64 receipts are retained.",
      "Regression includes stale or unknown evidence, not just observed failures. Imported sessions require local adoption and verification before creating a baseline.",
    ],
  };
}
