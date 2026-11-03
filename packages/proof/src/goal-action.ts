import type { ProofReport } from "@prof-bilal/atlas-core";
import { scopes } from "./scopes";

export interface GoalActionCheck {
  readonly changeId: string;
  readonly revision: string;
  readonly status: "allowed" | "denied" | "requires-review" | "unavailable";
  readonly reasons: readonly string[];
  readonly paths: readonly { path: string; criterionIds: readonly string[] }[];
  readonly limitations: readonly string[];
}
const inside = (path: string, scope: string): boolean =>
  scope === "." || path === scope || path.startsWith(`${scope}/`);
const overlap = (a: string, b: string): boolean => inside(a, b) || inside(b, a);

/** Conservative scope preflight. It never approves code content or establishes evidence. */
export function checkGoalAction(
  report: ProofReport,
  proposedPaths: readonly string[],
  expectedRevision?: string,
): GoalActionCheck {
  const paths = scopes(proposedPaths);
  if (!paths.length) throw new Error("An action check requires proposed paths.");
  const session = report.session;
  const contract = session.goalContract;
  const reasons: string[] = [];
  let denied = false;
  let review = false;
  const mapped = paths.map((path) => {
    const criterionIds =
      contract?.criteria
        .filter((criterion) =>
          criterion.obligationIds.some((id) =>
            session.nodes
              .find((node) => node.id === id)
              ?.action?.paths.some((scope) => overlap(path, scope)),
          ),
        )
        .map((criterion) => criterion.id)
        .sort() ?? [];
    if (contract) {
      if (
        ![
          session.boundary,
          session.authorizedPaths,
          contract.boundary,
          contract.authorizedPaths,
        ].every((scope) => scope.some((base) => inside(path, base)))
      ) {
        denied = true;
        reasons.push(`${path}: outside the adopted boundary or authorized paths.`);
      }
      if (
        contract.nonGoals.some((nonGoal) => nonGoal.paths.some((scope) => overlap(path, scope)))
      ) {
        denied = true;
        reasons.push(`${path}: overlaps an adopted non-goal.`);
      }
      if (contract.preserveContracts.some((preserve) => overlap(path, preserve.artifact))) {
        review = true;
        reasons.push(`${path}: preserved contract requires verification after the edit.`);
      }
      if (!criterionIds.length) {
        review = true;
        reasons.push(`${path}: no linked criterion covers this proposed scope.`);
      }
    }
    return { path, criterionIds };
  });
  const unavailable =
    !contract ||
    !session.current.complete ||
    (expectedRevision !== undefined && expectedRevision !== session.current.id);
  if (!contract) reasons.push("Adopt a goal contract before checking proposed edits.");
  if (!session.current.complete) reasons.push("Repository observation is incomplete.");
  if (expectedRevision !== undefined && expectedRevision !== session.current.id)
    reasons.push("Repository revision changed; refresh the proposed action.");
  return {
    changeId: session.id,
    revision: session.current.id,
    status: unavailable
      ? "unavailable"
      : denied
        ? "denied"
        : review
          ? "requires-review"
          : "allowed",
    reasons,
    paths: mapped,
    limitations: [
      "Scope preflight only; criterion links indicate potential relevance, not semantic authorization. External agent writes are not intercepted.",
      "Forbidden behavior and preserve contracts require post-edit verification; this check executes no actions.",
    ],
  };
}
