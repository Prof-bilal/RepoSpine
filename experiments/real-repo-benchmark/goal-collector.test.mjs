import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import * as sdkModule from "../../packages/sdk/dist/index.js";
import { runGoalCondition, goalDraftForTask, goalProtocolHash } from "./lib/goal-collector.mjs";
import { selectedConditions } from "./lib/manifest.mjs";
import { PUBLIC_GOAL_CRITERIA } from "./lib/goal-criteria.mjs";
import { URL, fileURLToPath } from "node:url";
import process from "node:process";

test("every pinned task has curated public criteria and supporting checks stay separate", async () => {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const protocolHash = await goalProtocolHash(root);
  assert.match(protocolHash, /^[a-f0-9]{64}$/);
  assert.equal(await goalProtocolHash(root), protocolHash);
  const manifest = JSON.parse(await readFile(new URL("./manifest.json", import.meta.url), "utf8"));
  assert.equal(Object.keys(PUBLIC_GOAL_CRITERIA).length, manifest.tasks.length);
  for (const task of manifest.tasks) {
    const draft = goalDraftForTask(task);
    assert.equal(draft.desiredOutcomes[0].criterionKeys.length, 3);
    assert.ok(
      draft.criteria
        .filter((criterion) => criterion.key.startsWith("behavior-"))
        .every((criterion) => criterion.assertion === "review-only"),
    );
    for (const criterion of draft.criteria.filter((item) => item.key.startsWith("test-"))) {
      assert.deepEqual(criterion.outcomeKeys, ["public-checks"]);
    }
  }
});

test("four-arm collector uses public intent, bounded adaptive repair and honest goal status", async () => {
  assert.deepEqual(selectedConditions({ condition: "goals" }), [
    "baseline",
    "plan",
    "goal-contract",
    "adaptive-verification",
  ]);
  for (const { condition, handoffTrial } of selectedConditions({ condition: "goals" }).flatMap(
    (condition) => [false, true].map((handoffTrial) => ({ condition, handoffTrial })),
  )) {
    const root = await mkdtemp(join(tmpdir(), "goal-arm-"));
    const prompts = [];
    try {
      await writeFile(join(root, "a.ts"), "export const a = 1;\n");
      const task = {
        id: "fixture-task",
        family: "repair",
        brief: "Repair the requested behavior while preserving unrelated behavior.",
        scopePaths: ["."],
        goldEvidence: { paths: ["HIDDEN_GOLD_SENTINEL"], symbols: [] },
        verify: [{ command: process.execPath, args: ["-e", "process.exit(1)"] }],
      };
      assert.equal(JSON.stringify(goalDraftForTask(task)).includes("HIDDEN_GOLD_SENTINEL"), false);
      const result = await runGoalCondition(
        {
          condition,
          task,
          worktree: root,
          root,
          model: "fixture/model",
          opencode: "fixture",
          timeoutMs: 10000,
          handoffTrial,
        },
        {
          sdkModule,
          runAgent: async (input) => {
            prompts.push(input.task.brief);
            return {
              condition: "baseline",
              result: {
                stdout: "GOAL_COMPLETION: unknown",
                stderr: "",
                exitCode: 0,
                durationMs: 1,
                timedOut: false,
              },
            };
          },
        },
      );
      assert.equal(
        prompts.length,
        (condition === "adaptive-verification" ? 2 : 1) + Number(handoffTrial),
      );
      if (handoffTrial) {
        assert.equal(result.handoffObservation.delivered, true);
        assert.match(prompts.at(-1), /Continue in a new agent session/);
        assert.equal(result.finalAnswer, "GOAL_COMPLETION: unknown");
      }
      assert.ok(prompts.every((prompt) => !prompt.includes("HIDDEN_GOLD_SENTINEL")));
      assert.ok(prompts.every((prompt) => prompt.includes("GOAL_COMPLETION")));
      if (condition === "goal-contract" || condition === "adaptive-verification") {
        assert.notEqual(result.goalObservation.status, "SATISFIED");
        assert.equal(result.goalObservation.attempts, prompts.length);
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }
});
