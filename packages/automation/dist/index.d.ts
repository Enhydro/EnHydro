declare const AUTOMATION_TASK_KINDS: readonly ["web_use", "computer_use"];
type AutomationTaskKind = (typeof AUTOMATION_TASK_KINDS)[number];
declare const AUTOMATION_TASK_STATUSES: readonly ["preparing", "running", "waiting_for_user", "paused", "verifying", "completed", "failed", "stopped"];
type AutomationTaskStatus = (typeof AUTOMATION_TASK_STATUSES)[number];
declare const INPUT_OWNERS: readonly ["none", "agent", "user"];
type InputOwner = (typeof INPUT_OWNERS)[number];
declare const HUMAN_REQUIRED_REASONS: readonly ["authentication", "sensitive_input", "payment", "ambiguous_target", "recovery_exhausted", "other"];
type HumanRequiredReason = (typeof HUMAN_REQUIRED_REASONS)[number];
interface HumanRequiredState {
    reason: HumanRequiredReason;
    message: string;
    requestedAt: number;
}
/**
 * A platform adapter must include both values when it starts an input action.
 * Any ownership change increments `epoch`, which invalidates in-flight work.
 */
interface InputLease {
    owner: InputOwner;
    epoch: number;
}
interface AutomationTaskSnapshot {
    taskId: string;
    kind: AutomationTaskKind;
    status: AutomationTaskStatus;
    revision: number;
    inputLease: InputLease;
    /** The current durable plan checkpoint. It survives pause and human handoff. */
    checkpointId?: string;
    humanRequired?: HumanRequiredState;
    /** The agent cannot act until the host supplies a new observation. */
    observationRequired: boolean;
    failure?: string;
    updatedAt: number;
}
type ComputerUseTaskSnapshot = AutomationTaskSnapshot & {
    kind: 'computer_use';
};
type WebUseTaskSnapshot = AutomationTaskSnapshot & {
    kind: 'web_use';
};
type AutomationTaskCommand = {
    type: 'START';
} | {
    type: 'OBSERVATION_READY';
    leaseEpoch: number;
} | {
    type: 'SET_CHECKPOINT';
    checkpointId: string;
} | {
    type: 'PAUSE';
} | {
    type: 'RESUME';
} | {
    type: 'REQUIRE_USER';
    reason: HumanRequiredReason;
    message: string;
} | {
    type: 'TAKE_OVER';
} | {
    type: 'CONTINUE';
} | {
    type: 'BEGIN_VERIFICATION';
} | {
    type: 'COMPLETE';
} | {
    type: 'FAIL';
    message: string;
} | {
    type: 'STOP';
};
type WebUseTaskCommand = AutomationTaskCommand;
interface AutomationTaskEvent {
    type: 'web_use_task_changed' | 'computer_use_task_changed';
    kind: AutomationTaskKind;
    taskId: string;
    revision: number;
    command: AutomationTaskCommand['type'];
    previousStatus: AutomationTaskStatus;
    snapshot: AutomationTaskSnapshot;
    at: number;
}
type ComputerUseTaskEvent = AutomationTaskEvent & {
    type: 'computer_use_task_changed';
    kind: 'computer_use';
    snapshot: ComputerUseTaskSnapshot;
};
type WebUseTaskEvent = AutomationTaskEvent & {
    type: 'web_use_task_changed';
    kind: 'web_use';
    snapshot: WebUseTaskSnapshot;
};
type AutomationTransitionResult = {
    accepted: true;
    snapshot: AutomationTaskSnapshot;
    event: AutomationTaskEvent;
} | {
    accepted: false;
    snapshot: AutomationTaskSnapshot;
    reason: string;
};
type ComputerUseTransitionResult = {
    accepted: true;
    snapshot: ComputerUseTaskSnapshot;
    event: ComputerUseTaskEvent;
} | {
    accepted: false;
    snapshot: ComputerUseTaskSnapshot;
    reason: string;
};
type WebUseTransitionResult = {
    accepted: true;
    snapshot: WebUseTaskSnapshot;
    event: WebUseTaskEvent;
} | {
    accepted: false;
    snapshot: WebUseTaskSnapshot;
    reason: string;
};
interface CreateAutomationTaskInput {
    taskId: string;
    kind: AutomationTaskKind;
    now: number;
    checkpointId?: string;
}
type CreateComputerUseTaskInput = Omit<CreateAutomationTaskInput, 'kind'>;
type CreateWebUseTaskInput = Omit<CreateAutomationTaskInput, 'kind'>;

declare function createAutomationTask(input: CreateAutomationTaskInput): AutomationTaskSnapshot;
declare function createComputerUseTask(input: CreateComputerUseTaskInput): ComputerUseTaskSnapshot;
declare function createWebUseTask(input: CreateWebUseTaskInput): WebUseTaskSnapshot;
/** True only when the caller still owns the current agent input lease. */
declare function canAgentAct(snapshot: AutomationTaskSnapshot, leaseEpoch: number): boolean;
declare function transitionComputerUseTask(snapshot: ComputerUseTaskSnapshot, command: AutomationTaskCommand, now: number): ComputerUseTransitionResult;
declare function transitionWebUseTask(snapshot: WebUseTaskSnapshot, command: AutomationTaskCommand, now: number): WebUseTransitionResult;
declare function transitionAutomationTask(snapshot: AutomationTaskSnapshot, command: AutomationTaskCommand, now: number): AutomationTransitionResult;

/**
 * Stable task states that a persistence or sync adapter can project.
 * Execution details such as preparing and verifying remain internal to the task owner.
 */
declare const AUTOMATION_TASK_READ_STATUSES: readonly ["running", "paused", "waiting", "reconnecting", "done", "failed", "stopped"];
type AutomationTaskReadStatus = (typeof AUTOMATION_TASK_READ_STATUSES)[number];
declare const AUTOMATION_TASK_CONTROL_INTENTS: readonly ["pause", "resume", "stop", "takeover"];
type AutomationTaskControlIntent = (typeof AUTOMATION_TASK_CONTROL_INTENTS)[number];
interface AutomationTaskControlContext {
    status: AutomationTaskReadStatus;
    inputOwner?: InputOwner;
    allowTakeover?: boolean;
}
declare function parseAutomationTaskKind(value: unknown): AutomationTaskKind | undefined;
declare function parseAutomationTaskStatus(value: unknown): AutomationTaskStatus | undefined;
declare function parseAutomationTaskReadStatus(value: unknown): AutomationTaskReadStatus | undefined;
declare function parseInputOwner(value: unknown): InputOwner | undefined;
/** One-way projection from the execution state machine to its portable read model. */
declare function automationTaskReadStatus(status: AutomationTaskStatus): AutomationTaskReadStatus;
declare function isAutomationTaskTerminal(status: AutomationTaskReadStatus): boolean;
declare function allowedAutomationTaskControls(context: AutomationTaskControlContext): readonly AutomationTaskControlIntent[];
declare function automationTaskControlLabel(intent: AutomationTaskControlIntent, context?: Pick<AutomationTaskControlContext, 'status' | 'inputOwner'>): string;
declare function automationTaskStatusLabel(status: AutomationTaskReadStatus): string;
declare function automationTaskKindLabel(kind: AutomationTaskKind): string;
declare function automationTaskKindBadgeLabel(kind: AutomationTaskKind): string;
/** Convert a user intent into the only state-machine command that may own that change. */
declare function automationCommandForControl(intent: AutomationTaskControlIntent, context: Pick<AutomationTaskControlContext, 'status' | 'inputOwner'>): AutomationTaskCommand;

/**
 * The normalized application identity supplied by a platform discovery adapter.
 * `id` is opaque to shared logic (for example, a bundle id or app user model id).
 */
interface ApplicationTargetDescriptor {
    id: string;
    displayName: string;
    aliases?: readonly string[];
    launchable: boolean;
    running: boolean;
    hasVisibleWindow: boolean;
}
type ApplicationTargetSelection = {
    outcome: 'selected';
    target: ApplicationTargetDescriptor;
    match: 'name' | 'alias' | 'id' | 'prefix';
} | {
    outcome: 'not_found';
} | {
    outcome: 'ambiguous';
    candidates: readonly ApplicationTargetDescriptor[];
};
/**
 * Select by verified application identity, never icon color or screen position.
 * Availability breaks ties only after identity matching, so a running wrong app
 * cannot outrank the requested app.
 */
declare function selectApplicationTarget(requestedName: string, candidates: readonly ApplicationTargetDescriptor[]): ApplicationTargetSelection;
/**
 * Resolve an installed application named inside a natural-language task goal.
 * The longest declared name wins (for example, "Visual Studio Code" before
 * "Visual Studio"). The caller can exclude the host application by id.
 */
declare function selectApplicationTargetFromGoal(goal: string, candidates: readonly ApplicationTargetDescriptor[], excludedIds?: readonly string[]): ApplicationTargetSelection;

/** Normalize a free-form engine handoff into the shared product reason. */
declare function classifyHumanRequiredReason(message: string): HumanRequiredReason;

export { AUTOMATION_TASK_CONTROL_INTENTS, AUTOMATION_TASK_KINDS, AUTOMATION_TASK_READ_STATUSES, AUTOMATION_TASK_STATUSES, type ApplicationTargetDescriptor, type ApplicationTargetSelection, type AutomationTaskCommand, type AutomationTaskControlContext, type AutomationTaskControlIntent, type AutomationTaskEvent, type AutomationTaskKind, type AutomationTaskReadStatus, type AutomationTaskSnapshot, type AutomationTaskStatus, type AutomationTransitionResult, type ComputerUseTaskEvent, type ComputerUseTaskSnapshot, type ComputerUseTransitionResult, type CreateAutomationTaskInput, type CreateComputerUseTaskInput, type CreateWebUseTaskInput, HUMAN_REQUIRED_REASONS, type HumanRequiredReason, type HumanRequiredState, INPUT_OWNERS, type InputLease, type InputOwner, type WebUseTaskCommand, type WebUseTaskEvent, type WebUseTaskSnapshot, type WebUseTransitionResult, allowedAutomationTaskControls, automationCommandForControl, automationTaskControlLabel, automationTaskKindBadgeLabel, automationTaskKindLabel, automationTaskReadStatus, automationTaskStatusLabel, canAgentAct, classifyHumanRequiredReason, createAutomationTask, createComputerUseTask, createWebUseTask, isAutomationTaskTerminal, parseAutomationTaskKind, parseAutomationTaskReadStatus, parseAutomationTaskStatus, parseInputOwner, selectApplicationTarget, selectApplicationTargetFromGoal, transitionAutomationTask, transitionComputerUseTask, transitionWebUseTask };
