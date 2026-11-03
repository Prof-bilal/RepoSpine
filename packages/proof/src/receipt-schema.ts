/** JSON Schema draft 2020-12 for the additive goal receipt, policy version 1. */
interface Schema {
  readonly [key: string]: unknown;
}
const text: Schema = { type: "string" };
const integer: Schema = { type: "integer", minimum: 0 };
const level: Schema = { type: "integer", minimum: 0, maximum: 5 };
const enumeration = (...values: readonly (string | number)[]): Schema => ({ enum: values });
const array = (items: Schema): Schema => ({ type: "array", items });
const object = (properties: Readonly<Record<string, Schema>>): Schema => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: true,
});
const strings = array(text);
const severity = enumeration("CRITICAL", "HIGH", "MEDIUM", "LOW");
const completion = enumeration("proven", "not-proven", "blocked");
const debt = array(object({ nodeId: text, severity, reason: text }));
const counts = (...keys: readonly string[]): Schema =>
  object(Object.fromEntries(keys.map((key) => [key, integer])));

export const GOAL_RECEIPT_SCHEMA = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  title: "RepoSpine goal satisfaction receipt (goal policy v1)",
  description:
    "Shape only. A schema-valid receipt does not establish current satisfaction; reevaluate through ProofSDK.",
  ...object({
    id: text,
    sessionId: text,
    baselineRevision: text,
    finalRevision: text,
    policyVersion: { const: 1 },
    completion,
    debt,
    changedArtifacts: strings,
    semanticChanges: strings,
    unjustifiedMutations: strings,
    guaranteeCeiling: level,
    limitations: strings,
    receiptKind: { const: "goal-satisfaction" },
    goalPolicyVersion: { const: 1 },
    goalContractVersion: { anyOf: [{ type: "integer", minimum: 1 }, { type: "null" }] },
    goalStatus: enumeration("SATISFIED", "PARTIALLY_SATISFIED", "UNSATISFIED", "UNDETERMINED"),
    testStatus: object({
      commands: array(
        object({
          key: text,
          level: enumeration(2, 3, 4),
          result: enumeration("pass", "fail", "unknown"),
          revision: text,
          stale: { type: "boolean" },
        }),
      ),
      outcome: enumeration("passing", "failing", "mixed", "not-run", "stale"),
    }),
    proofStatus: object({
      nodes: array(
        object({
          nodeId: text,
          status: enumeration("unproven", "supported", "stale", "contradicted"),
          level,
        }),
      ),
      completion,
      ceiling: level,
      debt,
    }),
    intentDebt: array(
      object({
        id: text,
        kind: enumeration(
          "missing-criterion",
          "ambiguous-criterion",
          "unadopted-draft",
          "unmapped-outcome",
          "open-decision",
          "unsupported-preserve",
          "unfalsifiable-forbidden",
          "goal-contract-stale",
          "intent-drift",
          "spec-conflict",
          "inadequate-evidence",
          "non-goal-overlap",
          "boundary-mismatch",
          "no-must-outcome",
        ),
        severity,
        subject: text,
        reason: text,
        blocks: strings,
      }),
    ),
    coverage: object({
      outcomes: counts("total", "must", "mapped", "unmapped"),
      criteria: counts("total", "supported", "partial", "contradicted", "stale", "unknown"),
      preserveContracts: counts("total", "verified", "changed", "unknown"),
      forbiddenOutcomes: counts("total", "clear", "detected", "unknown"),
      artifacts: counts("changed", "covered", "blindspots"),
      status: enumeration("complete", "partial", "absent"),
    }),
    satisfiedCriteria: strings,
    partialCriteria: strings,
    unsatisfiedCriteria: strings,
    undeterminedCriteria: strings,
    blockers: array(
      object({
        kind: enumeration(
          "forbidden",
          "preserve",
          "contradiction",
          "intent",
          "proof",
          "observation",
          "decision",
        ),
        id: text,
        reason: text,
      }),
    ),
  }),
} as const;
