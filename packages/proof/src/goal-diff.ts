import type { GoalContract } from "@prof-bilal/atlas-core";

export interface GoalContractDiff {
  readonly fromVersion: number | null;
  readonly toVersion: number | null;
  readonly changes: readonly {
    field: keyof GoalContract;
    before: unknown;
    after: unknown;
  }[];
  readonly limitations: readonly string[];
}

/** Structural comparison of retained intent versions, never a semantic judgement. */
export function diffGoalContracts(
  before: GoalContract | undefined,
  after: GoalContract | undefined,
): GoalContractDiff {
  const fields = new Set<keyof GoalContract>([
    ...(Object.keys(before ?? {}) as (keyof GoalContract)[]),
    ...(Object.keys(after ?? {}) as (keyof GoalContract)[]),
  ]);
  return {
    fromVersion: before?.version ?? null,
    toVersion: after?.version ?? null,
    changes: [...fields].sort().flatMap((field) => {
      const previous = before?.[field] ?? null;
      const current = after?.[field] ?? null;
      return JSON.stringify(previous) === JSON.stringify(current)
        ? []
        : [{ field, before: previous, after: current }];
    }),
    limitations: [
      "Structural contract comparison, including identity and adoption metadata. Array ordering is significant; no semantic equivalence or weakening claim.",
      "Only retained adopted versions are compared. Staged drafts require explicit adoption.",
    ],
  };
}
