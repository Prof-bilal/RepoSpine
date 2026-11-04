# Agent-terminal landscape and capability map

**Research date:** 2026-11-04  
**Scope:** Claude Code, OpenCode, Gemini CLI, Codex CLI, Aider, Goose, and the shared agent-terminal/orchestrator design space.  
**Audience:** RepoSpine/CodeAtlas product and architecture planning.  
**Evidence rule:** `Observed` means directly stated or visible in a first-party source; `Inference` is an analyst conclusion from observed evidence; `Unknown` means the reviewed primary sources do not establish the claim. This is a documentation review, not a hands-on benchmark.

## Executive summary

The market is converging on a terminal-native agent loop: conversational input, repository-aware context, file and shell tools, an approval policy, persistent instructions/session state, and extension points such as MCP, plugins, skills, or custom tools. The products differ less in the existence of those primitives than in where they put control:

- **Claude Code** exposes a particularly broad, composable harness: layered memory/instructions, fine-grained permissions, hooks, MCP, and subagents with independent context and permissions.
- **OpenCode** emphasizes an open, provider-flexible terminal/TUI product with explicit action policies (`allow`/`ask`/`deny`), custom agents, MCP, LSP, skills, plugins, and SDK/server surfaces. The reviewed sources do not establish a single cross-platform sandbox contract.
- **Gemini CLI** combines an open-source terminal agent with a notably explicit sandbox portfolio (Seatbelt, containers, gVisor, LXC, Windows native) and tool-level approval/expansion. It also documents extensions, session resume, and subagents.
- **Codex CLI** is an open-source terminal coding agent with an explicit `AGENTS.md` instruction convention and a workspace-oriented execution/approval model. The reviewed public repository materials establish the agent and repository convention, but do not by themselves provide a complete comparable feature reference for every matrix cell.
- **Aider** is the clearest pair-programming-oriented design: ask/code/architect modes, a repository map, git-centered editing, and model/provider choice. Its architect mode is a two-model workflow, not a general-purpose multi-agent scheduler.
- **Goose** is an extensible agent that treats MCP-style extensions as first-class, including command-line, HTTP, and deep-link installation paths. Its docs explicitly warn that Developer tools can execute commands and modify files without approval unless permissions are configured.

The most defensible whitespace is not “another terminal agent.” It is a neutral control and evidence layer across agents: capability discovery and portable policy, context provenance/compilation, durable approval and execution receipts, multi-agent coordination with isolation, and measured cross-agent evaluation. These opportunities are grounded in documented fragmentation and in what the reviewed sources leave unspecified; they are hypotheses to validate, not claims that competitors cannot do these things.

## Capability matrix

Legend: **O** = observed in a primary source; **I** = inference; **U** = unknown in the reviewed sources. “No” means the reviewed source explicitly describes a different model; it does not mean the product has no unreviewed capability.

| Capability | Claude Code | OpenCode | Gemini CLI | Codex CLI | Aider | Goose |
|---|---|---|---|---|---|---|
| Primary interaction | O: conversational terminal agent with TUI/CLI and session workflows | O: terminal/TUI plus CLI, web, IDE and SDK/server surfaces are documented | O: terminal agent with interactive and prompt modes | O: lightweight coding agent that runs in the terminal | O: terminal pair programming with `/ask`, `/code`, `/architect`, `/help` modes | O: terminal/desktop agent positioned beyond code suggestions |
| File/shell/tool loop | O: built-in tools plus MCP | O: built-in tools including read/edit/bash/task, MCP, LSP and custom tools | O: file access, shell and web-search tools; tool calls pass security policy | O: repository coding agent; exact tool inventory not established by reviewed README | O: edits local git repositories and uses a repo map; exact shell policy not established here | O: Developer extension can execute commands and modify files; extensions add tools |
| Approval model | O: permission rules, modes, tool-specific matchers and hooks | O: `allow`/`ask`/`deny`, granular patterns, and `--auto` while explicit deny remains enforced | O: manual confirmation for mutating tools; sandbox expansion requests; `--yolo` exists | O: official materials describe workspace-write/approval concepts in Codex harness guidance; CLI-specific policy details are U in this review | U: reviewed sources establish modes, not a comparable centralized approval policy | O: configurable permission mode/tool permissions; docs warn Developer tools can run without approval |
| OS/process sandbox | O: permissions/sandboxing are documented; exact portable isolation depends on configuration | U: permissions are documented; the reviewed sources do not establish a single OS sandbox contract | O: Seatbelt, Docker/Podman, gVisor, LXC, Windows native, tool-level sandboxing | O: official harness guidance describes workspace-write baseline and restricted network; CLI portability details are U here | O: git-centric local workflow; sandbox contract U | U: extension permissions and process commands are documented; a uniform OS sandbox is not established |
| Context/instructions | O: `CLAUDE.md`, rules, imports, skills, context-window guidance and auto-memory | O: rules, agents, skills, references and project configuration are documented | O: project settings, sessions, extensions and memory-related repository material | O: `AGENTS.md` files are enumerated from global/repository paths and injected in order | O: repo map plus explicit file/context selection; conventions are documented | O: session configuration and extension-provided context; durable memory semantics U |
| Cross-session memory | O: sessions plus CLAUDE.md/auto-memory | U in reviewed sources; session/history surfaces exist, memory semantics not fully established | O: resume/list/delete sessions; exact semantic memory model U | U in reviewed sources | O: chat history/workflow modes; durable memory beyond repo/git context U | U in reviewed sources |
| Extensibility | O: MCP, hooks, skills, plugins, custom subagents | O: MCP, custom tools, plugins, skills, LSP, SDK/server | O: extensions, MCP client/server, tool configuration and custom sandbox images | O: repository instructions and SDK/repository surfaces exist; full extension taxonomy U | O: model/provider integrations and config; generalized plugin system U | O: MCP-oriented extensions, command-line/HTTP extensions, recipes/deep links |
| Multi-agent behavior | O: subagents have independent context, tools and permissions; foreground/background, parallel and chained patterns | O: agents/task permissions and custom agents are documented; exact scheduling/isolation semantics U | O: subagents are documented, including session modes and tool lists | U in reviewed CLI sources | I: architect mode is a two-model staged workflow, not evidence of a general agent swarm | U: reviewed sources establish extensions, not a general multi-agent scheduler |
| Observability | O: hooks, task/subagent panels, status, session controls and MCP task status are documented | O: TUI/CLI/server surfaces and permission prompts; durable execution receipt schema U | O: recorded responses, session management and release history; standardized action receipt U | O: JSON/JSONL output and debug options are documented in official CLI materials; complete run event model U | O: repo map and git workflow are visible; standardized tool trace/receipt U | O: extension/tool configuration and session UX; standardized cross-run receipt U |
| Portability | O: docs cover multiple installation/integration targets; exact feature parity U | O: docs list CLI/TUI/web/IDE and Windows pages; provider/platform parity U | O: macOS/Linux/Windows sandbox paths and container options are documented | O: open-source repository and terminal positioning; full OS/provider parity U | O: broad model/provider positioning is observed; runtime portability details U | O: open-source, multi-LLM positioning; extension platform support varies by documented command |
| Trust boundary | O: permission rules and hooks are explicit, but hooks execute user-configured handlers | O: policy is explicit and wildcardable; auto mode still honors explicit deny | O: sandbox plus approval/expansion is explicit | O: workspace/network controls are explicit in harness guidance | U in reviewed sources | O: extension command/environment configuration is powerful; docs call out the approval consequence |

### What the matrix does—and does not—say

The matrix is a capability map, not a quality ranking. “U” is intentionally common: a product may have the capability but not describe it in the sources reviewed, or its behavior may be version/configuration dependent. The strongest cross-product comparison is therefore about **documented control surfaces**, not feature absence or relative agent intelligence.

## Product notes and evidence-backed contrasts

### Claude Code

Anthropic’s documentation describes a layered operating model: project/user instruction files and rules, sessions, context-window management, permissions, hooks, MCP, plugins/skills, and subagents. The subagent documentation explicitly states that each subagent has its own context window, custom system prompt, tool access, and independent permissions. MCP supports local stdio and multiple remote transports, with installation scopes and authentication guidance. The notable design implication is composability: policy, lifecycle automation, external tools, and delegated work are separate surfaces rather than one opaque “autonomy” switch. The docs also make hook safety a material concern because hooks can invoke configured handlers; this is a trust boundary, not proof of a product defect.

### OpenCode

The project repository identifies OpenCode as an open-source coding agent. Its current permissions documentation gives a clean policy vocabulary—allow, ask, deny—supports wildcard/object rules, and documents auto mode with explicit deny still enforced. The documentation navigation exposes MCP servers, custom tools, plugins, skills, LSP, agents, SDK/server, and ACP support. This makes OpenCode a strong reference for provider- and integration-neutral configuration. The reviewed sources do not establish that its permission rules equal OS-level sandboxing; those should be treated as separate controls in any comparison or product design.

### Gemini CLI

Google’s repository describes Gemini CLI as an open-source terminal agent. The tools reference documents file, shell, and web-search tools, manual approval for mutators, and secure/containerized execution. The sandbox guide is unusually explicit about implementation choices: macOS Seatbelt, Docker/Podman, gVisor/runsc, LXC/LXD, Windows native sandboxing, tool-level sandboxing, mounts, and sandbox expansion requests. Configuration docs also document extension selection, included directories, session resume, and YOLO mode. A first-party release entry dated 2026-11-04 shows ongoing fixes in sandboxing, hooks, extension downloads, model resolution, and ACP session loading; this is evidence of active iteration, not evidence that every integration is stable.

### Codex CLI

The first-party repository describes Codex as a lightweight coding agent that runs in the terminal and exposes source under an open-source repository. OpenAI’s official prompting guidance documents the `AGENTS.md` contract: files from global and repository paths are enumerated, merged root-to-leaf, and injected as separate instruction messages. Official harness security guidance describes workspace-write baselines, restricted network access, approval/review, and fail-closed controls for agent applications. Those materials are useful for the control-plane comparison, but they should not be over-read as a complete versioned Codex CLI feature specification; CLI-specific details not directly established here remain unknown.

### Aider

Aider’s official docs frame the product as AI pair programming in a terminal. Its mode documentation gives a concrete interaction model: ask for discussion, code for edits, and architect for a main model proposal followed by an editor model translating that proposal into file edits. The official docs also describe a repository map used to provide code context. This is a deliberately human-steerable, git-centered workflow. Architect mode is evidence of staged model collaboration, but not evidence of arbitrary subagent parallelism, sandbox isolation, or a durable action-policy engine.

### Goose

The Goose repository describes an open-source extensible agent that can install, execute, edit, and test with any LLM. Its extension documentation shows command-line extensions, HTTP/streamable HTTP, MCP-style servers, environment variables, timeouts, and deep links whose command arguments are passed separately. The same documentation explicitly warns that the Developer extension can execute commands and modify files without approval, and points users to permission modes and tool permissions for more control. This is a useful reminder that extension packaging, installation trust, runtime authorization, and user approval are distinct concerns.

## Defensible whitespace opportunities

These are opportunities supported by the evidence above. They are not claims that no competitor has partial or private implementations.

1. **Portable capability and policy discovery across agents.** Each product exposes a different vocabulary and configuration surface: Claude tool matchers, OpenCode permission objects, Gemini sandbox/expansion, Codex workspace controls, and Goose extension permissions. A neutral manifest could report “can read repo,” “can edit,” “can execute,” “network,” “MCP,” “subagents,” and “isolation” with provenance and version, then compile a user policy into each adapter. Evidence: the matrix shows fragmented, product-specific policy surfaces; no reviewed source describes a cross-agent capability contract. **Confidence: medium.**

2. **Context compiler with provenance and budget accounting.** Repo maps, instruction files, sessions, rules, and memory are all first-class context mechanisms, but their loading and cost semantics differ. A provider-neutral compiler could select context by task, show why each item was included, enforce deny filters, and emit token/cost estimates. Evidence: Claude documents multiple memory/rule layers; Aider documents a token-budgeted repo map; Codex documents hierarchical instruction injection; other tools expose project settings or sessions. **Confidence: high for the problem, medium for willingness to adopt.**

3. **Durable approval and execution receipts.** Current documentation emphasizes prompts, permission rules, sandbox expansion, hooks, and debug/output modes, but the reviewed sources do not establish a common signed or portable record of requested action, policy decision, actual command, environment, result, and rollback state. A receipt layer would support audit, replay, handoff, and incident review across CLIs. Evidence: strong documented approval controls exist, while standardized cross-agent action receipts are U in the reviewed sources. **Confidence: medium.**

4. **Multi-agent coordination with explicit isolation and merge semantics.** Claude documents subagent contexts, independent permissions, background/parallel work; Gemini documents subagents and session modes; Aider documents a two-model architect/editor pipeline. What remains fragmented or unknown is a neutral task graph with per-worker budgets, filesystem/worktree/network boundaries, cancellation, and deterministic result merge. Evidence: multi-agent primitives are product-specific and do not form a portable orchestration contract in the reviewed sources. **Confidence: medium-high.**

5. **Cross-agent evaluation and portability benchmark.** Release notes and docs show active feature movement, but there is no evidence in this review of a shared benchmark that measures the same task across agents for context recall, approval correctness, tool success, cost, latency, and recovery. A local, reproducible benchmark could score harness behavior without claiming model superiority. Evidence: Gemini’s dated release entry demonstrates fast-moving behavior; the matrix contains many unknowns and configuration-dependent controls. **Confidence: high.**

6. **Supply-chain and extension trust lifecycle.** Claude hooks, MCP servers, OpenCode plugins/custom tools, Gemini extensions, and Goose command extensions all enlarge the trusted computing base. A neutral catalog could inspect provenance, requested capabilities, command arguments, environment variables, network destinations, update history, and approval requirements before installation or activation. Evidence: Claude documents hook handlers; Goose documents executable extensions and environment variables plus an explicit approval warning; other products document extensibility but not a shared trust manifest. **Confidence: high.**

## Limits, contradictions, and follow-up evidence

- Documentation is not behavior. Several products are rapidly changing and support configuration-dependent behavior; the matrix should be re-checked against pinned versions before a product decision.
- Permission policy and OS sandboxing are separate layers. OpenCode’s `allow`/`ask`/`deny`, for example, is directly documented policy control; it is not evidence of a kernel/container boundary. Gemini explicitly documents both layers, making the distinction visible.
- “Open source” describes repository availability/licensing, not identical provider access, security posture, or feature parity.
- Release dates and publication dates are often absent on rolling docs pages. The ledger records `not stated` instead of inventing a publication date; access dates are explicit.
- Unknowns should be answered with version-pinned smoke tests and source inspection, especially for Codex CLI-specific event schemas, each product’s exact secret handling, subagent inheritance rules, and rollback guarantees.

## Source ledger

All URLs below are first-party documentation, repositories, or first-party release/changelog material. **Accessed 2026-11-04** unless noted otherwise. “Publication date” is the date exposed by the source; `not stated` means the page is rolling or did not expose one in the reviewed view.

| ID | Primary source | Publication date | Accessed | Claims used | Confidence |
|---|---|---:|---:|---|---|
| S1 | [Claude Code overview](https://code.claude.com/docs/en/overview) | not stated (rolling docs) | 2026-11-04 | Documentation index exposes overview, extension, context-window, memory, sessions, plugins and Agent SDK surfaces. | High |
| S2 | [Claude Code permissions](https://code.claude.com/docs/en/permissions) | not stated (rolling docs) | 2026-11-04 | Permission system, modes, rule syntax, tool-specific controls and sandboxing are documented. | High |
| S3 | [Claude Code memory](https://code.claude.com/docs/en/memory) | not stated (rolling docs) | 2026-11-04 | CLAUDE.md, rules, imports, user/project scope, auto-memory and AGENTS.md support are documented. | High |
| S4 | [Claude Code hooks reference](https://code.claude.com/docs/en/hooks) | not stated (rolling docs) | 2026-11-04 | Hook lifecycle, command/HTTP/MCP/prompt/agent handlers, matchers, scopes and skill/agent hooks are documented. | High |
| S5 | [Claude Code subagents](https://code.claude.com/docs/en/sub-agents) | not stated (rolling docs) | 2026-11-04 | Independent subagent context, tools, permissions, foreground/background, parallelism and chaining are documented. | High |
| S6 | [Claude Code MCP](https://code.claude.com/docs/en/mcp) | not stated (rolling docs) | 2026-11-04 | Local stdio and remote MCP transports, scopes, authentication, tasks and connectors are documented. | High |
| S7 | [OpenCode repository](https://github.com/anomalyco/opencode) | rolling repository | 2026-11-04 | Open-source terminal coding agent identity and repository surface. | High |
| S8 | [OpenCode permissions](https://dev.opencode.ai/docs/permissions/) | not stated (rolling docs) | 2026-11-04 | `allow`/`ask`/`deny`, granular rules, wildcard/object syntax, and auto mode preserving explicit deny. | High |
| S9 | [Gemini CLI repository](https://github.com/google-gemini/gemini-cli) | rolling repository | 2026-11-04 | Open-source terminal agent identity; MCP client/server topics and docs/evals directories. | High |
| S10 | [Gemini CLI tools reference](https://github.com/google-gemini/gemini-cli/blob/main/docs/reference/tools.md) | not stated (rolling docs) | 2026-11-04 | File/shell/web-search tools, manual confirmation for mutators, trusted folders, sandboxing and `/tools` discovery. | High |
| S11 | [Gemini CLI sandbox guide](https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/sandbox.md) | not stated (rolling docs) | 2026-11-04 | Seatbelt, Docker/Podman, gVisor, LXC, Windows native, tool-level sandboxing, mounts and expansion requests. | High |
| S12 | [Gemini CLI release v0.67.0-nightly.20261104](https://github.com/google-gemini/gemini-cli/releases/tag/v0.67.0-nightly.20261104.g89e9d25d6) | 2026-11-04 | 2026-11-04 | Release notes list sandbox, hooks, extension download, model resolution and ACP session-load fixes. | High |
| S13 | [OpenAI Codex repository](https://github.com/openai/codex) | rolling repository | 2026-11-04 | Codex is described as a lightweight coding agent that runs in the terminal; source/docs/sdk layout is visible. | High |
| S14 | [OpenAI Codex prompting guide](https://developers.openai.com/cookbook/examples/gpt-5/codex_prompting_guide) | 2026-03-04 (page states “8 months ago” at access) | 2026-11-04 | `AGENTS.md` discovery, root-to-leaf merge order, injected instruction messages and mid-rollout updates. | High |
| S15 | [OpenAI agent environment security](https://developers.openai.com/api/docs/guides/agents-api/environments/security) | not stated (rolling docs) | 2026-11-04 | Workspace-write baseline, restricted network, automatic review, environment-key separation and sandbox prerequisites. | High for agent harness; medium for CLI equivalence |
| S16 | [Aider repository](https://github.com/Aider-AI/aider) | rolling repository | 2026-11-04 | AI pair programming in the terminal; open repository and model/provider topic surface. | High |
| S17 | [Aider chat modes](https://github.com/Aider-AI/aider/blob/main/aider/website/docs/usage/modes.md) | not stated (rolling docs) | 2026-11-04 | Ask/code/architect/help modes and architect/editor two-model workflow. | High |
| S18 | [Aider documentation](https://aider.chat/docs/) | not stated (rolling docs) | 2026-11-04 | Repository map, coding conventions, model/provider usage and terminal workflow are documented. | High |
| S19 | [Goose repository](https://github.com/aaif-goose/goose) | rolling repository | 2026-11-04 | Open-source extensible agent identity; install/execute/edit/test with any LLM; ACP/MCP topics. | High |
| S20 | [Goose extensions](https://github.com/aaif-goose/goose/blob/main/documentation/docs/getting-started/using-extensions.md) | not stated (rolling docs) | 2026-11-04 | Command-line/HTTP extensions, environment variables, timeouts, deep links, separate args and approval warning. | High |

## Recommended next research step

Before committing to a new orchestrator surface, pin one version of each tool and run the same local task set under an explicit policy profile. Record requested actions, approvals, actual commands, files touched, context sources, tokens/cost where available, elapsed time, failures, and recovery. That experiment would convert the current evidence-backed design hypotheses—especially portable policy, receipts, and context provenance—into measurable product requirements.
