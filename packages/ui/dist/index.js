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
  SettingsStore: () => SettingsStore,
  defaultSettings: () => defaultSettings,
  groupByRecency: () => groupByRecency,
  projectProgress: () => projectProgress,
  resolveTheme: () => resolveTheme,
  sampleProgressRate: () => sampleProgressRate
});
module.exports = __toCommonJS(index_exports);

// src/progress.ts
var finiteNonNegative = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : void 0;
var firstFiniteNonNegative = (...values) => {
  for (const value of values) {
    const normalized = finiteNonNegative(value);
    if (normalized !== void 0) return normalized;
  }
  return void 0;
};
var clampPercentage = (value) => Math.min(100, Math.max(0, value));
var suppliedPercentage = (input) => {
  const percentage = firstFiniteNonNegative(input.percentage, input.percent);
  if (percentage !== void 0) return clampPercentage(percentage);
  const fraction = finiteNonNegative(input.progress);
  return fraction === void 0 ? void 0 : clampPercentage(fraction * 100);
};
var terminalStateOf = (status) => {
  if (status === "completed") return "completed";
  if (status === "failed" || status === "error") return "failed";
  return status === "cancelled" ? "cancelled" : void 0;
};
var validRateSample = (sample) => sample !== void 0 && finiteNonNegative(sample.currentBytes) !== void 0 && finiteNonNegative(sample.sampledAtMs) !== void 0;
function sampleProgressRate(previous, next) {
  if (!validRateSample(next)) return { reset: true };
  const sample = { currentBytes: next.currentBytes, sampledAtMs: next.sampledAtMs };
  if (!previous) return { sample, reset: false };
  if (!validRateSample(previous) || next.currentBytes < previous.currentBytes || next.sampledAtMs <= previous.sampledAtMs) {
    return { sample, reset: true };
  }
  const bytesPerSecond = (next.currentBytes - previous.currentBytes) * 1e3 / (next.sampledAtMs - previous.sampledAtMs);
  return Number.isFinite(bytesPerSecond) ? { sample, bytesPerSecond, reset: false } : { sample, reset: true };
}
var normalizedCurrentBytes = (reportedBytes, totalBytes, percentage, terminalState) => {
  if (terminalState === "completed" && totalBytes !== void 0) return totalBytes;
  const derived = reportedBytes ?? (totalBytes !== void 0 && percentage !== void 0 ? totalBytes * percentage / 100 : 0);
  return totalBytes === void 0 ? derived : Math.min(derived, totalBytes);
};
var normalizedPercentage = (facts) => {
  if (facts.terminalState === "completed") return 100;
  if (facts.totalBytes !== void 0 && facts.reportedBytes !== void 0) {
    return clampPercentage(facts.currentBytes / facts.totalBytes * 100);
  }
  return facts.providedPercentage;
};
function projectProgress(input) {
  const reportedBytes = firstFiniteNonNegative(
    input.currentBytes,
    input.transferredBytes,
    input.bytesTransferred,
    input.downloadedBytes,
    input.bytesDownloaded
  );
  const totalBytes = firstFiniteNonNegative(input.totalBytes, input.bytesTotal);
  const knownTotal = totalBytes !== void 0 && totalBytes > 0 ? totalBytes : void 0;
  const providedPercentage = suppliedPercentage(input);
  const terminalState = terminalStateOf(input.status);
  const currentBytes = normalizedCurrentBytes(
    reportedBytes,
    knownTotal,
    providedPercentage,
    terminalState
  );
  const percentage = normalizedPercentage({
    reportedBytes,
    currentBytes,
    totalBytes: knownTotal,
    providedPercentage,
    terminalState
  });
  const bytesPerSecond = firstFiniteNonNegative(
    input.bytesPerSecond,
    input.speedBytesPerSec
  );
  return {
    currentBytes,
    ...knownTotal === void 0 ? {} : { totalBytes: knownTotal },
    ...bytesPerSecond === void 0 ? {} : { bytesPerSecond },
    ...percentage === void 0 ? {} : { percentage },
    determinate: percentage !== void 0,
    ...terminalState === void 0 ? {} : { terminalState },
    terminal: terminalState !== void 0
  };
}

// src/store.ts
function resolveTheme(mode, systemPrefersDark) {
  if (mode === "system") return systemPrefersDark ? "dark" : "light";
  return mode;
}
function defaultSettings() {
  return {
    themeMode: "system",
    capture: {
      enabled: true,
      idleThresholdMs: 6e4,
      retentionDays: 30,
      defaultPolicy: "allow",
      sources: {}
    },
    sync: { enabled: true, syncImages: false },
    devices: [],
    // Sync is Pro-only: an unlicensed install has no mesh at all, not a smaller one. This used to
    // default to 2, mirroring a free-tier cap that the product does not have.
    entitlement: { isPro: false, deviceCap: 0 }
  };
}
var SettingsStore = class {
  state;
  listeners = /* @__PURE__ */ new Set();
  constructor(initial) {
    this.state = { ...defaultSettings(), ...initial };
  }
  getState() {
    return this.state;
  }
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  set(next) {
    this.state = next;
    for (const l of this.listeners) l(this.state);
  }
  // ---- theme ----
  setThemeMode(mode) {
    this.set({ ...this.state, themeMode: mode });
  }
  // ---- capture ----
  setCaptureEnabled(enabled) {
    this.set({ ...this.state, capture: { ...this.state.capture, enabled } });
  }
  setRetentionDays(days) {
    this.set({ ...this.state, capture: { ...this.state.capture, retentionDays: days } });
  }
  setIdleThresholdMs(ms) {
    this.set({ ...this.state, capture: { ...this.state.capture, idleThresholdMs: ms } });
  }
  setDefaultPolicy(policy) {
    this.set({ ...this.state, capture: { ...this.state.capture, defaultPolicy: policy } });
  }
  setSourcePolicy(appId, policy) {
    const sources = { ...this.state.capture.sources, [appId]: policy };
    this.set({ ...this.state, capture: { ...this.state.capture, sources } });
  }
  clearSourcePolicy(appId) {
    const sources = { ...this.state.capture.sources };
    delete sources[appId];
    this.set({ ...this.state, capture: { ...this.state.capture, sources } });
  }
  // ---- sync ----
  setSyncEnabled(enabled) {
    this.set({ ...this.state, sync: { ...this.state.sync, enabled } });
  }
  setSyncImages(syncImages) {
    this.set({ ...this.state, sync: { ...this.state.sync, syncImages } });
  }
  // ---- devices ----
  upsertDevice(device) {
    const others = this.state.devices.filter((d) => d.id !== device.id);
    this.set({ ...this.state, devices: [...others, device] });
  }
  removeDevice(id) {
    this.set({ ...this.state, devices: this.state.devices.filter((d) => d.id !== id) });
  }
  // ---- entitlement ----
  setEntitlement(entitlement) {
    this.set({ ...this.state, entitlement });
  }
  // ---- selectors ----
  /** Whether a source should be captured (gates @offgrid/capture). */
  isSourceAllowed(appId) {
    if (!this.state.capture.enabled) return false;
    return (this.state.capture.sources[appId] ?? this.state.capture.defaultPolicy) === "allow";
  }
  pairedCount() {
    return this.state.devices.filter((d) => d.paired).length;
  }
  /** Whether another device may be paired under the cap. */
  canPairMore() {
    return this.pairedCount() < this.state.entitlement.deviceCap;
  }
  /** Show the upgrade prompt: at the cap and not pro. */
  upgradeNeeded() {
    return !this.canPairMore() && !this.state.entitlement.isPro;
  }
};

// src/recency.ts
function startOfLocalDay(time) {
  const day = new Date(time);
  day.setHours(0, 0, 0, 0);
  return day.getTime();
}
function shiftLocalDays(dayStart, days) {
  const day = new Date(dayStart);
  day.setDate(day.getDate() + days);
  return day.getTime();
}
function groupByRecency(items, activeAt, now = Date.now()) {
  const today = startOfLocalDay(now);
  const yesterday = shiftLocalDays(today, -1);
  const thisWeek = shiftLocalDays(today, -6);
  const groups = [
    { label: "Today", items: [] },
    { label: "Yesterday", items: [] },
    { label: "This week", items: [] },
    { label: "Older", items: [] }
  ];
  for (const item of items) {
    const at = activeAt(item);
    const group = at >= today ? 0 : at >= yesterday ? 1 : at >= thisWeek ? 2 : 3;
    groups[group].items.push(item);
  }
  return groups.filter((group) => group.items.length > 0);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  SettingsStore,
  defaultSettings,
  groupByRecency,
  projectProgress,
  resolveTheme,
  sampleProgressRate
});
