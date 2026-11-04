# Repository fit and buildable differentiation wedges

Status: repository audit, 2026-11-04. This document is evidence from the
current worktree, not a product decision or an approved architecture change.
It intentionally does not repeat competitor research. “Implemented” below
means code and nearby tests exist; “partial” means a real slice exists with a
documented boundary; “experimental” means opt-in or explicitly not proven for
general production use; “planned” means a design contract or future surface,
not a shipped capability.

## Decision question and scope

What can this repository become, with the smallest additional build, for a
terminal/orchestrator product that is differentiated by repository awareness,
safe delegation, and verifiable follow-through?

In scope: current CLI entry points, SDK composition, ports, context/indexing,
agent processes and sessions, bounded orchestration, WorkPackets/control plane,
proof/goal lifecycle, Skills, Toolkit trust/install seams, MCP, and security
constraints. Out of scope: competitor comparison, browser automation, a new
agent runtime, or changing product code/docs outside this file.

## Executive finding

The repository is already a credible substrate for a “repository-aware agent
control plane,” not a blank slate for a Claude-Code clone. Its strongest seam is
the chain:

```text
Context SDK → bounded WorkPacket → SessionPort → external CLI
           → task ledger / handoff → verifier / proof / goal receipt
```

That chain is more differentiated and buildable than starting with a generic
router or interactive TUI. The largest missing user-facing layer is still the
standalone router/slash experience; the repository explicitly marks it planned
even though its underlying process, session, context, and bounded plan pieces
exist.

## Capability map with evidence

| Capability | Status in this repository | Exact evidence and tests | Dependency implication |
|---|---|---|---|
| Repository scan, hashes, parsing, graph, SQLite context, ranked search | [IMPLEMENTED] with parser [PARTIAL] for non-TS languages | `packages/scanner/src/`, `packages/hashing/src/`, `packages/parser/src/`, `packages/graph/src/`, `packages/storage/src/`, `packages/search/src/`; tests beside each package, including `packages/parser/tests/treesitter.test.ts` and `packages/graph/tests/graph.service.test.ts`; canonical summary `docs/CURRENT_STATE.md` §3 | Feature packages implement `core` ports and may only depend inward. Consumers must use the SDK, never the DB or feature packages directly (`docs/architecture/DEPENDENCIES.md`). |
| Context read API and deterministic assembly | [IMPLEMENTED] | `packages/sdk/src/context/sdk.ts`, `packages/context/src/context-builder.service.ts`, `packages/context/tests/context-builder.service.test.ts`, `docs/reference/CONTEXT_SDK.md` | `createContextSDK` is the sole consumer read interface. Any wedge that needs repository evidence should compose here, not add storage access. |
| Context budgeting, deny filtering, freshness, slices, instructions, Skills injection | [IMPLEMENTED] / [PARTIAL] at the edges | `packages/sdk/src/context-integration/assemble.ts`, `budget.ts`, `deny.ts`, `staleness.ts`, `slice.ts`, `instructions.ts`, `packages/sdk/src/skills/`; `packages/sdk/tests/context-integration.test.ts` and related tests; `docs/reference/CONTROL_PLANE.md` | Reuse `ContextIntegration`; do not create a second prompt/context compiler. Repository text is untrusted and packets are bounded. |
| AI CLI discovery and one-shot invocation | [IMPLEMENTED] | `packages/core/src/ports/agent.port.ts`, `packages/agents/src/agent.service.ts`, `packages/agents/src/adapter.ts`, `packages/agents/src/process.ts`, `packages/agents/tests/agent.service.test.ts`, `process.spawn.test.ts`, `process.launch.test.ts` | Provider-specific binary/argument logic remains in adapters. New callers use `createAgentService` from `packages/sdk/src/agents/index.ts`; no direct `child_process` from CLI/UI. |
| Independent long-running sessions | [IMPLEMENTED] | `packages/core/src/ports/session.port.ts`, `packages/agents/src/session-manager.ts`, `packages/agents/tests/session-manager.test.ts`, `docs/architecture/AGENT_SESSIONS.md`; CLI wiring in `apps/cli/src/commands/sessions.ts` and SDK composition in `packages/sdk/src/sessions/manager.ts` | In-memory lifecycle; no durable session DB. `stdio: inherit` is available for interactive handoff, while captured output is bounded. |
| Multi-agent explicit role plans | [IMPLEMENTED], but not a generic autonomous router | `packages/core/src/ports/orchestrator.port.ts`, `packages/sdk/src/orchestrator/{plan,executor,combine,orchestrator}.ts`, `packages/sdk/tests/orchestrator.test.ts`, `docs/architecture/AGENT_ORCHESTRATOR.md` | Plans are fixed, capped role lists; execution goes through `SessionPort` and `ContextIntegration`. No dynamic spawning or agent-to-agent autonomy. |
| Context → agent WorkPackets and handoff | [EXPERIMENTAL] / [IMPLEMENTED opt-in] | `packages/sdk/src/context-integration/work-packet.ts`, `index.ts`, `handoff.ts`, `task-ledger.ts`, `packages/sdk/src/context-integration/control-plane.ts`, `packages/sdk/tests/control-plane.test.ts`, `docs/reference/CONTROL_PLANE.md` | Uses existing Context SDK, SessionPort, VerifierPort, optional ProofPort. Legacy delivery remains default; the control plane does not sandbox an external agent. |
| Deterministic verification and proof lifecycle | [IMPLEMENTED] / [EXPERIMENTAL] as a product layer | `packages/verifier/src/`, `packages/proof/src/service.ts`, `packages/sdk/src/proof/`, `packages/sdk/tests/proof-lifecycle.test.ts`, `packages/sdk/tests/proof.test.ts`, `docs/proof-system/12-implementation-status.md` | Proof owns a separate `.codeatlas/proof.db`; consumers go through `createProofSDK`. Runtime/probe execution is host-approved and bounded, not arbitrary model commands. |
| Goal contracts, adoption, coverage, differential, regression watch | [EXPERIMENTAL] | `packages/core/src/ports/goal.port.ts`, `packages/proof/src/goal-*.ts`, `packages/sdk/src/proof/cockpit.ts`, `packages/sdk/tests/goal-sdk.test.ts`, `goal-predicates.test.ts`, `docs/proof-system/14-goal-satisfaction.md`, `docs/CURRENT_STATE.md` top sections | Goal status is separate from test/proof status; gating is opt-in. Do not market this as general correctness or live-agent quality evidence. |
| CLI surface: indexing, search, context, sessions, agents, tools, Skills, prove, doctor, MCP | [IMPLEMENTED] but broad and uneven | Registration: `apps/cli/src/commands/index.ts`, entry point `apps/cli/src/cli.ts`; command implementations under `apps/cli/src/commands/`; CLI coverage in `apps/cli/tests/cli.test.ts`, `prove.test.ts`, `skills.test.ts`, `setup.test.ts` | CLI delegates to SDK and MCP. A new wedge should add the smallest command surface over an existing SDK seam, not business logic in `apps/cli`. |
| MCP context and proof integration | [IMPLEMENTED] | `packages/mcp/src/server.ts`, `handlers.ts`, `resources.ts`, `proof.ts`, `packages/mcp/tests/tools.test.ts`, `work-packet.test.ts`, `proof.test.ts`, `docs/reference/MCP.md` | MCP is a thin SDK consumer. Read-only context tools are distinct from the opt-in stateful proof profile. |
| Skills | [IMPLEMENTED] for canonical built-ins/custom loader; recommendations remain limited | `packages/toolkit/src/skills/`, `packages/sdk/src/skills/`, `packages/toolkit/src/skills/prebuilt/`, `apps/cli/src/commands/skills.ts`, `apps/cli/tests/skills.test.ts`, `docs/CURRENT_STATE.md` Skills section | One canonical `SKILL.md` loader. Web-facing Skills use agent web access and must report rendering-dependent checks as unable to run; browser runner is not a dependency. |
| Toolkit registry, manifests, compatibility, installer, configurator, trust | [IMPLEMENTED] slices inside an overall [PARTIAL] Toolkit | `packages/core/src/ports/{tool-registry,compatibility,installer,configurator,security}.port.ts`, `packages/toolkit/src/{registry.service,manifest,compatibility.service,installer.service,configurator.service,security.service}.ts`, `packages/sdk/src/toolkit/`, `packages/toolkit/tests/`, `apps/cli/src/commands/tools.ts`, `docs/reference/TOOL_MANIFEST.md`, `docs/architecture/AGENT_TOOLKIT.md` | Official channels only (`npm`, `pip`, `cargo`, `go`) in the safe MVP; approval, compatibility, and security gates precede install. No implicit tool/Skill installation in setup. |
| Browser control / benchmark package / `atlas browse` | [PLANNED non-goal for this phase] / removed | Absence is recorded in `docs/CURRENT_STATE.md`, `docs/reference/SECURITY.md`, and `docs/architecture/AGENT_TOOLKIT.md`; no `BrowsePort`, Playwright dependency, benchmark package, or `apps/server` is present | Do not make browser automation a hidden dependency of a wedge. If revisited, it needs a separately approved security/design decision. |
| Interactive TUI and `/claude`-style slash router | [PLANNED / v2 not shipped] | `apps/cli/src/cli.ts` prints help for bare invocation; canonical status in `docs/CURRENT_STATE.md` § Unified AI CLI Orchestrator and `docs/architecture/AGENT_ORCHESTRATOR.md`; the TUI source is explicitly untracked/not shipped | The router can build on existing `AgentPort`, `SessionPort`, and SDK integration, but its UX, TTY ownership, multiplexing, and approval model are not approved by this audit. |

## Current entry points and reusable seams

### User-facing entry points

- `apps/cli/src/cli.ts` builds the `repospine` CLI with `atlas` compatibility
  alias. `apps/cli/src/commands/index.ts` registers the command surface.
- Context workflows are in `apps/cli/src/commands/context.ts`; they cover
  build/explain/json/export/launch/attach/handoff behavior and are the closest
  existing terminal workflow to a context-aware agent shell.
- Session operations are in `apps/cli/src/commands/sessions.ts`; installed
  agent detection/launch guidance is in `apps/cli/src/commands/agents.ts`.
- `apps/cli/src/commands/prove.ts`, `verify.ts`, and `warden.ts` expose proof,
  verification, and optional Warden-related workflows. Their exact availability
  must be treated as current CLI behavior, not inferred from the roadmap.
- `packages/mcp/src/server.ts` and `apps/chatgpt-plugin/src/` are integration
  entry points for MCP consumers; `apps/extension/src/` is the VS Code consumer.

### Ports and factories worth reusing

- `AgentPort`: `packages/core/src/ports/agent.port.ts`; factory
  `packages/sdk/src/agents/index.ts`.
- `SessionPort`: `packages/core/src/ports/session.port.ts`; factory
  `packages/sdk/src/sessions/manager.ts`.
- `OrchestratorPort`: `packages/core/src/ports/orchestrator.port.ts`; factory
  `packages/sdk/src/orchestrator/orchestrator.ts`.
- Context: `createContextSDK` in `packages/sdk/src/context/sdk.ts` and
  `createContextIntegration` in `packages/sdk/src/context-integration/index.ts`.
- WorkPackets/control: `packages/sdk/src/context-integration/work-packet.ts` and
  `control-plane.ts`; durable task ledgers in `task-ledger.ts`.
- Proof/goal: `createProofSDK` in `packages/sdk/src/proof/index.ts` and
  `GoalPort`/`ProofPort` in `packages/core/src/ports/`.
- Verification: `VerifierPort` in `packages/core/src/ports/verifier.port.ts` and
  `packages/sdk/src/verifier.ts`.
- Usage: `UsagePort` in `packages/core/src/ports/usage.port.ts` and
  `packages/sdk/src/usage/service.ts`; the separate usage DB and tri-state
  accounting are described in `docs/reference/USAGE.md`.
- Toolkit trust/install/configuration: ports in
  `packages/core/src/ports/`, implementations in `packages/toolkit/src/`, and
  SDK factories in `packages/sdk/src/toolkit/`.

These seams imply a narrow extension rule: new product behavior should be a
consumer-level composition in the SDK (and a thin CLI/MCP adapter), or an
explicit new `core` port with an ADR if no existing seam fits. Feature packages
must not import one another sideways. The canonical matrix is
`docs/architecture/DEPENDENCIES.md`.

## Constraints and security boundaries

1. External CLIs are launched only through the agent/session/process seam.
   `packages/agents/src/process.ts` uses argument arrays, `shell: false`, bounded
   output, working-directory validation, timeouts, and SIGTERM→SIGKILL handling.
   `docs/reference/SECURITY.md` forbids shell interpolation and automatic
   execution of AI-generated commands.
2. Repository contents, Skills, MCP arguments, provider responses, and child
   output are untrusted. `packages/sdk/src/context-integration/deny.ts`, MCP
   validation, path checks, and bounded packet/output code are existing controls;
   they are not a substitute for a sandbox.
3. Context is privacy-sensitive. `docs/reference/PRIVACY.md` and
   `docs/reference/CONTEXT_SDK.md` require narrow, relevant context through the
   SDK. A wedge must not upload a whole repository implicitly or read `.env*`,
   credentials, or private keys.
4. The control plane observes edits and verifies explicit host-approved checks;
   `docs/reference/CONTROL_PLANE.md` explicitly says it is not an external-agent
   sandbox. A product claim of containment would exceed current evidence.
5. Toolkit installation is approval-gated and fail-closed on incompatible or
   blocked trust states. It uses official distribution channels and records
   provenance; this is a useful bootstrap boundary, not proof that third-party
   tools are safe.
6. The session manager is in-memory and can orphan children if its host is
   force-killed before shutdown. `docs/architecture/AGENT_SESSIONS.md` records
   this limitation. Durable daemon supervision would be a new scope, not an
   assumption.
7. Node `>=22.13.0` and `node:sqlite` are shared runtime constraints. Package
   and release evidence lives in `docs/CURRENT_STATE.md` and the root/package
   manifests.

## Ranked buildable wedges

Scores are comparative judgments for this repository, not market claims:
1 = low and 5 = high. “Validation cost” is inverted in the total: a high score
means cheap to validate. Each wedge is intentionally smaller than “build a
Claude Code competitor.”

| Rank | Candidate wedge | Differentiation | Feasibility | Defensibility | Validation cost | Why this is buildable here |
|---:|---|---:|---:|---:|---:|---|
| 1 | **Proof-bound agent workbench**: launch one task with a bounded WorkPacket, explicit scope, verification, proof receipt, and optional adopted goal gate | 5 | 4 | 5 | 3 | `createContextIntegration`, `createControlPlane`, `SessionPort`, `VerifierPort`, `ProofSDK`, task ledgers, and goal contracts already form the path. The first product can be a focused `atlas task/run` workflow over existing factories, without a new agent runtime. |
| 2 | **Cross-agent handoff and recovery cockpit**: pause/resume a task across Claude/Gemini/Codex/OpenCode with a portable context slice, decisions, prior output, freshness state, and next action | 5 | 4 | 4 | 4 | `task-ledger.ts`, `handoff.ts`, `slice.ts`, `SessionPort`, `atlas context handoff`, and provider-neutral WorkPackets exist. The validation loop is local and observable: switch providers on a fixture task and inspect retained scope/context/decision state. |
| 3 | **Bounded multi-agent review fabric**: explicit architecture/security/test roles, isolated scopes, timeouts, cancellation, attributed outputs, and surfaced conflicts, optionally admitted through proof | 4 | 4 | 4 | 3 | `createOrchestrator`, `buildPlan`, `executePlan`, `combineResults`, and `packages/sdk/tests/orchestrator.test.ts` already cover the hard lifecycle. The product wedge is packaging/review UX and evidence linkage, not dynamic agent spawning. |
| 4 | **Context quality and budget compiler for agents**: explain exactly why each file/range entered a prompt, what was denied/stale/truncated, and how much context was spent | 4 | 5 | 4 | 5 | Context ranking, budget, deny filters, staleness, slices, WorkPacket rendering, and explanation models are implemented. A read-only report or MCP/CLI view can validate usefulness before any autonomous action is added. |
| 5 | **Trust-aware agent toolchain bootstrap**: recommend/install/configure only compatible, approved tools and Skills, with provenance and rollback evidence | 4 | 3 | 4 | 3 | Registry, manifest, compatibility, installer, configurator, SecurityPort, `atlas setup`, and `atlas tools` exist. The smallest test is a fixture catalog plus mocked official installers; avoid network discovery or marketplace claims. |
| 6 | **Repository intelligence gateway for any agent**: SDK/MCP/extension surface that provides symbol-aware search, dependency/test edges, summaries, and bounded file ranges | 3 | 5 | 4 | 5 | `createContextSDK`, MCP tools/resources, graph/test edges, search, and extension consumers are mature. It is the safest wedge operationally, but likely less differentiated unless paired with the proof/handoff layer. |

### Recommended sequence

Start with wedge 1, then add wedge 2 as the retention/recovery loop. Wedge 3
can reuse the same packet, ledger, session, and proof APIs once single-task
admission is trustworthy. Wedge 4 should be shipped as observability inside
the first workflow because it makes context quality inspectable and lowers
validation cost. Wedge 5 is a channel/distribution wedge after the core loop,
not a reason to broaden the installer. Wedge 6 remains the compatibility
surface and adoption funnel.

This sequence is a recommendation, not approval to change architecture. It
assumes the existing SDK/ports remain the composition boundary and that any
new durable state, router, daemon, or sandbox receives separate design review.

## What not to build or claim from this evidence

- Do not claim a shipped `/claude`/`/gemini` slash router or TUI: the canonical
  docs mark it v2/not shipped or planned.
- Do not add `atlas browse`, Playwright, a browser engine, or an `apps/server`
  benchmark path to make the product story work; those are explicit non-goals
  for this phase.
- Do not call the control plane an agent sandbox, autonomous executor, or
  correctness oracle. It observes external edits and applies explicit gates.
- Do not turn bounded role plans into dynamic swarm behavior without a new
  contract, security review, and evidence for cancellation/isolation semantics.
- Do not bypass `createContextSDK`, `createProofSDK`, or SDK Toolkit factories
  from CLI/MCP/editor code.
- Do not infer provider equivalence: adapter-specific flags, auth, output, and
  interactive behavior remain provider-owned.
- Do not report estimated/unknown usage as actual cost; preserve the tri-state
  contract in `packages/core/src/ports/usage.port.ts` and `docs/reference/USAGE.md`.

## Validation plan for the top three wedges

These are proposed experiments, not implementation work performed by this
audit.

1. **Proof-bound workbench:** use a small fixture repository; build a packet,
   launch a mocked provider through `SessionPort`, observe an allowed and an
   out-of-scope edit, run explicit verification, and inspect the proof/goal
   receipt. Success requires deterministic denial/admission and no secret or
   unbounded output leakage.
2. **Handoff cockpit:** run the same task with two mocked providers; create a
   handoff, change the provider, and verify the task ledger preserves scope,
   decisions, freshness/exclusions, and prior output without copying the whole
   repository into the prompt.
3. **Review fabric:** run a three-role fixture plan in parallel and sequential
   modes; force a timeout, launch failure, and conflicting findings. Verify
   cancellation, no orphan sessions, bounded output, role attribution, and
   surfaced conflicts.

## Evidence ledger and confidence

Primary evidence is the repository itself: canonical state and architecture
docs named above, implementation paths, and adjacent Vitest tests. No external
competitor source was used because the request explicitly asked not to duplicate
that research. Confidence is high for existence/status claims tied to code and
tests, medium for maturity labels where the repository itself calls a feature
experimental, and low for market/differentiation claims until the proposed
validation experiments are run.

The audit is complete when this file is reviewed against the current worktree;
it does not authorize any of the proposed wedges or architecture changes.
