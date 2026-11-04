# Adjacent-project landscape and comparison

**Date:** 2026-11-04  
**Subject:** RepoSpine (formerly CodeAtlas) adjacent products and protocols  
**Status:** Research; no product behavior is changed by this document

## Decision question

Where does RepoSpine sit among AI coding agents, repository-context systems,
MCP platforms, and agent tool registries, and which differentiation claims are
supported strongly enough to guide the next roadmap decision?

The audience is RepoSpine maintainers deciding whether to deepen the context
engine, build more orchestration, or compete on tool/Skill discovery. The
comparison is bounded to publicly documented capabilities available on the
access date above. Marketing claims are not treated as measured quality data.

## Executive finding

The adjacent landscape is complementary rather than one market:

| Segment | Strongest observed advantage | RepoSpine implication |
| --- | --- | --- |
| Hosted/editor agents (Claude Code, Codex, Cursor) | Distribution, polished edit/run loops, persistent project instructions, and native extension surfaces | Integrate with them; do not try to replace their user-facing agent loop |
| Repository intelligence (Sourcegraph Cody/Sourcegraph) | Hosted, multi-repository search, navigation, graph context, and enterprise access controls | Keep RepoSpine local-first and make its context package portable across agents |
| MCP protocol/platform | A common transport and capability vocabulary for tools, resources, prompts, and remote data | Treat MCP as an adapter/distribution channel, not as RepoSpine’s product identity |
| Tool/Skill catalogs (MCP Registry, client collections) | Discovery and installation reach | Differentiate on verification, compatibility, provenance, and least-privilege policy |
| RepoSpine | A local persistent repository model plus SDK-mediated context, sessions, Skills, and fail-closed toolkit controls | Own the control plane between repository evidence and many agents |

**Observed:** every major agent exposes some combination of project
instructions, tools, MCP, or codebase retrieval. **Inferred:** the crowded part
of the market is the agent shell and directory; the less commoditized seam is
portable, auditable context delivery and safe tool lifecycle management.

That inference is a positioning hypothesis, not proof of customer willingness
to pay or superior task outcomes. No source below establishes a head-to-head
RepoSpine quality advantage.

## Comparison matrix

Ratings mean “documented by the cited official material,” not an independent
quality score. “Unknown” means the reviewed sources do not establish it.

| Project/category | Official capabilities observed | Distribution | Extensibility | Trust model observed | Differentiation relative to RepoSpine |
| --- | --- | --- | --- | --- | --- |
| **Claude Code** | Terminal agent; interactive and print modes; resumable sessions; `claude mcp`; permission modes; project workflows | Native installer, Homebrew, WinGet, Linux package managers, npm; Anthropic account or supported enterprise providers | MCP servers, CLI flags, settings, hooks/skills documented in product docs | Explicit permission prompts and a documented dangerous bypass; managed credentials; MCP actions inherit configured access | **Observed:** strongest polished agent-loop/distribution adjacency. **Unknown:** no public evidence here that its repository context is a persistent, provider-independent local graph like RepoSpine |
| **Codex CLI / OpenAI agent ecosystem** | Open-source Codex CLI reference implementation; `AGENTS.md` is automatically discovered and injected; MCP can be configured by URL; OpenAI exposes a read-only Docs MCP and remote MCP guidance | Open-source CLI plus OpenAI-hosted products and plugin distribution | AGENTS.md, MCP servers, plugins/Skills, app-server surfaces | MCP auth and remote-server trust are configuration-dependent; official docs distinguish read-only Docs MCP from arbitrary remote MCP | **Observed:** broad cross-client reach and a strong instruction convention. **Inferred:** RepoSpine should emit interoperable context/instructions rather than require a proprietary client |
| **Cursor** | Automatic project indexing; project/user rules; MCP tools/prompts/roots/elicitation; one-click MCP installation and an extension API | Commercial desktop editor with a large installed IDE workflow and a server collection | Rules in `.cursor/rules`, MCP JSON, MCP extension API, plugins/Skills | Cursor warns MCP servers can access external services and execute code; user configuration and OAuth are control points | **Observed:** excellent IDE distribution and low-friction extension install. **Inferred:** RepoSpine’s value should be usable from Cursor without making Cursor the system of record |
| **Sourcegraph / Cody** | Keyword/search retrieval, Sourcegraph Search, code graph, repo context, agentic context fetching, MCP; Sourcegraph MCP exposes search/navigation/analysis | Hosted/self-hosted enterprise platform; multi-repo and multiple IDE/web clients | MCP, OpenCtx, integrations, configurable context filters and enterprise settings | Repository permissions and MCP access are separately checked; token permissions flow through MCP; enterprise deployment and provider boundaries are explicit | **Observed:** closest adjacent competitor in structural repository intelligence and hosted scale. **Inferred:** RepoSpine should avoid a cloud search arms race and emphasize local ownership, portable packages, and deterministic explainability |
| **Continue** | File/code/diff/tree/terminal/problem context providers; configurable MCP context provider; custom HTTP providers | Open-source editor extension / agent workflow with config-driven setup | Context providers, model/provider config, MCP servers, custom HTTP | Trust is largely delegated to configured providers and MCP servers; reviewed source does not establish a central verification gate | **Observed:** composable context assembly is familiar to users. **Inferred:** RepoSpine can differentiate by making selection, budgets, deny filters, and provenance first-class rather than ad hoc config |
| **MCP protocol + official Registry** | Standardized server/client protocol for context; tools, resources, prompts, authorization and transports; Registry publishes server metadata | Protocol-level reach across clients; official Registry plus client-specific collections | Servers and clients can implement protocol capabilities and extensions; registry publishing is the discovery seam | Protocol authorization supports OAuth/resource-server patterns, but protocol compatibility is not tool safety; registry presence is not blanket trust endorsement | **Observed:** MCP is the distribution substrate, not a repository intelligence product. **Inferred:** RepoSpine should publish a narrow, read-oriented MCP surface and keep trust/compatibility decisions in its own toolkit |
| **RepoSpine** | Persistent local scan/parse/hash/graph/storage/search/context pipeline; SDK-only context reads; context packages and sessions; MCP tools/resources; Skills; registry, manifests, compatibility, installer, configurator, and security assessor | Open-source pnpm/TypeScript monorepo; npm CLI beta; `atlas` compatibility alias; VS Code, ChatGPT/Codex plugin, MCP | Core ports, SDK composition, provider adapters, Skills, tool catalog/local overlay, MCP | Local-first; explicit install approval; compatibility and security gates; argument-array spawning; manifests/provenance; fail-closed incompatible/unknown states; provider calls explicit | **Observed:** strongest combined story is not “best agent,” but a provider-independent evidence/control layer. **Unknown:** adoption, independent benchmark superiority, and ecosystem scale |

## Category analysis

### AI coding agents

Claude Code, Codex, and Cursor have the distribution advantage: each is already
the place where a user asks for a change, approves an action, and receives an
edit. Their extension mechanisms are also converging on portable primitives:
project instructions, MCP, and Skills/plugins.

**Observed:** Claude Code documents multiple installation channels and an
explicit permission mode, Codex documents automatic `AGENTS.md` discovery and
MCP configuration, and Cursor documents project rules plus MCP installation.

**Inferred:** RepoSpine should be agent-neutral infrastructure. Its best
integration test is whether a context package can be consumed by all three
without the repository owner changing the source of truth. Building a fourth
interactive shell would duplicate the most distributed part of the stack.

**Unknown:** the reviewed official docs do not provide comparable task-success,
latency, context-recall, or total-cost measurements across these agents.

### Repository context and code intelligence

Sourcegraph is the most direct adjacent system: its docs explicitly combine
keyword search, Sourcegraph Search, and a code graph, then add agentic fetching
and MCP. Cursor and Continue offer useful local/editor context, but their docs
describe context as an agent/editor feature rather than a durable, public
repository model.

**Observed:** Sourcegraph has the strongest documented multi-repo and enterprise
permission story in this sample. RepoSpine already has the local pipeline and
SDK contract needed to keep context reads out of consumers, and its current
state documents deterministic ranking/assembly and PageRank-backed repo maps.

**Inferred:** differentiation must be stated narrowly: “local, persistent,
provider-independent and explainable context delivery” is supportable from the
current implementation; “more accurate than Sourcegraph/Cursor” is not.

### MCP platforms and registries

MCP reduces integration friction, but it does not decide whether a server is
safe, compatible with a machine, or appropriate for a task. The official
Registry describes itself as community-driven. Cursor’s docs explicitly warn
that MCP servers can execute code or reach external services. Sourcegraph’s
docs warn that configured tokens can grant write access through tools.

**Observed:** discovery, transport, and authorization are separate concerns.
**Inferred:** RepoSpine’s tool manifest, compatibility engine, security assessor,
approval requirement, and provenance record are the right differentiation seam.
The registry should be an input to evaluation, never the evaluation itself.

## Trust-model comparison

| Trust boundary | What the sources establish | RepoSpine posture / implication |
| --- | --- | --- |
| Agent executes local commands | Claude Code exposes permission modes and a dangerous bypass; Cursor warns MCP can execute code | Keep install/configure actions approval-gated and auditable; never make “agent requested it” equivalent to approval |
| MCP server receives credentials | Sourcegraph says MCP tools have the access of the supplied token; MCP authorization specifies bearer/OAuth patterns | Record declared permissions and auth provenance; expose read-only context by default; require explicit user configuration for writes |
| Registry entry is trusted | Official Registry is community-driven; discovery metadata is not a security verdict | Preserve provenance, validate schemas, assess risk offline, and fail closed on incompatible/unknown states |
| Repository data leaves the machine | Cody’s FAQ describes snippets being sent to an LLM provider; local agents vary by provider/account | Keep RepoSpine’s context assembly narrow and explicit; surface deny filters and delivery receipts; do not imply local-only behavior for downstream agents |
| Model/provider changes context semantics | Agent products have provider-specific capabilities and account models | Keep provider logic behind adapters and deliver provider-independent `ContextPackage` data |

## Evidence of differentiation

### Supported by repository evidence (observed)

- `createContextSDK` is the consumer read seam; consumers do not read the
  SQLite context database directly ([`docs/reference/CONTEXT_SDK.md`](../../reference/CONTEXT_SDK.md)).
- Context-to-agent integration assembles a budgeted, deny-filtered,
  provider-independent package and delivers it through sessions
  ([`docs/architecture/AGENT_SESSIONS.md`](../../architecture/AGENT_SESSIONS.md)
  and the current-state record).
- The toolkit has a catalog, versioned per-tool manifests, compatibility
  evaluation, approval-gated installers, configuration adapters, and security
  assessment ([`docs/architecture/AGENT_TOOLKIT.md`](../../architecture/AGENT_TOOLKIT.md)).
- MCP exposes read-only resources in addition to tools, including overview,
  repo-map, symbol, Skill, and task resources (current-state record).

### Inference that is reasonable but not yet market evidence

- A provider-independent context package can reduce lock-in and make RepoSpine
  useful beside several agents.
- Provenance + compatibility + fail-closed installation is a sharper trust
  proposition than a plain MCP server list.
- A local-first model may appeal to teams that cannot make a hosted code index
  their system of record.

### Unknown / evidence still needed

- Independent task-quality comparison against Sourcegraph, Cursor, Continue,
  Claude Code, or Codex.
- Real-world install conversion and retention for the registry/toolkit.
- Whether users value deterministic context explanations enough to change tools.
- Cost and latency at repositories materially larger than the current test and
  pilot corpus.
- Adoption of RepoSpine’s MCP resources by clients beyond the tested adapters.

## Implications for RepoSpine

1. **Position the product as a context/control plane, not an agent.** The
   one-sentence promise should be: “RepoSpine builds an auditable repository
   spine and delivers bounded context to the agent you already use.”
2. **Make interoperability the distribution strategy.** Prioritize stable
   context-package JSON, MCP resources, `AGENTS.md`/Skill guidance, and thin
   adapters for Claude Code, Codex, Cursor, Continue, and Sourcegraph rather
   than a new chat shell.
3. **Turn trust into a visible product surface.** Show why a file/symbol was
   selected, what was excluded, which tool permissions were declared, which
   checks passed, and who approved installation/configuration.
4. **Keep the registry curated and evidence-bearing.** A catalog entry should
   answer “what is it, where did it come from, what does it require, what can
   it access, and how was it verified?” A large unverified directory would
   weaken the proposed differentiation.
5. **Measure the missing proof.** The next research/engineering gate should be
   a reproducible cross-agent pilot measuring context recall/precision,
   approval burden, latency, and task outcomes, with competitor claims kept
   separate from RepoSpine measurements.

## Recommendation and confidence

**Recommendation (medium confidence):** deepen the interoperability and trust
surfaces around the existing context SDK, MCP resources, Skills, and toolkit;
do not prioritize a general-purpose RepoSpine agent shell or a generic MCP
directory until the cross-agent pilot shows a need.

Confidence is medium because capability evidence is strong and first-party, but
the differentiation claim is still an inference. The recommendation should
change if a controlled pilot shows no measurable benefit from bounded,
explainable context, or if users consistently prefer an integrated hosted index
over local ownership.

## Source ledger

All sources were accessed 2026-11-04. The ledger records official or
first-party material only; links are intentionally direct so claims can be
rechecked as products change.

| # | Source | Publisher | Claim used |
| --- | --- | --- | --- |
| 1 | [Claude Code getting started](https://code.claude.com/docs/en/getting-started) | Anthropic | Installation channels, supported environments, account/provider model, automatic update behavior |
| 2 | [Claude Code CLI reference](https://docs.anthropic.com/en/docs/claude-code/cli-usage) | Anthropic | `claude mcp`, permission modes, resumable/print workflows, dangerous bypass flag |
| 3 | [Codex prompting guide](https://developers.openai.com/cookbook/examples/gpt-5/codex_prompting_guide) | OpenAI | Open-source Codex CLI reference and `AGENTS.md` discovery/injection |
| 4 | [OpenAI Docs MCP](https://developers.openai.com/learn/docs-mcp) | OpenAI | MCP URL configuration in Codex, Cursor, Claude Code; read-only Docs MCP; Skills pairing |
| 5 | [Building MCP servers for plugins and API integrations](https://developers.openai.com/api/docs/mcp) | OpenAI | Remote MCP can connect private data sources to ChatGPT, Codex, deep research, and API clients |
| 6 | [Cursor rules](https://cursor.com/docs/context/rules-for-ai) | Cursor | Project rules, user rules, AGENTS.md, path scoping, version-controlled instructions |
| 7 | [Cursor MCP](https://cursor.com/docs/context/model-context-protocol) | Cursor | MCP tools/prompts/roots/elicitation, one-click install, OAuth, execution warning |
| 8 | [Cody context](https://sourcegraph.com/docs/cody/core-concepts/context) | Sourcegraph | Keyword search, Sourcegraph Search, code graph, repo context and context limits |
| 9 | [Sourcegraph MCP Server](https://sourcegraph.com/docs/api/mcp) | Sourcegraph | Enterprise MCP search/navigation/analysis, RBAC, repository permissions, tool limits |
| 10 | [Continue context providers](https://github.com/continuedev/continue/blob/main/docs/customize/deep-dives/custom-providers.mdx) | Continue | Built-in context providers, custom HTTP, and MCP context provider |
| 11 | [Official MCP Registry reference](https://registry.modelcontextprotocol.io/docs) | Model Context Protocol | Registry is a community-driven server registry and exposes publish/validate/health concepts |
| 12 | [MCP protocol overview](https://docs.anthropic.com/en/docs/mcp) | Anthropic / MCP | MCP standardizes application-provided context and connects models to tools/data |
| 13 | [MCP specification changelog](https://modelcontextprotocol.io/specification/draft/changelog) | Model Context Protocol | Protocol evolution, deterministic tool listing, extensions, and transport changes |

## Contradictions and caveats

- Product documentation uses different terms for similar concepts: “rules,”
  “Skills,” “context providers,” and “MCP servers” are not interchangeable
  implementation contracts.
- MCP support is not uniform. Sourcegraph’s reviewed Cody page says only local
  MCP servers and tools are currently supported in that flow, while other
  products document remote HTTP MCP. Treat client support as a matrix, not a
  protocol guarantee.
- “Open source,” “self-hosted,” and “local-first” describe different trust and
  operational models. They are not substitutes for a permission or data-flow
  analysis.
- Documentation is a snapshot. Versions, pricing, supported protocol revisions,
  and account requirements can change; re-run this ledger before using it for a
  release claim.
