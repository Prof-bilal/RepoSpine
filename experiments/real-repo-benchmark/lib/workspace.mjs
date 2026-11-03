import { access, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ensureDir, git, patchPaths, run } from "./core.mjs";

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

function must(result, label) {
  if (result.exitCode !== 0) {
    throw new Error(`${label} failed (${result.exitCode}): ${result.stderr || result.stdout}`);
  }
  return result;
}

export async function ensureBareRepo(repo, cacheDir) {
  const bare = join(cacheDir, "repos", `${repo.id}.git`);
  if (!(await exists(bare))) {
    await ensureDir(join(cacheDir, "repos"));
    must(
      await run("git", ["clone", "--filter=blob:none", "--no-checkout", repo.url, bare], cacheDir, {
        timeoutMs: 10 * 60 * 1000,
      }),
      `Clone ${repo.id}`,
    );
  }
  return bare;
}

export async function ensureCommit(bare, repoId, commit) {
  const hasCommit = await git(bare, ["cat-file", "-e", `${commit}^{commit}`], 30_000);
  if (hasCommit.exitCode === 0) return;
  const fetched = await git(bare, ["fetch", "--depth=1", "origin", commit], 10 * 60 * 1000);
  if (fetched.exitCode !== 0) {
    throw new Error(`Could not fetch ${repoId}@${commit}: ${fetched.stderr}`);
  }
}

export async function resetWorktree(bare, worktree, commit) {
  const gitDir = join(worktree, ".git");
  if (!(await exists(gitDir))) {
    await rm(worktree, { recursive: true, force: true });
    await ensureDir(join(worktree, ".."));
    must(
      await git(bare, ["worktree", "add", "--detach", worktree, commit], 10 * 60 * 1000),
      `Create worktree ${worktree}`,
    );
  }
  must(await git(worktree, ["reset", "--hard", commit]), `Reset ${worktree}`);
  must(
    await git(worktree, [
      "clean",
      "-fd",
      "-e",
      "node_modules",
      "-e",
      "package-lock.json",
      "-e",
      ".pnpm-store",
      "-e",
      ".codeatlas",
    ]),
    `Clean ${worktree}`,
  );
  await rm(join(worktree, ".codeatlas"), { recursive: true, force: true });
  await rm(join(worktree, "coverage"), { recursive: true, force: true });
}

export async function setupWorktree(task, worktree, timeoutMs) {
  const results = [];
  for (const command of task.setup ?? []) {
    const result = await run(command.command, command.args ?? [], worktree, { timeoutMs });
    results.push({
      command: command.command,
      args: command.args ?? [],
      exitCode: result.exitCode,
      timedOut: result.timedOut,
      durationMs: result.durationMs,
      stderr: result.stderr.slice(-4000),
    });
    if (result.exitCode !== 0) {
      throw new Error(
        `Setup failed for ${task.id} (${result.exitCode}): ${result.stderr || result.stdout}`,
      );
    }
  }
  return results;
}

export async function applyPatch(worktree, patchText, patchLabel) {
  const paths = patchPaths(patchText);
  for (const path of paths) {
    const atHead = await git(worktree, ["cat-file", "-e", `HEAD:${path}`], 30_000);
    if (atHead.exitCode === 0) {
      must(await git(worktree, ["restore", "--source=HEAD", "--", path]), `Restore ${path}`);
    } else {
      await rm(join(worktree, path), { recursive: true, force: true });
    }
  }
  const patchFile = join(worktree, ".codeatlas-bench-apply.patch");
  await writeFile(patchFile, patchText);
  try {
    const check = await git(
      worktree,
      ["apply", "--check", "--whitespace=nowarn", patchFile],
      30_000,
    );
    if (check.exitCode !== 0) {
      throw new Error(`${patchLabel} does not apply: ${check.stderr}`);
    }
    must(
      await git(worktree, ["apply", "--whitespace=nowarn", patchFile], 30_000),
      `Apply ${patchLabel}`,
    );
  } finally {
    await rm(patchFile, { force: true });
  }
  return paths;
}

export async function changedFiles(worktree) {
  const status = await git(worktree, ["status", "--porcelain"], 30_000);
  return String(status.stdout ?? "")
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => line.length > 0)
    .map((line) => {
      let path = line.slice(3).trim();
      if (path.includes(" -> ")) path = path.split(" -> ").at(-1) ?? path;
      return path.replace(/^"|"$/g, "");
    })
    .filter((path) => path !== ".codeatlas" && !path.startsWith(".codeatlas/"));
}

export async function changedDiff(worktree) {
  const result = await git(worktree, ["diff", "--binary", "HEAD"], 60_000);
  return result.exitCode === 0 ? result.stdout : "";
}

export async function readWorkspaceFile(worktree, path) {
  return readFile(join(worktree, path), "utf8");
}

export async function removeWorktree(bare, worktree) {
  await git(bare, ["worktree", "remove", "--force", worktree], 60_000);
  await rm(worktree, { recursive: true, force: true });
}
