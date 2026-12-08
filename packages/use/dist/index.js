"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  ACTION_SOURCES: () => ACTION_SOURCES,
  ACTION_STATES: () => ACTION_STATES,
  ACTION_TYPES: () => ACTION_TYPES,
  AGENT_ANSWER_TASK: () => AGENT_ANSWER_TASK,
  AGENT_IMAGE_MARKER: () => AGENT_IMAGE_MARKER,
  AGENT_MAX_ACTIONS: () => AGENT_MAX_ACTIONS,
  AGENT_ROLE_INSTRUCTIONS: () => AGENT_ROLE_INSTRUCTIONS,
  AgentInterrupted: () => AgentInterrupted,
  COMPUTER_USE_ACTION_TYPE: () => COMPUTER_USE_ACTION_TYPE,
  DurableQueue: () => DurableQueue,
  HandlerRegistry: () => HandlerRegistry,
  IDENTIFIER: () => IDENTIFIER,
  RAILS: () => RAILS,
  RISK_CLASSES: () => RISK_CLASSES,
  RunMemory: () => RunMemory,
  SEND_STEP: () => SEND_STEP,
  USE_ENGINE_VERSION: () => USE_ENGINE_VERSION,
  UseEngine: () => UseEngine,
  VERIFICATION_METHODS: () => VERIFICATION_METHODS,
  WEB_USE_ACTION_TYPE: () => WEB_USE_ACTION_TYPE,
  accountLink: () => accountLink,
  accountSites: () => accountSites,
  actionMachine: () => actionMachine,
  actionProposalSchema: () => actionProposalSchema,
  actionRecordSchema: () => actionRecordSchema,
  actorRequest: () => actorRequest,
  addressFor: () => addressFor,
  agentReplyText: () => agentReplyText,
  answerNotBacked: () => answerNotBacked,
  answerRequest: () => answerRequest,
  askedValueMoves: () => askedValueMoves,
  askedValuesUnset: () => askedValuesUnset,
  attemptLogEntrySchema: () => attemptLogEntrySchema,
  billFill: () => billFill,
  bodyEmpty: () => bodyEmpty,
  boundedSnapshot: () => boundedSnapshot,
  bulkMove: () => bulkMove,
  cannedPick: () => cannedPick,
  canonicalJson: () => canonicalJson,
  changesRecord: () => changesRecord,
  checkLines: () => checkLines,
  checkoutMove: () => checkoutMove,
  clickedNamed: () => clickedNamed,
  columnPick: () => columnPick,
  comboFix: () => comboFix,
  compactSnapshot: () => compactSnapshot,
  computePayloadHash: () => computePayloadHash,
  conditionStepMet: () => conditionStepMet,
  countMet: () => countMet,
  createActionActor: () => createActionActor,
  doneNotice: () => doneNotice,
  dueRows: () => dueRows,
  evaluateCheck: () => evaluateCheck,
  evaluatorRequest: () => evaluatorRequest,
  factChanges: () => factChanges,
  factText: () => factText,
  fieldCommit: () => fieldCommit,
  fieldNamed: () => fieldNamed,
  fieldValue: () => fieldValue,
  fileOpen: () => fileOpen,
  fitView: () => fitView,
  formCommit: () => formCommit,
  fullPageAx: () => fullPageAx,
  gateAction: () => gateAction,
  groundCheck: () => groundCheck,
  hubLinks: () => hubLinks,
  itemLink: () => itemLink,
  jobWords: () => jobWords,
  labelRepeats: () => labelRepeats,
  ledgerMove: () => ledgerMove,
  legendLetters: () => legendLetters,
  legendPick: () => legendPick,
  linksTo: () => linksTo,
  listAfter: () => listAfter,
  listBuyAsk: () => listBuyAsk,
  listMinus: () => listMinus,
  listRows: () => listRows,
  mailBarLink: () => mailBarLink,
  mailPerson: () => mailPerson,
  mailSiteLink: () => mailSiteLink,
  menuPick: () => menuPick,
  messageFrom: () => messageFrom,
  missingParts: () => missingParts,
  mixedSelectAll: () => mixedSelectAll,
  moneyTotal: () => moneyTotal,
  namesSite: () => namesSite,
  narrowList: () => narrowList,
  noteTarget: () => noteTarget,
  obviousAction: () => obviousAction,
  onMailSite: () => onMailSite,
  openGaps: () => openGaps,
  optionBreaks: () => optionBreaks,
  ownRecord: () => ownRecord,
  ownSteps: () => ownSteps,
  pageChanged: () => pageChanged,
  pageDefinition: () => pageDefinition,
  pageFacts: () => pageFacts,
  pageStateKey: () => pageStateKey,
  parseActionProposal: () => parseActionProposal,
  parseActionRecord: () => parseActionRecord,
  parseAgentAction: () => parseAgentAction,
  parseAgentPlan: () => parseAgentPlan,
  parseAgentVerdict: () => parseAgentVerdict,
  parseCheck: () => parseCheck,
  parsedLines: () => parsedLines,
  partButton: () => partButton,
  partSiteLink: () => partSiteLink,
  partThing: () => partThing,
  pastLines: () => pastLines,
  perSiteParts: () => perSiteParts,
  personMessageLink: () => personMessageLink,
  personThing: () => personThing,
  pickedPastLines: () => pickedPastLines,
  planLines: () => planLines,
  plannerRequest: () => plannerRequest,
  plannerResponse: () => plannerResponse,
  planningView: () => planningView,
  quantityFill: () => quantityFill,
  rankedHistory: () => rankedHistory,
  rankedPageView: () => rankedPageView,
  recordKeyOf: () => recordKeyOf,
  recordLink: () => recordLink,
  recordRows: () => recordRows,
  refLines: () => refLines,
  requirementPick: () => requirementPick,
  requirements: () => requirements,
  retryDecision: () => retryDecision,
  rowBreaks: () => rowBreaks,
  rowFitPick: () => rowFitPick,
  rowNamedControls: () => rowNamedControls,
  rowOf: () => rowOf,
  rowStates: () => rowStates,
  runAgentLoop: () => runAgentLoop,
  runAttempt: () => runAttempt,
  saveAfter: () => saveAfter,
  scope: () => scope,
  searchField: () => searchField,
  selectOption: () => selectOption,
  selectionMissing: () => selectionMissing,
  sendAsk: () => sendAsk,
  senderSite: () => senderSite,
  siteBarLink: () => siteBarLink,
  siteOfStep: () => siteOfStep,
  siteScore: () => siteScore,
  siteShows: () => siteShows,
  siteStepIsOn: () => siteStepIsOn,
  siteStepLink: () => siteStepLink,
  siteStepTitle: () => siteStepTitle,
  siteTitleWords: () => siteTitleWords,
  snapshotRefs: () => snapshotRefs,
  snapshotTables: () => snapshotTables,
  splitAtImage: () => splitAtImage,
  staleRefFix: () => staleRefFix,
  stateChanges: () => stateChanges,
  stepUnset: () => stepUnset,
  stricterRisk: () => stricterRisk,
  subjectMessageLink: () => subjectMessageLink,
  subjectThing: () => subjectThing,
  submitGaps: () => submitGaps,
  tableReport: () => tableReport,
  taskDates: () => taskDates,
  taskFacts: () => taskFacts,
  taskParts: () => taskParts,
  taskPlaces: () => taskPlaces,
  taskSpan: () => taskSpan,
  taskStatements: () => taskStatements,
  taskStems: () => taskStems,
  thingHomes: () => thingHomes,
  thingScore: () => thingScore,
  timedBreaks: () => timedBreaks,
  timedPick: () => timedPick,
  topChecklist: () => topChecklist,
  typedCheck: () => typedCheck,
  unquoteLines: () => unquoteLines,
  verifyPayloadBinding: () => verifyPayloadBinding,
  withoutControls: () => withoutControls
});
module.exports = __toCommonJS(index_exports);

// src/action.ts
var import_zod = require("zod");
var ACTION_TYPES = [
  "message",
  "email",
  "calendar",
  "reminder",
  "open",
  "lookup",
  "file_share",
  "connector",
  "web_use",
  "computer_use"
];
var WEB_USE_ACTION_TYPE = "web_use";
var COMPUTER_USE_ACTION_TYPE = "computer_use";
var ACTION_SOURCES = ["reasoning", "chat", "routine", "schedule"];
var RISK_CLASSES = ["read", "navigate", "mutate", "irreversible"];
var RAILS = ["semantic", "connector", "browser", "accessibility", "vision"];
var VERIFICATION_METHODS = ["read_back", "status", "none_fuzzy"];
var ACTION_STATES = [
  "proposed",
  "rejected",
  "scheduled",
  "resolving",
  "awaiting_approval",
  "ready",
  "executing",
  "verifying",
  "done",
  "needs_help"
];
var proposalShape = {
  type: import_zod.z.enum(ACTION_TYPES),
  intent: import_zod.z.string().min(1, "intent must be a non-empty natural-language ask"),
  args: import_zod.z.record(import_zod.z.string(), import_zod.z.unknown()).default({}),
  risk: import_zod.z.enum(RISK_CLASSES),
  /** Epoch milliseconds. Present = the action is scheduled, not immediate. */
  triggerAt: import_zod.z.number().int().positive().optional()
};
var actionProposalSchema = import_zod.z.strictObject(proposalShape);
var attemptLogEntrySchema = import_zod.z.strictObject({
  rail: import_zod.z.enum(RAILS),
  at: import_zod.z.number().int().positive(),
  /**
   * 'started' is the write-ahead entry: journaled BEFORE the rail fires, so
   * a crash mid-execute leaves an orphaned 'started' and the engine knows
   * never to blind re-fire (it verifies first, or asks).
   */
  outcome: import_zod.z.enum(["started", "ok", "error", "timeout"]),
  detail: import_zod.z.string().optional()
});
var actionRecordSchema = import_zod.z.strictObject({
  ...proposalShape,
  id: import_zod.z.string().min(1),
  source: import_zod.z.enum(ACTION_SOURCES),
  /** sha-256 hex of the exact payload the gate approved (bound at propose time). */
  payloadHash: import_zod.z.string().regex(/^[0-9a-f]{64}$/, "payloadHash must be sha-256 lowercase hex"),
  /** Assigned by the router; absent until routed. */
  rail: import_zod.z.enum(RAILS).optional(),
  idempotencyKey: import_zod.z.string().min(1),
  attempts: import_zod.z.number().int().min(0),
  /** The effect journal: every execution attempt, with the rail it ran on. */
  attemptLog: import_zod.z.array(attemptLogEntrySchema).default([]),
  /** Declared by the action handler at registration; drives the retry policy. */
  verification: import_zod.z.enum(VERIFICATION_METHODS).optional(),
  /** What the rail created (the target's own id) - what undo acts on. */
  effectId: import_zod.z.string().optional(),
  state: import_zod.z.enum(ACTION_STATES),
  createdAt: import_zod.z.number().int().positive(),
  updatedAt: import_zod.z.number().int().positive(),
  /** Audit: what birthed this action (an observation id, a chat turn id, a routine id). */
  sourceRef: import_zod.z.string().optional()
});
function parseActionProposal(input) {
  const result = actionProposalSchema.safeParse(input);
  if (result.success) {
    return { ok: true, value: result.data };
  }
  return { ok: false, error: result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
}
function parseActionRecord(input) {
  const result = actionRecordSchema.safeParse(input);
  if (result.success) {
    return { ok: true, value: result.data };
  }
  return { ok: false, error: result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
}

// src/machine.ts
var import_xstate = require("xstate");
var actionMachine = (0, import_xstate.setup)({
  types: {
    context: {},
    events: {},
    input: {}
  },
  guards: {
    /** Irreversible actions always gate. Mutations gate unless their handler
     *  can undo them (auto-run + Undo replaces the pre-approval). Reads and
     *  navigation run free. */
    needsGate: ({ context }) => context.risk === "irreversible" || context.risk === "mutate" && !context.autoRunnable,
    canRetry: ({ context }) => context.retryable && context.attempts < context.maxRetries
  },
  actions: {
    countAttempt: (0, import_xstate.assign)({ attempts: ({ context }) => context.attempts + 1 })
  }
}).createMachine({
  id: "action",
  initial: "proposed",
  context: ({ input }) => ({
    risk: input.risk,
    retryable: input.retryable,
    autoRunnable: input.autoRunnable ?? false,
    attempts: 0,
    maxRetries: 1
  }),
  states: {
    proposed: {
      on: {
        REJECT: { target: "rejected" },
        SCHEDULE: { target: "scheduled" },
        RESOLVE: { target: "resolving" }
      }
    },
    scheduled: {
      on: { RESOLVE: { target: "resolving" } }
    },
    resolving: {
      on: {
        RESOLVED: [
          { guard: "needsGate", target: "awaiting_approval" },
          { target: "ready" }
        ]
      }
    },
    awaiting_approval: {
      on: {
        APPROVE: { target: "ready" },
        REJECT: { target: "rejected" }
      }
    },
    ready: {
      on: { EXECUTE: { target: "executing" } }
    },
    executing: {
      on: { EXECUTED: { target: "verifying" } }
    },
    verifying: {
      on: {
        VERIFY_OK: { target: "done" },
        VERIFY_FAIL: [
          { guard: "canRetry", target: "executing", actions: "countAttempt" },
          { target: "needs_help" }
        ]
      }
    },
    done: { type: "final" },
    rejected: { type: "final" },
    /** Not final: surfaced to the user, resolvable by a human later. */
    needs_help: {}
  }
});
function createActionActor(input, persistedSnapshot) {
  const actor = persistedSnapshot ? (0, import_xstate.createActor)(actionMachine, { input, snapshot: persistedSnapshot }) : (0, import_xstate.createActor)(actionMachine, { input });
  actor.start();
  return actor;
}

// src/queue.ts
var toMessage = (row) => ({
  id: row.id,
  idempotencyKey: row.idempotency_key,
  body: row.body,
  attempts: row.attempts,
  leasedUntil: row.leased_until,
  triggerAt: row.trigger_at,
  createdAt: row.created_at,
  updatedAt: row.updated_at
});
var DurableQueue = class {
  constructor(db, options = {}) {
    this.db = db;
    this.visibilityMs = options.visibilityMs ?? 3e4;
    this.now = options.now ?? Date.now;
  }
  visibilityMs;
  now;
  /** Idempotent; hosts call it once at startup. */
  async migrate() {
    await this.db.run(
      `CREATE TABLE IF NOT EXISTS use_queue (
        id TEXT PRIMARY KEY,
        idempotency_key TEXT NOT NULL UNIQUE,
        body TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        leased_until INTEGER,
        trigger_at INTEGER,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )`
    );
    await this.db.run(
      `CREATE INDEX IF NOT EXISTS use_queue_eligible
       ON use_queue (leased_until, trigger_at, created_at)`
    );
  }
  /**
   * Enqueue once. A duplicate idempotency key is a no-op that reports
   * `enqueued: false` - the exactly-once guarantee starts here.
   */
  async enqueue(message) {
    const now = this.now();
    const result = await this.db.run(
      `INSERT INTO use_queue (id, idempotency_key, body, attempts, leased_until, trigger_at, created_at, updated_at)
       VALUES (?, ?, ?, 0, NULL, ?, ?, ?)
       ON CONFLICT(idempotency_key) DO NOTHING`,
      [message.id, message.idempotencyKey, message.body, message.triggerAt ?? null, now, now]
    );
    return { enqueued: result.changes > 0 };
  }
  /**
   * Atomically lease the oldest eligible message: not leased (or lease
   * expired), and past its trigger time. Returns undefined when nothing is
   * due - including while another worker holds a live lease.
   */
  async receive() {
    const now = this.now();
    const row = await this.db.get(
      `UPDATE use_queue
       SET leased_until = ?, attempts = attempts + 1, updated_at = ?
       WHERE id = (
         SELECT id FROM use_queue
         WHERE (leased_until IS NULL OR leased_until <= ?)
           AND (trigger_at IS NULL OR trigger_at <= ?)
         ORDER BY created_at ASC, id ASC
         LIMIT 1
       )
       RETURNING *`,
      [now + this.visibilityMs, now, now, now]
    );
    return row ? toMessage(row) : void 0;
  }
  /** Push the lease out for long-running work (the auto-extend loop calls this). */
  async extend(id) {
    const now = this.now();
    const result = await this.db.run(
      `UPDATE use_queue SET leased_until = ?, updated_at = ?
       WHERE id = ? AND leased_until IS NOT NULL AND leased_until > ?`,
      [now + this.visibilityMs, now, id, now]
    );
    return result.changes > 0;
  }
  /** Persist an updated body (the engine checkpoints record + snapshot here). */
  async update(id, body) {
    const result = await this.db.run(`UPDATE use_queue SET body = ?, updated_at = ? WHERE id = ?`, [
      body,
      this.now(),
      id
    ]);
    return result.changes > 0;
  }
  /** The message is done - remove it. */
  async complete(id) {
    const result = await this.db.run(`DELETE FROM use_queue WHERE id = ?`, [id]);
    return result.changes > 0;
  }
  /**
   * Clear every lease. For single-worker hosts at startup: leases held by a
   * previous (crashed or quit) process are provably stale because only one
   * worker ever runs, so waiting out their visibility window is pure delay.
   */
  async releaseAll() {
    const result = await this.db.run(
      `UPDATE use_queue SET leased_until = NULL, updated_at = ? WHERE leased_until IS NOT NULL`,
      [this.now()]
    );
    return result.changes;
  }
  /** Give the lease back early so the message is immediately deliverable again. */
  async release(id) {
    const now = this.now();
    const result = await this.db.run(
      `UPDATE use_queue SET leased_until = NULL, updated_at = ? WHERE id = ? AND leased_until IS NOT NULL`,
      [now, id]
    );
    return result.changes > 0;
  }
  /** Queue depth (all messages, leased or not) - for health surfaces. */
  async size() {
    const row = await this.db.get(`SELECT COUNT(*) AS n FROM use_queue`);
    return row?.n ?? 0;
  }
};

// src/retry.ts
function retryDecision(input) {
  if (input.risk === "irreversible") {
    return {
      retryable: false,
      maxAttempts: 1,
      reason: "irreversible actions are single-attempt behind the gate"
    };
  }
  if (input.verification === "none_fuzzy") {
    return {
      retryable: false,
      maxAttempts: 1,
      reason: "no reliable verify, so a retry could double-fire"
    };
  }
  return {
    retryable: true,
    maxAttempts: 2,
    reason: "reversible and verifiable: retry once with verify"
  };
}
async function runAttempt(attempt, options = {}) {
  const timeoutMs = options.timeoutMs ?? 6e4;
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve({ kind: "timeout" }), timeoutMs);
  });
  try {
    const result = await Promise.race([
      attempt().then((value) => ({ kind: "ok", value })),
      timeout
    ]);
    return result;
  } catch (error) {
    return { kind: "error", error };
  } finally {
    clearTimeout(timer);
  }
}

// src/gate.ts
var import_sha2 = require("@noble/hashes/sha2.js");
var import_utils = require("@noble/hashes/utils.js");
function canonicalJson(value) {
  if (Array.isArray(value)) {
    return `[${value.map((v) => canonicalJson(v)).join(",")}]`;
  }
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value).filter(([, v]) => v !== void 0).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`);
    return `{${entries.join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}
function computePayloadHash(payload) {
  return (0, import_utils.bytesToHex)(
    (0, import_sha2.sha256)(
      (0, import_utils.utf8ToBytes)(
        canonicalJson({
          type: payload.type,
          intent: payload.intent,
          args: payload.args,
          triggerAt: payload.triggerAt ?? null
        })
      )
    )
  );
}
function verifyPayloadBinding(record) {
  return computePayloadHash({
    type: record.type,
    intent: record.intent,
    args: record.args,
    triggerAt: record.triggerAt
  }) === record.payloadHash;
}
async function gateAction(record, gate) {
  if (!verifyPayloadBinding(record)) {
    return { outcome: "rejected", reason: "payload binding failed before the gate" };
  }
  const decision = await gate({ action: record });
  if (decision.kind === "reject") {
    return { outcome: "rejected", reason: decision.reason };
  }
  if (decision.kind === "edit") {
    const edited = {
      ...record,
      args: decision.args,
      payloadHash: computePayloadHash({
        type: record.type,
        intent: record.intent,
        args: decision.args,
        triggerAt: record.triggerAt
      })
    };
    return { outcome: "edited", record: edited };
  }
  if (!verifyPayloadBinding(record)) {
    return { outcome: "rejected", reason: "payload binding failed at approval" };
  }
  return { outcome: "approved", record };
}

// src/registry.ts
var HandlerRegistry = class {
  handlers = /* @__PURE__ */ new Map();
  /** Fails closed: duplicates and incoherent verification declarations refuse. */
  register(handler) {
    if (this.handlers.has(handler.type)) {
      throw new Error(`handler for '${handler.type}' is already registered`);
    }
    if (handler.verification === "none_fuzzy" && handler.verify) {
      throw new Error(
        `handler for '${handler.type}' declares none_fuzzy but implements verify() - declare the method it actually has`
      );
    }
    if (handler.verification !== "none_fuzzy" && !handler.verify) {
      throw new Error(
        `handler for '${handler.type}' declares ${handler.verification} but implements no verify()`
      );
    }
    this.handlers.set(handler.type, handler);
  }
  /** Undefined for an unknown type - the engine refuses, never guesses. */
  get(type) {
    return this.handlers.get(type);
  }
  has(type) {
    return this.handlers.has(type);
  }
  /** The declared rail for a type; undefined when no handler exists. */
  route(type) {
    return this.get(type)?.rail;
  }
  types() {
    return [...this.handlers.keys()];
  }
};

// src/engine.ts
function stricterRisk(a, b) {
  return RISK_CLASSES.indexOf(a) >= RISK_CLASSES.indexOf(b) ? a : b;
}
var fallbackId = (now) => `act_${now.toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
var UseEngine = class {
  constructor(host) {
    this.host = host;
    this.now = host.now ?? Date.now;
    this.newId = host.newId ?? (() => globalThis.crypto?.randomUUID?.() ?? fallbackId(this.now()));
    this.attemptTimeoutMs = host.attemptTimeoutMs ?? 6e4;
    this.queue = new DurableQueue(host.driver, {
      visibilityMs: host.visibilityMs,
      now: this.now
    });
  }
  queue;
  now;
  newId;
  attemptTimeoutMs;
  async init() {
    await this.queue.migrate();
  }
  /**
   * Validate fail-closed, mint the durable record, enqueue exactly once.
   * A duplicate of the same payload dedups (idempotency key defaults to
   * type + payload hash); an invalid or unknown proposal never becomes an
   * Action.
   */
  async propose(input, meta) {
    const parsed = parseActionProposal(input);
    if (!parsed.ok) {
      return { accepted: false, reason: parsed.error };
    }
    const proposal = parsed.value;
    const handler = this.host.registry.get(proposal.type);
    if (!handler) {
      return { accepted: false, reason: `no handler registered for '${proposal.type}'` };
    }
    const now = this.now();
    const risk = stricterRisk(proposal.risk, handler.defaultRisk);
    const payloadHash = computePayloadHash({
      type: proposal.type,
      intent: proposal.intent,
      args: proposal.args,
      triggerAt: proposal.triggerAt
    });
    const record = {
      ...proposal,
      risk,
      id: this.newId(),
      source: meta.source,
      sourceRef: meta.sourceRef,
      payloadHash,
      rail: handler.rail,
      idempotencyKey: meta.idempotencyKey ?? `${proposal.type}:${payloadHash}`,
      attempts: 0,
      attemptLog: [],
      verification: handler.verification,
      state: proposal.triggerAt ? "scheduled" : "resolving",
      createdAt: now,
      updatedAt: now
    };
    const decision = retryDecision({ risk, verification: handler.verification });
    const autoRunnable = risk === "mutate" && typeof handler.undo === "function";
    const actor = createActionActor({ risk, retryable: decision.retryable, autoRunnable });
    actor.send({ type: proposal.triggerAt ? "SCHEDULE" : "RESOLVE" });
    const body = { record, snapshot: actor.getPersistedSnapshot() };
    actor.stop();
    const enqueued = await this.queue.enqueue({
      id: record.id,
      idempotencyKey: record.idempotencyKey,
      body: JSON.stringify(body),
      triggerAt: proposal.triggerAt
    });
    return { accepted: true, id: record.id, deduped: !enqueued.enqueued };
  }
  /**
   * Process ONE due message to completion or parking. Returns undefined when
   * nothing is due. Deterministic single-worker drain - the Electron main
   * process calls this in a loop; tests call it step by step.
   */
  async tick() {
    const message = await this.queue.receive();
    if (!message) {
      return void 0;
    }
    let record;
    let snapshot;
    try {
      const body = JSON.parse(message.body);
      const parsed = parseActionRecord(body.record);
      if (!parsed.ok) {
        throw new Error(parsed.error);
      }
      record = parsed.value;
      snapshot = body.snapshot;
    } catch (error) {
      await this.queue.complete(message.id);
      return { id: message.id, outcome: "poisoned", error: String(error) };
    }
    const handler = this.host.registry.get(record.type);
    if (!handler) {
      await this.queue.complete(message.id);
      return { id: message.id, outcome: "poisoned", error: `no handler for '${record.type}'` };
    }
    const decision = retryDecision({
      risk: record.risk,
      verification: record.verification ?? "none_fuzzy"
    });
    const autoRunnable = record.risk === "mutate" && typeof handler.undo === "function";
    const actor = createActionActor(
      { risk: record.risk, retryable: decision.retryable, autoRunnable },
      snapshot
    );
    const send = (type) => actor.send({ type });
    const rail = record.rail ?? handler.rail;
    let lastExecOk;
    const checkpoint = async () => {
      record = {
        ...record,
        state: actor.getSnapshot().value,
        updatedAt: this.now()
      };
      await this.queue.update(
        message.id,
        JSON.stringify({ record, snapshot: actor.getPersistedSnapshot() })
      );
    };
    const finish = async (outcome) => {
      record = { ...record, state: outcome, updatedAt: this.now() };
      actor.stop();
      await this.queue.complete(message.id);
      return { id: record.id, outcome, record };
    };
    for (; ; ) {
      const state = actor.getSnapshot().value;
      if (state === "done" || state === "rejected") {
        return finish(state);
      }
      if (state === "needs_help") {
        return finish("needs_help");
      }
      if (state === "proposed") {
        send(record.triggerAt ? "SCHEDULE" : "RESOLVE");
      } else if (state === "scheduled") {
        send("RESOLVE");
      } else if (state === "resolving") {
        send("RESOLVED");
      } else if (state === "awaiting_approval") {
        const gated = await gateAction(record, this.host.gate);
        if (gated.outcome === "rejected") {
          send("REJECT");
          continue;
        }
        if (gated.outcome === "edited") {
          record = gated.record;
          await checkpoint();
          await this.queue.release(message.id);
          actor.stop();
          return { id: record.id, outcome: "edited", record };
        }
        send("APPROVE");
        await checkpoint();
      } else if (state === "ready") {
        send("EXECUTE");
      } else if (state === "executing") {
        const orphan = record.attemptLog.at(-1)?.outcome === "started";
        if (orphan) {
          record = closeLastAttempt(record, "error", "interrupted - resumed after a crash");
          send("EXECUTED");
          await checkpoint();
          continue;
        }
        record = {
          ...record,
          attemptLog: [
            ...record.attemptLog,
            { rail, at: this.now(), outcome: "started" }
          ]
        };
        await checkpoint();
        const attemptTimeoutMs = handler.attemptTimeoutMs ?? this.attemptTimeoutMs;
        const attempt = await runAttempt(() => this.host.device.execute(record, rail), {
          timeoutMs: attemptTimeoutMs
        });
        if (attempt.kind === "ok") {
          lastExecOk = attempt.value.ok;
          record = closeLastAttempt(record, attempt.value.ok ? "ok" : "error", attempt.value.detail);
          if (attempt.value.ok && attempt.value.effectId) {
            record = { ...record, effectId: attempt.value.effectId };
          }
        } else {
          lastExecOk = false;
          record = closeLastAttempt(
            record,
            attempt.kind,
            attempt.kind === "error" ? String(attempt.error) : `no result within ${attemptTimeoutMs}ms`
          );
        }
        record = {
          ...record,
          attempts: record.attemptLog.filter((e) => e.outcome !== "started").length
        };
        send("EXECUTED");
        await checkpoint();
      } else if (state === "verifying") {
        let verified;
        if (handler.verify) {
          try {
            verified = await handler.verify(record);
          } catch {
            verified = false;
          }
        } else {
          verified = lastExecOk === true;
        }
        send(verified ? "VERIFY_OK" : "VERIFY_FAIL");
        await checkpoint();
      } else {
        await this.queue.complete(message.id);
        actor.stop();
        return { id: record.id, outcome: "poisoned", error: `unknown machine state '${state}'` };
      }
    }
  }
  /** Reverse a done action through its handler's undo capability. */
  async undo(record) {
    const handler = this.host.registry.get(record.type);
    if (!handler?.undo) {
      return { ok: false, detail: `'${record.type}' has no undo` };
    }
    if (!record.effectId) {
      return { ok: false, detail: "nothing recorded to undo (no effect id)" };
    }
    try {
      return await handler.undo(record);
    } catch (error) {
      return { ok: false, detail: `undo failed: ${error.message}` };
    }
  }
};
function closeLastAttempt(record, outcome, detail) {
  const log = [...record.attemptLog];
  const last = log[log.length - 1];
  if (last && last.outcome === "started") {
    log[log.length - 1] = { ...last, outcome, ...detail ? { detail } : {} };
  }
  return { ...record, attemptLog: log };
}

// src/agent-contract.ts
var AGENT_IMAGE_MARKER = "<image>";
var PAST_ACTIONS = 10;
var MAX_SNAPSHOT_CHARS = 18e3;
var COMMON = /* @__PURE__ */ new Set([
  "open",
  "find",
  "tell",
  "what",
  "which",
  "with",
  "from",
  "that",
  "this",
  "page",
  "shown",
  "about",
  "there",
  "their",
  "have",
  "into",
  "then",
  "article",
  "website",
  "https",
  "http",
  "www"
]);
function goalTerms(goal) {
  return [...new Set(goal.toLowerCase().match(/[a-z0-9][a-z0-9-]{3,}/g) ?? [])].filter(
    (word) => !COMMON.has(word)
  );
}
var WRAPPER = /^\s*- generic(?: \[active\])? \[ref=[^\]]+\]:?\s*$/;
var LINK_URL = /^\s*- \/url:/;
var ACTIONABLE = /^\s*- '?(textbox|searchbox|combobox|checkbox|radio|button|link|option|tab|menuitem|switch|slider|spinbutton|row|cell|listitem|img)\b.*\[ref=/;
function compactSnapshot(snapshot) {
  return labelRepeats(
    snapshot.split("\n").filter((line) => !WRAPPER.test(line) && !LINK_URL.test(line))
  ).join("\n");
}
var REPEAT_ROLE = /^(\s*)- (link|button) "([^"]+)"/;
var HOLDER = /^(\s*)- (row|listitem|article|group|region) "([^"]+)"/;
function labelRepeats(lines) {
  const count = /* @__PURE__ */ new Map();
  for (const line of lines) {
    const m = REPEAT_ROLE.exec(line);
    if (m && line.includes("[ref="))
      count.set(`${m[2]}|${m[3]}`, (count.get(`${m[2]}|${m[3]}`) ?? 0) + 1);
  }
  return lines.map((line, i) => {
    const m = REPEAT_ROLE.exec(line);
    if (!m || (count.get(`${m[2]}|${m[3]}`) ?? 0) < 2) return line;
    const indent = (m[1] ?? "").length;
    for (let j = i - 1; j >= 0; j -= 1) {
      const up = lines[j] ?? "";
      const lead = up.length - up.trimStart().length;
      if (lead >= indent) continue;
      const h = HOLDER.exec(up);
      if (!h) continue;
      const holderIndent = lead;
      let other = false;
      for (let k = j + 1; k < lines.length; k += 1) {
        const row = lines[k] ?? "";
        if (row.length - row.trimStart().length <= holderIndent) break;
        const c = REPEAT_ROLE.exec(row);
        if (c && row.includes("[ref=") && (count.get(`${c[2]}|${c[3]}`) ?? 0) < 2) other = true;
      }
      if (other) return line;
      const own = (m[3] ?? "").toLowerCase();
      const context = (h[3] ?? "").replace(
        new RegExp(`\\s*\\b${own.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b\\s*`, "i"),
        " "
      ).replace(/\s+/g, " ").trim().slice(0, 70);
      return context ? line.replace(`"${m[3]}"`, `"${m[3]} \xB7 ${context}"`) : line;
    }
    return line;
  });
}
function boundedSnapshot(snapshot, goal = "", focus = "") {
  const compact2 = compactSnapshot(snapshot);
  if (compact2.length <= MAX_SNAPSHOT_CHARS) return compact2;
  const lines = compact2.split("\n");
  const terms = goalTerms(goal);
  const picked = /* @__PURE__ */ new Set();
  let used = 0;
  const take = (index) => {
    if (index < 0 || index >= lines.length || picked.has(index)) return;
    const cost = (lines[index] ?? "").length + 1;
    if (used + cost > MAX_SNAPSHOT_CHARS - 200) return;
    picked.add(index);
    used += cost;
  };
  const around = (index, reach) => {
    for (let offset = -reach; offset <= reach; offset += 1) take(index + offset);
  };
  for (let index = 0; index < 6; index += 1) take(index);
  const focusTerms = goalTerms(focus);
  lines.forEach((line, index) => {
    const lower = line.toLowerCase();
    if (focusTerms.some((term) => lower.includes(term))) around(index, 1);
  });
  lines.forEach((line, index) => {
    const lower = line.toLowerCase();
    if (terms.some((term) => lower.includes(term))) around(index, 1);
  });
  lines.forEach((line, index) => {
    if (ACTIONABLE.test(line)) take(index);
  });
  lines.forEach((_, index) => take(index));
  const kept = [...picked].sort((left, right) => left - right).map((index) => lines[index] ?? "");
  return `[Snapshot shortened. Lines about the goal, controls and their labels retained.]
${kept.join("\n")}`;
}
var unq = (value) => value.replace(/^"(.*)"$/, "$1");
function parseCheck(check) {
  if (!check) return null;
  let m = check.match(/^(textbox|combobox|searchbox|spinbutton) "([^"]+)"(?: in ([^=]+?))? = (.+)$/);
  if (m) {
    return {
      kind: "field",
      role: m[1] ?? "",
      name: m[2] ?? "",
      section: m[3] ?? null,
      value: m[4] ?? ""
    };
  }
  m = check.match(/^checkbox "([^"]+)"(?: in (.+?))? (checked|not checked)$/);
  if (m)
    return { kind: "checked", name: m[1] ?? "", section: m[2] ?? null, checked: m[3] === "checked" };
  m = check.match(/^(?:textbox "([^"]+)"(?: in (.+?))? is empty)$/);
  if (m)
    return { kind: "field", role: "textbox", name: m[1] ?? "", section: m[2] ?? null, value: "" };
  m = check.match(/^text "(.+)"$/);
  if (m) return { kind: "text", text: m[1] ?? "" };
  m = check.match(/^url contains (.+)$/);
  if (m) return { kind: "url", part: m[1] ?? "" };
  m = check.match(/^heading "(.+)"$/);
  if (m) return { kind: "heading", name: m[1] ?? "" };
  return null;
}
var LINE = /^(\s*)- '?(\w+)\b(?: "((?:[^"\\]|\\.)*)")?([^\n]*?)\[ref=((?:f\d+)?e\d+)\]([^\n]*)$/;
function parsedLines(snapshot) {
  return snapshot.split("\n").map((text, index) => {
    const m = text.match(LINE);
    return m ? {
      index,
      indent: (m[1] ?? "").length,
      role: m[2] ?? "",
      name: (m[3] ?? "").replace(/\\"/g, '"'),
      flags: `${m[4] ?? ""}${m[6] ?? ""}`,
      ref: m[5] ?? "",
      text
    } : { index, indent: (text.match(/^\s*/) ?? [""])[0].length, text };
  }).filter((line) => line.text.trim());
}
function scope(lines, section) {
  if (!section) return lines;
  const head = lines.find(
    (l) => (l.role === "region" || l.role === "group" || l.role === "heading") && l.name === section
  );
  if (!head) return [];
  if (head.role === "heading") {
    const start2 = lines.indexOf(head);
    const end = lines.findIndex((l, i) => i > start2 && l.role === "heading");
    return lines.slice(start2, end < 0 ? void 0 : end);
  }
  const start = lines.indexOf(head);
  const out = [];
  for (let i = start + 1; i < lines.length && (lines[i]?.indent ?? 0) > head.indent; i++) {
    out.push(lines[i]);
  }
  return out;
}
function afterBracketColon(text) {
  const direct = text.indexOf("]: ");
  if (direct >= 0) return text.slice(direct + 3);
  let pos = 0;
  while (true) {
    const bracket = text.indexOf("]", pos);
    if (bracket < 0) return null;
    let i = bracket + 1;
    while (i < text.length && /\s/.test(text[i])) i += 1;
    if (text[i] === ":") return text.slice(i + 1);
    pos = i + 1;
  }
}
function fieldValue(line) {
  const raw = afterBracketColon(line.text);
  return raw === null ? "" : unq(raw.trim().replace(/'$/, ""));
}
function groundCheck(check, snapshot) {
  if (!check || parseCheck(check)) return null;
  const text = check.toLowerCase();
  const NUMBER_WORDS2 = [
    "zero",
    "one",
    "two",
    "three",
    "four",
    "five",
    "six",
    "seven",
    "eight",
    "nine"
  ];
  const has = (word) => /^\d$/.test(word) && new RegExp(`\\b${NUMBER_WORDS2[Number(word)]}\\b`).test(text) || (word.length >= 2 || /^\d$/.test(word)) && new RegExp(
    `(^|[^a-z0-9])${word.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^a-z0-9])`
  ).test(text);
  const lines = parsedLines(snapshot);
  const facts = [];
  {
    const stem = (w) => w.toLowerCase().slice(0, 3);
    const words = new Set((text.match(/[a-z]{3,}/g) ?? []).map(stem));
    for (const line of lines) {
      for (const part of line.text.replace(/^[^:]*?\[ref=[^\]]+\][^:]*:\s*/, "").replace(/^"|"$/g, "").split(/\s+·\s+/)) {
        const m = /^([A-Z][A-Za-z ]{1,30}):\s*([^"]{1,40}?)\s*$/.exec(part.trim());
        if (!m?.[1] || !m[2]) continue;
        const labelWords = (m[1].match(/[A-Za-z]{3,}/g) ?? []).map(stem);
        if (labelWords.length && labelWords.every((w) => words.has(w)) && has(m[2]))
          facts.push(`text "${m[1]}: ${m[2]}"`);
      }
    }
  }
  if (facts.length === 1) return facts[0] ?? null;
  const found = [];
  lines.forEach((line, i) => {
    if (!line.ref || !line.name) return;
    if (line.role === "combobox" && has(line.name)) {
      const options = [];
      for (let j = i + 1; j < lines.length && (lines[j]?.indent ?? 0) > line.indent; j += 1) {
        const option = /^\s*- '?option "([^"]+)"/.exec(lines[j]?.text ?? "")?.[1];
        if (option) options.push(option);
      }
      const named = options.filter((o) => has(o) || has(o.replace(/\s*\(.*\)\s*$/, "")));
      if (named.length === 1) found.push(`combobox "${line.name}" = ${named[0]}`);
    } else if ((line.role === "radio" || line.role === "checkbox") && has(line.name) && /\b(selected|chosen|picked|checked|ticked)\b/.test(text)) {
      found.push(`checkbox "${line.name}" checked`);
    }
  });
  return found.length === 1 ? found[0] ?? null : null;
}
function typedCheck(check, snapshot) {
  return groundCheck(check, snapshot) ?? check;
}
function evaluateCheck(check, snapshot) {
  const c = parseCheck(typedCheck(check, snapshot));
  if (!c) return null;
  const lines = parsedLines(snapshot);
  switch (c.kind) {
    case "field": {
      const hits = scope(lines, c.section).filter(
        (l) => l.ref && l.name === c.name && (l.role === c.role || c.role === "textbox" && l.role === "searchbox")
      );
      const hit = hits[0];
      if (hits.length !== 1 || !hit) return null;
      if (c.role === "combobox") {
        const start = lines.indexOf(hit);
        const selected = lines.slice(start + 1).find((l) => l.indent <= hit.indent ? true : /\[selected\]/.test(l.text));
        return Boolean(
          selected && /\[selected\]/.test(selected.text) && selected.text.includes(`"${c.value}"`)
        );
      }
      return fieldValue(hit) === c.value;
    }
    case "checked": {
      const hits = scope(lines, c.section).filter(
        (l) => l.ref && (l.role === "checkbox" || l.role === "radio") && l.name === c.name
      );
      if (hits.length !== 1) return null;
      return /\[checked\]/.test(hits[0]?.flags ?? "") === c.checked;
    }
    case "text":
      return snapshot.toLowerCase().includes(c.text.toLowerCase());
    case "url":
      return ((snapshot.match(/Page URL: (.*)/) ?? [])[1] ?? "").includes(c.part);
    case "heading":
      return lines.some((l) => l.role === "heading" && l.name === c.name);
  }
}
function checkLines(plan, snapshot, done) {
  return plan.map((step, i) => {
    const r = evaluateCheck(step.check, snapshot);
    const kind = parseCheck(typedCheck(step.check, snapshot))?.kind;
    const undone = r === false && (kind === "field" || kind === "checked");
    const met = r === true || done?.has(i + 1) === true && !undone;
    return `${i + 1} ${met ? "\u2713" : r === false ? "\u2717" : "?"}`;
  }).join(" ");
}
function obviousAction(step, snapshot) {
  if (!step) return null;
  const c = parseCheck(step.check);
  const lines = parsedLines(snapshot);
  const q = JSON.stringify;
  const usable = (l) => Boolean(l.ref) && !/\[disabled\]/.test(l.flags ?? "");
  if (c?.kind === "field" && evaluateCheck(step.check, snapshot) === false) {
    const hits = scope(lines, c.section).filter(
      (l) => usable(l) && l.name === c.name && (l.role === c.role || c.role === "textbox" && l.role === "searchbox")
    );
    const hit = hits[0];
    if (hits.length !== 1 || !hit) return null;
    if (c.role === "combobox") return `select(${hit.ref},${q(c.value)})`;
    return c.value === "" ? `clear(${hit.ref})` : `type(${hit.ref},${q(c.value)})`;
  }
  if (c?.kind === "checked" && evaluateCheck(step.check, snapshot) === false) {
    const hits = scope(lines, c.section).filter(
      (l) => usable(l) && l.role === "checkbox" && l.name === c.name
    );
    if (hits.length !== 1) return null;
    return `${c.checked ? "check" : "uncheck"}(${hits[0]?.ref})`;
  }
  const m = step.title.match(/^(?:Click|Open) (.+)$/);
  if (m && (!c || ["text", "url", "heading"].includes(c.kind)) && evaluateCheck(step.check, snapshot) !== true) {
    const hits = lines.filter(
      (l) => usable(l) && (l.role === "button" || l.role === "link" || l.role === "tab") && l.name === m[1]
    );
    if (hits.length === 1) return `click(${hits[0]?.ref})`;
  }
  return null;
}
function mailSiteLink(step, snapshot, url = "") {
  if (!step || !(/@/.test(step.title) && /^(send|email|e-mail|mail|tell|notify|forward|reply|respond)\b/i.test(step.title) || /^(email|e-mail|mail)\s+[A-Z]/i.test(step.title) || /^(tell|notify|let)\s+[A-Z]/.test(step.title.replace(/^./, (c) => c.toLowerCase())) || /^(?:reply|respond|write back)\s+to\s+[A-Z]/i.test(step.title)))
    return null;
  const lines = snapshot.split("\n");
  const bar = lines.findIndex((l) => /- navigation "Your sites"/.test(l));
  if (bar < 0) return null;
  const hits = [];
  for (let i = bar + 1; i < lines.length; i += 1) {
    const m = /^\s+- link "([^"]*)" \[ref=(\w+)\]/.exec(lines[i] ?? "");
    if (!m) {
      if (!/^\s+- \/url:/.test(lines[i] ?? "")) break;
      continue;
    }
    const target = /- \/url: (\S+)/.exec(lines[i + 1] ?? "")?.[1] ?? "";
    if (/\bmail\b/i.test(m[1] ?? "") || /\bmail\b/i.test(target)) {
      let host = "";
      try {
        host = new URL(target).host;
      } catch {
        host = "";
      }
      hits.push({ ref: m[2] ?? "", host });
    }
  }
  if (hits.length !== 1) return null;
  let here = "";
  try {
    here = new URL(url).host;
  } catch {
    here = "";
  }
  if (!hits[0].host || hits[0].host !== here) return `click(${hits[0].ref})`;
  return composeControl(snapshot) ?? composeFill(step.title, snapshot);
}
function mailBarLink(snapshot, url = "") {
  const lines = snapshot.split("\n");
  const bar = lines.findIndex((l) => /- navigation "Your sites"/.test(l));
  if (bar < 0) return null;
  const hits = [];
  for (let i = bar + 1; i < lines.length; i += 1) {
    const m = /^\s+- link "([^"]*)" \[ref=(\w+)\]/.exec(lines[i] ?? "");
    if (!m) {
      if (!/^\s+- \/url:/.test(lines[i] ?? "")) break;
      continue;
    }
    const target = /- \/url: (\S+)/.exec(lines[i + 1] ?? "")?.[1] ?? "";
    if (/\bmail\b/i.test(m[1] ?? "") || /\bmail\b/i.test(target)) {
      let host = "";
      try {
        host = new URL(target).host;
      } catch {
        host = "";
      }
      hits.push({ ref: m[2] ?? "", host });
    }
  }
  if (hits.length !== 1) return null;
  let here = "";
  try {
    here = new URL(url).host;
  } catch {
    here = "";
  }
  return hits[0].host && hits[0].host === here ? null : `click(${hits[0].ref})`;
}
function subjectMessageLink(words, snapshot) {
  const lines = unquoteLines(snapshot).split("\n");
  const indent = (l) => l.match(/^\s*/)?.[0].length ?? 0;
  const want = words.map((w) => w.toLowerCase());
  let best = null;
  let top = 0;
  let tie = false;
  for (let i = 0; i < lines.length; i += 1) {
    const row = /^(\s*)- row\b/.exec(lines[i]);
    if (!row) continue;
    const block = [lines[i]];
    for (let j = i + 1; j < lines.length && indent(lines[j]) > row[1].length; j += 1)
      block.push(lines[j]);
    const text = block.join(" ").toLowerCase();
    const ref = block.map((l) => /- link "[^"]*"[^\n]*\[ref=([\w-]+)\]/.exec(l)?.[1]).find(Boolean);
    if (!ref) continue;
    const score = want.filter((w) => new RegExp(`\\b${w}`).test(text)).length;
    if (score > top) {
      top = score;
      best = ref;
      tie = false;
    } else if (score === top && score > 0) tie = true;
  }
  return top >= 2 && !tie && best ? `click(${best})` : null;
}
function plainName(name) {
  return (name ?? "").replace(/[\uE000-\uF8FF]/g, "").trim();
}
function boxValue(line) {
  return /\[ref=[^\]]+\][^:]*:\s*(.*)$/.exec(line.text)?.[1]?.trim() ?? "";
}
function composeFill(title, snapshot) {
  const lines = parsedLines(snapshot).filter((l) => l.ref && !/\[disabled\]/.test(l.flags ?? ""));
  const box = (name) => lines.filter((l) => /^(textbox|combobox)$/.test(l.role ?? "") && name.test(l.name ?? ""));
  const subject = box(/^subject$/i);
  if (subject.length !== 1) return null;
  const q = JSON.stringify;
  const address = /(?:^|[^\w.+-])([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/.exec(title)?.[1] ?? "";
  const [ask, foundRaw = ""] = title.split(" \u2014 found: ");
  const found = foundRaw.split(/; done: |\. Part of: /)[0]?.trim() ?? "";
  const core = (ask ?? "").trim();
  const to = box(/^to\b/i);
  if (address && !snapshot.includes(address) && to.length === 1) {
    const all = parsedLines(snapshot);
    const at = all.findIndex((l) => l.ref === to[0].ref);
    const inner = all.slice(at + 1).filter((_, i, rest) => rest.slice(0, i + 1).every((l) => l.indent > to[0].indent)).filter((l) => l.ref && /^(textbox|combobox)$/.test(l.role ?? "") && !l.name);
    return `type(${(inner.at(-1) ?? to[0]).ref},${q(address)})`;
  }
  if (!boxValue(subject[0]))
    return `type(${subject[0].ref},${q((found.split(";")[0] || core).slice(0, 80))})`;
  const body = box(/\b(body|message)\b/i).filter((l) => l !== subject[0] && l.role === "textbox");
  if (body.length === 1 && !boxValue(body[0]))
    return `type(${body[0].ref},${q(found ? `${found}

${core}` : core)})`;
  const send = lines.filter((l) => l.role === "button" && /^send$/i.test(plainName(l.name)));
  return send.length === 1 ? `click(${send[0].ref})` : null;
}
function composeControl(snapshot) {
  const lines = parsedLines(snapshot);
  const writing = lines.some(
    (l) => /^(textbox|combobox)$/.test(l.role ?? "") && /^(to|subject)\b/i.test(l.name ?? "")
  );
  if (writing) return null;
  for (const name of [/^compose mail to\b/i, /^compose$/i]) {
    const hits = lines.filter(
      (l) => l.ref && /^(link|button|menuitem)$/.test(l.role ?? "") && name.test(plainName(l.name))
    );
    if (hits.length === 1) return `click(${hits[0].ref})`;
  }
  return null;
}
function focusOf(plan, current) {
  return plan[current - 1]?.title ?? "";
}
function planLines(plan, current, withChecks = false) {
  return plan.map((step, index) => {
    const n = index + 1;
    const mark = n < current ? "[x]" : n === current ? "[>]" : "[ ]";
    return `${mark} ${n} ${step.title}${withChecks ? ` | check: ${step.check}` : ""}`;
  }).join("\n");
}
function pastLines(past, count = PAST_ACTIONS) {
  const shown = past.slice(-count);
  const offset = past.length - shown.length;
  return shown.map((entry, index) => `${offset + index + 1} ${entry}`).join("\n");
}
function pickedPastLines(past, picked) {
  return [...new Set(picked)].filter((index) => index >= 0 && index < past.length).sort((a, b) => a - b).map((index) => `${index + 1} ${past[index]}`).join("\n");
}
function plannerRequest({ goal, snapshot, done, reason }) {
  const lines = [`GOAL: ${goal}`, "AX:", boundedSnapshot(snapshot, goal)];
  if (done?.length) {
    lines.splice(
      1,
      0,
      "DONE:",
      done.map((step, i) => `[x] ${i + 1} ${step.title}`).join("\n"),
      `REASON: ${reason}`
    );
  }
  return lines.join("\n");
}
function plannerResponse(plan, firstNumber = 1) {
  return plan.map((step, index) => `${firstNumber + index} ${step.title} | check: ${step.check}`).join("\n");
}
function actorRequest({
  goal,
  plan,
  current,
  past,
  snapshot,
  ax,
  history
}) {
  return [
    `GOAL: ${goal}`,
    "PLAN:",
    planLines(plan, current),
    "PAST:",
    history || (past.length ? pastLines(past) : "(none)"),
    AGENT_IMAGE_MARKER,
    "AX:",
    ax ?? boundedSnapshot(snapshot, goal, focusOf(plan, current))
  ].join("\n");
}
function evaluatorRequest({
  goal,
  plan,
  current,
  past,
  last,
  snapshot,
  ax,
  history,
  done
}) {
  const prior = last === past.at(-1) ? past.slice(0, -1) : past;
  return [
    `GOAL: ${goal}`,
    "PLAN:",
    planLines(plan, current, true),
    `CHECKS: ${checkLines(plan, snapshot, done)}`,
    "PAST:",
    history || (prior.length ? pastLines(prior, 3) : "(none)"),
    `LAST: ${last}`,
    AGENT_IMAGE_MARKER,
    "AX:",
    ax ?? boundedSnapshot(snapshot, goal, focusOf(plan, current))
  ].join("\n");
}
var AGENT_ROLE_INSTRUCTIONS = {
  planner: [
    "You plan a web task for a browser agent. You get the goal and the page as an accessibility tree (AX).",
    'Reply with the plan only: one step per line, "<n> <step title> | check: <visible condition>".',
    'A step title says what to achieve (for example "Type headphones in Search"), not which ref to use.',
    "check names something visible on the page: a text, a field value, a page, a state.",
    "With DONE and REASON (a re-plan), return only the remaining steps; numbering continues after the last done step.",
    'If the goal is already met on this page, reply with one step: "1 Report <what> | check: <the text that shows it>".',
    "Do not answer the goal in the plan. No other text."
  ].join("\n"),
  actor: [
    "You are the hands of a browser agent. You get the goal, the plan ([>] marks the current step), past actions, a screenshot and the page (AX).",
    "Reply with exactly one action on one line, no other text. Use a ref from the AX, for example e42 or f3e17.",
    'Actions: click(ref)  type(ref,"text")  press("enter")  select(ref,"option")  check(ref)  uncheck(ref)  clear(ref)',
    '  scroll_down()  scroll_up()  scroll_to(ref)  back()  goto("https://...")  wait(2000)  wait_idle()',
    "Only use refs that are in the AX. Do not repeat an action that just failed; choose another way."
  ].join("\n"),
  evaluator: [
    "You check the progress of a browser agent after its last action. You get the goal, the plan with a check per step, CHECKS (which checks are met), past actions, LAST, a screenshot and the page (AX).",
    "Reply with exactly one verdict on one line, no other text:",
    "  continue(n)  on track; plan step n is the current step",
    '  success("answer")  the goal is met; the answer gives the fact itself from the page, or what was done',
    '  fail("why")  the goal cannot be met (the item does not exist, access is denied)',
    '  replan("why")  off track, stuck, or the page is not what the plan expected',
    '  takeover("why")  the user must act: login, password, CAPTCHA, payment, a choice only the user can make',
    "Judge from the screenshot and AX, not from the action result. success needs the evidence visible on the page."
  ].join("\n"),
  answerer: [
    "You get a goal and the final page of a finished browser task.",
    "Reply with the complete answer to the goal, copied from the page (exact names, prices, numbers). The answer text only."
  ].join("\n")
};
var AGENT_ANSWER_TASK = "TASK: write the complete answer to the goal from this page.";
function answerRequest({ goal, snapshot }) {
  return [`GOAL: ${goal}`, AGENT_ANSWER_TASK, "AX:", boundedSnapshot(snapshot, goal)].join("\n");
}
function stripStateMarks(line) {
  let out = "";
  let pos = 0;
  while (pos < line.length) {
    const open = line.indexOf("[", pos);
    if (open < 0) {
      out += line.slice(pos);
      break;
    }
    const close = line.indexOf("]", open + 1);
    if (close < 0) {
      out += line.slice(pos);
      break;
    }
    const tag = line.slice(open + 1, close);
    if (tag.startsWith("ref") || tag.startsWith("cursor") || tag.startsWith("active")) {
      out = (out + line.slice(pos, open).trimEnd()).trimEnd();
      pos = close + 1;
    } else {
      out += line.slice(pos, open + 1);
      pos = open + 1;
    }
  }
  return out;
}
function stateLines(snapshot) {
  return new Set(
    snapshot.split("\n").map((line) => stripStateMarks(line).replace(/\d/g, "#").trim()).filter(Boolean)
  );
}
var OVERLAY_LINE = /^-? ?'?(dialog|alertdialog|alert|status|menu|menubar|listbox|tooltip)\b/;
var STATE_MARK = /\[(expanded|checked|selected|pressed)[^\]]*\]/;
function pageChanged(before, after) {
  const a = stateLines(before);
  const b = stateLines(after);
  const diff = [...a].filter((line) => !b.has(line)).concat([...b].filter((line) => !a.has(line)));
  return diff.length >= 3 || diff.some((line) => OVERLAY_LINE.test(line) || STATE_MARK.test(line));
}
function pageStateKey(snapshot, url = "", scrollY = 0) {
  let hash = 0;
  for (const char of [...stateLines(snapshot)].sort().join("\n"))
    hash = hash * 31 + char.charCodeAt(0) | 0;
  return `${url}#${Math.round(scrollY / 200)}#${hash}`;
}
var ASKS = /\b(tell me|what|which|who|how (many|much)|find|name|list|price|when|where|report)\b/i;
var SELF_REPORT = /^(i\s+)?(opened|clicked|searched|navigated|went|scrolled|typed|showing|displayed|viewed|search results|results for|the page (shows|is|has))\b/i;
var answerWords = (text) => String(text).toLowerCase().replace(/[^a-z0-9₹$€.%]+/g, " ").trim();
function answerNotBacked(goal, answer, snapshot) {
  if (!ASKS.test(goal.replace(/\b(do|did|does|doing) what\b/gi, ""))) return null;
  const text = String(answer ?? "").trim();
  if (text.length < 2) return "empty answer";
  if (SELF_REPORT.test(text)) return "describes an action, not an answer";
  const raw = String(snapshot).replace(/(\d),(?=\d)/g, "$1");
  const missing = (text.replace(/(\d),(?=\d)/g, "$1").match(/\d+(\.\d+)?/g) ?? []).filter(
    (n) => !raw.includes(n)
  );
  if (missing.length) return `numbers not on the page: ${missing.slice(0, 3).join(", ")}`;
  const page = answerWords(snapshot);
  const words = answerWords(text).split(" ").filter((word) => word.length > 2);
  if (words.length && words.filter((word) => page.includes(word)).length / words.length < 0.6) {
    return "most words are not on the page";
  }
  return null;
}
function splitAtImage(request) {
  const at = request.indexOf(AGENT_IMAGE_MARKER);
  if (at < 0) return { before: request, after: "" };
  return { before: request.slice(0, at), after: request.slice(at + AGENT_IMAGE_MARKER.length) };
}
function mailPerson(title) {
  if (/@/.test(title)) return null;
  const trimmed = title.trim();
  const prefix = /^(?:email|e-mail|mail|send|tell|notify|forward|write to|reply to)\s+/i.exec(trimmed);
  const rest = prefix ? trimmed.slice(prefix[0].length) : "";
  return /^([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\b/.exec(rest)?.[1] ?? null;
}
function messageFrom(title) {
  const t = title.trim();
  if (!/^(?:open|read|find|check|view|look at)\b/i.test(t)) return null;
  const name = "([A-Z][a-z]+(?:\\s[A-Z][a-z]+)?)";
  const own = new RegExp(
    `\\b${name}'s\\s+(?:latest\\s+|last\\s+|new\\s+)?(?:e-?mail|message|mail|reply|quote)\\b`
  ).exec(t)?.[1];
  const from = new RegExp(`\\b(?:e-?mail|message|mail|reply)\\s+from\\s+${name}`).exec(t)?.[1];
  return own ?? from ?? null;
}
function addressFor(name, text) {
  const first = name.split(/\s+/)[0];
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const link = new RegExp(
    `- link "${esc(first)}[^"]*"[^\\n]*\\n\\s*- /url: mailto:([\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+)`
  ).exec(text)?.[1];
  if (link) return link;
  const angle = new RegExp(
    `\\b${esc(first)}[^<\\n]{0,30}<([\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+)>`
  ).exec(text)?.[1];
  if (angle) return angle;
  return new RegExp(`\\b(${esc(first.toLowerCase())}(?:[._-][a-z]+)?@[\\w-]+(?:\\.[\\w-]+)+)`).exec(
    text
  )?.[1] ?? null;
}
function unquoteLines(snapshot) {
  return snapshot.replace(
    /^(\s*- )'(.*)'(:?)\s*$/gm,
    (_m, lead, body, colon) => `${lead}${body.replace(/''/g, "'")}${colon}`
  );
}
function personMessageLink(name, snapshot) {
  const lines = unquoteLines(snapshot).split("\n");
  const first = name.split(/\s+/)[0].toLowerCase();
  const indent = (l) => l.match(/^\s*/)?.[0].length ?? 0;
  for (let i = 0; i < lines.length; i += 1) {
    const row = /^(\s*)- row\b(?: "([^"]*)")?/.exec(lines[i]);
    if (!row) continue;
    const block = [];
    for (let j = i + 1; j < lines.length && indent(lines[j]) > row[1].length; j += 1)
      block.push(lines[j]);
    const first_ = row[2] ?? /- (?:cell|text|generic)\b(?: "([^"]*)"|[^:]*:\s*(.+))/.exec(block.join("\n"))?.slice(1).find(Boolean) ?? "";
    if (!first_.toLowerCase().startsWith(first)) continue;
    const ref = block.map((l) => /- link "[^"]*"[^\n]*\[ref=([\w-]+)\]/.exec(l)?.[1]).find(Boolean);
    if (ref) return `click(${ref})`;
  }
  return null;
}
var recordWord = (w) => w.toLowerCase().replace(/(?:ing|ed|es|s|e)$/, "");
var RECORD_VERBS = new Set(
  "answer reply respond make close open mark set assign move update change edit fix tag flag solve resolve archive delete remove send take handle triage urgent mine high low normal one".split(" ").map(recordWord)
);
function partThing(part) {
  const own = part.split(/ \(done when:|\. Part of: /)[0] ?? part;
  const clause = own.includes(": ") ? own.slice(own.lastIndexOf(": ") + 2) : own;
  if (/^\s*(?:add|create|new|write|compose|post|draft)\b/i.test(clause)) return null;
  const m = /\bthe\s+([a-z][a-z' -]*)/i.exec(clause);
  if (!m) return null;
  const words = (m[1].split(/\s(?:and|to|as|with|for|from|on|in|by|so|then)\b/i)[0] ?? "").match(
    /[a-z]{3,}/gi
  ) ?? [];
  const stems = [...new Set(words.map(recordWord))].filter(
    (w) => w.length >= 3 && w !== "the" && !RECORD_VERBS.has(w)
  );
  return stems.length ? stems : null;
}
function thingScore(stems, text) {
  const words = new Set((text.match(/[a-z]{3,}/gi) ?? []).map(recordWord));
  return stems.filter((s) => words.has(s)).length;
}
function recordRows(snapshot, url = "") {
  let base;
  try {
    base = new URL(url);
  } catch {
    return [];
  }
  const here = base.pathname.replace(/\/+$/, "");
  const lines = unquoteLines(snapshot).split("\n");
  const rows = [];
  for (let i = 0; i < lines.length; i += 1) {
    const row = /^(\s*)- row(?: "([^"]*)")?(?=[\s:[]|$)/.exec(lines[i] ?? "");
    if (!row) continue;
    const at = row[1].length;
    let end = i + 1;
    while (end < lines.length && (lines[end].match(/^\s*/)?.[0].length ?? 0) > at) end += 1;
    const text = row[2] ?? lines.slice(i + 1, end).map((l) => /- (?:cell|link|text|gridcell)(?: "([^"]*)"|: (.+))/.exec(l)).map((m) => m?.[1] ?? m?.[2] ?? "").filter(Boolean).join(" ");
    for (let j = i + 1; j < end; j += 1) {
      const target = /- \/url: (\S+)/.exec(lines[j] ?? "")?.[1];
      if (!target) continue;
      let href;
      try {
        href = new URL(target, base);
      } catch {
        continue;
      }
      const path = href.pathname.replace(/\/+$/, "");
      if (href.host === base.host && path.startsWith(`${here}/`) && !path.slice(here.length + 1).includes("/")) {
        rows.push({ text, href: href.toString() });
        break;
      }
    }
  }
  return new Set(rows.map((r) => r.href)).size >= 3 ? rows : [];
}
function askedValuesUnset(part, snapshot) {
  return askedUnset(part, snapshot).map((x) => x.name);
}
function askedValueMoves(part, snapshot) {
  return askedUnset(part, snapshot).filter((x) => x.ref).map((x) => `select(${x.ref}, ${JSON.stringify(x.name)})`);
}
function saveAfter(ref, snapshot) {
  const lines = unquoteLines(snapshot).split("\n");
  const at = lines.findIndex((l) => l.includes(`[ref=${ref}]`));
  if (at < 0) return null;
  for (let i = at + 1; i < Math.min(lines.length, at + 60); i += 1) {
    const b = /^\s*- button "([^"]*)"[^\n]*\[ref=([\w]+)\]/.exec(lines[i] ?? "");
    if (!b) continue;
    return /\b(save|update|submit|apply|confirm|done|ok|send)\b/i.test(b[1]) && !/\b(merge|delete|remove|search|find|filter|sort|cancel)\b/i.test(b[1]) ? `click(${b[2]})` : null;
  }
  return null;
}
function askedUnset(part, snapshot) {
  const own = (part.split(/ \(done when:|\. Part of: /)[0] ?? part).replace(
    /\bthe\s+[a-z][a-z' -]*?(?=\s+(?:urgent|and|to|as|with|for|from|on|in|by|so|then)\b|$)/i,
    " "
  );
  const asked = new Set((own.match(/[a-z]{3,}/gi) ?? []).map(recordWord));
  const lines = snapshot.split("\n");
  if (/\b(?:mine|me|myself)\b/i.test(own)) {
    const out2 = lines.findIndex((l) => /- link "(?:sign|log) ?out"/i.test(l));
    const name = lines.slice(Math.max(0, out2 - 3), out2).map((l) => /- text: ([A-Za-z][A-Za-z.' -]{1,30}?)\s*[·|•-]?\s*$/.exec(l)?.[1]).filter(Boolean).pop();
    if (out2 >= 0 && name) asked.add(recordWord(name.split(/\s+/)[0]));
  }
  const out = [];
  for (let i = 0; i < lines.length; i += 1) {
    const box = /^(\s*)- combobox\b/.exec(lines[i] ?? "");
    if (!box) continue;
    const at = box[1].length;
    const options = [];
    for (let j = i + 1; j < lines.length && (lines[j].match(/^\s*/)?.[0].length ?? 0) > at; j += 1) {
      const line = lines[j] ?? "";
      const o = /- option "([^"]*)"/.exec(line);
      if (o) options.push({ name: o[1], selected: line.includes("[selected]", o.index + o[0].length) });
    }
    let wanted = options.filter(
      (o) => (o.name.split(/\s+/).length === 1 || /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(o.name)) && asked.has(recordWord(o.name.split(/\s+/)[0]))
    );
    if (!wanted.length && /\b(?:answer|reply|respond)\b/i.test(own) && options.some((o) => o.selected && /^(?:open|new|unanswered|unread|to do)$/i.test(o.name))) {
      const waiting = options.filter(
        (o) => /^(?:pending|waiting(?: on [a-z]+)?|awaiting(?: [a-z]+)?|replied|answered)$/i.test(o.name)
      );
      if (waiting.length) wanted = [waiting[0]];
    }
    if (wanted.length === 1 && !wanted[0].selected)
      out.push({ name: wanted[0].name, ref: /\[ref=(\w+)\]/.exec(lines[i] ?? "")?.[1] ?? "" });
  }
  return out;
}
function listRows(snapshot) {
  const lines = unquoteLines(snapshot).split("\n");
  const out = [];
  for (let i = 0; i < lines.length; i += 1) {
    const row = /^(\s*)- row(?: "([^"]*)")?(?=[\s:[]|$)/.exec(lines[i] ?? "");
    if (!row) continue;
    if (row[2]) {
      out.push(row[2]);
      continue;
    }
    const at = row[1].length;
    const cells = [];
    for (let j = i + 1; j < lines.length && (lines[j].match(/^\s*/)?.[0].length ?? 0) > at; j += 1) {
      const m = /- (?:cell|gridcell|link|text)(?: "([^"]*)"|: (.+))/.exec(lines[j] ?? "");
      if (m) cells.push(m[1] ?? m[2] ?? "");
    }
    if (cells.length) out.push(cells.join(" "));
  }
  return out.filter((t) => t.trim().length > 0);
}
function mixedSelectAll(control, thing, snapshot) {
  if (!thing?.length || !/^(?:select all|all|check all|select all (?:rows|items|messages|conversations))$/i.test(
    control.trim()
  ))
    return null;
  const rows = listRows(snapshot);
  if (rows.length < 2) return null;
  const fits = rows.filter((r) => thingScore(thing, r) > 0).length;
  return fits > 0 && fits < rows.length ? `${rows.length - fits} of the ${rows.length} rows shown are not ${thing.join(" ")}: narrow the list to them first (search or filter), then select` : null;
}
function narrowList(texts, snapshot) {
  const word = texts.map((t) => /\b(?:all|every|each)\s+(?:of\s+)?(?:the\s+|my\s+)?([a-z]{3,})/i.exec(t)?.[1]).find(Boolean);
  const thing = word ? partThing(`the ${word}`) : null;
  if (!thing?.length) return null;
  const rows = listRows(snapshot);
  const fits = rows.filter((r) => thingScore(thing, r) > 0).length;
  if (rows.length < 2 || fits === 0 || fits === rows.length) return null;
  const box = parsedLines(snapshot).find(
    (l) => l.ref && !/\[disabled\]/.test(l.flags ?? "") && (l.role === "searchbox" || l.role === "textbox" && /search|filter|find/i.test(l.name ?? ""))
  );
  if (!box) return null;
  const value = /: (.+)$/.exec(box.text)?.[1] ?? "";
  return thingScore(thing, value) > 0 ? 'press("enter")' : `type(${box.ref},${JSON.stringify(thing[0])})`;
}
function selectionMissing(title, snapshot) {
  if (!/^select\s+(?:all|every|each)\b/i.test(title.trim())) return false;
  const lines = unquoteLines(snapshot).split("\n");
  const rows = lines.filter((l) => /^\s*- row\b/.test(l));
  if (!rows.length) return false;
  return !rows.some((l) => /\[(?:selected|checked)\]/.test(l)) && !lines.some((l) => /^\s*- checkbox\b.*\[checked\]/.test(l));
}
var bare = (name) => (name ?? "").replace(/[^\p{L}\p{N}.\s-]/gu, " ").replace(/\s+/g, " ").trim();
function rowStates(snapshot) {
  const lines = unquoteLines(snapshot).split("\n");
  const out = [];
  for (let i = 0; i < lines.length; i += 1) {
    const row = /^(\s*)- row(?: "([^"]*)")?(?=[\s:[]|$)/.exec(lines[i] ?? "");
    if (!row) continue;
    const at = row[1].length;
    let selected = /\[(?:selected|checked)\]/.test(lines[i]);
    const cells = [];
    for (let j = i + 1; j < lines.length && (lines[j].match(/^\s*/)?.[0].length ?? 0) > at; j += 1) {
      if (/^\s*- checkbox\b.*\[checked\]/.test(lines[j])) selected = true;
      const m = /- (?:cell|gridcell|link|text)(?: "([^"]*)"|: (.+))/.exec(lines[j] ?? "");
      if (m) cells.push(m[1] ?? m[2] ?? "");
    }
    const text = row[2] || cells.join(" ");
    if (text.trim()) out.push({ text, selected });
  }
  return out;
}
function bulkMove(texts, snapshot) {
  const said = texts.find(
    (t) => /\b(?:archive|move)\b[^.]*\b(?:all|every|each)\b/i.test(t) || /\b(?:all|every|each)\b[^.]*\b(?:archive|move)\b/i.test(t)
  );
  if (!said) return null;
  const word = /\b(?:all|every|each)\s+(?:of\s+)?(?:the\s+|my\s+)?([a-z]{3,})/i.exec(said)?.[1];
  const thing = word ? partThing(`the ${word}`) : null;
  const folder = /\barchive\b/i.test(said) ? "archive" : /\bmove\b[^.]*?\bto\s+(?:the\s+|my\s+)?([a-z]+)/i.exec(said)?.[1]?.toLowerCase();
  if (!thing?.length || !folder) return null;
  const rows = rowStates(snapshot);
  if (!rows.length || !rows.every((r) => thingScore(thing, r.text) > 0)) return null;
  if (unquoteLines(snapshot).split("\n").some(
    (l) => /^\s*- (?:treeitem|tab|link|option)\b.*\[(?:selected|current[^\]]*)\]/.test(l) && bare(/"([^"]*)"/.exec(l)?.[1]).toLowerCase().split(" ")[0] === folder
  ))
    return null;
  const lines = parsedLines(snapshot);
  const usable = (l) => Boolean(l.ref) && !/\[disabled\]/.test(l.flags ?? "");
  const above = (i, test) => {
    let indent = lines[i].indent;
    for (let k = i - 1; k >= 0; k -= 1) {
      if (lines[k].indent >= indent) continue;
      indent = lines[k].indent;
      const m = /^\s*- ([a-z]+)(?: "([^"]*)")?/.exec(lines[k].text);
      if (m && test(m[1], bare(m[2]))) return true;
    }
    return false;
  };
  const find = (re, roles, where) => lines.find(
    (l, i) => usable(l) && roles.includes(l.role ?? "") && re.test(bare(l.name)) && (!where || where(i))
  );
  const click = (l, last = false) => l ? { action: `click(${l.ref})`, last, thing } : null;
  if (!rows.every((r) => r.selected)) {
    return click(find(/^select all$/i, ["checkbox", "button", "menuitem", "link"])) ?? click(
      find(/^all$/i, ["button", "menuitem", "link"], (i) => above(i, (role) => role === "menu"))
    ) ?? click(find(/^select$/i, ["link", "button", "menuitem"]));
  }
  const named = new RegExp(`^${folder}$`, "i");
  return click(find(named, ["button"]), true) ?? click(
    find(
      named,
      ["link", "menuitem", "option", "button"],
      (i) => above(i, (_, name) => /^move to\b/i.test(name))
    ),
    true
  ) ?? click(find(/^move to\b/i, ["button", "menuitem"])) ?? click(find(/^more$/i, ["button"]));
}
function cannedPick(part, snapshot) {
  if (!/\b(?:answer|reply|respond|write back)\b/i.test(part)) return null;
  const lines = unquoteLines(snapshot).split("\n");
  const indentOf = (l) => l.match(/^\s*/)?.[0].length ?? 0;
  const CANNED = /\b(?:canned|template|saved repl|quick repl|macro)/i;
  const at = lines.findIndex(
    (l, i) => /^\s*- combobox\b/.test(l) && /\[ref=/.test(l) && (CANNED.test(l) || CANNED.test(lines[i - 1] ?? ""))
  );
  if (at < 0) return null;
  const ref = /\[ref=([^\]]+)\]/.exec(lines[at])[1];
  const options = [];
  for (let j = at + 1; j < lines.length && indentOf(lines[j]) > indentOf(lines[at]); j += 1) {
    const o = /^\s*- option "([^"]+)"/.exec(lines[j]);
    if (o && /[a-z]{3}/i.test(o[1]) && !/^choose|^select|^none/i.test(o[1])) options.push(o[1]);
  }
  if (!options.length) return null;
  if (lines.some((l) => /^\s*- textbox "[^"]*(?:repl|answer|response)[^"]*"[^:]*: \S/i.test(l)))
    return null;
  const stems = (t) => (t.toLowerCase().match(/[a-z]{4,}/g) ?? []).map((w) => w.slice(0, 5));
  const best = (text) => {
    const want = new Set(stems(text));
    const scored = options.map((o) => ({ o, n: stems(o).filter((w) => want.has(w)).length }));
    const top = Math.max(...scored.map((s) => s.n));
    const hits = scored.filter((s) => s.n === top);
    return top > 0 && hits.length === 1 ? hits[0].o : null;
  };
  const asks = lines.map(
    (l) => /^\s*- (?:paragraph|text|generic|listitem)(?: "[^"]*")?(?: \[[^\]]*\])*: (.+)$/.exec(
      l
    )?.[1] ?? ""
  ).flatMap((t) => t.split(/(?<=[.?!])\s+/)).filter((s) => /\bplease\b|\?\s*$/i.test(s)).join(" ");
  const pick = best(part.replace(/\b(?:answer|reply|respond|write back|to|the|that)\b/gi, " ")) ?? (asks ? best(asks) : null);
  return pick ? `select(${ref}, ${JSON.stringify(pick)})` : null;
}
function subjectThing(task) {
  const m = /\b(?:my|the|our)\s+((?:[a-z]+\s+){0,3}?[a-z]+)\s+(?:was|were|is|are|has been|have been|got)\s+([a-z]+ed)\b/i.exec(
    task
  );
  if (!m) return null;
  const words = `${m[1]} ${m[2]}`.match(/[a-z]{3,}/gi) ?? [];
  const stems = [...new Set(words.map(recordWord))].filter(
    (w) => w.length >= 3 && !RECORD_VERBS.has(w)
  );
  return stems.length >= 2 ? stems : null;
}
var NUMBER_WORDS = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  ten: 10,
  fourteen: 14,
  thirty: 30
};
function dueRows(part, snapshot, url) {
  if (!/\b(?:every|each|all|any)\b/i.test(part)) return null;
  const m = /\b(more than|over|older than|at least|beyond|past)\s+(\d+|a|an|one|two|three|four|five|six|seven|ten|fourteen|thirty)\s+(day|week|month)s?\b/i.exec(
    part
  );
  if (!m) return null;
  const n = /^\d+$/.test(m[2]) ? Number(m[2]) : NUMBER_WORDS[m[2].toLowerCase()] ?? 0;
  const unit = /^week/i.test(m[3]) ? 7 : /^month/i.test(m[3]) ? 30 : 1;
  const limit = n * unit;
  const inclusive = /^at least$/i.test(m[1]);
  return recordRows(snapshot, url).map((r) => {
    const hit = /\b(?:overdue|late|past due)\s+(?:by\s+)?(\d+)\s+(day|week)s?\b|\b(\d+)\s+(day|week)s?\s+(?:overdue|late|past due|old|ago)\b/i.exec(
      r.text
    );
    const v = hit ? Number(hit[1] ?? hit[3]) * (/^week/i.test(hit[2] ?? hit[4] ?? "") ? 7 : 1) : -1;
    return { ...r, days: v };
  }).filter((r) => r.days >= 0 && (inclusive ? r.days >= limit : r.days > limit));
}
function partButton(part, snapshot) {
  const stems = (part.toLowerCase().match(/[a-z]{5,}/g) ?? []).map((w) => w.slice(0, 6)).filter((w) => !/^(?:every|which|whose|their|invoi|client|custom|overd|month|weeks?)$/.test(w));
  const hits = parsedLines(snapshot).filter(
    (l) => l.ref && l.role === "button" && !/\[disabled\]/.test(l.flags ?? "") && (bare(l.name).toLowerCase().match(/[a-z]{5,}/g) ?? []).some((w) => stems.includes(w.slice(0, 6)))
  );
  return hits.length === 1 ? `click(${hits[0].ref})` : null;
}
function moneyTotal(texts) {
  let sum = 0;
  let sign = "";
  for (const t of texts) {
    const all = [...t.matchAll(/([$€£])\s?(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/g)];
    if (all.length !== 1) return null;
    sign = all[0][1];
    sum += Number(all[0][2].replace(/,/g, ""));
  }
  return texts.length ? `${sign}${sum.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : null;
}
function checkoutMove(snapshot) {
  const lines = parsedLines(snapshot).filter((l) => l.ref && !/\[disabled\]/.test(l.flags ?? ""));
  const find = (re, roles) => lines.find((l) => roles.includes(l.role ?? "") && re.test(bare(l.name)));
  const hit = find(
    /^(?:place (?:my )?order|complete (?:my )?(?:order|purchase)|confirm (?:order|purchase)|buy now|pay now|submit order)$/i,
    ["button"]
  ) ?? find(/^(?:proceed to checkout|go to checkout|checkout|check out)$/i, ["link", "button"]) ?? find(/^(?:cart|basket|bag|view cart|your cart|view basket)(?:\s*\(\d+\))?$/i, [
    "link",
    "button"
  ]);
  return hit ? `click(${hit.ref})` : null;
}
function requirements(text) {
  const r = {};
  const inch = /\b(\d{2})(?:\s?-?\s?inch(?:es)?\b|\s?")/i.exec(text);
  if (inch) r.inch = Number(inch[1]);
  const stars = /\b(?:at least|minimum(?: of)?|min\.?)\s*(\d(?:\.\d)?)\s*(?:stars?|★)|\b(\d(?:\.\d)?)\s*\+\s*(?:stars?|★)|\b(\d(?:\.\d)?)\s*(?:stars?|★)\s*(?:or (?:more|better|higher|above)|and up)/i.exec(
    text
  );
  if (stars) r.minRating = Number(stars[1] ?? stars[2] ?? stars[3]);
  const price = /\b(under|below|less than|cheaper than|up to|no more than|max(?:imum)?|at most)\s*[$€£]\s?(\d[\d,]*(?:\.\d{2})?)/i.exec(
    text
  );
  if (price) {
    r.maxPrice = Number(price[2].replace(/,/g, ""));
    r.below = /^(?:under|below|less than|cheaper than)$/i.test(price[1]);
  }
  if (/\b(?:best value|cheapest|lowest price|least expensive|best price)\b/i.test(text))
    r.choose = "price";
  else if (/\b(?:best rated|highest rated|top rated|best reviews?)\b/i.test(text))
    r.choose = "rating";
  const n = [r.inch, r.minRating, r.maxPrice].filter((v) => v !== void 0).length;
  return n >= 2 ? r : null;
}
function requirementPick(text, snapshot) {
  const req = requirements(text);
  if (!req) return null;
  const lines = unquoteLines(snapshot).split("\n");
  const items = [];
  for (let i = 0; i < lines.length; i += 1) {
    const link = /^(\s*)- link "([^"]+)" \[ref=([^\]]+)\]/.exec(lines[i]);
    if (!link) continue;
    const near = lines.slice(i + 1, i + 7).filter((l) => !/- link "/.test(l)).join(" ");
    const price = /[$€£]\s?(\d[\d,]*(?:\.\d{2})?)/.exec(near);
    const rating = /★\s*(\d(?:\.\d)?)|\b(\d\.\d)\s*(?:stars?|★|\/\s*5)/.exec(near);
    if (!price) continue;
    items.push({
      ref: link[3],
      name: link[2],
      price: Number(price[1].replace(/,/g, "")),
      rating: rating ? Number(rating[1] ?? rating[2]) : NaN
    });
  }
  if (items.length < 2) return null;
  const fits = items.filter(
    (x) => (req.inch === void 0 || new RegExp(`\\b${req.inch}(?:\\s?-?\\s?inch|\\s?")`, "i").test(x.name)) && (req.minRating === void 0 || x.rating >= req.minRating) && (req.maxPrice === void 0 || (req.below ? x.price < req.maxPrice : x.price <= req.maxPrice))
  );
  if (!fits.length) return null;
  const ranked = req.choose === "price" ? [...fits].sort((a, b) => a.price - b.price) : req.choose === "rating" ? [...fits].sort((a, b) => b.rating - a.rating) : fits;
  if (!req.choose && fits.length > 1) return null;
  const pick = ranked[0];
  return { action: `click(${pick.ref})`, name: pick.name };
}
function siteBarLink(title, snapshot) {
  const lines = snapshot.split("\n");
  const bar = lines.findIndex((l) => /- navigation "Your sites"/.test(l));
  if (bar < 0) return null;
  for (let i = bar + 1; i < lines.length; i += 1) {
    const m = /^\s+- link "([^"]*)" \[ref=(\w+)\]/.exec(lines[i] ?? "");
    if (!m) {
      if (!/^\s+- \/url:/.test(lines[i] ?? "")) break;
      continue;
    }
    if (m[1].trim().toLowerCase() === title.trim().toLowerCase()) return `click(${m[2]})`;
  }
  return null;
}
function bodyEmpty(snapshot) {
  const lines = unquoteLines(snapshot).split("\n");
  const at = lines.findIndex(
    (l) => /^\s*- textbox\b[^:]*(?:body|message|compose|reply|content)/i.test(l) || /^\s*- textbox\b/.test(l) && /\[multiline\]/.test(l)
  );
  if (at < 0) return false;
  const indent = lines[at].match(/^\s*/)?.[0].length ?? 0;
  const own = [/: (.*)$/.exec(lines[at])?.[1] ?? ""];
  for (let j = at + 1; j < lines.length && (lines[j].match(/^\s*/)?.[0].length ?? 0) > indent; j += 1)
    own.push(lines[j].replace(/^\s*- (?:text|paragraph|generic)(?: \[[^\]]*\])*:?\s*/, ""));
  const words = own.join("\n").replace(/\\n/g, "\n").split("\n").map((l) => l.replace(/^\s*["']|["']\s*$/g, "")).filter((l) => !/^\s*>/.test(l) && !/^\s*On .{4,80} wrote:\s*$/.test(l)).join(" ").match(/[A-Za-z]{2,}/g) ?? [];
  return words.length < 3;
}
function hubLinks(snapshot) {
  const lines = snapshot.split("\n");
  const at = lines.findIndex((l) => /^\s*- main\b/.test(l));
  if (at < 0) return [];
  const depth = lines[at].match(/^\s*/)[0].length;
  const paths = [];
  let inLink = -1;
  for (let i = at + 1; i < lines.length; i += 1) {
    const line = lines[i];
    const indent = line.match(/^\s*/)[0].length;
    if (indent <= depth) break;
    if (inLink >= 0 && indent <= inLink) inLink = -1;
    const url = /^\s*- \/url: (\S+)\s*$/.exec(line);
    if (url) {
      if (/^\/(?!\/)/.test(url[1]) && !/log ?out|sign ?out/i.test(url[1]) && !paths.includes(url[1]) && url[1] !== "/")
        paths.push(url[1]);
      continue;
    }
    if (inLink >= 0) continue;
    if (/^\s*- '?link\b/.test(line)) {
      inLink = indent;
      continue;
    }
    if (/^\s*- '?heading "/.test(line)) continue;
    if (/^\s*- '?(?:generic|list|listitem|navigation|img|group)\b(?: "[^"]*")?(?: \[[^\]]*\])*:?\s*$/.test(
      line
    ))
      continue;
    return [];
  }
  return paths.length >= 3 ? paths : [];
}
function extractSiteName(step) {
  const trimmed = step.trim();
  const head = /^(?:please\s+)?(?:go|navigate|switch|head|move|open|visit|return|log ?in)(?:\s+back)?(?:\s+(?:to|into|on))?(?:\s+(?:the|my))?\s+/i.exec(
    trimmed
  );
  if (!head) return null;
  let named = trimmed.slice(head[0].length).toLowerCase();
  for (const suffix of [" site", " app", " website", " account"]) {
    if (named.endsWith(suffix)) {
      const prefix = named.slice(0, -suffix.length).trimEnd();
      if (prefix) named = prefix;
      break;
    }
  }
  let end = named.length;
  while (end > 0 && ".,;:!".includes(named[end - 1])) end -= 1;
  named = named.slice(0, end).trim();
  return named || null;
}
function siteStepLink(step, snapshot, url = "") {
  const named = extractSiteName(step);
  const lines = snapshot.split("\n");
  const bar = lines.findIndex((l) => /- navigation "Your sites"/.test(l));
  if (bar < 0 || !named) return null;
  let here = "";
  try {
    here = new URL(url).host;
  } catch {
    here = "";
  }
  const hits = [];
  for (let i = bar + 1; i < lines.length; i += 1) {
    const link = /^\s+- link "([^"]*)" \[ref=(\w+)\]/.exec(lines[i] ?? "");
    if (!link) {
      if (!/^\s+- \/url:/.test(lines[i] ?? "")) break;
      continue;
    }
    const title = link[1].toLowerCase().trim();
    const last = title.split(/\s+/).at(-1) ?? "";
    let host = "";
    try {
      host = new URL(/- \/url: (\S+)/.exec(lines[i + 1] ?? "")?.[1] ?? "").host;
    } catch {
      host = "";
    }
    if ((named === title || named === last) && host && host !== here) hits.push(`click(${link[2]})`);
  }
  return hits.length === 1 ? hits[0] : null;
}
function siteStepTitle(step, titles) {
  const named = extractSiteName(step);
  if (!named) return null;
  const hits = titles.filter(
    (t) => named === t.toLowerCase().trim() || named === (t.toLowerCase().trim().split(/\s+/).at(-1) ?? "")
  );
  return hits.length === 1 ? hits[0] : null;
}
function partSiteLink(part, snapshot, url = "") {
  const words = new Set(part.toLowerCase().match(/[a-z]{3,}/g) ?? []);
  const lines = snapshot.split("\n");
  const bar = lines.findIndex((l) => /- navigation "Your sites"/.test(l));
  if (bar < 0) return null;
  let here = "";
  try {
    here = new URL(url).host;
  } catch {
    here = "";
  }
  const hits = [];
  for (let i = bar + 1; i < lines.length; i += 1) {
    const link = /^\s+- link "([^"]*)" \[ref=(\w+)\]/.exec(lines[i] ?? "");
    if (!link) {
      if (!/^\s+- \/url:/.test(lines[i] ?? "")) break;
      continue;
    }
    const last = link[1].toLowerCase().trim().split(/\s+/).at(-1) ?? "";
    let host = "";
    try {
      host = new URL(/- \/url: (\S+)/.exec(lines[i + 1] ?? "")?.[1] ?? "").host;
    } catch {
      host = "";
    }
    if (last.length >= 3 && words.has(last) && host && host !== here) hits.push(`click(${link[2]})`);
  }
  return hits.length === 1 ? hits[0] : null;
}
function listBuyAsk(task) {
  const text = task.split(/ Known: /)[0] ?? task;
  const tail = /\bthat\s+(?:are|is)(?:\s+not|n['’]t)(?:\s+already)?\s+(?:in|on)\s+(?:my|the)\s+([A-Za-z][\w-]*)\s+(?:file|list|note|document|doc)\b/i.exec(
    text
  );
  if (!tail) return null;
  const beforeThat = text.slice(0, tail.index).trimEnd();
  const head = /\b(?:order|buy|get|purchase)(?:\s+all)?(?:\s+of)?(?:\s+the)?\s+([a-z]+)\s+(?:for|of|in)(?:\s+(?:the|my))?(?:\s+[a-z]+'s)?\s+(\S.*)$/i.exec(
    beforeThat
  );
  if (!head) return null;
  return { noun: head[1].toLowerCase(), thing: head[2].trim(), exclude: tail[1] };
}
function firstQuoted(line) {
  const start = line.indexOf('"');
  if (start < 0) return null;
  for (let i = start + 1; i < line.length; i += 1) {
    if (line[i] === "\\") {
      i += 1;
      continue;
    }
    if (line[i] === '"') return line.slice(start + 1, i);
  }
  return null;
}
function lineText(line) {
  const quoted = firstQuoted(line);
  if (quoted !== null) return quoted.trim();
  const colon = line.indexOf(":");
  return (colon >= 0 ? line.slice(colon + 1) : "").replace(/^"|"$/g, "").trim();
}
function listAfter(snapshot, word) {
  const lines = snapshot.split("\n");
  const indent = (l) => (l.match(/^\s*/) ?? [""])[0].length;
  const w = word.toLowerCase();
  let list = -1;
  for (let at = 0; at < lines.length && list < 0; at += 1) {
    if (!lines[at].toLowerCase().includes(w) || /^\s*- (?:link|button|checkbox|textbox|option|\/url)\b/.test(lines[at]))
      continue;
    const next = lines.findIndex((l, i) => i > at && /^\s*- list\b/.test(l));
    if (next > at && next - at <= 6 && /^\s*- listitem\b/.test(lines[next + 1] ?? "")) list = next;
  }
  if (list < 0) return [];
  const out = [];
  for (let i = list + 1; i < lines.length && indent(lines[i]) > indent(lines[list]); i += 1) {
    if (!/^\s*- listitem\b/.test(lines[i])) continue;
    let text = lineText(lines[i]);
    if (!text) text = lineText(lines[i + 1] ?? "");
    if (text) out.push(text);
  }
  return out;
}
function listMinus(want, have) {
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  const h = have.map(norm).filter(Boolean);
  return want.filter((x) => {
    const n = norm(x);
    return !h.some((y) => y === n || y.includes(n) || n.includes(y));
  });
}
function searchField(snapshot) {
  const lines = snapshot.split("\n");
  for (let i = 0; i < lines.length; i += 1) {
    const ref = /\[ref=([\w-]+)\]/.exec(lines[i])?.[1];
    if (!ref || /\[disabled\]/.test(lines[i])) continue;
    if (/^\s*- searchbox\b/.test(lines[i])) return ref;
    if (/^\s*- textbox\b/.test(lines[i]) && (/^\s*- textbox "[^"]*search/i.test(lines[i]) || /^\s*- (?:generic|text)[^\n]*:\s*search\s*$/i.test(lines[i - 1] ?? "")))
      return ref;
  }
  return null;
}
function itemLink(item, snapshot) {
  const words = item.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  if (!words.length) return null;
  const hits = [...snapshot.matchAll(/^\s*- link "([^"]+)" \[ref=([\w-]+)\]/gm)].filter((m) => !/^e99\d{3}$/.test(m[2])).filter((m) => {
    const name = m[1].toLowerCase();
    return words.every((w) => new RegExp(`\\b${w}`).test(name));
  }).sort((a, b) => a[1].length - b[1].length);
  return hits[0] ? `click(${hits[0][2]})` : null;
}
function fileOpen(name, snapshot) {
  const lines = snapshot.split("\n");
  const indent = (l) => (l.match(/^\s*/) ?? [""])[0].length;
  const n = name.toLowerCase();
  for (let i = 0; i < lines.length; i += 1) {
    if (!/^\s*- row\b/.test(lines[i])) continue;
    const end = lines.findIndex((l, j) => j > i && indent(l) <= indent(lines[i]));
    const block = lines.slice(i, end < 0 ? lines.length : end);
    if (!block.some((l) => l.toLowerCase().includes(n))) continue;
    const open = block.map((l) => /^\s*- (?:button|link) "(?:View|Open)" \[ref=([\w-]+)\]/.exec(l)).find(Boolean);
    if (open) return `click(${open[1]})`;
  }
  const own = [...snapshot.matchAll(/^\s*- (?:link|button) "([^"]+)" \[ref=([\w-]+)\]/gm)].find(
    (m) => m[1].toLowerCase().startsWith(n) && !/toggle|select/i.test(m[1])
  );
  return own ? `click(${own[2]})` : null;
}

// src/agent-grammar.ts
function agentReplyText(reply2, role) {
  const text = reply2.replace(/<\/?think>/g, "");
  if (role === "planner") return text.trim();
  return text.split("\n").map((line) => line.trim()).find(Boolean) ?? "";
}
var T = ["t"];
var NONE = [];
var STR = ["str"];
var WAIT_T = [["t"], ["t", "int"]];
var WAIT_STR = [["str"], ["str", "int"]];
var SIGNATURES = {
  move: [T],
  click: [T],
  dblclick: [T],
  tripleclick: [T],
  rightclick: [T],
  middleclick: [T],
  mousedown: [T],
  mouseup: [T],
  drag: [["t", "t"]],
  scroll: [["t", "int", "int"]],
  scroll_down: [NONE],
  scroll_up: [NONE],
  type: [STR, ["t", "str"]],
  press: [["key"]],
  keydown: [["key"]],
  keyup: [["key"]],
  focus: [T],
  clear: [T],
  select: [["t", "str"]],
  check: [T],
  uncheck: [T],
  set: [["t", "str"]],
  scroll_to: [T],
  upload: [["t", "str"]],
  goto: [STR],
  back: [NONE],
  forward: [NONE],
  reload: [NONE],
  new_tab: [NONE, STR],
  switch_tab: [["int"]],
  close_tab: [NONE],
  frame: [T],
  frame_top: [NONE],
  dialog: [STR, ["str", "str"]],
  open_app: [STR],
  focus_app: [STR],
  close_app: [STR],
  minimize: [NONE],
  maximize: [NONE],
  restore: [NONE],
  switch_window: [STR],
  move_window: [["int", "int"]],
  resize_window: [["int", "int"]],
  copy: [NONE],
  cut: [NONE],
  paste: [NONE],
  set_clipboard: [STR],
  wait: [["int"]],
  wait_appears: WAIT_T,
  wait_gone: WAIT_T,
  wait_text: WAIT_STR,
  wait_url: WAIT_STR,
  wait_enabled: WAIT_T,
  wait_idle: [NONE, ["int"]],
  wait_window: WAIT_STR,
  wait_file: WAIT_STR,
  wait_sound: WAIT_STR,
  read: [T],
  read_table: [T],
  exists: [T]
};
var REF = /^(?:f\d+)?e\d+$/;
var KEY = /^[a-z][a-z0-9]*(?:\+[a-z0-9]+)*$/i;
function tokenize(body) {
  const tokens = [];
  let at = 0;
  const fail = (error) => ({ ok: false, error });
  while (at < body.length) {
    if (body[at] === '"') {
      let end = at + 1;
      while (end < body.length && body[end] !== '"') end += body[end] === "\\" ? 2 : 1;
      if (end >= body.length) return fail("a string is not closed");
      try {
        tokens.push({ kind: "string", value: JSON.parse(body.slice(at, end + 1)) });
      } catch {
        return fail("a string has a bad escape");
      }
      at = end + 1;
    } else {
      const point = /^@(\d+),(\d+)/.exec(body.slice(at));
      if (point) {
        tokens.push({ kind: "point", x: Number(point[1]), y: Number(point[2]) });
        at += point[0].length;
      } else {
        const end = body.indexOf(",", at);
        const value = body.slice(at, end < 0 ? body.length : end).trim();
        if (!value) return fail("an argument is empty");
        tokens.push({ kind: "bare", value });
        at = end < 0 ? body.length : end;
      }
    }
    while (at < body.length && body[at] === " ") at += 1;
    if (at < body.length) {
      if (body[at] !== ",") return fail("arguments must be separated by commas");
      at += 1;
      while (at < body.length && body[at] === " ") at += 1;
      if (at >= body.length) return fail("an argument is empty");
    }
  }
  return { ok: true, value: tokens };
}
function asKind(token, kind) {
  switch (kind) {
    case "t":
      if (token.kind === "string") return { kind: "text", text: token.value };
      if (token.kind === "point") return token;
      return REF.test(token.value) ? { kind: "ref", ref: token.value } : null;
    case "str":
      return token.kind === "string" ? { kind: "string", value: token.value } : null;
    case "int":
      return token.kind === "bare" && /^-?\d+$/.test(token.value) ? { kind: "int", value: Number(token.value) } : null;
    case "key":
      if (token.kind === "string") return { kind: "key", value: token.value };
      return token.kind === "bare" && KEY.test(token.value) ? { kind: "key", value: token.value } : null;
  }
}
function snapshotRefs(snapshot) {
  const refs = /* @__PURE__ */ new Set();
  let pos = 0;
  while (true) {
    const start = snapshot.indexOf("[ref=", pos);
    if (start < 0) break;
    const valStart = start + 5;
    const end = snapshot.indexOf("]", valStart);
    if (end < 0) break;
    if (end > valStart) {
      refs.add(snapshot.slice(valStart, end));
      pos = end + 1;
    } else {
      pos = valStart;
    }
  }
  return refs;
}
function parseAgentAction(reply2, snapshot) {
  const line = reply2.trim();
  if (!line) return { ok: false, error: "empty reply" };
  if (line.includes("\n")) return { ok: false, error: "more than one line" };
  const parsed = parseActionLine(line, snapshot);
  if (parsed.ok) return parsed;
  let reason = parsed;
  for (const bare3 of [line.replace(/\)\s+#\s.*$/s, ")"), line.replace(/^(.*\))\s+#\s.*$/s, "$1")]) {
    if (bare3 === line) continue;
    const stripped = parseActionLine(bare3, snapshot);
    if (stripped.ok) return stripped;
    if (reason === parsed) reason = stripped;
  }
  return reason;
}
function parseActionLine(line, snapshot) {
  const call = /^([a-z_]+)\((.*)\)$/s.exec(line);
  if (!call) return { ok: false, error: "not an action" };
  const name = call[1] ?? "";
  const forms = SIGNATURES[name];
  if (!forms) return { ok: false, error: `unknown action ${name}` };
  const tokens = tokenize(call[2] ?? "");
  if (!tokens.ok) return tokens;
  const args = forms.filter((form) => form.length === tokens.value.length).map((form) => form.map((kind, index) => asKind(tokens.value[index], kind))).find((values) => values.every(Boolean));
  if (!args) return { ok: false, error: `wrong arguments for ${name}` };
  for (const arg of args) {
    if (arg.kind === "point" && (arg.x > 1e3 || arg.y > 1e3)) {
      return { ok: false, error: "a point is outside the 0-1000 grid" };
    }
  }
  if (snapshot !== void 0) {
    const refs = snapshotRefs(snapshot);
    const stale = args.find((arg) => arg.kind === "ref" && !refs.has(arg.ref));
    if (stale?.kind === "ref") return { ok: false, error: `stale_ref ${stale.ref}` };
  }
  return { ok: true, value: { name, args, line } };
}
function parseAgentVerdict(reply2, planLength) {
  const strict = parseVerdictLine(reply2.trim(), planLength);
  if (strict.ok) return strict;
  const tail = /(continue\(\d+\)|(?:success|fail|replan|takeover)\("(?:[^"\\]|\\.)*"\))\s*$/s.exec(reply2.trim());
  return tail?.[1] ? parseVerdictLine(tail[1], planLength) : strict;
}
function parseVerdictLine(reply2, planLength) {
  const line = reply2.trim();
  if (line.includes("\n")) return { ok: false, error: "more than one line" };
  const step = /^continue\((\d+)\)$/.exec(line);
  if (step) {
    const n = Number(step[1]);
    return n >= 1 && n <= planLength ? { ok: true, value: { kind: "continue", step: n } } : { ok: false, error: `the plan has no step ${n}` };
  }
  const said = /^(success|fail|replan|takeover)\(("(?:[^"\\]|\\.)*")\)$/s.exec(line);
  if (!said) return { ok: false, error: "not a verdict" };
  try {
    return {
      ok: true,
      value: {
        kind: said[1],
        text: JSON.parse(said[2] ?? '""')
      }
    };
  } catch {
    return { ok: false, error: "a string has a bad escape" };
  }
}
var MAX_PLAN_STEPS = 40;
function parseAgentPlan(reply2, firstNumber = 1) {
  const steps = [];
  for (const raw of reply2.split("\n")) {
    const trimmed = raw.trim();
    const head = /^(\d+)\s+/.exec(trimmed);
    if (!head || Number(head[1]) < firstNumber) continue;
    const rest = trimmed.slice(head[0].length);
    const checkMatch = /\|\s*check:/.exec(rest);
    const title = (checkMatch ? rest.slice(0, checkMatch.index) : rest).trim();
    if (!title) continue;
    const check = checkMatch ? rest.slice(checkMatch.index + checkMatch[0].length).trim().replace(/^\.$/, "") : "";
    steps.push({ title, check });
  }
  if (!steps.length) return { ok: false, error: "the plan has no steps" };
  if (steps.length > MAX_PLAN_STEPS) return { ok: false, error: "the plan has more than 40 steps" };
  return { ok: true, value: steps };
}

// src/agent-page-view.ts
var REF2 = /\[ref=([^\]]+)\]/;
var TREE = /^\s*- /;
var INPUT_ROLE = /^\s*- '?(textbox|searchbox|combobox|button|radio|checkbox|spinbutton|switch|slider)\b/;
var NOISE = /\s*\[(ref|cursor|active|level|checked|expanded|selected|pressed|disabled)[^\]]*\]/g;
var GLYPH_CTRL = /^\s*- '?(link|button|generic|img|menuitem|tab)\b(?: "([^"]*)")?.*\[ref=[^\]]+\](?: \[cursor=pointer\])?:?\s*(.*)$/;
var TOKEN = /[a-z0-9]+/g;
var STOP = new Set(
  "the a an to of in on for and or is be by with this that it at as from open click type find tell what which page then into".split(" ")
);
var SHORTENED_NOTE = "[Snapshot shortened. Lines about the goal, controls and their labels retained.]";
var OLD_CUT_CHARS = 18e3;
var WHOLE_PAGE_CHARS = 16e3;
function toks(text) {
  return (text.toLowerCase().match(TOKEN) ?? []).filter((token) => !STOP.has(token));
}
function clean(line) {
  let text = line.replace(NOISE, "").trim();
  text = text.replace(/^- /, "").replace(/["']/g, "");
  return text.replace(/\s+/g, " ").replace(/^[: ]+|[: ]+$/g, "");
}
function parse(request) {
  const goal = (/^GOAL: (.*)$/m.exec(request)?.[1] ?? "").trim();
  const stepLine = /^\[>\](.*)$/m.exec(request)?.[1];
  const step = stepLine !== void 0 ? stepLine.trimStart().replace(/^\d+/, "").trim() : "";
  const at = request.indexOf("\nAX:\n");
  if (at < 0) return null;
  const prefix = request.slice(0, at + 5);
  const lines = request.slice(at + 5).split("\n");
  let start = lines.findIndex((line) => line.startsWith("```yaml")) + 1;
  if (start <= 0) start = 0;
  let end = lines.length;
  for (let i = lines.length - 1; i >= start; i -= 1) {
    if (lines[i]?.startsWith("```")) {
      end = i;
      break;
    }
  }
  const tree = lines.slice(start, end);
  const parent = new Array(tree.length).fill(-1);
  const stack = [];
  tree.forEach((line, i) => {
    if (!line.trim()) return;
    const indent = line.length - line.trimStart().length;
    while (stack.length && (stack[stack.length - 1]?.[1] ?? -1) >= indent) stack.pop();
    parent[i] = stack.length ? stack[stack.length - 1]?.[0] ?? -1 : -1;
    if (TREE.test(line)) stack.push([i, indent]);
  });
  const children = tree.map(() => []);
  parent.forEach((p, i) => {
    if (p >= 0) children[p]?.push(i);
  });
  const descText = (i, budget = 160) => {
    const out = [];
    const todo = [...children[i] ?? []].reverse();
    while (todo.length && out.reduce((n, s) => n + s.length, 0) < budget) {
      const j = todo.pop();
      const c = clean(tree[j] ?? "");
      if (c) out.push(c);
      todo.push(...[...children[j] ?? []].reverse());
    }
    return out.join(" ").slice(0, budget);
  };
  const units = tree.map((line, i) => {
    const c = clean(line);
    const afterDash = line.includes("- ") ? line.replace(NOISE, "").split("- ").slice(1).join("- ") : "";
    const named = line.includes('"') || /:\s*\S/.test(afterDash);
    const extra = REF2.test(line) && !named ? descText(i) : (children[i] ?? []).filter((j) => !REF2.test(tree[j] ?? "")).map((j) => clean(tree[j] ?? "")).join(" ").slice(0, 160);
    return extra ? `${c} ${extra}`.trim() : c;
  });
  return { goal, step, prefix, header: lines.slice(0, start), tail: lines.slice(end), tree, parent, children, units };
}
function isGlyph(line) {
  const m = GLYPH_CTRL.exec(line);
  if (!m || !line.includes("cursor=pointer") && !/^\s*- (link|button)/.test(line)) return false;
  return !/[A-Za-z0-9]/.test(`${m[2] ?? ""}${m[3] ?? ""}`);
}
function roundRobin(...orders) {
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  const positions = orders.map(() => 0);
  let alive = true;
  while (alive) {
    alive = false;
    orders.forEach((order, k) => {
      while ((positions[k] ?? 0) < order.length) {
        const x = order[positions[k] ?? 0];
        positions[k] = (positions[k] ?? 0) + 1;
        if (!seen.has(x)) {
          seen.add(x);
          out.push(x);
          alive = true;
          break;
        }
      }
    });
  }
  return out;
}
function expand(r, order, maxSub = 12) {
  const subtree2 = (p) => {
    const out = [];
    const todo = [p];
    while (todo.length && out.length <= maxSub) {
      const j = todo.pop();
      out.push(j);
      todo.push(...[...r.children[j] ?? []].reverse());
    }
    return out.length <= maxSub ? out : null;
  };
  const res = [];
  const seen = /* @__PURE__ */ new Set();
  const add = (i) => {
    if (!seen.has(i)) {
      seen.add(i);
      res.push(i);
    }
  };
  r.tree.forEach((line, i) => {
    if (line.includes("[active]") && line.includes("[ref=")) add(i);
  });
  for (const i of order) {
    add(i);
    const p = r.parent[i] ?? -1;
    if (p >= 0) {
      const sub = subtree2(p);
      if (sub) for (const j of [...sub].sort((a, b) => a - b)) add(j);
    }
  }
  return res;
}
function selectBudget(r, order, budget) {
  let used = r.prefix.length + [...r.header, ...r.tail].reduce((n, line) => n + line.length + 1, 0);
  const picked = /* @__PURE__ */ new Set();
  for (const i of order) {
    if (picked.has(i)) continue;
    const chain = [];
    let j = i;
    while (j >= 0 && !picked.has(j)) {
      chain.push(j);
      j = r.parent[j] ?? -1;
    }
    const cost = chain.reduce((n, k) => n + (r.tree[k]?.length ?? 0) + 1, 0);
    if (used + cost > budget + r.prefix.length) continue;
    for (const k of chain) picked.add(k);
    used += cost;
  }
  return picked;
}
function bm25(docs, query) {
  const n = docs.length;
  const avg = docs.reduce((s, d) => s + d.length, 0) / Math.max(n, 1);
  const df = /* @__PURE__ */ new Map();
  for (const doc of docs) for (const token of new Set(doc)) df.set(token, (df.get(token) ?? 0) + 1);
  let idfSum = 0;
  const idf = /* @__PURE__ */ new Map();
  for (const [token, f] of df) {
    const value = Math.log(n - f + 0.5) - Math.log(f + 0.5);
    idf.set(token, value);
    idfSum += value;
  }
  const floor = 0.25 * (idfSum / Math.max(idf.size, 1));
  for (const [token, value] of idf) if (value < 0) idf.set(token, floor);
  return docs.map((doc) => {
    const tf = /* @__PURE__ */ new Map();
    for (const token of doc) tf.set(token, (tf.get(token) ?? 0) + 1);
    let score = 0;
    for (const token of query) {
      const f = tf.get(token) ?? 0;
      if (!f) continue;
      score += (idf.get(token) ?? 0) * (f * 2.5 / (f + 1.5 * (0.25 + 0.75 * doc.length / avg)));
    }
    return score;
  });
}
var descending = (scores) => scores.map((_, i) => i).sort((a, b) => (scores[b] ?? 0) - (scores[a] ?? 0) || a - b);
function fullPageAx(snapshot) {
  const compact2 = compactSnapshot(snapshot);
  return compact2.length > OLD_CUT_CHARS ? `${SHORTENED_NOTE}
${compact2}` : compact2;
}
async function rankedPageView(request, scorer, { budget = 4e3, candidates = 300 } = {}) {
  const r = parse(request);
  if (!r || !r.tree.length) return request;
  if (r.tree.reduce((n, line) => n + line.length + 1, 0) <= WHOLE_PAGE_CHARS) return request;
  const bmScores = bm25(r.units.map((u) => toks(u).length ? toks(u) : ["_"]), toks(`${r.goal} ${r.step}`));
  const bmOrder = descending(bmScores);
  const pool = new Set(bmOrder.slice(0, candidates));
  r.tree.forEach((line, i) => {
    if (INPUT_ROLE.test(line) && REF2.test(line) || isGlyph(line) || line.includes("[active]") && line.includes("[ref="))
      pool.add(i);
  });
  const ids = [...pool].sort((a, b) => a - b);
  const modelScores = new Array(r.tree.length).fill(-1e9);
  if (ids.length) {
    const scored = await scorer(r.step || r.goal, ids.map((i) => r.units[i] || "-"));
    ids.forEach((i, k) => {
      modelScores[i] = scored[k] ?? -1e9;
    });
  }
  const modelOrder = descending(modelScores);
  const inputs = modelOrder.filter((i) => INPUT_ROLE.test(r.tree[i] ?? "") && REF2.test(r.tree[i] ?? ""));
  const glyphs = modelOrder.filter((i) => isGlyph(r.tree[i] ?? ""));
  const picked = selectBudget(r, expand(r, roundRobin(modelOrder, bmOrder, inputs, glyphs)), budget);
  const body = [...picked].sort((a, b) => a - b).map((i) => r.tree[i] ?? "");
  return r.prefix + [...r.header, ...body, ...r.tail].join("\n");
}

// src/agent-ledger.ts
function ledgerMove(plan, current, asked, snapshot, done) {
  if (asked === current) return { current };
  if (asked > current) {
    const kind = parseCheck(typedCheck(plan[current - 1]?.check, snapshot))?.kind;
    if ((kind === "field" || kind === "checked") && evaluateCheck(plan[current - 1]?.check, snapshot) === false) {
      return { current, note: `kept step ${current}: its field is not set on the page` };
    }
    if (stepUnset(plan[current - 1]?.title ?? "", snapshot)) {
      return { current, note: `kept step ${current}: the page shows fewer than it adds` };
    }
    done.add(current);
    let to = current + 1;
    while (to < asked) {
      const met = stepUnset(plan[to - 1]?.title ?? "", snapshot) ? false : evaluateCheck(plan[to - 1]?.check, snapshot);
      const sends = SEND_STEP.test(plan[to - 1]?.title ?? "");
      if (!done.has(to) && (met === false || met === null && sends)) break;
      done.add(to);
      to += 1;
    }
    return to === asked ? { current: to } : { current: to, note: `held at step ${to}: asked for ${asked}, step ${to} is not done` };
  }
  if (evaluateCheck(plan[asked - 1]?.check, snapshot) !== false) {
    return { current, note: `kept step ${current}: step ${asked} is done` };
  }
  for (const n of [...done]) if (n >= asked) done.delete(n);
  return { current: asked, note: `back to step ${asked}: its check is no longer met` };
}
var SEND_STEP = /^(send|sending|email|e-mail|mail|message|tell|telling|notify|reply|forward|share)\b/i;
var COMMIT = /\b(submit|search|find|save|send|post|publish|confirm|place order|order|pay|checkout|check out|book|reserve|buy|purchase|create|add|apply|register|sign up|subscribe|next|continue|finish|done|update|request)\b/i;
var COMMIT_OR_CHANGE = new RegExp(`${COMMIT.source}|\\b(rebook|change|move|claim|file)\\b`, "i");
var FIELD = /^(textbox|combobox|spinbutton|checkbox|radio)$/;
var REQUIRED = /\*\s*$|\(required\)|\brequired\b/i;
var IDENTIFIER = /\b(number|no|id|code|plate|account|licen[cs]e|registration|reg)\b/i;
var RECORD_KEY = /\b(reference|ref|pnr|confirmation (code|number)|(booking|order|ticket|case|claim|tracking|reservation) (code|number|no|id))\b/i;
function label(name) {
  return name.replace(REQUIRED, "").replace(/\*/g, "").trim();
}
function fieldName(field, lines) {
  if (field.name) return field.name;
  const at = lines.indexOf(field);
  for (let i = at - 1; i >= Math.max(0, at - 3); i--) {
    const line = lines[i];
    if (!line || line.indent < field.indent) break;
    if (line.indent > field.indent) continue;
    if (line.role && FIELD.test(line.role)) break;
    const text = (line.name || (/:\s*(.+)$/.exec(line.text)?.[1] ?? "")).replace(/^"|"$/g, "").trim();
    if (text) return text;
  }
  return "";
}
function shownValue(line, lines) {
  if (line.role === "checkbox") return /\[checked\]/.test(line.flags ?? "") ? "checked" : "";
  const own = fieldValue(line);
  if (own || line.role !== "combobox") return own;
  const at = lines.indexOf(line);
  for (let i = at + 1; i < lines.length && (lines[i]?.indent ?? 0) > line.indent; i++) {
    const option = lines[i];
    if (option && /\[selected\]/.test(option.text)) return option.name || (/"([^"]+)"/.exec(option.text)?.[1] ?? "");
  }
  return "";
}
function subtree(lines, at) {
  const head = lines[at];
  const out = [];
  for (let i = at + 1; i < lines.length && (lines[i]?.indent ?? 0) > (head?.indent ?? 0); i++) out.push(lines[i]);
  return out;
}
function formFields(lines, at) {
  const isField = (l) => Boolean(l.ref && l.role && FIELD.test(l.role) && !/\[disabled\]/.test(l.flags ?? ""));
  let indent = lines[at]?.indent ?? 0;
  for (let i = at - 1; i >= 0; i--) {
    const line = lines[i];
    if (!line || line.indent >= indent) continue;
    indent = line.indent;
    const below = subtree(lines, i);
    const other = below.some((l) => l !== lines[at] && l.role === "button" && COMMIT.test(l.name ?? ""));
    const fields = below.filter(isField);
    if (fields.length) return other ? [] : fields;
    if (other) return [];
  }
  return [];
}
function comboOptions(field, lines) {
  const out = [];
  const at = lines.indexOf(field);
  for (let i = at + 1; i < lines.length && (lines[i]?.indent ?? 0) > field.indent; i++) {
    const line = lines[i];
    const name = line?.name || (/^\s*- '?option "([^"]+)"/.exec(line?.text ?? "")?.[1] ?? "");
    if (name) out.push(name);
  }
  return out;
}
function selectOption(line, snapshot) {
  const m = /^(\s*select\(\s*([\w-]+)\s*,\s*)"((?:[^"\\]|\\.)*)"/.exec(line);
  if (!m) return null;
  const [, head, ref, raw] = m;
  const want = (raw ?? "").replace(/\\"/g, '"').trim().toLowerCase();
  const lines = parsedLines(snapshot);
  const field = lines.find((l) => l.ref === ref && l.role === "combobox");
  if (!field || !want) return null;
  const options = comboOptions(field, lines);
  if (options.some((o) => o.toLowerCase() === want)) return null;
  const named = options.filter((o) => {
    const full = o.toLowerCase();
    return full.replace(/\s*\(.*\)\s*$/, "").trim() === want || full.includes(want);
  });
  if (named.length !== 1) return null;
  const option = named[0].replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return `${head}"${option}"${line.slice(m[0].length)}`;
}
function inGoal(goal, option) {
  const g = goal.toLowerCase();
  const full = option.toLowerCase().trim();
  let head = full;
  if (full.endsWith(")")) {
    const open = full.lastIndexOf("(");
    if (open !== -1 && !full.slice(open + 1, -1).includes("(")) {
      head = full.slice(0, open).trim();
    }
  }
  return [full, head].some((t) => t.length >= 3 && new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(g));
}
function mentions(goal, words) {
  const escaped = words.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return words.length >= 4 && new RegExp(`\\b${escaped}\\b`).test(goal.toLowerCase());
}
var MONTH_NAMES = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
var DAY_MONTH = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MONTH_NAMES.join("|")}|${MONTH_NAMES.map((m) => m.slice(0, 3)).join("|")})\\b\\.?`, "gi");
function dayMonths(text) {
  return [...text.matchAll(DAY_MONTH)].map((m) => {
    const month = MONTH_NAMES.find((name) => name.startsWith((m[2] ?? "").toLowerCase().slice(0, 3))) ?? "";
    return `${+(m[1] ?? 0)} ${month}`;
  });
}
function taskDates(plan, task) {
  const asked = [...new Set(dayMonths(task.replace(/\bKnown:[^\n]*$/i, "").replace(/\btoday is [^;.]*/gi, "")))];
  if (asked.length !== 1) return [...plan];
  const want = asked[0];
  const [day, month] = want.split(" ");
  const fix = (text) => text.replace(DAY_MONTH, (all, d, m) => {
    const said = `${+d} ${MONTH_NAMES.find((name) => name.startsWith(String(m).toLowerCase().slice(0, 3)))}`;
    return said === want ? all : `${day} ${month.charAt(0).toUpperCase()}${month.slice(1)}`;
  });
  return plan.map((step) => ({ ...step, title: fix(step.title), check: step.check ? fix(step.check) : step.check }));
}
function sendAsk(task) {
  const trimEdge = (s) => {
    const t = s.trim();
    let start = 0;
    while (start < t.length && (t[start] === "(" || t[start] === '"' || t[start] === "'")) start += 1;
    let end = t.length;
    while (end > start && (t[end - 1] === ")" || t[end - 1] === '"' || t[end - 1] === "'")) end -= 1;
    return t.slice(start, end).trim();
  };
  const sentences = task.split(/(?<=[.!?])\s+|\n+/).map(trimEdge);
  const person = /\b(?:[Tt]ell|[Ee]-?mail|[Nn]otify|[Mm]essage|[Ll]et)\s+([A-Z][a-z]+)\b/;
  return sentences.find(
    (t) => /\b(send|e-?mail|tell|notify|forward|reply|message|let)\b/i.test(t) && (/@|\b(desk|team|office|manager)\b/i.test(t) || person.test(t)) && t.length <= 200
  );
}
function taskFacts(task, plan, seen = "") {
  void seen;
  const source = task;
  const byName = /* @__PURE__ */ new Map();
  const conflicting = /* @__PURE__ */ new Set();
  for (const step of plan) {
    const check = parseCheck(step.check);
    const keep = check?.kind === "field" && (check.value === "" || inGoal(source, check.value)) || check?.kind === "checked";
    if (!check || !keep || !step.check) continue;
    const name = check.name;
    if (byName.has(name) && byName.get(name) !== step.check) conflicting.add(name);
    byName.set(name, step.check);
  }
  for (const name of conflicting) byName.delete(name);
  const ask = sendAsk(task);
  return { checks: [...byName.values()], send: Boolean(ask) || plan.some((step) => SEND_STEP.test(step.title)), ...ask ? { sendAsk: ask } : {} };
}
function submitGaps(action, snapshot, task, facts, seen = "", key) {
  const lines = parsedLines(snapshot);
  const target = action.args[0];
  let at = -1;
  if ((action.name === "click" || action.name === "dblclick") && target?.kind === "ref") {
    at = lines.findIndex((l) => l.ref === target.ref);
    const control = lines[at];
    if (!control || control.role !== "button" || !COMMIT.test(control.name ?? "")) return [];
  } else if (action.name === "press" && target?.kind === "key" && /^enter$/i.test(target.value)) {
    at = lines.findIndex((l) => l.role === "textbox" && /\[active\]/.test(l.text));
    if (at < 0) return [];
  } else return [];
  return gapsAt(lines, at, task, facts, seen, key);
}
var SPAN_NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, twelve: 12, eighteen: 18 };
function spanOf(n, unit) {
  const k = /^\d+$/.test(n) ? Number(n) : SPAN_NUM[n.toLowerCase()];
  if (!k) return null;
  const u = unit.toLowerCase();
  return u === "year" ? `${k * 12}m` : u === "month" ? `${k}m` : u === "week" ? `${k * 7}d` : `${k}d`;
}
function taskSpan(task) {
  const t = task.split(/ Known: /)[0] ?? task;
  const m = /\bfor\s+(\d+|an?|one|two|three|four|five|six|twelve|eighteen)[\s-]+(day|week|month|year)s?\b/i.exec(t);
  if (m) return spanOf(m[1], m[2]);
  return /\b(?:annual|yearly)\b/i.test(t) ? "12m" : null;
}
function optionSpan(option) {
  const m = /^\s*(\d+|an?|one|two|three|four|five|six|twelve|eighteen)[\s-]+(day|week|month|year)s?\b/i.exec(option);
  return m ? spanOf(m[1], m[2]) : null;
}
function comboFix(snapshot, task) {
  const lines = parsedLines(snapshot);
  for (let at = 0; at < lines.length; at += 1) {
    const line = lines[at];
    if (line?.role !== "button" || !COMMIT.test(line.name ?? "")) continue;
    const fields = formFields(lines, at).filter((f) => f.role === "combobox" && f.ref && !/\[disabled\]/.test(f.flags ?? ""));
    for (const field of fields) {
      const value = shownValue(field, lines);
      const span = taskSpan(task);
      if (span && optionSpan(value ?? "") !== span) {
        const spans = comboOptions(field, lines).filter((o) => optionSpan(o) === span);
        if (spans.length === 1 && comboOptions(field, lines).filter((o) => optionSpan(o)).length >= 2) return `select(${field.ref},${JSON.stringify(spans[0])})`;
      }
      if (!value || inGoal(task, value)) continue;
      const taken = fields.filter((f) => f !== field).map((f) => shownValue(f, lines));
      const fits = comboOptions(field, lines).filter((option) => option !== value && !taken.includes(option) && inGoal(task, option));
      const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const head = (o) => esc(o.replace(/\s*\(.*\)\s*$/, "").trim());
      const word = esc((label(fieldName(field, lines)) || fieldName(field, lines)).toLowerCase());
      const origin = /^(?:from|origin|departure|leaving from)$/.test(word);
      const pick = fits.filter((o) => word && new RegExp(`\\b${word}\\s+(?:the\\s+)?${head(o)}\\b`, "i").test(task) || origin && new RegExp(`\\b${head(o)}\\s+to\\b`, "i").test(task));
      if (pick.length === 1) return `select(${field.ref},${JSON.stringify(pick[0])})`;
    }
  }
  return null;
}
function openGaps(snapshot, task, facts, seen = "", key) {
  const lines = parsedLines(snapshot);
  for (let at = 0; at < lines.length; at += 1) {
    const line = lines[at];
    if (line?.role !== "button" || !COMMIT.test(line.name ?? "")) continue;
    const gaps = gapsAt(lines, at, task, facts, seen, key);
    if (gaps.length) return gaps.slice(0, 3);
  }
  return [];
}
function pageDefinition(step, task, snapshot) {
  const t = task.toLowerCase();
  const words = [...new Set(step.toLowerCase().match(/[a-z]{4,}/g) ?? [])].filter((w) => new RegExp(`\\b${w}\\b`).test(t));
  if (!words.length) return null;
  const sentences = snapshot.split("\n").filter((line) => !/^\s*- '?(button|link|radio|checkbox|textbox|combobox|option|searchbox|heading|img|menuitem|tab)\b/.test(line)).map((line) => factText(line).replace(/^(paragraph|text|generic|listitem|cell|note)\s*:?\s*/, "").replace(/^"|"$/g, "")).filter((text) => text.length >= 20 && text.length <= 200 && /\b(are|is|means|includes)\b|,/.test(text) && !/^[A-Z][A-Za-z ]{1,30}: /.test(text));
  const count = (w) => sentences.filter((x) => new RegExp(`\\b${w}`, "i").test(x)).length;
  const word = words.filter((w) => count(w) > 0).sort((a, b) => count(a) - count(b))[0];
  if (!word) return null;
  return sentences.filter((x) => new RegExp(`\\b${word}`, "i").test(x)).sort((a, b) => a.length - b.length)[0] ?? null;
}
var STATE_FACT = /^(textbox|combobox|searchbox|spinbutton|radio|checkbox|option|switch)\b|\[(checked|selected|pressed)\]/;
function labelFacts(snapshot) {
  const out = /* @__PURE__ */ new Map();
  for (const m of snapshot.matchAll(/(?:^|·|")\s*([A-Z][\w ]{1,24}):\s+([^·"\n]{1,40})/gm)) out.set(m[1].trim(), m[2].trim());
  return out;
}
function factChanges(before, after) {
  const was = labelFacts(before);
  const out = [];
  for (const [label2, value] of labelFacts(after)) {
    const old = was.get(label2);
    if (old !== void 0 && old !== value) out.push(`${label2} was ${old}, now ${value}`);
  }
  return out.slice(0, 3);
}
function stateChanges(before, after) {
  const facts = pageFacts(before, after).filter((f) => STATE_FACT.test(f) && f.length <= 80);
  return facts.slice(0, 4);
}
function gapsAt(lines, at, task, facts, seen, key) {
  const goal = task;
  void seen;
  const planned = /* @__PURE__ */ new Map();
  for (const fact of facts) {
    const check = parseCheck(fact);
    if (check?.kind === "field") planned.set(check.name, check.value);
    if (check?.kind === "checked") planned.set(check.name, check.checked ? "checked" : "");
  }
  const gaps = [];
  const fields = formFields(lines, at);
  const radios = fields.filter((f) => f.role === "radio");
  if (radios.length && !radios.some((r) => /\[checked\]/.test(r.flags ?? ""))) {
    const want = [...planned.entries()].find(([name, value]) => value === "checked" && radios.some((r) => r.name === name))?.[0];
    gaps.push(want ? `${want} is not chosen` : "no option is chosen");
  }
  for (const field of fields.filter((f) => f.role !== "radio")) {
    const name = fieldName(field, lines);
    const shown = label(name) || name;
    const value = shownValue(field, lines);
    const want = planned.get(name) ?? planned.get(shown);
    if (want !== void 0) {
      if (value !== want) gaps.push(want === "" ? `${shown} is not empty` : want === "checked" ? `${shown} is not checked` : `${shown} is not "${want}"`);
      continue;
    }
    const keyField = field.role === "textbox" && RECORD_KEY.test(shown);
    if (keyField && key && value.replace(/\s+/g, "").toUpperCase() !== key.toUpperCase()) {
      gaps.push(value ? `${shown} is "${value}", the record is ${key}` : `${shown} is empty, the record is ${key}`);
      continue;
    }
    const identifier = field.role === "textbox" && IDENTIFIER.test(shown);
    const required = REQUIRED.test(name) || /\[required\]/.test(field.flags ?? "") || keyField || identifier;
    const named = mentions(goal, shown);
    const span = field.role === "combobox" ? taskSpan(goal) : null;
    if (span && optionSpan(value) !== span) {
      const fit = comboOptions(field, lines).filter((o) => optionSpan(o) === span);
      if (fit.length === 1 && comboOptions(field, lines).filter((o) => optionSpan(o)).length >= 2) {
        gaps.push(`${shown} is "${value || "not chosen"}", the task says "${fit[0]}"`);
        continue;
      }
    }
    if (field.role === "combobox" && value && !inGoal(goal, value)) {
      const taken = fields.filter((f) => f !== field && f.role === "combobox").map((f) => shownValue(f, lines));
      const better = comboOptions(field, lines).find((option) => option !== value && !taken.includes(option) && inGoal(task, option));
      if (better) {
        gaps.push(`${shown} is "${value}", the goal says "${better}"`);
        continue;
      }
    }
    if (!value && (required || named)) gaps.push(field.role === "checkbox" ? `${shown} is not checked` : `${shown} is empty`);
  }
  return gaps.slice(0, 5);
}
var NEWEST = 3;
async function rankedHistory(past, units, query, score, size = 10) {
  if (!past.length) return "(none)";
  const newest = past.length - Math.min(NEWEST, past.length);
  const picked = Array.from({ length: past.length - newest }, (_, i) => newest + i);
  const older = units.slice(0, newest);
  if (older.length) {
    const scores = await score(query, older);
    const ranked = older.map((_, i) => i).sort((a, b) => (scores[b] ?? 0) - (scores[a] ?? 0));
    picked.push(...ranked.slice(0, Math.max(0, size - picked.length)));
  }
  return pickedPastLines(past, picked);
}
var BARE = /^(generic|group|list|listitem|region|main|navigation|banner|contentinfo|complementary|article|section|separator|img|row|rowgroup|table|cell|paragraph|document|form|menu|toolbar)$/;
var MEMORY_ITEMS = 4e3;
function factText(line) {
  let text = line.replace(/\[(ref|cursor|active)[^\]\r\n[]*\]/g, "").trim().replace(/^-\s*/, "").trim();
  if (text.endsWith(":")) text = text.slice(0, -1).trim();
  if (text.length >= 2 && text.startsWith("'") && text.endsWith("'")) {
    text = text.slice(1, -1).trim();
  }
  if (text.length < 4 || /^\/url:/.test(text) || BARE.test(text)) return "";
  return text.length > 240 ? `${text.slice(0, 237)}...` : text;
}
function pageFacts(before, after) {
  const had = new Set(before.split("\n").map(factText));
  const out = [];
  for (const line of after.split("\n")) {
    const fact = factText(line);
    if (fact && !had.has(fact)) {
      had.add(fact);
      out.push(fact);
    }
  }
  return out;
}
var RunMemory = class {
  items = [];
  known = /* @__PURE__ */ new Set();
  add(facts) {
    for (const fact of facts) {
      if (!fact || this.known.has(fact)) continue;
      this.known.add(fact);
      this.items.push(fact);
    }
    if (this.items.length > MEMORY_ITEMS) {
      for (const gone of this.items.splice(0, this.items.length - MEMORY_ITEMS)) this.known.delete(gone);
    }
  }
  /** Everything remembered, as one text: the pages the run read, for values the task points at. */
  get text() {
    return this.items.join("\n");
  }
  get size() {
    return this.items.length;
  }
  /** The k items the scorer ranks highest for query, leaving out what the current page shows. */
  async recall(query, score, k, visible = "") {
    const onPage = new Set(visible.split("\n").map(factText));
    const pool = this.items.filter((item) => !onPage.has(item));
    if (!pool.length || k <= 0) return [];
    const scores = await score(query, pool);
    return pool.map((item, i) => ({ item, i, s: scores[i] ?? 0 })).sort((a, b) => b.s - a.s).slice(0, k).sort((a, b) => a.i - b.i).map((x) => x.item);
  }
};
var STEP_FILLER = /* @__PURE__ */ new Set(["the", "and", "for", "one", "two", "with", "from", "into", "that", "this", "your", "click", "open", "select", "choose", "set", "add", "confirm", "find", "pick", "make", "first", "then", "before", "after", "option", "button", "page"]);
function stepWords(title) {
  return new Set(
    (title.toLowerCase().match(/[a-z0-9:]{3,}/g) ?? []).map((w) => w.replace(/s$/, "")).filter((w) => !STEP_FILLER.has(w))
  );
}
function ownSteps(plan, later) {
  const laters = later.map(stepWords);
  const kept = plan.filter((step) => {
    const words = [...stepWords(step.title)];
    if (!words.length) return true;
    return !laters.some((l) => {
      const shared = words.filter((w) => l.has(w)).length;
      return shared === words.length || shared >= 2;
    });
  });
  return kept.length ? kept : plan.slice(0, 1);
}
var CLOCK = /\b([01]?\d|2[0-3]):([0-5]\d)\b/g;
var minutes = (t) => {
  const [h, m] = t.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};
function rowBreaks(task, row) {
  const times = [...row.matchAll(CLOCK)].map((m) => m[0]);
  const out = [];
  const limits = [...task.matchAll(/\b(land(?:s|ing)?|arriv(?:e|es|ing)|depart(?:s|ing)?|leav(?:e|es|ing)|take off)\s+(?:\w+\s+){0,3}?(before|by|after)\s+([01]?\d|2[0-3]):([0-5]\d)/gi)];
  for (const m of limits) {
    if (times.length < 2) break;
    const arriving = /^(land|arriv)/i.test(m[1] ?? "");
    const at = arriving ? times.at(-1) : times[0];
    const limit = `${m[3]}:${m[4]}`;
    const before = !/after/i.test(m[2] ?? "");
    const ok = before ? m[2]?.toLowerCase() === "by" ? minutes(at) <= minutes(limit) : minutes(at) < minutes(limit) : minutes(at) > minutes(limit);
    if (!ok) out.push(`this one ${arriving ? "lands" : "leaves"} ${at}; the task says ${m[0].toLowerCase()}`);
  }
  if (/\b(non-?stop|direct)\b/i.test(task) && /\b[1-9]\d*\s+stops?\b/i.test(row)) out.push("this one has a stop; the task says nonstop");
  return out;
}
function rowOf(snapshot, ref) {
  const lines = snapshot.split("\n");
  const at = lines.findIndex((l) => l.includes(`[ref=${ref}]`));
  if (at < 0) return "";
  const indent = (l) => (l.match(/^\s*/) ?? [""])[0].length;
  for (let i = at - 1, need = indent(lines[at]); i >= 0; i -= 1) {
    const l = lines[i];
    if (indent(l) >= need) continue;
    need = indent(l);
    if (/^\s*- (row|listitem|article)\b/.test(l)) {
      const end = lines.findIndex((x, j) => j > i && indent(x) <= need);
      return lines.slice(i, end < 0 ? void 0 : end).join(" ");
    }
    if (/^\s*- (table|list|main|region|dialog)\b/.test(l)) return "";
  }
  return "";
}
var COUNT_WORDS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5 };
function countMet(title, snapshot) {
  const m = /^add\s+(a|an|one|two|three|four|five|\d+)\s+(\S[\s\S]*)$/i.exec(title.trim());
  if (!m) return null;
  const want = COUNT_WORDS[m[1].toLowerCase()] ?? Number(m[1]);
  const restTokens = m[2].trim().split(/\s+/);
  const stopIdx = restTokens.findIndex((tok) => /^(?:to|for|on|in)$/i.test(tok));
  const rest = (stopIdx === -1 ? restTokens : restTokens.slice(0, stopIdx)).join(" ");
  const noun = rest.trim().replace(/s$/i, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  const seen = new RegExp(`\\b${noun}s?\\s*:\\s*(\\d+)`, "i").exec(snapshot);
  if (!seen) return null;
  return Number(seen[1]) >= want;
}
var UNSET = /(?:^|[\s·|(,;:"])([A-Za-z][A-Za-z ]{1,30}?)\s*:\s*(not chosen|not selected|not set|not added|none|0)(?=$|[\s·|),;."])/gim;
function stepUnset(title, snapshot) {
  if (countMet(title, snapshot) === false) return true;
  const words = stepWords(title);
  for (const m of snapshot.matchAll(UNSET)) {
    const label2 = (m[1] ?? "").trim().toLowerCase().split(/\s+/).at(-1)?.replace(/s$/, "") ?? "";
    if (label2.length >= 3 && words.has(label2)) return true;
  }
  return false;
}
function rowSpans(lines) {
  const indent = (l) => (l.match(/^\s*/) ?? [""])[0].length;
  const spans = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (!/^\s*- (row|listitem|article)\b/.test(lines[i])) continue;
    const need = indent(lines[i]);
    let end = i + 1;
    while (end < lines.length && indent(lines[end]) > need) end += 1;
    spans.push([i, end]);
    i = end - 1;
  }
  return spans;
}
function legendLetters(task, snapshot) {
  const t = task.toLowerCase();
  for (const m of snapshot.matchAll(/\b([A-Z](?:\s*(?:,|\band\b|\bor\b)\s*[A-Z])*)\s+are\s+(?:the\s+)?([a-z]{3,})/g)) {
    if (!new RegExp(`\\b${m[2]}\\b`).test(t)) continue;
    return new Set(m[1].match(/[A-Z]/g) ?? []);
  }
  return null;
}
function optionBreaks(task, snapshot, ref) {
  const row = rowOf(snapshot, ref);
  const out = row ? rowBreaks(task, row) : [];
  const line = snapshot.split("\n").find((l) => l.includes(`[ref=${ref}]`)) ?? "";
  const code = /- radio "(\d{1,3})([A-Z])"/.exec(line);
  const allowed = code ? legendLetters(task, snapshot) : null;
  if (code && allowed && !allowed.has(code[2])) {
    out.push(`${code[1]}${code[2]} is not one the page names for the task (${[...allowed].join(", ")})`);
  }
  return out;
}
function fitView(snapshot, task) {
  const lines = snapshot.split("\n");
  const drop = /* @__PURE__ */ new Set();
  const spans = rowSpans(lines).filter(([a, b]) => [...lines.slice(a, b).join(" ").matchAll(CLOCK)].length >= 2);
  const bad = spans.filter(([a, b]) => rowBreaks(task, lines.slice(a, b).join(" ")).length > 0);
  if (bad.length && bad.length < spans.length) for (const [a, b] of bad) for (let i = a; i < b; i += 1) drop.add(i);
  const allowed = legendLetters(task, snapshot);
  if (allowed) {
    const seats = lines.map((l, i) => [i, /- radio "\d{1,3}([A-Z])"/.exec(l)?.[1]]).filter(([, c]) => c);
    const out = seats.filter(([, c]) => !allowed.has(c));
    if (out.length < seats.length) for (const [i] of out) drop.add(i);
  }
  return drop.size ? lines.filter((_, i) => !drop.has(i)).join("\n") : snapshot;
}
function conditionStepMet(title, task, snapshot) {
  if (!/^(filter|sort|narrow|identify|find|look for|check|review|compare)\b/i.test(title.trim())) return false;
  if (!/\b(before|after|by|nonstop|non-stop|direct|cheapest|earliest|latest)\b/i.test(title)) return false;
  const lines = snapshot.split("\n");
  return rowSpans(lines).some(([a, b]) => {
    const row = lines.slice(a, b).join(" ");
    return [...row.matchAll(CLOCK)].length >= 2 && rowBreaks(task, row).length === 0;
  });
}
function legendPick(task, snapshot) {
  const allowed = legendLetters(task, snapshot);
  if (!allowed) return null;
  const seats = snapshot.split("\n").map((l) => /- radio "\d{1,3}([A-Z])"([^\n]*)\[ref=(\w+)\]([^\n]*)/.exec(l)).filter((m) => m);
  if (!seats.length || seats.some((m) => /\[checked\]/.test(`${m[2]}${m[4]}`))) return null;
  const pick = seats.find((m) => allowed.has(m[1]) && !/\[disabled\]/.test(`${m[2]}${m[4]}`));
  return pick ? `click(${pick[3]})` : null;
}
function timedPicks(task, snapshot) {
  const lines = snapshot.split("\n");
  const indent = (l) => (l.match(/^\s*/) ?? [""])[0].length;
  const earliest = /\b(earliest|soonest|first available)\b/i.test(task);
  const latest = /\blatest\b/i.test(task);
  const cheapest = /\b(cheapest|lowest[- ]price[d]?|least expensive)\b/i.test(task);
  const price = (o) => Number(/\$\s?(\d+(?:\.\d+)?)/.exec(o)?.[1] ?? Number.NaN);
  const out = [];
  for (let i = 0; i < lines.length; i += 1) {
    const ref = /^\s*- combobox\b[^\n]*\[ref=([\w-]+)\]/.exec(lines[i])?.[1];
    if (!ref) continue;
    const options = [];
    for (let j = i + 1; j < lines.length && indent(lines[j]) > indent(lines[i]); j += 1) {
      const name = /^\s*- option "([^"]+)"/.exec(lines[j])?.[1];
      if (name) options.push({ name, selected: /\[selected\]/.test(lines[j]) });
    }
    if (options.length < 2 || !options.every((o) => [...o.name.matchAll(CLOCK)].length >= 2)) continue;
    const fitting = options.filter((o) => rowBreaks(task, o.name).length === 0);
    if (!fitting.length) continue;
    const first = (o) => minutes([...o.name.matchAll(CLOCK)][0][0]);
    const best = earliest ? fitting.reduce((a, b) => first(b) < first(a) ? b : a) : latest ? fitting.reduce((a, b) => first(b) > first(a) ? b : a) : cheapest && fitting.every((o) => !Number.isNaN(price(o.name))) ? fitting.reduce((a, b) => price(b.name) < price(a.name) ? b : a) : fitting.find((o) => o.selected) ?? fitting[0];
    const selected = options.find((o) => o.selected) ?? options[0];
    if (rowBreaks(task, selected.name).length === 0) continue;
    if (best.name !== selected.name) out.push({ ref, at: i, selected: selected.name, best: best.name });
  }
  return out;
}
function timedPick(task, snapshot) {
  const pick = timedPicks(task, snapshot)[0];
  return pick ? `select(${pick.ref},"${pick.best.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}")` : null;
}
function timedBreaks(task, snapshot, ref) {
  const lines = snapshot.split("\n");
  const at = lines.findIndex((l) => l.includes(`[ref=${ref}]`));
  if (at < 0 || !/^\s*- button\b/.test(lines[at])) return [];
  const above = timedPicks(task, snapshot).filter((p) => p.at < at && at - p.at <= 20);
  const near = above.at(-1);
  return near ? [`the list shows ${near.selected}; the task's pick is ${near.best}`] : [];
}
function doneNotice(before, after, goal) {
  const text = (snapshot) => snapshot.split("\n").filter((l) => !/^\s*- '?(button|link|option|combobox|textbox|heading|radio|checkbox|menuitem|tab|img)\b/.test(l)).filter((l) => !/^\s*- '?(?:row|gridcell|cell|treeitem|listitem|columnheader)\b[^:"]*$/.test(l.replace(/:\s*$/, ""))).map((l) => factText(l).replace(/^(paragraph|text|generic|alert|status|listitem|cell|note)\s*:?\s*/, "").replace(/^"|"$/g, "").trim()).filter((t) => t.length >= 12 && t.length <= 240).filter((t) => !/\bto (?:your |the )?(?:cart|basket|bag|trolley)\b/i.test(t));
  const old = new Set(text(before));
  const stems = new Set((goal.toLowerCase().match(/[a-z]{4,}/g) ?? []).map((w) => w.slice(0, 5)));
  const verb = /^\s*(?:please\s+)?([a-z]{3,})\b/i.exec(goal)?.[1]?.toLowerCase();
  const IRREGULAR = { pay: "paid", buy: "bought", send: "sent", make: "made", get: "got", take: "taken", give: "given", find: "found", hold: "held", sell: "sold", tell: "told", write: "written", choose: "chosen" };
  const own = verb ? new RegExp(`\\b(?:${verb.replace(/e$/, "")}e?d${IRREGULAR[verb] ? `|${IRREGULAR[verb]}` : ""})\\b`, "i") : null;
  const partIdx = goal.indexOf(". Part of: ");
  const afterPart = partIdx >= 0 ? goal.slice(partIdx + 11) : "";
  const knownIdx = afterPart.indexOf(". Known: ");
  const task = knownIdx >= 0 ? afterPart.slice(0, knownIdx) : afterPart;
  const others = [...task.matchAll(/(?:^|,\s*(?:and\s+)?|\band\s+)([a-z]{3,})\b/gi)].map((m) => m[1].toLowerCase()).filter((v) => v !== verb && !["the", "then", "also"].includes(v));
  const otherDone = others.length ? new RegExp(`\\b(?:${others.map((v) => `${v.replace(/e$/, "")}e?d`).join("|")})\\b`, "i") : null;
  return text(after).find(
    (t) => !old.has(t) && (DONE_WORD.test(t) || Boolean(own?.test(t))) && !(otherDone?.test(t) && !own?.test(t)) && !/\b(not|could ?n.t|cannot|unable|error|failed|invalid|required)\b/i.test(t) && ((t.toLowerCase().match(/[a-z]{4,}/g) ?? []).some((w) => stems.has(w.slice(0, 5))) || // A done word with a new reference number is the site's receipt ("Submitted. Your reference is SPR-123456.").
    DONE_WORD.test(t) && /\b(?:reference|ref|confirmation|order|booking|receipt)\b[^.]{0,20}\b[A-Z]{2,5}-?\d{4,}\b/i.test(t) || // A notice that names the record the step works on ("T-881 updated."), by its id in the goal.
    (goal.match(/\b[A-Z]{1,5}-?\d{2,}\b/g) ?? []).some((id) => new RegExp(`\\b${id}\\b`).test(t)))
  ) ?? null;
}
var DONE_WORD = /\b(received|confirmed|rebooked|moved to|booked|placed|submitted|scheduled|opened|added|saved|sent|cancelled|canceled|updated|accepted|started|filed|emailed|reminded|posted|published|approved|marked as)\b/i;
function recordKeyOf(snapshot, url) {
  const isKey = (w) => /^[A-Z0-9][A-Z0-9-]{3,15}$/i.test(w) && /\d/.test(w) && /[a-z]/i.test(w);
  let tail = "";
  try {
    tail = decodeURIComponent(new URL(url ?? "").pathname.split("/").filter(Boolean).at(-1) ?? "");
  } catch {
    tail = "";
  }
  if (isKey(tail)) return tail.toUpperCase();
  const heading = /- heading "([^"]+)"/.exec(snapshot)?.[1] ?? "";
  return heading.split(/[\s·:#,]+/).find(isKey)?.toUpperCase() ?? null;
}
function formCommit(chosenRef, snapshot, task, facts) {
  const lines = parsedLines(snapshot);
  const at = lines.findIndex((l) => l.ref === chosenRef);
  if (at < 0) return null;
  let indent = lines[at].indent;
  for (let i = at - 1; i >= 0; i--) {
    const line = lines[i];
    if (!line || line.indent >= indent) continue;
    indent = line.indent;
    const buttons = subtree(lines, i).filter((l) => l.role === "button" && l.ref && COMMIT_OR_CHANGE.test(l.name ?? ""));
    if (!buttons.length) continue;
    if (buttons.length > 1) return null;
    const button = buttons[0];
    if (/\b(search|find|filter|sort)\b/i.test(button.name ?? "")) return null;
    return gapsAt(lines, lines.indexOf(button), task, facts, "").length ? null : `click(${button.ref})`;
  }
  return null;
}
function fieldCommit(typedRef, snapshot) {
  const lines = parsedLines(unquoteLines(snapshot));
  const at = lines.findIndex((l) => l.ref === typedRef);
  if (at < 0 || /search|find|filter/i.test(lines[at].name ?? "") || lines[at].role === "searchbox") return null;
  const indent = lines[at].indent;
  for (let i = at + 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.role) continue;
    if (line.indent < indent) return null;
    if (line.indent > indent) continue;
    if (FIELD.test(line.role)) return null;
    if (line.role === "button" && line.ref) {
      const name = line.name ?? "";
      return COMMIT.test(name) && !/\b(merge|delete|remove|search|find|filter|sort)\b/i.test(name) ? `click(${line.ref})` : null;
    }
  }
  return null;
}
function recordLink(record, task, snapshot) {
  const lines = snapshot.split("\n");
  const words = (record.toLowerCase().match(/[a-z]{3,}/g) ?? []).filter((w) => w !== "my").slice(0, -1);
  const esc = record.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const state = new RegExp(`${esc}\\s+(?:was|is|has been|got|were|are)\\s+([a-z]{4,})`, "i").exec(task)?.[1]?.toLowerCase().slice(0, 6);
  const scored = rowSpans(lines).map(([a, b]) => {
    const text = lines.slice(a, b).join(" ");
    const ref = /- link "[^"]*" \[ref=([\w-]+)\]/.exec(text)?.[1];
    const low = text.toLowerCase();
    const score = words.filter((w) => low.includes(w)).length + (state && low.includes(state) ? 1 : 0);
    return { ref, score };
  }).filter((r) => r.ref && r.score > 0);
  const top = Math.max(0, ...scored.map((r) => r.score));
  const best = scored.filter((r) => r.score === top);
  if (best.length === 1) return `click(${best[0].ref})`;
  const list = lines.map((l) => /- link "(?:my\s+)?(?:trips|bookings|orders|reservations|appointments|subscriptions|deliveries|tickets|policies|claims)" \[ref=([\w-]+)\]/i.exec(l)?.[1]).find(Boolean);
  return list ? `click(${list})` : null;
}
var LOW = /^(worst|lowest|least|smallest|cheapest|fewest|poorest|weakest)$/;
var HIGH = /^(best|highest|most|largest|biggest|greatest|top|strongest)$/;
function snapshotTables(snapshot) {
  const lines = snapshot.split("\n");
  const indent = (l) => (l.match(/^\s*/) ?? [""])[0].length;
  const tables = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (!/^\s*- table\b/.test(lines[i])) continue;
    const end = lines.findIndex((l, j) => j > i && indent(l) <= indent(lines[i]));
    const block = lines.slice(i + 1, end < 0 ? lines.length : end);
    const table = { headers: [], rows: [] };
    for (let r = 0; r < block.length; r += 1) {
      if (!/^\s*- row\b/.test(block[r])) continue;
      const rowEnd = block.findIndex((l, j) => j > r && indent(l) <= indent(block[r]));
      const inner = block.slice(r + 1, rowEnd < 0 ? block.length : rowEnd);
      const cellIndent = Math.min(...inner.map(indent));
      const heads = inner.filter((l) => indent(l) === cellIndent && /^\s*- columnheader\b/.test(l)).map((l) => /"([^"]*)"/.exec(l)?.[1] ?? "");
      if (heads.length) {
        table.headers = heads;
        continue;
      }
      const cells = inner.filter((l) => indent(l) === cellIndent && /^\s*- cell\b/.test(l)).map((l) => /^\s*- cell "([^"]*)"/.exec(l)?.[1] ?? "");
      const buttons = inner.map((l) => /^\s*- button "([^"]+)"[^\n]*\[ref=([\w-]+)\]/.exec(l)).filter((m) => Boolean(m) && !/\[disabled\]/.test(m[0])).map((m) => ({ name: m[1], ref: m[2] }));
      if (cells.length) table.rows.push({ cells, buttons });
    }
    if (table.headers.length && table.rows.length) tables.push(table);
  }
  return tables;
}
var cellNumber = (cell) => {
  const m = /-?\d[\d,]*(?:\.\d+)?/.exec(cell.replace(/[$€£]/g, ""));
  return m ? Number(m[0].replace(/,/g, "")) : Number.NaN;
};
function columnPick(task, snapshot) {
  const text = (task.split(/ (?:Part of|Known): /)[0] ?? task).replace(/^\s*please\s+/i, "");
  const verb = /^[A-Za-z]+/.exec(text.trim())?.[0]?.toLowerCase();
  if (!verb) return null;
  const words = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  for (const table of snapshotTables(snapshot)) {
    for (let c = 0; c < table.headers.length; c += 1) {
      const head = (table.headers[c].toLowerCase().match(/[a-z0-9]+/g) ?? [])[0];
      if (!head) continue;
      const at = words.findIndex((w, k) => w === head && words.slice(Math.max(0, k - 4), k).some((p) => LOW.test(p) || HIGH.test(p)));
      if (at < 0) continue;
      const low = words.slice(Math.max(0, at - 4), at).some((p) => LOW.test(p));
      const rows = table.rows.map((row) => ({ row, value: cellNumber(row.cells[c] ?? ""), button: row.buttons.find((b) => b.name.toLowerCase().split(/\s+/)[0] === verb) })).filter((r) => r.button && !Number.isNaN(r.value));
      if (rows.length < 2) continue;
      const pick = rows.reduce((a, b) => (low ? b.value < a.value : b.value > a.value) ? b : a);
      return { action: `click(${pick.button.ref})`, row: pick.row.cells[0] ?? "" };
    }
  }
  return null;
}
function tableReport(ask, tables) {
  const words = new Set((ask.toLowerCase().match(/[a-z0-9]+/g) ?? []).map((w) => w.length > 2 && w.endsWith("s") ? w.slice(0, -1) : w));
  for (const table of [...tables].reverse()) {
    const cols = table.headers.map((h, i) => ({ h, i, key: (h.toLowerCase().match(/[a-z0-9]+/g) ?? [])[0] ?? "" })).filter((c) => c.i > 0 && c.key && words.has(c.key.length > 2 && c.key.endsWith("s") ? c.key.slice(0, -1) : c.key));
    if (cols.length < 2) continue;
    return table.rows.filter((r) => r.cells[0]).map((r) => `${r.cells[0]}: ${cols.map((c) => `${c.h} ${r.cells[c.i] ?? ""}`.trim()).join(", ")}`).join("\n");
  }
  return null;
}
function rowFitPick(task, snapshot) {
  const text = task.split(/ Known: /)[0] ?? task;
  const limited = /\b(?:land(?:s|ing)?|arriv(?:e|es|ing)|depart(?:s|ing)?|leav(?:e|es|ing)|take off)\s+(?:\w+\s+){0,3}?(?:before|by|after)\s+(?:[01]?\d|2[0-3]):[0-5]\d/i.test(text);
  if (!limited) return null;
  const lines = snapshot.split("\n");
  const indent = (l) => (l.match(/^\s*/) ?? [""])[0].length;
  const rows = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (!/^\s*- (?:row|listitem|article)\b/.test(lines[i])) continue;
    const end = lines.findIndex((l, j) => j > i && indent(l) <= indent(lines[i]));
    const block = lines.slice(i, end < 0 ? lines.length : end);
    const body = block.join(" ");
    if ([...body.matchAll(CLOCK)].length < 2) continue;
    const control = block.map((l) => /^\s*- (?:link|button) "[^"]*"[^\n]*\[ref=([\w-]+)\]/.exec(l)).find((m) => m && !/\[disabled\]/.test(m[0]));
    rows.push({ text: body, ref: control?.[1] ?? null });
    i = end < 0 ? lines.length : end - 1;
  }
  if (rows.length < 2) return null;
  const fit = rows.filter((r) => rowBreaks(text, r.text).length === 0);
  return fit.length === 1 && fit[0].ref ? `click(${fit[0].ref})` : null;
}
function quantityFill(task, snapshot) {
  const t = /\bPart of: (.+?)(?= Known: |$)/.exec(task)?.[1] ?? task.split(/ Known: /)[0] ?? task;
  if (!/\b(?:out[- ]of[- ]stock|sold[- ]out|(?:zero|no|0)\s+(?:stock|inventory))\b/i.test(t)) return null;
  const per = /\b(day|week|month|quarter|year)(?:'s|s)?\b[^.;]{0,24}?\b(sales|sold|orders)\b/i.exec(t);
  if (!per) return null;
  const period = per[1].toLowerCase();
  const need = /* @__PURE__ */ new Map();
  const listed = /* @__PURE__ */ new Set();
  for (const table of snapshotTables(snapshot)) {
    const h = table.headers.map((x) => x.toLowerCase());
    const qty = h.findIndex((x) => x.includes(period) && /\b(?:sales|sold|orders)\b/.test(x));
    const stock = h.findIndex((x, i) => i !== qty && /\b(?:stock|inventory|on hand)\b/.test(x));
    if (qty < 0 || stock < 0) continue;
    for (const row of table.rows) {
      const name = (row.cells[0] ?? "").trim();
      if (!name) continue;
      listed.add(name.toLowerCase());
      const n = Number((row.cells[qty] ?? "").replace(/,/g, ""));
      if ((row.cells[stock] ?? "").trim() === "0" && Number.isFinite(n) && n > 0) need.set(name.toLowerCase(), n);
    }
  }
  if (!need.size) return null;
  const names = [...t.matchAll(/(?<=[^.!?:]\s)([A-Z][\w'’]*(?:\s+(?:&\s+)?[A-Z][\w'’]*)*(?:\.(?<=\b(?:Co|Inc|Ltd)\.))?)/g)].map((m) => m[1]);
  const supplier = names.length === 1 ? names[0] : null;
  const lines = parsedLines(snapshot);
  for (let at = 0; at < lines.length; at += 1) {
    const line = lines[at];
    if (line?.role !== "button" || !COMMIT.test(line.name ?? "")) continue;
    const fields = formFields(lines, at);
    const boxes = fields.filter((f) => f.role === "spinbutton" && listed.has(label(fieldName(f, lines)).toLowerCase()));
    if (boxes.length < 2 || ![...need.keys()].every((n) => boxes.some((b) => label(fieldName(b, lines)).toLowerCase() === n))) continue;
    const who = fields.find((f) => /^(?:textbox|combobox)$/.test(f.role ?? "") && /\b(?:supplier|vendor|from)\b/i.test(label(fieldName(f, lines))));
    if (who) {
      if (!supplier) return null;
      if (who.role === "textbox" && shownValue(who, lines).toLowerCase() !== supplier.toLowerCase()) return `type(${who.ref},${JSON.stringify(supplier)})`;
      if (who.role === "combobox") {
        const option = comboOptions(who, lines).find((o) => o.toLowerCase().includes(supplier.toLowerCase().replace(/\.$/, "")));
        if (!option) return null;
        if (shownValue(who, lines) !== option) return `select(${who.ref},${JSON.stringify(option)})`;
      }
    }
    for (const box of boxes) {
      const want = need.get(label(fieldName(box, lines)).toLowerCase());
      const shown = shownValue(box, lines).trim();
      if (want !== void 0 && Number(shown) !== want) return `type(${box.ref},${JSON.stringify(String(want))})`;
      if (want === void 0 && shown !== "" && Number(shown) !== 0) return `type(${box.ref},"")`;
    }
    return `click(${line.ref})`;
  }
  return null;
}
function billFill(snapshot, read) {
  const CODE = /\b(?:invoice|bill|statement)(?:\s*(?:no\.?|number|#|:)\s*|\s+)([A-Z]{1,5}-?\d{3,})\b/i;
  const MONEY = /[$€£]\s?(\d{1,3}(?:,\d{3})*(?:\.\d{2})?|\d+(?:\.\d{2})?)\b/g;
  const bills = read.split("\n").filter((l) => CODE.test(l) && new RegExp(MONEY.source).test(l));
  const codes = [...new Set(bills.map((l) => CODE.exec(l)[1].toUpperCase()))];
  const money = [...new Set(bills.flatMap((l) => [...l.matchAll(MONEY)].map((m) => m[1].replace(/,/g, ""))))];
  if (money.length !== 1 || codes.length !== 1) return null;
  read = bills.join("\n");
  const lines = parsedLines(snapshot);
  for (let at = 0; at < lines.length; at += 1) {
    const line = lines[at];
    if (line?.role !== "button" || !COMMIT.test(line.name ?? "") || !/\bpay\b/i.test(line.name ?? "")) continue;
    const fields = formFields(lines, at);
    const named = (re, roles) => fields.find((f) => roles.test(f.role ?? "") && re.test(label(fieldName(f, lines))));
    const payee = named(/\b(?:payee|pay to|recipient|biller|supplier|company)\b/i, /^combobox$/);
    const amount = named(/\bamount\b/i, /^(?:textbox|spinbutton)$/);
    const ref = named(/\b(?:reference|ref|memo|invoice)\b/i, /^textbox$/);
    if (!payee || !amount) return null;
    const text = read.toLowerCase();
    const options = comboOptions(payee, lines).filter((o) => o.length >= 4 && text.includes(o.toLowerCase()));
    if (options.length !== 1) return null;
    if (shownValue(payee, lines) !== options[0]) return `select(${payee.ref},${JSON.stringify(options[0])})`;
    if (Number(shownValue(amount, lines).replace(/,/g, "")) !== Number(money[0])) return `type(${amount.ref},${JSON.stringify(money[0])})`;
    if (ref && shownValue(ref, lines).toUpperCase() !== codes[0]) return `type(${ref.ref},${JSON.stringify(codes[0])})`;
    return `click(${line.ref})`;
  }
  return null;
}

// src/agent-loop.ts
var AGENT_MAX_ACTIONS = 500;
var MAX_INVALID_ACTIONS = 3;
var MAX_REPLANS = 8;
var MAX_REPEAT_REPLANS = 8;
var MAX_REJECTED_SUCCESS = 3;
var DEFAULT_PLAN_LEVELS = 2;
var MAX_NOTES = 12;
var MAX_SUB_STEPS = 4;
var MAX_SUB_REPLANS = 2;
var MAX_QUIET_TURNS = 2;
var FORM_CHECK = /* @__PURE__ */ new Set(["field", "checked"]);
var MAX_NOTE_CHARS = 200;
var AgentInterrupted = class extends Error {
  constructor() {
    super("The user took control during the model call.");
    this.name = "AgentInterrupted";
  }
};
async function reply(call) {
  try {
    return await call;
  } catch (error) {
    if (error instanceof AgentInterrupted) return null;
    throw error;
  }
}
function bare2(line) {
  for (let i = 1; i < line.length; i++) {
    if (line[i] === "#" && /\s/.test(line[i - 1])) return line.slice(0, i).trim();
  }
  return line.trim();
}
function sansFrame(line) {
  return line.replace(/\bf\d+(e\d+)\b/g, "$1");
}
function extractRef(line) {
  let pos = 0;
  while (true) {
    const start = line.indexOf("[ref=", pos);
    if (start === -1) return void 0;
    const valStart = start + 5;
    const end = line.indexOf("]", valStart);
    if (end === -1) return void 0;
    if (end > valStart) return line.slice(valStart, end);
    pos = end + 1;
  }
}
function extractAllRefs(snapshot) {
  const refs = [];
  let pos = 0;
  while (true) {
    const start = snapshot.indexOf("[ref=", pos);
    if (start === -1) break;
    const valStart = start + 5;
    const end = snapshot.indexOf("]", valStart);
    if (end === -1) break;
    if (end > valStart) refs.push(snapshot.slice(valStart, end));
    pos = end + 1;
  }
  return refs;
}
function subgoalText(step, within, notes) {
  const check = step.check ? ` (done when: ${step.check})` : "";
  const part = within.length ? ` Part of: ${within.join(" > ")}.` : "";
  const known = notes.length ? ` Known: ${notes.join("; ")}.` : "";
  return `${step.title}${check}.${part}${known}`;
}
function compact(text, max = 120) {
  return String(text).replace(/\s+/g, " ").trim().slice(0, max);
}
function userEntry(said) {
  return `user took over -> ${compact(said) || "nothing"}`;
}
async function runAgentLoop(input, ports) {
  const levels = input.nested ? Math.max(1, input.nested.levels ?? DEFAULT_PLAN_LEVELS) : 1;
  const { direct: _direct, ...result } = await runLevel(input, ports, {
    depth: 0,
    levels,
    within: [],
    notes: [],
    memory: new RunMemory(),
    budget: { replans: 0 },
    task: input.goal,
    facts: { value: { checks: [], send: false }, sent: false }
  });
  return result;
}
var SENDS = /\bbutton "[^"]*\b(send|reply|post|share|forward)\b/i;
var SEND_BUTTON = /\bbutton "([^"]*\bsend\b[^"]*)"/i;
var PART_STOP = new Set(
  "the and that this with from your their about what then also into onto have will them they there".split(
    " "
  )
);
var PART_VERB = "pick|choose|select|add|book|rebook|reserve|buy|order|set|include|request|attach|upload|pay|cancel|change|update|remove|invite|claim|move|push|shift|reschedule|postpone|tell|email|notify|send|reply|ask|let|file|submit|report|sign|register|archive|create|make|turn|pause|close|answer|chase|remind|follow|renew|fill|delete|forward|share|unsubscribe|put|limit|block|fix|assign|note|log|record|enter|edit|copy|rename";
var ASKS2 = new RegExp(
  `^(?:${PART_VERB}|go|check|find|look|get|help|handle|take|process|review|clean|sort|give|do|put|use|keep|stop|follow|buy|order|mark|apply|accept|decline|approve|draft|write|reply|respond|confirm|arrange|plan|schedule|block|moderate|tighten|fix|save|open|read|print|download|compare|call|join|leave|transfer|return|refund|track|resolve|assign|collect|prepare|organise|organize|tidy|subscribe|volunteer|reorder|restock|log|triage|deal|note|clear)\\b`,
  "i"
);
var PART_SPLIT = new RegExp(
  `,?\\s*\\b(?:including|and then|then|and also|also)\\b\\s*|(?:,|\\band)\\s+(?=(?:${PART_VERB})\\b)`,
  "i"
);
function taskParts(goal) {
  let rawText = (goal.split(/ Known: /)[0] ?? goal).trimEnd();
  const withoutDot = rawText.endsWith(".") ? rawText.slice(0, -1).trimEnd() : rawText;
  if (withoutDot.endsWith(")")) {
    const open = withoutDot.lastIndexOf("(");
    if (open !== -1 && !withoutDot.slice(open + 1, -1).includes(")")) {
      rawText = withoutDot.slice(0, open);
    }
  }
  const text = rawText.trim();
  const parts = [];
  for (const sentence of text.split(/(?<=[.!?])\s+(?=[A-Z])/)) {
    const please = /^please\b/i.test(sentence.trim());
    const s = sentence.replace(/^(?:please|also|then|and|now)\s+/i, "").trim();
    const bare3 = s.replace(/^(?:in|on|at|from|for|via|using)\s+[^,]{1,40},\s*/i, "");
    if (!please && !ASKS2.test(bare3)) continue;
    const place = s.slice(0, s.length - bare3.length);
    const pieces = [];
    const cut = bare3.split(new RegExp(`(${PART_SPLIT.source})`, "i"));
    for (let i = 0; i < cut.length; i += 2) {
      const raw = cut[i] ?? "";
      const clause = i === 0 ? place + raw : raw;
      let end = clause.length;
      while (end > 0 && /\s/.test(clause[end - 1])) end--;
      while (end > 0 && /[.,;:!?)\]]/.test(clause[end - 1])) end--;
      const part = clause.slice(0, end).replace(/^(?:please|also|then|and)\s+/i, "").trim();
      if (!part) continue;
      const sep = cut[i - 1] ?? "";
      if (pieces.length && !sep.includes(",") && /\band\b/i.test(sep) && part.split(/\s+/).length <= 2 && !/\s[A-Z]/.test(part))
        pieces[pieces.length - 1] += ` and ${part}`;
      else pieces.push(part);
    }
    for (const part of pieces) if (!parts.includes(part)) parts.push(part);
  }
  const names = [
    ...new Set(
      [...text.matchAll(/(?<![.!?]\s|^)\b([A-Z][a-z]{2,})(?:\s+[A-Z][a-z]+)*\b/g)].map((m) => m[1]).filter(
        (n) => !/^(?:I|The|This|That|Sandbox|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December)$/.test(
          n
        )
      )
    )
  ];
  if (names.length !== 1) return parts;
  return parts.map(
    (part) => part.replace(
      /^(tell|email|e-mail|mail|notify|let|remind|reply to|write to|message)\s+(?:her|him|them)\b/i,
      (_m, verb) => `${verb} ${names[0]}`
    )
  );
}
function covers(titles, part) {
  const words = (part.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => !PART_STOP.has(w));
  return words.length === 0 || words.some((w) => titles.includes(w));
}
function accountSites(goal) {
  const list = /your accounts: ([^]*?)(?:\.\s*$|\.\s+[A-Z]|$)/.exec(goal.split(/ Known: /)[1] ?? "")?.[1] ?? "";
  return [...list.matchAll(/(?<![^;()])([^;()]+)\(([a-z0-9-]+(?:\.[a-z0-9-]+)+)\)/gi)].map(
    (m) => ({
      title: m[1].trim(),
      host: m[2].toLowerCase()
    })
  );
}
var siteWord = (w) => w.length > 2 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;
function taskStems(goal) {
  const text = (goal.split(/ Known: /)[0] ?? goal).toLowerCase();
  return [
    ...new Set(
      (text.match(/[a-z]{2,}/g) ?? []).filter((w) => !PART_STOP.has(w) && !SITE_STOP.has(w)).map(siteWord)
    )
  ];
}
function siteScore(stems, snapshot) {
  const own = snapshot.replace(/^(\s*)- navigation "Your sites":[^\n]*\n(?:\1\s+[^\n]*\n?)*/m, "");
  const words = new Set((own.toLowerCase().match(/[a-z]{2,}/g) ?? []).map(siteWord));
  return stems.filter((stem) => words.has(stem)).length;
}
function rowNamedControls(snapshot) {
  const lines = snapshot.split("\n");
  const indent = (l) => l.match(/^\s*/)?.[0].length ?? 0;
  const CONTROL = /^(\s*- '?)(button|textbox|combobox|link|checkbox|spinbutton|searchbox) "([^"]*)"/;
  const rows = [];
  for (let i = 0; i < lines.length; i += 1) {
    const row = /^(\s*)- '?row\b(?: "([^"]*)")?/.exec(lines[i]);
    if (!row) continue;
    const at = [];
    let first = "";
    for (let j = i + 1; j < lines.length && indent(lines[j]) > row[1].length; j += 1) {
      if (!first)
        first = /- '?cell "([^"]*)"/.exec(lines[j])?.[1] ?? (/- '?cell:([^\n]*)$/.exec(lines[j])?.[1]?.trimStart() || "");
      if (CONTROL.test(lines[j])) at.push(j);
    }
    const label2 = (first || row[2] || "").replace(/["']/g, "").replace(/\s+/g, " ").trim().slice(0, 40);
    if (at.length && label2) rows.push({ at, label: label2 });
  }
  const seen = /* @__PURE__ */ new Map();
  for (const r of rows)
    for (const n of new Set(r.at.map((j) => CONTROL.exec(lines[j])[3])))
      seen.set(n, (seen.get(n) ?? 0) + 1);
  for (const r of rows)
    for (const j of r.at) {
      const m = CONTROL.exec(lines[j]);
      if ((seen.get(m[3]) ?? 0) >= 2)
        lines[j] = lines[j].replace(m[0], `${m[1]}${m[2]} "${m[3]} \u2014 ${r.label}"`);
    }
  return lines.join("\n");
}
var TRANSACTION = /^\s*(?:please\s+)?(?:book|rebook|reserve|buy|order|pay|purchase|check out|checkout|claim|file|register|cancel|submit)\b/i;
var SEEK_STOP = new Set(
  "form online your this that with from number details renew renewal apply application request".split(
    " "
  )
);
var LOSS_VERBS = "merge|delete|remove|erase|discard|destroy|deactivate|close account|unsubscribe|cancel|archive|clear|junk|spam|trash|block";
function withoutControls(snapshot, refused, asked) {
  const lines = snapshot.split("\n");
  const out = [];
  const indent = (l) => l.match(/^\s*/)?.[0].length ?? 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const ref = extractRef(line);
    const name = /^\s*- '?button "([^"]+)"/.exec(line)?.[1] ?? "";
    const verb = name ? new RegExp(`^\\W*(${LOSS_VERBS})\\b`, "i").exec(name)?.[1]?.toLowerCase() : void 0;
    const loss = verb && !new RegExp(`\\b${verb.replace(/e$/, "")}`, "i").test(asked);
    if (ref && refused.has(ref) || loss) {
      const at = indent(line);
      while (i + 1 < lines.length && indent(lines[i + 1]) > at) i++;
      continue;
    }
    out.push(line);
  }
  return out.join("\n");
}
function siteOfStep(title, goal) {
  const trimmed = title.trim();
  const prefix = /^(?:open|go to|navigate to|visit|switch to)\s+(?:the\s+)?/i.exec(trimmed);
  const name = prefix ? trimmed.slice(prefix[0].length).trimStart().toLowerCase() : "";
  if (!name) return null;
  return accountSites(goal).find((x) => x.title.toLowerCase() === name || x.host === name) ?? null;
}
function siteStepIsOn(title, goal) {
  const name = /\(on ([^()]+)\)\s*$/i.exec(title.trim())?.[1]?.toLowerCase();
  if (!name) return null;
  return accountSites(goal).find((x) => x.title.toLowerCase() === name) ?? null;
}
var SEEKING = /* @__PURE__ */ new WeakMap();
var HOSTS_SEEN = /* @__PURE__ */ new WeakMap();
var BULK_DONE = /* @__PURE__ */ new WeakMap();
var BULK_STEP = /\b(?:select|archive|move)\b/i;
var SWEPT = /* @__PURE__ */ new WeakMap();
var SWEEP_TRIES = /* @__PURE__ */ new WeakMap();
var MAX_SWEEP_TRIES = 2;
var LIST_BUY = /* @__PURE__ */ new WeakSet();
var CARTED = /* @__PURE__ */ new WeakSet();
var QTY_SAVED = /* @__PURE__ */ new WeakSet();
var PICKED = /* @__PURE__ */ new WeakMap();
var ORDERED = /* @__PURE__ */ new WeakSet();
function noteOrder(memory, snapshot) {
  if (/\b(?:order\b[^\n]{0,40}\b(?:is placed|placed|confirmed|received)|payment of [^\n]{0,20} accepted)\b/i.test(
    snapshot
  )) {
    CARTED.delete(memory);
    ORDERED.add(memory);
  }
}
var ACT_SITE = /* @__PURE__ */ new WeakMap();
var SWEEP = /* @__PURE__ */ new WeakMap();
var ORDER_PART = /\b(?:order|buy|purchase|get me|pick up)\b/i;
var THING_HOME = [
  [/\b(?:meeting|appointment|event|call|calendar)s?\b/i, "calendar"],
  [/\b(?:file|document|doc|folder|photo|spreadsheet)s?\b/i, "files"],
  [/\b(?:contact|address book)s?\b/i, "contacts"],
  [/\b(?:note)s?\b/i, "notes"]
];
function thingHomes(part) {
  return THING_HOME.filter(([re]) => re.test(part)).map(([, home]) => home);
}
function linksTo(home, snapshot) {
  return new RegExp(`^\\s*- '?(?:link|button|menuitem|tab) "[^"]*\\b${home}\\b[^"]*"`, "im").test(
    snapshot
  );
}
function jobWords(part) {
  return part.replace(
    /(?<=\s)(?:that|which|who|whose|so that|so it|when|where|if|unless|as long as)\b.*$/i,
    ""
  ).trim() || part;
}
function taskPlaces(goal) {
  const text = goal.split(/ Known: /)[0] ?? goal;
  return [
    ...new Set(
      [
        ...text.matchAll(
          /\b(?:in|on|at|into|onto|to|from)\s+(?:the|my|our|your)\s+([A-Za-z][A-Za-z-]{1,})\b/g
        )
      ].map((m) => m[1])
    )
  ].filter((w) => !SITE_STOP.has(w.toLowerCase()));
}
function siteShows(word, snapshot) {
  const own = snapshot.replace(/^(\s*)- navigation "Your sites":[^\n]*\n(?:\1\s+[^\n]*\n?)*/m, "");
  return new RegExp(`\\b${word.replace(/[^A-Za-z-]/g, "")}\\b`, "i").test(own);
}
var SITE_STOP = new Set(
  "an to of in on at by or it is be me my we us so if up as do no for are was its all any one out off new can our per via email send each please today when done after before some more most very just make sure find open check".split(" ")
);
function menuPick(step, snapshot, url, siteWords = []) {
  const own = step.split(/ \(done when:|\. Part of: /)[0] ?? step;
  const verbs = new Set(
    [
      /^\s*(?:please\s+)?([a-z]+)/i.exec(own)?.[1],
      /^\s*(?:click|press|tap|hit)\s+(?:the\s+)?"?([a-z]+)/i.exec(own)?.[1],
      ...[...own.matchAll(/\bto\s+([a-z]+)\b/gi)].map((m) => m[1])
    ].filter((v) => Boolean(v)).filter((v) => new RegExp(`^(?:${LOSS_VERBS})`, "i").test(v)).map((v) => siteWord(v.toLowerCase()))
  );
  const stems = taskStems(step).filter((w) => !siteWords.includes(w) && !verbs.has(w));
  if (!stems.length) return null;
  if (/^\s*- button "(?:confirm(?: and pay| booking| order| purchase| payment)?|pay(?: now)?|book(?: now)?|place (?:my |your )?order|complete (?:order|purchase|booking)|buy now|purchase|reserve(?: now)?|submit(?: order| payment)?)"(?![^\n]*\[disabled\])/im.test(
    snapshot
  ))
    return null;
  const lines = snapshot.split("\n");
  const links = [];
  for (let i = 0; i < lines.length; i += 1) {
    const m = /^\s*- link "([^"]{2,40})"[^\n]*\[ref=([\w-]+)\]/.exec(lines[i]);
    if (!m || /^e99\d{3}$/.test(m[2]) || m[1].trim().split(/\s+/).length > 3) continue;
    const href2 = /^\s*- \/url: (\S+)/.exec(lines[i + 1] ?? "")?.[1] ?? "";
    const score = siteScore(stems, m[1]);
    if (score > 0) links.push({ ref: m[2], href: href2, score });
  }
  if (!links.length) return null;
  const top = Math.max(...links.map((l) => l.score));
  const best = links.filter((l) => l.score === top);
  const hrefs = new Set(best.map((l) => l.href));
  if (hrefs.size !== 1) return null;
  const href = best[0].href;
  const path = url ? (() => {
    try {
      return new URL(url).pathname;
    } catch {
      return "";
    }
  })() : "";
  if (href && path && (href === path || url === href)) return null;
  return `click(${best[0].ref})`;
}
var HELD_SEND = /* @__PURE__ */ new WeakSet();
var TABLES_SEEN = /* @__PURE__ */ new WeakMap();
function seeTables(memory, snapshot) {
  const now = snapshotTables(snapshot);
  if (!now.length) return;
  const keep = (TABLES_SEEN.get(memory) ?? []).filter(
    (t) => !now.some((n) => n.headers.join("|") === t.headers.join("|"))
  );
  TABLES_SEEN.set(memory, [...keep, ...now].slice(-6));
}
var DONE_VERBS = /* @__PURE__ */ new WeakMap();
var COLUMN_PICKED = /* @__PURE__ */ new WeakSet();
function perSiteParts(part, sites) {
  const trimmed = part.trim();
  const ws = trimmed.search(/\s/);
  if (ws === -1 || sites.length < 2) return [part];
  const verb = trimmed.slice(0, ws);
  const rest = trimmed.slice(ws).trimStart();
  if (!rest) return [part];
  const titleWords = sites.map(
    ({ title }) => (title.toLowerCase().match(/[a-z]{2,}/g) ?? []).map(siteWord)
  );
  const shared = new Set(titleWords[0].filter((w) => titleWords.every((t) => t.includes(w))));
  const objects = rest.split(/,\s*(?:and\s+)?|(?<=\s)and(?=\s)/).map((o) => o.trim());
  const named = objects.map((o) => {
    const words = (o.toLowerCase().match(/[a-z]{2,}/g) ?? []).map(siteWord);
    return titleWords.findIndex((t) => t.some((w) => !shared.has(w) && words.includes(w)));
  });
  if (objects.length < 2 || named.some((i) => i < 0) || new Set(named).size !== named.length)
    return [part];
  return objects.map((o) => `${verb} ${o}`);
}
function taskStatements(goal) {
  const text = (goal.split(/ Known: /)[0] ?? goal).trim();
  return text.split(/(?<=[.!?])\s+(?=[A-Z])/).map((x) => x.trim()).filter(
    (x) => x.length > 8 && !/^(?:hi|hello|hey|dear|thanks|thank you|cheers)\b[^,]*,?$/i.test(x) && taskParts(x).length === 0
  );
}
var OWN_DETAILS = /\b(moved|move house|new address|my address|address|phone number|contact details|my details|email address|surname|name change)\b/i;
var ACCOUNT_LINK = /^(my account|account|your account|profile|your profile|your details|my details|personal details|settings|account settings)$/i;
function accountLink(task, snapshot, url) {
  if (!OWN_DETAILS.test(task.split(/ Known: /)[0] ?? task)) return null;
  const hits = snapshot.split("\n").map((l, i, all) => ({
    m: /^\s*- link "([^"]+)"[^\n]*\[ref=([\w-]+)\]/.exec(l),
    href: /^\s*- \/url: (\S+)/.exec(all[i + 1] ?? "")?.[1] ?? ""
  })).filter((x) => x.m && !/^e99\d{3}$/.test(x.m[2]) && ACCOUNT_LINK.test(x.m[1].trim()));
  const hrefs = new Set(hits.map((h) => h.href));
  if (!hits.length || hrefs.size !== 1) return null;
  const path = (() => {
    try {
      return url ? new URL(url).pathname : "";
    } catch {
      return "";
    }
  })();
  if (hits[0].href && (hits[0].href === path || hits[0].href === url)) return null;
  return `click(${hits[0].m[2]})`;
}
function fieldNamed(task, snapshot) {
  const stems = taskStems(task);
  const lines = snapshot.split("\n");
  return lines.some((l, i) => {
    if (!/^\s*- (?:textbox|combobox|spinbutton)\b/.test(l)) return false;
    const name = /^\s*- (?:textbox|combobox|spinbutton) "([^"]+)"/.exec(l)?.[1] ?? /^\s*- (?:text|generic|paragraph)\b[^:]*:\s*(.+)$/.exec(lines[i - 1] ?? "")?.[1] ?? "";
    return Boolean(name) && !/search/i.test(name) && siteScore(stems, name) > 0;
  });
}
function siteTitleWords(goal) {
  return [
    ...new Set(
      accountSites(goal).flatMap(
        ({ title }) => (title.toLowerCase().match(/[a-z]{2,}/g) ?? []).map(siteWord)
      )
    )
  ];
}
function onceEach(done, action, snapshot) {
  if (!action) return null;
  const ref = /^click\(([\w-]+)\)$/.exec(action)?.[1];
  const lines = snapshot.split("\n");
  const at = lines.findIndex((l) => ref && l.includes(`[ref=${ref}]`));
  const href = /^\s*- \/url: (\S+)/.exec(lines[at + 1] ?? "")?.[1] ?? action;
  if (done.has(href)) return null;
  done.add(href);
  return action;
}
var SIGN_IN = /textbox "[^"]*password[^"]*"/i;
function namesSite(goal, sites) {
  const text = (goal.split(/ Known: /)[0] ?? goal).toLowerCase();
  const words = new Set((text.match(/[a-z]{2,}/g) ?? []).map(siteWord));
  const titleWords = sites.map(
    ({ title }) => (title.toLowerCase().match(/[a-z]{2,}/g) ?? []).map(siteWord)
  );
  const shared = new Set(titleWords[0]?.filter((w) => titleWords.every((t) => t.includes(w))) ?? []);
  return sites.some(
    ({ host }, i) => text.includes(host) || titleWords[i].some((w) => !shared.has(w) && words.has(w))
  );
}
var asStep = (part) => ({
  title: part.charAt(0).toUpperCase() + part.slice(1),
  check: ""
});
function missingParts(goal, plan) {
  const titles = plan.map((step) => step.title.toLowerCase()).join(" ");
  return taskParts(goal).filter((part) => !covers(titles, part)).map(asStep);
}
function topChecklist(goal, plan) {
  const parts = taskParts(goal);
  const titles = plan.map((step) => step.title.toLowerCase()).join(" ");
  const missing = parts.filter((part) => !covers(titles, part));
  const main = parts[0];
  if (parts.length > 1 && (plan.length <= 1 || main !== void 0 && !covers(titles, main) || missing.length * 2 >= parts.length)) {
    return parts.map(asStep);
  }
  const at = plan.findIndex((step) => SEND_STEP.test(step.title));
  const add = missing.map(asStep);
  return at < 0 ? [...plan, ...add] : [...plan.slice(0, at), ...add, ...plan.slice(at)];
}
var REF_LINE = /\b(?:[Rr]eference|[Rr]ef|[Cc]onfirmation|[Bb]ooking|[Oo]rder|[Cc]laim|[Tt]icket|[Cc]ase|[Ii]nvoice)\b.{0,60}?\b(?=[A-Z0-9-]*\d)(?=[A-Z0-9-]*[A-Z])[A-Z0-9][A-Z0-9-]{4,}\b/;
function refLines(text) {
  return text.split("\n").filter((line) => REF_LINE.test(line));
}
function personThing(goal) {
  const text = goal.split(/ Known: /)[0] ?? goal;
  return /(?:^|[\s,])([A-Z][a-z]+)'s\s+[a-z]/.exec(text)?.[1] ?? null;
}
var RECORD = "(?:flight|booking|order|reservation|trip|ticket|subscription|appointment|parcel|package|delivery|policy|claim|invoice)";
function ownRecord(goal) {
  const thing = `my\\s+(?:[\\w-]+\\s+){0,2}?${RECORD}s?`;
  const was = new RegExp(`\\b(${thing})\\s+(?:was|is|has been|got|were|are)\\b`, "i").exec(goal);
  const acted = new RegExp(
    `\\b(?:rebook|change|cancel|return|refund|reschedule|upgrade|track|amend|modify)\\s+(${thing})\\b`,
    "i"
  ).exec(goal);
  return (was ?? acted)?.[1] ?? null;
}
function onMailSite(snapshot, url) {
  const host = hostOf(url);
  if (!host) return false;
  const lines = snapshot.split("\n");
  return lines.some(
    (l, i) => /- link "[^"]*\bmail\b[^"]*"/i.test(l) && hostOf(/\/url:\s*(\S+)/.exec(lines[i + 1] ?? "")?.[1]) === host
  );
}
function changesRecord(action, snapshot) {
  if (/^(select|check|uncheck)$/.test(action.name)) return true;
  const target = action.args[0];
  if (!/^(click|dblclick)$/.test(action.name) || target?.kind !== "ref") return false;
  const line = parsedLines(snapshot).find((l) => l.ref === target.ref);
  return line?.role === "button" && !/\b(search|find|filter|sort|go|menu|more|close|back|next|previous)\b/i.test(line.name ?? "");
}
function senderSite(snapshot, url) {
  if (!onMailSite(snapshot, url)) return null;
  const here = hostOf(url);
  const domains = new Set(
    [...snapshot.matchAll(/(?<![\w.+-])[\w.+-]+@([\w-]+(?:\.[\w-]+)+)/g)].map(
      (m) => m[1].toLowerCase()
    )
  );
  const lines = snapshot.split("\n");
  const sites = /* @__PURE__ */ new Set();
  for (let i = 0; i < lines.length; i++) {
    const link = /- link "[^"]*" \[ref=([\w-]+)\]/.exec(lines[i] ?? "");
    const host = hostOf(/\/url:\s*(\S+)/.exec(lines[i + 1] ?? "")?.[1]);
    if (link && host && host !== here && domains.has(host)) sites.add(`click(${link[1]})`);
  }
  return sites.size === 1 ? [...sites][0] : null;
}
var PLAIN = /* @__PURE__ */ new Set([
  "after",
  "before",
  "about",
  "their",
  "there",
  "which",
  "where",
  "while",
  "would",
  "should",
  "could",
  "other",
  "these",
  "those",
  "first",
  "every",
  "thing",
  "things",
  "there",
  "until",
  "since",
  "within"
]);
function planningView(goal, snapshot) {
  const own = (goal.split(/ \(done when:|\. Part of: /)[0] ?? goal).toLowerCase();
  const stems = [
    ...new Set(
      (own.match(/[a-z]{5,}/g) ?? []).filter((w) => !PLAIN.has(w)).map((w) => w.slice(0, 5))
    )
  ];
  const lines = snapshot.split("\n");
  const bar = lines.findIndex((l) => /- navigation "Your sites"/.test(l));
  if (!stems.length || bar < 0) return snapshot;
  let end = bar + 1;
  while (end < lines.length && /^\s{2,}- /.test(lines[end] ?? "")) end += 1;
  const page = [...lines.slice(0, bar), ...lines.slice(end)].join("\n").toLowerCase();
  if (stems.some((st) => page.includes(st))) return snapshot;
  const heading = lines.find((l) => /- heading "/.test(l));
  return [...lines.slice(bar, end), ...heading ? [heading.trim()] : []].join("\n");
}
function sameTitle(a, b) {
  const key = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return key(a) === key(b);
}
async function runLevel(input, given, level) {
  const { goal } = input;
  if (!HOSTS_SEEN.has(level.memory)) HOSTS_SEEN.set(level.memory, /* @__PURE__ */ new Set());
  const hostsSeen = HOSTS_SEEN.get(level.memory);
  const ports = {
    ...given,
    observe: async () => {
      const o = await given.observe();
      const host = hostOf(o.url);
      if (host) hostsSeen.add(host);
      return o;
    }
  };
  const nestable = level.depth + 1 < level.levels;
  const expanded = /* @__PURE__ */ new Set();
  const subDone = /* @__PURE__ */ new Set();
  const levelThing = level.depth > 0 && !level.look ? partThing(goal) : null;
  const boundFor = /* @__PURE__ */ new Map();
  const valuesLeft = (key, title) => {
    const at = boundFor.get(key);
    return at && (obs.url ?? "").replace(/[?#].*$/, "") === at.replace(/[?#].*$/, "") ? askedValuesUnset(title, obs.snapshot) : [];
  };
  const recordId = (href) => href ? decodeURIComponent(
    href.replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").pop() ?? ""
  ) : "";
  const unsaved = /* @__PURE__ */ new Map();
  const askedOn = /* @__PURE__ */ new Set();
  const wrote = /* @__PURE__ */ new Set();
  const ANSWERS = /\b(?:answer|reply|respond|write back)\b/i;
  const climbed = /* @__PURE__ */ new Set();
  let shownStep = 0;
  let stepFrom = 0;
  let advancedTo = 0;
  const showPlan = () => {
    if (current !== shownStep) {
      shownStep = current;
      stepFrom = actions;
    }
    ports.onEvent?.({
      type: "plan",
      plan,
      current,
      ...level.depth ? { depth: level.depth } : {}
    });
  };
  const maxActions = input.maxActions ?? AGENT_MAX_ACTIONS;
  const progress = (text) => ports.onEvent?.({ type: "progress", text, ...level.depth ? { depth: level.depth } : {} });
  if (level.depth === 0) progress("Reading the page");
  let obs = await ports.observe();
  level.memory.add(pageFacts("", obs.snapshot));
  if (level.depth > 0) {
    const on = siteStepIsOn(
      (goal.split(/ \(done when:|\. Part of: /)[0] ?? goal).trim(),
      level.task ?? goal
    );
    const go = on && hostOf(obs.url) !== on.host ? parseAgentAction(`goto("https://${on.host}/")`) : null;
    if (on && go?.ok) {
      progress(`Opening ${on.title}`);
      await ports.execute(go.value, obs.snapshot);
      obs = await ports.observe();
      level.memory.add(pageFacts("", obs.snapshot));
    }
  }
  const heard = (said, prev) => {
    if (said.trim()) level.memory.add([`user said: ${compact(said, 240)}`]);
    level.memory.add(pageFacts(prev, obs.snapshot));
  };
  const past = [];
  let last = "task started";
  let actions = 0;
  let handoffs = 0;
  let invalid = 0;
  const sites = level.depth === 0 && nestable && !level.look ? accountSites(goal) : [];
  const partSites = /* @__PURE__ */ new Map();
  if (sites.length >= 2 && !namesSite(goal, sites)) {
    progress("Finding the site for this task");
    const firstJob = taskParts(goal).find((part) => !SEND_STEP.test(asStep(part).title));
    const stems = taskStems(jobWords(firstJob ?? goal));
    const here = siteScore(stems, obs.snapshot);
    const startedAt = obs.url;
    const scored = [];
    const pages = /* @__PURE__ */ new Map();
    const startPage = /* @__PURE__ */ new Map();
    for (const site of sites) {
      const go2 = parseAgentAction(`goto("https://${site.host}/")`);
      if (!go2.ok) continue;
      const outcome = await ports.execute(go2.value, obs.snapshot);
      if (outcome.isError) continue;
      obs = await ports.observe();
      const wait = parseAgentAction("wait(1)");
      for (let i = 0; i < 3 && wait.ok && SIGN_IN.test(obs.snapshot); i++) {
        await ports.execute(wait.value, obs.snapshot);
        obs = await ports.observe();
      }
      let score = siteScore(stems, obs.snapshot) + (menuPick(firstJob ?? goal, obs.snapshot, obs.url) ? 0.5 : 0);
      const home = obs.snapshot;
      for (const path of hubLinks(home).slice(0, 8)) {
        const hop = parseAgentAction(`goto(${JSON.stringify(`https://${site.host}${path}`)})`);
        if (!hop.ok || (await ports.execute(hop.value, obs.snapshot)).isError) continue;
        obs = await ports.observe();
        const deep = siteScore(stems, obs.snapshot);
        if (deep > score) {
          score = deep;
          startPage.set(site.title, obs.url || `https://${site.host}${path}`);
        }
      }
      scored.push({ ...site, score });
      pages.set(site.title, home);
    }
    const best = scored.reduce(
      (a, b) => !a || b.score > a.score ? b : a,
      null
    );
    const doer = scored.filter((x) => x.score > 0 && !onMailSite(pages.get(x.title) ?? "", `https://${x.host}/`)).sort((x, y) => y.score - x.score)[0];
    if (doer) ACT_SITE.set(level.memory, doer.title);
    if (best && best.score > here)
      SWEEP.set(level.memory, {
        start: best.title,
        host: best.host,
        scores: new Map(scored.map((x) => [x.title, x.score]))
      });
    const moveTo = best && best.score > here ? best : null;
    ports.onEvent?.({
      type: "guard",
      text: `sites read: ${scored.map((x) => `${x.title} ${x.score}`).join(", ")}; here ${here}; ${moveTo ? `start on ${moveTo.title}` : "stay"}`
    });
    const target = moveTo ? startPage.get(moveTo.title) ?? `https://${moveTo.host}/` : startedAt && /^https?:/.test(startedAt) ? startedAt : null;
    const go = target ? parseAgentAction(`goto(${JSON.stringify(target)})`) : null;
    if (go?.ok) {
      await ports.execute(go.value, obs.snapshot);
      obs = await ports.observe();
    }
    level.memory.add(pageFacts("", obs.snapshot));
    for (const place of taskPlaces(goal)) {
      const on = scored.filter((x) => siteShows(place, pages.get(x.title) ?? ""));
      if (on.length === 1) {
        level.notes.push(`site for the ${place}: ${on[0].title} (${on[0].host})`);
        ports.onEvent?.({ type: "guard", text: `the ${place} is on ${on[0].title}` });
      }
    }
    for (const part of taskParts(goal).flatMap((x) => perSiteParts(x, sites))) {
      if (part === firstJob || SEND_STEP.test(asStep(part).title) || /\(on [^()]+\)\s*$/.test(part) || namesSite(part, sites))
        continue;
      const partStems = taskStems(jobWords(part));
      const homes = thingHomes(jobWords(part));
      const each = [...pages].map(([title, page]) => ({
        title,
        score: siteScore(partStems, page) + 2 * homes.filter((h) => linksTo(h, page)).length
      }));
      const top = Math.max(0, ...each.map((x) => x.score));
      const winners = each.filter((x) => x.score === top);
      if (top >= 1 && winners.length === 1) partSites.set(part, winners[0].title);
    }
    if (partSites.size)
      ports.onEvent?.({
        type: "guard",
        text: `parts placed: ${[...partSites].map(([p, t]) => `${compact(p, 40)} on ${t}`).join("; ")}`
      });
    hostsSeen.clear();
    if (hostOf(obs.url)) hostsSeen.add(hostOf(obs.url));
    if (moveTo) {
      past.push(`Open ${moveTo.title} -> done`);
      progress(`Working on ${moveTo.title}`);
    }
  }
  const sender = level.depth === 0 && nestable && !level.look ? personThing(goal) : null;
  if (sender) {
    const wait = parseAgentAction("wait(1)");
    for (let i = 0; i < 3 && wait.ok && !/- row\b/.test(obs.snapshot); i++) {
      await ports.execute(wait.value, obs.snapshot);
      obs = await ports.observe();
    }
    const open = personMessageLink(sender, obs.snapshot);
    const act = open ? parseAgentAction(open) : null;
    if (act?.ok) {
      progress(`Reading ${sender}'s message first`);
      const before = obs.snapshot;
      await ports.execute(act.value, obs.snapshot);
      obs = await ports.observe();
      const textOf = (snap) => pageFacts(before, snap).filter((f) => !/^Page Title\b/i.test(f)).filter(
        (f) => !/^(?:button|menuitem|link|generic|row|cell|img|checkbox|region)\b[^:]*:?\s*$/i.test(
          f
        )
      ).filter((f) => /[A-Za-z0-9]{2}/.test(f.replace(/^[^:]*:/, "")) || !/:/.test(f));
      let said = textOf(obs.snapshot);
      for (let i = 0; i < 3 && wait.ok; i++) {
        await ports.execute(wait.value, obs.snapshot);
        obs = await ports.observe();
        const more = textOf(obs.snapshot);
        if (more.join(" ").length <= said.join(" ").length) break;
        said = more;
      }
      level.memory.add(said);
      if (said.length)
        level.notes.push(
          `${sender}'s message: ${compact(said.join(" "), 300)}`.slice(0, MAX_NOTE_CHARS * 2)
        );
      ports.onEvent?.({ type: "guard", text: `harness: ${open} (${sender}'s message, read first)` });
    } else {
      ports.onEvent?.({
        type: "guard",
        text: `no message from ${sender} on this page (${(obs.snapshot.match(/- row\b/g) ?? []).length} rows)`
      });
    }
  }
  const record = level.depth === 0 && nestable ? ownRecord(goal) : null;
  if (record) {
    progress(`Finding ${record.replace(/^my\s+/i, "your ")} first`);
    const lookGoal = `Open ${record} on the site that manages it, not an email about it (done when: the site's own page for it is shown, with what can be done to it). Part of: ${goal}`;
    ports.onEvent?.({ type: "subgoal", depth: 1, goal: lookGoal });
    const result = await runLevel(
      { goal: lookGoal, maxActions: input.maxActions ?? AGENT_MAX_ACTIONS },
      ports,
      {
        ...level,
        depth: 1,
        within: [goal],
        look: true
      }
    );
    ports.onEvent?.({ type: "subgoal", depth: 1, goal: lookGoal, result });
    actions += result.actions;
    handoffs += result.handoffs;
    obs = await ports.observe();
    level.memory.add(pageFacts("", obs.snapshot));
    if (result.outcome === "success") {
      const key = recordKeyOf(obs.snapshot, obs.url);
      if (key) level.facts.key = key;
      level.notes.push(
        `opened ${record}${key ? ` (${key})` : ""}: ${compact(result.summary, MAX_NOTE_CHARS)}`.slice(
          0,
          MAX_NOTE_CHARS
        )
      );
      past.push(`Open ${record} -> done`);
    }
  }
  const placeSites = new Map(
    level.notes.map((n) => /^site for the (\S+): (.+?) \(/.exec(n)).filter((m) => Boolean(m)).map((m) => [m[1], m[2]])
  );
  const placed = (part) => partSites.has(part) && !taskPlaces(part).some((w) => placeSites.has(w)) ? `${part} (on ${partSites.get(part)})` : part.replace(
    /\b((?:in|on|at|into|onto|to|from)\s+(?:the|my|our|your)\s+([A-Za-z][A-Za-z-]+))\b/,
    (all, _p, word) => placeSites.has(word) ? `${all} (on ${placeSites.get(word)})` : all
  );
  const fixed = level.depth === 0 && !level.look ? taskParts(goal).flatMap((part) => perSiteParts(part, accountSites(goal))).map(placed) : [];
  let planned = fixed.length >= 2 ? fixed.map((part, i) => `${i + 1} ${asStep(part).title}`).join("\n") : null;
  const sub = level.depth > 0 && !level.look;
  const finished = sub ? level.notes.filter((n) => !/: last try: /.test(n)).filter((n) => !/^site for the |^[A-Z][a-z]+'s message: /.test(n)).map((n) => ({
    title: compact(
      (n.split(/ \(done when:|\. Part of: |: /)[0] ?? n).replace(/^opened /, "Open "),
      80
    ),
    check: ""
  })) : [];
  const own = (goal.split(/ \(done when:|\. Part of: /)[0] ?? goal).trim();
  progress(
    level.depth === 0 ? planned ? `The task has ${fixed.length} parts` : "Planning the task" : `Planning: ${compact(own, 80)}`
  );
  while (planned === null) {
    const view = sub ? planningView(goal, obs.snapshot) : obs.snapshot;
    planned = await reply(
      ports.planner(
        plannerRequest(
          finished.length ? {
            goal,
            snapshot: view,
            done: finished,
            reason: `only this part is left now: ${compact(own, 120)}`
          } : { goal, snapshot: view }
        )
      )
    );
    if (planned === null) {
      const said = await ports.userTookOver();
      if (said !== null) {
        handoffs += 1;
        last = userEntry(said);
      }
      obs = await ports.observe();
    }
  }
  const read = parseAgentPlan(agentReplyText(planned, "planner"));
  const kept = read.ok ? read.value.filter((step) => !finished.some((f) => sameTitle(f.title, step.title))) : [];
  const first = read.ok && kept.length ? { ok: true, value: kept } : read;
  if (!first.ok) return stop(`The plan could not be read: ${first.error}.`, 0, handoffs);
  let plan = first.value.filter(
    (step, i, all) => i === 0 || !sameTitle(step.title, all[i - 1]?.title ?? "")
  );
  if (level.depth === 0) plan = topChecklist(goal, plan);
  plan = taskDates(plan, level.task);
  if (level.depth === 0) {
    level.facts.value = taskFacts(goal, plan, level.memory.text);
    const { checks, send, sendAsk: ask } = level.facts.value;
    if (ask && !plan.some((step) => SEND_STEP.test(step.title)))
      plan = [...plan, { title: ask, check: "" }];
    if (checks.length || send)
      ports.onEvent?.({
        type: "guard",
        text: `requires: ${[...checks, ...send ? ["a real send"] : []].join("; ")}`
      });
  }
  if (level.depth > 0 && level.facts.value.send)
    plan = plan.filter((step) => !SEND_STEP.test(step.title));
  if (level.later?.length) plan = ownSteps(plan, level.later);
  if (level.depth > 0 && plan.length <= 1 && !level.look) {
    return {
      outcome: "stopped",
      summary: "one step: done directly",
      actions: 0,
      handoffs,
      direct: true
    };
  }
  if (level.depth > 0 && plan.length > MAX_SUB_STEPS) plan = plan.slice(0, MAX_SUB_STEPS);
  const sweep = SWEEP.get(level.memory);
  if (sweep && !level.look && hostOf(obs.url) === sweep.host) {
    while (plan.length > 1) {
      const to = siteStepTitle(plan[0].title, [...sweep.scores.keys()]);
      if (!to || to === sweep.start || (sweep.scores.get(to) ?? 0) >= (sweep.scores.get(sweep.start) ?? 0))
        break;
      ports.onEvent?.({
        type: "guard",
        text: `dropped "${plan[0].title}": ${sweep.start} shows more of the task`
      });
      plan = plan.slice(1);
    }
  }
  const looking = level.look ? ownRecord(level.task) : null;
  let current = 1;
  showPlan();
  let localReplans = 0;
  const stepTries = /* @__PURE__ */ new Map();
  const setAside = /* @__PURE__ */ new Set();
  const tookOver = async () => {
    const said = await ports.userTookOver();
    if (said === null) return false;
    handoffs += 1;
    last = userEntry(said);
    ports.onEvent?.({ type: "user", entry: last });
    const prev = obs.snapshot;
    obs = await ports.observe();
    heard(said, prev);
    return true;
  };
  let repeatReplans = 0;
  let rejected = 0;
  let unreadable = 0;
  const failed = /* @__PURE__ */ new Set();
  const dead = /* @__PURE__ */ new Set();
  const clickKey = (l) => {
    const hash = l.indexOf("#");
    return sansFrame((hash === -1 ? l : l.slice(0, hash)).trim());
  };
  const refused = /* @__PURE__ */ new Set();
  if (!SEEKING.has(level.memory)) SEEKING.set(level.memory, { now: null, sought: /* @__PURE__ */ new Set() });
  const seeking = SEEKING.get(level.memory);
  const sought = seeking.sought;
  const blocked = (l) => failed.has(bare2(l)) ? "it already failed" : dead.has(clickKey(l)) ? "it did nothing last time" : doneVerbAgain(l) ?? unaskedLoss(l) ?? unseenValue(l) ?? otherPartsValue(l) ?? echoedReply(l) ?? selectAllMixed(l) ?? emptySend(l);
  const emptySend = (l) => {
    if (!/^(click|dblclick)\(/.test(l)) return null;
    const name = /button "([^"]+)"/.exec(actionKind(l, obs.snapshot))?.[1] ?? "";
    return /^\W*send\b/i.test(name) && bodyEmpty(obs.snapshot) ? "the message says nothing of its own yet: write what the task asks it to tell, then send" : null;
  };
  const selectAllMixed = (l) => {
    const ref = /^(?:click|check)\(\s*((?:f\d+)?e\d+)/.exec(l)?.[1];
    if (!ref) return null;
    const row = obs.snapshot.split("\n").find((x) => x.includes(`[ref=${ref}]`)) ?? "";
    const name = /"([^"]+)"/.exec(row)?.[1] ?? "";
    const own2 = (level.depth > 0 ? goal.split(/ \(done when:|\. Part of: /)[0] : (level.task ?? goal).split(/ Known: /)[0]) ?? "";
    return mixedSelectAll(
      name,
      partThing(own2) ?? partThing(
        `the ${/\b(?:all|every|each)\s+(?:the\s+|my\s+)?([a-z]+)/i.exec(own2)?.[1] ?? ""}`
      ),
      obs.snapshot
    );
  };
  const echoedReply = (l) => {
    const m = /^(?:type|fill)\(\s*(?:f\d+)?e\d+\s*,\s*"([^"]{12,})"/.exec(l);
    if (!m) return null;
    const own2 = (level.depth > 0 ? goal.split(/ \(done when:|\. Part of: /)[0] : plan[current - 1]?.title) ?? "";
    if (!/\b(?:answer|reply|respond|write back)\b/i.test(own2)) return null;
    const norm = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const typed = norm(m[1]);
    const said = obs.snapshot.split("\n").filter((x) => !/- '?(?:textbox|combobox|option)\b/.test(x)).map((x) => norm(x.replace(/^\s*- [a-z]+(?: \[[^\]]*\])*:?\s*/, "")));
    return said.some((x) => x.length >= 12 && (x.includes(typed) || typed.includes(x))) ? "that repeats the message already on the page: write the answer to it (a canned answer fits), not the message" : null;
  };
  const otherPartsValue = (l) => {
    const key = level.depth > 0 ? 0 : current;
    if (!boundFor.get(key)) return null;
    const m = /^(?:select|type|fill)\(\s*(?:f\d+)?e\d+\s*,\s*"([^"]*)"/.exec(l);
    if (!m) return null;
    const words = (t) => new Set(
      (t.match(/[a-z]{3,}/gi) ?? []).map((w) => w.toLowerCase().replace(/(?:ing|ed|es|s|e)$/, ""))
    );
    const own2 = words(
      (level.depth > 0 ? goal.split(/ \(done when:|\. Part of: /)[0] : plan[current - 1]?.title) ?? ""
    );
    const others = words(
      (level.depth > 0 ? level.later ?? [] : plan.filter((_, i) => i !== current - 1).map((p) => p.title)).join(" ")
    );
    const value = [...words(m[1])];
    if (!value.length || value.some((w) => own2.has(w))) return null;
    if (value.some((w) => others.has(w)))
      return `"${m[1]}" belongs to another part of the task, not this one: on this record do only what this part asks`;
    if (/^select\(/.test(l)) {
      const ref = /^select\(\s*((?:f\d+)?e\d+)/.exec(l)?.[1];
      const lines = obs.snapshot.split("\n");
      const at = lines.findIndex((x) => x.includes(`[ref=${ref}]`));
      if (at >= 0) {
        const indent = lines[at].match(/^\s*/)?.[0].length ?? 0;
        const options = [];
        for (let j = at + 1; j < lines.length && (lines[j].match(/^\s*/)?.[0].length ?? 0) > indent; j += 1) {
          const o = /- option "([^"]*)"/.exec(lines[j]);
          if (o) options.push(o[1]);
        }
        const named2 = (set) => options.some((o) => [...words(o)].some((w) => set.has(w)));
        if (named2(others) && !named2(own2))
          return `this part does not ask to change that field (another part does): on this record do only what this part asks`;
      }
    }
    return null;
  };
  const unseenValue = (l) => {
    const m = /^(?:type|fill)\(\s*((?:f\d+)?e\d+)\s*,\s*"([^"]*)"/.exec(l);
    if (!m) return null;
    const row = obs.snapshot.split("\n").find((r) => r.includes(`[ref=${m[1]}]`)) ?? "";
    const name = /"([^"]+)"/.exec(row)?.[1] ?? "";
    if (!/textbox/.test(row) || !IDENTIFIER.test(name) || !/\d/.test(m[2])) return null;
    const chars = m[2].replace(/[\s-]+/g, "").split("").map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const read2 = level.memory.text.split("\n").filter((x) => !/\b(?:type|fill|click|select)\(|not on any page|never guess/.test(x)).join("\n");
    const seen2 = new RegExp(`(?<![A-Za-z0-9])${chars.join("[\\s-]?")}(?![A-Za-z0-9])`, "i").test(
      `${goal.split(/ Known: /)[0]} ${read2} ${obs.snapshot}`
    );
    if (seen2) return null;
    if (!seeking.now && !sought.has(name)) {
      const heading = /- heading "([^"]+)"/.exec(obs.snapshot)?.[1] ?? "";
      const words = [
        ...new Set(`${heading} ${name}`.toLowerCase().match(/[a-z]{4,}/g) ?? [])
      ].filter((w) => !SEEK_STOP.has(w));
      if (words.length >= 2 && obs.url) {
        seeking.now = { words, back: obs.url, field: name, stage: "mail" };
        sought.add(name);
      }
    }
    return `"${m[2]}" is not on any page the run has read: find the real ${name} first (an email or the account page), never guess it`;
  };
  const unaskedLoss = (l) => {
    if (!/^(click|dblclick)\(/.test(l)) return null;
    const name = /button "([^"]+)"/.exec(actionKind(l, obs.snapshot))?.[1] ?? "";
    const verb = new RegExp(`^\\W*(${LOSS_VERBS})\\b`, "i").exec(name)?.[1]?.toLowerCase();
    if (!verb) return null;
    const asked = new RegExp(`\\b${verb.replace(/e$/, "")}(?!l?ed\\b)`, "i").test(
      `${goal.split(/ Known: /)[0]} ${plan[current - 1]?.title ?? ""}`
    );
    return asked ? null : `"${name}" ${verb === "merge" ? "merges" : "removes"} something the task does not ask to change`;
  };
  let touchedAt = null;
  const doneVerbAgain = (l) => {
    const verbs = DONE_VERBS.get(level.memory);
    if (!verbs?.size || !/^(click|dblclick)\(/.test(l)) return null;
    const name = /button "([A-Za-z]+)/.exec(actionKind(l, obs.snapshot))?.[1]?.toLowerCase();
    const title = plan[current - 1]?.title ?? "";
    if (touchedAt && obs.url === touchedAt) return null;
    return name && verbs.has(name) && !new RegExp(`^\\s*${name}\\b`, "i").test(title) ? `"${name}" was this task's change and the site already reported it done` : null;
  };
  const seen = /* @__PURE__ */ new Map();
  let lastLine = "";
  let sameRow = 0;
  let lastUrl;
  let sameSpot = 0;
  let recentKinds = [];
  let recentUrls = [];
  let sameKind = 0;
  let loopedAt = 0;
  const sentOn = /* @__PURE__ */ new Set();
  const sentDuring = (step) => {
    sentOn.add(step);
    level.facts.sent = true;
    level.onSent?.();
  };
  let focusRef;
  const afterSend = async () => {
    const at = plan.findIndex((p, i) => i + 1 >= current && SEND_STEP.test(p.title)) + 1;
    const step = at || current;
    level.facts.sent = true;
    sentDuring(step);
    const summary = `sent: ${compact(plan[step - 1]?.title ?? goal, 120)}`;
    if (level.depth > 0) {
      for (let n = current; n <= step; n += 1) ledger.add(n);
      return { outcome: "success", summary, actions, handoffs, sent: true };
    }
    ledger.add(step);
    const undone = plan.findIndex(
      (_, i) => i + 1 >= current && i + 1 < step && !ledger.has(i + 1) && !setAside.has(i + 1)
    ) + 1;
    if (undone) {
      guard(`step ${step} sent; step ${undone} is not done yet: back to it`);
      past.push(`${compact(plan[step - 1]?.title ?? "", 80)} -> done: sent`);
      current = undone;
      expanded.delete(undone);
      showPlan();
      return null;
    }
    if (step < plan.length) {
      guard(`step ${step} sent: on to step ${step + 1}`);
      past.push(`${compact(plan[step - 1]?.title ?? "", 80)} -> done: sent`);
      current = step + 1;
      showPlan();
      return null;
    }
    let answer = notesAnswer();
    if (ports.answerer) {
      const written = await reply(ports.answerer(answerRequest({ goal, snapshot: obs.snapshot })));
      if (written)
        answer = agentReplyText(written, "planner").replace(/^answer\((.*)\)$/s, "$1").replace(/^"|"$/g, "") || answer;
    }
    if (setAside.size) return { ...stop(leftUndone(), actions, handoffs), sent: true };
    return { outcome: "success", summary: answer, actions, handoffs, sent: true };
  };
  const leftUndone = () => `Not done: ${[...setAside].map((n) => compact(plan[n - 1]?.title ?? "", 80)).join("; ")} (every way of doing it failed); the rest is done.`;
  const notesAnswer = () => level.notes.map((n) => n.replace(/^[^:]*:\s*/, "")).join(" ") || `Done: ${compact(goal, 160)}`;
  const autoRan = /* @__PURE__ */ new Set();
  const heldTries = /* @__PURE__ */ new Map();
  let bulkMoved = null;
  let narrowedOn = null;
  const menuPicked = /* @__PURE__ */ new Set();
  const stateOn = /* @__PURE__ */ new Set();
  let waitedForList = 0;
  const gated = /* @__PURE__ */ new Map();
  const guard = (text) => ports.onEvent?.({ type: "guard", text });
  const ledger = /* @__PURE__ */ new Set();
  const named = /* @__PURE__ */ new Map();
  const historyFor = async (role) => {
    const view = ports.historyView;
    if (!view?.roles.includes(role)) return void 0;
    const entries = role === "evaluator" && last === past.at(-1) ? past.slice(0, -1) : past;
    const units = entries.map((entry, i) => named.get(i) ?? entry);
    const query = `${goal} ${plan[current - 1]?.title ?? ""}`.trim();
    const [facts, ranked] = await Promise.all([
      level.memory.recall(query, view.score, role === "actor" ? 6 : 4, obs.snapshot),
      rankedHistory(entries, units, query, view.score, role === "actor" ? 10 : 6)
    ]);
    if (!facts.length) return ranked;
    const seen2 = facts.map((fact) => `seen: ${fact}`).join("\n");
    return ranked === "(none)" ? seen2 : `${seen2}
${ranked}`;
  };
  const viewed = async (role, build) => {
    const history = await historyFor(role);
    const view = ports.pageView;
    if (!view?.roles.includes(role)) return build(void 0, history);
    return rankedPageView(
      build(
        fullPageAx(
          role === "actor" ? rowNamedControls(
            withoutControls(
              fitView(obs.snapshot, level.task),
              refused,
              `${goal.split(/ Known: /)[0]} ${plan[current - 1]?.title ?? ""}`
            )
          ) : obs.snapshot
        ),
        history
      ),
      view.score,
      {
        budget: view.budget ?? 4e3
      }
    );
  };
  const dropped = /* @__PURE__ */ new Set();
  const stepKey = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const recalled = async (why) => {
    const view = ports.historyView;
    if (!view) return why;
    const facts = await level.memory.recall(goal, view.score, 5, obs.snapshot);
    return facts.length ? `${why}. Known: ${facts.map((f) => compact(f, 160)).join("; ")}` : why;
  };
  const replanWith = async (reason) => {
    if (nestable && plan.length > 1) {
      const stuck = plan[current - 1]?.title ?? "";
      const tries = (stepTries.get(current) ?? 0) + 1;
      stepTries.set(current, tries);
      if (tries >= 4 && level.depth === 0 && current < plan.length) {
        setAside.add(current);
        ports.onEvent?.({
          type: "guard",
          text: `step ${current} set aside: every way of doing it failed; on to step ${current + 1}`
        });
        past.push(`${compact(stuck, 80)} -> not done, set aside`);
        level.budget.replans = 0;
        current += 1;
        showPlan();
        return null;
      }
      if (tries >= 2) {
        ports.onEvent?.({
          type: "guard",
          text: `step ${current} done directly: its own plans did not work`
        });
        return null;
      }
      expanded.delete(current);
      level.notes.push(
        `${compact(stuck, 60)}: last try: ${compact(reason, 120)}`.slice(0, MAX_NOTE_CHARS)
      );
      if (level.notes.length > MAX_NOTES) level.notes.splice(0, level.notes.length - MAX_NOTES);
      ports.onEvent?.({
        type: "guard",
        text: `step ${current} planned again on its own: ${compact(reason, 120)}`
      });
      return null;
    }
    if (level.depth > 0 && ++localReplans > MAX_SUB_REPLANS) {
      return {
        outcome: "stopped",
        summary: `stuck after ${MAX_SUB_REPLANS} re-plans: ${compact(reason, 160)}`,
        actions,
        handoffs
      };
    }
    const done = plan.slice(0, current - 1);
    const leaving = plan[current - 1]?.title;
    if (leaving) dropped.add(stepKey(leaving));
    const ask = async (why, sample = false) => {
      const request = plannerRequest({
        goal,
        snapshot: obs.snapshot,
        done,
        reason: await recalled(why)
      });
      const text = await reply(
        sample ? ports.planner(request, { sample: true }) : ports.planner(request)
      );
      return text === null ? null : parseAgentPlan(agentReplyText(text, "planner"), done.length + 1);
    };
    let next = await ask(reason);
    if (next === null) return "interrupted";
    const again = next.ok ? next.value[0]?.title : void 0;
    if (again && dropped.has(stepKey(again))) {
      const why = `${reason}; "${compact(again, 80)}" did not work here, plan another way`;
      for (let tries = 0; tries < 3; tries++) {
        const retry = await ask(why, tries > 0);
        if (retry === null) return "interrupted";
        const first2 = retry.ok ? retry.value[0]?.title : void 0;
        if (retry.ok && first2 && !dropped.has(stepKey(first2))) {
          next = retry;
          break;
        }
      }
    }
    if (!next.ok) return stop(`The new plan could not be read: ${next.error}.`, actions, handoffs);
    const fresh = next.value.filter(
      (step, i, all) => !done.some((d) => sameTitle(d.title, step.title)) && !all.slice(0, i).some((d) => sameTitle(d.title, step.title)) && evaluateCheck(step.check, obs.snapshot) !== true
    );
    plan = taskDates([...done, ...fresh.length ? fresh : next.value], level.task);
    if (level.depth > 0 && level.facts.value.send)
      plan = plan.filter((step) => !SEND_STEP.test(step.title));
    if (level.later?.length)
      plan = [...plan.slice(0, done.length), ...ownSteps(plan.slice(done.length), level.later)];
    if (level.depth > 0) plan = plan.slice(0, Math.max(MAX_SUB_STEPS, done.length + 1));
    current = done.length + 1;
    for (const n of [...ledger]) if (n >= current) ledger.delete(n);
    for (const n of [...expanded]) if (n >= current) expanded.delete(n);
    showPlan();
    return null;
  };
  let skipEvaluator = false;
  const metOnce = /* @__PURE__ */ new Set();
  let quietTurns = 0;
  for (; ; ) {
    const userActed = await tookOver();
    const judge = !skipEvaluator || userActed;
    skipEvaluator = false;
    if (judge) {
      const judgedText = await reply(
        ports.evaluator(
          await viewed(
            "evaluator",
            (ax, history) => evaluatorRequest({
              goal,
              plan,
              current,
              past,
              last,
              snapshot: obs.snapshot,
              ax,
              history,
              done: ledger
            })
          ),
          obs.image
        )
      );
      if (judgedText === null) continue;
      const firstLine = parseAgentVerdict(agentReplyText(judgedText, "evaluator"), plan.length);
      const verdict = firstLine.ok ? firstLine : parseAgentVerdict(judgedText.replace(/<\/?think>/g, "").trim(), plan.length);
      if (!verdict.ok) {
        if (++unreadable >= MAX_INVALID_ACTIONS) {
          return stop(
            `The check of the page could not be read: ${verdict.error}.`,
            actions,
            handoffs
          );
        }
        guard(`unreadable verdict, going on with step ${current}`);
      } else unreadable = 0;
      const judged = verdict.ok ? verdict.value : { kind: "continue", step: current };
      ports.onEvent?.({ type: "verdict", verdict: judged });
      if (judged.kind === "fail")
        return { outcome: "fail", summary: judged.text, actions, handoffs };
      if (judged.kind === "success") {
        let answer = judged.text;
        const own2 = goal.split(/ \(done when:|\. Part of: /)[0] ?? goal;
        if (level.depth > 0) {
          if (level.look && onMailSite(obs.snapshot, obs.url) && ++rejected < MAX_REJECTED_SUCCESS) {
            guard("success rejected: an email about it is not its own page");
            past.push(
              `not done yet: ${compact(own2, 80)}: this is an email about it; open it on the site that manages it`
            );
            continue;
          }
          const left = valuesLeft(0, own2);
          if (left.length && ++rejected < MAX_REJECTED_SUCCESS) {
            guard(`success rejected: the record still does not show ${left.join(", ")}`);
            past.push(`not done yet: ${compact(own2, 80)}: set ${left.join(", ")} and save`);
            continue;
          }
          if ((TRANSACTION.test(own2) || Boolean(boundFor.get(0))) && !stateOn.size && !sentOn.size && !level.facts.sent) {
            if (++rejected >= MAX_REJECTED_SUCCESS)
              return stop(
                `Not done: ${compact(own2, 80)} (the site never confirmed it).`,
                actions,
                handoffs
              );
            guard("success rejected: the site has not confirmed it");
            past.push(
              `not done yet: ${compact(own2, 80)}: the site has not confirmed it; finish it on the site (its own button), then check the confirmation`
            );
            continue;
          }
          if (selectionMissing(own2, obs.snapshot) && ++rejected < MAX_REJECTED_SUCCESS) {
            guard("success rejected: no row of the list is selected");
            past.push(
              `not done yet: ${compact(own2, 80)}: no row is selected; select them with the list's own select-all or their checkboxes`
            );
            continue;
          }
          if (!stepUnset(own2, obs.snapshot))
            return { outcome: "success", summary: answer, actions, handoffs };
          if (++rejected >= MAX_REJECTED_SUCCESS)
            return stop(
              `Not done: ${compact(own2, 80)} (the page shows it empty).`,
              actions,
              handoffs
            );
          guard(`success rejected: the page shows "${compact(own2, 60)}" not done`);
          past.push(`not done yet: ${compact(own2, 80)}: the page still shows it empty`);
        } else if (current < plan.length) {
          const moved = ledgerMove(plan, current, current + 1, obs.snapshot, ledger);
          if (moved.current > current) {
            const next = plan[moved.current - 1];
            guard(`success with steps left: on to step ${moved.current}`);
            past.push(
              `not done yet: step ${moved.current} ${compact(next?.title ?? "", 80)} is left`
            );
            current = moved.current;
            showPlan();
            continue;
          } else if (++rejected >= MAX_REJECTED_SUCCESS) {
            return stop(
              `Not done: step ${current} is not done (${moved.note ?? "its check is not met"}).`,
              actions,
              handoffs
            );
          } else {
            guard(`success rejected: ${moved.note ?? `step ${current} is not done`}`);
            past.push(`not done yet: ${compact(plan[current - 1]?.title ?? "", 80)}`);
          }
        } else if (level.depth === 0 && current === advancedTo && actions === stepFrom && !subDone.has(current) && !stateOn.has(current) && !ledger.has(current) && evaluateCheck(plan[current - 1]?.check, obs.snapshot) !== true) {
          if (++rejected >= MAX_REJECTED_SUCCESS)
            return stop(
              `Not done: step ${current} (${compact(plan[current - 1]?.title ?? "", 80)}) was never begun.`,
              actions,
              handoffs
            );
          guard(`success rejected: step ${current} was never begun`);
          past.push(`not done yet: ${compact(plan[current - 1]?.title ?? "", 80)}`);
        } else if (level.depth === 0 && boundFor.get(current) && (!stateOn.has(current) || valuesLeft(current, plan[current - 1]?.title ?? "").length)) {
          const left = valuesLeft(current, plan[current - 1]?.title ?? "");
          if (++rejected >= MAX_REJECTED_SUCCESS)
            return stop(
              `Not done: ${compact(plan[current - 1]?.title ?? "", 80)} (${left.length ? `the record does not show ${left.join(", ")}` : "the site never confirmed it"}).`,
              actions,
              handoffs
            );
          guard(
            `success rejected: ${left.length ? `the record does not show ${left.join(", ")}` : "the site has not confirmed it"}`
          );
          past.push(
            `not done yet: ${compact(plan[current - 1]?.title ?? "", 80)}: ${left.length ? `set ${left.join(", ")} and save` : "finish it with the site's own button"}`
          );
        } else if (SEND_STEP.test(plan[current - 1]?.title ?? "") && !sentOn.has(current) && // The send step added for the task's own ask is done once that send went out in an earlier
        // step's sub-level; asking for it again would send the mail twice.
        !(level.facts.sent && plan[current - 1]?.title === level.facts.value.sendAsk)) {
          if (++rejected >= MAX_REJECTED_SUCCESS) {
            return stop(`Not done: step ${current} sent nothing.`, actions, handoffs);
          }
          guard(`success rejected: step ${current} sent nothing`);
          past.push(
            `not done yet: ${compact(plan[current - 1]?.title ?? "", 80)}: nothing was sent`
          );
        } else if (level.facts.value.send && !level.facts.sent) {
          if (++rejected >= MAX_REJECTED_SUCCESS) {
            return stop(
              "Not done: the task asks to send something and nothing was sent.",
              actions,
              handoffs
            );
          }
          guard("success rejected: the task asks for a send, nothing was sent");
          past.push("not done yet: the task asks to send something; nothing was sent");
        } else {
          if (ports.answerer) {
            const written = await reply(
              ports.answerer(answerRequest({ goal, snapshot: obs.snapshot }))
            );
            if (written === null) continue;
            answer = agentReplyText(written, "planner").replace(/^answer\((.*)\)$/s, "$1").replace(/^"|"$/g, "") || answer;
          }
          const why2 = answerNotBacked(goal, answer, obs.snapshot);
          if (!why2 && setAside.size) return stop(leftUndone(), actions, handoffs);
          if (!why2) return { outcome: "success", summary: answer, actions, handoffs };
          rejected += 1;
          guard(`success rejected: ${why2}`);
          if (rejected >= MAX_REJECTED_SUCCESS) {
            return stop(
              `Not done: the answer is not backed by the page (${why2}).`,
              actions,
              handoffs
            );
          }
          past.push(`not done yet: ${why2}`);
        }
      } else if (judged.kind === "takeover") {
        const said = await ports.handOff(judged.text);
        handoffs += 1;
        last = userEntry(said);
        ports.onEvent?.({ type: "user", entry: last });
        const prev = obs.snapshot;
        obs = await ports.observe();
        heard(said, prev);
        continue;
      } else if (judged.kind === "replan") {
        if (++level.budget.replans > MAX_REPLANS)
          return stop("Stopped after too many re-plans.", actions, handoffs);
        const replanned = await replanWith(judged.text);
        if (replanned === "interrupted") continue;
        if (replanned) return replanned;
      } else if (judged.kind === "continue") {
        const moved = ledgerMove(plan, current, judged.step, obs.snapshot, ledger);
        if (moved.note) guard(moved.note);
        const here = hostOf(obs.url);
        const seen2 = HOSTS_SEEN.get(level.memory) ?? /* @__PURE__ */ new Set();
        const notThere = plan.slice(current - 1, Math.max(current - 1, moved.current - 1)).findIndex((st) => {
          const site = siteOfStep(st.title, goal);
          const on = siteStepIsOn(st.title, goal);
          return Boolean(
            site && here && site.host !== here || on && here && !seen2.has(on.host)
          );
        });
        const unconfirmed = plan.slice(current - 1, Math.max(current - 1, moved.current - 1)).findIndex(
          (st, i) => selectionMissing(st.title, obs.snapshot) || (TRANSACTION.test(st.title) || level.depth === 0 && (stepTries.get(current + i) ?? 0) >= 2 || Boolean(boundFor.get(current + i)) || level.depth === 0 && plan.length > 1 && !SEND_STEP.test(st.title) && [...boundFor.values()].some(Boolean) && Boolean(partThing(st.title))) && !subDone.has(current + i) && !stateOn.has(current + i) && !sentOn.has(current + i) || valuesLeft(current + i, st.title).length > 0
        );
        if (notThere >= 0) {
          current = current + notThere;
          for (let n = current; n <= plan.length; n += 1) if (!sentOn.has(n)) ledger.delete(n);
          const t = plan[current - 1].title;
          guard(
            `step ${current} not done: the run has not been on ${(siteOfStep(t, goal) ?? siteStepIsOn(t, goal)).title} for it`
          );
        } else if (unconfirmed >= 0) {
          current = current + unconfirmed;
          for (let n = current; n <= plan.length; n += 1)
            if (!sentOn.has(n) && !stateOn.has(n)) ledger.delete(n);
          guard(`step ${current} not done: the site has not confirmed it`);
          past.push(
            `not done yet: ${compact(plan[current - 1].title, 80)}: the site has not confirmed it; finish it with the site's own button`
          );
        } else current = moved.current;
        showPlan();
      }
    }
    if (actions >= maxActions) {
      return stop(`Stopped after ${actions} actions without finishing.`, actions, handoffs);
    }
    if (await tookOver()) continue;
    const stepNow = plan[current - 1];
    const listAsk = level.depth === 0 && !level.look && !LIST_BUY.has(level.memory) ? listBuyAsk(level.task ?? goal) : null;
    if (listAsk) {
      LIST_BUY.add(level.memory);
      const bar = [
        ...obs.snapshot.matchAll(/^\s+- link "([^"]*)" \[ref=(e99\d{3})\]:\n\s+- \/url: (\S+)/gm)
      ].map((m) => ({ title: m[1], url: m[3] }));
      const run = async (line2, why2) => {
        if (!line2) return false;
        const a = parseAgentAction(line2, obs.snapshot);
        if (!a.ok) return false;
        guard(`harness: ${line2} (${why2})`);
        const out = await ports.execute(a.value, obs.snapshot);
        obs = await ports.observe();
        actions += 1;
        return !out.isError;
      };
      const settle = async (ready) => {
        const wait = parseAgentAction("wait(1)");
        for (let i = 0; i < 12 && wait.ok && !ready(); i++) {
          await ports.execute(wait.value, obs.snapshot);
          obs = await ports.observe();
        }
      };
      const files = bar.find((b) => /\b(?:cloud|drive|files|docs|storage)$/i.test(b.title));
      const shop = bar.find((b) => /\b(?:shop|store|market|grocer\w*)$/i.test(b.title));
      let have = [];
      let want = [];
      let fileNote = "";
      if (files && shop) {
        await run(`goto(${JSON.stringify(files.url)})`, "list buy: the file");
        await run(
          obs.snapshot.match(/^\s*- link "Files?" \[ref=([\w-]+)\]/m) ? `click(${/^\s*- link "Files?" \[ref=([\w-]+)\]/m.exec(obs.snapshot)[1]})` : null,
          "list buy: files"
        );
        await settle(() => Boolean(fileOpen(listAsk.exclude, obs.snapshot)));
        if (await run(fileOpen(listAsk.exclude, obs.snapshot), `list buy: open ${listAsk.exclude}`)) {
          await settle(() => listAfter(obs.snapshot, listAsk.exclude).length > 0);
          have = listAfter(obs.snapshot, listAsk.exclude);
        }
        if (!have.length)
          fileNote = `on ${(obs.url ?? "").slice(0, 90)}, ${(obs.snapshot.match(/^\s*- row\b/gm) ?? []).length} rows, its name ${new RegExp(listAsk.exclude, "i").test(obs.snapshot) ? "on" : "not on"} the page`;
        await run(`goto(${JSON.stringify(shop.url)})`, "list buy: the shop");
        const named2 = (re) => {
          const m = new RegExp(`^\\s*- link "(${re.source})" \\[ref=([\\w-]+)\\]`, "im").exec(
            obs.snapshot
          );
          return m ? `click(${m[2]})` : null;
        };
        const thingRe = new RegExp(listAsk.thing.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        if (!named2(thingRe))
          await run(named2(/recipes?|lists?|collections?/), "list buy: where lists are");
        if (await run(named2(thingRe), `list buy: ${listAsk.thing}`))
          want = listAfter(obs.snapshot, listAsk.noun);
      }
      if (!want.length || !have.length) {
        return stop(
          `Stopped before ordering: ${!have.length ? `the ${listAsk.exclude} file could not be read (${fileNote})` : `the list for ${listAsk.thing} could not be read`}.`,
          actions,
          handoffs
        );
      }
      const missing = listMinus(want, have);
      guard(
        `list buy: ${listAsk.thing} needs ${want.length ? want.join(", ") : "(not read)"}; ${listAsk.exclude} has ${have.length ? have.join(", ") : "(not read)"}; to buy: ${missing.join(", ") || "nothing"}`
      );
      const added = [];
      if (want.length && have.length && shop) {
        for (const item of missing) {
          await run(`goto(${JSON.stringify(shop.url)})`, "list buy: the shop");
          const box = searchField(obs.snapshot);
          if (!await run(
            box ? `type(${box},${JSON.stringify(item)})` : null,
            `list buy: search ${item}`
          ))
            break;
          await run('press("Enter")', "list buy: search");
          if (!await run(itemLink(item, obs.snapshot), `list buy: open ${item}`)) break;
          const add = parsedLines(obs.snapshot).find(
            (l) => l.ref && l.role === "button" && /^add to (?:cart|basket|bag|trolley)$/i.test((l.name ?? "").trim())
          );
          if (!await run(add ? `click(${add.ref})` : null, `list buy: add ${item}`)) break;
          if (!/\bAdded\b[^\n]{1,120}\bto (?:your |the )?(?:cart|basket|bag|trolley)\b/i.test(
            obs.snapshot
          ))
            break;
          added.push(item);
        }
      }
      if (added.length) {
        CARTED.add(level.memory);
        level.notes.push(
          `added to the cart: ${added.join(", ")} (${listAsk.exclude} already has ${have.join(", ")})`
        );
        past.push(`added to the cart: ${added.join(", ")}; now check out`);
      }
      if (added.length && added.length === missing.length) {
        plan = [
          { title: "Check out the order in the cart", check: "" },
          ...plan.filter((st) => SEND_STEP.test(st.title))
        ];
        current = 1;
        guard(`list buy: all ${added.length} in the cart; on to the checkout`);
        showPlan();
      } else guard(`list buy: ${added.length} of ${missing.length} in the cart; the plan goes on`);
      continue;
    }
    if (nestable && plan.length > 1 && stepNow && !expanded.has(current) && !obviousAction(stepNow, obs.snapshot) && !SEND_STEP.test(stepNow.title)) {
      expanded.add(current);
      const depth = level.depth + 1;
      const within = [...level.within, goal];
      const sub2 = stepNow.title;
      const facts = ports.historyView ? await level.memory.recall(
        `${goal} ${stepNow.title}`,
        ports.historyView.score,
        3,
        obs.snapshot
      ) : [];
      const subGoal = subgoalText(stepNow, within, [
        ...level.notes,
        ...facts.map((f) => compact(f, MAX_NOTE_CHARS))
      ]);
      ports.onEvent?.({ type: "subgoal", depth, goal: subGoal });
      const expandedStep = current;
      const result2 = await runLevel({ goal: subGoal, maxActions: maxActions - actions }, ports, {
        ...level,
        depth,
        within,
        onSent: () => sentDuring(expandedStep),
        // Every other step above, done or to come: the seat sub-goal re-planned "Open the booking
        // flow" and "Select a nonstop flight", went back to step 1 four times and spent the run's
        // re-plans (26 Nov, run 22).
        later: [
          ...plan.filter((_, i) => i !== current - 1).map((p) => p.title),
          ...level.later ?? []
        ],
        ...stepNow.check ? { doneWhen: stepNow.check } : {}
      });
      ports.onEvent?.({ type: "subgoal", depth, goal: subGoal, result: result2 });
      actions += result2.actions;
      handoffs += result2.handoffs;
      if (!result2.direct) {
        obs = await ports.observe();
        if (result2.sent) {
          const ended = await afterSend();
          if (ended) return ended;
          continue;
        }
        if (result2.outcome === "success") {
          subDone.add(current);
          level.notes.push(
            `${sub2}: ${compact(result2.summary, MAX_NOTE_CHARS)}`.slice(0, MAX_NOTE_CHARS)
          );
          level.memory.add([`done: ${sub2}: ${compact(result2.summary, 240)}`]);
          if (level.notes.length > MAX_NOTES) level.notes.splice(0, level.notes.length - MAX_NOTES);
          last = `${compact(sub2)} -> done: ${compact(result2.summary)}`;
          past.push(last);
          if (level.depth === 0 && current < plan.length && TRANSACTION.test(sub2) && doneNotice("", obs.snapshot, `${sub2} ${(level.task ?? goal).split(/ Known: /)[0]}`)) {
            stateOn.add(current);
            ledger.add(current);
            guard(`step ${current} done, the site confirmed it; on to step ${current + 1}`);
            current += 1;
            advancedTo = current;
            showPlan();
          }
          continue;
        }
        if (actions >= maxActions)
          return stop(`Stopped after ${actions} actions without finishing.`, actions, handoffs);
        if (++level.budget.replans > MAX_REPLANS)
          return stop("Stopped after too many re-plans.", actions, handoffs);
        const replanned = await replanWith(
          `${compact(sub2)} ${result2.outcome === "fail" ? "failed" : "stopped"}: ${compact(result2.summary)}`
        );
        if (replanned === "interrupted") continue;
        if (replanned) return replanned;
        last = `${compact(sub2)} -> ${result2.outcome}; plan changed`;
        past.push(last);
        continue;
      }
    }
    noteOrder(level.memory, obs.snapshot);
    const sending = plan[current - 1];
    const unmade = sending && SEND_STEP.test(sending.title) ? plan.slice(0, current - 1).map((_, k) => k + 1).filter(
      (i) => TRANSACTION.test(plan[i - 1]?.title ?? "") && (setAside.has(i) || !stateOn.has(i))
    ) : [];
    if (unmade.length)
      return stop(
        `Stopped before sending: step ${unmade[0]} ("${compact(plan[unmade[0] - 1]?.title ?? "", 80)}") was not done, and the mail would report it.`,
        actions,
        handoffs
      );
    if (sending && SEND_STEP.test(sending.title) && !sending.title.includes(" \u2014 found: ")) {
      const found = level.notes.filter((n) => !/: last try: /.test(n)).filter((n) => !/^site for the |^[A-Z][a-z]+'s message: /.test(n)).map((n) => n.replace(/^.{0,120}?:\s+/, "")).filter((t) => !/^done: /.test(t)).slice(-2).join("; ");
      const seen2 = found ? "" : refLines(level.memory.text).slice(-2).join("; ");
      const report = tableReport(sending.title, TABLES_SEEN.get(level.memory) ?? []);
      if (!report && !found && !seen2 && /\bfor (?:each|every|all)\b|\breference\b|\bfigures\b|\btotals?\b/i.test(sending.title)) {
        if (HELD_SEND.has(level.memory) || current < 2)
          return stop(
            `Stopped before sending: nothing found yet for "${compact(sending.title, 80)}".`,
            actions,
            handoffs
          );
        HELD_SEND.add(level.memory);
        expanded.delete(current - 1);
        metOnce.delete(current - 1);
        current -= 1;
        guard(`send held: nothing found to send yet; back to step ${current}`);
        showPlan();
        continue;
      }
      const stated = taskStatements(level.task ?? goal).join(" ");
      const picked = ORDERED.has(level.memory) ? PICKED.get(level.memory) : void 0;
      const facts = [
        stated,
        picked && !(found || seen2).includes(picked) ? `ordered: ${picked}` : "",
        found || seen2
      ].filter(Boolean).map((x) => compact(x, 200)).join("; ");
      const body = [facts, report ? report.replace(/\n/g, "; ") : ""].filter(Boolean).join("; ");
      if (body) {
        plan[current - 1] = { ...sending, title: `${sending.title} \u2014 found: ${body}` };
        showPlan();
      }
    }
    if (conditionStepMet(plan[current - 1]?.title ?? "", level.task, obs.snapshot)) {
      guard(`step ${current} met: a result that fits the task is on the page`);
      const ownGoal = (goal.split(/ \(done when:|\. Part of: /)[0] ?? "").trim();
      if (current >= plan.length && level.depth > 0 && TRANSACTION.test(ownGoal) && !plan.some((st) => st.title === ownGoal)) {
        plan.push({ title: ownGoal, check: "" });
        guard(`a fitting result shows; "${compact(ownGoal, 80)}" is still to do`);
      } else if (current >= plan.length && level.depth > 0) {
        return {
          outcome: "success",
          summary: `done: ${compact(plan[current - 1]?.title ?? "", 120)}`,
          actions,
          handoffs
        };
      }
      ledger.add(current);
      metOnce.add(current);
      current += 1;
      showPlan();
      continue;
    }
    {
      const sweepPart = (level.depth > 0 ? goal.split(/ \(done when:|\. Part of: /)[0] : plan[current - 1]?.title) ?? "";
      const swept = SWEPT.get(level.memory) ?? /* @__PURE__ */ new Set();
      SWEPT.set(level.memory, swept);
      const tries = SWEEP_TRIES.get(level.memory) ?? /* @__PURE__ */ new Map();
      SWEEP_TRIES.set(level.memory, tries);
      const keyOf2 = (r) => r.href.replace(/[?#].*$/, "");
      const found = dueRows(sweepPart, obs.snapshot, obs.url ?? "");
      const due = found?.filter(
        (r) => !swept.has(keyOf2(r)) && (tries.get(keyOf2(r)) ?? 0) < MAX_SWEEP_TRIES
      ) ?? null;
      if (found?.length && found.every((r) => swept.has(keyOf2(r)))) {
        if (level.depth > 0)
          return {
            outcome: "success",
            summary: `done: ${compact(sweepPart, 120)} (every row was done before)`,
            actions,
            handoffs
          };
        if (!stateOn.has(current)) {
          stateOn.add(current);
          ledger.add(current);
        }
      }
      if (due?.length) {
        for (const r of due) tries.set(keyOf2(r), (tries.get(keyOf2(r)) ?? 0) + 1);
        const list = obs.url ?? "";
        const listPage = obs.snapshot;
        const done = [];
        const missed = [];
        for (const r of due) {
          const go = parseAgentAction(`goto(${JSON.stringify(r.href)})`);
          if (!go.ok) {
            missed.push(recordId(r.href));
            continue;
          }
          await ports.execute(go.value, `${listPage}
- /url: ${r.href}`);
          obs = await ports.observe();
          const press = partButton(sweepPart, obs.snapshot);
          const act = press ? parseAgentAction(press, obs.snapshot) : null;
          if (!act?.ok) {
            missed.push(recordId(r.href));
            continue;
          }
          const before2 = obs.snapshot;
          guard(`harness: ${press} on ${recordId(r.href)} (every row past the threshold)`);
          await ports.execute(act.value, before2);
          actions += 1;
          obs = await ports.observe();
          if (doneNotice(before2, obs.snapshot, `${sweepPart} ${recordId(r.href)}`)) {
            done.push(r);
            swept.add(keyOf2(r));
          } else missed.push(recordId(r.href));
          const back = parseAgentAction(`goto(${JSON.stringify(list)})`);
          if (back.ok) {
            await ports.execute(back.value, `${obs.snapshot}
- /url: ${list}`);
            obs = await ports.observe();
          }
        }
        const total = moneyTotal(done.map((r) => r.text));
        const label2 = (t) => (/^(.*?[$€£]\s?\d[\d,]*(?:\.\d{2})?)/.exec(t)?.[1] ?? compact(t, 60)).trim();
        const note = `${compact(sweepPart, 80)}: done for ${done.map((r) => label2(r.text)).join(", ")}${total ? `; total ${total}` : ""}`;
        guard(missed.length ? `${note}; not confirmed: ${missed.join(", ")}` : note);
        if (done.length) {
          level.notes.push(note.slice(0, MAX_NOTE_CHARS));
          level.memory.add([`done: ${note}`]);
        }
        if (!missed.length) {
          if (level.depth > 0) return { outcome: "success", summary: note, actions, handoffs };
          ledger.add(current);
          stateOn.add(current);
          past.push(`${compact(sweepPart, 80)} -> done`);
          if (current < plan.length) {
            current += 1;
            showPlan();
            continue;
          }
        }
      }
    }
    const partKey = level.depth > 0 ? 0 : current;
    const thing = level.depth > 0 ? levelThing : !level.look && plan.length > 1 && !SEND_STEP.test(plan[current - 1]?.title ?? "") ? partThing(plan[current - 1]?.title ?? "") : null;
    if (thing && !boundFor.has(partKey)) {
      let rows = recordRows(obs.snapshot, obs.url);
      const parentUrl = (() => {
        try {
          const x = new URL(obs.url ?? "");
          const up = x.pathname.replace(/\/+$/, "").replace(/\/[^/]+$/, "");
          return up && up !== x.pathname ? `${x.origin}${up}` : null;
        } catch {
          return null;
        }
      })();
      if (!rows.length && parentUrl && !climbed.has(partKey)) {
        climbed.add(partKey);
        const back = obs.url;
        const up = parseAgentAction(`goto(${JSON.stringify(parentUrl)})`);
        if (up.ok) {
          await ports.execute(up.value, `${obs.snapshot}
- /url: ${parentUrl}`);
          obs = await ports.observe();
          rows = recordRows(obs.snapshot, obs.url);
          if (!rows.length && back) {
            const ret = parseAgentAction(`goto(${JSON.stringify(back)})`);
            if (ret.ok) {
              await ports.execute(ret.value, `${obs.snapshot}
- /url: ${back}`);
              obs = await ports.observe();
            }
          }
        }
      }
      if (rows.length) {
        boundFor.set(partKey, null);
        const best = (scored) => {
          const top = Math.max(0, ...scored.map((x) => x.score));
          const at = scored.filter((x) => x.score === top);
          return top > 0 && at.length === 1 ? at[0].href : null;
        };
        let pick = best(rows.map((r) => ({ href: r.href, score: thingScore(thing, r.text) })));
        const list = obs.url;
        const listPage = obs.snapshot;
        if (!pick) {
          progress(`Reading each record for "${thing.join(" ")}"`);
          const read2 = [];
          for (const r of rows.slice(0, 12)) {
            const go2 = parseAgentAction(`goto(${JSON.stringify(r.href)})`);
            if (!go2.ok) continue;
            await ports.execute(go2.value, listPage);
            obs = await ports.observe();
            const settle = parseAgentAction("wait(1)");
            for (let k = 0; k < 3 && settle.ok && (obs.url ?? "").replace(/[?#].*$/, "") !== r.href.replace(/[?#].*$/, ""); k++) {
              await ports.execute(settle.value, obs.snapshot);
              obs = await ports.observe();
            }
            const own2 = obs.snapshot.replace(/^(\s*)- navigation "Your sites":[^\n]*\n(?:\1\s+[^\n]*\n?)*/m, "").replace(/^\s*- option "[^"]*".*$/gm, "");
            read2.push({ href: r.href, score: thingScore(thing, own2) });
          }
          pick = best(read2);
          guard(`record scores: ${read2.map((x) => `${recordId(x.href)} ${x.score}`).join(", ")}`);
        }
        const subject = pick ? null : subjectThing(level.task ?? goal);
        if (subject) {
          pick = best(rows.map((r) => ({ href: r.href, score: thingScore(subject, r.text) })));
          if (pick) guard(`the task is about the ${subject.join(" ")}: ${recordId(pick)}`);
        }
        const go = parseAgentAction(`goto(${JSON.stringify(pick ?? list ?? "")})`);
        if (go.ok && (pick || list)) {
          await ports.execute(go.value, `${listPage}
- /url: ${list ?? ""}`);
          obs = await ports.observe();
          level.memory.add(pageFacts("", obs.snapshot));
        }
        if (pick) {
          boundFor.set(partKey, pick);
          guard(`the ${thing.join(" ")} is ${pick}: this part works on it`);
          past.push(`Open the record for "${thing.join(" ")}" -> done (${pick})`);
          continue;
        }
        guard(`no one record fits "${thing.join(" ")}"`);
      }
    }
    const bound = boundFor.get(partKey) ?? null;
    if (bound && obs.url && obs.url !== bound) {
      const parent = (u) => {
        try {
          const x = new URL(u);
          return `${x.host}${x.pathname.replace(/\/[^/]*\/?$/, "")}`;
        } catch {
          return "";
        }
      };
      if (parent(obs.url) === parent(bound) && obs.url.replace(/[?#].*$/, "") !== bound.replace(/[?#].*$/, "")) {
        const go = parseAgentAction(`goto(${JSON.stringify(bound)})`);
        if (go.ok) {
          guard(`another record is open; back to ${bound} for this part`);
          await ports.execute(go.value, `${obs.snapshot}
- /url: ${bound}`);
          obs = await ports.observe();
          continue;
        }
      }
    }
    const readFrom = level.notes.map((n) => /^([A-Z][a-z]+)'s message: /.exec(n)?.[1]).find(Boolean);
    const bareReply = plan[current - 1]?.title.match(
      /^(?:reply|respond)\s+(?:to\s+)?(?![A-Z])(.*)$/i
    );
    if (readFrom && bareReply && !/@/.test(plan[current - 1].title)) {
      plan[current - 1] = { ...plan[current - 1], title: `Reply to ${readFrom}: ${bareReply[1]}` };
      guard(`step ${current} is a reply to ${readFrom}, whose message the run read`);
      showPlan();
    }
    const who = mailPerson(plan[current - 1]?.title ?? "");
    if (who) {
      const addr = addressFor(who, `${obs.snapshot}
${level.memory.text}`);
      if (addr) {
        plan[current - 1] = {
          ...plan[current - 1],
          title: plan[current - 1].title.replace(who, `${who} (${addr})`)
        };
        guard(`${who}'s address, from the page: ${addr}`);
        showPlan();
      }
    }
    const needsAddress = Boolean(who) && !/@/.test(plan[current - 1]?.title ?? "");
    const listLoading = needsAddress && onMailSite(obs.snapshot, obs.url) && !/- row "/.test(obs.snapshot) && !/textbox "(?:To|Subject)\b/i.test(obs.snapshot);
    const reader = messageFrom(plan[current - 1]?.title ?? "");
    let seekMove = null;
    if (seeking.now) {
      const s = seeking.now;
      if (s.stage === "mail") {
        seekMove = mailBarLink(obs.snapshot, obs.url) ?? null;
        s.stage = "open";
        if (!seekMove) seekMove = null;
      }
      if (!seekMove && s.stage === "open") {
        seekMove = subjectMessageLink(s.words, obs.snapshot) ?? (!/- row\b/.test(obs.snapshot) && waitedForList++ < 3 ? "wait(1)" : null);
        if (seekMove && seekMove !== "wait(1)") s.stage = "read";
        else if (!seekMove) seeking.now = null;
      } else if (!seekMove && s.stage === "read") {
        const read2 = pageFacts("", obs.snapshot).filter(
          (f) => /\d/.test(f) && !/^(?:button|link|menuitem|row|cell|Page Title)\b/i.test(f)
        );
        level.memory.add(read2);
        level.notes.push(
          `read for ${s.field}: ${compact(read2.slice(-4).join(" "), MAX_NOTE_CHARS - 30)}`.slice(
            0,
            MAX_NOTE_CHARS
          )
        );
        guard(`looked up ${s.field} in the mail; back to the form`);
        seekMove = `goto(${JSON.stringify(s.back)})`;
        seeking.now = null;
      }
    }
    const lookUp = seekMove ?? (needsAddress ? personMessageLink(who, obs.snapshot) ?? (listLoading && waitedForList++ < 2 ? "wait(1)" : null) : reader && onMailSite(obs.snapshot, obs.url) ? personMessageLink(reader, obs.snapshot) : null);
    const step = plan[current - 1];
    const radio = /^click\(([\w-]+)\).*-> ok/.exec(last)?.[1];
    const chosen = /^select\(([\w-]+),.*-> ok/.exec(last)?.[1] ?? (radio && new RegExp(`- radio "[^"]*" \\[checked\\][^\\n]*\\[ref=${radio}\\]`).test(obs.snapshot) ? radio : null);
    const typed = /^type\(([\w-]+),.*-> ok/.exec(last)?.[1] ?? null;
    const keyOf = (o) => `${current}|${step?.title}|${sansFrame(o)}`;
    const ownMove = !level.look && Boolean(step) && !SEND_STEP.test(step?.title ?? "");
    const picks = {
      // No menu move while the page shows a field the task's words name ("Delivery address"): the menu
      // pick took the shop's "Shop" link off its account page (26 Nov, change_of_address run e).
      menu: ownMove && !fieldNamed(level.task ?? goal, obs.snapshot) ? onceEach(
        menuPicked,
        menuPick(
          level.depth > 0 ? goal.split(/ \(done when:|\. Part of: /)[0] ?? goal : step?.title ?? "",
          obs.snapshot,
          obs.url,
          siteTitleWords(level.task ?? goal)
        ),
        obs.snapshot
      ) : null,
      account: ownMove && !onMailSite(obs.snapshot, obs.url) ? accountLink(level.task ?? goal, obs.snapshot, obs.url) : null
    };
    const byColumn = COLUMN_PICKED.has(level.memory) ? null : columnPick(level.task, obs.snapshot);
    const partNow = level.depth > 0 ? 0 : current;
    const boundAt = boundFor.get(partNow);
    const onBound = Boolean(boundAt) && (obs.url ?? "").replace(/[?#].*$/, "") === (boundAt ?? "").replace(/[?#].*$/, "");
    const ownPart = (level.depth > 0 ? goal.split(/ \(done when:|\. Part of: /)[0] : plan[current - 1]?.title) ?? "";
    if (onBound && askedValuesUnset(ownPart, obs.snapshot).length) askedOn.add(partNow);
    const boundMove = !onBound ? null : askedValueMoves(ownPart, obs.snapshot)[0] ?? (!wrote.has(partNow) ? cannedPick(ownPart, obs.snapshot) : null) ?? (unsaved.has(partNow) && (!ANSWERS.test(ownPart) || wrote.has(partNow)) ? saveAfter(unsaved.get(partNow), obs.snapshot) : null);
    if (bulkMoved && !BULK_DONE.has(level.memory) && !rowStates(obs.snapshot).some((r) => thingScore(bulkMoved, r.text) > 0)) {
      BULK_DONE.set(level.memory, bulkMoved);
      guard(`moved: the list no longer shows the ${bulkMoved.join(" ")}s`);
    }
    if (BULK_DONE.has(level.memory) && BULK_STEP.test(ownPart)) {
      if (level.depth > 0)
        return { outcome: "success", summary: `done: ${compact(ownPart, 120)}`, actions, handoffs };
      ledger.add(current);
      stateOn.add(current);
      if (current < plan.length) {
        past.push(`${compact(ownPart, 80)} -> done`);
        current += 1;
        showPlan();
        continue;
      }
      if (setAside.size) return stop(leftUndone(), actions, handoffs);
      const open2 = plan.findIndex(
        (_, i) => i + 1 < current && !ledger.has(i + 1) && !sentOn.has(i + 1) && !subDone.has(i + 1)
      ) + 1;
      if (open2)
        return stop(
          `Not done: ${compact(plan[open2 - 1]?.title ?? "", 80)} was never confirmed; the rest is done.`,
          actions,
          handoffs
        );
      if (!(level.facts.value.send && !level.facts.sent))
        return {
          outcome: "success",
          summary: `Done: ${compact((level.task ?? goal).split(/ Known: /)[0] ?? goal, 160)}`,
          actions,
          handoffs
        };
    }
    if (/\bAdded\b[^\n]{1,120}\bto (?:your |the )?(?:cart|basket|bag|trolley)\b/i.test(obs.snapshot))
      CARTED.add(level.memory);
    noteOrder(level.memory, obs.snapshot);
    let picking = null;
    if (ORDER_PART.test(ownPart) && !SEND_STEP.test(ownPart) && !CARTED.has(level.memory) && !ORDERED.has(level.memory)) {
      const asked = [level.task ?? "", ...level.memory.text.split("\n")].find(
        (t) => requirements(t)
      );
      const chosen2 = PICKED.get(level.memory);
      const heading = /- heading "([^"]+)"/.exec(obs.snapshot)?.[1] ?? "";
      if (chosen2 && heading && heading.toLowerCase().includes(chosen2.toLowerCase().slice(0, 30))) {
        const add = parsedLines(obs.snapshot).find(
          (l) => l.ref && l.role === "button" && /^add to (?:cart|basket|bag|trolley)$/i.test((l.name ?? "").trim())
        );
        if (add) picking = `click(${add.ref})`;
      } else if (asked && onMailSite(obs.snapshot, obs.url) && ACT_SITE.get(level.memory)) {
        picking = siteBarLink(ACT_SITE.get(level.memory), obs.snapshot);
      } else if (asked) {
        const pick = requirementPick(asked, obs.snapshot);
        if (pick) {
          if (pick.name !== chosen2) guard(`requirements: "${compact(asked, 100)}" -> ${pick.name}`);
          PICKED.set(level.memory, pick.name);
          picking = pick.action;
        }
      }
    }
    if (!picking && !level.look && TRANSACTION.test(ownPart) && !ORDER_PART.test(ownPart) && !stateOn.has(current) && onMailSite(obs.snapshot, obs.url)) {
      const thing2 = partThing(ownPart);
      const read2 = thing2?.length ? level.memory.text.split("\n").some((l) => /[$€£]\s?\d/.test(l) && thingScore(thing2, l) > 0) : false;
      if (read2) picking = partSiteLink(ownPart, obs.snapshot, obs.url);
    }
    const checkout = CARTED.has(level.memory) && ORDER_PART.test(ownPart) && !SEND_STEP.test(ownPart) && !stateOn.has(current) ? checkoutMove(obs.snapshot) : null;
    const listed = narrowList([ownPart, level.task ?? ""], obs.snapshot);
    const narrow = listed && narrowedOn === obs.url && /^type\(/.test(listed) ? 'press("Enter")' : listed;
    if (narrow === 'press("Enter")') autoRan.delete(keyOf(narrow));
    narrowedOn = null;
    const bulkPick = narrow ? null : bulkMove([ownPart, level.task ?? ""], obs.snapshot);
    const bulk = bulkPick?.action ?? null;
    const fitRow = level.look || !TRANSACTION.test(ownPart) ? null : rowFitPick(level.task ?? goal, obs.snapshot);
    const bill = level.look || !/^\s*(?:please\s+)?(?:pay|settle)\b/i.test(ownPart) ? null : billFill(obs.snapshot, level.memory.text);
    const quantities = level.look || QTY_SAVED.has(level.memory) ? null : quantityFill(level.task ?? goal, obs.snapshot);
    const siteStep = step ? siteStepLink(step.title, obs.snapshot, obs.url) : null;
    const dropdown = level.look ? null : comboFix(obs.snapshot, (level.task ?? goal).split(/ Known: /)[0] ?? "");
    const auto = [
      boundMove,
      narrow,
      bulk,
      picking,
      checkout,
      dropdown,
      fitRow,
      siteStep,
      bill,
      quantities,
      byColumn?.action ?? null,
      lookUp,
      obviousAction(step, obs.snapshot),
      picks.account,
      picks.menu,
      mailSiteLink(step, obs.snapshot, obs.url),
      legendPick(level.task, obs.snapshot),
      timedPick(level.task, obs.snapshot),
      looking ? recordLink(looking, level.task, obs.snapshot) : null,
      looking ? senderSite(obs.snapshot, obs.url) : null,
      chosen ? formCommit(chosen, obs.snapshot, level.task, level.facts.value.checks) : null,
      typed && step && !SEND_STEP.test(step.title) ? fieldCommit(typed, obs.snapshot) : null
    ].find((o) => Boolean(o) && !autoRan.has(keyOf(o))) ?? null;
    if (auto) {
      if (auto === bulk && bulkPick?.last) bulkMoved = bulkPick.thing;
      if (auto === narrow && /^type\(/.test(auto)) narrowedOn = obs.url ?? null;
      const rule = auto === boundMove ? "asked value" : auto === narrow ? "narrow the list" : auto === bulk ? "bulk move" : auto === checkout ? "checkout" : auto === dropdown ? "form dropdown" : auto === fitRow ? "fitting row" : auto === siteStep ? "site the step names" : auto === bill ? "bill read" : auto === quantities ? "quantities from the table" : auto === picking ? "requirements" : auto === byColumn?.action ? "column" : auto === lookUp ? seekMove ? "value look-up" : "address look-up" : auto === picks.menu ? "menu link" : auto === picks.account ? "account link" : "obvious move";
      guard(`harness: ${auto} (${rule})`);
    }
    if (auto && byColumn && auto === byColumn.action) {
      COLUMN_PICKED.add(level.memory);
      ports.onEvent?.({ type: "guard", text: `picked by the task's column: ${byColumn.row}` });
    }
    const ask = async () => reply(
      ports.actor(
        await viewed(
          "actor",
          (ax, history) => actorRequest({
            goal,
            plan,
            current,
            past,
            // The actor sees only the options that fit the task's conditions.
            snapshot: rowNamedControls(
              withoutControls(
                fitView(obs.snapshot, level.task),
                refused,
                `${goal.split(/ Known: /)[0]} ${plan[current - 1]?.title ?? ""}`
              )
            ),
            ax,
            history
          })
        ),
        obs.image
      )
    );
    if (auto) autoRan.add(keyOf(auto));
    let raw = auto ?? await ask();
    if (raw === null) continue;
    let line = auto ?? agentReplyText(raw, "actor");
    const why = auto ? null : blocked(line);
    if (why) {
      const ref = /^[a-z_]+\(\s*((?:f\d+)?e\d+)\b/.exec(line)?.[1];
      if (ref) refused.add(ref);
      past.push(`${compact(line)} -> not run: ${why}, choose a different control or action`);
      guard(`repeat blocked (${why}): ${line}`);
      raw = await ask();
      if (raw === null) continue;
      line = agentReplyText(raw, "actor");
      if (blocked(line)) {
        if (++repeatReplans > MAX_REPEAT_REPLANS)
          return stop("Stopped: the same failed action kept coming back.", actions, handoffs);
        const replanned = await replanWith(`${compact(line)} failed; find another way`);
        if (replanned === "interrupted") continue;
        if (replanned) return replanned;
        last = `${compact(line)} failed; plan changed`;
        continue;
      }
    }
    let action = parseAgentAction(line, obs.snapshot);
    if (!action.ok && raw && !auto) {
      const lastLine2 = raw.replace(/<\/?think>/g, "").trim().split("\n").map((l) => l.trim()).filter(Boolean).at(-1) ?? "";
      const retry = lastLine2 && lastLine2 !== line ? parseAgentAction(lastLine2, obs.snapshot) : action;
      if (retry.ok) {
        line = lastLine2;
        action = retry;
      }
    }
    if (!action.ok && action.error.startsWith("stale_ref") && !auto) {
      const fixed2 = staleRefFix(line, obs.snapshot);
      if (fixed2) {
        const retry = parseAgentAction(fixed2, obs.snapshot);
        if (retry.ok) {
          guard(`stale ref resolved: ${compact(line)} -> ${fixed2}`);
          line = fixed2;
          action = retry;
        }
      }
    }
    if (action.ok && action.value.name === "select") {
      const fixed2 = selectOption(line, obs.snapshot);
      const retry = fixed2 ? parseAgentAction(fixed2, obs.snapshot) : null;
      if (fixed2 && retry?.ok) {
        guard(`option matched: ${compact(line)} -> ${fixed2}`);
        line = fixed2;
        action = retry;
      }
    }
    if (action.ok && !auto) {
      const fixed2 = noteTarget(line, obs.snapshot);
      if (fixed2) {
        const retry = parseAgentAction(fixed2, obs.snapshot);
        if (retry.ok) {
          guard(`ref matched to its note: ${compact(line)} -> ${fixed2}`);
          line = fixed2;
          action = retry;
        }
      }
    }
    actions += 1;
    if (!action.ok) {
      invalid += 1;
      if (invalid >= MAX_INVALID_ACTIONS) {
        if (level.depth === 0 && current < plan.length) {
          setAside.add(current);
          guard(
            `step ${current} set aside: its actions could not be read; on to step ${current + 1}`
          );
          past.push(`${compact(plan[current - 1]?.title ?? "", 80)} -> not done, set aside`);
          level.budget.replans = 0;
          invalid = 0;
          current += 1;
          showPlan();
          continue;
        }
        return stop(`The next action could not be read: ${action.error}.`, actions, handoffs);
      }
      last = `${compact(line) || "(empty)"} -> error ${action.error}`;
      past.push(last);
      ports.onEvent?.({ type: "acted", entry: last });
      continue;
    }
    invalid = 0;
    if (typesPassword(action.value, obs.snapshot, focusRef)) {
      last = `${action.value.line} -> not run: a password is the Vault's or the person's to type`;
      past.push(last);
      guard("password typing held");
      ports.onEvent?.({ type: "acted", entry: last });
      continue;
    }
    if (level.look && changesRecord(action.value, obs.snapshot) && !onMailSite(obs.snapshot, obs.url)) {
      guard("look done: the page offers changes to it");
      return {
        outcome: "success",
        summary: `Opened ${looking ?? "it"} on its own page (${obs.url ?? "this page"}); nothing changed yet.`,
        actions,
        handoffs
      };
    }
    const target = action.value.args[0];
    const breaks = /^(click|dblclick|check)$/.test(action.value.name) && target?.kind === "ref" ? [
      ...optionBreaks(level.task, obs.snapshot, target.ref),
      ...timedBreaks(level.task, obs.snapshot, target.ref)
    ] : [];
    const partText = boundFor.get(level.depth > 0 ? 0 : current) ? (level.depth > 0 ? goal.split(/ \(done when:|\. Part of: /)[0] : plan[current - 1]?.title) ?? null : null;
    const gaps = breaks.length ? breaks : partText ? submitGaps(action.value, obs.snapshot, partText, [], level.memory.text, level.facts.key) : submitGaps(
      action.value,
      obs.snapshot,
      level.task,
      level.facts.value.checks,
      level.memory.text,
      level.facts.key
    );
    if (gaps.length) {
      const key = `${sansFrame(bare2(action.value.line))}|${gaps.join("|")}`;
      const times = (gated.get(key) ?? 0) + 1;
      gated.set(key, times);
      const unchosen = gaps.every((g) => /(is not chosen|no option is chosen)$/.test(g));
      if ((breaks.length || unchosen) && times >= 3) failed.add(bare2(action.value.line));
      if (times <= 2 || breaks.length || unchosen) {
        last = `${action.value.line} -> not run: ${breaks.length ? "pick another row" : "fill first"}: ${gaps.join("; ")}`;
        past.push(last);
        guard(`submit held: ${gaps.join("; ")}`);
        ports.onEvent?.({ type: "acted", entry: last });
        continue;
      }
    }
    ports.onEvent?.({
      type: "acting",
      action: action.value,
      byHarness: auto !== null
    });
    const outcome = await ports.execute(action.value, obs.snapshot);
    const before = obs;
    obs = await ports.observe();
    seeTables(level.memory, obs.snapshot);
    level.memory.add(pageFacts(before.snapshot, obs.snapshot));
    if (level.doneWhen && evaluateCheck(level.doneWhen, obs.snapshot) === true) {
      const sentNow = !outcome.isError && SENDS.test(actionKind(action.value.line, before.snapshot));
      if (sentNow) sentDuring(current);
      return {
        outcome: "success",
        summary: `done: ${compact(goal, 120)}`,
        actions,
        handoffs,
        ...sentNow ? { sent: true } : {}
      };
    }
    const samePage = pageStateKey(before.snapshot, before.url, before.scrollY) === pageStateKey(obs.snapshot, obs.url, obs.scrollY);
    const changed = !samePage && (outcome.changed ?? (obs.url !== before.url || Math.abs((obs.scrollY ?? 0) - (before.scrollY ?? 0)) > 50 || pageChanged(before.snapshot, obs.snapshot)));
    const result = outcome.isError ? `${outcome.timeout ? "timeout" : "error"} ${compact(outcome.text)}` : changed ? "ok, page changed" : "ok, no visible change";
    const now = outcome.isError ? [] : stateChanges(before.snapshot, obs.snapshot);
    {
      const key = level.depth > 0 ? 0 : current;
      const at = boundFor.get(key);
      const ref = /^(?:select|type|fill)\(\s*((?:f\d+)?e\d+)/.exec(action.value.line)?.[1];
      if (!outcome.isError && /^(?:select|type|fill)\(/.test(action.value.line))
        touchedAt = obs.url ?? null;
      else if (obs.url !== touchedAt) touchedAt = null;
      if (obs.url !== before.url || /^(?:click|press|dblclick)\(/.test(action.value.line))
        unsaved.delete(key);
      else if (!outcome.isError && ref && at && (obs.url ?? "").replace(/[?#].*$/, "") === at.replace(/[?#].*$/, ""))
        unsaved.set(key, ref);
      if (!outcome.isError && ref && at && obs.url === before.url) {
        const lines = before.snapshot.split("\n");
        const i = lines.findIndex((x) => x.includes(`[ref=${ref}]`));
        const label2 = `${lines[i] ?? ""} ${lines[i - 1] ?? ""}`;
        if (/^type|^fill/.test(action.value.line) ? /textbox/.test(lines[i] ?? "") : /\b(?:answer|reply|canned|template|response)\b/i.test(label2))
          wrote.add(key);
      }
    }
    const viaLink = /^(?:click|dblclick)\(\s*((?:f\d+)?e\d+)/.exec(action.value.line)?.[1];
    const openedLink = Boolean(viaLink) && new RegExp(`- '?link\\b[^\\n]*\\[ref=${viaLink}\\]`).test(before.snapshot);
    if (!outcome.isError && !openedLink && doneNotice(
      before.snapshot,
      obs.snapshot,
      `${plan[current - 1]?.title ?? ""} ${recordId(boundFor.get(level.depth > 0 ? 0 : current))} ${(level.task ?? goal).split(/ Known: /)[0]}`
    ))
      stateOn.add(current);
    {
      const key = level.depth > 0 ? 0 : current;
      const at = boundFor.get(key);
      const title = (level.depth > 0 ? goal.split(/ \(done when:|\. Part of: /)[0] : plan[current - 1]?.title) ?? "";
      const here = at && (obs.url ?? "").replace(/[?#].*$/, "") === at.replace(/[?#].*$/, "");
      if (here && askedOn.has(key) && stateOn.has(current) && !askedValuesUnset(title, obs.snapshot).length && !unsaved.has(key) && (!ANSWERS.test(title) || wrote.has(key))) {
        guard(`${compact(title, 60)}: done, the record shows what it asks and the site saved it`);
        if (level.depth > 0)
          return { outcome: "success", summary: `done: ${compact(title, 120)}`, actions, handoffs };
        ledger.add(current);
        if (current < plan.length) {
          past.push(`${compact(title, 80)} -> done`);
          current += 1;
          showPlan();
          continue;
        }
        if (setAside.size) return stop(leftUndone(), actions, handoffs);
        const open2 = plan.findIndex((_, i) => i + 1 < current && !ledger.has(i + 1) && !sentOn.has(i + 1)) + 1;
        if (open2)
          return stop(
            `Not done: ${compact(plan[open2 - 1]?.title ?? "", 80)} was never confirmed; the rest is done.`,
            actions,
            handoffs
          );
        if (!(level.facts.value.send && !level.facts.sent))
          return {
            outcome: "success",
            summary: notesAnswer() === `Done: ${compact(goal, 160)}` ? `done: ${compact(title, 120)}` : notesAnswer(),
            actions,
            handoffs
          };
      }
    }
    if (!outcome.isError && auto && auto === action.value.line && /^click\(/.test(auto) && quantityFill(level.task ?? goal, before.snapshot) === auto && doneNotice(before.snapshot, obs.snapshot, (level.task ?? goal).split(/ Known: /)[0] ?? goal)) {
      QTY_SAVED.add(level.memory);
      guard("the quantity form is saved, the site confirmed it");
      if (level.depth > 0)
        return {
          outcome: "success",
          summary: `done: ${compact(doneNotice(before.snapshot, obs.snapshot, goal) ?? goal, 120)}`,
          actions,
          handoffs
        };
      const jobs = taskParts(goal).filter((part) => !SEND_STEP.test(asStep(part).title));
      const upTo = jobs.length <= 1 ? plan.findIndex((st, i) => i + 1 >= current && SEND_STEP.test(st.title)) : current;
      const end = upTo < 0 ? plan.length : jobs.length <= 1 ? upTo : current;
      for (let n = current; n <= end; n += 1) {
        stateOn.add(n);
        ledger.add(n);
      }
      if (end < plan.length) {
        past.push(`${compact(plan[current - 1]?.title ?? "", 80)} -> done`);
        current = end + 1;
        advancedTo = current;
        showPlan();
        continue;
      }
      if (setAside.size) return stop(leftUndone(), actions, handoffs);
      if (!(level.facts.value.send && !level.facts.sent))
        return {
          outcome: "success",
          summary: compact(doneNotice(before.snapshot, obs.snapshot, goal) ?? `done: ${goal}`, 200),
          actions,
          handoffs
        };
    }
    const open = outcome.isError ? [] : openGaps(
      obs.snapshot,
      level.task,
      level.facts.value.checks,
      level.memory.text,
      level.facts.key
    );
    let undone = "";
    for (let n = 1; n <= current && n <= plan.length; n += 1) {
      const held = evaluateCheck(plan[n - 1]?.check, obs.snapshot);
      if (held === true) metOnce.add(n);
      else if (held === false && metOnce.has(n) && n < current && hostOf(obs.url) === hostOf(before.url)) {
        const lost = factChanges(before.snapshot, obs.snapshot).join("; ");
        undone = `; undone: step ${n} ${compact(plan[n - 1]?.title ?? "", 60)} was met and is not now${lost ? ` (${lost})` : ""}`;
        guard(`step ${n} undone on the page: back to it`);
        for (const k of [...ledger]) if (k >= n) ledger.delete(k);
        for (const k of [...metOnce]) if (k >= n) metOnce.delete(k);
        current = n;
        showPlan();
        break;
      }
    }
    const meaning = outcome.isError ? null : pageDefinition(plan[current - 1]?.title ?? "", goal, obs.snapshot);
    last = `${action.value.line} -> ${result}${now.length ? `: ${now.join("; ")}` : ""}${undone}${open.length ? `; still open: ${open.join("; ")}` : ""}${meaning ? `; page: "${compact(meaning, 160)}"` : ""}`;
    past.push(last);
    const acted = actionKind(action.value.line, before.snapshot);
    named.set(past.length - 1, `${acted} -> ${result}`);
    if (!outcome.isError && SENDS.test(acted)) sentDuring(current);
    if (!outcome.isError && FOCUSES.has(action.value.name)) {
      const target2 = action.value.args[0];
      if (target2?.kind === "ref") focusRef = target2.ref;
    }
    const sendLabel = outcome.isError || !changed ? null : SEND_BUTTON.exec(acted)?.[1];
    const sendingNote = /- (?:alert|status)\b[^\n]*(?:\n[^\n]*){0,2}?\b(?:sending|sent)\b/i;
    if (sendLabel && (!obs.snapshot.includes(`button "${sendLabel}"`) || sendingNote.test(obs.snapshot) && !sendingNote.test(before.snapshot))) {
      ports.onEvent?.({ type: "acted", entry: last });
      const ended = await afterSend();
      if (ended) return ended;
      continue;
    }
    if (level.depth > 0 && !level.look && changed && !outcome.isError && !openedLink && /^(click|dblclick|press)$/.test(action.value.name)) {
      const own2 = goal.split(/ \(done when:|\. Part of: /)[0] ?? goal;
      const notice = doneNotice(
        before.snapshot,
        obs.snapshot,
        `${own2} ${(level.task ?? "").split(/ Known: /)[0]}`
      );
      if (notice) {
        ports.onEvent?.({ type: "acted", entry: last });
        guard(`the site says it is done: ${compact(notice, 100)}`);
        const verb = /^\s*(?:please\s+)?([A-Za-z]+)/i.exec(own2)?.[1]?.toLowerCase();
        if (verb)
          DONE_VERBS.set(level.memory, /* @__PURE__ */ new Set([...DONE_VERBS.get(level.memory) ?? [], verb]));
        return { outcome: "success", summary: notice, actions, handoffs };
      }
    }
    if (level.depth === 0 && current < plan.length && changed && !outcome.isError && !openedLink && /^(click|dblclick|press)$/.test(action.value.name)) {
      const notice = doneNotice(before.snapshot, obs.snapshot, step?.title ?? "");
      if (notice) {
        ports.onEvent?.({ type: "acted", entry: last });
        guard(`step ${current} done, the site says: ${compact(notice, 100)}`);
        const verb = /^\s*([A-Za-z]+)/.exec(step?.title ?? "")?.[1]?.toLowerCase();
        if (verb)
          DONE_VERBS.set(level.memory, /* @__PURE__ */ new Set([...DONE_VERBS.get(level.memory) ?? [], verb]));
        level.notes.push(
          `${compact(step?.title ?? "", 60)}: ${compact(notice, MAX_NOTE_CHARS)}`.slice(
            0,
            MAX_NOTE_CHARS
          )
        );
        metOnce.add(current);
        current += 1;
        showPlan();
        continue;
      }
    }
    ports.onEvent?.({ type: "acted", entry: last });
    const heldMove = Boolean(auto) && outcome.isError && /^blocked: (?:the|this) page does not show\b/.test(outcome.text) && (heldTries.get(keyOf(auto)) ?? 0) < 3;
    if (heldMove) {
      heldTries.set(keyOf(auto), (heldTries.get(keyOf(auto)) ?? 0) + 1);
      autoRan.delete(keyOf(auto));
      guard(`held by the browser, tried again next turn: ${action.value.line}`);
      continue;
    } else if (outcome.isError && !/^(scroll_|wait|press)/.test(action.value.line))
      failed.add(bare2(action.value.line));
    if (changed) dead.clear();
    else if (!outcome.isError && /^(click|dblclick)\(/.test(action.value.line))
      dead.add(clickKey(action.value.line));
    const pair = `${sansFrame(action.value.line)}@${pageStateKey(before.snapshot, before.url, before.scrollY)}`;
    seen.set(pair, (seen.get(pair) ?? 0) + 1);
    const lastThree = past.slice(-3);
    const sameAction = sansFrame(action.value.line);
    sameSpot = sameAction === lastLine && obs.url === lastUrl ? sameSpot + 1 : 1;
    sameRow = sameAction === lastLine && !/^(scroll_|wait|press)/.test(action.value.line) ? sameRow + 1 : 1;
    lastLine = sameAction;
    if (obs.url !== lastUrl && !recentUrls.includes(obs.url)) recentKinds = [];
    recentUrls = [...recentUrls, obs.url].slice(-8);
    const kind = /^(scroll_|wait|press)/.test(action.value.line) ? "" : actionKind(action.value.line, before.snapshot);
    recentKinds = [...recentKinds, kind].slice(-8);
    sameKind = kind ? recentKinds.filter((k) => k === kind).length : 0;
    lastUrl = obs.url;
    const looping = (seen.get(pair) ?? 0) >= 2 || sameSpot >= 3 || sameRow >= 6 || sameKind >= 4 || lastThree.length === 3 && lastThree.every((entry) => !/-> ok, page changed(:|;|$)/.test(entry));
    if (looping && !auto) {
      seen.clear();
      sameSpot = 0;
      sameRow = 0;
      sameKind = 0;
      recentKinds = [];
      recentUrls = [];
      if (loopedAt === current && current < plan.length && stateOn.has(current) && !stepUnset(plan[current - 1]?.title ?? "", obs.snapshot)) {
        guard(`loop again on step ${current}: treated as done, on to step ${current + 1}`);
        ledger.add(current);
        current += 1;
        loopedAt = 0;
        last = `${last}; step done, moving on`;
        showPlan();
        continue;
      }
      loopedAt = current;
      if (++level.budget.replans > MAX_REPLANS)
        return stop("Stopped: stuck in a loop.", actions, handoffs);
      guard(`loop: ${action.value.line}; re-planning`);
      const replanned = await replanWith(
        `stuck: repeating ${compact(action.value.line)} with no progress`
      );
      if (replanned === "interrupted") continue;
      if (replanned) return replanned;
      last = `${last}; stuck, plan changed`;
      continue;
    }
    const opened = /^(Open|Click) /.test(step?.title ?? "") && evaluateCheck(step?.check, obs.snapshot) === null && obs.url !== before.url && !outcome.isError;
    const met = outcome.isError ? null : evaluateCheck(step?.check, obs.snapshot);
    const pressed = !outcome.isError && obs.url !== before.url && clickedNamed(step?.title ?? "", action.value.line, before.snapshot);
    if (pressed && current >= plan.length && level.depth > 0) {
      return {
        outcome: "success",
        summary: `done: ${compact(step?.title ?? goal, 120)}`,
        actions,
        handoffs
      };
    }
    if (current < plan.length && (met === true || pressed || auto && opened)) {
      ledger.add(current);
      current += 1;
      skipEvaluator = true;
      quietTurns = 0;
      showPlan();
    } else if (auto && !outcome.isError && SEND_STEP.test(step?.title ?? "") && obs.url !== before.url) {
      skipEvaluator = true;
    } else if (met === false && FORM_CHECK.has(parseCheck(typedCheck(step?.check, obs.snapshot))?.kind ?? "") && quietTurns < MAX_QUIET_TURNS) {
      quietTurns += 1;
      skipEvaluator = true;
    } else quietTurns = 0;
  }
}
function clickedNamed(title, line, snapshot) {
  const trimmed = title.trim();
  const prefix = /^(?:click|press|tap|hit)\s+(?:the\s+)?/i.exec(trimmed);
  let rawName = prefix ? trimmed.slice(prefix[0].length).trimStart() : "";
  if (rawName.endsWith(".")) rawName = rawName.slice(0, -1);
  rawName = rawName.replace(/(?<=\s)(?:button|link)$/i, "").trimEnd();
  if (rawName.length > 1 && rawName.startsWith('"')) rawName = rawName.slice(1);
  if (rawName.length > 1 && rawName.endsWith('"')) rawName = rawName.slice(0, -1);
  const named = rawName.toLowerCase();
  const ref = /^(?:click|dblclick)\(\s*([a-z0-9]+)/i.exec(line)?.[1];
  if (!named || !ref) return false;
  const at = parsedLines(snapshot).find((l) => l.ref === ref);
  const name = at?.name?.toLowerCase() ?? "";
  return Boolean(
    at && /^(button|link)$/.test(at.role ?? "") && name && (name.includes(named) || named.includes(name))
  );
}
function stop(summary, actions, handoffs) {
  return { outcome: "stopped", summary, actions, handoffs };
}
function actionKind(line, snapshot) {
  const call = /^([a-z_]+)\(\s*([a-z0-9]+)\b/i.exec(line);
  if (!call) return line;
  const ref = call[2] ?? "";
  const at = snapshot.split("\n").find((row) => row.includes(`[ref=${ref}]`));
  if (!at) return line;
  const element = at.slice(0, at.indexOf(`[ref=${ref}]`)).replace(/\s*\[[^\]]*\]/g, "").replace(/^\s*-\s*/, "").trim();
  return `${call[1]} ${element}${line.slice(call[0].length).replace(/\)\s*$/, "")}`;
}
var FOCUSES = /* @__PURE__ */ new Set(["click", "dblclick", "tripleclick", "focus", "clear", "type", "set"]);
var PASSWORD_WORD = /\b(password|passcode|passwort|mot de passe)\b/i;
var PASSWORD_FIELD = new RegExp(`^\\s*- '?textbox\\b[^\\n]*${PASSWORD_WORD.source}`, "i");
function typesPassword(action, snapshot, focusRef) {
  if (action.name !== "type" && action.name !== "set") return false;
  const rows = snapshot.split("\n");
  const isPassword = (row) => PASSWORD_FIELD.test(row ?? "");
  const rowOf2 = (ref) => rows.find((line) => line.includes(`[ref=${ref}]`));
  const anyPassword = () => rows.some(isPassword);
  const target = action.args.length > 1 ? action.args[0] : void 0;
  switch (target?.kind) {
    case "ref":
      return isPassword(rowOf2(target.ref));
    case "text": {
      const name = target.text.trim().toLowerCase();
      return PASSWORD_WORD.test(name) || rows.some((row) => isPassword(row) && row.toLowerCase().includes(`"${name}"`));
    }
    case "point":
      return anyPassword();
    default: {
      const active = rows.find((line) => /\[active\]/.test(line) && /\[ref=/.test(line));
      if (active) return isPassword(active);
      const focused = focusRef ? rowOf2(focusRef) : void 0;
      if (focused) return isPassword(focused);
      return anyPassword();
    }
  }
}
function noteWords(line) {
  const note = /\)\s+#\s(.*)$/s.exec(line)?.[1] ?? "";
  return (note.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(
    (w) => w.length > 2 && !NOTE_STOP.has(w)
  );
}
function bestByNote(words, snapshot) {
  let best = "";
  let bestScore = 0;
  let tie = false;
  for (const row of snapshot.split("\n")) {
    const rowRef = extractRef(row);
    const name = /"([^"]+)"/.exec(row)?.[1]?.toLowerCase();
    if (!rowRef || !name) continue;
    const score = words.filter((w) => name.includes(w)).length;
    if (score > bestScore) {
      best = rowRef;
      bestScore = score;
      tie = false;
    } else if (score === bestScore && score > 0) tie = true;
  }
  return bestScore >= 2 && !tie ? { ref: best, score: bestScore } : null;
}
function noteTarget(line, snapshot) {
  const call = /^([a-z_]+)\(\s*((?:f\d+)?e\d+)\b/.exec(line);
  if (!call) return null;
  const ref = call[2] ?? "";
  const words = noteWords(line);
  if (words.length < 2) return null;
  const row = snapshot.split("\n").find((r) => r.includes(`[ref=${ref}]`));
  const name = row ? /"([^"]+)"/.exec(row)?.[1]?.toLowerCase() : void 0;
  if (!name || words.some((w) => name.includes(w) || w.length > 3 && name.includes(w.slice(0, 4))))
    return null;
  if (!/[a-z]{3,}/.test(name)) return null;
  const best = bestByNote(words, snapshot);
  if (!best || best.ref === ref) return null;
  const target = snapshot.split("\n").find((r) => r.includes(`[ref=${best.ref}]`)) ?? "";
  const role = /^\s*- '?([a-z]+)/.exec(target)?.[1] ?? "";
  const fits = call[1] === "type" || call[1] === "fill" ? /^(textbox|searchbox|combobox|spinbutton)$/.test(role) : /^(button|link|checkbox|radio|tab|menuitem|option|combobox|switch|menuitemcheckbox|menuitemradio)$/.test(
    role
  );
  if (!fits) return null;
  return line.replace(/\)\s+#\s.*$/s, ")").replace(ref, best.ref);
}
var NOTE_STOP = new Set(
  "the a an to of in on for and or is be by with this that it at as from opens open click clicking go page tab".split(
    " "
  )
);
function staleRefFix(line, snapshot) {
  const call = /^([a-z_]+)\(\s*((?:f\d+)?e(\d+))\b/.exec(line);
  if (!call) return null;
  const [, , ref, num] = call;
  const refs = extractAllRefs(snapshot);
  const bare3 = line.replace(/\)\s+#\s.*$/s, ")");
  const sameNumber = refs.filter((r) => r !== ref && new RegExp(`^(?:f\\d+)?e${num}$`).test(r));
  if (sameNumber.length === 1) return bare3.replace(ref, sameNumber[0]);
  const note = /\)\s+#\s(.*)$/s.exec(line)?.[1] ?? "";
  const words = (note.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(
    (w) => w.length > 2 && !NOTE_STOP.has(w)
  );
  if (!words.length) return null;
  let best = "";
  let bestScore = 0;
  let tie = false;
  for (const row of snapshot.split("\n")) {
    const rowRef = extractRef(row);
    const name = /"([^"]+)"/.exec(row)?.[1]?.toLowerCase();
    if (!rowRef || !name) continue;
    const score = words.filter((w) => name.includes(w)).length;
    if (score > bestScore) {
      best = rowRef;
      bestScore = score;
      tie = false;
    } else if (score === bestScore && score > 0) tie = true;
  }
  return bestScore >= 2 && !tie ? bare3.replace(ref, best) : null;
}
function hostOf(url) {
  try {
    return new URL(url ?? "").host;
  } catch {
    return "";
  }
}

// src/index.ts
var USE_ENGINE_VERSION = "0.0.1";
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  ACTION_SOURCES,
  ACTION_STATES,
  ACTION_TYPES,
  AGENT_ANSWER_TASK,
  AGENT_IMAGE_MARKER,
  AGENT_MAX_ACTIONS,
  AGENT_ROLE_INSTRUCTIONS,
  AgentInterrupted,
  COMPUTER_USE_ACTION_TYPE,
  DurableQueue,
  HandlerRegistry,
  IDENTIFIER,
  RAILS,
  RISK_CLASSES,
  RunMemory,
  SEND_STEP,
  USE_ENGINE_VERSION,
  UseEngine,
  VERIFICATION_METHODS,
  WEB_USE_ACTION_TYPE,
  accountLink,
  accountSites,
  actionMachine,
  actionProposalSchema,
  actionRecordSchema,
  actorRequest,
  addressFor,
  agentReplyText,
  answerNotBacked,
  answerRequest,
  askedValueMoves,
  askedValuesUnset,
  attemptLogEntrySchema,
  billFill,
  bodyEmpty,
  boundedSnapshot,
  bulkMove,
  cannedPick,
  canonicalJson,
  changesRecord,
  checkLines,
  checkoutMove,
  clickedNamed,
  columnPick,
  comboFix,
  compactSnapshot,
  computePayloadHash,
  conditionStepMet,
  countMet,
  createActionActor,
  doneNotice,
  dueRows,
  evaluateCheck,
  evaluatorRequest,
  factChanges,
  factText,
  fieldCommit,
  fieldNamed,
  fieldValue,
  fileOpen,
  fitView,
  formCommit,
  fullPageAx,
  gateAction,
  groundCheck,
  hubLinks,
  itemLink,
  jobWords,
  labelRepeats,
  ledgerMove,
  legendLetters,
  legendPick,
  linksTo,
  listAfter,
  listBuyAsk,
  listMinus,
  listRows,
  mailBarLink,
  mailPerson,
  mailSiteLink,
  menuPick,
  messageFrom,
  missingParts,
  mixedSelectAll,
  moneyTotal,
  namesSite,
  narrowList,
  noteTarget,
  obviousAction,
  onMailSite,
  openGaps,
  optionBreaks,
  ownRecord,
  ownSteps,
  pageChanged,
  pageDefinition,
  pageFacts,
  pageStateKey,
  parseActionProposal,
  parseActionRecord,
  parseAgentAction,
  parseAgentPlan,
  parseAgentVerdict,
  parseCheck,
  parsedLines,
  partButton,
  partSiteLink,
  partThing,
  pastLines,
  perSiteParts,
  personMessageLink,
  personThing,
  pickedPastLines,
  planLines,
  plannerRequest,
  plannerResponse,
  planningView,
  quantityFill,
  rankedHistory,
  rankedPageView,
  recordKeyOf,
  recordLink,
  recordRows,
  refLines,
  requirementPick,
  requirements,
  retryDecision,
  rowBreaks,
  rowFitPick,
  rowNamedControls,
  rowOf,
  rowStates,
  runAgentLoop,
  runAttempt,
  saveAfter,
  scope,
  searchField,
  selectOption,
  selectionMissing,
  sendAsk,
  senderSite,
  siteBarLink,
  siteOfStep,
  siteScore,
  siteShows,
  siteStepIsOn,
  siteStepLink,
  siteStepTitle,
  siteTitleWords,
  snapshotRefs,
  snapshotTables,
  splitAtImage,
  staleRefFix,
  stateChanges,
  stepUnset,
  stricterRisk,
  subjectMessageLink,
  subjectThing,
  submitGaps,
  tableReport,
  taskDates,
  taskFacts,
  taskParts,
  taskPlaces,
  taskSpan,
  taskStatements,
  taskStems,
  thingHomes,
  thingScore,
  timedBreaks,
  timedPick,
  topChecklist,
  typedCheck,
  unquoteLines,
  verifyPayloadBinding,
  withoutControls
});
//# sourceMappingURL=index.js.map