/* global console, process */

import { access, readFile, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  AgentProviderUnavailableError,
  preflight,
  runBaseline,
  runCodeAtlas,
} from "./lib/agent.mjs";
import {
  appendJsonl,
  argsFrom,
  bounded,
  ensureDir,
  log,
  numberOption,
  parseAgentText,
  readJson,
  run,
  sanitize,
  stringOption,
  writeJson,
  writeText,
} from "./lib/core.mjs";
import { loadManifest, selectTasks, selectedConditions } from "./lib/manifest.mjs";
import { buildReport, renderMarkdown, stripForJson } from "./lib/report.mjs";
import { scoreComprehension, scoreRepair } from "./lib/score.mjs";
import { runGoalCondition, goalProtocolHash } from "./lib/goal-collector.mjs";
import { buildGoalEvaluation } from "./lib/goal-evaluation.mjs";
import {
  applyPatch,
  changedDiff,
  changedFiles,
  ensureBareRepo,
  ensureCommit,
  removeWorktree,
  resetWorktree,
  setupWorktree,
} from "./lib/workspace.mjs";

const EXPERIMENT_ROOT = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(EXPERIMENT_ROOT, "../..");
const DEFAULT_MANIFEST = join(EXPERIMENT_ROOT, "manifest.json");

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

function usage() {
  return `Real-repository agent benchmark

Usage:
  node experiments/real-repo-benchmark/run.mjs --validate [options]
  node experiments/real-repo-benchmark/run.mjs --run [options]
  node experiments/real-repo-benchmark/run.mjs --analyze [options]
  node experiments/real-repo-benchmark/run.mjs --dry-run [options]

Options:
  --manifest <path>      Task manifest (default: experiments/real-repo-benchmark/manifest.json)
  --out <dir>            Output directory (default: experiments/real-repo-benchmark/results/latest)
  --cache <dir>          Git/package cache (default: experiments/real-repo-benchmark/.cache)
  --task <ids>           Comma-separated task ids
  --repo <id>            Restrict to one repository
  --family <family>      repair or comprehension
  --condition <name>     baseline, codeatlas, both, goals (four arms), plan, goal-contract, adaptive-verification
  --repetitions <n>      Override repetitions
  --model <id>           Model id, preferably prefixed with driver (e.g. codex/gpt-5.6-luna)
  --driver <name>        opencode, codex, or antigravity (default inferred from model)
  --cli <binary>         CLI binary path/name (default: driver binary)
  --opencode <binary>    OpenCode binary (default: opencode)
  --timeout <ms>         Agent timeout
  --budget <tokens>      WorkPacket token budget
  --handoff-trial        Add one new-session continuation to each goal-study arm
  --limit <n>            Limit number of tasks
  --resume               Reuse completed result keys in results.jsonl
  --keep-worktrees       Do not remove run worktrees
  --skip-setup           Assume dependencies are already installed
  --validation <path>    Validation artifact for --analyze
`;
}

async function runCommands(task, worktree, commands, timeoutMs) {
  const results = [];
  for (const item of commands ?? []) {
    const result = await run(item.command, item.args ?? [], worktree, { timeoutMs });
    results.push({
      command: item.command,
      args: item.args ?? [],
      exitCode: result.exitCode,
      timedOut: result.timedOut,
      durationMs: result.durationMs,
      stdout: bounded(sanitize(result.stdout), 4000),
      stderr: bounded(sanitize(result.stderr), 4000),
    });
  }
  return results;
}

function totalDuration(results) {
  return results.reduce((sum, item) => sum + (item.durationMs ?? 0), 0);
}

function resultKey(taskId, condition, repetition) {
  return `${taskId}::${condition}::r${repetition}`;
}

async function loadResults(path) {
  if (!(await exists(path))) return [];
  const content = await readFile(path, "utf8");
  const results = [];
  for (const line of content.split(/\r?\n/)) {
    if (line.trim().length === 0) continue;
    try {
      results.push(JSON.parse(line));
    } catch {
      // Ignore a partial line from an interrupted run.
    }
  }
  return results;
}

async function setupOnce({ task, worktree, repo, setupCache, skipSetup, setupTimeoutMs }) {
  if (setupCache.has(worktree)) return { ms: 0, results: [] };
  setupCache.add(worktree);
  if (skipSetup || task.family === "comprehension") return { ms: 0, results: [] };
  const nodeModules = join(worktree, "node_modules");
  if ((task.setup ?? []).length > 0 && !(await exists(nodeModules))) {
    const started = Date.now();
    const results = await setupWorktree(
      { ...task, setup: repo.setup ?? [] },
      worktree,
      setupTimeoutMs,
    );
    return { ms: Date.now() - started, results };
  }
  return { ms: 0, results: [] };
}

async function ensureWorktree({ repo, bare, worktree, commit }) {
  await ensureCommit(bare, repo.id, commit);
  await resetWorktree(bare, worktree, commit);
}

async function writeArtifact(out, name, value) {
  await writeJson(join(out, name), value);
}

async function runOne({
  goalStudy = false,
  protocolHash,
  handoffTrial = false,
  task,
  repo,
  bare,
  worktree,
  condition,
  repetition,
  model,
  budget,
  timeoutMs,
  setupTimeoutMs,
  testTimeoutMs,
  driver,
  cli,
  out,
  setupCache,
  skipSetup,
}) {
  const runId = `${task.id}-${condition}-r${repetition}`;
  await ensureWorktree({ repo, bare, worktree, commit: task.baseCommit });
  const setup = await setupOnce({
    task,
    worktree,
    repo,
    setupCache,
    skipSetup,
    setupTimeoutMs,
  });
  if (condition === "codeatlas" || goalStudy) {
    await rm(join(worktree, ".codeatlas"), { recursive: true, force: true });
  }
  let agent;
  try {
    agent =
      goalStudy || ["plan", "goal-contract", "adaptive-verification"].includes(condition)
        ? await runGoalCondition({
            condition,
            task,
            worktree,
            model,
            driver,
            cli,
            timeoutMs,
            root: REPO_ROOT,
            handoffTrial,
          })
        : condition === "baseline"
          ? await runBaseline({ task, worktree, model, driver, cli, timeoutMs })
          : await runCodeAtlas({ task, worktree, model, driver, cli, budget, root: REPO_ROOT, timeoutMs });
  } catch (error) {
    if (error instanceof AgentProviderUnavailableError) throw error;
    agent = {
      condition,
      result: {
        command: condition === "baseline" ? cli : `${cli} (work packet)`,
        args: [],
        exitCode: 1,
        stdout: "",
        stderr: error instanceof Error ? error.message : String(error),
        durationMs: 0,
        timedOut: false,
      },
      packet: null,
      session: null,
      indexMs: 0,
      packetMs: 0,
      agentMs: 0,
    };
  }
  const changed = await changedFiles(worktree);
  const diff = await changedDiff(worktree);
  const answer = agent.finalAnswer ?? parseAgentText(agent.result.stdout);
  const agentOk = agent.result.exitCode === 0 && agent.result.timedOut !== true;
  await writeText(
    join(out, "logs", `${runId}.log`),
    bounded(
      sanitize(
        `# stdout\n${agent.result.stdout}\n\n# stderr\n${agent.result.stderr}\n\n# answer\n${answer}\n`,
      ),
      250_000,
    ),
  );
  if (diff.length > 0) {
    await writeText(join(out, "logs", `${runId}.patch`), bounded(diff, 250_000));
  }

  const result = {
    runId,
    handoffTrial,
    taskId: task.id,
    repo: task.repo,
    family: task.family,
    condition,
    repetition,
    baseCommit: task.baseCommit,
    model,
    timestamp: new Date().toISOString(),
    setupMs: setup.ms,
    setup: setup.results,
    agent: {
      command: agent.result.command,
      args: agent.result.args,
      exitCode: agent.result.exitCode,
      timedOut: agent.result.timedOut === true,
      durationMs: agent.result.durationMs,
      stdoutChars: agent.result.stdout.length,
      stderr: bounded(sanitize(agent.result.stderr), 4000),
      answer: bounded(sanitize(answer)),
      session: agent.session,
      packet: agent.packet,
      indexMs: agent.indexMs,
      packetMs: agent.packetMs,
      goalObservation: agent.goalObservation ?? null,
      handoffObservation: agent.handoffObservation ?? null,
    },
    changedFiles: changed,
    test: {
      patchApplied: null,
      patchError: null,
      verify: [],
      regression: [],
      durationMs: 0,
    },
    score: null,
    error: null,
  };

  if (task.family === "repair") {
    let patchError = null;
    try {
      await applyPatch(worktree, task.hiddenTestPatchText, `${task.id} hidden tests`);
      result.test.patchApplied = true;
    } catch (error) {
      patchError = error instanceof Error ? error.message : String(error);
      result.test.patchApplied = false;
      result.test.patchError = patchError;
    }
    if (patchError === null) {
      result.test.verify = await runCommands(task, worktree, task.verify, testTimeoutMs);
      const regression = task.regression ?? repo.regression ?? [];
      result.test.regression = await runCommands(task, worktree, regression, testTimeoutMs);
    }
    result.test.durationMs = totalDuration([...result.test.verify, ...result.test.regression]);
    result.score = scoreRepair({
      task,
      changed,
      verifyResults: result.test.verify,
      regressionResults: result.test.regression,
      testPatchError: patchError,
      agentOk,
    });
  } else {
    result.score = scoreComprehension({
      answer,
      changed,
      evidence: task.goldEvidence,
      agentOk,
    });
  }
  if (goalStudy) {
    const marker = [...answer.matchAll(/^GOAL_COMPLETION:\s*(true|false|unknown)\s*$/gm)].at(
      -1,
    )?.[1];
    result.goalEvaluationInput = {
      runId,
      model,
      baseCommit: task.baseCommit,
      protocolHash,
      timeoutMs,
      handoffTrial,
      repetition,
      condition,
      evidenceKind: "live",
      ...(agent.handoffObservation?.attempted
        ? {
            handoffSuccess:
              agent.handoffObservation.delivered &&
              result.score.solved === true &&
              (result.score.scopeViolations?.length ?? 0) === 0 &&
              (result.score.testFilesTouchedByAgent?.length ?? 0) === 0,
          }
        : {}),
      completionClaim: marker === "true" ? true : marker === "false" ? false : null,
      agentOk,
      controllerVerificationMs:
        agent.goalObservation?.verificationMs ??
        (["baseline", "plan"].includes(condition) ? 0 : undefined),
      task: {
        id: task.id,
        family: task.family,
        scopePaths: task.scopePaths,
        goldEvidence: task.goldEvidence,
      },
      changed,
      answer,
      verifyResults: result.test.verify,
      regressionResults: result.test.regression,
      testPatchError: result.test.patchError,
      ...(agent.goalObservation
        ? {
            goalStatus: agent.goalObservation.status,
            intentDebtCount: agent.goalObservation.intentDebtCount,
          }
        : {}),
    };
  }
  return result;
}

async function validateTask({
  task,
  repo,
  bare,
  worktree,
  setupCache,
  skipSetup,
  setupTimeoutMs,
  testTimeoutMs,
}) {
  await ensureWorktree({ repo, bare, worktree, commit: task.baseCommit });
  if (task.family === "comprehension") {
    const missingPaths = [];
    const missingSymbols = [];
    const contents = [];
    for (const path of task.goldEvidence.paths) {
      if (!(await exists(join(worktree, path)))) {
        missingPaths.push(path);
      } else {
        contents.push(await readFile(join(worktree, path), "utf8"));
      }
    }
    const joined = contents
      .join("\n")
      .toLowerCase()
      .replaceAll(/[^a-z0-9]/g, "");
    for (const symbol of task.goldEvidence.symbols) {
      const normalized = symbol.toLowerCase().replaceAll(/[^a-z0-9]/g, "");
      if (!joined.includes(normalized)) missingSymbols.push(symbol);
    }
    const valid = missingPaths.length === 0 && missingSymbols.length === 0;
    return {
      taskId: task.id,
      family: task.family,
      valid,
      detail: valid
        ? "gold paths and symbols exist at the pinned revision"
        : `missing paths: ${missingPaths.join(", ") || "none"}; missing symbols: ${missingSymbols.join(", ") || "none"}`,
    };
  }
  const setup = await setupOnce({
    task,
    worktree,
    repo,
    setupCache,
    skipSetup,
    setupTimeoutMs,
  });
  let baseFailed = false;
  let goldPassed = false;
  let detail = "";
  try {
    await applyPatch(worktree, task.hiddenTestPatchText, `${task.id} hidden tests`);
    const base = await runCommands(task, worktree, task.verify, testTimeoutMs);
    baseFailed = base.length > 0 && base.some((item) => item.exitCode !== 0);
    await applyPatch(worktree, task.goldPatchText, `${task.id} gold patch`);
    const gold = await runCommands(task, worktree, task.verify, testTimeoutMs);
    goldPassed = gold.length > 0 && gold.every((item) => item.exitCode === 0);
    detail = `base failed: ${baseFailed}; gold passed: ${goldPassed}; setup: ${setup.ms}ms`;
  } catch (error) {
    detail = error instanceof Error ? error.message : String(error);
  }
  return {
    taskId: task.id,
    family: task.family,
    valid: baseFailed && goldPassed,
    detail,
  };
}

async function validate({ manifest, options, tasks, out, cache }) {
  const setupCache = new Set();
  const validationTasks = [];
  const worktrees = [];
  const setupTimeoutMs = numberOption(
    options,
    "setup_timeout",
    manifest.setupTimeoutMs ?? 15 * 60 * 1000,
  );
  const testTimeoutMs = numberOption(
    options,
    "test_timeout",
    manifest.testTimeoutMs ?? 10 * 60 * 1000,
  );
  try {
    for (const task of tasks) {
      const repo = { id: task.repo, ...manifest.repos[task.repo] };
      const bare = await ensureBareRepo(repo, cache);
      const worktree = join(out, "validation-worktrees", task.id);
      worktrees.push({ bare, worktree });
      const item = await validateTask({
        task,
        repo,
        bare,
        worktree,
        setupCache,
        skipSetup: options.skip_setup === true,
        setupTimeoutMs,
        testTimeoutMs,
      });
      validationTasks.push(item);
      log(`${item.valid ? "PASS" : "FAIL"} ${task.id}: ${item.detail}`);
    }
  } finally {
    if (!options.keep_worktrees) {
      for (const item of worktrees) await removeWorktree(item.bare, item.worktree);
    }
  }
  const validation = {
    generatedAt: new Date().toISOString(),
    model: manifest.model,
    datasetHash: manifest.datasetHash,
    tasks: validationTasks,
    valid: validationTasks.every((item) => item.valid),
  };
  await writeArtifact(out, "validation.json", validation);
  log(JSON.stringify(validation, null, 2));
  if (!validation.valid) process.exitCode = 1;
}

async function runBenchmark({ manifest, options, tasks, out, cache }) {
  const conditions = selectedConditions(options);
  const repetitions = numberOption(options, "repetitions", manifest.repetitions);
  if (!Number.isInteger(repetitions) || repetitions < 1 || repetitions > 5) {
    throw new Error("--repetitions must be an integer from 1 to 5");
  }
  const pinnedModel = stringOption(options, "model", manifest.model);
  const driver = stringOption(options, "driver", pinnedModel.split("/", 1)[0] || "opencode");
  if (!["opencode", "codex", "antigravity"].includes(driver))
    throw new Error("--driver must be opencode, codex, or antigravity");
  const budget = numberOption(options, "budget", manifest.maxTokens);
  const timeoutMs = numberOption(options, "timeout", manifest.timeoutMs ?? 15 * 60 * 1000);
  const setupTimeoutMs = numberOption(
    options,
    "setup_timeout",
    manifest.setupTimeoutMs ?? 15 * 60 * 1000,
  );
  const testTimeoutMs = numberOption(
    options,
    "test_timeout",
    manifest.testTimeoutMs ?? 10 * 60 * 1000,
  );
  const cli = stringOption(
    options,
    "cli",
    stringOption(options, "opencode", driver === "antigravity" ? "agy" : driver),
  );
  const info = await preflight({ driver, cli, model: pinnedModel, root: REPO_ROOT });
  const protocolHash = conditions.some((item) =>
    ["plan", "goal-contract", "adaptive-verification"].includes(item),
  )
    ? await goalProtocolHash(REPO_ROOT)
    : null;
  const lock = {
    benchmark: manifest.benchmark,
    model: pinnedModel,
    datasetHash: manifest.datasetHash,
    cliVersion: info.cliVersion,
    driver,
    conditions,
    handoffTrial: options.handoff_trial === true,
    repetitions,
    budget,
    timeoutMs,
    protocolHash,
    tasks: manifest.tasks.map((task) => ({
      id: task.id,
      repo: task.repo,
      family: task.family,
      baseCommit: task.baseCommit,
      hiddenTestPatch: task.hiddenTestPatch,
      goldPatch: task.goldPatch,
    })),
  };
  const previousLockPath = join(out, "manifest.lock.json");
  if (options.resume && (await exists(previousLockPath))) {
    const previousLock = await readJson(previousLockPath);
    for (const key of [
      "model",
      "datasetHash",
      "cliVersion",
      "driver",
      "budget",
      "timeoutMs",
      "handoffTrial",
      "protocolHash",
    ]) {
      if ((previousLock[key] ?? null) !== (lock[key] ?? null))
        throw new Error(`Cannot resume with a changed evaluation ${key}.`);
    }
  }
  await writeArtifact(out, "manifest.lock.json", lock);

  const resultsPath = join(out, "results.jsonl");
  if (!options.resume) await rm(resultsPath, { force: true });
  const existing = options.resume ? await loadResults(resultsPath) : [];
  if (existing.some((item) => Boolean(item.handoffTrial) !== (options.handoff_trial === true)))
    throw new Error("Cannot resume with a different handoff trial policy.");
  if (
    conditions.some((item) => ["plan", "goal-contract", "adaptive-verification"].includes(item)) &&
    existing.some((item) => !item.goalEvaluationInput)
  )
    throw new Error(
      "Goal study resume requires its own output directory; legacy results cannot be reused as matched goal attempts.",
    );
  const completed = new Set(
    existing.map((result) => resultKey(result.taskId, result.condition, result.repetition)),
  );
  const results = existing.filter(
    (result) =>
      tasks.some((task) => task.id === result.taskId) && conditions.includes(result.condition),
  );
  const setupCache = new Set();
  const worktrees = [];
  for (const task of tasks) {
    const repo = { id: task.repo, ...manifest.repos[task.repo] };
    const bare = await ensureBareRepo(repo, cache);
    for (const condition of conditions) {
      const worktree = join(out, "worktrees", `${task.id}-${condition}`);
      worktrees.push({ bare, worktree });
      for (let repetition = 1; repetition <= repetitions; repetition += 1) {
        const key = resultKey(task.id, condition, repetition);
        if (completed.has(key)) {
          log(`SKIP ${key}`);
          continue;
        }
        log(`RUN ${key}`);
        let result;
        try {
          result = await runOne({
            protocolHash,
            handoffTrial: options.handoff_trial === true,
            goalStudy: conditions.some((item) =>
              ["plan", "goal-contract", "adaptive-verification"].includes(item),
            ),
            task,
            repo,
            bare,
            worktree,
            condition,
            repetition,
            model: pinnedModel,
            budget,
            timeoutMs,
            setupTimeoutMs,
            testTimeoutMs,
            driver,
            cli,
            out,
            setupCache,
            skipSetup: options.skip_setup === true,
          });
        } catch (error) {
          if (!(error instanceof AgentProviderUnavailableError)) throw error;
          const stopped = {
            runId: key,
            stoppedAt: new Date().toISOString(),
            model: pinnedModel,
            message: error.message,
            retryAfterMs: error.retryAfterMs,
            retryAfter:
              error.retryAfterMs === null
                ? null
                : new Date(Date.now() + error.retryAfterMs).toISOString(),
          };
          await writeArtifact(out, "agent-unavailable.json", stopped);
          log(`STOP ${key}: ${error.message}`);
          throw error;
        }
        results.push(result);
        await appendJsonl(resultsPath, result);
        log(
          `DONE ${key}: solved=${result.score?.solved === true} tests=${result.test.verify.map((item) => item.exitCode).join(",") || "n/a"}`,
        );
      }
    }
  }
  if (!options.keep_worktrees) {
    for (const item of worktrees) await removeWorktree(item.bare, item.worktree);
  }
  const validationPath = stringOption(options, "validation", join(out, "validation.json"));
  let validation = null;
  if (await exists(validationPath)) validation = await readJson(validationPath);
  if (validation) await writeArtifact(out, "validation.json", validation);
  const report = buildReport({
    manifest: { ...manifest, model: pinnedModel, tasks, repetitions },
    results,
    validation,
    generatedAt: new Date().toISOString(),
  });
  await writeJson(join(out, "report.json"), stripForJson(report));
  await writeText(join(out, "report.md"), renderMarkdown(report));
  if (results.some((item) => item.goalEvaluationInput))
    await writeJson(
      join(out, "goal-report.json"),
      buildGoalEvaluation(
        results.flatMap((item) => (item.goalEvaluationInput ? [item.goalEvaluationInput] : [])),
      ),
    );
  log(
    JSON.stringify(
      {
        out,
        runs: results.length,
        planned: tasks.length * repetitions * conditions.length,
        report: join(out, "report.md"),
      },
      null,
      2,
    ),
  );
}

async function analyze({ manifest, options, out }) {
  const resultsPath = join(out, "results.jsonl");
  const results = await loadResults(resultsPath);
  if (results.length === 0) throw new Error(`No results found at ${resultsPath}`);
  const validationPath = stringOption(options, "validation", join(out, "validation.json"));
  const validation = (await exists(validationPath)) ? await readJson(validationPath) : null;
  const report = buildReport({
    manifest,
    results,
    validation,
    generatedAt: new Date().toISOString(),
  });
  await writeJson(join(out, "report.json"), stripForJson(report));
  await writeText(join(out, "report.md"), renderMarkdown(report));
  if (results.some((item) => item.goalEvaluationInput))
    await writeJson(
      join(out, "goal-report.json"),
      buildGoalEvaluation(
        results.flatMap((item) => (item.goalEvaluationInput ? [item.goalEvaluationInput] : [])),
      ),
    );
  log(JSON.stringify({ out, runs: results.length, report: join(out, "report.md") }, null, 2));
}

async function main() {
  const options = argsFrom(process.argv);
  if (options.help) {
    log(usage());
    return;
  }
  const manifest = await loadManifest(resolve(stringOption(options, "manifest", DEFAULT_MANIFEST)));
  const out = resolve(stringOption(options, "out", join(EXPERIMENT_ROOT, "results", "latest")));
  const cache = resolve(stringOption(options, "cache", join(EXPERIMENT_ROOT, ".cache")));
  const tasks = selectTasks(manifest, options);
  await ensureDir(out);

  if (options.analyze) {
    await analyze({ manifest, options, out });
    return;
  }
  if (options.validate) {
    await validate({ manifest, options, tasks, out, cache });
    return;
  }
  if (options.dry_run) {
    const conditions = selectedConditions(options);
    const repetitions = numberOption(options, "repetitions", manifest.repetitions);
    log(
      JSON.stringify(
        {
          benchmark: manifest.benchmark,
          model: manifest.model,
          datasetHash: manifest.datasetHash,
          repetitions,
          conditions,
          out,
          cache,
          tasks: tasks.map((task) => ({
            id: task.id,
            repo: task.repo,
            family: task.family,
            baseCommit: task.baseCommit,
            setup: task.repoConfig.setup ?? [],
            verify: task.verify,
            regression: task.regression ?? task.repoConfig.regression ?? [],
          })),
        },
        null,
        2,
      ),
    );
    return;
  }
  await runBenchmark({ manifest, options, tasks, out, cache });
}

main().catch((error) => {
  console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
  process.exitCode = 1;
});
