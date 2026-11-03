import { z } from "zod";

/**
 * Declarative tool registry: every tool the server exposes, its description,
 * and its zod input schema. The schema is converted to JSON Schema for
 * `tools/list` and used to validate `tools/call` arguments by the MCP SDK.
 */

export type ToolName =
  | "build_work_packet"
  | "find_relevant_context"
  | "inspect_symbol"
  | "search_symbols"
  | "search_files"
  | "get_summary"
  | "get_dependencies"
  | "project_overview"
  | "read_file_range"
  | "list_skills"
  | "get_skill"
  | "analyze_impact"
  | "list_tasks"
  | "get_task"
  | "continue_task";

export const TOOL_NAMES: readonly ToolName[] = [
  "build_work_packet",
  "find_relevant_context",
  "inspect_symbol",
  "search_symbols",
  "search_files",
  "get_summary",
  "get_dependencies",
  "project_overview",
  "read_file_range",
  "list_skills",
  "get_skill",
  "analyze_impact",
  "list_tasks",
  "get_task",
  "continue_task",
];

/**
 * Canonical aliases accepted by the server. Each maps a canonical name to the
 * legacy tool it delegates to.
 */
export const TOOL_ALIASES: Readonly<Record<string, ToolName>> = {
  context_for: "find_relevant_context",
  dependencies_of: "get_dependencies",
  read_range: "read_file_range",
  overview: "project_overview",
};

/** Resolve a tool-call name to its canonical tool (identity when not an alias). */
export function resolveToolName(name: string): ToolName {
  const canonical = TOOL_ALIASES[name];
  return canonical ?? (name as ToolName);
}

/**
 * Every name advertised on `tools/list`: the canonical tools plus the
 * legacy aliases. Consumers asserting the protocol surface should compare
 * against this, not `TOOL_NAMES` alone.
 */
export const PROTOCOL_TOOL_NAMES: readonly string[] = [
  ...TOOL_NAMES,
  ...Object.keys(TOOL_ALIASES),
].sort();

/** Symbol kinds the parser can emit (mirrors `@prof-bilal/atlas-core` `SymbolKind`). */
export const SYMBOL_KINDS = [
  "class",
  "struct",
  "interface",
  "trait",
  "function",
  "method",
  "constructor",
  "property",
  "variable",
  "constant",
  "namespace",
  "macro",
  "import",
  "export",
  "enum",
  "enum-member",
  "type-alias",
] as const;

/** Summary scopes stored in the context database. */
export const SUMMARY_KINDS = ["file", "folder", "module", "project"] as const;

/** A single tool registration: metadata + zod input and output schemas. */
export interface RunnableTool {
  readonly annotations?: {
    readonly readOnlyHint: boolean;
    readonly destructiveHint: boolean;
    readonly idempotentHint: boolean;
    readonly openWorldHint: boolean;
  };
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly inputSchema: Record<string, z.ZodType>;
  /** Advertised shape of `structuredContent` (root is always an object). */
  readonly outputSchema: Record<string, z.ZodType>;
}

/** A canonical CodeAtlas tool (a named member of the built-in registry). */
export interface ToolDefinition extends RunnableTool {
  readonly name: ToolName;
}

/** Integer argument helper: `1..max` with a human-readable schema. */
function intRange(min: number, max: number): z.ZodNumber {
  return z.number().int().min(min).max(max);
}

/**
 * Maximum length for string inputs (queries, paths, targets). Bounds keep the
 * fuzzy scorer and path resolution away from pathological inputs: a multi-KB
 * query would otherwise blow up the whole-token regex inside `@prof-bilal/atlas-search`
 * with an uncontrolled internal error instead of a clean validation rejection.
 */
const MAX_STRING_LENGTH = 10_000;

/** A string argument capped at {@link MAX_STRING_LENGTH}. */
function boundedString(description: string): z.ZodString {
  return z.string().max(MAX_STRING_LENGTH).describe(description);
}

/** The freshness verdict attached to every object result. */
export const freshnessField = z
  .object({
    state: z
      .enum(["fresh", "stale", "unavailable", "unknown"])
      .describe("Staleness of the served results relative to the working tree."),
    refreshed: z.boolean().describe("Whether a refresh ran before this result was served."),
    checkedAt: z.string().describe("ISO timestamp of the staleness check."),
    changedFiles: z
      .number()
      .optional()
      .describe("Changed/added/deleted files detected before a refresh (when known)."),
    message: z.string().optional().describe("Human-readable detail for stale/unknown states."),
    probeMs: z.number().optional().describe("Wall-clock ms spent in the freshness probe."),
  })
  .describe("Staleness report attached to every tool result.");

/** Per-call timing attribution (Phase 0). */
export const timingsField = z
  .object({
    probeMs: z.number().describe("Freshness probe (+ refresh when it ran) in ms."),
    searchMs: z.number().optional().describe("Search time in ms, when the tool searched."),
    assemblyMs: z
      .number()
      .optional()
      .describe("Context assembly time in ms, when the tool assembled a package."),
    responseBytes: z.number().describe("Serialized response size in bytes."),
  })
  .describe("Per-call timing and size attribution.");

/** A ranked symbol hit from `search_symbols`. */
const symbolHit = {
  name: z.string().describe("Symbol name."),
  path: z.string().nullable().describe("Absolute path of the defining file."),
  targetId: z.string().nullable().describe("Graph node id of the hit (for get_dependencies)."),
  symbolKind: z.string().optional().describe("Parser symbol kind, when still resolvable."),
  documentation: z.string().nullable().describe("Doc comment, when present."),
  score: z.number().describe("Deterministic relevance score (0..1)."),
  rawScore: z
    .number()
    .optional()
    .describe("Legacy 0..100 scorer value (dual-emit during deprecation)."),
  confidence: z
    .enum(["high", "medium", "low"])
    .optional()
    .describe("Coarse confidence band from the normalized score."),
};

/** A ranked file hit from `search_files`. */
const fileHit = {
  path: z.string().nullable().describe("Absolute path of the file."),
  language: z.string().optional().describe("Detected language, when still resolvable."),
  score: z.number().describe("Deterministic relevance score (0..1)."),
  rawScore: z
    .number()
    .optional()
    .describe("Legacy 0..100 scorer value (dual-emit during deprecation)."),
  confidence: z
    .enum(["high", "medium", "low"])
    .optional()
    .describe("Coarse confidence band from the normalized score."),
};

/** The normalized summary shape returned by `get_summary`. */
export const summaryShape = {
  kind: z.string().describe("Summary scope (file/folder/module/project)."),
  target: z.string().describe('Path or "project" the summary covers.'),
  overview: z.string().describe("Short overview of the target."),
  keyPoints: z.array(z.string()).describe("Structured key points."),
  metadata: z.object({
    generatedAt: z.string(),
    provider: z.string(),
    model: z.string(),
    cacheHit: z.boolean(),
    durationMs: z.number(),
    totalTokens: z.number(),
  }),
};

/** A single dependency edge with human-readable endpoints. */
const dependencyShape = {
  from: z.string().describe("Source node id."),
  to: z.string().describe("Target node id."),
  relation: z.string().describe("Edge kind (imports, calls, extends, ...)."),
  fromLabel: z.string().describe("Human-readable source label."),
  toLabel: z.string().describe("Human-readable target label."),
  hop: z.number().optional().describe("Traversal hop distance from the query seed (depth>1)."),
  path: z
    .array(z.string())
    .optional()
    .describe("Ordered node ids from the seed to this edge's far endpoint (depth>1)."),
};

export const TOOLS: readonly ToolDefinition[] = [
  {
    name: "build_work_packet",
    title: "Build work packet",
    description:
      "Build a bounded, provider-neutral task packet with evidence, deferred source references, freshness, budget and verification requirements. Reads indexed context; does not launch an agent, execute verification or write task state.",
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      task: z.string().trim().min(1).max(10000),
      scopePaths: z.array(z.string().min(1).max(1000)).max(64).optional(),
      maxTokens: z.number().int().min(512).max(12000).optional(),
      contextMode: z
        .enum([
          "auto",
          "auto-escalate",
          "digest",
          "full",
          "off",
          "token-saver",
          "small-model-quality",
        ])
        .optional(),
    },
    outputSchema: {
      nextSteps: z.array(z.string()),
      packet: z.object({
        schemaVersion: z.literal(1),
        id: z.string(),
        task: z.string(),
        scopePaths: z.array(z.string()),
        plan: z.object({}).passthrough(),
        evidence: z.array(z.object({}).passthrough()),
        freshness: z.enum(["fresh", "stale", "unknown", "unavailable"]),
        omissions: z.array(z.string()),
        verificationRequired: z.boolean(),
        outputContract: z.string(),
        synthesis: z
          .object({
            kind: z.enum(["dependency-path", "fault-site", "module-map", "file-set"]),
            conclusion: z.string(),
            evidence: z.array(z.string()),
            centralFiles: z.array(z.string()),
          })
          .optional(),
        budget: z.object({ maxTokens: z.number(), estimatedTokens: z.number() }),
      }),
      freshness: freshnessField,
      timings: timingsField.optional(),
    },
  },
  // ── High-level tools ───────────────────────────────────────────────────────
  {
    name: "find_relevant_context",
    title: "Find relevant context",
    description:
      "Use this FIRST when you need to understand code. Returns ranked file excerpts relevant to the task, " +
      "organized by tier (critical/important/supporting) with scores, reasons, and line ranges. " +
      "Includes a sufficiency gate that reports whether the context is enough to answer. " +
      "Every result includes 'next_steps' — deterministic hints for what to do next. " +
      "DISCIPLINE: call this 1-2 times maximum; when 'sufficient' is true, stop exploring and " +
      "write your final answer citing the exact file paths. Do not keep searching once you can answer.",
    inputSchema: {
      task: boundedString("The task to retrieve context for."),
      maxItems: intRange(1, 50).optional().describe("Maximum context items (default 20)."),
      maxTokens: intRange(100, 50000).optional().describe("Maximum total tokens (default 12000)."),
      contextMode: z
        .enum([
          "auto",
          "auto-escalate",
          "digest",
          "full",
          "off",
          "token-saver",
          "small-model-quality",
        ])
        .optional()
        .describe(
          "Context packing mode. 'token-saver' returns fewer, pre-digested items under a tight budget; " +
            "'small-model-quality' includes deterministic synthesis and broader task evidence; " +
            "'digest' and 'full' preserve their legacy behavior; " +
            "'auto' picks by repository size (default); " +
            "'auto-escalate' starts in digest and falls back to full if sufficiency is low.",
        ),
      brief: z
        .boolean()
        .optional()
        .describe(
          "When true, item content is a one-line pointer (path:range) instead of full text — " +
            "the cheapest way to discover what to read next. Fetch bodies with read_file_range. Default false.",
        ),
      skills: z
        .array(boundedString("Skill id."))
        .max(5)
        .optional()
        .describe(
          "Reusable Agent Skill ids to inject as instruction blocks alongside the context. " +
            "Project skills (.codeatlas/skills/) resolve first, then first-party built-ins " +
            "(call list_skills to discover). Unknown ids fail the call.",
        ),
    },
    outputSchema: {
      task: z.string().describe("The original task."),
      items: z
        .array(
          z.object({
            id: z.string().describe("Stable item id."),
            kind: z
              .string()
              .describe("Item kind (file, symbol, summary, dependency, instructions, overview)."),
            title: z.string().describe("Human-readable title."),
            path: z.string().nullable().describe("File path, when applicable."),
            content: z
              .string()
              .describe("Budgeted actionable excerpt or relationship text for this item."),
            ranges: z
              .array(z.object({ startLine: z.number(), endLine: z.number() }))
              .optional()
              .describe("Relevant 1-based source ranges, when known."),
            traversalPath: z
              .array(z.string())
              .optional()
              .describe("Verified graph path explaining how traversal reached this item."),
            score: z.number().describe("Relevance score (0..1)."),
            rawScore: z
              .number()
              .optional()
              .describe("Legacy 0..100 scorer value (dual-emit during deprecation)."),
            confidence: z
              .enum(["high", "medium", "low"])
              .optional()
              .describe("Coarse confidence band from the normalized score."),
            source: z.string().describe("How this item was selected."),
            reason: z.string().describe("Why this item was included."),
            tier: z.string().optional().describe("Hierarchy tier."),
            tokens: z.number().describe("Estimated token count."),
          }),
        )
        .describe("Ranked context items."),
      synthesis: z
        .object({
          kind: z
            .string()
            .describe("Analysis kind (dependency-path, fault-site, module-map, file-set)."),
          conclusion: z
            .string()
            .describe("The engine's computed conclusion — verify it, do not trust it."),
          evidence: z.array(z.string()).describe("Ordered reasoning the conclusion is built from."),
          centralFiles: z
            .array(z.string())
            .describe("Files central to the conclusion (cite/verify these)."),
        })
        .optional()
        .describe(
          "Deterministic synthesis (present in digest mode): a computed conclusion + evidence chain from the graph/summaries, so the model can verify and present instead of re-deriving everything.",
        ),
      sufficient: z.boolean().describe("Whether the context is sufficient to answer."),
      sufficiencyFailures: z
        .array(
          z.object({
            predicate: z.string().describe("Failed predicate id."),
            message: z.string().describe("Human-readable explanation."),
          }),
        )
        .describe("Why the context may be insufficient."),
      missingContext: z
        .array(z.string())
        .describe("Concrete missing-context explanations; empty when sufficient."),
      recommendedNextReads: z
        .array(z.string())
        .describe("Indexed paths to inspect next when the gate cannot prove sufficiency."),
      refine: z
        .string()
        .optional()
        .describe(
          "Single compact refinement hint when insufficient: what to look up or expand next.",
        ),
      hint: z.string().describe("One-line deterministic guidance: proceed or refine."),
      nextSteps: z.array(z.string()).describe("Deterministic next steps for the model."),
      budget: z
        .object({
          itemsRequested: z.number(),
          itemsIncluded: z.number(),
          tokensEstimated: z.number(),
          budgetExceeded: z.boolean(),
        })
        .describe("Budget enforcement summary."),
      escalated: z
        .boolean()
        .optional()
        .describe(
          "True only when `auto-escalate` re-assembled with `full` (instead of the initial digest) and the full package satisfied the sufficiency gate. False/absent when no escalation happened. Present on every result.",
        ),
      escalationFrom: z
        .string()
        .optional()
        .describe(
          "The mode escalation started from (`digest`); present only when `escalated` is true.",
        ),
      skills: z
        .object({
          ids: z.array(z.string()).describe("The resolved skill ids, in request order."),
          instructions: z
            .string()
            .describe(
              "Rendered skill instruction blocks. Read these FIRST and follow them while working with the context items.",
            ),
        })
        .optional()
        .describe(
          "Present when the caller passed `skills`: injected reusable Skill instructions that accompany the ranked context.",
        ),
      recommendedSkills: z
        .array(
          z.object({
            id: z.string().describe("Skill id (load with get_skill, or inject via `skills`)."),
            description: z.string().describe("Why it matched: the skill's description."),
            source: z.enum(["custom", "builtin"]).describe("Where the skill comes from."),
          }),
        )
        .optional()
        .describe(
          "Present when a task term-overlaps an available skill's description: at most one deterministic suggestion (no AI scoring). Load it with get_skill before acting if it looks relevant.",
        ),
      freshness: freshnessField,
      timings: timingsField,
    },
  },
  {
    name: "inspect_symbol",
    title: "Inspect symbol",
    description:
      "Full symbol neighborhood: declaration details, callers, callees, and test files. " +
      "Use after search_symbols narrows the target. Returns the symbol's location, kind, visibility, " +
      "dependency edges (who calls/callees/extends it), and associated test files.",
    inputSchema: {
      symbol: boundedString("Symbol name or id to inspect."),
    },
    outputSchema: {
      symbol: z
        .object({
          id: z.string().describe("Symbol id."),
          name: z.string().describe("Symbol name."),
          kind: z.string().describe("Symbol kind (function, class, method, ...)."),
          filePath: z.string().describe("File where the symbol is defined."),
          location: z
            .object({
              startLine: z.number(),
              endLine: z.number(),
            })
            .describe("Source location (1-based)."),
          visibility: z.string().describe("Access level."),
          documentation: z.string().nullable().describe("Doc comment, when present."),
          typeText: z.string().nullable().describe("Type annotation, when present."),
        })
        .describe("The symbol declaration."),
      callers: z
        .array(
          z.object({
            name: z.string(),
            kind: z.string(),
            filePath: z.string(),
            edgeKind: z.string(),
          }),
        )
        .describe("Symbols/nodes that call or use this symbol."),
      callees: z
        .array(
          z.object({
            name: z.string(),
            kind: z.string(),
            filePath: z.string(),
            edgeKind: z.string(),
          }),
        )
        .describe("Symbols/nodes that this symbol calls or uses."),
      testFiles: z.array(z.string()).describe("Test files associated with this symbol's file."),
      confidence: z
        .enum(["high", "medium", "low"])
        .optional()
        .describe("Coarse confidence in the symbol resolution (capped caller/callee lists)."),
      callerOverflow: z
        .string()
        .optional()
        .describe("Present when more callers exist than were returned (cap 25)."),
      calleeOverflow: z
        .string()
        .optional()
        .describe("Present when more callees exist than were returned (cap 25)."),
      nextSteps: z.array(z.string()).describe("Suggested next steps."),
      freshness: freshnessField,
      timings: timingsField,
    },
  },
  // ── Low-level tools (atomic operations) ────────────────────────────────────
  {
    name: "search_symbols",
    title: "Search symbols",
    description:
      "FIRST CHOICE: Find related code by symbol name (functions, classes, interfaces, methods, constants, ...). " +
      "Use this before read_file_range to narrow down targets. Typical: 1-2 calls per task. " +
      "Returns ranked hits with symbol kind, file, documentation, and score. " +
      "Overlaps with search_files; prefer this for code symbols.",
    inputSchema: {
      query: boundedString("Symbol name or fragment to search for."),
      limit: intRange(1, 100).optional().describe("Maximum number of hits to return (default 20)."),
      kind: z.enum(SYMBOL_KINDS).optional().describe("Restrict results to a specific symbol kind."),
      minScore: z
        .number()
        .min(0)
        .optional()
        .describe(
          "Drop hits below this relevance score (default 0). Prefer 0..1; values >1 are treated as legacy 0..100.",
        ),
    },
    outputSchema: {
      hits: z.array(z.object(symbolHit)).describe("Ranked symbol hits."),
      total: z.number().describe("Total hits before the limit was applied."),
      nextSteps: z.array(z.string()).describe("Suggested next steps (empty for atomic tools)."),
      freshness: freshnessField,
      timings: timingsField,
    },
  },
  {
    name: "search_files",
    title: "Search files",
    description:
      "Find files by path or content. Use when searching for tests, config, or documentation. " +
      "Typical: 1-2 calls per task. Typo-tolerant fuzzy matching is on by default. " +
      "Overlaps with search_symbols; prefer search_symbols for code symbols. " +
      "Use this for file paths, test files, config files, or documentation.",
    inputSchema: {
      query: boundedString("File path fragment or content text to search for."),
      limit: intRange(1, 100).optional().describe("Maximum number of hits to return (default 20)."),
      minScore: z
        .number()
        .min(0)
        .optional()
        .describe(
          "Drop hits below this relevance score (default 0). Prefer 0..1; values >1 are treated as legacy 0..100.",
        ),
    },
    outputSchema: {
      hits: z.array(z.object(fileHit)).describe("Ranked file hits."),
      total: z.number().describe("Total hits before the limit was applied."),
      nextSteps: z.array(z.string()).describe("Suggested next steps (empty for atomic tools)."),
      freshness: freshnessField,
      timings: timingsField,
    },
  },
  {
    name: "get_summary",
    title: "Get summary",
    description:
      "Retrieve a stored summary for a file, folder, module, or the whole project. " +
      "Deterministic, no AI needed. Typical: 1-2 calls per task. " +
      'Use target "project" for the project-level summary, or a file/folder path. ' +
      'When no stored summary exists and "generate" is true, a fresh AI summary is produced through the configured provider ' +
      "(generation fails cleanly when no provider is configured).",
    inputSchema: {
      target: boundedString(
        'Path of the file/folder/module to summarize, or "project" for the whole project.',
      ),
      kind: z
        .enum(SUMMARY_KINDS)
        .optional()
        .describe("Hint for which stored summary scope to match (default: match any scope)."),
      generate: z
        .boolean()
        .optional()
        .describe("Generate a fresh AI summary when none is stored (default false)."),
      force: z
        .boolean()
        .optional()
        .describe("When generating, bypass the content-hash cache (default false)."),
    },
    outputSchema: {
      found: z.boolean().describe("Whether a summary exists for the target."),
      generated: z.boolean().describe("Whether the summary was generated on this call."),
      summaries: z.array(z.object(summaryShape)).describe("Matching stored/generated summaries."),
      freshness: freshnessField,
      timings: timingsField,
      nextSteps: z.array(z.string()).describe("Suggested next steps (empty for atomic tools)."),
      message: z
        .string()
        .optional()
        .describe("Human-readable note when no summary is stored and none was generated."),
    },
  },
  {
    name: "get_dependencies",
    title: "Get dependencies",
    description:
      "Understand relationships between code: persisted dependency edges (imports, calls, extends, implements, references, ...). " +
      "For debugging: use direction='incoming', relation='calls' (what calls this). " +
      "For architecture: use direction='outgoing', relation='imports' (what this uses). " +
      "Typical: 1 call per task. Returns edges with human-readable labels. " +
      "Optionally filter to a single node — a file path, symbol id, or symbol name — and by relation kind. " +
      '"direction" selects outgoing edges (what the node depends on), incoming edges (what depends on it), or both. ' +
      "Edge endpoints are graph node ids with human-readable labels resolved from files and symbols.",
    inputSchema: {
      node: boundedString("File path, symbol id, or symbol name to filter edges by.").optional(),
      relation: boundedString(
        "Only return edges of this kind (e.g. imports, calls, extends).",
      ).optional(),
      direction: z
        .enum(["outgoing", "incoming", "both"])
        .optional()
        .describe("Which edges to return for the given node (default both)."),
      limit: intRange(1, 1000)
        .optional()
        .describe("Maximum number of edges to return (default 25)."),
      depth: intRange(1, 3)
        .optional()
        .describe(
          "Bounded BFS depth for multi-hop expansion (default 1 = direct edges only). " +
            "2..3 follows the graph outward with cycle-safe visited tracking; " +
            "each edge carries hop + path attribution. Ignored without `node`.",
        ),
    },
    outputSchema: {
      node: z.string().nullable().describe("The requested filter node, or null."),
      count: z.number().describe("Edges returned (after filtering and limit)."),
      total: z.number().describe("Total edges in the graph (before filtering)."),
      nodeFound: z.boolean().describe("False when the node was not found in the index."),
      depth: z.number().describe("Effective traversal depth (default 1)."),
      dependencies: z.array(z.object(dependencyShape)).describe("Dependency edges."),
      nextSteps: z.array(z.string()).describe("Suggested next steps (empty for atomic tools)."),
      freshness: freshnessField,
      timings: timingsField,
    },
  },
  {
    name: "project_overview",
    title: "Project overview",
    description:
      "High-level project stats: saved-at, schema version, file/symbol/module/dependency counts, language breakdown, and the stored project summary. " +
      "Use at task start to understand project structure. Typical: 0-1 calls per task. " +
      'With detail "full" it also lists modules, the top files, and the top symbols.',
    inputSchema: {
      includeSummary: z
        .boolean()
        .optional()
        .describe("Include the stored project summary when present (default true)."),
      detail: z
        .enum(["summary", "full"])
        .optional()
        .describe(
          '"summary" (default) returns counts + overview; "full" also lists modules, files, and symbols.',
        ),
    },
    outputSchema: {
      savedAt: z.string().describe("ISO timestamp of the last index write."),
      schemaVersion: z.number().describe("Context database schema version."),
      counts: z
        .object({
          files: z.number(),
          symbols: z.number(),
          modules: z.number(),
          dependencies: z.number(),
          summaries: z.number(),
        })
        .describe("Indexed entity counts."),
      languages: z.record(z.string(), z.number()).describe("Files per detected language."),
      parsedFiles: z.number().describe("Indexed files that have at least one parsed symbol."),
      contentOnlyFiles: z
        .number()
        .describe("Indexed files with no symbol rows (content/path searchable only)."),
      unresolvedImports: z
        .number()
        .describe(
          "Import specifiers that could not be resolved to an indexed file (bare aliases, missing paths).",
        ),
      summary: z.object(summaryShape).nullable().describe("Stored project summary, or null."),
      modules: z
        .array(
          z.object({
            path: z.string(),
            name: z.string(),
            moduleType: z.string(),
          }),
        )
        .optional()
        .describe("Module list (detail: full)."),
      topFiles: z
        .array(z.object({ path: z.string(), language: z.string() }))
        .optional()
        .describe("Top files by symbol count (detail: full)."),
      topSymbols: z
        .array(
          z.object({
            id: z.string(),
            name: z.string(),
            kind: z.string(),
            filePath: z.string(),
          }),
        )
        .optional()
        .describe("Top symbols by dependency count (detail: full)."),
      nextSteps: z.array(z.string()).describe("Suggested next steps (empty for atomic tools)."),
      freshness: freshnessField,
      timings: timingsField,
      warning: z
        .string()
        .optional()
        .describe(
          'Present on detail:"full" — full listings can be large; prefer summary + search_files/dependencies_of.',
        ),
    },
  },
  {
    name: "list_skills",
    title: "List installed skills",
    description:
      "List all Agent Skills available to the agent: the project's .codeatlas/skills/ " +
      "directory plus the first-party built-ins shipped with CodeAtlas. " +
      "Returns lightweight metadata (id, name, description, version, source). " +
      "Use this before get_skill to discover available skills.",
    inputSchema: {
      filter: boundedString("Optional keyword to filter skills by name or description.").optional(),
      source: z
        .enum(["all", "custom", "builtin"])
        .optional()
        .describe("Filter by provenance (default all)."),
    },
    outputSchema: {
      skills: z
        .array(
          z.object({
            id: z.string().describe("Unique skill identifier (path-safe)."),
            name: z.string().describe("Display name from SKILL.md frontmatter."),
            description: z.string().describe("Short description from SKILL.md frontmatter."),
            path: z.string().describe("Skill location (builtin://<id> for built-ins)."),
            version: z.string().optional().describe("Semantic version, if declared."),
            source: z.enum(["custom", "builtin"]).describe("Where the skill comes from."),
          }),
        )
        .describe("Discovered skills, sorted by id."),
      total: z.number().describe("Total number of available skills."),
      nextSteps: z.array(z.string()).describe("Suggested next steps."),
      freshness: freshnessField,
      timings: timingsField,
    },
  },
  {
    name: "get_skill",
    title: "Get skill (full body + references)",
    description:
      "Load the full body and reference files for an available Agent Skill by id " +
      "(project custom skills and first-party built-ins both resolve). " +
      "Returns the rendered instruction block suitable for prepending to a task prompt. " +
      "Call list_skills first to discover available skill ids.",
    inputSchema: {
      id: boundedString("Skill id (a custom skill under .codeatlas/skills/ or a built-in id)."),
      includeReferences: z
        .boolean()
        .optional()
        .describe("Include reference file contents in the rendered output (default true)."),
    },
    outputSchema: {
      found: z.boolean().describe("Whether the skill was found and loaded."),
      id: z.string().nullable().describe("Skill id, or null when not found."),
      source: z
        .enum(["custom", "builtin"])
        .nullable()
        .describe("Provenance, or null when not found."),
      rendered: z
        .string()
        .nullable()
        .describe("Compiled instruction block, or null when not found."),
      problems: z
        .array(z.string())
        .describe("Validation problems (non-empty when skill exists but is invalid)."),
      nextSteps: z.array(z.string()).describe("Suggested next steps."),
      freshness: freshnessField,
      timings: timingsField,
    },
  },
  {
    name: "list_tasks",
    title: "List task ledgers",
    description:
      "List CodeAtlas mid-task ledgers (`.codeatlas/tasks/`). Use this before get_task or " +
      "continue_task when switching models/providers so the new agent can continue prior work.",
    inputSchema: {
      filter: boundedString("Optional keyword to filter tasks by original task text.").optional(),
    },
    outputSchema: {
      tasks: z
        .array(
          z.object({
            id: z.string().describe("16-hex task id."),
            task: z.string().describe("Original user task."),
            createdAt: z.string(),
            updatedAt: z.string(),
            sessionCount: z.number(),
            lastProvider: z.string().nullable(),
            filesTouched: z.number(),
            transcriptAvailable: z.boolean(),
          }),
        )
        .describe("Ledgers, newest first."),
      total: z.number(),
      nextSteps: z.array(z.string()),
      freshness: freshnessField,
      timings: timingsField,
    },
  },
  {
    name: "get_task",
    title: "Get task ledger",
    description:
      "Load one persisted task ledger by id (progress, sessions, files touched) plus a " +
      "handoff section the new model should read. Does not spawn an agent. Invalid ids fail.",
    inputSchema: {
      id: boundedString("Task id (16 hex characters)."),
    },
    outputSchema: {
      found: z.boolean(),
      id: z.string().nullable(),
      task: z.string().nullable(),
      sessions: z
        .array(
          z.object({
            sessionId: z.string(),
            provider: z.string(),
            model: z.string().nullable(),
            status: z.string(),
          }),
        )
        .nullable(),
      filesTouched: z.array(z.string()).nullable(),
      transcriptAvailable: z.boolean().nullable(),
      handoff: z.string().nullable().describe("Rendered handoff markdown."),
      nextSteps: z.array(z.string()),
      freshness: freshnessField,
      timings: timingsField,
    },
  },
  {
    name: "continue_task",
    title: "Continue task (handoff bundle)",
    description:
      "Return a provider-independent prompt for continuing a task on a new model: indexed " +
      "repository context plus the task ledger handoff section. Does not spawn a CLI. " +
      "The new model still pays its own input tokens for this bundle.",
    inputSchema: {
      id: boundedString("Task id (16 hex characters)."),
    },
    outputSchema: {
      found: z.boolean(),
      id: z.string().nullable(),
      task: z.string().nullable(),
      prompt: z.string().nullable().describe("Full handoff prompt to send to the new agent."),
      nextSteps: z.array(z.string()),
      freshness: freshnessField,
      timings: timingsField,
    },
  },
  {
    name: "analyze_impact",
    title: "Analyze change impact (blast radius)",
    description:
      "Compute the reverse-dependency closure for one or more changed file paths: " +
      "which files/symbols depend on them transitively, how many are tests or docs, " +
      "and a risk score (low/medium/high). " +
      "This is the flagship differentiating capability — grounded in the indexed graph, not guesses. " +
      "Use after find_relevant_context when you need to assess the blast radius of a proposed change.",
    inputSchema: {
      paths: z
        .array(boundedString("A changed file path."))
        .min(1)
        .max(50)
        .describe("Array of changed file paths (repo-relative or absolute)."),
      maxDepth: intRange(0, 10)
        .optional()
        .describe("Maximum traversal depth (0 = unlimited, 1 = direct dependents only)."),
      includeTests: z
        .boolean()
        .optional()
        .describe("Include test files in the closure (default true)."),
      includeDocs: z
        .boolean()
        .optional()
        .describe("Include documentation files in the closure (default true)."),
    },
    outputSchema: {
      subjects: z.array(z.string()).describe("The input paths that were analyzed."),
      affected: z
        .array(
          z.object({
            path: z.string().describe("Affected file path."),
            distance: z.number().describe("Hop distance from the nearest changed subject."),
            isTestFile: z.boolean().describe("Heuristic: is this a test file?"),
            isDocFile: z.boolean().describe("Heuristic: is this a documentation file?"),
          }),
        )
        .describe("All nodes in the transitive reverse-dependency closure."),
      risk: z
        .object({
          level: z.enum(["low", "medium", "high"]).describe("Composite risk level."),
          directDependents: z.number().describe("Nodes at distance 1."),
          totalAffected: z.number().describe("Total nodes in the closure."),
          affectedTests: z.number().describe("Test files in the closure."),
          affectedDocs: z.number().describe("Documentation files in the closure."),
          fanOutRatio: z.number().describe("Fraction of the graph affected (0–1)."),
        })
        .describe("Risk summary for the change set."),
      durationMs: z.number().describe("Milliseconds taken to compute the result."),
      nextSteps: z.array(z.string()).describe("Suggested next steps."),
      freshness: freshnessField,
      timings: timingsField,
    },
  },
  {
    name: "read_file_range",
    title: "Read file range (version-aware)",
    description:
      "Get exact code. Slow. Only call after a search narrows the target. Typical: 2-5 calls per task. " +
      "Reads a line range of an indexed file from the current working tree, with optional version validation. " +
      'Pass "expectedHash" (a file hash previously returned by CodeAtlas) so the read can detect whether the file ' +
      'changed since that context was generated; on a mismatch it returns the fresh content and "versionMatch": false ' +
      'instead of silently trusting stale line numbers. "padding" (default 5) includes context lines above and below ' +
      "the requested range to protect against small line-number drift.",
    inputSchema: {
      path: boundedString("Path of the indexed file to read."),
      startLine: intRange(1, 1_000_000).describe("First line to return (1-based)."),
      endLine: intRange(1, 1_000_000).describe("Last line to return (1-based)."),
      padding: intRange(0, 1000)
        .optional()
        .describe("Context lines above/below the requested range (default 5)."),
      expectedHash: boundedString(
        "File hash the caller's context was generated against; validates freshness.",
      ).optional(),
    },
    outputSchema: {
      path: z.string().describe("Path of the indexed file read."),
      startLine: z.number().describe("Effective first line returned (after clamping/padding)."),
      endLine: z.number().describe("Effective last line returned (after clamping/padding)."),
      content: z.string().describe("The range content from the current working tree."),
      hash: z.string().describe("SHA-256 of the current on-disk file."),
      versionMatch: z.boolean().describe("False when expectedHash mismatches the current hash."),
      stale: z.boolean().describe("True when the on-disk file differs from the persisted index."),
      padded: z.boolean().describe("True when padding was applied around the requested range."),
      nextSteps: z.array(z.string()).describe("Suggested next steps (empty for atomic tools)."),
      freshness: freshnessField,
      timings: timingsField,
      message: z
        .string()
        .optional()
        .describe("Human-readable note when the version does not match."),
    },
  },
];
