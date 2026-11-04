# User Workflow and Product Wedge Research

Status: research artifact, 2026-11-04. Not a feature claim and not a
commitment. Every statement is labelled **observed** (directly supported by a
cited source or the repository), **inferred** (this report's synthesis), or
**unknown**. Feature claims about RepoSpine are cross-checked against
`docs/CURRENT_STATE.md` and the cited source paths; anything not verified there
is marked **unknown**.

Scope: friction in five workflows — repository understanding, AI task handoff,
multi-agent work, tool setup, and change verification — translated into 4–6 jobs
to be done, mapped to what RepoSpine supports today and what is missing, and
ranked as narrow opportunities.

Companion research: this file is `02` in `docs/research/strategy/`; it is
upstream input to `00-recommendation.md` and independent of
`01-market-landscape.md` (landscape), `03-technical-moat.md` (moat), and
`04-validation-adoption.md` (evaluation).

---

## 1. Method and evidence base

**Question.** Where does real, cited friction exist in the five workflows, and
which narrow workflow opportunity does RepoSpine's *existing* implementation
uniquely position it to own?

**Method.** (1) Gather primary and authoritative sources on each workflow's
friction. (2) Extract only measurable or directly stated findings. (3) Define
jobs to be done in situation → motivation → expected-outcome form. (4) Map each
job to RepoSpine support with exact paths from `docs/CURRENT_STATE.md` and the
source tree. (5) Rank opportunities on evidence strength, existing leverage,
differentiation, narrowness, and claim-safety.

**Evidence label key:** `observed` = stated by a cited source or verifiable in
the repo; `inferred` = this report's interpretation; `unknown` = no reliable
signal.

### Sources (12; ≥6 are direct/primary)

| # | Source | Type | Establishes |
|---|--------|------|-------------|
| S1 | Cemri et al., *Why Do Multi-Agent LLM Systems Fail?* (MAST), arXiv:2503.13657 | Primary study (UC Berkeley) | 14 multi-agent failure modes in 3 categories; failure distribution |
| S2 | Agrawal et al., *Code Compass*, arXiv:2405.06271 | Primary study (UC Berkeley) | Where developers get stuck understanding an unfamiliar codebase |
| S3 | Becker et al., *Measuring the Impact of Early-2025 AI on Experienced OSS Developer Productivity* (METR), arXiv:2507.09089 | Primary RCT | 19% slowdown; implicit-context and location failures; low acceptance |
| S4 | *2025 Stack Overflow Developer Survey — AI* | Primary survey (49k+ respondents) | Trust vs usage gap; top frustrations; agent adoption and concerns |
| S5 | *2025 DORA Report — State of AI-assisted Software Development* | Primary industry research (~5,000 respondents) | AI as an amplifier; returns come from the surrounding system |
| S6 | *(Don't) Trust, but (Don't) Verify*, arXiv:2609.21020 | Primary study | Developers struggle to assess security of AI-generated code |
| S7 | *Model Context Protocol* docs | Primary specification | Open standard for connecting AI tools to data/tools |
| S8 | *Stack Overflow Developer Survey 2025 — leaders' analysis* | Primary (same survey) | Trust in AI accuracy fell to 29% (from 40% in 2024) |
| S9 | *Lokalise Developer Delay Report* | Industry survey | Tool installation/configuration and env setup as recurring time sinks |
| S10 | *platformengineering.com* summary of the delay research | Secondary (labelled) | ~3 hours/week; ~20 workdays/year lost to these frictions |
| S11 | *JetBrains research*, reviewing AI-generated code | Vendor research (labelled) | Review friction is "trust calibration" |
| S12 | MAST dataset/repo (github.com/multi-agent-systems-failure-taxonomy/MAST) | Primary artifact | Reproducible traces behind S1 |

> Caveat on S9–S11: vendor/industry material is self-reported and directional,
> not controlled. S3 is a rigorous RCT but covers one setting (senior
> contributors on large, mature repos); its authors explicitly warn it does not
> generalise to greenfield or unfamiliar-codebase work.

---

## 2. Evidence → friction (what is actually measured)

### 2.1 Repository understanding

- **observed (S2):** developers spend an average of **58%** of their time on
  program comprehension, and roughly **35%** navigating the codebase; **42%** of
  the 14 participants tried a split-screen "docs beside code" approach and
  **abandoned it** (some within 10 minutes) because matching documentation to
  the active code "was taking too long and isn't helping".
- **observed (S2):** participants **failed to match active code to pertinent
  documentation** and vice versa; they then turned to LLMs but often lacked the
  *prompting/context skill* to give the model enough repository context, and
  incorrect or over-complex suggestions "mounted further confusion".
- **observed (S3):** experienced developers report AI "doesn't pick the right
  location to make the edits" and lacks **implicit/tacit repository context**
  (`~1.1M` LOC mature repos). AI helped most on *unfamiliar* tasks/APIs.
- **observed (S4):** only **20.8%** currently use AI to *learn about a codebase*;
  **34.9%** plan to use it partially; **39.4%** don't plan to at all.

**inferred:** the bottleneck is not raw search but **task-scoped orientation**:
knowing which few files/functions matter for *this* change and why, with the
repository's own structure as evidence.

### 2.2 AI task handoff (agent to agent, session to session)

- **observed (S4):** top AI frustration is "solutions that are almost right, but
  not quite" (**66%**); second is "debugging AI-generated code is more
  time-consuming" (**45%**); **16.3%** say "it's hard to understand how or why
  the code works"; **20%** report becoming less confident in their own
  problem-solving.
- **observed (S3):** developers accept **<44%** of AI generations; **75%** read
  every line; **56%** often make major cleanups; **~9%** of AI-allowed time is
  spent reviewing/cleaning AI output.
- **observed (S4):** trust in accuracy trails usage — **46% distrust** vs **33%
  trust** (only **3%** "highly trust"); accuracy-trust fell to **29%** (from 40%
  in 2024, S8). Experienced developers are the most cautious.

**inferred:** continuity — re-supplying the right, fresh, permissioned context
when work moves between an agent, a new session, or a human — is the repeated
tax behind "almost right".

### 2.3 Multi-agent work

- **observed (S1):** across 200+ traces/7 frameworks, MAST found **14 failure
  modes** in three categories — specification (**41.8%**), inter-agent
  misalignment (**36.9%**), task verification (**21.3%**). Concrete modes include
  **context loss (3.3%)**, **information withholding (1.7%)**,
  **reasoning–action mismatch (14.0%)**, and **no/incomplete + incorrect
  verification (13.5%)**. ChatDev reached only **33.3%** correctness on
  ProgramDev; its verifier did only superficial checks. Adding a *higher-level*
  verification step raised success by **+15.6%**.
- **observed (S4):** agents are not mainstream — **38%** have no plans to adopt
  them; **52%** don't use them or stick to autocomplete; only **17%** agree
  agents improved *team collaboration* (the lowest-rated impact), while **28.1%**
  use agent/multi-agent orchestration and **34.4%** use MCP servers.
- **observed (S1):** failures stem from **system/organisational design**, not
  just model capability; "simple fixes are insufficient".

**inferred:** multi-agent value today is concentrated in **bounded,
verification-backed decomposition**, not open-ended autonomous teams.

### 2.4 Tool setup

- **observed (S9/S10):** tool **installation and configuration (34%)** and local
  **environment setup (24%)** are among the most common recurring issues;
  aggregate ≈**3 hrs/week** (~20 workdays/yr) of non-core time.
- **observed (S4):** **81%** have security/privacy concerns about AI agents,
  **87%** accuracy concerns; **~46%** agree that "integrating AI agents with my
  existing tools and workflows can be difficult"; **38%** plan no agent adoption.
- **observed (S7):** MCP is the emerging standard for tool/data connections
  (GitHub MCP Server used by **42.8%** of agent developers, S4).

**inferred:** the pain is not installing one tool but **trustworthy, reversible,
compatibility-aware setup** across agents, MCP servers, and skills.

### 2.5 Change verification

- **observed (S4):** the dominant cost of AI code is post-hoc human verification
  (S4 frustrations above).
- **observed (S6/S11):** developers struggle to spot security issues in
  AI-generated code; the core problem is **trust calibration**, not raw review
  effort.
- **observed (S1):** verification failures are a distinct, frequent failure
  category, and current verifiers are often superficial.
- **observed (S3):** reviewers report needing to **modify 100%** of AI code at
  least sometimes.

**inferred:** the missing artifact is a **portable, revision-bound statement of
what is proven, what is unverified, and what regressed** — not another linter.

---

## 3. Jobs to be done

Each job uses the form: *When <situation>, I want to <motivation>, so I can
<expected outcome>.* Support paths were verified in the source tree.

### JTBD-1 — Task-scoped repository orientation
*When a change lands in an area I don't know, I want the few files/symbols that
matter for this task with reasons, so I can build a correct mental model without
reading the whole repo.*

- **Evidence:** S2 (58%/35%, split-screen abandoned), S3 (implicit context,
  wrong-location edits), S4 (20.8% currently AI-learn codebases).
- **RepoSpine support (observed):** pipeline `scanner → hashing → parser → graph
  → storage → search`; Context SDK read façade
  (`packages/sdk/src/context/sdk.ts`); deterministic repository **digest**
  (`packages/sdk/src/context-integration/digest.ts`); PageRank **repo map**
  (`packages/sdk/src/context/pagerank.ts`); `atlas explain` / `atlas impact` /
  `atlas trace` (`apps/cli/src/commands/{explain,impact,trace}.ts`); `atlas ask`;
  MCP `search_symbols`/`search_files`/`get_dependencies`/`project_overview` plus
  `codeatlas://repo-map` (`packages/mcp/src/{tools,resources}.ts`); VS Code tree
  views (`apps/extension`).
- **Missing (observed):** **semantic/hybrid search is not implemented** — search
  is a deterministic lexical scorer (`packages/search/src/scoring.ts`);
  TS namespaces/bare expressions and non-TS(JS) import resolution remain
  heuristic (`packages/parser/src/treesitter/**`); there is **no ticket-scoped
  walkthrough** — the digest is repo-wide, not task-scoped.

### JTBD-2 — Context handoff without re-explaining
*When I move a task between agents, sessions, or a teammate, I want to hand over
the right, fresh, permissioned context and a durable task record, so nobody (and
no agent) has to re-derive it from scratch.*

- **Evidence:** S4 (66% "almost right", 45% debugging, 33% trust), S3 (<44%
  acceptance; 9% time cleaning output), S5 (AI amplifies the surrounding
  system).
- **RepoSpine support (observed):** Context→Agent integration producing a
  provider-independent, budgeted `ContextPackage`
  (`packages/sdk/src/context-integration/{assemble,models,budget,staleness,instructions,render}.ts`);
  **secret deny-filter** (`deny.ts`); **stale-index detection**
  (`staleness.ts`); **task ledger** (`.codeatlas/tasks/<id>.json`,
  `task-ledger.ts`, ADR-025); **portable handoff** to a new session/provider
  (`handoff.ts`); opt-in **WorkPackets** and control-plane lifecycle
  (`work-packet.ts`, `control-plane.ts`, ADR-027); slice export
  (`slice.ts`/`slice-store.ts`); CLI `atlas context build|launch|attach|explain|
  json|handoff|export`, `atlas ask`, and `atlas claude|gemini|codex|opencode`;
  `--skill` injection; MCP `read_file_range`/`freshness`.
- **Missing (observed):** **no plan-executing slash router**; for non-interactive
  adapters, context is injectable **only at launch** (`attach()` throws
  `ContextAttachUnsupportedError` on live sessions); the ledger persists events
  but there is **no memory layer automatically reloaded on resume**; staleness
  is *reported*, not enforced/gated; WorkPackets are opt-in; retrieval is still
  lexical, not semantic.

### JTBD-3 — Bounded, honest multi-agent work
*When several roles work one task, I want to decompose, run, and combine their
work without coordination loss or over-claiming, so the result is trustworthy
and cheaper than doing it serially.*

- **Evidence:** S1 (context loss, information withholding, reasoning–action
  mismatch, superficial verification), S4 (17% collaboration improvement, 38% no
  adoption).
- **RepoSpine support (observed):** `SessionManager` — isolated, supervised,
  output-capturing sessions (`packages/agents/src/session-manager.ts`, ADR-007);
  `createOrchestrator` — validated role plans (`buildPlan`/`reviewPlan`),
  parallel/sequential execution, per-role timeouts, bounded retries, cancel,
  deterministic result combining and shallow `detectConflicts`, isolated context
  scopes (`packages/sdk/src/orchestrator/{orchestrator,plan,executor,combine}.ts`);
  bounded tool loop + advisory `ToolCallPolicy`
  (`packages/sdk/src/context-tools/tool-loop.ts`).
- **Missing (observed):** **no persistent session store** (in-memory, capped at
  100); **no shared inter-agent memory/blackboard** beyond sequential
  "findings from earlier roles"; "**one failure stops the remaining roles**"
  (strict abort, not graceful degradation); conflict detection is intentionally
  superficial; **no router**; **no measured agent-quality claim**.

### JTBD-4 — Trustworthy, reversible tool/skill setup
*When I need an agent, MCP server, or skill, I want to discover, compatibility-
and security-check, install, and configure it reversibly, so setup is safe and
self-explaining instead of manual guesswork.*

- **Evidence:** S9/S10 (34%/24% setup friction), S4 (81%/87% concerns, ~46%
  integration difficulty), S7 (MCP standard).
- **RepoSpine support (observed):** Tool **Registry** + local overlay
  (`packages/toolkit/src/{registry.service,registry-store}.ts`,
  `catalog.json`); versioned, validated **Tool Manifest**
  (`manifest.ts`/`manifest-schema.ts`, `.codeatlas/tools/<name>.json`);
  **Compatibility Engine** (`compatibility.service.ts`, `environment.ts`);
  **Installer** with `shell:false` argv spawning, mandatory approval, and
  best-effort rollback (`installer.service.ts`, `installer-adapters.ts`
  {npm,pip,cargo,go}, `installer-process.ts`); **Configurator** with per-target
  adapters and backup/rollback (`configurator.service.ts` + adapters);
  **Security/Trust** assessor with five trust states (`security.service.ts`);
  13 built-in **Skills** (`packages/toolkit/src/skills/**`); CLI `atlas setup`,
  `atlas tools`, `atlas agents status|connect`, `atlas doctor`.
- **Missing (observed):** the `binary`, `github-release`, and `mcp` install
  adapters are **not implemented**; no `/tools` slash surface; recommendations
  are not adaptive; no JetBrains integration; MCP registration for clients
  outside the supported agent set (`atlas agents connect`) remains a manual
  config edit.

### JTBD-5 — Change verification with honest evidence
*When code changes (mine or an agent's), I want a revision-bound statement of
what is proven, what is unverified, and what regressed, so I can decide whether
to trust the change.*

- **Evidence:** S4 (66%/45%/16.3%/20%), S6/S11 (trust calibration), S1
  (verification failures, superficial verifiers), S3 (100% modify AI code).
- **RepoSpine support (observed):** deterministic verifier
  (`packages/verifier/src/**`); proof kernel + `ProofSDK` — proof obligations,
  evidence invalidation, conservative TS/JS comparison, coupling/history
  (`packages/proof/src/{service,truth,coupling,differential,receipt-schema}.ts`);
  separate `.codeatlas/proof.db` (`packages/storage/src/proof-store.ts`);
  revision-bound goal contracts, four-state goal status, regression watch,
  Markdown **PR receipt artifacts**, and an **opt-in CI admission gate**
  (`scripts/goal-ci.mjs`, `atlas goal gate`; ADR-028); MCP proof profile
  (`packages/mcp/src/proof.ts`).
- **Missing (observed):** **semantic equivalence is not established**;
  universal contract compatibility is not established; measured live-agent
  quality is not established; goal status is **opt-in** and the default proof
  receipt is unchanged; the one matched live smoke timed out with **no
  improvement claimed** (`docs/proof-system/16-goal-live-pilot.md`).

### JTBD-6 — Local, auditable AI usage and privacy
*When I use AI across tools, I want a local, private record of what context was
sent and what it cost, so I can govern trust and spend without a SaaS control
plane.*

- **Evidence:** S4 (81% privacy, 87% accuracy concerns), S5 (amplifier),
  S3 (context sensitivity).
- **RepoSpine support (observed):** tri-state usage (`actual`/`estimated`/
  `unknown`) with budgets/limits and quarantined pricing
  (`packages/usage/src/**`, `.codeatlas/usage.db`); local-first privacy and a
  secret deny-filter (`docs/reference/{PRIVACY,SECURITY}.md`,
  `packages/sdk/src/context-integration/deny.ts`, `packages/mcp/src/deny.ts`);
  `atlas usage`, `atlas metrics`, and a session "token-impact" report.
- **Missing (observed):** usage for **external CLIs is estimate-heavy** (tokens
  are `unknown` by design for session runs); there is **no unified cross-tool
  ledger**; there is **no exported "what context was sent" report**; privacy is
  enforced by the deny-filter, not by an auditable per-run manifest.

---

## 4. Friction → opportunity map

| Friction (observed) | Job | Narrow opportunity |
|---|---|---|
| 58% comprehension; 42% abandon docs↔code split (S2) | JTBD-1 | Task-scoped orientation briefing |
| 66% "almost right"; 45% debugging; 33% trust (S4) | JTBD-2 | Portable Handoff Packet |
| 14 failure modes; 17% collaboration gain (S1/S4) | JTBD-3 | Bounded verified review (later bet) |
| 34%/24% setup friction; ~46% integration difficulty (S9/S4) | JTBD-4 | Trust-gated setup doctor |
| 13.5% verification failures; superficial verifiers (S1/S6) | JTBD-5 | Verification receipt |
| 81% privacy / 87% accuracy concerns (S4) | JTBD-6 | Local AI ledger |

---

## 5. Ranked opportunities

Scored 1–5 (higher is better): **E** = evidence strength; **L** = existing
RepoSpine leverage; **D** = differentiation/defensibility; **N** = narrowness
(shipped-value time); **R** = claim-safety (inverse of over-claiming risk).

| Rank | Opportunity (job) | E | L | D | N | R | Total |
|---|---|---|---|---|---|---|---|
| 1 | **Portable Handoff Packet** (JTBD-2) | 5 | 5 | 4 | 4 | 4 | **22** |
| 2 | **Trust-gated setup doctor** (JTBD-4) | 4 | 5 | 4 | 4 | 4 | **21** |
| 3 | **Verification receipt** (JTBD-5) | 5 | 4 | 5 | 3 | 2 | **19** |
| 4 | **Task-scoped orientation briefing** (JTBD-1) | 5 | 4 | 2 | 3 | 4 | **18** |
| 5 | **Local AI ledger** (JTBD-6) | 3 | 4 | 4 | 3 | 4 | **18** |
| 6 | **Bounded verified review** (JTBD-3) | 3 | 4 | 3 | 2 | 3 | **15** |

**Rank 1 — Portable Handoff Packet (JTBD-2).** Highest total: the pain is the
single most-cited frustration (S4) and is corroborated by an RCT (S3), while
RepoSpine already ships nearly every component (context assembly, budget, deny
filter, staleness, task ledger, portable handoff, WorkPackets). The gap is
*packaging and continuity* — a memory layer on resume, staleness gating, and a
one-command handoff — not new infrastructure. `inferred`.

**Rank 2 — Trust-gated setup doctor (JTBD-4).** Setup friction is well-evidenced
(S9/S10) and RepoSpine's Toolkit (Registry → Manifest → Compatibility →
Installer → Configurator → Security) is the most complete asset in the repo
against a market that still hand-edits MCP config. Differentiation is real
(argv-only installs, five trust states, rollback, "installing RepoSpine installs
RepoSpine only"). `observed` for capabilities; `inferred` for wedge strength.

**Rank 3 — Verification receipt (JTBD-5).** Potentially the strongest moat
(deterministic proof + goal layer is unusual), but the honest claim boundary —
semantic equivalence, universal contract compatibility, and live-agent quality
are explicitly **not** established — makes it the riskiest to pitch. Rank it
high on differentiation, lower on claim-safety. `inferred`.

**Rank 4 — Task-scoped orientation briefing (JTBD-1).** Strong evidence, but
RepoSpine's differentiation is weakest here (IDE assistants already offer
codebase Q&A) and **semantic search is missing**, so the ceiling is lower until
that lands. `inferred`.

**Rank 5 — Local AI ledger (JTBD-6).** Clear concern signal (S4) and a working
implementation, but low willingness to adopt a *separate* tool purely for
observability; best positioned as a trust *enabler* inside ranks 1–3. `inferred`.

**Rank 6 — Bounded verified review (JTBD-3).** The orchestrator is impressive
engineering, but the market is not ready (38% no adoption, 17% collaboration
gain, S4) and MAST shows high intrinsic failure rates; keep as a later bet, not
a wedge. `inferred`.

---

## 6. Recommended narrow bets and non-goals

**Bet A — "Handoff Packet" (from JTBD-2).** One command that, after any agent
run, emits a portable, budgeted, deny-filtered packet + task ledger and lets a
different agent/session resume with the packet reloaded; gate on staleness.
*Measure:* re-explanation turns per handoff; context-sufficiency (did the
receiving agent need new files?); acceptance rate on the follow-up task. Baseline
from S3/S4. `inferred`.

**Bet B — "Setup doctor" end-to-end (from JTBD-4).** Wire evaluate → install
(e.g. an `mcp` adapter) → configure → verify → `atlas doctor` into one path with
explicit compatibility/security gates and rollback. *Measure:* time-to-first-
successful agent task on a fresh machine; % of setups completed without manual
config edits. `inferred`.

**Bet C — "Verification receipt" (from JTBD-5), evidence-bounded.** Ship only
the deterministic, revision-bound receipt (proven / unverified / regressed) with
the opt-in CI gate; make **no** equivalence or agent-quality claim. *Measure:*
false-satisfaction rate on a pinned fixture set; regression-catch rate.
`inferred`.

**Non-goals (this phase).** Do not claim whole-repo comprehension, semantic
equivalence, or agent-quality improvement. Do not add a browser runner, a
benchmark subsystem, or implicit whole-repo uploads. Do not rebuild what exists
(extension, MCP, proof store). `observed` (AGENTS.md scope).

---

## 7. Uncertainty and what would change the ranking

- **observed:** S9–S11 are vendor/industry material (self-report, directional).
- **observed:** S3 (METR) is one setting — senior contributors on large mature
  repos; it does not generalise to greenfield or unfamiliar repos, and the
  authors say so.
- **observed:** S1 (MAST) analyses benchmark traces, not production teams.
- **inferred:** if **semantic/hybrid search** ships (roadmap P3), Rank 4
  (orientation) rises and could overtake Rank 3.
- **inferred:** if multi-agent adoption inflects (S4's "plan to" cohort), Rank 6
  rises; today the evidence does not support leading with it.
- **unknown:** willingness to pay for a local ledger (Rank 5) as a standalone.
- **unknown:** whether RepoSpine's lexical ranking is sufficient in practice, or
  whether users will require embeddings before trusting handoff packets.

---

## Sources

- [MAST — Why Do Multi-Agent LLM Systems Fail? (arXiv:2503.13657)](https://arxiv.org/abs/2503.13657)
- [MAST dataset and traces (GitHub)](https://github.com/multi-agent-systems-failure-taxonomy/MAST)
- [Code Compass — Navigating Unfamiliar Codebases (arXiv:2405.06271)](https://arxiv.org/abs/2405.06271)
- [METR — Impact of Early-2025 AI on Experienced OSS Developer Productivity (arXiv:2507.09089)](https://arxiv.org/abs/2507.09089)
- [2025 Stack Overflow Developer Survey — AI](https://survey.stackoverflow.co/2025/ai)
- [Stack Overflow blog — 2025 Developer Survey results](https://stackoverflow.blog/2025/12/29/developers-remain-willing-but-reluctant-to-use-ai-the-2025-developer-survey-results-are-here/)
- [Stack Overflow for leaders — AI adoption and trust](https://stackoverflow.co/internal/resources/2025-stack-overflow-developer-survey-for-leaders/ai-adoption/)
- [DORA — State of AI-assisted Software Development 2025](https://dora.dev/dora-report-2025/)
- [DORA — 2025 report PDF](https://services.google.com/fh/files/misc/2025_state_of_ai_assisted_software_development.pdf)
- [(Don't) Trust, but (Don't) Verify — security of AI-generated code (arXiv:2609.21020)](https://arxiv.org/abs/2609.21020)
- [JetBrains — Framework for Reviewing AI-Generated Code](https://blog.jetbrains.com/research/2026/10/review-ai-generated/)
- [Model Context Protocol — documentation](https://modelcontextprotocol.io/)
- [Model Context Protocol — Inspector tooling](https://modelcontextprotocol.io/docs/2026-07-28/tools/inspector)
- [Lokalise — Developer Delay Report](https://lokalise.com/blog/blog-the-developer-delay-report/)
- [platformengineering.com — Hidden Tech Frustrations Cost Developers 20 Workdays a Year](https://platformengineering.com/developer-experience/hidden-tech-frustrations-cost-developers-20-workdays-a-year/)
