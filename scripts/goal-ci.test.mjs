import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import * as sdk from "../packages/sdk/dist/index.js";
import { runGoalCI } from "./goal-ci.mjs";

function specification() {
  return {
    schemaVersion: 1,
    begin: {
      goal: "JWT absent",
      proposals: [
        {
          key: "absence",
          kind: "ProofObligation",
          statement: "JWT absent",
          minimumLevel: 1,
          action: { kind: "text-absent", paths: ["a.ts"], target: "JWT" },
        },
        {
          key: "goal",
          kind: "Requirement",
          statement: "JWT absent",
          minimumLevel: 1,
          dependsOn: ["absence"],
        },
      ],
    },
    draft: {
      schemaVersion: 1,
      goal: "JWT absent",
      desiredOutcomes: [
        { key: "outcome", statement: "JWT absent", priority: "MUST", criterionKeys: ["absence"] },
      ],
      criteria: [
        {
          key: "absence",
          statement: "JWT absent",
          assertion: "literal-absence",
          outcomeKeys: ["outcome"],
          evidenceKinds: ["text-absent"],
        },
      ],
      preserveCandidates: [],
      forbiddenCandidates: [],
      nonGoals: [],
      openQuestions: [],
      limitations: [],
    },
    criterionKeys: ["absence"],
  };
}

for (const present of [false, true])
  test(`CI goal admission with forbidden literal present=${present}`, async () => {
    const parent = await mkdtemp(join(tmpdir(), "goal-ci-test-"));
    const repositoryPath = join(parent, "repo");
    await mkdir(repositoryPath);
    try {
      await writeFile(
        join(repositoryPath, "a.ts"),
        `export const value = '${present ? "JWT" : "safe"}';`,
      );
      await writeFile(join(repositoryPath, "goal.json"), JSON.stringify(specification()));
      const outDirectory = join(parent, "artifacts");
      const result = await runGoalCI({ repositoryPath, specPath: "goal.json", outDirectory }, sdk);
      assert.equal(result.admitted, !present);
      assert.equal(
        JSON.parse(await readFile(join(outDirectory, "receipt.json"), "utf8")).goalStatus,
        result.receipt.goalStatus,
      );
      assert.match(
        await readFile(join(outDirectory, "receipt.md"), "utf8"),
        /Goal satisfaction receipt/,
      );
      await assert.rejects(
        runGoalCI(
          {
            repositoryPath,
            specPath: "goal.json",
            outDirectory: join(repositoryPath, "artifacts"),
          },
          sdk,
        ),
        /outside/,
      );
      const untrusted = specification();
      untrusted.begin.goalContract = {};
      await writeFile(join(repositoryPath, "goal.json"), JSON.stringify(untrusted));
      await assert.rejects(
        runGoalCI(
          { repositoryPath, specPath: "goal.json", outDirectory: join(parent, "untrusted") },
          sdk,
        ),
        /adopted locally/,
      );
    } finally {
      await rm(parent, { recursive: true, force: true });
    }
  });
