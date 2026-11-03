import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, relative, resolve, sep } from "node:path";

/* global clearTimeout, console, process, setTimeout */

export const MAX_CAPTURE = 32 * 1024 * 1024;
export const MAX_REPORT_TEXT = 24000;

export function argsFrom(argv) {
  const options = {};
  for (let index = 2; index < argv.length; index += 1) {
    const key = argv[index];
    if (!key.startsWith("--")) throw new Error(`Unexpected argument: ${key}`);
    const name = key.slice(2).replaceAll("-", "_");
    const value = argv[index + 1];
    if (value === undefined || value.startsWith("--")) {
      options[name] = true;
    } else {
      options[name] = value;
      index += 1;
    }
  }
  return options;
}

export function required(options, name) {
  const value = options[name];
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`Missing --${name.replaceAll("_", "-")}`);
  }
  return value;
}

export function stringOption(options, name, fallback) {
  const value = options[name];
  return typeof value === "string" && value.length > 0 ? value : fallback;
}

export function numberOption(options, name, fallback) {
  if (options[name] === undefined) return fallback;
  const value = Number(options[name]);
  if (!Number.isFinite(value)) throw new Error(`--${name.replaceAll("_", "-")} must be a number`);
  return value;
}

export function bounded(text, limit = MAX_REPORT_TEXT) {
  return String(text ?? "").slice(0, limit);
}

export function sanitize(text) {
  return bounded(text)
    .replaceAll(/sk-[A-Za-z0-9_-]{20,}/g, "[REDACTED_TOKEN]")
    .replaceAll(/AKIA[0-9A-Z]{16}/g, "[REDACTED_AWS_KEY]")
    .replaceAll(/gh[pousr]_[A-Za-z0-9]{20,}/g, "[REDACTED_GITHUB_TOKEN]")
    .replaceAll(/-----BEGIN [^-]+-----[\s\S]*?-----END [^-]+-----/g, "[REDACTED_PRIVATE_KEY]");
}

export function shouldRedactEnv() {
  return true;
}

export function agentEnv(extra = {}) {
  return {
    ...process.env,
    CI: "1",
    COREPACK_ENABLE_DOWNLOAD_PROMPT: "0",
    npm_config_yes: "true",
    ...extra,
  };
}

export function run(command, args = [], cwd, options = {}) {
  return new Promise((resolvePromise) => {
    const started = Date.now();
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    let settled = false;
    let timer;
    let hardKill;
    const child = spawn(command, args, {
      cwd,
      env: agentEnv(options.env),
      // OpenCode reads stdin when it is a pipe; an ignored stdin keeps `run`
      // non-interactive without waiting for an EOF that a caller never sends.
      stdio: ["ignore", "pipe", "pipe"],
    });
    const finish = (exitCode, spawnError) => {
      if (settled) return;
      settled = true;
      if (timer !== undefined) clearTimeout(timer);
      if (hardKill !== undefined) clearTimeout(hardKill);
      resolvePromise({
        command,
        args,
        exitCode,
        stdout,
        stderr: spawnError === undefined ? stderr : `${stderr}\n${spawnError.message}`.trim(),
        durationMs: Date.now() - started,
        timedOut,
      });
    };
    const capture = (target, chunk) => {
      const next = target + chunk.toString();
      if (next.length > MAX_CAPTURE) {
        timedOut = true;
        child.kill("SIGKILL");
        return target;
      }
      return next;
    };
    child.stdout?.on("data", (chunk) => {
      stdout = capture(stdout, chunk);
    });
    child.stderr?.on("data", (chunk) => {
      stderr = capture(stderr, chunk);
    });
    child.on("error", (error) => finish(1, error));
    child.on("close", (code, signal) => {
      if (timedOut) finish(124);
      else finish(code ?? (signal === null ? 1 : 1));
    });
    timer = setTimeout(
      () => {
        timedOut = true;
        child.kill("SIGTERM");
        hardKill = setTimeout(() => child.kill("SIGKILL"), 5000);
        hardKill.unref?.();
      },
      options.timeoutMs ?? 5 * 60 * 1000,
    );
    timer.unref?.();
  });
}

export function git(cwd, args, timeoutMs = 2 * 60 * 1000) {
  return run("git", args, cwd, { timeoutMs });
}

export async function ensureDir(path) {
  await mkdir(path, { recursive: true });
}

export async function readJson(path) {
  return JSON.parse(await readFile(path, "utf8"));
}

export async function writeJson(path, value) {
  await ensureDir(dirname(path));
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`);
}

export async function writeText(path, value) {
  await ensureDir(dirname(path));
  await writeFile(path, value);
}

export async function appendJsonl(path, value) {
  await ensureDir(dirname(path));
  await writeFile(path, `${JSON.stringify(value)}\n`, { flag: "a" });
}

export function hashText(value) {
  return createHash("sha256").update(String(value)).digest("hex");
}

export function shortHash(value) {
  return hashText(value).slice(0, 16);
}

export function toPosix(path) {
  return path.split(sep).join("/");
}

export function repoRelative(root, path) {
  return toPosix(relative(root, resolve(path)));
}

export function patchPaths(patch) {
  const paths = new Set();
  for (const line of String(patch).split("\n")) {
    const match = /^diff --git a\/(.+?) b\//.exec(line);
    if (match?.[1]) paths.add(match[1]);
  }
  return [...paths];
}

export function isWithinScope(path, scopePaths) {
  if (!Array.isArray(scopePaths) || scopePaths.length === 0) return false;
  return scopePaths.some((scope) => path === scope || path.startsWith(`${scope}/`));
}

export function normalizePath(value) {
  return String(value ?? "")
    .trim()
    .replaceAll("\\", "/")
    .replace(/^\.\//, "")
    .replace(/^\/+/, "");
}

export function normalizeSymbol(value) {
  return String(value ?? "")
    .toLowerCase()
    .replaceAll(/[^a-z0-9]/g, "");
}

export function parseAgentText(stdout) {
  const textParts = [];
  const nonTextParts = [];
  const lines = String(stdout ?? "").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("{")) {
      if (trimmed.length > 0) nonTextParts.push(line);
      continue;
    }
    try {
      const event = JSON.parse(trimmed);
      if (event?.type === "text" && typeof event.part?.text === "string") {
        textParts.push(event.part.text);
      } else if (event?.item?.type === "agent_message" && typeof event.item.text === "string") {
        textParts.push(event.item.text);
      } else if (typeof event?.response === "string") {
        textParts.push(event.response);
      } else if (typeof event?.text === "string" && event.type !== "error") {
        textParts.push(event.text);
      } else if (event?.type === "error" && typeof event.error === "string") {
        nonTextParts.push(event.error);
      }
    } catch {
      nonTextParts.push(line);
    }
  }
  if (textParts.length > 0) return textParts.join("\n").trim();
  return nonTextParts.join("\n").trim();
}

export function extractJsonEvents(stdout) {
  const events = [];
  for (const line of String(stdout ?? "").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("{")) continue;
    try {
      events.push(JSON.parse(trimmed));
    } catch {
      // Not a JSON event.
    }
  }
  return events;
}

export function statusPath(line) {
  if (line.length < 4) return "";
  let path = line.slice(3).trim();
  if (path.includes(" -> ")) path = path.split(" -> ").at(-1) ?? path;
  return normalizePath(path.replace(/^"|"$/g, ""));
}

export function parseChangedFiles(statusOutput) {
  return String(statusOutput ?? "")
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => line.length > 0)
    .map(statusPath)
    .filter((path) => path.length > 0);
}

export function formatCount(value) {
  return Number.isFinite(value) ? String(value) : "0";
}

export function log(message) {
  console.log(message);
}
