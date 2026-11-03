import { readFile, stat } from "node:fs/promises";
/* global console, process */
import { parseArgs } from "node:util";
import { buildGoalEvaluation } from "./lib/goal-evaluation.mjs";

try {
  const { values } = parseArgs({ options: { input: { type: "string" } } });
  if (!values.input) throw new Error("Missing input");
  const info = await stat(values.input);
  if (!info.isFile() || info.size > 8 * 1024 * 1024) throw new Error("Input exceeds bounds");
  const rows = JSON.parse(await readFile(values.input, "utf8"));
  if (!Array.isArray(rows) || rows.length > 10000) throw new Error("Expected bounded result array");
  console.log(JSON.stringify(buildGoalEvaluation(rows), null, 2));
} catch {
  console.error(
    "Goal evaluation failed: provide --input with a bounded JSON array of measured runs.",
  );
  process.exitCode = 1;
}
