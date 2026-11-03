export { VERSION } from "@prof-bilal/atlas-shared";
export {
  createProofSDK,
  GOAL_RECEIPT_SCHEMA,
  renderGoalCockpit,
  renderGoalReceipt,
  projectGoalCockpit,
  type GoalCockpit,
  type GoalContractDiff,
  type GoalActionCheck,
  type GoalBaselineReport,
  type GoalRegressionEvent,
  type ProofSDK,
  type ProofSDKOptions,
  type ApprovedProofCommand,
  type ApprovedRuntimeProof,
} from "./proof";
export type {
  BeginChangeInput,
  ProofPort,
  ChangeSession,
  ChangeReceipt,
  RepositoryRevision,
  RepositoryArtifact,
  ProofProposal,
  ProofReport,
  ProofLevel,
  ProofStatus,
  ProofDebtItem,
  ProofNode,
  Evidence,
  VerificationAction,
  VerificationResult,
  Requirement,
  Constraint,
  Invariant,
  Claim,
  Assumption,
  Unknown,
  ProofObligation,
  ProofSeverity,
  ProofNodeState,
  ChangeSessionState,
  Blindspot,
  CouplingSignal,
  TemporalProofGraph,
  ProofHistoryEntry,
  InvestigationRule,
  MutationJustification,
} from "@prof-bilal/atlas-core";
export type { FilePath, Result } from "@prof-bilal/atlas-shared";
export { estimateTokens, fail, ok } from "@prof-bilal/atlas-shared";
export type {
  ContextSnapshot,
  PersistedDependency,
  PersistedModule,
  SearchHitKind,
  SearchRequest,
  SearchResult,
  SourceFile,
  Summary,
  SummaryKind,
  SummaryPort,
  Symbol,
} from "@prof-bilal/atlas-core";
export type {
  ConfiguratorPort,
  ConfiguratorRequest,
  ConfigurationChange,
  ConfigurationPlan,
  ConfigurationTarget,
  ConfigurationTargetCheck,
  ConfigurationTargetFailure,
  ConfigurationVerification,
  ConfigureOutcome,
} from "@prof-bilal/atlas-core";
export type {
  ContextPlan,
  PlannerPort,
  PlanStep,
  VerificationStrategy,
} from "@prof-bilal/atlas-core";
export type {
  TaskClassifierPort,
  TaskClassification,
  TaskClassifierEntities,
} from "@prof-bilal/atlas-core";
export {
  Container,
  createProjectContainer,
  type ContainerOptions,
  type ContainerServices,
} from "./container";
export { indexProject } from "./indexing/indexer";
export type { IndexRequest, IndexResult } from "./indexing/indexer";
export { createAtlasCompletion } from "./completion";
export type { AtlasCompletion, AtlasCompletionInput, AtlasSectionStatus } from "./completion";
export { planSetup, runSetup } from "./setup";
export type {
  SetupAvailableSkill,
  SetupCandidate,
  SetupPlan,
} from "./setup";
export { createWardenService } from "./warden";
export type {
  WardenRunPlan,
  WardenRunRequest,
  WardenRunResult,
  WardenService,
  WardenServiceOptions,
  WardenStatus,
} from "./warden";
export type {
  SetupInstallResult,
  SetupOptions,
  SetupProjectProfile,
  SetupRecommendation,
  SetupReport,
} from "./setup";
export { scanProjectOverview } from "./indexing/scan";
export type {
  FileTreeNode,
  ProjectScan,
  ToolDefinition,
  ContextTaskCategory,
} from "@prof-bilal/atlas-core";
export {
  createContextSDK,
  resolveContextConfig,
  expandDependencyClosure,
  type ClosureExpansion,
  type ClosureKind,
  type ClosureOptions,
  type ClosureSnapshot,
  type ContextSDK,
  type ContextSDKOptions,
  type ContextSDKConfig,
  type ContextWriteAPI,
  type DependencyContextAPI,
  type FileContextAPI,
  type ModuleContextAPI,
  type ProjectContextAPI,
  type SearchContextAPI,
  type SummaryContextAPI,
  type SymbolContextAPI,
} from "./context/index";
export {
  TREE_SITTER_CONFIGS,
  createDefaultParserRegistry,
  isGrammarAvailable,
} from "@prof-bilal/atlas-parser";
export { createWatcher } from "./watch/watcher";
export type { Watcher, WatcherOptions } from "./watch/watcher";
export type {
  ContextStatus,
  DependencyContext,
  DependencyDirection,
  DependencyQuery,
  DependencyQueryResult,
  FileContentContext,
  FileContext,
  FreshnessSignal,
  FreshnessState,
  ModuleContext,
  ModuleExplanation,
  ProjectCounts,
  ProjectOverview,
  ProjectOverviewDetail,
  ReadRangeRequest,
  ReadRangeResult,
  RelevantContext,
  SymbolContext,
  SymbolReference,
} from "./context/models";
export {
  ContextError,
  ContextNotFoundError,
  ContextUnavailableError,
  DatabaseError,
  DependencyNotFoundError,
  FileNotFoundError,
  InvalidQueryError,
  SymbolNotFoundError,
} from "./context/errors";
export { ReadRepositories, WriteRepositories } from "./context/repositories";
export {
  createSessionManager,
  type CreateSessionManagerOptions,
} from "./sessions/index";
export type {
  ContextToolSource,
  ToolCallPolicy,
  ToolCallDecision,
} from "./context-tools/index";
export {
  ToolUsingChatAgent,
  SearchMemory,
  CONTEXT_GUIDANCE,
  DEFAULT_PER_TOOL_LIMITS,
  MAX_TOOL_ROUNDS,
  MAX_TOOL_RESULT_CHARS,
  evaluateToolCallPolicy,
} from "./context-tools/index";
export { ProviderChatAgent } from "@prof-bilal/atlas-agents";
export type {
  ChatAgentPort,
  ChatAgentRequest,
  ChatAgentResult,
  ProviderPort,
} from "@prof-bilal/atlas-core";
export {
  createAgentService,
  buildInteractiveArgs,
  createAgentMcpService,
  type CreateAgentMcpServiceOptions,
} from "./agents/index";
export type {
  AgentInfo,
  AgentMcpPort,
  AgentMcpStatus,
  AgentMcpStatusEntry,
  AgentMcpTarget,
  AgentPort,
  AgentRunRequest,
  AgentRunResult,
} from "@prof-bilal/atlas-core";
export type { AgentServiceOptions } from "@prof-bilal/atlas-agents";
export {
  createUsageService,
  type CreateUsageServiceOptions,
} from "./usage/index";
export {
  createMetricsService,
  type CreateMetricsServiceOptions,
} from "./metrics/index";
export { createProviderService, createOllamaService } from "./providers/index";
export type {
  CreateOllamaServiceOptions,
  CreateProviderServiceOptions,
  OllamaConnectRequest,
  OllamaConnectResult,
  OllamaService,
  OllamaStatus,
  ProviderOverview,
} from "./providers/index";
export type { ProviderStatus } from "@prof-bilal/atlas-providers";
export {
  createToolRegistry,
  type CreateToolRegistryOptions,
} from "./toolkit/index";
export {
  createCompatibilityEngine,
  type CreateCompatibilityEngineOptions,
} from "./toolkit/index";
export { createInstaller, type CreateInstallerOptions } from "./toolkit/index";
export {
  createConfigurator,
  type CreateConfiguratorOptions,
} from "./toolkit/index";
export {
  createToolkitSDK,
  type CreateToolkitSDKOptions,
  type CustomToolTemplateOptions,
  type ToolkitDoctorEntry,
  type ToolkitRemoveOutcome,
  type ToolkitSDK,
  type ToolkitUpdateOutcome,
} from "./toolkit/index";
export {
  withUsageTracking,
  trackAgentRun,
  StaticPricingSource,
} from "@prof-bilal/atlas-usage";
export type { TrackingContext, WithUsageTrackingOptions } from "@prof-bilal/atlas-usage";
export {
  UsageError,
  UnknownPriceError,
  UsageLimitExceededError,
} from "@prof-bilal/atlas-usage";
export {
  RegistryError,
  RegistryLoadError,
  RegistrySchemaVersionError,
  RegistryValidationError,
} from "@prof-bilal/atlas-toolkit";
export {
  CompatibilityError,
  compatibilityStateGlyph,
  EnvironmentDetector,
  renderCompatibilityReport,
} from "@prof-bilal/atlas-toolkit";
export { resolveSkillForTask } from "@prof-bilal/atlas-toolkit";
export type { SkillResolution } from "@prof-bilal/atlas-toolkit";
export {
  InstallApprovalDeniedError,
  InstallBlockedError,
  InstallFailedError,
  InstallInvalidRequestError,
  InstallNotCompatibleError,
  InstallProcessError,
  InstallUnsupportedMethodError,
  InstallerError,
} from "@prof-bilal/atlas-toolkit";
export type {
  CompatibilityCheck,
  CompatibilityEvaluationInput,
  CompatibilityPort,
  CompatibilityReport,
  CompatibilityRequirements,
  CompatibilityRuntime,
  CompatibilityState,
} from "@prof-bilal/atlas-core";
export type {
  InstallApproval,
  InstallerPort,
  InstallOutcome,
  InstallPlan,
  InstallPlanCommand,
  InstallRollbackStatus,
  InstallVerificationStatus,
  ToolInstallInstruction,
  ToolInstallRequest,
} from "@prof-bilal/atlas-core";
export type { EnvironmentDetectorOptions } from "@prof-bilal/atlas-toolkit";
export {
  createContextIntegration,
  type AttachInput,
  type BuildPackageInput,
  type BuildSliceRequest,
  type ContextIntegration,
  type ContextIntegrationOptions,
  type LaunchInput,
  type HandoffInput,
  assembleContextPackage,
  type AssembleInput,
  type AssembleOptions,
  applyBudget,
  DEFAULT_CONTEXT_BUDGET,
  denyFilter,
  type DenyFilterResult,
  collectInstructions,
  type ProjectInstruction,
  detectStaleness,
  createBriefingPort,
  type BriefingPort,
  type BriefingRequest,
  type BriefingResponse,
  BRIEFING_PROMPT_TEMPLATE,
  renderBriefingSection,
  renderContextBriefing,
  renderContextExplanation,
  renderContextPackage,
  toContextExplanation,
  SLICE_STRATEGY,
  buildContextSlice,
  projectContextSlice,
  renderContextSlice,
  sliceId,
  sliceItemFenceLanguage,
  toContextSlice,
  type BuildSliceInput,
  type ContextSlice,
  type ContextSliceRepository,
  CONTEXT_SLICE_SCHEMA_VERSION,
  MAX_SLICE_FILE_BYTES,
  SLICES_DIR_NAME,
  contextSlicePaths,
  contextSlicesDir,
  listContextSlices,
  loadContextSlice,
  saveContextSlice,
  validateContextSlice,
  validateContextSliceFile,
  type ContextSliceFile,
  type ContextSlicePaths,
  type ContextSliceSummary,
  ContextAttachUnsupportedError,
  ContextPackageError,
  ContextSliceError,
  ContextSliceValidationError,
  TaskLedgerError,
  TaskLedgerNotFoundError,
  TaskLedgerValidationError,
  DEFAULT_HANDOFF_MAX_TOKENS,
  renderHandoffPrompt,
  renderHandoffSection,
  sanitizeTaskProgress,
  type HandoffRenderOptions,
  MAX_FILES_TOUCHED,
  MAX_TASK_FILE_BYTES,
  MAX_TASK_OUTPUT_CHARS,
  SAFE_TASK_ID,
  TASKS_DIR_NAME,
  TASK_LEDGER_SCHEMA_VERSION,
  boundProgress,
  computeFilesTouched,
  contextTaskPath,
  contextTasksDir,
  createTaskLedgerDocument,
  emptyProgress,
  findTaskLedgerBySessionId,
  listTaskLedgers,
  loadTaskLedger,
  relativeHashes,
  resolveTaskLedger,
  saveTaskLedger,
  taskId,
  validateTaskLedger,
  withTaskProgress,
  withTaskSession,
  type TaskLedger,
  type TaskLedgerSummary,
  type TaskProgress,
  type TaskSessionRecord,
  type BudgetRecord,
  type ContextBriefing,
  type ContextBudget,
  type ContextExplanation,
  type ContextExplanationItem,
  type ContextItemKind,
  type ContextItemSource,
  type ContextPackage,
  type ContextPackageItem,
  type ExclusionRecord,
  type StaleContextSignal,
  type StalenessState,
  extractTaskEntities,
  type TaskEntities,
  createClassifier,
  createPlanner,
  applyPlanAnnotations,
  type ModelAnnotation,
  type PlanAnnotationResult,
  type ContextMode,
  evaluateSufficiency,
  type SufficiencyFailure,
  type SufficiencyInput,
  type SufficiencyResult,
  buildSymbolOutline,
  lineRangeOfSymbol,
  sliceContentByRanges,
  tierPriorityOf,
  TIER_PRIORITY,
  type OutlineSymbol,
  createCritic,
  runChecklist,
  DEFAULT_CRITIC_CONFIG,
  type CriticReview,
} from "./context-integration/index";
export {
  createOrchestrator,
  buildPlan,
  reviewPlan,
  MAX_PLAN_ROLES,
  combineResults,
  detectConflicts,
  renderCombinedReport,
  OrchestratorError,
  PlanValidationError,
  type CreateOrchestratorOptions,
  type Orchestrator,
  type CombinedReport,
  type CombinedSection,
  type RoleConflict,
  type PlanInput,
  type PlanRoleInput,
  type ReviewPlanInput,
  type ReviewProviders,
} from "./orchestrator/index";
export type {
  AgentId,
  Session,
  SessionCreateRequest,
  SessionLaunchRequest,
  SessionOutput,
  SessionPort,
  SessionStatus,
  ContextScope,
  ExecutionMode,
  OrchestrationRun,
  OrchestratorPort,
  RoleDefinition,
  RoleResult,
  RoleStatus,
  RunStatus,
  TaskPlan,
} from "@prof-bilal/atlas-core";
export type {
  MetricsActivity,
  MetricsContextEvent,
  MetricsDay,
  MetricsFileEvent,
  MetricsMcpEvent,
  MetricsPerformance,
  MetricsPort,
  MetricsRepository,
  MetricsScanEvent,
  MetricsSearchEvent,
  MetricsSnapshot,
  MetricsTokenEvent,
  MetricsTokens,
} from "@prof-bilal/atlas-core";
export type {
  Budget,
  BudgetInput,
  BudgetStatus,
  CostRecord,
  GroupedUsageStatistics,
  LatencyStatistics,
  LimitCheck,
  LimitInput,
  MeasuredQuantity,
  ModelPrice,
  PricingSource,
  QuantitySource,
  TokenUsageRecord,
  UsageEventInput,
  UsageLimit,
  UsagePort,
  UsageProjection,
  UsageQuery,
  UsageRecord,
  UsageScope,
  UsageStatistics,
} from "@prof-bilal/atlas-core";
export type {
  FieldProvenance,
  InstallMethod,
  ProvenanceSource,
  ToolDependency,
  ToolField,
  ToolInstallMethodType,
  ToolProvenance,
  ToolRegistryPort,
  ToolRegistryRecord,
  ToolRegistrySource,
  ToolSecurityStatus,
  ToolSecurityStatusValue,
  ToolTier,
  ToolTrustLevel,
} from "@prof-bilal/atlas-core";
export type {
  SecurityAssessment,
  SecurityAssessmentInput,
  SecurityCheck,
  SecurityCheckVerdict,
  SecurityDecision,
  SecurityOverride,
  SecurityPort,
  SecurityRiskLevel,
} from "@prof-bilal/atlas-core";
export {
  InvalidRepositoryPathError,
  SessionError,
  SessionStateError,
  UnknownSessionError,
} from "@prof-bilal/atlas-agents";
export {
  MetricsError,
  MetricsValidationError,
  MetricsSchemaVersionError,
  MetricsPersistenceError,
  METRICS_SCHEMA_VERSION,
  exportJson as exportMetricsJson,
  exportCsv as exportMetricsCsv,
  estimateTokens as estimateMetricTokens,
  calculateSavings,
  createEmptySnapshot,
} from "@prof-bilal/atlas-metrics";
export type {
  ClaimCheck,
  ClaimCheckInput,
  ClaimCheckResult,
  ClaimKind,
  CommandRunResult,
  OutputContractAssertion,
  VerificationReport,
  VerificationVerdict,
  VerifierPort,
  VerifyCommandConfig,
  VerifyConfig,
} from "@prof-bilal/atlas-core";
export type {
  CriticCheckCategory,
  CriticCheckInput,
  CriticCheckItem,
  CriticCheckResult,
  CriticConfig,
  CriticIssue,
  CriticPort,
  CriticVerdict,
  OutputContractCheck,
} from "@prof-bilal/atlas-core";
export { createVerifier, type VerifierServiceDeps } from "./verifier";
export type { WorkPacketContextIntegration } from "./context-integration";
export {
  buildWorkPacket,
  compileWorkPacket,
  renderWorkPacket,
  evaluatePacketPolicy,
} from "./context-integration/work-packet";
export {
  createControlPlane,
  type ControlPlaneOptions,
  type ControlPlane,
  type ControlRunInput,
  type ControlRunResult,
} from "./context-integration/control-plane";
export {
  appendControlEvent,
  emptyControl,
  validateControlRecord,
} from "./context-integration/control-state";
export type {
  ContextRequest,
  EvidenceRef,
  EvidenceRole,
  EvidenceRepresentation,
  WorkPacket,
  TaskState,
  TaskEvent,
  TaskControlRecord,
  PolicyDecision,
  ActionRequest,
  ActionObservation,
  HandoffState,
} from "@prof-bilal/atlas-core";
export {
  loadVerifyConfig,
  VerifyConfigError,
  loadBaseline,
  saveBaseline,
} from "@prof-bilal/atlas-verifier";
export {
  addCustomSkill,
  availableSkills,
  createCustomSkill,
  createSkillService,
  listBuiltinSkills,
  loadBuiltinSkill,
  recommendSkillsForTask,
  resolveSkillInstructions,
  resolveSkillsInstructions,
  validateBuiltinSkill,
  SKILLS_SUBDIR,
  type AddCustomSkillOptions,
  type AvailableSkill,
  type CreateCustomSkillOptions,
  type CreateSkillServiceOptions,
  type CustomSkillWriteResult,
  type ResolveSkillsOptions,
  type ResolvedSkillBlock,
  type SkillRecommendation,
} from "./skills/index";
export type {
  DiscoveredSkill,
  RenderOptions,
  Skill,
  SkillError,
  SkillManifest,
  SkillPort,
  SkillReference,
} from "@prof-bilal/atlas-core";
export {
  createInspectService,
  type CreateInspectServiceOptions,
} from "./inspect/index";
export type {
  HttpProbeResult,
  HttpProbeTarget,
  InspectPort,
} from "@prof-bilal/atlas-core";
export {
  createImpactService,
  type CreateImpactServiceOptions,
  type AffectedNode,
  type ImpactOptions,
  type ImpactPort,
  type ImpactResult,
  type ImpactRiskScore,
  type ImpactSubject,
} from "./impact/index";
