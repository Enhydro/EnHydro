/**
 * Byte-progress fields already emitted by Off Grid download and transfer boundaries.
 *
 * The aliases are intentional: Desktop model downloads, Mobile background downloads, and Sync
 * transfers predate one another. This headless presentation boundary accepts each established name
 * and projects one canonical view, so hosts do not maintain separate mapping or percentage rules.
 */
export interface ProgressLike {
  currentBytes?: unknown;
  transferredBytes?: unknown;
  bytesTransferred?: unknown;
  downloadedBytes?: unknown;
  bytesDownloaded?: unknown;
  totalBytes?: unknown;
  bytesTotal?: unknown;
  bytesPerSecond?: unknown;
  speedBytesPerSec?: unknown;
  /** A percentage in the range 0..100. */
  percentage?: unknown;
  /** Desktop's percentage field, also in the range 0..100. */
  percent?: unknown;
  /** A download fraction in the range 0..1. */
  progress?: unknown;
  status?: unknown;
}

export type ProgressTerminalState = 'completed' | 'failed' | 'cancelled';

export interface ProgressPresentation {
  /** Bytes moved so far. Always finite, non-negative, and no greater than a known total. */
  currentBytes: number;
  /** Absent when the source reports no positive, finite total. */
  totalBytes?: number;
  /** Absent when no finite, non-negative rate is available. */
  bytesPerSecond?: number;
  /** Absent for indeterminate progress. When present, always finite and within 0..100. */
  percentage?: number;
  /** True only when a finite percentage can be shown. */
  determinate: boolean;
  /** Canonical terminal state. Mobile's `error` state projects to `failed`. */
  terminalState?: ProgressTerminalState;
  terminal: boolean;
}

/** One caller-owned observation used to measure transfer rate. */
export interface ProgressRateSample {
  currentBytes: number;
  sampledAtMs: number;
}

export interface ProgressRateMeasurement {
  /** The valid next sample to retain. Absent when the new observation itself is invalid. */
  sample?: ProgressRateSample;
  /** Average rate between the two samples. When present, always finite and non-negative. */
  bytesPerSecond?: number;
  /** Discard prior history before the next measurement. */
  reset: boolean;
}

const finiteNonNegative = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;

const firstFiniteNonNegative = (...values: unknown[]): number | undefined => {
  for (const value of values) {
    const normalized = finiteNonNegative(value);
    if (normalized !== undefined) return normalized;
  }
  return undefined;
};

const clampPercentage = (value: number): number => Math.min(100, Math.max(0, value));

const suppliedPercentage = (input: ProgressLike): number | undefined => {
  const percentage = firstFiniteNonNegative(input.percentage, input.percent);
  if (percentage !== undefined) return clampPercentage(percentage);
  const fraction = finiteNonNegative(input.progress);
  return fraction === undefined ? undefined : clampPercentage(fraction * 100);
};

const terminalStateOf = (status: unknown): ProgressTerminalState | undefined => {
  if (status === 'completed') return 'completed';
  if (status === 'failed' || status === 'error') return 'failed';
  return status === 'cancelled' ? 'cancelled' : undefined;
};

const validRateSample = (sample: ProgressRateSample | undefined): boolean =>
  sample !== undefined &&
  finiteNonNegative(sample.currentBytes) !== undefined &&
  finiteNonNegative(sample.sampledAtMs) !== undefined;

/**
 * Measure byte rate from two explicit observations, with no timer or module state.
 *
 * The new sample becomes the next baseline. A byte counter reset, clock regression, or repeated
 * timestamp starts a new baseline instead of producing a negative or infinite rate.
 */
export function sampleProgressRate(
  previous: ProgressRateSample | undefined,
  next: ProgressRateSample,
): ProgressRateMeasurement {
  if (!validRateSample(next)) return { reset: true };
  const sample = { currentBytes: next.currentBytes, sampledAtMs: next.sampledAtMs };
  if (!previous) return { sample, reset: false };
  if (
    !validRateSample(previous) ||
    next.currentBytes < previous.currentBytes ||
    next.sampledAtMs <= previous.sampledAtMs
  ) {
    return { sample, reset: true };
  }

  const bytesPerSecond =
    ((next.currentBytes - previous.currentBytes) * 1_000) /
    (next.sampledAtMs - previous.sampledAtMs);
  return Number.isFinite(bytesPerSecond)
    ? { sample, bytesPerSecond, reset: false }
    : { sample, reset: true };
}

const normalizedCurrentBytes = (
  reportedBytes: number | undefined,
  totalBytes: number | undefined,
  percentage: number | undefined,
  terminalState: ProgressTerminalState | undefined,
): number => {
  if (terminalState === 'completed' && totalBytes !== undefined) return totalBytes;
  const derived =
    reportedBytes ??
    (totalBytes !== undefined && percentage !== undefined
      ? (totalBytes * percentage) / 100
      : 0);
  return totalBytes === undefined ? derived : Math.min(derived, totalBytes);
};

interface PercentageFacts {
  reportedBytes: number | undefined;
  currentBytes: number;
  totalBytes: number | undefined;
  providedPercentage: number | undefined;
  terminalState: ProgressTerminalState | undefined;
}

const normalizedPercentage = (facts: PercentageFacts): number | undefined => {
  if (facts.terminalState === 'completed') return 100;
  if (facts.totalBytes !== undefined && facts.reportedBytes !== undefined) {
    return clampPercentage((facts.currentBytes / facts.totalBytes) * 100);
  }
  return facts.providedPercentage;
};

/**
 * Project any current Off Grid byte-progress event into one finite, display-safe contract.
 *
 * Known byte totals own the percentage. A supplied fraction/percentage is used only when byte
 * progress is unavailable or the total is unknown. Completion is authoritative: missed final
 * progress ticks still project the full known total and 100 percent.
 */
export function projectProgress(input: ProgressLike): ProgressPresentation {
  const reportedBytes = firstFiniteNonNegative(
    input.currentBytes,
    input.transferredBytes,
    input.bytesTransferred,
    input.downloadedBytes,
    input.bytesDownloaded,
  );
  const totalBytes = firstFiniteNonNegative(input.totalBytes, input.bytesTotal);
  const knownTotal = totalBytes !== undefined && totalBytes > 0 ? totalBytes : undefined;
  const providedPercentage = suppliedPercentage(input);
  const terminalState = terminalStateOf(input.status);
  const currentBytes = normalizedCurrentBytes(
    reportedBytes,
    knownTotal,
    providedPercentage,
    terminalState,
  );
  const percentage = normalizedPercentage({
    reportedBytes,
    currentBytes,
    totalBytes: knownTotal,
    providedPercentage,
    terminalState,
  });
  const bytesPerSecond = firstFiniteNonNegative(
    input.bytesPerSecond,
    input.speedBytesPerSec,
  );

  return {
    currentBytes,
    ...(knownTotal === undefined ? {} : { totalBytes: knownTotal }),
    ...(bytesPerSecond === undefined ? {} : { bytesPerSecond }),
    ...(percentage === undefined ? {} : { percentage }),
    determinate: percentage !== undefined,
    ...(terminalState === undefined ? {} : { terminalState }),
    terminal: terminalState !== undefined,
  };
}
