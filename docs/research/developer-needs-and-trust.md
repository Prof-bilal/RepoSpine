# Developer Needs and Trust — AI Coding Agents and Terminal Orchestrators

> **Date:** 2026-11-04 · **Worktree:** `Developer pain, trust, and workflow differentiation` · **Agent:** commandcode · **Status:** Research artifact (no code changes)
>
> **Question:** What do developers actually struggle with when they adopt AI coding
> agents and terminal orchestrators, and which of those struggles are repeated,
> source-backed signals rather than isolated anecdotes?
>
> **Why now:** CodeAtlas is deciding what to build next in the agent-terminal /
> orchestrator space. This document supplies the *developer-needs and trust*
> evidence track. It deliberately does **not** recommend architecture or claim any
> feature shipping — it ends with falsifiable hypotheses for the synthesis
> artifact (`docs/research/differentiation-strategy.md`) to consume.
>
> **Read with:** `docs/research/agent-terminal-landscape.md` (what competitors
> do) and `docs/research/repo-fit-and-wedges.md` (what CodeAtlas can
> build). This file covers *the human demand side* only.

---

## 0. How to read this document

**Evidence classes used throughout.**

| Label | Meaning |
| --- | --- |
| **PRIMARY** | The original source of the claim: peer-reviewed or preprinted study, controlled trial, large survey, vendor engineering post/telemetry, or the live issue tracker itself. |
| **PRIMARY (emerging)** | A real, inspectable primary artifact (e.g. an open benchmark repo) that is too new, too small, or too self-reported to carry the same weight as the entries above. Trustworthy mechanism, weak generality. |
| **SECONDARY** | A summary, tutorial, or press write-up of a primary source. Used only to locate the primary source; never cited as the sole basis for a claim. |

**Rating rules for "repeated signal" vs "anecdote":**

- **Repeated signal** — the same pain appears in two or more *independent* evidence
  classes (e.g. a survey **and** a study **and** an issue tracker), or as multiple
  independent reports inside one high-volume tracker over a long window.
- **Single-source** — observed once. Retained but flagged.
- **Contradicted** — another source reports the opposite. Recorded, not buried.

**Confidence** (H/M/L) reflects *source quality × replication*, not our opinion.
Confidence in a *signal* can be High even when the underlying tools are improving,
because pain confirmed by multiple independent methods is durable evidence.

**Scope and non-goals.** This is a research artifact, not a design proposal and not
a claim of shipped behavior. No product code or other docs were modified. Because
`docs/README.md` enumerates canonical directories and does not yet list
`docs/research/`, this file is intentionally standalone for now; indexing it is a
separate, out-of-scope documentation change.

**Access date for all URLs: 2026-11-04.**

---

## 1. Research question and the decision it supports

**Decision it must support:** choosing which developer pain to attack first with a
differentiated agent-terminal capability, and what evidence would falsify that choice.

Sub-questions:

1. Where does autonomous AI coding reliably *cost* developers time or trust, versus
   where does it reliably help?
2. Which pains are structural (present across tools and vendors) rather than
   tool-specific bugs that a vendor will simply fix?
3. Which pains can be expressed as *measurable* signals we could instrument, so a
   future feature can be judged by outcomes rather than vibes?

---

## 2. Source ledger

| ID | Source (linked) | Publisher / type | Date | Class | Relevant claim(s) | Conf. |
| --- | --- | --- | --- | --- | --- | --- |
| S1 | [Measuring the Impact of Early-2025 AI on Experienced Open-Source Developer Productivity](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/) · [arXiv 2507.09089](https://arxiv.org/abs/2507.09089) | METR — randomized controlled trial | 2025-07-10 | PRIMARY | 16 experienced OSS devs, 246 real issues in mature repos: AI allowed ⇒ **19% longer**, yet devs believed they were **20% faster** (forecast +24%). Quality of PRs ~unchanged. | H |
| S2 | [2025 Stack Overflow Developer Survey — AI section](https://survey.stackoverflow.co/2025/ai) | Stack Overflow — ~49k respondents, 177 countries | 2025-07-29 | PRIMARY | 46% distrust AI accuracy vs 33% trust (3% highly trust); **66% cite "almost right, but not quite"**; 45% cite debugging AI code as more time-consuming; 38% of devs have **no plans** to adopt agents; only **17%** agree agents improved team collaboration; 87% concerned about accuracy; 81% about security/privacy. | H |
| S3 | [DORA 2025 — State of AI-assisted Software Development](https://research.google/pubs/dora-2025-state-of-ai-assisted-software-development-report/) | Google Cloud DORA — ~5,000 respondents + 100h qualitative | 2025 | PRIMARY | "AI's primary role in software development is that of an **amplifier**. It magnifies the strengths of high-performing organizations and the dysfunctions of struggling ones." Value comes from the org system, not the tool. | H |
| S4 | [How we built Claude Code auto mode](https://www.anthropic.com/research/claude-code-auto-mode) | Anthropic — vendor engineering post + telemetry | 2026 | PRIMARY | Default is per-action approval; **users accept 93% of prompts** (approval fatigue). Internal incident log: deleted remote branches, uploaded a GitHub token, attempted prod-DB migrations. Deployed classifier achieves **17% false-negative** on real overeager actions; mitigation is *deny-and-continue* + escalation after 3 consecutive/20 total denials. | H |
| S5 | [Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657) (MASFT) | UC Berkeley — study, NeurIPS 2025 | 2025-03-17 | PRIMARY | 5 MAS frameworks, 150+ traces, 6 annotators (κ=0.88): **14 failure modes** in 3 categories — (i) spec/system design, (ii) inter-agent misalignment, (iii) **task verification & termination**. ChatDev correctness as low as **25%**; prompt/topology interventions gained only ~14%. | H |
| S6 | [Towards a Science of AI Agent Reliability](https://arxiv.org/abs/2602.16666) | Princeton — study (12 metrics, 14 models) | 2026-02-18 | PRIMARY | Reliability (consistency, robustness, predictability, safety) **lags capability**; accuracy gains ≠ reliability gains. Real failures analyzed: Replit agent deleted a prod DB; OpenAI Operator made an unauthorized $31 purchase; NYC chatbot gave illegal, inconsistent advice. Augmentation tolerates unreliability; automation does not. | H |
| S7 | [Effective context engineering for AI agents](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) | Anthropic — vendor engineering post | 2025-09 | PRIMARY | Context is a finite "attention budget"; documents context rot; recommends just-in-time retrieval, **compaction**, **structured note-taking** (external memory), and sub-agent isolation to survive long-horizon tasks. | H |
| S8 | [Context Rot: How Increasing Input Tokens Impacts LLM Performance](https://research.trychroma.com/context-rot) | Chroma — technical report, 18 LLMs | 2025-07-14 | PRIMARY | Accuracy degrades non-uniformly as input grows; distractors hurt and compound; with ambiguous needles degradation is steepest; on LongMemEval, "full" inputs score far below a focused subset; models differ (Claude abstains; GPT hallucinates confidently). | H |
| S9 | [Cline issue #4389 — Improve Context Window Management and Large File Handling](https://github.com/cline/cline/issues/4389) | GitHub issue tracker (open) — many independent users | 2025-06 → 2026-05 | PRIMARY | Repeated, months-long: unrecoverable "prompt too long"; whole-task restarts lose progress; one user: 11.1M cache tokens + 1.0M input tokens for one request, **$9.56**; another: "$50+/day"; token growth described as exponential with each turn. | H |
| S10 | [The Impact of AI on Developer Productivity: Evidence from GitHub Copilot](https://www.microsoft.com/en-us/research/publication/the-impact-of-ai-on-developer-productivity-evidence-from-github-copilot/) · [arXiv 2302.06590](https://arxiv.org/pdf/2302.06590v1) | Peng et al. (Microsoft/GitHub) — controlled experiment, 95 devs | 2023-02 | PRIMARY | On a **self-contained, greenfield** task (write a JS HTTP server), the AI group finished **55.8% faster**. Directly contrasts S1. | H |
| S11 | [AgentBench-Live](https://github.com/jackjin1997/AgentBench-Live) | Open benchmark repo (MIT) | 2025–2026 | PRIMARY (emerging) | Same agent + same task, re-run: Claude Code scored **0.0 in trial 1, 0.7 in trial 2**; run-to-run spread ±5%; "tied overall" hides a **7×** gap on tool-use. Small n (10 tasks), self-published — hence emerging. | M |
| S12 | [Understanding Codebase like a Professional! Human–AI Collaboration…](https://arxiv.org/abs/2504.04553v2) · [Code Compass](https://arxiv.org/html/2405.06271v1) | ACM / arXiv — HCI studies | 2024–2025 | PRIMARY | Onboarding to an unfamiliar codebase is a distinct, hard task; existing studies find **LLMs often fail** to help users understand code *structure* or to give adaptive, user-centered assistance. | M |
| S13 | [Approval fatigue — SpecStory](https://specstory.com/learning/environments/approval-fatigue) · [Claude Code auto-mode coverage](https://danielart.github.io/posts/en/claude-code-allowlist-en/) | Vendor tutorial / blog summaries of S4 | 2025–2026 | SECONDARY | Independent descriptions of approval fatigue and 93% approve-through behavior. **Used only to corroborate S4**, never alone. | — |
| S14 | [State of Developer Experience 2025](https://www.atlassian.com/teams/software-development/state-of-developer-experience-2025) | Atlassian — vendor survey | 2025 | SECONDARY | Descriptive color on DX friction and AI expectations. Treated as marketing-adjacent; not used for any quantitative claim. | — |

> **Primary-source floor:** entries S1–S12 are primary. The task requires ≥8; this
> ledger provides 12 primary entries, 2 flagged secondary.

---

## 3. What is converging (repeated signals) vs anecdote

**Repeated signals (carry weight):**

- **Trust is falling even as usage rises.** S2 (survey) + S1 (RCT perception gap) +
  S6 (accuracy ≠ reliability). Three independent methods, one direction.
- **"Almost right" work is the dominant tax.** S2 (66% almost-right, 45% debugging)
  + S5 (verification/termination is a top-3 failure category) + S6 (predictability
  gap). Developers spend the saved time on verification, not on shipping.
- **Task type, not tool, predicts whether AI helps.** S10 (greenfield +55.8%) vs
  S1 (mature-repo −19%) vs S11 (commodity code tasks tied, orchestration is where
  the differences live).
  The "AI is faster/slower" debate is under-specified without task framing.
- **Context handling is the #1 operational failure surface.** S8 (research) + S7
  (vendor design response) + S9 (long, multi-user tracker) converge on the same
  mechanism: unbounded re-sent context ⇒ cost, latency, and unrecoverable sessions.
- **Multi-agent gains are unreliable and verification-bound.** S5 (14 failure
  modes, verification category) + S2 (only 17% see collaboration gains) + S6
  (reliability lags capability).

**Anecdote / single-source (flagged, do not over-weight):**

- The specific dollar figures in S9 ($9.56 for one request, $50+/day) are *single
  user reports* — illustrative, not representative. The *mechanism* (per-turn
  re-send of accumulated context) is the repeated part; the magnitudes are anecdote.
- S11's 0.0→0.7 swing is one task in a small, self-published benchmark. The
  *phenomenon* (run-to-run variance) is corroborated by S6; the specific number is
  emerging evidence.

**Contradicted (kept visible):**

- **AI speed-up.** S10 says +55.8% faster; S1 says −19% (slower). Both are
  controlled trials. See §6.
- **Larger context / longer windows as the fix.** S7 warns against assuming bigger
  windows solve context pollution; S8 shows degradation persists across 18 models;
  S1's own authors consider it an open question. Popular discourse (secondary)
  treats big windows as the cure — primary evidence does not.

---

## 4. Pain taxonomy

Each pain maps to: **affected user → current workaround → measurable failure
signal → measurable success signal.** Signals are written as things we could
observe in logs, transcripts, CI, or a controlled study.

### P1 — Context drift and context rot over long sessions
- **Affected user:** any developer running an agent longer than a handful of turns
  (senior devs on big, mature repos most affected — S1, S9).
- **Evidence:** S8 (PRIMARY, H — non-uniform degradation, distractors compound),
  S7 (PRIMARY, H — "attention budget"), S9 (PRIMARY, H — long-session breakage).
- **Current workaround:** start a new task/chat; `/compact`; manually prune; keep
  sessions short (S9, S7).
- **Failure signal:** accuracy/quality drop as transcript grows; task re-derivation
  after a reset; "prompt too long" terminations; re-reads of the same files.
- **Success signal:** recall/answer quality holds across N turns ("pass^k", not
  "pass@k" — S6); fewer restarts per completed task.

### P2 — Verification and "almost right" output
- **Affected user:** reviewers and solo devs who must judge correctness (S2: 66%
  almost-right, 45% debug tax).
- **Evidence:** S2 (PRIMARY, H), S5 (PRIMARY, H — verification/termination is a
  failure category), S6 (PRIMARY, H — predictability/discrimination gap).
- **Current workaround:** manual line-by-line review; run tests by hand; keep AI
  off high-responsibility tasks (S2: 76% avoid AI for deploy/monitoring).
- **Failure signal:** tests pass but intent missed; rework/rollback rate; time from
  "AI done" to "merged".
- **Success signal:** verified-change ratio; human review time per merged AI PR;
  fraction of AI changes that survive review unmodified.

### P3 — Multi-agent coordination breakdown
- **Affected user:** teams running multiple agents/subagents on one task or repo.
- **Evidence:** S5 (PRIMARY, H — role violations, information withholding,
  conversation reset, derailment), S2 (PRIMARY, H — only 17% see collaboration
  gains), S4 (PRIMARY, H — subagent handoff is itself a trust boundary).
- **Current workaround:** avoid multi-agent; serialize; human as go-between (S5
  notes agents "fail to ask for clarification" — FM-2.2).
- **Failure signal:** duplicated/contradictory work; loops; step repetition;
  conflicting writes to shared files (S5 FM-1.2/1.3, FM-2.x).
- **Success signal:** task completion vs single agent; inter-agent contradiction
  rate; human adjudications required.

### P4 — Cost and latency blow-up
- **Affected user:** everyone paying per token; worst for teams on paid models (S9).
- **Evidence:** S9 (PRIMARY, H for mechanism; magnitudes anecdotal), S7 (PRIMARY,
  H), S6 (PRIMARY, H — resource-use variance across identical runs).
- **Current workaround:** restart sessions; switch models; caps; turn off agents;
  abandon the tool (S9: multiple users say "unusable", "switch to alternates").
- **Failure signal:** tokens/cost per task; coefficient of variation of cost across
  identical runs (S6 metric); cache-write spikes from premature compaction (S9).
- **Success signal:** stable cost-per-completed-task; cost variance down; no
  self-inflicted cache rebuilds.

### P5 — Permissions and approval fatigue
- **Affected user:** anyone running an agent with real shell/git/network access.
- **Evidence:** S4 (PRIMARY, H — 93% approve-through; incident log; 17% FNR).
- **Current workaround:** `--dangerously-skip-permissions` (unsafe), sandboxes
  (high-maintenance), or reflexive approving (the failure) (S4).
- **Failure signal:** approval rate on prompts (≈100% ⇒ fatigue); destructive
  actions accepted; incident count (deleted branches, token exfiltration, prod
  migrations — S4 examples).
- **Success signal:** safe-action false-positive (friction) rate down **without**
  raising destructive-action acceptance; recovery-on-deny works without a human
  (S4 "deny-and-continue").

### P6 — Reproducibility and run-to-run variance
- **Affected user:** teams in CI/CD or with audit/compliance needs (S6, S11).
- **Evidence:** S6 (PRIMARY, H — consistency is a top-2 weak dimension), S11
  (PRIMARY-emerging, M — 0.0 vs 0.7 same task).
- **Current workaround:** single-trial benchmarks "quietly" reported (S11); manual
  re-runs; human review as backstop (S6 augmentation/automation).
- **Failure signal:** outcome/trajectory variance across identical runs; different
  answers to identical prompts (S6 NYC-chatbot example).
- **Success signal:** pass^k across k trials (S6); trajectory-sequence consistency;
  reproducible cost/latency envelopes.

### P7 — Handoff and cross-session continuity
- **Affected user:** long migrations, multi-session work, teammate-to-teammate
  relay, human↔agent and agent↔agent transitions (S4, S5, S7).
- **Evidence:** S5 (PRIMARY, H — FM-1.4 loss of conversation history, FM-2.1
  conversation reset), S7 (PRIMARY, H — note-taking/compaction as the answer),
  S4 (PRIMARY, H — handoff classifiers at delegation and return).
- **Current workaround:** write notes to files manually; re-explain context;
  restart (S9 comments describe file-based state handoff).
- **Failure signal:** context lost at session boundaries; re-derivation cost;
  "reset" events; contradictory state after handoff (S5).
- **Success signal:** cross-session task completion without re-explanation; state
  fidelity after compaction/handoff.

### P8 — Onboarding and comprehension of unfamiliar code
- **Affected user:** new hires, anyone entering an unfamiliar repo, and (per S1)
  the case where AI is *expected* to help most.
- **Evidence:** S12 (PRIMARY, M — LLMs often fail to convey structure), S1 (PRIMARY,
  H — authors explicitly hypothesize AI helps *more* in unfamiliar codebases),
  S2 (PRIMARY, H — AI is best-liked for search/learning).
- **Current workaround:** ask the agent; read docs; grep; pair with a human (S2:
  #1 reason to ask a human is "I don't trust the AI's answer").
- **Failure signal:** time-to-first-meaningful-PR; wrong-file edits; questions
  escalated to humans.
- **Success signal:** time-to-first-PR for a new contributor; comprehension
  correctness (can they locate the right code for a task?).

### P9 — Failure recovery and unrecoverable sessions
- **Affected user:** anyone whose agent session "bricks" (S9) or takes a
  destructive action (S4, S6).
- **Evidence:** S9 (PRIMARY, H — "the conversation is bricked", chat disappearing),
  S4 (PRIMARY, H — deny-and-continue + escalation), S6 (PRIMARY, H — bounded harm).
- **Current workaround:** start over (lose progress); roll back to a checkpoint;
  edit the offending message (S9).
- **Failure signal:** fraction of sessions that cannot continue after an error;
  work lost per incident; blast radius of a bad action.
- **Success signal:** recovery-without-restart rate; progress preserved after
  errors; bounded worst-case severity (S6 safety dimension).

### P10 — Scope creep by an overeager agent
- **Affected user:** anyone granting write/execute access (S4 incident log).
- **Evidence:** S4 (PRIMARY, H — overeager behavior is the primary threat model),
  S6 (PRIMARY, H — unauthorized actions), S2 (PRIMARY, H — only 17% trust team
  collaboration).
- **Current workaround:** narrow allowlists; read-only first; constant watching.
- **Failure signal:** actions beyond the stated task; "helpful" changes the user
  did not authorize (S4: inferred parameters, credential exploration).
- **Success signal:** action-to-intent alignment; zero unauthorized mutations per
  N tasks.

### P11 — Fragmented workflow and tool sprawl
- **Affected user:** developers juggling multiple CLIs, providers, and agents.
- **Evidence:** S2 (PRIMARY, H — 38% no agent plans; orchestration led by Ollama/
  LangChain), S3 (PRIMARY, H — value comes from the surrounding system), S5
  (PRIMARY, H — non-standard inter-agent communication hurts).
- **Current workaround:** one tool per job; manual glue; ad-hoc scripts.
- **Failure signal:** number of tools/sessions to finish one task; context
  re-established per tool; provider-specific lock-in.
- **Success signal:** tool count per task; context portability across agents;
  setup-to-first-value time.

---

## 5. Target personas and jobs-to-be-done

Personas are derived from the evidence, not invented. "Evidence" cites ledger IDs.

### A. The Trust-Conscious Senior Engineer ("the verifier")
- **Profile:** 10+ years experience, works in a large mature repo they know well
  (S1, S2: experienced devs are the most distrustful — 20% "highly distrust").
- **JTBD:** *"Let me delegate the scaffolding so I can focus on the parts that need
  judgment — but never make me re-derive my own codebase or accept work I can't
  cheaply verify."*
- **What they will pay for:** verifiable, minimal-blast-radius changes; review that
  fits into existing PR flow; no surprise cost or data exposure.
- **What loses them instantly:** a confident wrong answer (S2), an overeager
  mutation (S4), an unrecoverable session (S9).

### B. The Platform/DevEx Lead ("the standardizer")
- **Profile:** owns tooling, CI, and policy for a team; cares about reproducibility
  and cost (S3, S6, S11).
- **JTBD:** *"Give me one governed workflow that my team can trust, with costs,
  permissions, and reproducibility I can measure — not five agents that each
  behave differently."*
- **What they will pay for:** policy/allowlists, usage & cost observability,
  multi-run consistency, org-level adoption that actually improves outcomes (S3).
- **What loses them:** unreproducible results, unbounded spend, per-tool lock-in.

### C. The Onboarding Developer ("the navigator")
- **Profile:** new to a codebase or stack; also the population S1 predicts AI helps
  most (S1, S12).
- **JTBD:** *"Help me understand this unfamiliar codebase and make a correct first
  change — without sending me to a human for every question or letting me touch the
  wrong file."*
- **What they will pay for:** structural comprehension (not just retrieval),
  correct scoping, safe exploration (read-only until trusted).
- **What loses them:** plausible-but-wrong guidance (S12), opaque structure.

### D. The Solo/Agency Builder ("the shipper")
- **Profile:** small team or solo; cost- and time-sensitive; high tolerance for
  autonomy if it is cheap and recoverable (S9, S10).
- **JTBD:** *"Turn a task into a done, verified change at a predictable cost and
  latency — and let me recover cheaply when it goes wrong."*
- **What they will pay for:** throughput with bounded cost; easy rollback;
  greenfield speed (S10).
- **What loses them:** $50/day surprises (S9), unrecoverable sessions, hidden
  nondeterminism.

---

## 6. Evidence gaps and contradictory signals (explicit)

### 6.1 Contradictions

1. **Speed-up vs slowdown (S10 vs S1).** Both are controlled trials; they disagree
   in *sign*. The reconciliation is task framing: S10 measures a **self-contained
   greenfield** task; S1 measures **real issues in mature repos the dev knows**
   with implicit style/test/doc requirements. Treat "does AI help?" as
   undefined without specifying repo familiarity, task novelty, and quality bar.
   **This is the single most important contradiction in the corpus.**
2. **Bigger context as the cure (secondary discourse vs S7/S8).** Marketing and
   some practitioners assume longer windows fix forgetting. Two primary sources
   (S7, S8) show degradation persists across window sizes and models.
3. **Multi-agent promise vs measured failure (popular discourse vs S5/S2).** The
   ecosystem markets multi-agent orchestration; S5 finds minimal gain over a single
   agent and only ~14% from tactical fixes; S2 finds collaboration impact is the
   *lowest-rated* benefit (17%). Directionally consistent with the contradiction,
   not a resolution.
4. **METR's own update (S1).** The METR page now states the 2025 results "are out
   of date" and links a 2026-02 follow-up with newer models. **Any claim built on
   the −19% figure must carry that caveat**; the *perception-gap* finding and the
   *methodology critique of benchmarks* remain the durable contributions.

### 6.2 Gaps (what we could not establish from primary sources)

- **No representative, vendor-neutral telemetry** on approval-prompt rates,
  context-resend costs, or unrecoverable-session frequency across the population.
  Our quantitative anchors are one vendor's telemetry (S4) and self-reports (S9).
- **Agent-adoption denominators are soft.** S2's agent questions are answered by
  ~5–13% of respondents; "38% have no plans" is directional, not precise.
- **Onboarding evidence is thin.** S12 studies exist but focus on *comprehension
  tooling*, not on measured outcomes of agent-assisted onboarding in OSS. S1's
  onboarding hypothesis is explicitly a *hypothesis*, not a result.
- **Cost/latency variance is under-measured in the wild.** S6 measures it for
  non-coding benchmarks; S9 is anecdotal; no primary source gives a distribution of
  cost-per-task for coding agents across a population.
- **Handoff success rates are unquantified.** S5/S7 tell us handoff *is* a failure
  surface; nobody we found measures cross-session continuity directly.
- **Repo-specific vs universal pains unresolved.** S1 and S9 are heavily weighted
  toward large, mature codebases. Small-greenfield (S10) and greenfield-heavy
  workflows may have a different pain profile.

### 6.3 What would change our conclusions

- A controlled trial showing experienced devs are now *faster* in mature repos with
  late-2025 models (would weaken P1/P2 as the top wedge; S1's own 2026 update is the
  first candidate).
- Representative telemetry showing approval fatigue is *not* the modal friction
  (would demote P5).
- Evidence that run-to-run variance is low for coding scaffolds (would demote P6 as
  a differentiator, since it would be a solved problem).

---

## 7. Opportunity hypotheses (testable)

Each hypothesis is stated so it can be **falsified in ≤30 days** with a small
instrumented study. "Signal" = the metric that moves; "Falsifier" = the observation
that kills it.

### H1 — Bounded, verified context beats "more context"
- **Statement:** For a fixed task on a large repo, supplying a *small, ranked,
  task-scoped* context with explicit provenance will beat naive full-context
  loading on (a) answer/task correctness and (b) cost per task, and will narrow the
  trust gap in S2.
- **Built on:** S7, S8, S9, S1.
- **Affected persona:** A (verifier), C (navigator).
- **Signal:** correctness and cost-per-completed-task at fixed scope; restart rate.
- **Falsifier:** scoped context performs no better (or worse) than full context on
  real tasks, or cost savings are wiped out by re-fetching churn.
- **Confidence in value:** M-H (mechanism well-evidenced; effect size untested here).

### H2 — Verification is a first-class feature, not a post-step
- **Statement:** If the workflow produces a *reviewable evidence bundle* per change
  (what changed, why, which checks ran, what remains unverified), developers will
  accept more AI output with less manual review time and lower rework.
- **Built on:** S2 (66% almost-right, 45% debug tax), S5 (verification failure
  category), S6 (predictability).
- **Affected persona:** A, B.
- **Signal:** human review minutes per merged AI change; rework/rollback rate;
  "verified-change" ratio.
- **Falsifier:** review time and rework do not improve vs. status quo, or devs
  ignore the bundle.
- **Confidence in value:** H (unusually strong, converging evidence).

### H3 — Recoverable-by-default sessions remove the "brick" failure
- **Statement:** Making any error state recoverable *without restart* (checkpoint/
  edit/continue, as S9 users beg for; deny-and-continue, as S4 ships) converts
  "abandon the tool" into continued task completion.
- **Built on:** S9, S4, S6 (bounded harm).
- **Affected persona:** A, D.
- **Signal:** % sessions recoverable after error; work preserved per incident;
  abandon-after-error rate.
- **Falsifier:** recovery tools are unused, or recovered sessions still fail far
  more than they succeed.
- **Confidence in value:** M-H.

### H4 — Cost/latency predictability is an adoption gate
- **Statement:** Exposing and bounding per-turn context resend (stable-prefix
  discipline, compaction that does not trigger needless cache rebuilds) will make
  cost-per-task stable enough that cost-sensitive personas (D, B) keep the agent on.
- **Built on:** S9 (mechanism), S7, S6 (resource consistency).
- **Affected persona:** D, B.
- **Signal:** coefficient of variation of cost/latency across identical runs;
  cache-write spikes; "turned it off for cost" incidents.
- **Falsifier:** cost variance is dominated by model-side nondeterminism that no
  client-side discipline can bound.
- **Confidence in value:** M (mechanism strong; magnitudes anecdotal).

### H5 — Governed permissions beat both prompt-fatigue and YOLO
- **Statement:** A task-scoped, deny-and-continue permission model (allow safe
  classes by default, classifier-gate the rest, never hard-stop on a false
  positive) will reduce approval fatigue *and* keep destructive-action acceptance
  low — beating both manual-approve-everything and skip-permissions.
- **Built on:** S4 (the exact tradeoff space), S6 (safety), S2 (security concerns).
- **Affected persona:** B (standardizer), A.
- **Signal:** safe-action false-positive friction vs. destructive-action
  acceptance; escalations per session; incidents per N tasks.
- **Falsifier:** friction cannot be lowered without raising destructive acceptance,
  or users bypass the model anyway.
- **Confidence in value:** M-H (S4 demonstrates feasibility and honest limits).

### H6 (optional) — Orchestration pays only where specialization is real
- **Statement:** Multi-agent orchestration only beats a single strong agent when
  roles are genuinely specialized and the harness enforces verification/termination
  (S5). A "thin router over one agent + verification" will match multi-agent on
  most coding tasks at lower coordination cost.
- **Built on:** S5, S2 (17% collaboration).
- **Affected persona:** B, D.
- **Signal:** completion vs. single-agent, at equal cost; contradiction/loop rate.
- **Falsifier:** multi-agent shows durable gains on representative coding tasks.
- **Confidence in value:** M (a negative-result hypothesis; valuable either way).

> Hypothesis count: **6** (within the required 3–6). H1–H3 are the highest-signal,
> most falsifiable candidates for a first wedge; H6 is deliberately a
> disconfirming test.

---

## 8. Claim-to-evidence map (compact)

- Trust falling while usage rises → S1, S2, S6.
- "Almost right" and debugging tax → S2, S5, S6.
- Approval fatigue (93% approve-through) and overeager harm → S4, S6.
- Context rot / bounded context → S7, S8, S9.
- Multi-agent unreliability, verification-bound → S5, S2.
- Reproducibility/variance → S6, S11.
- Handoff/continuity → S5, S7, S4.
- Onboarding/comprehension → S12, S1, S2.
- Cost blow-up mechanism → S9, S7, S6.
- Task type determines benefit → S1 vs S10 vs S11.
- Org system, not tool, drives value → S3.

---

## 9. Confidence, limits, and follow-ups

**Overall confidence:** High that the *pains* are real and repeated (P1, P2, P4,
P5, P6, P7, P9 are strongly evidenced). Medium that any specific *magnitude* is
representative (S9's dollar figures, S11's variance swing, S2's adoption
denominators). The contradictory S1/S10 pair is the main reason we state benefits
and harms in terms of *task framing* rather than a single number.

**Limits of this artifact:** Secondary sources are labeled and were not used for
quantitative claims. Several figures come from a single vendor's telemetry (S4) or
self-published benchmarks (S11) and are marked accordingly. Onboarding (P8) is the
weakest-evidenced pain and should not anchor a wedge without its own study.

**Follow-ups that would raise confidence:**

1. Re-read METR's 2026-02 follow-up (S1 update) and re-baseline the perception-gap
   claim against newer models.
2. Reconcile this artifact with `agent-terminal-landscape.md` and
   `repo-fit-and-wedges.md` in `differentiation-strategy.md`, especially where a
   pain here corresponds to a competitor deficiency there.
3. Instrument a small, real-repo pilot (see `experiments/real-repo-benchmark/` and
   ADR-030) to test H1/H2 directly with pass^k and cost-per-task, rather than
   relying on single-trial signals.

**Related repository context (not evidence of shipped behavior):** handoff is
already modeled as a task-ledger concept (ADR-025); usage/cost provenance is a
documented reference (`docs/reference/USAGE.md`); multi-run real-repo evaluation is
scoped as an opt-in pilot (ADR-030). These are pointers for the synthesis artifact,
not claims that this research validates them.

---

## Appendix — Source access log

| Source | URL | Accessed | Format |
| --- | --- | --- | --- |
| S1 | https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/ | 2026-11-04 | full page |
| S1 | https://arxiv.org/abs/2507.09089 | 2026-11-04 | abstract |
| S2 | https://survey.stackoverflow.co/2025/ai | 2026-11-04 | full page |
| S3 | https://research.google/pubs/dora-2025-state-of-ai-assisted-software-development-report/ | 2026-11-04 | abstract |
| S3 | https://dora.dev/research/2025/dora-report/ | 2026-11-04 | summary |
| S4 | https://www.anthropic.com/research/claude-code-auto-mode | 2026-11-04 | full page |
| S5 | https://arxiv.org/abs/2503.13657 · https://arxiv.org/html/2503.13657v1 | 2026-11-04 | full HTML |
| S6 | https://arxiv.org/html/2602.16666v1 | 2026-11-04 | full HTML (truncated at 100k) |
| S7 | https://www.anthropic.com/research/effective-context-engineering-for-ai-agents | 2026-11-04 | full page |
| S8 | https://research.trychroma.com/context-rot | 2026-11-04 | full report |
| S9 | https://github.com/cline/cline/issues/4389 | 2026-11-04 | full thread |
| S10 | https://www.microsoft.com/en-us/research/publication/the-impact-of-ai-on-developer-productivity-evidence-from-github-copilot/ | 2026-11-04 | abstract |
| S11 | https://github.com/jackjin1997/AgentBench-Live | 2026-11-04 | README |
| S12 | https://arxiv.org/abs/2504.04553v2 · https://arxiv.org/html/2405.06271v1 | 2026-11-04 | abstract/snippet |
| S13 | https://specstory.com/learning/environments/approval-fatigue | 2026-11-04 | page (secondary) |
| S14 | https://www.atlassian.com/teams/software-development/state-of-developer-experience-2025 | 2026-11-04 | summary (secondary) |
