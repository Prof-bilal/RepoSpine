# CodeAtlas Feature Status

**[EXPERIMENTAL / PARTIAL] Mutation-aware proof system:** `packages/proof` behind
core proof ports, storage-owned `proof.db`, SDK `createProofSDK`, CLI `atlas prove`,
and opt-in seven-tool MCP proof profile. Explicit obligations, revision-bound
evidence, mutation invalidation, debt/receipts and heuristic investigation ranking
work. Continuous watching, control-plane linkage/gating, compressed temporal
history, proof execution leases, environment freshness, safe import/rebind,
opt-in model proposals, exported-syntax constraints, architecture investigation
rules, linked mutation authorization, capability-based action suggestions and
deployment-bound runtime predicates are also implemented and tested. This is
not arbitrary semantic compatibility or a measured improvement in agent quality.
[Status and limits](proof-system/12-implementation-status.md).

**[EXPERIMENTAL] Goal satisfaction layer:** the additive layer that keeps
**test status**, **proof status** and **goal status** separate is implemented
end to end. It adds optional goal contracts, explicit draft adoption/dismissal,
deterministic coverage and blindspots, four-state goal status (`SATISFIED`,
`PARTIALLY_SATISFIED`, `UNSATISFIED`, `UNDETERMINED`), intent debt, drift/spec
conflicts, a conservative behavioral differential, goal receipts, export v2,
`atlas prove goals|adopt|coverage`, `--require-goal`, and goal inputs/projections
inside the existing seven MCP tools. Deterministic code alone owns status; no
model, caller or receipt can set it, and passing tests never imply goal
satisfaction. The default receipt/exit behavior is unchanged. The offline
27-case benchmark reports FGSR `0`, FUR `0`, gap recall `1` and deterministic
output; this is not live-agent or general-correctness evidence. See
[release evidence](proof-system/14-goal-satisfaction.md),
[the RFC](rfcs/goal-satisfaction-engine.md),
[the capability matrix](rfcs/goal-satisfaction-matrix.md) and
[ADR-029](decisions/ADR-029-goal-satisfaction-layer.md).

**[EXPERIMENTAL] Local control plane:** SDK WorkPackets, policy/lifecycle control,
verification feedback, versioned task continuity and read-only MCP packet building.
Opt-in; legacy remains default. [Contract and limitations](reference/CONTROL_PLANE.md).

**[EXPERIMENTAL] Goal product follow-through:** the `atlas goal` alias,
readable cockpit/evidence labels, retained contract diffs, action preflight and
criterion mappings, goal-aware verification ranking, receipt schema/Markdown,
durable completion policy and agent handoff, satisfied receipt baselines,
regression watcher events and opt-in CI runner/workflow are implemented. The
real-repository experiment now supports four goal conditions and curated public
criteria with independent scoring and optional handoff trials. Offline checks
pass; the resumed one-task live smoke completed all four arms with timeouts and
UNDETERMINED goal verdicts. This establishes collection/reporting mechanics, not
agent-quality improvement or successful live handoff. See
[live evidence](proof-system/16-goal-live-pilot.md), [roadmap](rfcs/goal-product-roadmap.md) and
[behavior/evidence](proof-system/14-goal-satisfaction.md).

Single source of truth for what each feature is — **verified against the code**
(see [CURRENT_STATE.md](./CURRENT_STATE.md), last audit 2026-10-14).

---

## Status tags

- **[IMPLEMENTED]** — production code exists, tested, and considered complete
  for its current scope.
- **[PARTIAL]** — real implementation with known gaps.
- **[PLANNED]** — documented goal; no code.

---

## Feature status table

| Feature | Status | Notes |
| ------- | ------ | ----- |
| Foundation (`shared`, `core`) | **[IMPLEMENTED]** | Entities, ports, `Result`, branded types |
| Claim Verifier (`@prof-bilal/atlas-verifier`) | **[IMPLEMENTED]** | Deterministic claim verification and baselines; composed by the SDK and exposed by `atlas verify` |
| Scanner | **[IMPLEMENTED]** | Recursive walk, ignore rules, metadata, `readFile` |
| Manifest | **[IMPLEMENTED]** | `.codeatlas/manifest.json`, merge policy (in `@prof-bilal/atlas-scanner`) |
| File Hashing | **[IMPLEMENTED]** | SHA-256, change detection, snapshots |
| Parser | **[PARTIAL]** | TypeScript/JavaScript via `ts-morph` **plus tree-sitter** Python, Go, Java, C#, Rust (WASM grammars under `packages/parser/src/treesitter/**`, lazily loaded; a missing grammar degrades to "language skipped"); cross-file import resolution is injected (`ModuleResolver` in `core`) |
| Live index (`atlas watch`) | **[IMPLEMENTED]** | SDK `createWatcher()` (chokidar) debounces file changes and runs the incremental indexer (`mode: "update"`); `atlas watch` CLI command. A single shared daemon/lock is not yet implemented |
| Repo map (PageRank) | **[IMPLEMENTED]** | Deterministic `computePageRank()` over the dependency graph, persisted per index (top 200 symbol scores in metadata); `sdk.project.repoMap(limit)` + the `codeatlas://repo-map` MCP resource. Not yet wired into `find_relevant_context` ranking |
| Symbols (extraction + indexing) | **[IMPLEMENTED]** | `SymbolIndexer`, cross-file resolution; renamed + default imports resolve cross-file; namespaces/bare expressions not extracted |
| Dependency Graph | **[IMPLEMENTED]** | Build, shortest path, cycles, JSON export |
| AI Summaries | **[IMPLEMENTED]** | File/folder/module/project, content-hash cache; on-demand (`search --ai`, `explain --ai`, MCP `get_summary`) and bulk backfill during indexing (`init`/`build`/`update --summaries`, persisted to the `Summaries` table) |
| Context DB | **[IMPLEMENTED]** | `ContextStore` (SQLite, 8 tables, migrations, transactions) |
| Search | **[IMPLEMENTED]** | `@prof-bilal/atlas-search` builds a ranked in-memory index (symbols, files, modules, **dependencies**, summaries) with fuzzy matching behind a vector-ready scorer seam (no embeddings yet); `searchContext` still provides the DB-level LIKE fallback |
| Context ranking & assembly (`@prof-bilal/atlas-context`) | **[IMPLEMENTED]** | `ContextBuilderService` ranks search hits and resolves them to source-file `ContextItem`s (`build`/`sourceFile`) behind `ContextBuilderPort` in `core`, composed into the SDK container; deterministic, no AI. See ADR-001 |
| Context API / SDK (`createContextSDK`) | **[IMPLEMENTED]** | Read-first façade in `@prof-bilal/atlas-sdk`: files/symbols/dependencies/modules/summaries/search/project sub-APIs, typed errors, `status()`, deterministic `getRelevantContext()`, split read/write edge; DB hidden behind repositories (see `docs/reference/CONTEXT_SDK.md`, ADR-005) |
| Usage & Credits (`@prof-bilal/atlas-usage`, `UsagePort`) | **[IMPLEMENTED]** | Tri-state actual/estimated/unknown provenance for tokens/cost/latency/price (never guessed); `PricingSource` abstraction (built-in estimated `StaticPricingSource`); `UsageStore` on `.codeatlas/usage.db` (`node:sqlite`, separate from the context DB); `withUsageTracking`/`trackAgentRun` collection seams with opt-in token estimation; soft budgets + fail-safe hard limits; SDK `createUsageService`; CLI `atlas usage` (summary/list/budgets). ADR-009. See docs/reference/USAGE.md |
| CLI | **[IMPLEMENTED]** | `init`/`build`/`update` (incl. opt-in `--summaries` AI backfill), `search`, `mcp`, `sessions`, `usage` (summary/list/budgets plus `budget set`/`limit set`), all `tools` commands, `context`, `explain`, `doctor` (incl. per-language grammar check), `inspect` (HTTP probes), `evaluate`, and `watch` are wired through SDK seams; bare `atlas` prints help; the interactive **`atlas tui`** is **v2 / not shipped** (source untracked) |
| Unified AI CLI (`/claude`, `/gemini`, `/codex`, `/opencode`, `/deepseek`) | **[PARTIAL]** | The **`atlas tui`** slash-command surface (`/claude`, `/gemini`, `/codex`, `/opencode` detect + interactive launch + Toolkit install fallback; `/cursor`, `/grok` vendor guidance) is **v2 / not shipped** (source untracked). The plan-executing **orchestrator router** (Direction B) remains **[PLANNED]** |
| AI CLI Connection layer (`@prof-bilal/atlas-agents`, `AgentPort`) | **[IMPLEMENTED]** | Per-CLI adapters, executable detection, supervised one-shot runs + `ProcessRunner.launch()` for supervised long-running processes — behind `AgentPort`/`SessionPort` in `core`; composed by the SDK for sessions (`createSessionManager`) and wired through the CLI for standalone launches (`atlas claude`/`gemini`/`codex`/`opencode` `<prompt...>`); not yet wired for the interactive slash router |
| Agent Session Manager (`SessionPort`) | **[IMPLEMENTED]** | In-memory manager in `@prof-bilal/atlas-agents` (`SessionManager`); `createSessionManager()` from the SDK; `atlas sessions list/info/stop`; independent concurrent sessions, graceful stop/terminate, shutdown, terminal-session pruning (no DB). Sessions launched with `captureOutput: true` have their bounded stdout/stderr captured and readable via `getSessionOutput` even after exit. See docs/architecture/AGENT_SESSIONS.md |
| Context → Agent integration (`context-integration`) | **[IMPLEMENTED]** | `createContextIntegration()` in `@prof-bilal/atlas-sdk`: assembles a provider-independent, serializable `ContextPackage` per task with budget enforcement, secret deny-filter, and honest staleness; `buildPackage`/`explain`/`launch`/`attach`/`handoff` deliver through `SessionPort`, and `brief()` adds a provider-backed `ContextBriefing` (content-hash cached, clean `fail` without a provider). **Task ledger (ADR-025):** `.codeatlas/tasks/` JSON (untrusted load); mid-task provider switch is a new session seeded with indexed context plus prior captured output and files-touched — not a vendor chat-log replay. `atlas context handoff/tasks/task` plus MCP `list_tasks`/`get_task`/`continue_task` and `codeatlas://task/{id}`. Includes the **deterministic repository digest** (P7.1–P7.2, small-model intelligence): architecture map, entry points, module structure, test/naming conventions, key exports, and circular dependencies, generated by the indexer (`kind: "digest"` in the `Summaries` table) and included in every package after instructions (Supporting tier, never budget-dropped); read via `ContextSDK.summaries.getDigest()`. **Context modes (ADR-016)** (`auto`/`auto-escalate`/`digest`/`full`/`off`) and the **synthesis tier (ADR-017)** (deterministic conclusion + evidence chain, digest-only) are implemented end-to-end: the `--context-mode <mode>` flag on `atlas context build/launch/attach/export` and the standalone `atlas <agent>` launch commands; digest packages render the engine-analysis conclusion before the ranked excerpts. **Launch-time skill injection (ADR-022 ch.5)**: `launch`/`attach` accept `skills`/`skillInstructions` and the CLI exposes repeatable `--skill <id>` on `context launch`/`attach` and the `atlas <agent>` commands — project custom Skills resolve first, then built-ins; unknown ids fail the launch before a session is created. `atlas context` exposes build (default subcommand), `explain`, `json`, `--ai` briefing (build/launch/attach), launch, attach, budget, mode, skill, and include/exclude flags. ADR-008, ADR-016, ADR-017 |
| Agent Router / Orchestrator | **[PARTIAL]** | The **plan-executing orchestrator** is implemented in `@prof-bilal/atlas-sdk` — `createOrchestrator({ sessions, integration })`: bounded explicit role plans (`buildPlan`, `reviewPlan`, up to 8 roles, parallel/sequential), execution through `SessionPort` (per-role timeouts, retries for retryable launch failures only, user cancellation, one-failure-cancels-the-rest, isolated context scopes, `captureOutput` on every launch), and deterministic attributed combining with conflict detection (`combineResults`/`detectConflicts`/`renderCombinedReport`). The **router and slash commands** (`atlas /claude`, …) and interactive TTY handling remain **[PLANNED]** (build on `@prof-bilal/atlas-agents`) |
| Agent sessions / interactive terminal handling | **[IMPLEMENTED]** | `SessionLaunchRequest.interactive` launches a session with `stdio: "inherit"` and **no** non-interactive run-mode flags — a real terminal handoff to the agent CLI (interactive wins over `captureOutput`); the v2 TUI used to suspend readline and reclaim the terminal. Non-interactive output streaming stays on `captureOutput`/`getSessionOutput`. Plan-level orchestration remains part of Direction B |
| CLI Agents (`atlas agents`, `/agent` commands) | **[PARTIAL]** | **`atlas agents status`/`connect` are implemented** (SDK-backed, `--target`/`--config-home`/`--dry-run`): registers the CodeAtlas MCP server per agent into the correct config file and shape (Claude `~/.claude.json`, Gemini `~/.gemini/settings.json`, Codex `~/.codex/config.toml` via surgical TOML merge, OpenCode `~/.config/opencode/opencode.jsonc`, Cursor/Cline) and **live-verified** with each agent's own CLI (`claude mcp list`, `gemini mcp list`, `opencode mcp list`, `codex mcp list`). Agent discovery/launch is additionally reachable via `atlas context launch`/`attach` and the standalone `atlas claude`/`gemini`/`codex`/`opencode` `<prompt...>` launch commands. The `atlas tui` slash surface (`/agents`, `/claude` … `/opencode`, `/cursor`, `/grok`) is **v2 / not shipped**. See docs/reference/CLI.md |
| MCP | **[IMPLEMENTED]** | `@prof-bilal/atlas-mcp`: stdio server (official `@modelcontextprotocol/sdk`) exposing 14 tools that read through the **Context SDK** (`createContextSDK` sub-APIs) — five task-level (`find_relevant_context`, `inspect_symbol`, `analyze_impact`, `list_skills`, `get_skill`) + three task-ledger (`list_tasks`, `get_task`, `continue_task`) + six primitives (search/deps/overview/read-range/summary); `analyze_task`/`create_plan`/`verify_answer`/`explain_module` are **removed** (see docs/reference/MCP.md), opt-in AI summary generation; scores normalized 0..1 with `confidence` + `timings` on every result; every tool declares an `outputSchema` and auto-refreshes the index incrementally before reads; **launch-time skill injection (ADR-022 ch.5)**: `find_relevant_context` accepts a bounded `skills` array (max 5, custom → builtin resolution, fail-fast on unknown ids) and returns rendered instruction blocks alongside the ranked context, and `list_skills`/`get_skill` surface both custom skills and the 13 first-party built-ins with `source` provenance; **deterministic skill recommendation**: results may carry at most one `recommendedSkills` entry when the task shares ≥2 significant terms with a skill's description (loader term-overlap scorer, no AI, injected skills excluded) — shared SDK helper (`recommendSkillsForTask`) also surfaced in CLI `atlas context build` output (text section + JSON field); `codeatlas-mcp` binary **and** `atlas mcp` CLI command; read-only **resources** (`codeatlas://overview`, `codeatlas://repo-map`, `codeatlas://symbol/{id}`, `codeatlas://skills/{id}`, `codeatlas://task/{id}`) in addition to tools; prompts remain planned |
| VS Code integration | **[IMPLEMENTED]** | `@prof-bilal/atlas-extension` (in `apps/extension`): Activity Bar + 5 tree views (project/symbols/modules/summaries/dependencies), `codeatlas.*` palette commands, status-bar indicator; reads only through the Context SDK (`createContextSDK`); `atlas build`/`update` shell out to the working CLI indexer; read-only context viewer |
| ChatGPT / Codex plugin | **[IMPLEMENTED]** | `@prof-bilal/atlas-chatgpt-plugin` (in `apps/chatgpt-plugin`): a thin MCP adapter over `@prof-bilal/atlas-mcp` (reuses its handlers, `runTool` envelope, validation, deny-filter) exposing five focused tools (`analyze_repository`, `search_repository`, `explain_repository`, `impact_analysis`, `get_context`) with zod input/output schemas, over **stdio** (Codex) and **Streamable HTTP** (`/mcp` for ChatGPT connectors; loopback-default, bearer-token required off-loopback), plus five MCP Apps widgets bound via `_meta.ui.resourceUri`; `plugin/` packaging (manifest, mcp config, icons, privacy). Local-index only; manual OpenAI-dashboard steps remain. See docs/reference/CHATGPT.md |
| JetBrains / other editor integrations | **[PLANNED]** | No code |
| Agent Toolkit subsystem (`@prof-bilal/atlas-toolkit`) | **[PARTIAL]** | Tasks 19–25 implemented: Registry, Tool Manifest, Compatibility Engine, Tool Installer, Tool Configurator, Security/Trust, Skills loader/service, and the thin SDK-backed Toolkit CLI; `atlas setup` provides deterministic evidence-based recommendations, explicit-approval installs, CI-safe dry runs, and Warden detection; `atlas warden status/run` provides an explicit Warden adapter with argument-array execution. Full MCP configurator wrapping and cross-platform runtime validation remain follow-up work. `/tools` slash integration remains planned |
| Tool Registry | **[IMPLEMENTED]** | `@prof-bilal/atlas-toolkit` behind `ToolRegistryPort` in `core`, composed via `createToolRegistry()` in `@prof-bilal/atlas-sdk`: curated, schema-validated (schemaVersion **2**), provenance-auditable catalog (`packages/toolkit/src/catalog.json`) — 9 foundational tools + 47 deduplicated Agent-Toolkit skills (Top-10 `recommended`), every record has a `tier` field (`recommended`/`optional`/`experimental`/`incompatible`); `skill` install type uses shallow git clone of the canonical repository with sub-path in `note`; local overlay merged by name (user wins, catalog never mutated); custom records can be generated, validated, added, replaced explicitly, and persisted through `atlas tools create/add/validate`; per-field provenance (curated/external/user/unknown — external never trusted blindly); extensible categories; fail-loud validation; install/compat/config/security fields declared and evaluated by Tasks 21–24. See docs/architecture/TOOL_REGISTRY.md |
| Tool Manifest System | **[IMPLEMENTED]** | `@prof-bilal/atlas-toolkit` (`manifest-schema.ts` + `manifest.ts`): versioned (`TOOL_MANIFEST_SCHEMA_VERSION=1`), validated (load + before write, every problem listed), extensible (unknown fields preserved) per-installed-tool state; `.codeatlas/tools/<name>.json` (Scanner manifest merge policy); declares all 7 install ecosystems, executes nothing; untrusted-input safe (typed errors, `__proto__` inert, 1 MiB bound, path-safe names); manifest persistence remains toolkit-internal while higher-level services are SDK-composed. See docs/reference/TOOL_MANIFEST.md |
| Tool Discovery (`atlas tools` search/list) | **[IMPLEMENTED]** | SDK-backed `atlas tools` overview and registry search with text/JSON output; 13 first-party workflow Skills ship as canonical `SKILL.md` files (loaded through the same loader as custom Skills, copied into package `dist/` at build time) and are inspectable through `atlas skills --builtin` |
| Tool Compatibility Engine | **[IMPLEMENTED]** | `@prof-bilal/atlas-toolkit` (`compatibility.service.ts` + `environment.ts` + `version-range.ts` + `render.ts`) behind `CompatibilityPort` in `core`, composed via `createCompatibilityEngine()` in `@prof-bilal/atlas-sdk` (Task 21): evaluates a tool's declared requirements (OS/architecture/runtimes/package manager/AI CLIs via `AgentPort`/MCP/permissions) against the detected environment and returns one of four states with per-check evidence; `incompatible` ⇒ not installable here (**never fails open**), `unknown` flagged never guessed; offline + read-only, never installs. See docs/architecture/AGENT_TOOLKIT.md §6 |
| Tool Installer (`InstallerPort` + adapters) | **[IMPLEMENTED]** | `@prof-bilal/atlas-toolkit` behind `InstallerPort` in `core`, composed via `createInstaller()` and `createToolkitSDK()` in `@prof-bilal/atlas-sdk`: safe MVP subset (`npm`/`pip`/`cargo`/`go` + `skill` git-clone), approval-gated argument-array spawns, `verifyPath` for non-binary artifacts with skill frontmatter/size validation, Tool Manifest provenance, rollback, and CLI rendering of trust/plan before `--yes` execution |
| Tool Configurator | **[IMPLEMENTED]** | `ConfiguratorPort` + Claude/Gemini/Codex/OpenCode/MCP/VS Code adapters; AgentPort-backed installed-target detection; safe merge, backup, rollback, verification, dry-run; SDK `createConfigurator`; `atlas tools configure` |
| Tool Security / Trust System | **[IMPLEMENTED]** | `SecurityPort` + `SecurityAssessor` perform offline license/source/dependency/command/permission/maintainer/provenance/repository checks, produce per-check verdicts and risk, map only documented reviews to `reviewed`/`verified`, default to `unverified`, reject hostile metadata, and hard-gate installation. `blocked` cannot be overridden. Optional Warden execution is explicit, policy-based, no-shell, bounded, and fail-closed when unavailable |
| Tool CLI / Slash Commands (`atlas tools`, `/tools`, `atlas setup`) | **[PARTIAL]** | `atlas tools` overview/search/info/validate/add/create/install/remove/update/configure/doctor and `atlas setup` are SDK-backed; `atlas skills` supports built-ins plus custom `create`/`add`/list/info/validate/load with explicit overwrite protection; the `atlas tui` surface adding `/toolkit` and `/tools-install <tool>` remains unshipped |
| Built-in Skills library (`atlas skills`) | **[IMPLEMENTED]** | 13 first-party workflow Skills shipped as canonical `SKILL.md` files under `packages/toolkit/src/skills/prebuilt/`; one loader/format shared with project Skills. `atlas skills` (alias `skill`) lists built-ins + installed Skills and inspects/validates/renders them; MCP exposes `list_skills`/`get_skill`; the packaged CLI ships the tree under `dist/skills/prebuilt`. The four web-facing Skills (`ui-research`, `ui-check`, `ui-build`, `webapp-testing`) use the **agent's own web fetch/search tools** plus the project's own test tooling, and report rendering-dependent checks as *could not run* |
| Setup selection (`atlas setup`) | **[IMPLEMENTED]** | `planSetup()` in the SDK + an interactive CLI selector: evidence detection, numbered recommended/optional plan, user selection, explicit confirmation, then install → validate → configure. Installing CodeAtlas never installs optional Tools or Skills |
| Browser observation (`atlas browse`) | **[REMOVED — postponed]** | The Playwright-based browser-control layer (`BrowsePort`, SDK service, `atlas browse`, evidence pipeline) was intentionally removed from this phase. The four UI/web Skills that referenced it were re-pointed to the agent's own web fetch/search tools and the project's own test tooling; no Skill depends on it |
| Tool Recommendation Engine | **[PARTIAL]** | `atlas setup` provides deterministic project-evidence recommendations and explicit custom selection; adaptive usage-based recommendations remain future work |

> **Never mark something implemented without checking the code.** If you are
> about to update this table, re-verify the module (status lives in
> CURRENT_STATE.md + tests) first.

---

## Known gaps worth tracking

- Parser/graph: TS namespaces and bare expressions are not extracted.
  Python/Go/Java/C#/Rust are parsed via tree-sitter; Java/C#/Go cross-file
  resolution is a source-layout heuristic (unresolved imports are counted).
- Providers: no streaming; transport errors return `Result` (fixed).
- Storage: engine `>=22.13.0` — now the shared floor for all packages (node:sqlite).
- CLI: `atlas search`, `atlas mcp`, `atlas sessions`, `atlas usage`, all
  `atlas tools` commands, `atlas context`, `atlas explain`, `atlas doctor`,
  `atlas watch`, and `atlas init/build/update` are wired through SDK seams;
  `atlas tui` is v2 / not shipped (untracked).
- `@prof-bilal/atlas-agents`: implements `AgentPort` (+`SessionPort` session manager with
  `captureOutput`/`getSessionOutput` **and** interactive `stdio: "inherit"`
  launches); the SDK composes it for sessions (`createSessionManager`) and the
  multi-agent orchestrator (`createOrchestrator`, which drives `SessionPort`),
  but the **plan-executing orchestrator router** remains planned; the standalone
  `atlas agents` CLI command (`status`/`connect`) is **implemented**.
- Agent Toolkit: **registry (Task 19), Tool Manifest (Task 20), Compatibility
  Engine (Task 21), Installer (Task 22), Configurator (Task 23), Security/Trust
  (Task 24), and the SDK-backed CLI (Task 25)** are
  implemented — `@prof-bilal/atlas-toolkit` behind `ToolRegistryPort`, `CompatibilityPort`,
  and `InstallerPort` in `core`; SDK `createToolRegistry`,
  `createCompatibilityEngine()`, and `createInstaller()`; shipped catalog +
  local overlay, per-field provenance, extensible categories. The Installer
  ships a safe MVP subset (`npm`/`pip`/`cargo`/`go`), requires approval, spawns
  argument arrays only, verifies + records Tool Manifest provenance, and rolls
  back best-effort. The `/tools` slash surface and automatic setup remain
  planned — see `docs/architecture/TOOL_REGISTRY.md`.
- Vector search: embeddings are planned; `@prof-bilal/atlas-search` exposes the
  `RelevanceScorer` seam so an embedding scorer can be added without callers
  changing.
- `@prof-bilal/atlas-context`: `ContextBuilderService` (ADR-001) ranks search hits and
  resolves them to source-file `ContextItem`s behind `ContextBuilderPort`,
  composed into the SDK container.
- Context SDK consumers: `atlas search` and the MCP handlers use
  `createContextSDK`; the indexing pipeline is now exposed as `indexProject()`
  from the SDK and the CLI delegates to that service.
