# CodeAtlas CLI

## Experimental change proofs

`atlas prove begin --input change.json` creates a revision-aware change session.
`atlas prove check/status/verify <changeId>` observes or verifies it; verify needs
`--node <nodeId>`. `--approve-commands` explicitly permits configured build/test
categories for that invocation. `atlas prove <changeId>` emits a receipt and
exits 1 unless proven. `understand --input proposals.json` revises proposals;
`export <changeId>` exports portable state, `import --input exported.json` safely
rebinds intent without trusting old proof, `authorize --input justifications.json`
links edits to intent nodes, `history <changeId>` reads immutable versions and
`watch` continuously invalidates proof.

The additive **goal-satisfaction** surface is `atlas prove goals <changeId>`,
`adopt <changeId> --input goal.json` and `coverage <changeId>`. `--require-goal`
adds a separate exit condition for a receipt: exit 1 unless `goalStatus` is
`SATISFIED`. The default receipt exit behavior is unchanged, and goal status is
`[EXPERIMENTAL]`, never implied by a passing test or by proof `completion`.
See [proof API](../proof-system/08-mcp-api.md) and
[goal satisfaction release evidence](../proof-system/14-goal-satisfaction.md).

`atlas goal` aliases the same proof lifecycle. Its additive operations are:

| Command | Result |
| --- | --- |
| `atlas goal goals <id> --human` | Goal cockpit with evidence labels, blockers, drift and verification queue |
| `atlas goal diff <id> [--from-version N]` | Structural comparison of retained adopted contracts |
| `atlas goal action <id> --input action.json` | Proposed paths, criterion links and scope preflight; exits 1 unless allowed |
| `atlas goal next-action <id>` | Current ranked verification suggestions and blockers |
| `atlas goal baseline <id>` | Last retained satisfied receipt for current intent and current regression state |
| `atlas goal schema` | Goal receipt JSON Schema, without opening repository state |
| `atlas goal receipt <id> --markdown` | Review artifact; proof completion controls exit status unless `--require-goal` |
| `atlas goal gate <id> [--markdown]` | Fresh receipt; exits 1 unless both proof and goal admission pass |
| `atlas goal watch` | Revision observations, intent drift and goal regression JSON events |

An action input is `{"paths":["src/example.ts"],"expectedRevision":"<observed revision>"}`;
the revision is optional but stale supplied revisions fail closed. Preflight is a
scope check, not permission to execute content or a guarantee about external writes.
Redirect receipt artifacts outside the scanned repository. All goal operations
remain experimental; see [delivery audit](../proof-system/15-goal-product-audit.md).

The command-line contract for the `atlas` binary.

> **Status:** the command *surface* exists. **`atlas search` is wired to the
> Context SDK**, **`atlas mcp` starts the MCP server**, **`atlas sessions`
> manages AI agent sessions**, **`atlas usage` reports AI usage &
> credits**, **`atlas tools` is SDK-backed**, **`atlas context` is wired**, and
> **`init`/`build`/`update` run the SDK indexer**. **`atlas explain`** resolves a
> symbol/file/module/concept deterministically (and generates an AI summary only
> with an explicit `--ai` flag when a provider is configured), and **`atlas
> doctor`** runs a diagnostic checklist (exit `1` on failure). The interactive
> **`atlas tui`** is **v2 / not shipped** — its source stays on disk but is
> untracked, and bare `atlas` always prints help. The detailed behavior below is
> the **contract** — flagged **[implemented]** / **[stubbed]** / **[planned]**
> per command.

---

## 1. Invocation

```bash
atlas <command> [options]
atlas --help
atlas --version
```

Options take precedence over environment/config where they overlap.

---

## 2. Command surface

### Existing commands (registered in `apps/cli/src/commands`)

| Command | Current behavior | Target contract |
| ------- | ---------------- | --------------- |
| `atlas init` | **[implemented]** | Initialize and index the current project; supports `repo`, `json`, and `--summaries`. Runs the SDK-owned indexer (`indexProject`, mode `build`). |
| `atlas build` | **[implemented]** | Build/resolve the context index: scan → hash → parse changed files → build graph → persist to the context DB via the SDK indexer (`indexProject`, mode `build`). Reports files/symbols/summaries counts. `--summaries` generates an AI file summary for every parsed file after indexing (explicit opt-in, content-hash cached, persisted to the Summaries table, failures counted not fatal). |
| `atlas update` | **[implemented]** | Incrementally update an existing index via the SDK indexer: reuse hashes, re-parse and merge only `changed`/`added` files, drop `deleted` files. No-op when nothing changed. `--summaries` generates AI summaries for the re-parsed files only. |
| `atlas scan` | **[implemented]** | Show a hierarchical overview of a project tree (files, folders, languages, framework) with **no indexing** — metadata only, via `scanProjectOverview()` from the SDK. Options: `--repo <path>`, `--json`. |
| `atlas search <query...>` | **[implemented]** | Search the index (symbols, files, modules, dependencies, summaries) with ranked, fuzzy-aware results. Options: `repo <path>`, `limit <n>`, `type <kind>` (repeatable), `no-fuzzy`, `json`, `--ai`. `--ai` additionally generates (or reuses stored) AI summaries for the **top 5 file hits** via `summaries.generateFile` — explicit opt-in, content-hash cached, fails cleanly without a configured provider; deterministic hits are unchanged. Reads `.codeatlas/context.db` via the **Context SDK** (`createContextSDK` — see [CONTEXT_SDK.md](./CONTEXT_SDK.md)); errors with exit code `1` when no index exists. |
| `atlas mcp` | **[implemented]** | Start the **MCP server** over stdio for the current project (option `--root <path>` overrides `ATLAS_ROOT`/cwd). `@prof-bilal/atlas-mcp` tools read context through the Context SDK. See [MCP.md](./MCP.md). |
| `atlas sessions` / `atlas sessions list` | **[implemented]** | List tracked AI agent sessions (table). |
| `atlas sessions info <id>` | **[implemented]** | Show details for one session (provider, status, repository, pid, started/ended, exit code). Never prints keys/env. |
| `atlas sessions stop <id>` | **[implemented]** | Gracefully stop a running session (`✓ Session stopped`), then print a **token-impact** report: tokens the session burned (usage records scoped to its session id, read from `.codeatlas/usage.db`), the estimated "without CodeAtlas" baseline (whole-repo source tokens = indexed file bytes ÷ 4), and tokens saved. Tri-state: `unknown` when a figure has no data. `--ai`-free, deterministic. Missing/bad id exits `1` with a message. Sessions are created programmatically via the SDK (`createSessionManager`) or `atlas context launch`. |
| `atlas usage` (bare) | **[implemented]** | Print the usage summary (same as `atlas usage summary`). Reads `.codeatlas/usage.db` via `createUsageService()` from the SDK (ADR-009). See [USAGE.md](./USAGE.md). |
| `atlas usage summary` | **[implemented]** | Totals (events, requests, tokens, cost, avg latency) + budget status. `--json` → `{ statistics, budgets }`. Tri-state rendering: `unknown` where no data, `(estimated)` labels where a figure is an estimate. |
| `atlas usage list` | **[implemented]** | Table of recorded usage events (ID, agent, provider, model, tokens, cost, latency, when); "No usage recorded." when empty. `--json` → `{ records }`; `--provider <provider>` filters. |
| `atlas usage budgets` | **[implemented]** | Per-scope budget status lines; "No budgets." when none. `--json` → `{ budgets }`. |
| `atlas metrics` | **[implemented]** parent command | Local usage & token analytics (`.codeatlas/metrics.json` via the SDK metrics service). Bare `atlas metrics` prints the summary. |
| `atlas metrics show` | **[implemented]** | Summary: repository stats, activity counters, estimated context compression (baseline vs CodeAtlas tokens, savings %), and average scan/search/context latency. `--json` supported. |
| `atlas metrics export` | **[implemented]** | Export metrics to a file: `-o/--output <path>` (default `codeatlas-metrics.json`), `--csv` for daily-history CSV (default `codeatlas-metrics.csv`). |
| `atlas metrics reset` | **[implemented]** | Clear all metrics; requires `--yes` to confirm. |
| `atlas explain <target>` | **[implemented]** | Explain a symbol, file, module, or concept from the index. Deterministic first: a file path resolves to its content + stored summary + dependencies; a module path to `modules.explain`; a symbol name to `getSymbol` + `findReferences` + dependencies; anything else to `getRelevantContext`. `--ai` generates a fresh AI summary (file/module only) via `summaries.generateFile`/`generateModule` — explicit opt-in, fails cleanly without a configured provider. Options `--repo <path>`, `--json`, `--ai`. Exit `1` when no index exists. |
| `atlas doctor` | **[implemented]** | Diagnose installation & project health. Checks: Node runtime `>=22.13.0` (for `node:sqlite`), context index (`createContextSDK.status` + `freshness` + `.codeatlas/manifest.json`), AI agents (`createAgentService.detectAll`), agent MCP registration (`createAgentMcpService.status`), provider sanity + Ollama status (**never prints keys**). PASS/WARN/FAIL output; exit `1` on any FAIL. Options `--repo <path>`, `--json`. |
| `atlas impact <paths...>` | **[implemented]** | Compute the blast radius of changed files: BFS over reverse dependencies (`dependencies.getDependents`), tagging affected tests/docs, with a deterministic risk level (low/medium/high by fan-out ratio). Options: `--max-depth <n>` (0 = unlimited), `--no-tests`, `--no-docs`, `--json`. `--breaking` is accepted but reports that the snapshot diff is a P1 feature. Exit `1` when no index exists or risk is `high`. |
| `atlas trace [stacktrace]` | **[implemented]** | Parse a stack trace (argument, `--file <path>`, or stdin) and ground its `at`-frames against the index, resolving each frame's file to an indexed path. Options: `--file <path>`, `--repo <path>`, `--max-frames <n>` (default 20), `--json`. Exit `1` when no index exists. |
| `atlas verify [task]` | **[implemented]** | Run claim checks (cited files/symbols must exist in the index, plan-target coverage) and configured verification commands (`.codeatlas/verify.json` or `--config <path>`; pre-existing failures flagged, not counted against the answer). Options: `--paths`, `--symbols`, `--plan-targets` (comma-separated), `--refresh-baseline`, `--json`, `--docs` (documentation-drift check: exported symbols vs `docs/` mentions). Exit `1` on a `fail` verdict or missing index. |
| `atlas inspect http <url>` | **[implemented]** | Send one bounded HTTP probe to a running service and report status, latency, headers, and a body preview (256 KB cap). **Localhost-only by default** — non-local targets require explicit `--allow-remote`. Options: `-X/--method <method>`, `-H/--header <key: value>` (repeatable), `-d/--body <body>`, `--timeout <ms>` (default 5000), `--json`. Exit `0`/`1` on probe success/failure. |
| `atlas evaluate` | **[implemented]** | Completion report aggregating pass/warn/fail checks: context index, build config, `.codeatlas/qa/` screenshots, and test-runner config. Options: `--repo <path>`, `--json`. Exit `1` when overall is `fail`. |
| `atlas config` | **[planned]** — not registered | View/edit configuration (providers, keys source, agents, ignored dirs). Keys never printed. |
| `atlas agents` / `atlas agents status` | **[implemented]** | Show each AI coding tool (claude, gemini, codex, opencode, cursor, cline) and whether the CodeAtlas MCP server is registered for it (`createAgentMcpService`). `--json` supported. |
| `atlas agents connect` | **[implemented]** | Register the CodeAtlas MCP server for installed, supported agents. Options: `--target <target>`, `--config-home <path>`, `--dry-run`, `--json`. |
| `atlas providers` | **[implemented]** | Show the status of all AI providers (configured / has key / model, default provider+model). `--json` supported. Keys never printed. |
| `atlas ollama` | **[implemented]** parent command | Connect, inspect, and manage the optional Ollama provider. |
| `atlas ollama status` | **[implemented]** | Show Ollama connection status (connected, mode, base URL, key, selected model). `--json` supported. |
| `atlas ollama connect` | **[implemented]** | Test and save the Ollama connection (local server or Ollama Cloud key); prompts for the key when a TTY is present. Options: `--api-key`, `--base-url`, `--save-key`, `--json`. |
| `atlas ollama disconnect` | **[implemented]** | Clear the saved Ollama connection (env keys kept). |
| `atlas ollama models` | **[implemented]** | List models exposed by the Ollama server. `--json` supported. |
| `atlas ollama use <model>` | **[implemented]** | Select the active Ollama model for context summarization. |
| `atlas tools` | **[implemented]** parent command | Agent Toolkit commands (Direction C — see [AGENT_TOOLKIT.md](../architecture/AGENT_TOOLKIT.md)). |
| `atlas tools search <query>` | **[implemented]** | Search the curated tool registry; `--json` supported. |
| `atlas tools info <tool>` | **[implemented]** | Show registry, trust/security, and installed manifest state; `--json` supported. |
| `atlas tools validate --file <path>` | **[implemented]** | Validate one custom tool definition against the registry schema without writing or installing it. |
| `atlas tools add --file <path>` | **[implemented]** | Validate and persist one custom tool to `.codeatlas/tools-overlay.json`; `--replace` is required to override an existing record. |
| `atlas tools create <name>` | **[implemented]** | Generate and persist a schema-validated custom-tool record from CLI flags (`--description`, `--license`, `--category`, install metadata, repository/docs, and platforms). |
| `atlas tools install <tool>` | **[implemented]** | Show exact plan/trust/risk first; `--yes` provides explicit approval; `--json` supported. |
| `atlas tools remove <tool>` | **[implemented]** | Delegate ecosystem removal and remove the local manifest; `--json` supported. |
| `atlas tools update` | **[implemented]** | Update all installed tools to their latest versions. Skills are updated via `git pull --ff-only`; ecosystem tools (npm/pip/cargo/go) are re-installed through the approved adapter. `--approve` grants blanket approval for the update run; without it, ecosystem tools are skipped and only skills are updated. Reports per-tool status (updated/unchanged/error). `--json` supported. |
| `atlas tools doctor` | **[implemented]** | Reconcile installed manifests, integration state, and trust; `--json` supported. |
| `atlas tools configure <tool>` | **[implemented]** | Configure only installed agents/hosts declared by the tool; `--dry-run` renders exact changes, `--json` emits machine-readable output, and `--config-home` supports managed/test user-config roots. |
| `atlas skills create <id>` | **[implemented]** | Create a validated custom Skill template; refuses replacement unless `--force` is supplied. |
| `atlas skills add --from <path>` | **[implemented]** | Validate and copy a custom Skill directory, including bounded references, into `.codeatlas/skills/`; `--force` explicitly replaces an existing Skill. |
| `atlas skills [list]` | **[implemented]** | List built-in **and** installed Skills (the default action: `atlas skills` == `atlas skills list`; `atlas skill` is an alias). `--builtin` / `--installed` narrow the view; `--json` emits `{ id, name, description, version, path, source }` rows. |
| `atlas skills info/validate/load <id>` | **[implemented]** | Inspect, validate, or render a Skill. Resolution is project-first (`.codeatlas/skills/<id>`) then first-party (`packages/toolkit/src/skills/prebuilt/<id>/SKILL.md`); `--builtin` restricts the lookup to the shipped library. |
| `atlas ask <question>` | **[implemented]** | Return a ranked, budgeted context slice for one question via `integration.buildSlice` — never the whole repository; auto-refreshes a stale index (freshness contract in the SDK). Options: `--repo <path>`, `--max-tokens <n>` (or `MAX_TOKENS` env), `--save [path]` (persist under `.codeatlas/slices/`, optionally copying the markdown to `<path>`; save notes go to stderr so `--json` piping stays clean), `--json`, `--plan` (classification + deterministic plan before the context). Exit `1` when no index exists. |
| `atlas context <task>` | **[implemented]** | Build and render a deny-filtered, budgeted Context Package (explicit form: `atlas context build <task>`); `explain` renders content-free selection reasons, `json` emits package/explanation data, `--ai` appends a provider-backed AI context briefing, `--plan` prepends a deterministic task plan, and budget/instruction/overview flags tune SDK assembly. `--context-mode <mode>` accepts `auto`/`auto-escalate`/`digest`/`full`/`off` plus `token-saver` and `small-model-quality`; the new profiles preserve legacy mode behavior. Small-model-quality packages include deterministic synthesis and broader retrieval. |
| `atlas context launch <task>` | **[implemented]** | Launch a provider session seeded with the rendered Context Package via `SessionPort`; requires `provider`, supports `repo`, `json`, `--ai`, `--context-mode`, `--skill <id>` (repeatable), and tuning flags. `small-model-quality` reserves part of the caller's budget for an SDK-provider planning pass before launch. Controlled runs may add an advisory AI review after verification; it never triggers an automatic retry. Non-interactive launches capture output onto a **task ledger** (`.codeatlas/tasks/`, ADR-025) and print the task id. |
| `atlas context handoff <id>` | **[implemented]** | Continue a task on a **new** provider (`--provider` required). `<id>` is a 16-hex task id or a prior session id. Stops a still-running previous session, reassembles indexed context (no full re-scan), and injects a deny-filtered handoff section (prior providers, files touched, captured output when available). Interactive CLI transcripts are not available — the prompt says so. Usage events share `taskId`. |
| `atlas context tasks` | **[implemented]** | List persisted task ledgers. `--json` supported. |
| `atlas context task <id>` | **[implemented]** | Show one ledger (handoff markdown, or JSON). |
| `atlas context attach <session-id> <task>` | **[implemented]** | Attach context to a `CREATED` session; `--ai` prepends a briefing to the prompt; `--skill <id>` prepends resolved Skill instructions (same resolution rules as launch); `--context-mode` supported; live/terminal sessions return a clean exit-1 typed error. |
| `atlas context export <task>` | **[implemented]** | Build a context slice and write it as a self-contained, agent-ready markdown file (default `.codeatlas/exports/<task>-<id>.md`); requires `--for <agent>` (`claude`, `gemini`, `codex`, `opencode`, `generic`). Unless `--no-inject`, appends an idempotent, marked instruction block to the agent's instruction file (`CLAUDE.md`/`GEMINI.md`/`AGENTS.md`; the first injection backs the file up as `<file>.atlas-backup`); never auto-commits. The canonical slice pair is saved too. Options: `--repo <path>`, `--out <file>`, `--context-mode <mode>`, `--max-tokens-total <number>`, `--json`. Warns on stderr when the index was stale. |
| `atlas claude <prompt...>` | **[implemented]** | Launch the `claude` AI CLI seeded with a Context Package for the prompt (sugar over `atlas context launch --provider claude`); `--ai` prepends an AI briefing, `--skill <id>` injects reusable Skill instructions (repeatable; same resolution rules as `context launch`), and `json`/budget/instruction/overview/`--context-mode` flags match `context launch`. |
| `atlas gemini <prompt...>` | **[implemented]** | Launch the `gemini` AI CLI seeded with a Context Package for the prompt (sugar over `atlas context launch --provider gemini`); `--ai` briefing and `--skill <id>` injection supported (same resolution rules as `context launch`). |
| `atlas codex <prompt...>` | **[implemented]** | Launch the `codex` AI CLI seeded with a Context Package for the prompt (sugar over `atlas context launch --provider codex`); `--ai` briefing and `--skill <id>` injection supported (same resolution rules as `context launch`). |
| `atlas opencode <prompt...>` | **[implemented]** | Launch the `opencode` AI CLI seeded with a Context Package for the prompt (sugar over `atlas context launch --provider opencode`); `--ai` briefing and `--skill <id>` injection supported (same resolution rules as `context launch`). |
| `atlas tui` | **[v2 / not shipped]** — not registered | Interactive terminal UI (slash commands, interactive agent launch/install). Source lives on disk in `apps/cli/src/tui/` but is **git-untracked** so fresh clones build without it; bare `atlas` prints help. Slash surface returns as a v2 follow-up. |
| `atlas setup` | **[implemented]** | Detect project evidence, show a numbered plan (recommended + optional installable items, plus the built-in Skills that need no install), let the user select, then confirm and install **only** the selection. Nothing is selected or installed implicitly. `--tools <ids>` skips the prompt, `--yes` approves the install, `--dry-run` plans without executing (CI-safe), `--json` emits the report. Warden is detected only and never silently executed. |
| `atlas warden status` | **[implemented]** | Report Warden availability without executing it. |
| `atlas warden run <command> [args...] --policy <path>` | **[implemented]** | Explicitly execute a command through Warden using an existing policy, with argument-array spawning, bounded output, `--timeout <ms>`, optional `--cwd <path>`, `--json` result output, and exit `1` on non-zero exit, signal, or timeout. |

### Agent launch commands (Direction B)

```text
atlas claude <prompt...>       # [implemented] standalone launch with context
atlas gemini <prompt...>
atlas codex <prompt...>
atlas opencode <prompt...>
```

Each `atlas <agent> <prompt...>` command is a thin wrapper over
`atlas context launch <prompt> --provider <agent>`: it assembles a budgeted,
deny-filtered Context Package for the prompt and starts the agent CLI seeded
with it. `--ai` prepends an AI context briefing to the prompt (degrades
cleanly to the deterministic package without a configured provider). Tuning
flags match `atlas context launch`: `--repo <path>`, `--json`,
`--max-tokens-total <number>`, `--context-mode <mode>`,
`--include-instructions`, `--no-instructions`, `--include-overview`,
`--no-overview`, `--skill <id>` (repeatable, resolved before launch). These cover the agents that have a
defined launch adapter (`@prof-bilal/atlas-agents`); the interactive **slash surface**
(`/claude`, `/cursor`, `/grok`, …) inside `atlas tui` remains **v2 / not
shipped** (untracked, see `atlas tui` above).

---

## 3. Status legend used in this document

- **[implemented]** — the command runs real code and is wired to the SDK/MCP.
- **[stubbed]** — a command/surface is registered but prints `Coming Soon`.
- **[planned]** — no code; documented contract only.
- **(no tag)** — target behavior documented here; not yet reached.

> Distinguish *"documented"* from *"implemented"*: this file is the contract,
> [CURRENT_STATE.md](../CURRENT_STATE.md) + [FEATURE_STATUS.md](../FEATURE_STATUS.md)
> are the ground truth of what runs today.

---

## 4. Global conventions

- **Exit codes:** `0` success, `1` user/usage error (`atlas search` already
  exits `1` when no index exists), `2` internal/engine error (reserved).
- **Non-zero exit on failure** with a stderr message; no silent partial success.
- **`--json`** output flag for machine-readable output on data-returning
  commands — implemented across the data commands (`search`, `scan`, `usage`,
  `metrics`, `explain`, `doctor`, `agents`, `providers`, `ollama`,
  `tools`, `skills`, `context`, `ask`, `verify`,
  `impact`, `trace`, `inspect`, `evaluate`, `warden`, `setup`).
- **No business logic in the CLI.** Commands parse args and delegate to the SDK.
  The CLI imports only `@prof-bilal/atlas-sdk` (enforced by eslint).
- **Help text** is the contract of record for users; update it when the contract changes.

---

## 5. CLI-to-SDK wiring

```text
atlas search   → createContextSDK({ dbPath }) → context.search.search(...)
atlas scan     → scanProjectOverview() → @prof-bilal/atlas-scanner (metadata only)
atlas mcp      → @prof-bilal/atlas-mcp startStdioServer({ root })
atlas sessions → createSessionManager() → SessionPort (list/get/stop)
atlas usage    → createUsageService({ filePath }) → UsagePort (summary/list/budgets)
atlas context  → createContextIntegration() → Context SDK / Context Package /
                 SessionPort
atlas tools          → createToolkitSDK() → Registry / Manifest / Compatibility /
                         Security / Installer / Configurator façade
atlas init/build/update → indexProject() → scanner → hashing → parser → graph →
                          ContextStore
atlas ask / context export → integration.buildSlice() → ContextSlice →
                         renderContextSlice / saveContextSlice / injection
atlas metrics  → createMetricsService({ filePath }) → MetricsPort (snapshot/
                 export CSV/JSON/reset)
atlas verify/impact/trace → createVerifier / createContextSDK.dependencies.
                 getDependents / files.searchFiles + claim checks
atlas evaluate → filesystem + evidence checks (no SDK; raw evidence only)
atlas inspect  → node:http(s) probe (localhost-only without --allow-remote)
atlas explain/doctor → createContextSDK(status/freshness/symbols/files/modules/
                        summaries/search) + createAgentService/detectAll +
                        createAgentMcpService/status + createProviderService/
                        createOllamaService (doctor); explain resolves
                        deterministically and generates AI summaries only with
                        `--ai` when a provider is configured
```

Wired commands call exactly the SDK/`@prof-bilal/atlas-mcp` surface they need and render
its results (text or `--json`); `atlas search` releases the SDK handle
(`context.close()`) afterwards. A command that only prints success when nothing
ran is a regression.

---

## 6. Security notes specific to the CLI

- Never echo API keys or full provider config (`atlas config` redacts).
- Never execute anything from the repository implicitly (that is the
  orchestrator's domain, with explicit consent).
- `--help` and error messages must not reveal environment secrets.
- Toolkit commands show trust/security and install details before execution;
  `tools install` requires `--yes` as explicit consent. The CLI delegates all
  Toolkit behavior to `createToolkitSDK()`.

---

## 7. Testing the CLI

- CLI tests assert the **command list**, **version**, and **help/placeholder
  text**, and run end-to-end command behavior against fixture
  `.codeatlas/context.db` fixtures in `apps/cli/tests/cli.test.ts`:
  `atlas search` (including the missing-index error and
  `process.exitCode = 1`), `atlas explain`, `atlas doctor`, `atlas scan`,
  `atlas usage`, providers/Ollama, indexing commands, `atlas context`
  (build/launch/attach/export including `--ai`, `--skill` resolution, and the
  Recommended Skills output), the `atlas <agent>` sugar commands, and the
  Skills/setup surfaces. See [TESTING.md](../contributing/TESTING.md).
