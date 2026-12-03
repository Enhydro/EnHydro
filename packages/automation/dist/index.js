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
  AUTOMATION_TASK_CONTROL_INTENTS: () => AUTOMATION_TASK_CONTROL_INTENTS,
  AUTOMATION_TASK_KINDS: () => AUTOMATION_TASK_KINDS,
  AUTOMATION_TASK_READ_STATUSES: () => AUTOMATION_TASK_READ_STATUSES,
  AUTOMATION_TASK_STATUSES: () => AUTOMATION_TASK_STATUSES,
  HUMAN_REQUIRED_REASONS: () => HUMAN_REQUIRED_REASONS,
  INPUT_OWNERS: () => INPUT_OWNERS,
  allowedAutomationTaskControls: () => allowedAutomationTaskControls,
  automationCommandForControl: () => automationCommandForControl,
  automationTaskControlLabel: () => automationTaskControlLabel,
  automationTaskKindBadgeLabel: () => automationTaskKindBadgeLabel,
  automationTaskKindLabel: () => automationTaskKindLabel,
  automationTaskReadStatus: () => automationTaskReadStatus,
  automationTaskStatusLabel: () => automationTaskStatusLabel,
  canAgentAct: () => canAgentAct,
  classifyHumanRequiredReason: () => classifyHumanRequiredReason,
  createAutomationTask: () => createAutomationTask,
  createComputerUseTask: () => createComputerUseTask,
  createWebUseTask: () => createWebUseTask,
  isAutomationTaskTerminal: () => isAutomationTaskTerminal,
  parseAutomationTaskKind: () => parseAutomationTaskKind,
  parseAutomationTaskReadStatus: () => parseAutomationTaskReadStatus,
  parseAutomationTaskStatus: () => parseAutomationTaskStatus,
  parseInputOwner: () => parseInputOwner,
  selectApplicationTarget: () => selectApplicationTarget,
  selectApplicationTargetFromGoal: () => selectApplicationTargetFromGoal,
  transitionAutomationTask: () => transitionAutomationTask,
  transitionComputerUseTask: () => transitionComputerUseTask,
  transitionWebUseTask: () => transitionWebUseTask
});
module.exports = __toCommonJS(index_exports);

// src/contracts.ts
var AUTOMATION_TASK_KINDS = ["web_use", "computer_use"];
var AUTOMATION_TASK_STATUSES = [
  "preparing",
  "running",
  "waiting_for_user",
  "paused",
  "verifying",
  "completed",
  "failed",
  "stopped"
];
var INPUT_OWNERS = ["none", "agent", "user"];
var HUMAN_REQUIRED_REASONS = [
  "authentication",
  "sensitive_input",
  "payment",
  "ambiguous_target",
  "recovery_exhausted",
  "other"
];

// src/controller.ts
var TERMINAL_STATUSES = /* @__PURE__ */ new Set([
  "completed",
  "failed",
  "stopped"
]);
function createAutomationTask(input) {
  const taskId = input.taskId.trim();
  if (!taskId) {
    throw new Error("taskId must not be empty");
  }
  return {
    taskId,
    kind: input.kind,
    status: "preparing",
    revision: 0,
    inputLease: { owner: "none", epoch: 0 },
    checkpointId: input.checkpointId,
    observationRequired: false,
    updatedAt: input.now
  };
}
function createComputerUseTask(input) {
  return createAutomationTask({ ...input, kind: "computer_use" });
}
function createWebUseTask(input) {
  return createAutomationTask({ ...input, kind: "web_use" });
}
function canAgentAct(snapshot, leaseEpoch) {
  return (snapshot.status === "running" || snapshot.status === "verifying") && snapshot.inputLease.owner === "agent" && snapshot.inputLease.epoch === leaseEpoch && !snapshot.observationRequired;
}
function transitionComputerUseTask(snapshot, command, now) {
  return transitionAutomationTask(snapshot, command, now);
}
function transitionWebUseTask(snapshot, command, now) {
  return transitionAutomationTask(snapshot, command, now);
}
function transitionAutomationTask(snapshot, command, now) {
  if (TERMINAL_STATUSES.has(snapshot.status)) {
    return reject(snapshot, `task is already ${snapshot.status}`);
  }
  const next = reduce(snapshot, command, now);
  if (typeof next === "string") {
    return reject(snapshot, next);
  }
  const committed = {
    ...next,
    revision: snapshot.revision + 1,
    updatedAt: now
  };
  return {
    accepted: true,
    snapshot: committed,
    event: createEvent(snapshot, committed, command, now)
  };
}
function reduce(snapshot, command, now) {
  switch (command.type) {
    case "START":
      return start(snapshot);
    case "OBSERVATION_READY":
      return acceptObservation(snapshot, command.leaseEpoch);
    case "SET_CHECKPOINT":
      return setCheckpoint(snapshot, command.checkpointId);
    case "PAUSE":
      return pause(snapshot);
    case "RESUME":
      return resume(snapshot);
    case "REQUIRE_USER":
      return requireUser(snapshot, command, now);
    case "TAKE_OVER":
      return takeOver(snapshot);
    case "CONTINUE":
      return continueAgent(snapshot);
    case "BEGIN_VERIFICATION":
      return beginVerification(snapshot);
    case "COMPLETE":
      return complete(snapshot);
    case "FAIL":
      return fail(snapshot, command.message);
    case "STOP":
      return finish(snapshot, "stopped");
  }
}
function start(snapshot) {
  if (snapshot.status !== "preparing") return "only a preparing task can start";
  return withAgentLease(snapshot, "running", true);
}
function acceptObservation(snapshot, leaseEpoch) {
  if (snapshot.status !== "running" && snapshot.status !== "verifying") {
    return "an observation is not expected in the current state";
  }
  if (snapshot.inputLease.owner !== "agent") return "the agent does not own input";
  if (snapshot.inputLease.epoch !== leaseEpoch) return "the input lease is stale";
  if (!snapshot.observationRequired) return "a fresh observation is not required";
  return { ...snapshot, observationRequired: false };
}
function setCheckpoint(snapshot, value) {
  const checkpointId = value.trim();
  return checkpointId ? { ...snapshot, checkpointId } : "checkpointId must not be empty";
}
function pause(snapshot) {
  if (snapshot.status !== "running" && snapshot.status !== "verifying") {
    return "only an active task can pause";
  }
  return withLease(snapshot, "paused", "none", false);
}
function resume(snapshot) {
  if (snapshot.status !== "paused" || snapshot.inputLease.owner === "user") {
    return "only a parked task can resume";
  }
  return withAgentLease(snapshot, "running", true);
}
function requireUser(snapshot, command, now) {
  if (snapshot.status !== "running" && snapshot.status !== "verifying") {
    return "only an active task can request the user";
  }
  const message = command.message.trim();
  if (!message) return "the user request must explain what is needed";
  return {
    ...withLease(snapshot, "waiting_for_user", "user", false),
    humanRequired: { reason: command.reason, message, requestedAt: now }
  };
}
function takeOver(snapshot) {
  const allowed = ["running", "verifying", "paused"].includes(snapshot.status);
  if (!allowed || snapshot.inputLease.owner === "user") {
    return "the user cannot take over the current task";
  }
  return withLease(snapshot, "paused", "user", false);
}
function continueAgent(snapshot) {
  const parked = snapshot.status === "waiting_for_user" || snapshot.status === "paused";
  if (!parked || snapshot.inputLease.owner !== "user") {
    return "the user must own input before continuing the agent";
  }
  return { ...withAgentLease(snapshot, "running", true), humanRequired: void 0 };
}
function beginVerification(snapshot) {
  if (snapshot.status !== "running" || snapshot.inputLease.owner !== "agent") {
    return "only a running agent task can begin verification";
  }
  if (snapshot.observationRequired) return "a fresh observation is required first";
  return { ...snapshot, status: "verifying", observationRequired: true };
}
function complete(snapshot) {
  if (snapshot.status !== "verifying") return "a task must verify before it completes";
  if (snapshot.observationRequired) return "verification needs a fresh observation";
  return finish(snapshot, "completed");
}
function fail(snapshot, value) {
  const message = value.trim();
  return message ? { ...finish(snapshot, "failed"), failure: message } : "a failure must explain what happened";
}
function withAgentLease(snapshot, status, observationRequired) {
  return withLease(snapshot, status, "agent", observationRequired);
}
function withLease(snapshot, status, owner, observationRequired) {
  return {
    ...snapshot,
    status,
    inputLease: { owner, epoch: snapshot.inputLease.epoch + 1 },
    observationRequired
  };
}
function finish(snapshot, status) {
  return {
    ...withLease(snapshot, status, "none", false),
    humanRequired: void 0
  };
}
function createEvent(previous, snapshot, command, at) {
  return {
    type: `${snapshot.kind}_task_changed`,
    kind: snapshot.kind,
    taskId: snapshot.taskId,
    revision: snapshot.revision,
    command: command.type,
    previousStatus: previous.status,
    snapshot,
    at
  };
}
function reject(snapshot, reason) {
  return { accepted: false, snapshot, reason };
}

// src/read-model.ts
var AUTOMATION_TASK_READ_STATUSES = [
  "running",
  "paused",
  "waiting",
  "reconnecting",
  "done",
  "failed",
  "stopped"
];
var AUTOMATION_TASK_CONTROL_INTENTS = [
  "pause",
  "resume",
  "stop",
  "takeover"
];
function parseAutomationTaskKind(value) {
  return typeof value === "string" && AUTOMATION_TASK_KINDS.includes(value) ? value : void 0;
}
function parseAutomationTaskStatus(value) {
  return typeof value === "string" && AUTOMATION_TASK_STATUSES.includes(value) ? value : void 0;
}
function parseAutomationTaskReadStatus(value) {
  return typeof value === "string" && AUTOMATION_TASK_READ_STATUSES.includes(value) ? value : void 0;
}
function parseInputOwner(value) {
  return typeof value === "string" && INPUT_OWNERS.includes(value) ? value : void 0;
}
function automationTaskReadStatus(status) {
  switch (status) {
    case "preparing":
    case "running":
    case "verifying":
      return "running";
    case "waiting_for_user":
      return "waiting";
    case "paused":
      return "paused";
    case "completed":
      return "done";
    case "failed":
      return "failed";
    case "stopped":
      return "stopped";
  }
}
function isAutomationTaskTerminal(status) {
  return status === "done" || status === "failed" || status === "stopped";
}
function allowedAutomationTaskControls(context) {
  if (isAutomationTaskTerminal(context.status)) return [];
  if (context.status === "waiting" || context.status === "paused") return ["resume", "stop"];
  if (context.status === "running" || context.status === "reconnecting") {
    return context.allowTakeover ? ["pause", "stop", "takeover"] : ["pause", "stop"];
  }
  return [];
}
function automationTaskControlLabel(intent, context) {
  if (intent === "resume" && (context?.status === "waiting" || context?.inputOwner === "user")) {
    return "Continue";
  }
  switch (intent) {
    case "pause":
      return "Pause";
    case "resume":
      return "Resume";
    case "stop":
      return "Stop";
    case "takeover":
      return "Take Over";
  }
}
function automationTaskStatusLabel(status) {
  switch (status) {
    case "running":
      return "Running";
    case "paused":
      return "Paused";
    case "waiting":
      return "Waiting for you";
    case "reconnecting":
      return "Reconnecting";
    case "done":
      return "Done";
    case "failed":
      return "Failed";
    case "stopped":
      return "Stopped";
  }
}
function automationTaskKindLabel(kind) {
  return kind === "web_use" ? "Web Use" : "Computer Use";
}
function automationTaskKindBadgeLabel(kind) {
  return automationTaskKindLabel(kind).toUpperCase();
}
function automationCommandForControl(intent, context) {
  switch (intent) {
    case "pause":
      return { type: "PAUSE" };
    case "stop":
      return { type: "STOP" };
    case "takeover":
      return { type: "TAKE_OVER" };
    case "resume":
      return context.status === "waiting" || context.inputOwner === "user" ? { type: "CONTINUE" } : { type: "RESUME" };
  }
}

// src/application-target.ts
function selectApplicationTarget(requestedName, candidates) {
  const query = normalizeName(requestedName);
  if (!query) return { outcome: "not_found" };
  const ranked = candidates.filter(isValidTarget).map((target) => rankTarget(query, target)).filter((target) => target !== void 0).sort(compareRankedTargets);
  return selectRankedTarget(ranked);
}
function selectApplicationTargetFromGoal(goal, candidates, excludedIds = []) {
  const normalizedGoal = normalizeName(goal);
  if (!normalizedGoal) return { outcome: "not_found" };
  const excluded = new Set(excludedIds);
  const ranked = candidates.filter((target) => !excluded.has(target.id) && isValidTarget(target)).map((target) => rankTargetInGoal(normalizedGoal, target)).filter((target) => target !== void 0).sort(compareRankedTargets);
  return selectRankedTarget(ranked);
}
function rankTarget(query, target) {
  const name = normalizeName(target.displayName);
  const id = normalizeName(target.id);
  const aliases = (target.aliases ?? []).map(normalizeName).filter(Boolean);
  let identityScore = 0;
  let match = "prefix";
  if (sameNormalizedName(name, query)) {
    identityScore = 400;
    match = "name";
  } else if (aliases.some((alias) => sameNormalizedName(alias, query))) {
    identityScore = 350;
    match = "alias";
  } else if (id === query) {
    identityScore = 300;
    match = "id";
  } else if (query.length >= 3 && (compactName(name).startsWith(compactName(query)) || aliases.some((alias) => compactName(alias).startsWith(compactName(query))))) {
    identityScore = 200;
  }
  if (identityScore === 0) return void 0;
  const availabilityScore = (target.hasVisibleWindow ? 2 : 0) + (target.running ? 1 : 0) + (target.launchable ? 1 : 0);
  return { target, identityScore, availabilityScore, match };
}
function compareRankedTargets(a, b) {
  return b.identityScore - a.identityScore || b.availabilityScore - a.availabilityScore || a.target.id.localeCompare(b.target.id);
}
function rankTargetInGoal(goal, target) {
  const declaredNames = [
    { value: normalizeName(target.displayName), match: "name" },
    ...(target.aliases ?? []).map((value) => ({ value: normalizeName(value), match: "alias" }))
  ].filter(
    ({ value }) => value.length >= 2 && containsNormalizedName(goal, value) && hasApplicationReferenceContext(goal, value)
  );
  if (declaredNames.length === 0) return void 0;
  declaredNames.sort((a, b) => b.value.length - a.value.length);
  const best = declaredNames[0];
  return {
    target,
    identityScore: (goal === best.value ? 2e3 : 1e3) + best.value.length,
    availabilityScore: (target.hasVisibleWindow ? 2 : 0) + (target.running ? 1 : 0) + (target.launchable ? 1 : 0),
    match: best.match
  };
}
function hasApplicationReferenceContext(goal, name) {
  if (name.includes(" ") || goal === name) return true;
  const words = goal.split(" ");
  const directCues = /* @__PURE__ */ new Set([
    "from",
    "in",
    "inside",
    "launch",
    "open",
    "run",
    "start",
    "use",
    "using",
    "via",
    "with",
    "within"
  ]);
  const appNouns = /* @__PURE__ */ new Set(["app", "application", "browser", "program"]);
  for (let index = 0; index < words.length; index += 1) {
    if (words[index] !== name) continue;
    if (index > 0 && directCues.has(words[index - 1])) return true;
    if (index > 2 && words[index - 1] === "to" && words[index - 2] === "in" && ["sign", "log"].includes(words[index - 3])) {
      return true;
    }
    if (index > 1 && words[index - 1] === "to" && ["go", "switch"].includes(words[index - 2])) {
      return true;
    }
    if (index > 1 && words[index - 1] === "on" && /\b(?:message|chat|call|post)\b/.test(words.slice(Math.max(0, index - 9), index - 1).join(" "))) {
      return true;
    }
    if (index + 1 < words.length && appNouns.has(words[index + 1])) return true;
  }
  return false;
}
function selectRankedTarget(ranked) {
  if (ranked.length === 0) return { outcome: "not_found" };
  const best = ranked[0];
  const tied = ranked.filter(
    (candidate) => candidate.identityScore === best.identityScore && candidate.availabilityScore === best.availabilityScore
  );
  if (tied.length > 1) {
    return { outcome: "ambiguous", candidates: tied.map(({ target }) => target) };
  }
  return { outcome: "selected", target: best.target, match: best.match };
}
function containsPhrase(text, phrase) {
  return ` ${text} `.includes(` ${phrase} `);
}
function compactName(value) {
  return value.replace(/\s+/g, "");
}
function sameNormalizedName(left, right) {
  return left === right || compactName(left) === compactName(right);
}
function containsNormalizedName(goal, name) {
  if (containsPhrase(goal, name)) return true;
  const compactTarget = compactName(name);
  const words = goal.split(" ");
  for (let start2 = 0; start2 < words.length; start2 += 1) {
    let candidate = "";
    for (let end = start2; end < words.length && candidate.length <= compactTarget.length; end += 1) {
      candidate += words[end];
      if (candidate === compactTarget) return true;
    }
  }
  return false;
}
function isValidTarget(target) {
  return Boolean(target.id.trim() && target.displayName.trim() && (target.launchable || target.running));
}
function normalizeName(value) {
  return value.normalize("NFKC").toLocaleLowerCase("en-US").replace(/\p{Cf}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

// src/human-required.ts
var REASON_PATTERNS = [
  {
    reason: "payment",
    pattern: /\b(payment|purchase|checkout|billing|credit card|card details|bank details)\b/i
  },
  {
    reason: "authentication",
    pattern: /\b(sign[ -]?in|log[ -]?in|password|passcode|otp|one[ -]?time code|2fa|two[ -]?factor|authentication|captcha)\b/i
  },
  {
    reason: "sensitive_input",
    pattern: /\b(sensitive|private|secret|personal information|consent)\b/i
  },
  {
    reason: "ambiguous_target",
    pattern: /\b(ambiguous|unclear|cannot identify|can't identify|which target|which account|which contact)\b/i
  },
  {
    reason: "recovery_exhausted",
    pattern: /\b(recovery|retries|retry limit|repeated failure|stuck|cannot continue|can't continue)\b/i
  }
];
function classifyHumanRequiredReason(message) {
  return REASON_PATTERNS.find(({ pattern }) => pattern.test(message))?.reason ?? "other";
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AUTOMATION_TASK_CONTROL_INTENTS,
  AUTOMATION_TASK_KINDS,
  AUTOMATION_TASK_READ_STATUSES,
  AUTOMATION_TASK_STATUSES,
  HUMAN_REQUIRED_REASONS,
  INPUT_OWNERS,
  allowedAutomationTaskControls,
  automationCommandForControl,
  automationTaskControlLabel,
  automationTaskKindBadgeLabel,
  automationTaskKindLabel,
  automationTaskReadStatus,
  automationTaskStatusLabel,
  canAgentAct,
  classifyHumanRequiredReason,
  createAutomationTask,
  createComputerUseTask,
  createWebUseTask,
  isAutomationTaskTerminal,
  parseAutomationTaskKind,
  parseAutomationTaskReadStatus,
  parseAutomationTaskStatus,
  parseInputOwner,
  selectApplicationTarget,
  selectApplicationTargetFromGoal,
  transitionAutomationTask,
  transitionComputerUseTask,
  transitionWebUseTask
});
//# sourceMappingURL=index.js.map