import { access, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { hashText, patchPaths } from "./core.mjs";

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function isCommand(command) {
  return command && typeof command.command === "string" && Array.isArray(command.args);
}

function validateCommandList(value, label) {
  if (value === undefined) return;
  assert(Array.isArray(value), `${label} must be an array`);
  for (const command of value) {
    assert(isCommand(command), `${label} contains an invalid command`);
  }
}

function validateEvidence(evidence, label) {
  assert(evidence && typeof evidence === "object", `${label} must have goldEvidence`);
  assert(Array.isArray(evidence.paths) && evidence.paths.length > 0, `${label} needs gold paths`);
  assert(
    Array.isArray(evidence.symbols) && evidence.symbols.length > 0,
    `${label} needs gold symbols`,
  );
  for (const path of evidence.paths) {
    assert(typeof path === "string" && path.length > 0, `${label} has an invalid gold path`);
  }
  for (const symbol of evidence.symbols) {
    assert(typeof symbol === "string" && symbol.length > 0, `${label} has an invalid symbol`);
  }
}

export async function loadManifest(manifestPath) {
  const absoluteManifestPath = resolve(manifestPath);
  const baseDir = dirname(absoluteManifestPath);
  const manifest = JSON.parse(await readFile(absoluteManifestPath, "utf8"));
  assert(manifest.schemaVersion === 1, "Manifest schemaVersion must be 1");
  assert(
    typeof manifest.benchmark === "string" && manifest.benchmark.length > 0,
    "Manifest needs a benchmark name",
  );
  assert(
    typeof manifest.model === "string" && /^[^/\s]+\/[^/\s]+$/.test(manifest.model),
    "Manifest must pin a provider/model",
  );
  assert(
    Number.isInteger(manifest.repetitions) && manifest.repetitions >= 1,
    "Invalid repetitions",
  );
  assert(Number.isInteger(manifest.maxTokens) && manifest.maxTokens >= 512, "Invalid maxTokens");
  assert(manifest.repos && typeof manifest.repos === "object", "Manifest needs repos");
  assert(Array.isArray(manifest.tasks) && manifest.tasks.length > 0, "Manifest needs tasks");

  for (const [id, repo] of Object.entries(manifest.repos)) {
    assert(typeof repo.url === "string" && repo.url.length > 0, `Repo ${id} needs a URL`);
    assert(typeof repo.license === "string", `Repo ${id} needs a license`);
    validateCommandList(repo.setup, `Repo ${id} setup`);
    validateCommandList(repo.regression, `Repo ${id} regression`);
  }

  const taskIds = new Set();
  const loadedTasks = [];
  for (const task of manifest.tasks) {
    assert(typeof task.id === "string" && task.id.length > 0, "Task needs an id");
    assert(!taskIds.has(task.id), `Duplicate task id: ${task.id}`);
    taskIds.add(task.id);
    assert(task.repo in manifest.repos, `Task ${task.id} uses unknown repo ${task.repo}`);
    assert(["repair", "comprehension"].includes(task.family), `Task ${task.id} has invalid family`);
    assert(/^[0-9a-f]{40}$/i.test(task.baseCommit ?? ""), `Task ${task.id} needs a 40-char commit`);
    assert(
      typeof task.brief === "string" && task.brief.length >= 200,
      `Task ${task.id} brief too short`,
    );
    assert(
      Array.isArray(task.scopePaths) && task.scopePaths.length > 0,
      `Task ${task.id} needs scopePaths`,
    );
    validateEvidence(task.goldEvidence, `Task ${task.id}`);
    validateCommandList(task.verify, `Task ${task.id} verify`);
    validateCommandList(task.regression, `Task ${task.id} regression`);
    const repo = manifest.repos[task.repo];
    const loaded = {
      ...task,
      repoConfig: repo,
      setup: repo.setup ?? [],
      testPaths: [],
      hiddenTestPatchText: undefined,
      goldPatchText: undefined,
      hiddenTestPatchPath: undefined,
      goldPatchPath: undefined,
    };
    if (task.family === "repair") {
      assert(
        typeof task.hiddenTestPatch === "string",
        `Repair task ${task.id} needs hiddenTestPatch`,
      );
      assert(typeof task.goldPatch === "string", `Repair task ${task.id} needs goldPatch`);
      assert(task.verify.length > 0, `Repair task ${task.id} needs a verify command`);
      const hiddenTestPatchPath = resolve(baseDir, task.hiddenTestPatch);
      const goldPatchPath = resolve(baseDir, task.goldPatch);
      assert(await exists(hiddenTestPatchPath), `Missing patch: ${task.hiddenTestPatch}`);
      assert(await exists(goldPatchPath), `Missing patch: ${task.goldPatch}`);
      const hiddenTestPatchText = await readFile(hiddenTestPatchPath, "utf8");
      const goldPatchText = await readFile(goldPatchPath, "utf8");
      loaded.hiddenTestPatchPath = hiddenTestPatchPath;
      loaded.goldPatchPath = goldPatchPath;
      loaded.hiddenTestPatchText = hiddenTestPatchText;
      loaded.goldPatchText = goldPatchText;
      loaded.testPaths = patchPaths(hiddenTestPatchText);
      assert(loaded.testPaths.length > 0, `Task ${task.id} test patch changes no files`);
    } else {
      assert(
        task.verify === undefined || task.verify.length === 0,
        `Comprehension task ${task.id} should not verify`,
      );
    }
    loadedTasks.push(loaded);
  }

  const patchTexts = loadedTasks
    .flatMap((task) => [task.hiddenTestPatchText ?? "", task.goldPatchText ?? ""])
    .join("\n");
  const datasetHash = hashText(`${JSON.stringify(manifest)}\n${patchTexts}`).slice(0, 32);
  return {
    ...manifest,
    manifestPath: absoluteManifestPath,
    baseDir,
    tasks: loadedTasks,
    datasetHash,
  };
}

export function selectTasks(manifest, options) {
  let tasks = manifest.tasks;
  if (typeof options.task === "string") {
    const wanted = new Set(
      options.task
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
    );
    tasks = tasks.filter((task) => wanted.has(task.id));
  }
  if (typeof options.family === "string") {
    tasks = tasks.filter((task) => task.family === options.family);
  }
  if (typeof options.repo === "string") {
    tasks = tasks.filter((task) => task.repo === options.repo);
  }
  if (options.limit !== undefined) {
    const limit = Number(options.limit);
    if (!Number.isInteger(limit) || limit < 1)
      throw new Error("--limit must be a positive integer");
    tasks = tasks.slice(0, limit);
  }
  if (tasks.length === 0) throw new Error("No tasks selected");
  return tasks;
}

export function selectedConditions(options) {
  if (options.condition === "goals")
    return ["baseline", "plan", "goal-contract", "adaptive-verification"];
  if (["plan", "goal-contract", "adaptive-verification"].includes(options.condition))
    return [options.condition];
  if (options.condition === undefined) return ["baseline", "codeatlas"];
  const value = String(options.condition);
  if (value === "both") return ["baseline", "codeatlas"];
  if (value === "baseline" || value === "codeatlas") return [value];
  throw new Error(
    "--condition must be baseline, codeatlas, both, goals, plan, goal-contract, or adaptive-verification",
  );
}
