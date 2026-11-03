import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { extractJsonEvents, run } from "./core.mjs";

let sdkPromise;

export class AgentProviderUnavailableError extends Error {
  constructor(message, { retryAfterMs = null, result = null } = {}) {
    super(message);
    this.name = "AgentProviderUnavailableError";
    this.retryAfterMs = retryAfterMs;
    this.result = result;
  }
}

/**
 * OpenCode reports provider failures as a JSON `error` event and still exits
 * with a regular status. Treat them as unavailable infrastructure, not as an
 * agent attempt: otherwise a quota/auth outage silently becomes a long run of
 * false "unsolved" results.
 */
export function detectProviderFailure(stdout) {
  for (const line of String(stdout ?? "").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("{")) continue;
    let event;
    try {
      event = JSON.parse(trimmed);
    } catch {
      continue;
    }
    const error = event?.error;
    const errorMessage =
      typeof error === "string" ? error : String(error?.message ?? "");
    const quotaFailure =
      event?.error_code === 429 ||
      event?.status === "RESOURCE_EXHAUSTED" ||
      /quota reached|resource_exhausted/i.test(errorMessage);
    if (
      quotaFailure ||
      (event.type === "error" &&
        error &&
        typeof error === "object" &&
        (String(error.type ?? "").startsWith("provider.") || error.status === 429))
    ) {
      return {
        type: String(error?.type ?? (quotaFailure ? "provider.quota_exhausted" : "provider.error")),
        status: error?.status ?? event?.error_code ?? null,
        message: errorMessage || String(event?.short_error ?? "provider unavailable"),
        retryAfterMs:
          Number.isFinite(Number(event.retryAfterMs)) && Number(event.retryAfterMs) > 0
            ? Number(event.retryAfterMs)
            : null,
      };
    }
  }
  return null;
}

function throwIfProviderFailed(result) {
  const failure = detectProviderFailure(result?.stdout);
  if (!failure) return result;
  const retry =
    failure.retryAfterMs === null
      ? ""
      : `; retry after ${new Date(Date.now() + failure.retryAfterMs).toISOString()}`;
  throw new AgentProviderUnavailableError(
    `${failure.type} (${failure.status ?? "no status"}): ${failure.message}${retry}`,
    { retryAfterMs: failure.retryAfterMs, result },
  );
}

function loadSdk(root) {
  if (!sdkPromise) {
    sdkPromise = import(pathToFileURL(join(root, "packages/sdk/dist/index.js")).href);
  }
  return sdkPromise;
}

function runtimeModel(driver, model) {
  const prefix = `${driver}/`;
  return model.startsWith(prefix) ? model.slice(prefix.length) : model;
}

function commandSpec({ driver, cli, model, prompt, worktree, timeoutMs }) {
  const selected = driver ?? "opencode";
  if (selected === "codex") {
    return {
      command: cli ?? "codex",
      args: [
        "-a", "never", "exec", "--ephemeral", "--json", "--model", runtimeModel(selected, model),
        "-s", "workspace-write", "-C", worktree, "--skip-git-repo-check", prompt,
      ],
    };
  }
  if (selected === "antigravity") {
    return {
      command: cli ?? "agy",
      args: [
        `--print=${prompt}`, "--model", runtimeModel(selected, model), "--output-format", "json",
        "--mode", "accept-edits", "--dangerously-skip-permissions", "--print-timeout",
        `${Math.max(1, Math.ceil(timeoutMs / 1000))}s`, "--project", worktree,
      ],
    };
  }
  return {
    command: cli ?? "opencode",
    args: ["run", prompt, "--model", model, "--format", "json", "--auto"],
  };
}

function usageFromOutput(stdout, driver) {
  const events = extractJsonEvents(stdout);
  const usage = driver === "codex"
    ? events.findLast((event) => event.type === "turn.completed")?.usage
    : events.findLast((event) => event.usage)?.usage;
  if (!usage || typeof usage !== "object") return null;
  const inputTokens = Number(usage.input_tokens ?? 0);
  const outputTokens = Number(usage.output_tokens ?? 0);
  const reasoningTokens = Number(usage.reasoning_output_tokens ?? usage.thinking_tokens ?? 0);
  const cachedInputTokens = Number(usage.cached_input_tokens ?? usage.cache_read_tokens ?? 0);
  const totalTokens = Number(usage.total_tokens ?? inputTokens + outputTokens);
  return {
    inputTokens: Number.isFinite(inputTokens) ? inputTokens : null,
    outputTokens: Number.isFinite(outputTokens) ? outputTokens : null,
    reasoningTokens: Number.isFinite(reasoningTokens) ? reasoningTokens : null,
    cachedInputTokens: Number.isFinite(cachedInputTokens) ? cachedInputTokens : null,
    totalTokens: Number.isFinite(totalTokens) ? totalTokens : null,
    provenance: "reported",
  };
}

function directSession({ driver, model, result }) {
  return {
    id: null,
    status: result.exitCode === 0 && !result.timedOut ? "completed" : "failed",
    exitCode: result.exitCode,
    model,
    tokenUsage: usageFromOutput(result.stdout, driver),
    error: result.exitCode === 0 ? null : result.stderr || null,
  };
}

export async function preflight({ driver = "opencode", cli, model, root }) {
  const selected = driver;
  const version = await run(cli ?? (selected === "antigravity" ? "agy" : selected), ["--version"], root, { timeoutMs: 30_000 });
  if (version.exitCode !== 0) {
    throw new Error(`${selected} preflight failed: ${version.stderr || version.stdout}`);
  }
  if (selected === "opencode") {
    const models = await run(cli ?? "opencode", ["models"], root, { timeoutMs: 60_000 });
    if (models.exitCode !== 0) {
      throw new Error(`Could not list OpenCode models: ${models.stderr || models.stdout}`);
    }
    const available = new Set(String(models.stdout ?? "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean));
    if (!available.has(model)) throw new Error(`Pinned model ${model} is not available in this OpenCode installation`);
  }
  try {
    await loadSdk(root);
  } catch (error) {
    throw new Error(
      `The built SDK is required for the CodeAtlas arm; run "pnpm build" first. ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  return {
    cliVersion: String(version.stdout ?? "").trim() || String(version.stderr ?? "").trim(),
    driver: selected,
  };
}

function sessionRecord(session) {
  if (!session) return null;
  return {
    id: session.id,
    status: session.status,
    exitCode: session.exitCode ?? null,
    model: session.model ?? null,
    tokenUsage: session.tokenUsage ?? null,
    error: session.error ?? null,
  };
}

export async function runBaseline({ task, worktree, model, driver, cli, timeoutMs }) {
  const spec = commandSpec({ driver, cli, model, prompt: task.brief, worktree, timeoutMs });
  const result = await run(spec.command, spec.args, worktree, { timeoutMs });
  throwIfProviderFailed(result);
  return {
    condition: "baseline",
    result: { ...result, command: spec.command, args: spec.args },
    packet: null,
    session: directSession({ driver, model, result }),
    indexMs: 0,
    packetMs: 0,
    agentMs: result.durationMs,
  };
}

export async function runCodeAtlas({ task, worktree, model, driver, cli, budget, root, timeoutMs }) {
  const sdk = await loadSdk(root);
  const indexStarted = Date.now();
  const indexed = await sdk.indexProject({ repositoryPath: worktree, mode: "build" });
  if (!indexed.ok) {
    throw new Error(`CodeAtlas indexing failed: ${indexed.error.message}`);
  }
  const indexMs = Date.now() - indexStarted;
  const context = sdk.createContextSDK({ repositoryPath: worktree });
  const sessions = sdk.createSessionManager();
  const integration = sdk.createContextIntegration({ context, sessions });
  let packet = null;
  let packetMs = 0;
  let session = null;
  let output;
  let finished;
  let launchError;
  try {
    // The indexer stores hashes only for files the scanner admits, while the
    // freshness probe scans the whole tree. Unsupported files such as
    // package.json, README, and workflow YAML therefore appear as "added" on
    // every repository. Accept that known probe limitation only when no
    // indexed source file is changed, added, or deleted; otherwise fail closed.
    const freshness = await context.freshness();
    const sourceLike = /\.(?:[cm]?[jt]sx?|py|go|java|cs|rs)$/i;
    const staleSource = [
      ...(freshness.changed ?? []),
      ...(freshness.deleted ?? []),
      ...(freshness.added ?? []).filter((path) => sourceLike.test(path)),
    ];
    if (staleSource.length > 0) {
      throw new Error(
        `CodeAtlas index is stale for indexed source: ${staleSource.slice(0, 8).join(", ")}`,
      );
    }
    const requireFresh = freshness.state === "fresh";
    const packetStarted = Date.now();
    packet = await sdk.buildWorkPacket(context, {
      task: task.brief,
      scopePaths: task.scopePaths,
      maxTokens: budget,
      requireFresh,
      verificationRequired: task.family === "repair",
    });
    packetMs = Date.now() - packetStarted;
    if (driver !== "opencode") {
      const rendered = sdk.renderWorkPacket(packet);
      const spec = commandSpec({ driver, cli, model, prompt: rendered, worktree, timeoutMs });
      const direct = await run(spec.command, spec.args, worktree, { timeoutMs });
      throwIfProviderFailed(direct);
      return {
        condition: "codeatlas",
        result: { ...direct, command: spec.command, args: spec.args },
        packet: packet ? {
          id: packet.id, freshness: packet.freshness, freshnessAccepted: !requireFresh,
          budget: packet.budget, evidence: packet.evidence?.length ?? 0,
          deferred: packet.evidence?.filter((item) => item.deferred).length ?? 0,
        } : null,
        session: directSession({ driver, model, result: direct }),
        indexMs, packetMs, agentMs: direct.durationMs,
      };
    }
    const launch = await integration.launch({
      task: task.brief,
      // The integration rebuilds the packet for delivery; pass every input the
      // measured packet above uses, or the delivered packet silently differs
      // from the one the report describes.
      scopePaths: task.scopePaths,
      verificationRequired: task.family === "repair",
      provider: "opencode",
      repositoryPath: worktree,
      deliveryMode: "workPacket",
      maxTokens: budget,
      requireFresh,
      args: ["--model", model, "--format", "json", "--auto"],
      captureOutput: true,
    });
    if (!launch.ok) {
      launchError = launch.error.message;
      throw new Error(`CodeAtlas launch failed: ${launchError}`);
    }
    session = launch.value;
    const agentStarted = Date.now();
    finished = await sessions.waitForSession(session.id, timeoutMs);
    const agentMs = Date.now() - agentStarted;
    session = sessions.getSession(session.id) ?? session;
    output = sessions.getSessionOutput(session.id);
    const result = {
      command: "opencode",
      args: ["run", "<work-packet>", "--model", model, "--format", "json", "--auto"],
      exitCode: finished.ok ? (session?.exitCode ?? 1) : 1,
      stdout: output?.stdout ?? "",
      stderr: output?.stderr ?? (finished.ok ? "" : (finished.error?.message ?? launchError ?? "")),
      durationMs: agentMs,
      timedOut: !finished.ok,
    };
    throwIfProviderFailed(result);
    return {
      condition: "codeatlas",
      result,
      packet: packet
        ? {
            id: packet.id,
            freshness: packet.freshness,
            freshnessAccepted: !requireFresh,
            budget: packet.budget,
            evidence: packet.evidence?.length ?? 0,
            deferred: packet.evidence?.filter((item) => item.deferred).length ?? 0,
          }
        : null,
      session: sessionRecord(session),
      indexMs,
      packetMs,
      agentMs,
    };
  } finally {
    await sessions.shutdown();
    context.close();
  }
}
