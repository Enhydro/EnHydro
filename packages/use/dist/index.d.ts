import { z } from 'zod';
import * as xstate from 'xstate';
import { SnapshotFrom, createActor } from 'xstate';

/**
 * The Action contract - the one durable record everything normalizes into.
 *
 * Closed vocabularies on purpose: fewer types means far better accuracy from
 * a small local model (see OGAD ASSISTANT_ARCHITECTURE.md Section 4.2), and a
 * strict schema means a malformed proposal never becomes an Action (fail
 * closed). The model emits an ActionProposal; only the engine mints the full
 * ActionRecord (id, idempotency key, state, audit fields).
 */

declare const ACTION_TYPES: readonly ["message", "email", "calendar", "reminder", "open", "lookup", "file_share", "connector", "web_use", "computer_use"];
type ActionType = (typeof ACTION_TYPES)[number];
declare const WEB_USE_ACTION_TYPE: "web_use";
declare const COMPUTER_USE_ACTION_TYPE: "computer_use";
declare const ACTION_SOURCES: readonly ["reasoning", "chat", "routine", "schedule"];
type ActionSource = (typeof ACTION_SOURCES)[number];
declare const RISK_CLASSES: readonly ["read", "navigate", "mutate", "irreversible"];
type RiskClass = (typeof RISK_CLASSES)[number];
declare const RAILS: readonly ["semantic", "connector", "browser", "accessibility", "vision"];
type Rail = (typeof RAILS)[number];
declare const VERIFICATION_METHODS: readonly ["read_back", "status", "none_fuzzy"];
type VerificationMethod = (typeof VERIFICATION_METHODS)[number];
declare const ACTION_STATES: readonly ["proposed", "rejected", "scheduled", "resolving", "awaiting_approval", "ready", "executing", "verifying", "done", "needs_help"];
type ActionState = (typeof ACTION_STATES)[number];
declare const actionProposalSchema: z.ZodObject<{
    type: z.ZodEnum<{
        message: "message";
        email: "email";
        calendar: "calendar";
        reminder: "reminder";
        open: "open";
        lookup: "lookup";
        file_share: "file_share";
        connector: "connector";
        web_use: "web_use";
        computer_use: "computer_use";
    }>;
    intent: z.ZodString;
    args: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    risk: z.ZodEnum<{
        read: "read";
        navigate: "navigate";
        mutate: "mutate";
        irreversible: "irreversible";
    }>;
    triggerAt: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
type ActionProposal = z.infer<typeof actionProposalSchema>;
/**
 * One entry in the Action's effect journal: which rail an execution attempt
 * ran on and how it ended. Reliability rule 7 (architecture doc): a cross-
 * rail escalation is a re-fire, and this journal is what makes every fire
 * auditable and verification rail-agnostic.
 */
declare const attemptLogEntrySchema: z.ZodObject<{
    rail: z.ZodEnum<{
        connector: "connector";
        semantic: "semantic";
        browser: "browser";
        accessibility: "accessibility";
        vision: "vision";
    }>;
    at: z.ZodNumber;
    outcome: z.ZodEnum<{
        error: "error";
        started: "started";
        ok: "ok";
        timeout: "timeout";
    }>;
    detail: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
type AttemptLogEntry = z.infer<typeof attemptLogEntrySchema>;
/**
 * The durable record the engine persists. The engine, never the model,
 * assigns identity, idempotency, state, and the audit trail.
 */
declare const actionRecordSchema: z.ZodObject<{
    id: z.ZodString;
    source: z.ZodEnum<{
        reasoning: "reasoning";
        chat: "chat";
        routine: "routine";
        schedule: "schedule";
    }>;
    payloadHash: z.ZodString;
    rail: z.ZodOptional<z.ZodEnum<{
        connector: "connector";
        semantic: "semantic";
        browser: "browser";
        accessibility: "accessibility";
        vision: "vision";
    }>>;
    idempotencyKey: z.ZodString;
    attempts: z.ZodNumber;
    attemptLog: z.ZodDefault<z.ZodArray<z.ZodObject<{
        rail: z.ZodEnum<{
            connector: "connector";
            semantic: "semantic";
            browser: "browser";
            accessibility: "accessibility";
            vision: "vision";
        }>;
        at: z.ZodNumber;
        outcome: z.ZodEnum<{
            error: "error";
            started: "started";
            ok: "ok";
            timeout: "timeout";
        }>;
        detail: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    verification: z.ZodOptional<z.ZodEnum<{
        read_back: "read_back";
        status: "status";
        none_fuzzy: "none_fuzzy";
    }>>;
    effectId: z.ZodOptional<z.ZodString>;
    state: z.ZodEnum<{
        proposed: "proposed";
        rejected: "rejected";
        scheduled: "scheduled";
        resolving: "resolving";
        awaiting_approval: "awaiting_approval";
        ready: "ready";
        executing: "executing";
        verifying: "verifying";
        done: "done";
        needs_help: "needs_help";
    }>;
    createdAt: z.ZodNumber;
    updatedAt: z.ZodNumber;
    sourceRef: z.ZodOptional<z.ZodString>;
    type: z.ZodEnum<{
        message: "message";
        email: "email";
        calendar: "calendar";
        reminder: "reminder";
        open: "open";
        lookup: "lookup";
        file_share: "file_share";
        connector: "connector";
        web_use: "web_use";
        computer_use: "computer_use";
    }>;
    intent: z.ZodString;
    args: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    risk: z.ZodEnum<{
        read: "read";
        navigate: "navigate";
        mutate: "mutate";
        irreversible: "irreversible";
    }>;
    triggerAt: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
type ActionRecord = z.infer<typeof actionRecordSchema>;
type ParseResult<T> = {
    ok: true;
    value: T;
} | {
    ok: false;
    error: string;
};
/** Fail-closed parse of a generator emission. No exceptions across the seam. */
declare function parseActionProposal(input: unknown): ParseResult<ActionProposal>;
/** Fail-closed parse of a persisted record (rehydration guard). */
declare function parseActionRecord(input: unknown): ParseResult<ActionRecord>;

interface ActionMachineInput {
    risk: RiskClass;
    /**
     * Whether a failed verify may re-execute. The retry policy (box 5) sets
     * this: reversible actions retry once; irreversible or fuzzy-verified
     * actions never re-fire.
     */
    retryable: boolean;
    /**
     * Approval UX v2: a reversible mutation whose handler can UNDO its effect
     * may run without a human gate - the confirmation plus Undo IS the
     * consent surface. Irreversible actions never auto-run regardless.
     * Defaults to false (absent on old snapshots restores to gating - safe).
     */
    autoRunnable?: boolean;
}
interface ActionMachineContext {
    risk: RiskClass;
    retryable: boolean;
    autoRunnable: boolean;
    /** Verify-failure retries consumed. The policy allows at most maxRetries. */
    attempts: number;
    maxRetries: number;
}
type ActionMachineEvent = {
    type: 'REJECT';
} | {
    type: 'SCHEDULE';
} | {
    type: 'RESOLVE';
} | {
    type: 'RESOLVED';
} | {
    type: 'APPROVE';
} | {
    type: 'EXECUTE';
} | {
    type: 'EXECUTED';
} | {
    type: 'VERIFY_OK';
} | {
    type: 'VERIFY_FAIL';
};
declare const actionMachine: xstate.StateMachine<ActionMachineContext, {
    type: "REJECT";
} | {
    type: "SCHEDULE";
} | {
    type: "RESOLVE";
} | {
    type: "RESOLVED";
} | {
    type: "APPROVE";
} | {
    type: "EXECUTE";
} | {
    type: "EXECUTED";
} | {
    type: "VERIFY_OK";
} | {
    type: "VERIFY_FAIL";
}, Record<string, xstate.AnyActorRef>, {
    src: string;
    logic: xstate.AnyActorLogic;
    id: string | undefined;
}, {
    type: "countAttempt";
    params: xstate.NonReducibleUnknown;
}, {
    type: "needsGate";
    params: unknown;
} | {
    type: "canRetry";
    params: unknown;
}, string, "proposed" | "rejected" | "scheduled" | "resolving" | "awaiting_approval" | "ready" | "executing" | "verifying" | "done" | "needs_help", string, ActionMachineInput, xstate.NonReducibleUnknown, xstate.ResolveTypegenMeta<xstate.TypegenDisabled, {
    type: "REJECT";
} | {
    type: "SCHEDULE";
} | {
    type: "RESOLVE";
} | {
    type: "RESOLVED";
} | {
    type: "APPROVE";
} | {
    type: "EXECUTE";
} | {
    type: "EXECUTED";
} | {
    type: "VERIFY_OK";
} | {
    type: "VERIFY_FAIL";
}, {
    src: string;
    logic: xstate.AnyActorLogic;
    id: string | undefined;
}, {
    type: "countAttempt";
    params: xstate.NonReducibleUnknown;
}, {
    type: "needsGate";
    params: unknown;
} | {
    type: "canRetry";
    params: unknown;
}, string, string>>;
type ActionMachineSnapshot = SnapshotFrom<typeof actionMachine>;
/**
 * Start (or resume) an action actor. Pass the persisted snapshot to resume
 * after a crash - the actor continues from exactly the persisted state.
 */
declare function createActionActor(input: ActionMachineInput, persistedSnapshot?: unknown): ReturnType<typeof createActor<typeof actionMachine>>;

/**
 * The durable queue - the goqite/sqliteq pattern on the host's SQLite.
 *
 * SQS-style semantics: enqueue (deduped by idempotency key), receive (an
 * atomic lease with a visibility timeout), extend (for long work), complete,
 * release. A message whose lease expires becomes deliverable again, so a
 * crashed worker never strands work; a held lease blocks a second worker, so
 * two workers never run the same message.
 *
 * Platform-free: the queue owns its SQL but talks through the tiny SqlDriver
 * interface below. Desktop injects better-sqlite3; mobile injects its own
 * SQLite. Atomicity comes from single-statement UPDATE ... RETURNING, so the
 * driver needs no transaction API.
 */
interface SqlDriver {
    run(sql: string, params?: unknown[]): Promise<{
        changes: number;
    }>;
    get<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | undefined>;
    all<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
}
interface QueueMessage {
    id: string;
    idempotencyKey: string;
    /** Opaque to the queue - the engine stores the ActionRecord JSON here. */
    body: string;
    /** Delivery attempts consumed (incremented on each successful receive). */
    attempts: number;
    /** Epoch ms until which the current lease holds; null when not leased. */
    leasedUntil: number | null;
    /** Epoch ms before which the message is not deliverable; null = run now. */
    triggerAt: number | null;
    createdAt: number;
    updatedAt: number;
}
interface DurableQueueOptions {
    /** How long a received message stays invisible to other workers. Default 30s. */
    visibilityMs?: number;
    /** Injectable clock, so tests advance time instead of sleeping. */
    now?: () => number;
}
declare class DurableQueue {
    private readonly db;
    private readonly visibilityMs;
    private readonly now;
    constructor(db: SqlDriver, options?: DurableQueueOptions);
    /** Idempotent; hosts call it once at startup. */
    migrate(): Promise<void>;
    /**
     * Enqueue once. A duplicate idempotency key is a no-op that reports
     * `enqueued: false` - the exactly-once guarantee starts here.
     */
    enqueue(message: {
        id: string;
        idempotencyKey: string;
        body: string;
        triggerAt?: number;
    }): Promise<{
        enqueued: boolean;
    }>;
    /**
     * Atomically lease the oldest eligible message: not leased (or lease
     * expired), and past its trigger time. Returns undefined when nothing is
     * due - including while another worker holds a live lease.
     */
    receive(): Promise<QueueMessage | undefined>;
    /** Push the lease out for long-running work (the auto-extend loop calls this). */
    extend(id: string): Promise<boolean>;
    /** Persist an updated body (the engine checkpoints record + snapshot here). */
    update(id: string, body: string): Promise<boolean>;
    /** The message is done - remove it. */
    complete(id: string): Promise<boolean>;
    /**
     * Clear every lease. For single-worker hosts at startup: leases held by a
     * previous (crashed or quit) process are provably stale because only one
     * worker ever runs, so waiting out their visibility window is pure delay.
     */
    releaseAll(): Promise<number>;
    /** Give the lease back early so the message is immediately deliverable again. */
    release(id: string): Promise<boolean>;
    /** Queue depth (all messages, leased or not) - for health surfaces. */
    size(): Promise<number>;
}

/**
 * The retry policy - who may re-fire, and how an attempt is classified.
 *
 * Decision 8.1 (architecture doc): reversible actions retry once WITH a real
 * verify; anything that cannot be safely re-fired is single-attempt behind
 * the gate, so a wrong verify can never double-fire. Two things forbid a
 * retry: the action is irreversible (a send, a payment), or its handler
 * cannot actually verify absence (none_fuzzy) - retrying on a guess is how
 * double-sends happen.
 *
 * Deliberately not cockatiel/p-retry: those hide re-fires inside a promise
 * wrapper, but the state machine owns the retry loop so every re-fire is a
 * recorded transition (executing -> verifying -> executing) in the audit
 * trail. The policy here only decides; the machine acts.
 */

interface RetryPolicyInput {
    risk: RiskClass;
    verification: VerificationMethod;
}
interface RetryDecision {
    /** Feeds the machine's `retryable` input. */
    retryable: boolean;
    /** Total executions allowed: 2 for retry-once, 1 for never-refire. */
    maxAttempts: 1 | 2;
    /** Why - surfaced in the audit trail and in needs_help. */
    reason: string;
}
declare function retryDecision(input: RetryPolicyInput): RetryDecision;
type AttemptOutcome<T> = {
    kind: 'ok';
    value: T;
} | {
    kind: 'error';
    error: unknown;
} | {
    kind: 'timeout';
};
/**
 * Run ONE attempt, bounded in time. A hung rail must not hold the queue
 * lease forever - a timeout is a classified outcome, never an unhandled
 * rejection. This runs a single attempt by design; the machine decides
 * whether another one is allowed.
 */
declare function runAttempt<T>(attempt: () => Promise<T>, options?: {
    timeoutMs?: number;
}): Promise<AttemptOutcome<T>>;

/** JSON with recursively sorted object keys, so hashing is order-invariant. */
declare function canonicalJson(value: unknown): string;
/** The payload the gate binds: what runs, not the bookkeeping around it. */
interface Payload {
    type: string;
    intent: string;
    args: Record<string, unknown>;
    triggerAt?: number;
}
declare function computePayloadHash(payload: Payload): string;
/** True when the record's stored hash matches its own current content. */
declare function verifyPayloadBinding(record: ActionRecord): boolean;
type GateDecision = {
    kind: 'approve';
} | {
    kind: 'edit';
    args: Record<string, unknown>;
} | {
    kind: 'reject';
    reason?: string;
};
interface GateRequest {
    action: ActionRecord;
}
/** The host renders the approval card and returns the human's decision. */
type GateCallback = (request: GateRequest) => Promise<GateDecision>;
type GateOutcome = {
    outcome: 'approved';
    record: ActionRecord;
} | {
    outcome: 'edited';
    record: ActionRecord;
} | {
    outcome: 'rejected';
    reason?: string;
};
/**
 * Run one gate round, enforcing the binding on both sides:
 * - a record whose content no longer matches its hash is rejected unshown
 *   (something tampered between propose and gate);
 * - an approval is checked again against the same hash;
 * - an edit re-binds (new args, new hash) and reports 'edited' so the engine
 *   gates the edited record again.
 */
declare function gateAction(record: ActionRecord, gate: GateCallback): Promise<GateOutcome>;

/**
 * The DeviceController - the port between the brain and the rails.
 *
 * Ports-and-adapters (architecture doc, Section 6): the engine only ever
 * calls this interface; each platform implements it by dispatching to its
 * rails (semantic / connector / browser / accessibility / vision). The engine's router
 * picks the rail; the controller executes on it. Nothing above this line
 * may branch on a concrete platform or rail implementation.
 */

interface ExecuteResult {
    ok: boolean;
    /** Human-readable outcome detail, surfaced in the audit trail. */
    detail?: string;
    /** The created effect's id in the target (an event/reminder id) - stamped
     *  onto the record so undo and audit can point at the real thing. */
    effectId?: string;
}
interface DeviceController {
    /** Run the action on the given rail. One attempt; the machine owns retries. */
    execute(action: ActionRecord, rail: Rail): Promise<ExecuteResult>;
}

/**
 * The action-handler registry - the curated set of typed action handlers.
 *
 * The assistant is not a general "call any tool" agent (architecture doc,
 * Section 5): each action type registers ONE handler declaring its rail, its
 * default risk, and how it verifies. Adding a capability = registering a
 * handler; callers depend on the registry, never on a concrete handler, so
 * a new handler needs zero caller changes.
 *
 * Registration fails closed on incoherent declarations: a handler that
 * claims a real verification method must implement verify(); a fuzzy one
 * must not pretend to.
 */

interface ActionHandler {
    type: ActionType;
    /** Optional longer bound for rails that supervise an interactive task. */
    attemptTimeoutMs?: number;
    /** The cheapest reliable rail for this type - the router's first choice. */
    rail: Rail;
    /** Used when a proposal understates risk; the stricter of the two wins. */
    defaultRisk: RiskClass;
    verification: VerificationMethod;
    /**
     * read_back / status handlers implement this: did the effect actually
     * happen? none_fuzzy handlers must omit it - pretending to verify is how
     * double-fires happen.
     */
    verify?: (action: ActionRecord) => Promise<boolean>;
    /**
     * Reversibility as a capability, not a flag: a handler that can DELETE
     * its created effect (by the record's effectId) is reversible, and that
     * is what earns a mutation auto-run under Approval UX v2. Never declared
     * on send-like handlers - an outbound message cannot be unsent.
     */
    undo?: (action: ActionRecord) => Promise<{
        ok: boolean;
        detail?: string;
    }>;
}
declare class HandlerRegistry {
    private readonly handlers;
    /** Fails closed: duplicates and incoherent verification declarations refuse. */
    register(handler: ActionHandler): void;
    /** Undefined for an unknown type - the engine refuses, never guesses. */
    get(type: string): ActionHandler | undefined;
    has(type: string): boolean;
    /** The declared rail for a type; undefined when no handler exists. */
    route(type: string): Rail | undefined;
    types(): ActionType[];
}

/**
 * The engine facade - propose() and the worker that drains the queue.
 *
 * The whole tenet in one file: the model (or any generator) only ever
 * proposes; this loop guarantees. A proposal is validated fail-closed,
 * minted into a durable ActionRecord, and enqueued exactly once. The worker
 * walks each record through the machine - resolve, gate, execute, verify -
 * checkpointing (record + machine snapshot) into the queue body at every
 * step, so a crash resumes exactly where it stopped.
 *
 * The no-double-fire discipline, concretely:
 * - every execution is journaled 'started' BEFORE the rail fires (write-
 *   ahead), so a crash mid-execute is detectable on resume;
 * - on resume over an orphaned 'started', the engine never blind re-fires:
 *   a verifiable handler verifies first (effect present -> done, absent ->
 *   the retry policy decides); a fuzzy handler goes to needs_help;
 * - a cross-rail escalation would be a re-fire and is governed by the same
 *   policy (reliability rule 7) - in R1 the router is the handler's declared
 *   rail, so there is exactly one rail per type.
 */

interface EngineHost {
    driver: SqlDriver;
    gate: GateCallback;
    device: DeviceController;
    registry: HandlerRegistry;
    now?: () => number;
    newId?: () => string;
    /** One execution attempt's time budget (a hung rail must not hold the lease). */
    attemptTimeoutMs?: number;
    visibilityMs?: number;
}
type ProposeOutcome = {
    accepted: true;
    id: string;
    deduped: boolean;
} | {
    accepted: false;
    reason: string;
};
type TickOutcome = {
    id: string;
    outcome: 'done' | 'rejected' | 'needs_help';
    record: ActionRecord;
} | {
    id: string;
    outcome: 'edited';
    record: ActionRecord;
} | {
    id: string;
    outcome: 'poisoned';
    error: string;
};
/** The stricter of two risk classes wins (a proposal cannot understate risk). */
declare function stricterRisk(a: RiskClass, b: RiskClass): RiskClass;
declare class UseEngine {
    private readonly host;
    readonly queue: DurableQueue;
    private readonly now;
    private readonly newId;
    private readonly attemptTimeoutMs;
    constructor(host: EngineHost);
    init(): Promise<void>;
    /**
     * Validate fail-closed, mint the durable record, enqueue exactly once.
     * A duplicate of the same payload dedups (idempotency key defaults to
     * type + payload hash); an invalid or unknown proposal never becomes an
     * Action.
     */
    propose(input: unknown, meta: {
        source: ActionSource;
        sourceRef?: string;
        idempotencyKey?: string;
    }): Promise<ProposeOutcome>;
    /**
     * Process ONE due message to completion or parking. Returns undefined when
     * nothing is due. Deterministic single-worker drain - the Electron main
     * process calls this in a loop; tests call it step by step.
     */
    tick(): Promise<TickOutcome | undefined>;
    /** Reverse a done action through its handler's undo capability. */
    undo(record: ActionRecord): Promise<UndoOutcome>;
}
/** Undo a completed action's effect through its handler's declared
 *  capability. Refuses when the handler has none or nothing was created -
 *  never guesses at how to reverse something. */
type UndoOutcome = {
    ok: boolean;
    detail?: string;
};

/**
 * Request text for the planner, actor and evaluator models, exactly as OGAD
 * docs/MODEL_CONTRACT.md defines it. A port of OGAD scripts/action-data/contract.mjs, which
 * builds the training rows: the trained models depend on byte-identical requests, so a change
 * here must be made there too (the tests compare both on fixed inputs).
 */
/** One plan step: what to achieve, and a condition the evaluator can see on screen. */
interface AgentPlanStep {
    readonly title: string;
    readonly check: string;
}
/** Where the screenshot goes in an actor or evaluator request. */
declare const AGENT_IMAGE_MARKER = "<image>";
/** Drop wrapper and URL lines. Refs and indentation of everything else stay as they are. */
declare function compactSnapshot(snapshot: string): string;
/**
 * A link or button whose name repeats on the page reads with its row: `link "Select · AA180 07:15
 * 09:55 Nonstop"`. Six flights each with a bare "Select" left the 2B actor picking by position; it
 * booked AA184 (lands 22:45) while the plan named AA180 (25 Nov, r18 on v4). The models' view only:
 * the harness reads the page as it is.
 */
declare function labelRepeats(lines: string[]): string[];
/**
 * The snapshot the models see: compacted, then cut to the limit if still too long. The cut keeps
 * the page header, lines about the current plan step, lines about the goal (with neighbours),
 * then controls the actor can act on, then other text, in page order.
 */
declare function boundedSnapshot(snapshot: string, goal?: string, focus?: string): string;
type AgentCheck = {
    readonly kind: 'field';
    readonly role: string;
    readonly name: string;
    readonly section: string | null;
    readonly value: string;
} | {
    readonly kind: 'checked';
    readonly name: string;
    readonly section: string | null;
    readonly checked: boolean;
} | {
    readonly kind: 'text';
    readonly text: string;
} | {
    readonly kind: 'url';
    readonly part: string;
} | {
    readonly kind: 'heading';
    readonly name: string;
};
/** A plan step's check, in the forms the planner writes. Null when code cannot test it. */
declare function parseCheck(check: string | null | undefined): AgentCheck | null;
interface SnapshotLine {
    readonly index: number;
    readonly indent: number;
    readonly role?: string;
    readonly name?: string;
    readonly flags?: string;
    readonly ref?: string;
    readonly text: string;
}
declare function parsedLines(snapshot: string): SnapshotLine[];
/** Lines inside the region or group named `section`, or all lines. */
declare function scope(lines: readonly SnapshotLine[], section: string | null): readonly SnapshotLine[];
declare function fieldValue(line: SnapshotLine): string;
/** true / false, or null when the check cannot be tested from the snapshot. */
/**
 * A free-text check read as a typed one where the page makes it exact: a dropdown it names, with one
 * of that dropdown's options ("To field shows Amsterdam" -> combobox "To" = Amsterdam (AMS)), or a
 * radio or checkbox it names as chosen ("Seat 10C is selected" -> checkbox-like radio "10C" checked).
 * The plan model writes checks in words; the page can still decide them (25 Nov: every seat, bag and
 * search step "?" and judged by the evaluator alone). Null when nothing on the page fits exactly once.
 */
declare function groundCheck(check: string | null | undefined, snapshot: string): string | null;
/** The check as the page can test it: typed as written, or grounded on the page (groundCheck). */
declare function typedCheck(check: string | null | undefined, snapshot: string): string | null | undefined;
declare function evaluateCheck(check: string | null | undefined, snapshot: string): boolean | null;
/**
 * The CHECKS block: one mark per plan step. ✓ met, ✗ not met, ? cannot be tested.
 * done: steps the harness's ledger recorded as done. A done step stays ✓ on later pages, where its
 * text, address or heading is gone; only a field or checkbox seen with the wrong value shows ✗.
 */
declare function checkLines(plan: readonly AgentPlanStep[], snapshot: string, done?: ReadonlySet<number>): string;
/**
 * The action for a step whose target is exactly one control, so the harness can act without the
 * actor. Null when the target is missing, ambiguous, disabled, or the step is already done.
 */
declare function obviousAction(step: AgentPlanStep | undefined, snapshot: string): string | null;
/**
 * A step that sends to an email address, on a page that is not the mail site: the one known mail
 * site's link in the "Your sites" bar. The 2B actor on the airline's trip page pressed "Add one
 * checked bag" five times for "Send the booking reference to travel@" (25 Nov, run 7).
 */
declare function mailSiteLink(step: AgentPlanStep | undefined, snapshot: string, url?: string): string | null;
/** The "Your sites" bar's one mail link, when the page is not on that mail site; null otherwise. */
declare function mailBarLink(snapshot: string, url?: string): string | null;
/**
 * The mail list's message about a thing: the row whose text shares the most of its words (two at
 * least, more than any other row). "Renew vehicle registration" -> "Your vehicle registration expires soon".
 */
declare function subjectMessageLink(words: readonly string[], snapshot: string): string | null;
/** `[x] 1 Title` lines. `current` is the 1-based number of the current step. */
declare function planLines(plan: readonly AgentPlanStep[], current: number, withChecks?: boolean): string;
declare function pastLines(past: readonly string[], count?: number): string;
/** PAST lines for chosen entries (0-based indices into past), in run order with their own numbers. */
declare function pickedPastLines(past: readonly string[], picked: readonly number[]): string;
interface PlannerRequestInput {
    readonly goal: string;
    readonly snapshot: string;
    /** Steps already done, on a re-plan. */
    readonly done?: readonly AgentPlanStep[];
    /** The evaluator's reason for the re-plan. */
    readonly reason?: string;
}
declare function plannerRequest({ goal, snapshot, done, reason }: PlannerRequestInput): string;
declare function plannerResponse(plan: readonly AgentPlanStep[], firstNumber?: number): string;
interface ActorRequestInput {
    readonly goal: string;
    readonly plan: readonly AgentPlanStep[];
    readonly current: number;
    /** Every action so far as `<action> -> <result>`, oldest first. */
    readonly past: readonly string[];
    readonly snapshot: string;
    /** The AX block as given (for example the full page for the ranked view), instead of the 18k cut. */
    readonly ax?: string;
    /** The PAST block as given (the ranked history), instead of the newest entries. */
    readonly history?: string;
}
declare function actorRequest({ goal, plan, current, past, snapshot, ax, history }: ActorRequestInput): string;
interface EvaluatorRequestInput extends ActorRequestInput {
    /** The newest `<action> -> <result>`, `task started`, or `user took over -> <what>`. */
    readonly last: string;
    /** Steps the harness's ledger recorded as done (1-based), for CHECKS. */
    readonly done?: ReadonlySet<number>;
}
declare function evaluatorRequest({ goal, plan, current, past, last, snapshot, ax, history, done }: EvaluatorRequestInput): string;
/**
 * System instructions for a general model (for example a large open model) that was not trained
 * on this contract. The fine-tuned models get the bare request, as in training; a general model
 * gets these first, so its reply has the same shape. They restate docs/MODEL_CONTRACT.md.
 */
declare const AGENT_ROLE_INSTRUCTIONS: {
    readonly planner: string;
    readonly actor: string;
    readonly evaluator: string;
    readonly answerer: string;
};
/** The answer request's task line (OGAD scripts/action-data/contract.mjs ANSWER_TASK). */
declare const AGENT_ANSWER_TASK = "TASK: write the complete answer to the goal from this page.";
/**
 * The answer request: once the evaluator says the task is done, the planner (text-only, the
 * stronger writer) reads the final page and writes the complete answer. The reply is the answer
 * text alone.
 */
declare function answerRequest({ goal, snapshot }: {
    goal: string;
    snapshot: string;
}): string;
/**
 * Whether the page changed in a way that matters: a dialog, alert, menu, listbox, tooltip or
 * status line appeared or went, an element's expanded / checked / selected / pressed state
 * changed, or three or more other lines changed.
 */
declare function pageChanged(before: string, after: string): boolean;
/** A short key for the page state: the same key twice means the agent is back on the same page. */
declare function pageStateKey(snapshot: string, url?: string, scrollY?: number): string;
/**
 * Why an answer to a question is not backed by the page, or null when it is. Only questions are
 * checked: the result of a write ("Created the task …") need not be on the final page.
 */
declare function answerNotBacked(goal: string, answer: string, snapshot: string): string | null;
/**
 * A request split at the image marker: the text before, the image, the text after. The first
 * marker only: page text in the snapshot (after the image) may contain the same characters.
 */
declare function splitAtImage(request: string): {
    before: string;
    after: string;
};
/** The person a mail step writes to by name, without an address: "Email Marco the totals" -> "Marco". */
declare function mailPerson(title: string): string | null;
/**
 * The person whose message a step reads: "Open Dana Fox's email …", "Read the mail from Dana". The step
 * opens their own message on the mail list; a menu link opened another one (26 Nov, crm_from_email Flash).
 */
declare function messageFrom(title: string): string | null;
/**
 * A person's address from what a page or the run shows: a link with their name to mailto:, "Name <address>",
 * or an address that starts with their first name. Never a guess (26 Nov, ads_weekly_report: "Email Marco …";
 * his address was on his own mail only, as the From link's mailto:).
 */
declare function addressFor(name: string, text: string): string | null;
/** On a mail list: the link of the newest message from that person (its row starts with their name). */
/**
 * A snapshot with YAML quoting taken off its lines: a name with a colon ("Dana Fox Today 13:21") comes as
 * `- 'row "Dana Fox Today 13:21 …"':`, and line patterns that expect `- row "` missed it (26 Nov,
 * crm_from_email run e: 28 rows, Dana's not found).
 */
declare function unquoteLines(snapshot: string): string;
declare function personMessageLink(name: string, snapshot: string): string | null;
/**
 * The thing a part names by description, as words: "make the breach scare urgent and mine" -> breach,
 * scare. Null when the part names no "the …" thing, or asks for a new one.
 */
declare function partThing(part: string): string[] | null;
/** How many of the thing's words a text shows. */
declare function thingScore(stems: readonly string[], text: string): number;
/**
 * The page's list of records: table rows that each link to their own page one level below this page
 * ("/helpdesk" -> "/helpdesk/T-881"). Three or more, else none.
 */
declare function recordRows(snapshot: string, url?: string): {
    text: string;
    href: string;
}[];
/**
 * The values a part asks for that a dropdown on the page offers but does not show chosen: "close the
 * sorted one" with Status still "Open" -> ["Closed"]. A site's "updated" notice is not proof the asked
 * value was set (26 Nov, helpdesk_triage run d: "T-884 updated." after a priority change, never closed).
 */
declare function askedValuesUnset(part: string, snapshot: string): string[];
/** The harness's moves for the asked values not chosen: select(<dropdown>, "<option>"). */
declare function askedValueMoves(part: string, snapshot: string): string[];
/** The form's own save button after a field ("Update ticket"), skipping the fields between; never one that loses data. */
declare function saveAfter(ref: string, snapshot: string): string | null;
/** Each table row's text: its name, or its cells' text when it has none. */
declare function listRows(snapshot: string): string[];
/**
 * A select-all over a list that mixes the task's things with others: "Select all" in an inbox of 28
 * picked every mail for "archive the newsletters" (26 Nov, inbox_newsletters run a). Null when every
 * row shown is the thing (the list was narrowed first) or the task names no thing.
 */
declare function mixedSelectAll(control: string, thing: readonly string[] | null, snapshot: string): string | null;
/**
 * Before a bulk action on "all the X", a list that mixes X with other rows is narrowed with the page's
 * own search: type the thing, then press Enter. SAM looped on the selection menu and twice sent the
 * whole inbox to Junk for "archive all the newsletters" (26 Nov, inbox_newsletters runs b, c).
 * Null when the list holds only the thing, or the page has no search field.
 */
declare function narrowList(texts: readonly string[], snapshot: string): string | null;
/**
 * A "select all …" step is not done while no row of the list shows as selected: the evaluator passed
 * "Select all newsletter emails" once the search ran, with nothing selected, and the archive step
 * then opened mails one by one (26 Nov, inbox_newsletters run d).
 */
declare function selectionMissing(title: string, snapshot: string): boolean;
/** Each row of the list on the page, with its text and whether it shows as selected. */
declare function rowStates(snapshot: string): {
    text: string;
    selected: boolean;
}[];
/**
 * "Archive all the X" / "Move all the X to F" once the list shows only X: select every row with the
 * list's own select-all (opening its Select menu first), then move them with an Archive button, or
 * the "Move to" menu's folder (opening More first). SAM clicked rows one by one and never found the
 * move, which sits under More (26 Nov, inbox_newsletters runs d, e).
 */
declare function bulkMove(texts: readonly string[], snapshot: string): {
    action: string;
    last: boolean;
    thing: readonly string[];
} | null;
/**
 * An answer part on its record with nothing written yet: pick the canned answer (a dropdown labelled
 * canned, template, saved or quick reply) whose words fit the part, else the customer's request (the
 * sentence with "please" or a question). SAM typed into the dropdown and echoed the customer's own
 * message, and the answer part was set aside (26 Nov, helpdesk_triage ratchet r8, r8b).
 */
declare function cannedPick(part: string, snapshot: string): string | null;
/**
 * The thing the task's opening fact is about, with its state: "My Paris flight was cancelled" ->
 * paris, flight, cancelled. When a part's own words fit several records, this picks the one the task
 * is about: SAM opened the confirmed Lisbon-Paris trip, not the cancelled one (27 Nov, flight_cancelled
 * ratchet r9).
 */
declare function subjectThing(task: string): string[] | null;
/**
 * "Remind every client whose invoice is more than a week overdue": the list rows past the part's
 * threshold, read from each row's own "Overdue 35 days" / "12 days late". Null when the part is not
 * "every/each/all … more than N days|weeks"; [] when no row on this page is past it. SAM could not plan
 * a step per row and sent no reminder (27 Nov, invoice_chasing runs a-c).
 */
declare function dueRows(part: string, snapshot: string, url: string): {
    text: string;
    href: string;
    days: number;
}[] | null;
/** The record page's button for the part's action: a button sharing a word stem with the part ("Remind" -> "Email reminder"). */
declare function partButton(part: string, snapshot: string): string | null;
/** The sum of the one money amount each text shows ("$2,400.00"), or null when any shows none or several. */
declare function moneyTotal(texts: readonly string[]): string | null;
/**
 * An order or purchase part with something in the cart walks the site's own checkout: place the order
 * where the page offers it, else go to checkout, else open the cart. SAM added the right monitor to the
 * cart and stopped there (27 Nov, monitor_for_lena run a).
 */
declare function checkoutMove(snapshot: string): string | null;
/** The requirements a request states: size, least rating, price ceiling, and how to choose among fits. */
declare function requirements(text: string): {
    inch?: number;
    minRating?: number;
    maxPrice?: number;
    below?: boolean;
    choose?: 'price' | 'rating';
} | null;
/**
 * The one item card on the page that meets the request ("27-inch, at least 4.5 stars, under $200, best
 * value"): each item link with its price and rating read from the lines under it. SAM typed 500 as the
 * price cap and never chose a monitor (27 Nov, monitor_for_lena run b).
 */
declare function requirementPick(text: string, snapshot: string): {
    action: string;
    name: string;
} | null;
/** The "Your sites" bar's link to the site with this title, or null. */
declare function siteBarLink(title: string, snapshot: string): string | null;
/**
 * A message whose body has no words of its own: empty, or only the quoted message it answers. SAM sent
 * Lena her own request back with nothing added (27 Nov, monitor_for_lena run d).
 */
declare function bodyEmpty(snapshot: string): boolean;
/**
 * A home page that is only a menu: its main part holds links and headings and nothing else. The paths
 * it links to (same site, not sign-out), in page order. A work app's home listed "Store admin", "CRM",
 * "Helpdesk"… and none of the task's words, so the site finder scored it 0 and the run worked in the
 * shop instead of the store admin one link on (27 Nov, restock_out_of_stock Flash run). Empty for a
 * page with content of its own.
 */
declare function hubLinks(snapshot: string): string[];
/**
 * A step that says to go to one of the user's sites ("Navigate to Sandbox bank", "Go to the bank"):
 * that site's link in the "Your sites" bar, when the page is not already on it. SAM's own plan said
 * "Navigate to Sandbox bank" and it clicked inside the invoice mail until the part was set aside
 * (27 Nov, pay_supplier_invoice run a). Null when no one site is named.
 */
declare function siteStepLink(step: string, snapshot: string, url?: string): string | null;
/**
 * The one site title (of `titles`) a "go to a site" step names ("Open Sandbox shop", "Go to the shop"),
 * or null. The same reading as siteStepLink, without a page.
 */
declare function siteStepTitle(step: string, titles: readonly string[]): string | null;
/**
 * The user's site a part names by its kind ("Pay the invoice from my bank" -> "Sandbox bank"): that site's
 * link in the "Your sites" bar, when it is not the page's own site. One such site only.
 */
declare function partSiteLink(part: string, snapshot: string, url?: string): string | null;
/**
 * "Order the ingredients for X that are not already in my Pantry file": what to buy (X), the list's
 * own noun ("ingredients") and the file or list that rules items out ("Pantry"). Null for any other ask,
 * including "…that are already in my Pantry file": without "not", the file is what to buy, not what to skip.
 */
declare function listBuyAsk(task: string): {
    thing: string;
    noun: string;
    exclude: string;
} | null;
/**
 * The items of the first list after the first line that mentions word (a heading "Ingredients", a file's
 * title "Pantry (already at home)"): each list item's own text or its paragraph's.
 */
declare function listAfter(snapshot: string, word: string): string[];
/** Items of want that have no match in have (same words, either way round, letter case aside). */
declare function listMinus(want: readonly string[], have: readonly string[]): string[];
/** The page's search box: a searchbox, or a textbox named or labelled Search. */
declare function searchField(snapshot: string): string | null;
/** The result link for an item: a link holding every word of it ("Coconut milk" -> "Coconut Milk 400ml"); the shortest. */
declare function itemLink(item: string, snapshot: string): string | null;
/** A file's row in a file list, opened: the row's View or Open button, else a link or button named for the file. */
declare function fileOpen(name: string, snapshot: string): string | null;

/**
 * Parsers for the three models' replies (OGAD docs/ACTION_VOCABULARY.md and
 * docs/MODEL_CONTRACT.md): the actor's one-line action, the evaluator's verdict, and the
 * planner's plan lines. Every parser returns a result instead of throwing, so the loop can tell
 * the model what was wrong.
 */

/**
 * A model's reply as the parsers read it. The models are trained with a `<think>` prefix, so the
 * tags are removed. The actor and the evaluator answer in one line: their first non-empty line.
 * The planner's lines are all kept.
 */
declare function agentReplyText(reply: string, role: 'planner' | 'actor' | 'evaluator'): string;
type AgentTarget = {
    readonly kind: 'ref';
    readonly ref: string;
}
/** A 0–1000 grid point on each axis. */
 | {
    readonly kind: 'point';
    readonly x: number;
    readonly y: number;
}
/** Visible text the harness resolves to an element. */
 | {
    readonly kind: 'text';
    readonly text: string;
};
type AgentValue = AgentTarget | {
    readonly kind: 'string';
    readonly value: string;
} | {
    readonly kind: 'int';
    readonly value: number;
} | {
    readonly kind: 'key';
    readonly value: string;
};
interface AgentAction {
    readonly name: string;
    readonly args: readonly AgentValue[];
    /** The model's line, trimmed: what PAST shows. */
    readonly line: string;
}
type Parsed<T> = {
    readonly ok: true;
    readonly value: T;
} | {
    readonly ok: false;
    readonly error: string;
};
/** The `[ref=…]` names in a snapshot. YAML-quoted lines (`- 'checkbox "a: b" [ref=e1]'`) too. */
declare function snapshotRefs(snapshot: string): Set<string>;
/**
 * The actor's reply as one action. With a snapshot, a ref that is not in it is rejected
 * (`stale_ref e42`), as ACTION_VOCABULARY.md requires.
 */
declare function parseAgentAction(reply: string, snapshot?: string): Parsed<AgentAction>;
type AgentVerdict = 
/** On track; plan step `step` (1-based) is the current step. */
{
    readonly kind: 'continue';
    readonly step: number;
} | {
    readonly kind: 'success' | 'fail' | 'replan' | 'takeover';
    readonly text: string;
};
/** The evaluator's one-line verdict. `planLength` bounds `continue(n)`. */
declare function parseAgentVerdict(reply: string, planLength: number): Parsed<AgentVerdict>;
/** The planner's `N title | check: condition` lines. Numbering starts at `firstNumber`. */
declare function parseAgentPlan(reply: string, firstNumber?: number): Parsed<AgentPlanStep[]>;

/** Scores each unit (one per AX line) for the query: higher is more relevant. */
type PageLineScorer = (query: string, units: readonly string[]) => Promise<readonly number[]>;
/**
 * The full page in the request format: the compact snapshot with no length cut, with the 18k cut's
 * note first when the page is longer than that cut (as the training rows had it).
 */
declare function fullPageAx(snapshot: string): string;
/**
 * The request with its AX block cut to the ranked view. `request` carries the full page as AX
 * (fullPageAx). Two stages keep a long page fast: BM25 picks the top candidates, plus every input,
 * icon-only control and [active] line; only those go to the scorer.
 */
declare function rankedPageView(request: string, scorer: PageLineScorer, { budget, candidates }?: {
    budget?: number;
    candidates?: number;
}): Promise<string>;

/**
 * The planner / actor / evaluator loop from OGAD docs/MODEL_CONTRACT.md, platform-free. The
 * host gives the ports: how to observe the screen, call each model, run an action, and hand
 * control to the user. The loop owns the order of calls, the plan marks, PAST and LAST.
 *
 *   planner → plan
 *   evaluator(task started)
 *   repeat: continue(n) → actor → run → evaluator(after)
 *           success / fail → end;  replan → planner, then actor;  takeover → user, then evaluator
 *   the user can take over at any time → evaluator runs on the new screen
 *   a step with exactly one target control (obviousAction) → the harness acts, not the actor;
 *     when that step's check is then met (and it is not the last step) → next step, no evaluator
 *
 * Nested planning (input.nested, off by default), done by the harness alone: the models see only
 * v0 requests. When a step of a plan with more than one step becomes current, it runs as its own
 * level of this loop: the planner plans it as a GOAL, and its own actor and evaluator work it. That
 * GOAL is plain text: the step, its check, the task it is part of, and the facts earlier steps
 * found ("Known: ..."). A sub-level's success text becomes such a fact and the parent's evaluator
 * judges next; a failure re-plans the parent. Each step is expanded once; every level shares one
 * action budget. levels counts the task as 1 (default 2: the task and its steps).
 *
 * Guards (the harness, not the models):
 *   success → the answer model (when the host has one) writes the answer from the final page; an
 *     answer to a question must be backed by the page, else the loop goes on ("not done yet");
 *     after 3 such rejections the task stops as not done, never as a false success
 *   an action that already failed is not run again: the actor is asked once more, then re-plan
 *   the same action on the same page state twice, or 3 actions with no change → re-plan
 *   at most 4 re-plans from the evaluator and loops, then the task stops
 *   the ledger (agent-ledger.ts): continue(n) moves one step at a time; a jump needs the skipped
 *     steps' checks met, a move back needs the step's check unmet; done steps stay ✓ in CHECKS
 *   the gate: a submit-like action waits while a field of its form is empty or not as planned; the
 *     actor reads which in PAST (twice for the same gaps, then it runs)
 *   historyView: PAST is the run's entries the ranker picks for the current step, not the last 10
 */

/** Hidden from the models: no step count or limit is in any request. */
declare const AGENT_MAX_ACTIONS = 500;
/**
 * Thrown by a model port when the user takes control during the call: the reply would be about
 * a screen that is gone. The loop goes back to the user check and the evaluator.
 */
declare class AgentInterrupted extends Error {
    constructor();
}
interface AgentObservation<Image> {
    readonly snapshot: string;
    readonly image: Image;
    /** The page address and scroll position, for the page-state guards. */
    readonly url?: string;
    readonly scrollY?: number;
}
interface AgentActionOutcome {
    readonly isError: boolean;
    /** The action waited and gave up: `timeout <what>` instead of `error <reason>`. */
    readonly timeout?: boolean;
    readonly text: string;
    /** The host saw the page react (navigation, new or removed elements, a dialog, a scroll...).
     *  Without it the loop compares the snapshots before and after. */
    readonly changed?: boolean;
    /** What the host saw change, for the logs: "dialog 'Sign up' opened". */
    readonly reaction?: string;
}
type AgentLoopEvent = 
/** depth is set inside a sub-goal (1 = a sub-goal of the task). */
{
    readonly type: 'plan';
    readonly plan: readonly AgentPlanStep[];
    readonly current: number;
    readonly depth?: number;
}
/** A sub-goal starts (no result) or ends (with its result). */
 | {
    readonly type: 'subgoal';
    readonly depth: number;
    readonly goal: string;
    readonly result?: AgentLoopResult;
} | {
    readonly type: 'verdict';
    readonly verdict: AgentVerdict;
} | {
    readonly type: 'acting';
    readonly action: AgentAction;
    readonly byHarness: boolean;
} | {
    readonly type: 'acted';
    readonly entry: string;
} | {
    readonly type: 'user';
    readonly entry: string;
}
/** A harness guard acted: a re-plan, a blocked repeat, a rejected success. */
 | {
    readonly type: 'guard';
    readonly text: string;
}
/**
 * What the run is doing while no plan or action shows yet: reading the page, finding the user's
 * thing, planning (Mac 26 Nov: the first plan can take a while and the task "looks and feels stuck").
 */
 | {
    readonly type: 'progress';
    readonly text: string;
    readonly depth?: number;
};
interface AgentLoopPorts<Image> {
    observe(): Promise<AgentObservation<Image>>;
    /** sample: answer with some randomness (a re-plan that keeps coming back the same). */
    planner(request: string, options?: {
        readonly sample?: boolean;
    }): Promise<string>;
    actor(request: string, image: Image): Promise<string>;
    evaluator(request: string, image: Image): Promise<string>;
    /** Writes the answer from the final page after a success verdict (contract answerRequest).
     *  Without it the evaluator's success text is the answer. */
    answerer?(request: string): Promise<string>;
    /** The ranked page view (agent-page-view.ts) for these models: their AX is the full page cut to
     *  the lines that matter for the current step, scored by the host's ranker. */
    /** Top level only: a success claimed before the plan's last step is sent back once to be checked
     *  (25 Nov: "Message sent to Lena" claimed with the shop, bank and email steps not done). */
    readonly confirmEarlySuccess?: boolean;
    pageView?: {
        readonly roles: readonly ('actor' | 'evaluator')[];
        readonly score: PageLineScorer;
        readonly budget?: number;
    };
    /** The ranked history (agent-ledger.ts rankedHistory) for these models: PAST is the entries of the
     *  whole run the scorer ranks highest for the goal and the current step, plus the newest. */
    historyView?: {
        readonly roles: readonly ('actor' | 'evaluator')[];
        readonly score: PageLineScorer;
    };
    /** Run one parsed action on the page the snapshot came from. */
    execute(action: AgentAction, snapshot: string): Promise<AgentActionOutcome>;
    /** Pause and give the user control; resolves with what the user said when they hand back. */
    handOff(why: string): Promise<string>;
    /**
     * Whether the user took control since the last call. Waits while the user holds control;
     * resolves with what the user said, or null when the user did not take over.
     */
    userTookOver(): Promise<string | null>;
    onEvent?(event: AgentLoopEvent): void;
}
interface AgentLoopInput {
    readonly goal: string;
    readonly maxActions?: number;
    /** Nested planning by the harness: each step gets its own plan. levels counts the task as 1 (default 2). */
    readonly nested?: {
        readonly levels?: number;
    };
}
interface AgentLoopResult {
    /** success and fail come from the evaluator; stopped is the harness ending the task. */
    readonly outcome: 'success' | 'fail' | 'stopped';
    readonly summary: string;
    readonly actions: number;
    readonly handoffs: number;
}
declare function runAgentLoop<Image>(input: AgentLoopInput, ports: AgentLoopPorts<Image>): Promise<AgentLoopResult>;
/**
 * The parts the task asks for, in its own order: each sentence that asks for something, split where a
 * new action starts. Sentences that only give context ("The offsite is on Saturday 12 December.") and
 * a trailing source note ("(Sam's email; …)") are not parts. Empty when no sentence asks for anything.
 */
declare function taskParts(goal: string): string[];
/** The user's sites from the goal's facts (`your accounts: Sandbox work (offgrid-work.test); ...`). */
declare function accountSites(goal: string): {
    title: string;
    host: string;
}[];
/** The task's own words (not filler), as the site finder compares them. Short words count: the work
 *  app's menu says "Ads" (26 Nov, ads_weekly_report: 4+ letter stems missed it, every site scored 0). */
declare function taskStems(goal: string): string[];
/** How many of the task's words a page shows, as whole words. */
declare function siteScore(stems: readonly string[], snapshot: string): number;
/**
 * A table's repeated controls named by their row: every contact row had the same "Add note", "Add",
 * "Save" and "Merge into", and the actor clicked another row's "Merge into" (26 Nov, crm_from_email run
 * j). A control whose name shows in two or more rows reads `textbox "Add note — Dana Fox"`; refs stay.
 */
declare function rowNamedControls(snapshot: string): string;
/**
 * The page as the actor is offered it: without the controls it may not use. A button that loses or
 * merges data the task does not ask for, and a control whose action was refused on this page, are left
 * out with their sub-lines: refused and asked again on the same view, the actor named the same "Merge
 * into" thirty times (26 Nov, crm_from_email run o).
 */
declare function withoutControls(snapshot: string, refused: ReadonlySet<string>, asked: string): string;
/** The user's site a step opens ("Open Sandbox work"), from the task's account list; null otherwise. */
declare function siteOfStep(title: string, goal: string): {
    title: string;
    host: string;
} | null;
/** The user's site a step is done on ("Record the quote in the CRM (on Sandbox work)"); null otherwise. */
declare function siteStepIsOn(title: string, goal: string): {
    title: string;
    host: string;
} | null;
/** The apps a part's things live in, as words a site's own links show ("calendar"). */
declare function thingHomes(part: string): string[];
/** Whether a page has a link or button named for an app ("Calendar"), whole word. */
declare function linksTo(home: string, snapshot: string): boolean;
/** A task part without its trailing condition ("… that fits my calendar", "… which is cheapest"). */
declare function jobWords(part: string): string;
/** The places a task names for its things: "in the CRM", "on my calendar" -> CRM, calendar. */
declare function taskPlaces(goal: string): string[];
/** Whether a site's own page (not the "Your sites" bar) shows a word, whole. */
declare function siteShows(word: string, snapshot: string): boolean;
/**
 * The page's one short menu link that names the step's own thing ("Ads" for "pause the live ad campaign"),
 * as a click; null when none, when two tie, or when the page is that link already. The actor went to
 * made-up addresses on other sites instead of the work app's own "Ads" link (26 Nov, ads_weekly_report).
 */
declare function menuPick(step: string, snapshot: string, url: string | undefined, siteWords?: readonly string[]): string | null;
/**
 * A part whose objects are two or more of the user's sites, one part per site with the same verb: "Update
 * the shop and the bank" was one step, and its sub-goal bounced between the two sites' links until a loop
 * rule passed it as done (26 Nov, change_of_address run a).
 */
declare function perSiteParts(part: string, sites: readonly {
    title: string;
    host: string;
}[]): string[];
/** The task's own statements: its sentences that ask for nothing ("I moved to 18 Canal Street, …"). */
declare function taskStatements(goal: string): string[];
/**
 * A step about the user's own details (an address, a phone number) on a site's page: the page's one
 * account link ("Account", "Your details", "Profile"), where sites keep them. The actor clicked the
 * bank's site link again and again on its own home page (26 Nov, change_of_address run b).
 */
declare function accountLink(task: string, snapshot: string, url: string | undefined): string | null;
/** A text field whose name shares a word with the task ("Delivery address" for "the new address"). */
declare function fieldNamed(task: string, snapshot: string): boolean;
/** The words that name the user's sites ("shop", "bank"), from the goal's accounts. */
declare function siteTitleWords(goal: string): string[];
/** Does the task name one of the sites itself ("on the airline", "offgrid-air.test")? Then it says where. */
declare function namesSite(goal: string, sites: readonly {
    title: string;
    host: string;
}[]): boolean;
/** The task's parts that no plan step mentions, as steps. */
declare function missingParts(goal: string, plan: readonly AgentPlanStep[]): AgentPlanStep[];
/**
 * The top level's checklist: the planner's plan when it covers the task, with any part it left out
 * added before the send. A plan that leaves out the task's main (first) part, is a single step, or
 * misses half the parts is not the task's plan; the task's own parts are, each then planned as a
 * sub-goal (26 Nov, r20p on Sam's flight: "Open Sandbox airline" alone, padded with sentence pieces,
 * no booking step, 2 of 3 runs).
 */
declare function topChecklist(goal: string, plan: readonly AgentPlanStep[]): AgentPlanStep[];
/** The lines of what the run read that name a record's reference, oldest first. */
declare function refLines(text: string): string[];
/** The person whose thing the task acts on: "Record Dana's chair quote" -> Dana. Not "my", not a site. */
declare function personThing(goal: string): string | null;
/**
 * The user's own thing the task acts on, as it already exists: "My Paris flight was cancelled",
 * "cancel my gym subscription". Null for one still to make ("book my flight to Paris"). The planner
 * saw only the inbox, searched for a new flight and booked it, the cancelled one never opened
 * (26 Nov, flight_cancelled run 1).
 */
declare function ownRecord(goal: string): string | null;
/** The page is on the user's mail site: a "Your sites" link named for mail points at this page's host. */
declare function onMailSite(snapshot: string, url: string | undefined): boolean;
/**
 * An action that changes the record rather than finds it: a choice made or a button pressed (not a
 * link, not a search). A look-first level that reaches one has found the record's own page; the
 * change itself is the parent plan's step (26 Nov, flight_cancelled run 6: the look level rebooked
 * the flight, was judged not done on "My trips", and the parent plan never knew the rebook had run).
 */
declare function changesRecord(action: {
    name: string;
    args: readonly {
        kind: string;
        ref?: string;
    }[];
}, snapshot: string): boolean;
/**
 * On the mail site, the user's site that sent the mail: the "Your sites" link whose host is the
 * domain of an address on the page (no-reply@offgrid-air.test -> the airline). The site that writes
 * about a record is the one that manages it (26 Nov, flight_cancelled run 7: the look level clicked
 * inside the email, which has no link, until it gave up). One such site only; null otherwise.
 */
declare function senderSite(snapshot: string, url: string | undefined): string | null;
/**
 * The page a sub-goal is planned on, as the planner sees it: the user's sites bar and the page's
 * heading only, when no word of the sub-goal is on the page. A plan made from an unrelated form went
 * back into that form (26 Nov, flight_cancelled run 12: "Move the client meeting" planned on the
 * claims page as "Dismiss the type spinbutton", "Make a new claim"). The whole page otherwise.
 */
declare function planningView(goal: string, snapshot: string): string;
/** The action clicked the button or link a "Click X" / "Press X" step names. */
declare function clickedNamed(title: string, line: string, snapshot: string): boolean;
/**
 * The action on the control its note names, when the ref the actor wrote is a named control that
 * shares no word with the note and one other control matches the note well. Null otherwise.
 */
declare function noteTarget(line: string, snapshot: string): string | null;
/**
 * A stale ref's fix: the same element number under another frame prefix when exactly one exists
 * (f2e113 after the page reloaded as f3), else the one control whose name shares the most words
 * (two at least, and more than any other) with the actor's note after `#`. Null when unsure.
 */
declare function staleRefFix(line: string, snapshot: string): string | null;

/**
 * Bookkeeping the harness owns, so the small models only make choices:
 *
 *   ledger   which plan steps are done. The evaluator's continue(n) moves the plan one step at a
 *            time; a jump over a step needs that step's check met on the page, and a move back
 *            needs proof the step came undone. Done steps stay ✓ in CHECKS on later pages.
 *   gate     a submit-like action (Submit, Save, Send, Pay, Next, Enter in a field) does not run
 *            while a field in its form is empty, left on a default the goal names, or not set to
 *            the value the plan asks for. The actor is told which fields, in PAST.
 *   history  PAST is the entries of the whole run that matter for the current step, picked by a
 *            ranker, plus the newest ones; not only the last 10.
 */

interface LedgerMove {
    /** The current step after the move. */
    readonly current: number;
    /** Why the move differs from what the evaluator asked, for the guard log. */
    readonly note?: string;
}
/**
 * Where continue(asked) may move the plan. done is updated in place.
 * - asked = current: stay.
 * - asked > current: the current step is done (the evaluator vouches for it) unless its field or
 *   checkbox is seen with the wrong value; each further step is passed unless its check is seen
 *   unmet, or it sends something and was not done.
 * - asked < current: only when that step's check is seen unmet now; steps from there are undone.
 */
declare function ledgerMove(plan: readonly AgentPlanStep[], current: number, asked: number, snapshot: string, done: Set<number>): LedgerMove;
/** A plan step whose work is sending something: done only after a real send. */
declare const SEND_STEP: RegExp;
/**
 * A field that names the record a form acts on (booking reference, order number, PNR): empty, the
 * form acts on nothing. A site seldom marks it required, it just answers "not found" (26 Nov,
 * flight_cancelled run 5: Claims opened by URL, the reference blank, the claim never filed).
 */
/** A box that asks for an identifier: "Plate number", "Account ID", "Member code". */
declare const IDENTIFIER: RegExp;
/**
 * select(ref,"London") on a dropdown whose options read "London (LON)": the one option the value
 * names, as a rewritten line; null when the value is already an option, or names none or several.
 * A dropdown takes exact option text, so the short name timed out five times (25 Nov).
 */
declare function selectOption(line: string, snapshot: string): string | null;
/**
 * Why a submit-like action must wait: the fields of its form that are empty though required or
 * named in the goal, still on a value the goal does not name, or not the value a plan step sets.
 * Empty when the action is not submit-like or the form is complete.
 */
/**
 * What the task requires, written once from the first plan and never changed by a re-plan: the form
 * values the task or its source names (a plan step may say where a value goes, never invent one),
 * and whether something must be sent. Every level reads these, not its own plan (25 Nov: a re-plan
 * wrote "Set Sort to Price", then "Departure time", and the gate held every search for each).
 */
interface TaskFacts {
    readonly checks: readonly string[];
    readonly send: boolean;
    /** The task's own sentence asking for the send, when it has one: the step a plan without it gets. */
    readonly sendAsk?: string;
}
/**
 * A plan step's date is the task's: the task names one date and the step another, so the step takes
 * the task's (25 Nov, run 10: "Search ... on 25 November 2026", today's date from the Known line,
 * for an 11 December flight; the whole run searched the wrong day). The "Known: today is" part of the
 * task is not a date the task asks for.
 */
declare function taskDates(plan: readonly AgentPlanStep[], task: string): AgentPlanStep[];
/** The sentence of a task that asks to send something to someone (an address or a named desk). */
declare function sendAsk(task: string): string | undefined;
declare function taskFacts(task: string, plan: readonly AgentPlanStep[], seen?: string): TaskFacts;
declare function submitGaps(action: AgentAction, snapshot: string, task: string, facts: readonly string[], seen?: string, key?: string): string[];
/**
 * The span of time the task asks for ("renew the registration for a year" -> 12 months), or null. The
 * run picked "6 months" on a renewal the task said was for a year, and paid it (27 Nov, ratchet r16).
 */
declare function taskSpan(task: string): string | null;
/**
 * The dropdown the form gate would hold a submit for, set by the harness: a form whose dropdown shows
 * an option the task does not name, while the task names another of its options. The gate held
 * Search on "To is Lisbon, the goal says Amsterdam" turn after turn, and the run refilled the form
 * field by field for two minutes (27 Nov, offsite_flight run a). One select at a time; null when none.
 */
declare function comboFix(snapshot: string, task: string): string | null;
/**
 * What is still open on the page now: the gaps of the first form whose submit button shows any.
 * Every turn, not only at submit: the models see the gap before they press anything (25 Nov:
 * the seat and bag clicked back and forth, the run only ever told "state changed").
 */
declare function openGaps(snapshot: string, task: string, facts: readonly string[], seen?: string, key?: string): string[];
/**
 * The page's own words for a word the step and the task share: the sentence where the site explains
 * it ("A and F are window seats, C and D are aisle"). The model compares the value against the
 * site's definition; the harness needs no rule about seats, fares or stops (25 Nov: "aisle" booked
 * as 10A, the definition on the page never in view). Null when no such sentence is on the page.
 */
declare function pageDefinition(step: string, task: string, snapshot: string): string | null;
/** Status facts the page changed: "Seat was 11C, now not chosen". At most a few. */
declare function factChanges(before: string, after: string): string[];
/** What an action changed on the controls, not the new text around them; at most a few. */
declare function stateChanges(before: string, after: string): string[];
/**
 * The PAST block from the whole run: the newest entries, and the older entries the ranker scores
 * highest for the goal and the current step, up to size in all, in run order with their numbers.
 * units: each entry as the ranker reads it (refs named: `click button "Save" -> ok`).
 */
declare function rankedHistory(past: readonly string[], units: readonly string[], query: string, score: PageLineScorer, size?: number): Promise<string>;
/** A page line as a fact: no ref, cursor or active marks, no leading dash; empty when it says nothing. */
declare function factText(line: string): string;
/** The facts on after that were not on before: what an action showed (all of it for the first page). */
declare function pageFacts(before: string, after: string): string[];
/** What a run has seen and been told, for the ranker to recall: page facts, user words, step results. */
declare class RunMemory {
    private readonly items;
    private readonly known;
    add(facts: readonly string[]): void;
    /** Everything remembered, as one text: the pages the run read, for values the task points at. */
    get text(): string;
    get size(): number;
    /** The k items the scorer ranks highest for query, leaving out what the current page shows. */
    recall(query: string, score: PageLineScorer, k: number, visible?: string): Promise<string[]>;
}
/**
 * A sub-goal's own steps: those no later step of the plans above it covers. A step is covered when
 * all its words, or two of them, are in a later step. The "Filter results" sub-goal planned "Add one
 * checked bag" and "Select aisle seat 10C", picked a flight before the 13:00 filter held and booked
 * one landing 15:25 (26 Nov, run 18).
 */
declare function ownSteps<T extends {
    readonly title: string;
}>(plan: readonly T[], later: readonly string[]): T[];
/**
 * What a result row breaks of the task's own time and stop limits: "landing/arriving before 13:00"
 * against the row's last time, "departing/leaving after 08:00" against its first, "nonstop/direct"
 * against "1 stop". Rows list departure before arrival. The 2B actor booked a flight landing 22:45
 * for "landing before 13:00" (26 Nov, run 19).
 */
declare function rowBreaks(task: string, row: string): string[];
/** The text of the row, list item or card holding the clicked control, or '' when none. */
declare function rowOf(snapshot: string, ref: string): string;
/**
 * "Add one checked bag" against the page's "Checked bags: 0": false while the page counts fewer,
 * true when it counts enough, null when the page shows no such count. The evaluator said "one
 * checked bag added" over a trip page reading "Checked bags: 0" (26 Nov, run 20).
 */
declare function countMet(title: string, snapshot: string): boolean | null;
/**
 * The page says the step's thing is still empty: "Add one checked bag" over "Checked bags: 0",
 * "Pick an aisle seat" over "Seat: not chosen". The evaluator called the seat sub-goal done over a
 * trip page reading "Seat: not chosen" (26 Nov, run 24).
 */
declare function stepUnset(title: string, snapshot: string): boolean;
/**
 * Seat codes the page's own legend rules in for the task's word: "A and F are window seats, C and
 * D are aisle" with "pick an aisle seat" -> C, D. Null when the page has no such legend for a word
 * of the task.
 */
declare function legendLetters(task: string, snapshot: string): Set<string> | null;
/** Why picking this control breaks the task's conditions: its row's limits or the page's legend. */
declare function optionBreaks(task: string, snapshot: string, ref: string): string[];
/**
 * The page as the actor sees it: rows that break the task's limits and seats the page's legend
 * rules out are left out, so a wrong one cannot be picked. Nothing is left out when no option
 * would remain. The actor booked a flight landing 22:45 and a middle seat (26 Nov, runs 19, 27).
 */
declare function fitView(snapshot: string, task: string): string;
/**
 * A step that only narrows results by the task's own conditions ("Filter results to nonstop flights
 * landing before 13:00") is met once a result row that fits them is on the page: picking it is the
 * next step's work. Such a step had no control on the airline and took 23 loops over runs 14-27.
 */
declare function conditionStepMet(title: string, task: string, snapshot: string): boolean;
/**
 * A seat group with none checked, where the page's legend names the task's kind: the first seat of
 * that kind. Any aisle seat is an aisle seat. The actor pressed "Confirm seat" 486 times, never a
 * seat (26 Nov, run 30).
 */
declare function legendPick(task: string, snapshot: string): string | null;
/**
 * A dropdown of timed options ("AA471 · 09:15–14:30 · 1 stop") showing one the task's own rule does
 * not pick: the option it does, as a select. A rebook form opened on the 1-stop flight, the task said
 * "the earliest nonstop" (26 Nov, flight_cancelled run 1).
 */
declare function timedPick(task: string, snapshot: string): string | null;
/** Why pressing this button sends a timed dropdown above it that the task's rule does not pick. */
declare function timedBreaks(task: string, snapshot: string, ref: string): string[];
/**
 * The click that brings the user's own thing ("My Paris flight", which "was cancelled") into view:
 * the one row that names it best (its words, its state), else the site's own list of such things
 * ("My trips", "Orders"). Null when the page has neither. The look-first step searched for flights
 * instead and never opened My trips (26 Nov, flight_cancelled run 2).
 */
/**
 * The button that commits a choice just made: after a dropdown pick, the one submit button of that
 * dropdown's own form, when the form has no gaps. A pick changes nothing until its form is sent
 * (26 Nov, flight_cancelled run 8: AA472 chosen, "Rebook free of charge" never pressed, the run went
 * on to "Make a claim"). Not a search, filter or sort: those are the model's to run. Null otherwise.
 */
/**
 * The site's own word that a change went through: a line new on the page after a submit that
 * reports it done ("Claim CL-49367 received", "Booking QRT456 rebooked on AA472") and shares a word
 * with the goal. Sub-goals whose check only named a form or a selection ran on after the change
 * (26 Nov, flight_cancelled run 10: the claim filed, then "Priya" typed into the blank form again
 * and again). Not an error line. Null when there is none.
 */
declare function doneNotice(before: string, after: string, goal: string): string | null;
/**
 * A record's own key, from its page: the last part of the address when it mixes letters and digits
 * (/trips/QRT456), else such a word in the page's first heading ("Booking QRT456"). Null when none.
 */
declare function recordKeyOf(snapshot: string, url: string | undefined): string | null;
declare function formCommit(chosenRef: string, snapshot: string, task: string, facts: readonly string[]): string | null;
/**
 * The button a typed field is sent with: the first button after it, at its own level, before the next
 * field. In a table cell holding three small forms (a note box and "Add", a company box and "Save", a
 * list and "Merge into") the actor typed the note and pressed "Merge into" (26 Nov, crm_from_email run n).
 * Null when that button does not commit (or loses data), or the field is a search box.
 */
declare function fieldCommit(typedRef: string, snapshot: string): string | null;
declare function recordLink(record: string, task: string, snapshot: string): string | null;
/** A table in a page snapshot: its header names and, per row, its cells and its buttons. */
declare function snapshotTables(snapshot: string): {
    headers: string[];
    rows: {
        cells: string[];
        buttons: {
            name: string;
            ref: string;
        }[];
    }[];
}[];
/**
 * "Pause the campaign with the worst ROAS": the row a table's column picks, among the rows that offer the
 * task's own verb as a button (a paused campaign offers "Resume", not "Pause"), as a click on that button.
 * The actor typed into the budget boxes instead and never compared the column (26 Nov, ads_weekly_report).
 */
declare function columnPick(task: string, snapshot: string): {
    action: string;
    row: string;
} | null;
/**
 * "Email Marco spend, revenue and ROAS for each campaign": the lines a seen table gives for it, one per
 * row, its first column and the columns the ask names (at least two). Null when no table fits. The mail
 * went out as "New audiences is now paused." with no figures (26 Nov, ads_weekly_report run m).
 */
declare function tableReport(ask: string, tables: readonly ReturnType<typeof snapshotTables>[number][]): string | null;
/**
 * "Book a nonstop flight landing before 13:00": on a results list, the one row that keeps every time
 * and stop limit the task sets, as a click on that row's own control (its "Select" link or button).
 * Only when the task sets such a limit, at least two timed rows show, and exactly one fits. SAM
 * searched the same flights again and again and never opened the one that fits (27 Nov, offsite_flight
 * run c).
 */
declare function rowFitPick(task: string, snapshot: string): string | null;
/**
 * An item-quantity form filled from the page's own table: the rows the task picks by an empty stock
 * column ("every out-of-stock product"), each ordered by the column the task names ("a month of sales"
 * -> "Sold this month"), the supplier the task names, then the form's save. SAM typed product names into
 * the number boxes and saved a draft with the wrong lines (27 Nov, restock_out_of_stock run b). One move
 * per call; null unless the table, the column, at least two of the form's quantity boxes and its commit
 * button are all on the page.
 */
declare function quantityFill(task: string, snapshot: string): string | null;
/**
 * A bill-pay form filled from the bill the run read: the payee option the bill names, its one amount and
 * its own reference code ("Please find invoice NW-2291 for $1,284.50 … Northwind Supplies"). SAM typed
 * 1000 into Amount over and over, the invoice read three pages earlier (27 Nov, pay_supplier_invoice run
 * b). One field at a time, the first one not yet right; null unless the form has a payee list and an
 * amount box and the bill gives one amount and one code.
 */
declare function billFill(snapshot: string, read: string): string | null;

/**
 * @offgrid/use - the durable action pipeline (the assistant's spine).
 *
 * The model only ever proposes a structured Action; this pipeline guarantees
 * it happens - exactly once, gated, verified. Platform-free: hosts inject
 * storage (SQLite), the gate callback, and a DeviceController for the rails.
 *
 * Populated in R1 (see OGAD docs/R1_CHECKLIST.md): the Action contract, the
 * state machine, the durable queue, retry policy, gate seam, DeviceController
 * port, and the engine facade.
 */
declare const USE_ENGINE_VERSION = "0.0.1";

export { ACTION_SOURCES, ACTION_STATES, ACTION_TYPES, AGENT_ANSWER_TASK, AGENT_IMAGE_MARKER, AGENT_MAX_ACTIONS, AGENT_ROLE_INSTRUCTIONS, type ActionHandler, type ActionMachineContext, type ActionMachineEvent, type ActionMachineInput, type ActionMachineSnapshot, type ActionProposal, type ActionRecord, type ActionSource, type ActionState, type ActionType, type ActorRequestInput, type AgentAction, type AgentActionOutcome, type AgentCheck, AgentInterrupted, type AgentLoopEvent, type AgentLoopInput, type AgentLoopPorts, type AgentLoopResult, type AgentObservation, type AgentPlanStep, type AgentTarget, type AgentValue, type AgentVerdict, type AttemptLogEntry, type AttemptOutcome, COMPUTER_USE_ACTION_TYPE, type DeviceController, DurableQueue, type DurableQueueOptions, type EngineHost, type EvaluatorRequestInput, type ExecuteResult, type GateCallback, type GateDecision, type GateOutcome, type GateRequest, HandlerRegistry, IDENTIFIER, type LedgerMove, type PageLineScorer, type ParseResult, type Parsed, type Payload, type PlannerRequestInput, type ProposeOutcome, type QueueMessage, RAILS, RISK_CLASSES, type Rail, type RetryDecision, type RetryPolicyInput, type RiskClass, RunMemory, SEND_STEP, type SnapshotLine, type SqlDriver, type TaskFacts, type TickOutcome, USE_ENGINE_VERSION, type UndoOutcome, UseEngine, VERIFICATION_METHODS, type VerificationMethod, WEB_USE_ACTION_TYPE, accountLink, accountSites, actionMachine, actionProposalSchema, actionRecordSchema, actorRequest, addressFor, agentReplyText, answerNotBacked, answerRequest, askedValueMoves, askedValuesUnset, attemptLogEntrySchema, billFill, bodyEmpty, boundedSnapshot, bulkMove, cannedPick, canonicalJson, changesRecord, checkLines, checkoutMove, clickedNamed, columnPick, comboFix, compactSnapshot, computePayloadHash, conditionStepMet, countMet, createActionActor, doneNotice, dueRows, evaluateCheck, evaluatorRequest, factChanges, factText, fieldCommit, fieldNamed, fieldValue, fileOpen, fitView, formCommit, fullPageAx, gateAction, groundCheck, hubLinks, itemLink, jobWords, labelRepeats, ledgerMove, legendLetters, legendPick, linksTo, listAfter, listBuyAsk, listMinus, listRows, mailBarLink, mailPerson, mailSiteLink, menuPick, messageFrom, missingParts, mixedSelectAll, moneyTotal, namesSite, narrowList, noteTarget, obviousAction, onMailSite, openGaps, optionBreaks, ownRecord, ownSteps, pageChanged, pageDefinition, pageFacts, pageStateKey, parseActionProposal, parseActionRecord, parseAgentAction, parseAgentPlan, parseAgentVerdict, parseCheck, parsedLines, partButton, partSiteLink, partThing, pastLines, perSiteParts, personMessageLink, personThing, pickedPastLines, planLines, plannerRequest, plannerResponse, planningView, quantityFill, rankedHistory, rankedPageView, recordKeyOf, recordLink, recordRows, refLines, requirementPick, requirements, retryDecision, rowBreaks, rowFitPick, rowNamedControls, rowOf, rowStates, runAgentLoop, runAttempt, saveAfter, scope, searchField, selectOption, selectionMissing, sendAsk, senderSite, siteBarLink, siteOfStep, siteScore, siteShows, siteStepIsOn, siteStepLink, siteStepTitle, siteTitleWords, snapshotRefs, snapshotTables, splitAtImage, staleRefFix, stateChanges, stepUnset, stricterRisk, subjectMessageLink, subjectThing, submitGaps, tableReport, taskDates, taskFacts, taskParts, taskPlaces, taskSpan, taskStatements, taskStems, thingHomes, thingScore, timedBreaks, timedPick, topChecklist, typedCheck, unquoteLines, verifyPayloadBinding, withoutControls };
