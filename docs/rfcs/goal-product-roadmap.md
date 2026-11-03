# Goal product implementation roadmap

Status: implemented and locally verified, 2026-11-02. Experimental functionality;
no general correctness or agent-quality improvement claim. Scope approved in the
implementation conversation.

Outcome: deliver all four phases of the goal product roadmap on the existing
GoalPort/ProofSDK, proof store and seven-tool MCP profile. Deterministic goal
evaluation remains authoritative. Host approvals govern command execution.

## Ordered delivery and acceptance

- [x] Phase 1: goal CLI facade, readable cockpit, evidence labels, ranked next
  actions, contract version diff, versioned receipt JSON schema. Verify CLI
  lifecycle and schema against actual receipts; test unknown and stale states.
- [x] Phase 2: goal contract/blockers in WorkPackets, criterion-to-change query,
  pre-action goal checks, post-action observations, portable agent handoff and
  resume. Verify session lifecycle and import re-adoption across mock agents.
- [x] Phase 3: revision-bound goal baselines, regression watch events, PR receipt
  artifact, opt-in CI admission gate. Verify later source changes reopen checks,
  unknown evidence denies admission, and default CLI behavior stays compatible.
- [x] Phase 4: opt-in comparative evaluation for baseline, plan, goal contract,
  and adaptive verification; real-repository task definitions and adversarial
  cases; report false satisfaction, regressions, scope violations, unresolved
  intent, verification cost and handoff success. Verify report reproducibility
  offline; distinguish live runs from fixtures. Reuse the ongoing real-repo
  experiment rather than overwrite another contributor's work.

## Ownership and constraints

Phase 4 progress: additive goal measurement/analyzer modules reuse the existing
real-repository experiment scorers, with four condition labels and separate
fixture/live groups. Adversarial measurement tests cover false completion,
scope escape, regression, missing oracle evidence and unknown cost/handoff data.
Four-arm collection now runs through `--condition goals`, using a public-brief
contract adapter and at most two adaptive attempts. Grader observations generate
goal-report.json; fixture transport tests exercise the real SDK and hidden-evidence
isolation. All 12 pinned tasks now have three curated public behavioral/preservation
criteria, with public checks represented separately as SHOULD evidence. Live rows
require model, pinned revision and repetition; mixed model/revision pooling is
rejected. Optional handoff trials now continue each arm in a new session, rebinding
goal intent without imported evidence/adoption. The final recipient answer and
scope must pass independent grading for handoffSuccess. Fixture tests cover all
four conditions with/without a handoff. A matched one-task live smoke completed
on 2026-11-02; all four conditions timed out and both goal conditions abstained.
The stored report reproduces exactly. See [live evidence and its limits](../proof-system/16-goal-live-pilot.md).
No agent-quality improvement is claimed; broader effectiveness studies remain
future evaluation beyond implementation acceptance.

Live pilot attempt (2026-11-01): the one-task, four-condition ofetch comprehension
pilot stopped before a graded attempt when the pinned free provider returned
`provider.free-limit` / HTTP 429. `/tmp/repospine-goal-pilot-20261101/agent-unavailable.json`
records the stop. No live success/failure or quality rate is inferred. Quota
recovery or an explicitly approved alternative model is required for live evidence;
remaining implementation/offline verification can continue independently.

Phase 1 progress: CLI alias and cockpit, proof-planner action projection, and
retained contract diff are implemented. CLI/SDK tests cover initial adoption,
identical version comparison, invalid/missing history, staged draft exclusion,
and changed non-goals after re-adoption. Evidence labels and goal-specific
verification ranking now distinguish support kinds and prioritize safety checks,
severity and unresolved criterion coverage per declared cost. Receipt schema now
ships through SDK and CLI, with strict Ajv validation against actual receipts.

Phase 2 progress: optional host proof integration embeds revision-bound goal
evaluation in initial and failure follow-up WorkPackets, within privacy and
rendered-budget bounds. The delivered agent prompt is checked in integration
tests. Durable `requireGoal` adds goal satisfaction to completion admission and
survives omitted flags on resume; explicit weakening is rejected. WorkPackets and
handoff text expose the effective policy.
Existing control-plane and MCP tests pass. `checkAction` and the CLI `action`
operation now expose criterion-to-path mappings and preflight checks for scope,
authorization, non-goal overlaps, preserved contracts and expected revision.
Controlled launches now check optional declared `proposedPaths` before starting
the agent. Denied edits cannot be overridden by approval. Goal-linked provider
handoffs and direct task resumes preserve linkage and policy, require the host
observer and reject substitution/weakening. Cross-repository transfer tests require
local adoption and fresh verification with no imported verdicts or baseline.

Phase 3 progress: existing proof watch emits revision-bound goal regression events
for observed transitions out of SATISFIED, with blockers and changed artifacts.
CLI watch serializes the event and ordinary reports include goal status. Repeated
non-satisfied observations do not repeat the event. Historical baseline selection,
Markdown PR receipt artifacts now render through SDK and CLI with escaped text.
`atlas goal gate` implements local CI admission through
fresh evaluation, with exit failure for unknown or unsatisfied goal status.
`goalBaseline` selects the last retained local satisfied receipt for the current
contract version, surviving restarts with no new store. Watcher startup checks
the durable baseline and reports regressions from before startup. An opt-in
reusable workflow and SDK-backed CI runner now adopt reviewed specs locally,
verify declared obligations and upload receipts. Local built-runner verification
and remote caller execution are tracked separately.

Core owns contracts, proof owns deterministic projections, storage owns proof
persistence, SDK composes context/session/verifier integrations, CLI/MCP consume
SDK only. Extend existing sessions, graph projections and history. No new store
or graph. Additive APIs and a command alias preserve legacy callers. Any required
ownership change needs an ADR before implementation. External agent tests use
mock transports; live evaluation requires available installed agents and explicit
provider configuration. Never turn fixture results into product-quality claims.

## Verification and stopping condition

See [delivery audit](../proof-system/15-goal-product-audit.md) for the requirement
to source/test mapping, passing gates and remaining live-evidence boundary.

Each slice receives behavioral tests, typecheck and focused lint/format checks;
run `pnpm check` before final delivery. Keep unrelated worktree changes intact.
Completion requires every checklist item plus current evidence for each acceptance
path. If live evidence is unavailable, leave that item open and report the gap.
