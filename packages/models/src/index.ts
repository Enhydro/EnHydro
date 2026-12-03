// @offgrid/models - cross-platform model catalog + recommendation + download
// orchestration. Replaces a single fixed LLM with a full, multi-kind model
// manager (text, vision, image, voice, transcription; more soon). The actual
// file IO is a platform DownloadBridge (see ./node for desktop/Electron).

export * from "./types";
export {
  CATALOG,
  MODEL_KINDS,
  RECOMMENDATION_TIERS,
  recommendForRam,
  modelsByKind,
  modelSupportsKind,
  isGrounderModel,
} from "./catalog";
export {
  hasVisionProjector,
  deriveKind,
  modelCapabilities,
  modelSizeLabel,
  MODEL_CAPABILITIES,
  type ModelCapability,
  type CapabilitySource
} from "./capabilities";
export {
  REASONING_BUDGET_AUTO,
  REASONING_BUDGET_OPTIONS,
  resolveReasoningBudgetTokens,
  reasoningBudgetPayload,
  thinkingBudgetPayload,
  openRouterReasoningPayload,
  reasoningBudgetLabel,
  thinkingSupportOf,
  thinkingEffortsFor,
  thinkingEffortOf,
  THINKING_EFFORT_HINTS,
  type ThinkingSupport,
  type ThinkingControl,
  type ThinkingEffort,
  type ThinkingEffortLevel,
  modelThinkingOf,
  withModelThinking,
  type ModelThinking,
  type ModelThinkingMap,
} from "./reasoning-budget";
export {
  suggestionMessages,
  cleanSuggestion,
  thoughtOf,
  suggestionAfterThought,
  NEXT_MESSAGE_MAX_TOKENS,
  type NextMessageSurface,
} from "./chat-next-message";
export {
  BUDGET_AUTO,
  isBudgetAuto,
  optionsWithinCeiling,
  clampToCeiling,
  reconcileBudgets,
} from "./budget-limits";
export {
  MIN_MAX_TOOL_CALLS,
  MAX_MAX_TOOL_CALLS,
  DEFAULT_MAX_TOOL_CALLS,
  MAX_TOOL_RESULT_CHARS,
  MIN_TOOL_RESULT_CHARS,
  TOOL_RESULT_CHARS_PER_TOKEN,
  DEFAULT_TOOL_REPLY_RESERVE_TOKENS,
  normalizeMaxToolCalls,
  remainingToolCalls,
  callsWithinToolBudget,
  toolLimitFinalAnswerInstruction,
  toolPromptChars,
  toolResultCharBudget,
  boundToolResult,
  finalResponseFromToolResults,
  resolveToolName,
  unknownToolMessage,
  toolFailureMessage,
  toolCallKey,
  repeatedToolCallDecision,
  repeatedToolCallFinalAnswerInstruction,
  TOOL_RESULT_ELISION_RATIO,
  TOOL_RESULTS_KEPT_VERBATIM,
  MIN_ELIDED_TOOL_RESULT_CHARS,
  elideStaleToolResults,
  parseLenientJson,
  parseToolArguments,
  toolParametersSchema,
  checkToolArguments,
  TOOL_ARGUMENT_REPAIRS,
  toolArgumentsDecision,
} from "./tool-execution-policy";
export type {
  ToolCallOutcome,
  ToolCallRecord,
  RepeatedToolCallDecision,
  ToolLoopMessage,
  ToolArgumentProblem,
  ToolArgumentsDecision,
} from "./tool-execution-policy";
export { promptBreakdown } from "./prompt-breakdown";
export type { PromptBreakdown } from "./prompt-breakdown";
export {
  CONVERSATION_SUMMARY_PREFIX,
  CONVERSATION_SUMMARY_MAX_TOKENS,
  CONVERSATION_SUMMARY_MAX_CHARS,
  estimateTextTokens,
  isConversationSummaryTurn,
  conversationSummaryRequest,
  normalizeConversationSummary,
  conversationSummaryTurn,
} from "./conversation-compaction";
export type { ConversationTurn, ConversationCompactionTokenBudget } from "./conversation-compaction";
export { nextChatFallbackStep } from "./chat-fallback-policy";
export type { ChatFailureKind, ChatFallbackInput, ChatFallbackStep } from "./chat-fallback-policy";
export { ModelDownloader } from "./download";
export { quantFamilyId, quantOptions, collapseQuantizations } from "./quant-family";
export type { CollapsedModel } from "./quant-family";
export {
  OFF_GRID_HF_ORG,
  LEGACY_OFF_GRID_HF_ORG,
  isOffGridHfRepo,
  huggingFaceRepoFor,
} from "./catalog-source";
export {
  searchHuggingFace,
  resolveHuggingFaceModel,
  getModelFiles,
} from "./hf";
export type { HFSearchResult, ModelFileVariant } from "./hf";
export {
  QUANTIZATION_INFO,
  extractQuantization,
  isMMProjFile,
  formatFileSize,
} from "./quant";
export type { QuantInfo } from "./quant";
export {
  determineCredibility,
  CREDIBILITY_LABELS,
  LMSTUDIO_AUTHORS,
  OFFICIAL_MODEL_AUTHORS,
  VERIFIED_QUANTIZERS,
} from "./credibility";
export type { Credibility } from "./credibility";
export * from "./providers";
export * from "./filters";
export {
  supportsMode,
  validateImageGenRequest,
  standardImageModelDefaults,
  imageTaesdFilename,
  effectiveImageParameter,
  resolveImageParameters,
  setImageParameterOverride,
  hasImageParameterOverride,
} from "./imagegen";
export type {
  ImageGenMode,
  ImageGenRequest,
  ImageGenResult,
  ImageGenProvider,
  StandardImageModelDefaults,
  ImageParameterOverride,
  ImageParameterStore,
  EffectiveImageParameters,
} from "./imagegen";
export {
  recommendedImageModelId,
  LIGHT_MODEL_RAM_CEILING_GB,
} from "./recommend-image";
export type { RecommendableModel } from "./recommend-image";
export {
  SIDECAR_TYPES,
  selectEvictionVictim,
  planEviction,
  liveBudgetMB,
  fitsWithoutEviction,
  hasDirtyPressure,
  admissionBudgetMB,
  dirtyHeadroomMB,
  exceedsDirtyCeiling,
  memoryWarningVictims,
  SMALL_DEVICE_MAX_MB,
  freesIdleSpeechForGeneration
} from "./residency-policy";
export type {
  ResidentType,
  Resident,
  IncomingModel,
  EvictionPlan
} from "./residency-policy";
export {
  describeModel,
  modelDisplayName,
  canonicalModelId,
  cleanModelName,
  isRawModelName,
  remoteServerDisplayName,
} from "./model-names";
export type {
  ModelDescription,
  ModelNameSources,
  ModelNameCatalogEntry,
  ModelNameDownloadedEntry,
  ModelNameLocalEntry,
  ModelNameRemoteServer,
} from "./model-names";
export {
  GATEWAY_MODES,
  DEFAULT_GATEWAY_MODE,
  isGatewayMode,
  MIN_TOKENS_PER_SLOT,
  TEAM_TARGET_TOKENS_PER_SLOT,
  LLM_COMPUTE_BUFFER_MB,
  POOL_HEADROOM,
  KV_ELEMENT_BYTES,
  slotCap,
  kvBytesPerToken,
  teamKvTypes,
  teamBatchFlags,
  TEAM_BATCH,
  UNKNOWN_MEMORY_SLOT_CEILING,
  llmSlotPlan,
  llmSlotCount,
  llmParallelFlags,
  LIMITER_RETRY_AFTER_SECONDS,
  REMOTE_TEAM_CONCURRENCY,
  limiterQueueDepth,
  limiterAdmission,
  limiterCanStart,
  chatRequestTokens,
  DEFAULT_REPLY_TOKENS,
  DEFAULT_THINKING_REPLY_TOKENS,
  IMAGE_PROMPT_TOKENS,
  GATEWAY_LOCAL_IDLE_TIMEOUT_MS,
  GATEWAY_REMOTE_IDLE_TIMEOUT_MS,
  TEAM_DRAIN_TIMEOUT_MS,
  TEAM_KEEP_AWAKE_GRACE_MS,
  parseGatewayLaunchOverride,
  MEDIA_WORKER_HEADROOM_MB,
  MEDIA_WORKER_IDLE_MS,
  mayStartMediaWorker,
  SPEECH_WORKER_MB,
  MEDIA_WORKER_RAM_FLOOR_GB,
  mediaWorkerCount,
  gatewayRuntimeTable,
  EMBEDDING_BATCH_MAX,
  EMBEDDING_BATCH_CHARS,
  EMBEDDING_BATCH_WINDOW_MS,
  embeddingBatchSize,
} from "./gateway-concurrency";
export type {
  GatewayMode,
  GatewayLaunchOverride,
  LlmSlotInput,
  LlmSlotPlan,
  SlotPlatform,
  KvShape,
  KvElement,
  LimiterSnapshot,
  LimiterAdmission,
  GatewayRuntime,
  GatewayRuntimeInput,
} from "./gateway-concurrency";
export {
  SPEED_DEVICE_ROWS,
  MTP_DRAFT_TOKENS,
  KV_GB_PER_1K_TOKENS,
  GPU_FIT_MARGIN_GB,
  METAL_WORKING_SET_SHARE,
  fastestKvCache,
  modelFitsGpu,
  spillBatchSize,
  planFastestSettings,
} from "./fastest-settings";
export type {
  SpeedDeviceClass,
  SpeedDeviceRow,
  GpuPlacement,
  SpeedKvCache,
  SpeedSpeculativeMode,
  SpeedMachine,
  SpeedModel,
  SpeedOverrides,
  FastestSettingsInput,
  FastestSettings,
} from "./fastest-settings";
export { MTP_HEADS, mtpHeadForPrimaryFile, mtpHeadForModel } from "./mtp-heads";
export {
  baseModelKey,
  namesUncensored,
  namesDraftOnly,
  namesMtp,
  newerModelFor,
  parseMoeParams,
  trustRank,
} from "./search-rules";
export { isCompanionFile, isDraftModelFile, isImatrixFile, isMtpHeadFile, isSplitGgufPart, splitGgufPartNames, splitGgufModelName, collapseSplitGgufParts, modelIdentityStem, projectorsFor } from "./repo-files";
export type { MtpHeadFile, MtpHeadModelId } from "./mtp-heads";
export {
  MOBILE_BACKEND_ROWS,
  MOBILE_DEVICE_ROWS,
  MOBILE_MTP_DRAFT_TOKENS,
  IPHONE_INFERENCE_THREADS,
  REPACKED_FILE_TYPES,
  classifyMobileDevice,
  androidInferenceThreads,
  mobileUseMmap,
  stateCacheBudgetMb,
  fastestBenchedBackend,
  planMobileFastestSettings,
  prefersQ4_0,
} from "./fastest-settings-mobile";
export type {
  MobileBackend,
  MobileDeviceClass,
  MobileKvCache,
  MobileBackendRow,
  MobileDeviceRow,
  MobileDevice,
  BackendBenchResult,
  MobileSpeedOverrides,
  MobileFastestSettingsInput,
  MobileFastestSettings,
} from "./fastest-settings-mobile";
export {
  catalogFitTier,
  FIT_SOFT_FRAC,
  FIT_CEIL_FRAC,
  DESKTOP_FIT_BUDGET,
  PHONE_FIT_BUDGET,
  IPHONE_FIT_BUDGET,
  phoneFitBudget,
  phoneLoaderShare,
  fitTier,
  fitLevel,
  fitLabel,
  isLoadableOnDevice,
  pickModelsForDevice,
  toPickCandidate,
  pickForMode,
  isKnownMaker,
  desktopImagePicks,
  QWEN_IMAGE_PEAK_GB,
  FLUX3_KLEIN_PEAK_GB,
} from "./model-fit";
export type { FitTier, FitLevel, FitBudget, PickPool, PickCandidate, DevicePicks, PickMode } from "./model-fit";
export {
  REMOTE_CATALOG_SCHEMA_VERSION,
  DESKTOP_CATALOG_URL,
  MOBILE_CATALOG_URL,
  parseCatalogEnvelope,
  loadCachedCatalog,
  refreshRemoteCatalog,
  mergeCatalogEntries,
  diffMergedCatalog,
  parseDesktopModelEntry,
  parseDesktopCatalogSections,
  parseMobileCatalogSections,
  mobileCatalogKey,
} from "./remote-catalog";
export type {
  CatalogFetch,
  CatalogCache,
  RemoteCatalogEnvelope,
  CachedCatalog,
  CatalogRefreshResult,
  MergedCatalogChanges,
  RemoteCatalogSource,
  DesktopCatalogSections,
  MobileCatalogSections,
  MobileTextCatalogModel,
  MobileWhisperCatalogModel,
  MobileCoreMLCatalogRepo,
  MobileLiteRTCatalogEntry,
} from "./remote-catalog";

export * from "./video-generation";
export * from "./video-runtime";
export * from "./video-intent";
export * from "./media-styles";
export * from "./image-intent";
export * from "./video-story";
export * from "./image-engine";
export * from "./transcription-engine";

export * from './backend-policy';

export * from './model-card';

export {
  BOOST_PROMO,
  BOOST_SERVER,
  BOOST_PROMO_I18N_KEYS,
  boostPromoCopy,
  boostPromoLink,
  boostPromoVisible,
  type BoostPromoCopy,
  type BoostPromoDevice,
  type BoostPromoSurface,
} from "./boost-promo";
export {
  DESKTOP_BEYOND_GROUP,
  GUIDE_FIRST_LOOK,
  GUIDE_LINKS,
  GUIDE_STARTERS,
  GUIDE_TOPICS,
  MOBILE_GUIDE_GROUPS,
  guideAnswerBlocks,
  guideAnswerLength,
  guideAnswerReveal,
  guideAnswerParts,
  guideProSummary,
  guideGrounding,
  guideRelevantTopics,
  guideStarterAnswer,
  guideSystemPrompt,
  guideTopicsFor,
  guideTurnsToSend,
  guideTypingMs,
  guideWhereLabel,
  type GuideAnswerBlock,
  type GuideAnswerPart,
  type GuidePick,
  type GuideGet,
  type GuideSurface,
  type GuideTopicFacts,
  type GuideWhere,
} from "./product-guide";
export {
  GUIDE_FLOWS,
  GUIDE_KB_VECTOR_MODEL,
  GUIDE_NOT_SUPPORTED,
  guideFindFlows,
  guideFlowDevices,
  guideFlowAnswer,
  guideFlowAnswerById,
  guideFlowFacts,
  guideFlowOutcome,
  guideBranchFor,
  guideFollowUps,
  guideLastFlowId,
  guideFlowText,
  type GuideAskOptions,
  type GuideFlow,
  type GuideFlowRequirement,
  type GuideFlowMatch,
  type GuideFlowOutcome,
  type GuideFlowPlatform,
  type GuideFlowSurface,
  type GuideNotSupported,
} from "./guide-howto";
export { guideFlowLabels } from "./guide-terms";

export * from "./web-search";

import { BOOST_PROMO_I18N_KEYS as BOOST_KEYS } from "./boost-promo";
import { WEB_SEARCH_I18N_KEYS } from "./web-search";
import { GUIDE_I18N_KEYS } from "./product-guide";
/** Text the apps show from this package's data, for their i18n catalogs. */
export const I18N_KEYS: string[] = [...new Set([...BOOST_KEYS, ...GUIDE_I18N_KEYS, ...WEB_SEARCH_I18N_KEYS])];
