import { mkdtemp, rm, symlink, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ok } from "@prof-bilal/atlas-shared";
import { Ajv2020 } from "ajv/dist/2020.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type GoalRegressionEvent, type ProofSDK, createProofSDK } from "../src/proof";
import { GOAL_RECEIPT_SCHEMA } from "../src/proof";
import { renderGoalCockpit, renderGoalReceipt } from "../src/proof/cockpit";
import { createUsageService } from "../src/usage";

const roots: string[] = [];
const engines: ProofSDK[] = [];
afterEach(async () => {
  for (const sdk of engines.splice(0)) sdk.close();
  for (const root of roots.splice(0)) await rm(root, { recursive: true, force: true });
});

function required<T>(value: T | undefined, name: string): T {
  if (value === undefined) throw new Error(`Expected ${name}`);
  return value;
}

function goalProvider() {
  return {
    complete: async () =>
      ok({
        provider: "fixture",
        model: "fixture",
        usage: undefined,
        toolCalls: undefined,
        content: JSON.stringify({
          draft: {
            goal: "Keep the exported value",
            desiredOutcomes: [
              {
                key: "value",
                statement: "The exported value remains",
                priority: "MUST",
                criterionKeys: ["presence"],
              },
            ],
            criteria: [
              {
                key: "presence",
                statement: "The exported value is present",
                assertion: "literal-presence",
                outcomeKeys: ["value"],
                evidenceKinds: ["text-present"],
              },
            ],
            preserveCandidates: [],
            forbiddenCandidates: [],
            nonGoals: [],
            openQuestions: [],
            limitations: [],
          },
        }),
      }),
  };
}

describe("goal SDK lifecycle", () => {
  it("reaches SATISFIED only through adopted intent and fresh linked evidence", async () => {
    const root = await mkdtemp(join(tmpdir(), "atlas-goal-sdk-"));
    roots.push(root);
    await writeFile(join(root, "a.ts"), "export const value = 1;\n");
    const sdk = await createProofSDK({ repositoryPath: root });
    engines.push(sdk);
    try {
      const started = await sdk.begin({
        goal: "Keep the exported value",
        authorizedPaths: ["a.ts"],
        proposals: [
          {
            key: "presence",
            kind: "ProofObligation",
            statement: "Exported value literal is present",
            minimumLevel: 1,
            action: {
              kind: "text-present",
              paths: ["a.ts"],
              target: "export const value",
            },
          },
          {
            key: "goal",
            kind: "Requirement",
            statement: "Exported value remains",
            minimumLevel: 1,
            dependsOn: ["presence"],
          },
        ],
      });
      await sdk.stageGoalDraft(started.session.id, {
        schemaVersion: 1,
        goal: "Keep the exported value",
        desiredOutcomes: [
          {
            key: "value",
            statement: "The exported value remains",
            priority: "MUST",
            criterionKeys: ["presence"],
          },
        ],
        criteria: [
          {
            key: "presence",
            statement: "The exported value literal is present",
            assertion: "literal-presence",
            outcomeKeys: ["value"],
            evidenceKinds: ["text-present"],
          },
        ],
        preserveCandidates: [],
        forbiddenCandidates: [],
        nonGoals: [],
        openQuestions: [],
        limitations: [],
      });
      await sdk.adoptGoal(started.session.id, {
        approved: true,
        criterionKeys: ["presence"],
      });
      const node = required(
        started.session.nodes.find((item) => item.action?.kind === "text-present"),
        "text-present node",
      );
      await sdk.verify(started.session.id, node.id);

      const goal = await sdk.goal(started.session.id);
      expect(goal.status).toBe("SATISFIED");
      expect(goal.criteria[0]?.status).toBe("supported");
      const preflight = await sdk.checkAction(started.session.id, ["a.ts"]);
      expect(preflight.status).toBe("allowed");
      expect(preflight.paths[0]?.criterionIds).toContain(goal.criteria[0]?.criterionId);
      expect((await sdk.checkAction(started.session.id, ["other.ts"])).status).toBe("denied");
      expect((await sdk.checkAction(started.session.id, ["a.ts"], "old-revision")).status).toBe(
        "unavailable",
      );
      await expect(sdk.checkAction(started.session.id, [])).rejects.toThrow("requires proposed");
      await expect(sdk.checkAction(started.session.id, ["../outside"])).rejects.toThrow("Unsafe");
      const outside = await mkdtemp(join(tmpdir(), "atlas-action-outside-"));
      roots.push(outside);
      await writeFile(join(outside, "existing.ts"), "export const privateValue = 1;");
      await symlink(outside, join(root, "linked"), "junction");
      try {
        await expect(sdk.checkAction(started.session.id, ["linked/existing.ts"])).rejects.toThrow(
          "outside the repository",
        );
        await expect(sdk.checkAction(started.session.id, ["linked/future.ts"])).rejects.toThrow(
          "outside the repository",
        );
      } finally {
        await unlink(join(root, "linked"));
      }
      const cockpit = await sdk.cockpit(started.session.id);
      expect(cockpit.evaluation.status).toBe("SATISFIED");
      expect(cockpit.revision).toBeTruthy();
      expect(renderGoalCockpit(cockpit)).toContain("Goal: SATISFIED");
      expect(renderGoalCockpit(cockpit)).toContain("Literal predicate verified");
      expect(goal.differential?.status).toBe("unknown");
      expect(goal.differential?.scope).toContain("a.ts");

      const receipt = await sdk.prove(started.session.id);
      const validateReceipt = new Ajv2020({ strict: true }).compile(GOAL_RECEIPT_SCHEMA);
      expect(validateReceipt(receipt), JSON.stringify(validateReceipt.errors)).toBe(true);
      expect(validateReceipt({ ...receipt, goalStatus: "probably" })).toBe(false);
      expect(validateReceipt({ ...receipt, goalContractVersion: 0 })).toBe(false);
      expect(
        validateReceipt({ ...receipt, coverage: { ...receipt.coverage, criteria: { total: 1 } } }),
      ).toBe(false);
      expect(
        validateReceipt({ ...receipt, proofStatus: { ...receipt.proofStatus, ceiling: 6 } }),
      ).toBe(false);
      expect(validateReceipt({ ...receipt, goalPolicyVersion: 2 })).toBe(false);
      expect(receipt.completion).toBe("proven");
      expect(receipt.goalStatus).toBe("SATISFIED");
      expect((await sdk.goalBaseline(started.session.id)).baseline?.revision).toBe(
        receipt.finalRevision,
      );
      const reopened = await createProofSDK({ repositoryPath: root });
      try {
        expect((await reopened.goalBaseline(started.session.id)).regressed).toBe(false);
      } finally {
        reopened.close();
      }
      expect(renderGoalReceipt(receipt)).toContain("| Goal | SATISFIED |");
      expect(
        renderGoalReceipt({
          ...receipt,
          changedArtifacts: ["<script>[x](https://evil.invalid)\n# title"],
        }),
      ).not.toContain("<script>");
      expect(
        renderGoalReceipt({ ...receipt, changedArtifacts: ["[x](https://evil.invalid)"] }),
      ).not.toContain("[x](https://evil.invalid)");
      expect(receipt.intentDebt).toEqual([]);

      const exported = await sdk.exportState(started.session.id);
      expect(exported.exportVersion).toBe(2);
      expect(exported.goalContract).toBeDefined();
      expect(exported.goalIntentDebt).toEqual([]);
      const destination = await mkdtemp(join(tmpdir(), "atlas-goal-destination-"));
      roots.push(destination);
      await writeFile(join(destination, "a.ts"), "export const value = 1;\n");
      const receiver = await createProofSDK({ repositoryPath: destination });
      engines.push(receiver);
      const transferred = await receiver.importState(exported);
      expect(transferred.session.repositoryId).not.toBe(started.session.repositoryId);
      expect(transferred.session.goalContract).toBeUndefined();
      expect(transferred.session.evidence).toEqual([]);
      expect((await receiver.goalBaseline(transferred.session.id)).baseline).toBeNull();
      expect((await receiver.goal(transferred.session.id)).status).toBe("UNDETERMINED");
      await receiver.adoptGoal(transferred.session.id, {
        approved: true,
        criterionKeys: ["presence"],
      });
      const transferredNode = required(
        transferred.session.nodes.find((item) => item.action?.kind === "text-present"),
        "transferred obligation",
      );
      await receiver.verify(transferred.session.id, transferredNode.id);
      expect((await receiver.goal(transferred.session.id)).status).toBe("SATISFIED");
      const imported = await sdk.importState(exported);
      expect(imported.session.goalContract).toBeUndefined();
      expect(imported.session.proposedGoal).toBeDefined();
      expect(imported.session.evidence).toEqual([]);
      expect((await sdk.goalBaseline(imported.session.id)).baseline).toBeNull();
      const pending = await sdk.cockpit(imported.session.id);
      expect(pending.evaluation.status).toBe("UNDETERMINED");
      expect(renderGoalCockpit(pending)).toContain("No adopted criteria.");
      const importedNode = required(
        imported.session.nodes.find((item) => item.action?.kind === "text-present"),
        "imported text-present node",
      );
      await sdk.adoptGoal(imported.session.id, {
        approved: true,
        criterionKeys: ["presence"],
      });
      await sdk.verify(imported.session.id, importedNode.id);
      expect((await sdk.goal(imported.session.id)).status).toBe("SATISFIED");
      const regressions: GoalRegressionEvent[] = [];
      const reports: string[] = [];
      const errors: Error[] = [];
      const watcher = await sdk.watch({
        debounceMs: 20,
        onGoalRegression: (event) => regressions.push(event),
        onChange: (report) => reports.push(report.session.current.id),
        onError: (error) => errors.push(error),
      });
      try {
        await writeFile(join(root, "a.ts"), "export const removed = 2;\n");
        await vi.waitFor(
          () =>
            expect(regressions.some((event) => event.changeId === imported.session.id)).toBe(true),
          { timeout: 10000 },
        );
        const event = required(
          regressions.find((item) => item.changeId === imported.session.id),
          "regression event",
        );
        expect(event.goalStatus).toBe("UNDETERMINED");
        expect(event.satisfiedRevision).not.toBe(event.observedRevision);
        expect(event.changedArtifacts).toContain("a.ts");
        const baseline = await sdk.goalBaseline(started.session.id);
        expect(baseline.regressed).toBe(true);
        expect(baseline.baseline?.revision).toBe(receipt.finalRevision);
        await vi.waitFor(() => expect(regressions).toHaveLength(2), { timeout: 10000 });
        expect(new Set(regressions.map((item) => item.changeId)).size).toBe(2);
        const count = regressions.length;
        const reportCount = reports.length;
        await writeFile(join(root, "a.ts"), "export const removed = 3;\n");
        await vi.waitFor(() => expect(reports.length).toBeGreaterThan(reportCount), {
          timeout: 10000,
        });
        expect(regressions).toHaveLength(count);
        expect(errors).toEqual([]);
      } finally {
        await watcher.close();
      }
      const startupRegressions: GoalRegressionEvent[] = [];
      const restarted = await sdk.watch({
        onGoalRegression: (event) => startupRegressions.push(event),
      });
      try {
        expect(startupRegressions).toHaveLength(1);
        expect(startupRegressions[0]?.changeId).toBe(started.session.id);
        expect(startupRegressions[0]?.satisfiedRevision).toBe(receipt.finalRevision);
      } finally {
        await restarted.close();
      }
    } finally {
      // engines are closed by afterEach
    }
  });

  it("stages model intent without adopting it, then adopts only on an explicit call", async () => {
    const root = await mkdtemp(join(tmpdir(), "atlas-goal-sdk-"));
    roots.push(root);
    await writeFile(join(root, "a.ts"), "export const value = 1;\n");
    const usage = createUsageService();
    const sdk = await createProofSDK({
      repositoryPath: root,
      proposalUsage: usage,
      proposalProvider: goalProvider(),
    });
    engines.push(sdk);
    try {
      const first = await sdk.begin({ goal: "Keep the exported value" });
      await expect(sdk.proposeGoal(first.session.id, { approved: false })).rejects.toThrow(
        "explicit approval",
      );

      const draft = await sdk.proposeGoal(first.session.id, { approved: true });
      expect(draft.criteria[0]?.key).toBe("presence");

      const staged = await sdk.check(first.session.id);
      expect(staged.session.proposedGoal?.criteria[0]?.key).toBe("presence");
      expect(staged.session.goalContract).toBeUndefined();

      const adopted = await sdk.adoptGoal(first.session.id, {
        approved: true,
        criterionKeys: ["presence"],
      });
      expect(adopted.session.goalContract?.criteria[0]?.key).toBe("presence");
      expect(adopted.session.proposedGoal).toBeUndefined();

      const graph = await sdk.goalGraph(first.session.id);
      expect(graph.nodes.map((node) => node.kind)).toEqual(
        expect.arrayContaining(["Goal", "DesiredOutcome", "AcceptanceCriterion"]),
      );
      expect(graph.gaps).toHaveLength(1);
      const initialDiff = await sdk.goalDiff(first.session.id);
      expect(initialDiff.fromVersion).toBeNull();
      expect(initialDiff.toVersion).toBe(1);
      expect((await sdk.goalDiff(first.session.id, 1)).changes).toEqual([]);
      await expect(sdk.goalDiff(first.session.id, 99)).rejects.toThrow("not retained");
      await expect(sdk.goalDiff(first.session.id, 0)).rejects.toThrow("positive integer");

      await sdk.stageGoalDraft(first.session.id, {
        ...draft,
        nonGoals: [{ statement: "Do not edit docs", reason: "Separate task", paths: ["docs"] }],
      });
      expect((await sdk.goalDiff(first.session.id, 1)).changes).toEqual([]);
      await sdk.adoptGoal(first.session.id, { approved: true, criterionKeys: ["presence"] });
      const changed = await sdk.goalDiff(first.session.id);
      expect(changed.fromVersion).toBe(1);
      expect(changed.toVersion).toBe(2);
      expect(changed.changes.find((item) => item.field === "nonGoals")?.before).toEqual([]);
      expect(changed.changes.find((item) => item.field === "nonGoals")?.after).toEqual([
        expect.objectContaining({ statement: "Do not edit docs", paths: ["docs"] }),
      ]);
      const nonGoal = await sdk.checkAction(first.session.id, ["docs/README.md"]);
      expect(nonGoal.status).toBe("denied");
      expect(nonGoal.reasons.join(" ")).toContain("non-goal");
    } finally {
      usage.close();
    }
  });
});
