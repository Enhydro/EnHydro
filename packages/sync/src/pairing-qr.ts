import { parseSyncPort } from "./network-endpoint";
import { parsePairingCode } from "./pairing-code";
import { isVirtualInterface } from "./discovery/address-rules";
import type { DeviceInfo, DevicePlatform } from "./types";

export const PAIRING_QR_VERSION = 1 as const;
export const PAIRING_QR_MAX_ROUTES = 4;
/**
 * QR byte-mode capacity at error correction H is 1,273 bytes at version 40. Keep enough margin for
 * reliable camera focus and the protected logo area instead of producing the largest legal symbol.
 */
export const PAIRING_QR_MAX_ENCODED_BYTES = 900;
export const PAIRING_QR_VALIDITY_MS = 10 * 60 * 1_000;
export const PAIRING_QR_FUTURE_CLOCK_SKEW_MS = 2 * 60 * 1_000;

const PAIRING_QR_SCHEME = "offgrid:";
const PAIRING_QR_HOST = "pair";
const DEVICE_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,255}$/;
const APP_VERSION_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._+-]{0,31}$/;
const PLATFORMS: ReadonlySet<DevicePlatform> = new Set([
  "macos",
  "windows",
  "linux",
  "android",
  "ios",
]);
const QUERY_KEYS = new Set([
  "name",
  "platform",
  "appVersion",
  "code",
  "issuedAt",
  "route",
]);

export type PairingQrRouteKind = "lan" | "tailscale";

export interface PairingQrRoute {
  kind: PairingQrRouteKind;
  host: string;
  port: number;
}

export interface PairingQrEndpointCandidate {
  host: unknown;
  port: unknown;
  /** Platform interface name, when available, so Shared Sync can reject virtual LAN routes. */
  interfaceName?: unknown;
}

export type PairingQrDeviceIdentity = Pick<
  DeviceInfo,
  "id" | "name" | "platform" | "version"
>;

export interface PairingQrPayload {
  version: typeof PAIRING_QR_VERSION;
  device: PairingQrDeviceIdentity;
  pairingCode: string;
  issuedAt: number;
  routes: PairingQrRoute[];
}

export interface PairingQrEncodeInput {
  device: PairingQrDeviceIdentity;
  pairingCode: string;
  routes: readonly PairingQrRoute[];
}

export interface PairingQrParseOptions {
  /** Deterministic clock input. Defaults to `Date.now()`. */
  now?: number;
  /** Use when a QR is expected to describe one device selected elsewhere in the UI. */
  expectedDeviceId?: string;
  /** Use on the showing device to reject a QR whose code was rotated. */
  expectedPairingCode?: string;
}

export type PairingQrValidationFailure =
  | "malformed"
  | "unsupported_version"
  | "stale"
  | "wrong_device";

export type PairingQrValidationResult =
  | { ok: true; payload: PairingQrPayload }
  | { ok: false; reason: PairingQrValidationFailure };

/**
 * Project raw local interface endpoints into the routes safe to publish.
 *
 * Interface discovery provides numeric addresses. DNS names, including `.ts.net`, must come from
 * an explicit configuration source and pass through `validatePairingQrRoute` instead.
 */
export function projectPairingQrRoutes(
  candidates: readonly PairingQrEndpointCandidate[],
): PairingQrRoute[] {
  const routes: PairingQrRoute[] = [];
  const seen = new Set<string>();
  for (const candidate of candidates) {
    const host = parseNumericRouteHost(candidate.host);
    const port = parseSyncPort(candidate.port);
    if (!host || !port) continue;
    if (
      host.kind === "lan" &&
      typeof candidate.interfaceName === "string" &&
      isVirtualInterface(candidate.interfaceName)
    ) {
      continue;
    }
    const route = { kind: host.kind, host: host.host, port };
    const identity = serializeRoute(route);
    if (seen.has(identity)) continue;
    seen.add(identity);
    routes.push(route);
    if (routes.length === PAIRING_QR_MAX_ROUTES) break;
  }
  return routes;
}

/** Validate one route supplied by an explicit, authoritative host source. */
export function validatePairingQrRoute(
  value: unknown,
): PairingQrRoute | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }
  const candidate = value as Partial<PairingQrRoute>;
  if (candidate.kind !== "lan" && candidate.kind !== "tailscale") {
    return undefined;
  }
  const port = parseSyncPort(candidate.port);
  const host = parseRouteHost(candidate.kind, candidate.host);
  return port && host ? { kind: candidate.kind, host, port } : undefined;
}

/** Encode only the public fields needed to start the existing pairing flow. */
export function encodePairingQrPayload(
  input: PairingQrEncodeInput,
  now = Date.now(),
): string {
  const device = parseDevice(input.device);
  const pairingCode = parsePairingCode(input.pairingCode);
  const routes = canonicalEncodeRoutes(input.routes);
  const issuedAt = requireClock(now);
  if (!device || !pairingCode) throw new Error("Invalid pairing QR payload.");
  if (routes.length === 0) {
    throw new Error("A pairing QR code needs a reachable LAN or Tailscale route.");
  }

  const url = new URL(`${PAIRING_QR_SCHEME}//${PAIRING_QR_HOST}`);
  url.pathname = `/v${PAIRING_QR_VERSION}/${encodeURIComponent(device.id)}`;
  url.searchParams.set("name", device.name);
  url.searchParams.set("platform", device.platform);
  url.searchParams.set("appVersion", device.version);
  url.searchParams.set("code", pairingCode);
  url.searchParams.set("issuedAt", String(issuedAt));
  for (const route of routes) {
    url.searchParams.append("route", serializeRoute(route));
  }
  const encoded = url.toString();
  if (encoded.length > PAIRING_QR_MAX_ENCODED_BYTES) {
    throw new Error("The pairing QR payload is too large.");
  }
  return encoded;
}

/** Parse untrusted scanner input and retain a reason suitable for actionable UI copy. */
export function validatePairingQrPayload(
  value: unknown,
  options: PairingQrParseOptions = {},
): PairingQrValidationResult {
  const decoded = decodePairingQrPayload(value);
  if (!decoded.ok) return decoded;
  const { device, pairingCode, issuedAt, routes } = decoded;
  const now = requireClock(options.now ?? Date.now());
  if (
    issuedAt > now + PAIRING_QR_FUTURE_CLOCK_SKEW_MS ||
    now - issuedAt > PAIRING_QR_VALIDITY_MS
  ) {
    return { ok: false, reason: "stale" };
  }
  if (
    options.expectedDeviceId !== undefined &&
    options.expectedDeviceId !== device.id
  ) {
    return { ok: false, reason: "wrong_device" };
  }
  if (options.expectedPairingCode !== undefined) {
    const expectedPairingCode = parsePairingCode(options.expectedPairingCode);
    if (!expectedPairingCode || expectedPairingCode !== pairingCode) {
      return { ok: false, reason: "stale" };
    }
  }

  return {
    ok: true,
    payload: {
      version: PAIRING_QR_VERSION,
      device,
      pairingCode,
      issuedAt,
      routes,
    },
  };
}

/** Payload-only convenience for callers that need one generic invalid-QR state. */
export function parsePairingQrPayload(
  value: unknown,
  options: PairingQrParseOptions = {},
): PairingQrPayload | undefined {
  const result = validatePairingQrPayload(value, options);
  return result.ok ? result.payload : undefined;
}

function parseDevice(value: unknown): PairingQrDeviceIdentity | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }
  const candidate = value as Partial<PairingQrDeviceIdentity>;
  if (
    typeof candidate.id !== "string" ||
    !DEVICE_ID_PATTERN.test(candidate.id) ||
    typeof candidate.name !== "string" ||
    candidate.name !== candidate.name.trim() ||
    candidate.name.length < 1 ||
    candidate.name.length > 100 ||
    hasUnsafeText(candidate.name) ||
    typeof candidate.platform !== "string" ||
    !PLATFORMS.has(candidate.platform as DevicePlatform) ||
    typeof candidate.version !== "string" ||
    !APP_VERSION_PATTERN.test(candidate.version)
  ) {
    return undefined;
  }
  return {
    id: candidate.id,
    name: candidate.name,
    platform: candidate.platform as DevicePlatform,
    version: candidate.version,
  };
}

type DecodedPairingQrPayload =
  | {
      ok: true;
      device: PairingQrDeviceIdentity;
      pairingCode: string;
      issuedAt: number;
      routes: PairingQrRoute[];
    }
  | { ok: false; reason: "malformed" | "unsupported_version" };

function decodePairingQrPayload(value: unknown): DecodedPairingQrPayload {
  const urlResult = parsePairingQrUrl(value);
  if (!urlResult.ok) return urlResult;
  const { url, deviceId } = urlResult;
  const name = oneQueryValue(url, "name");
  const platform = oneQueryValue(url, "platform");
  const appVersion = oneQueryValue(url, "appVersion");
  const code = oneQueryValue(url, "code");
  const issuedAtValue = oneQueryValue(url, "issuedAt");
  if (!name || !platform || !appVersion || !code || !issuedAtValue) {
    return malformedResult();
  }
  const device = parseDevice({ id: deviceId, name, platform, version: appVersion });
  const pairingCode = parsePairingCode(code);
  const issuedAt = parseTimestamp(issuedAtValue);
  const routes = parseQrRoutes(url.searchParams.getAll("route"));
  if (
    !device ||
    !pairingCode ||
    pairingCode !== code ||
    issuedAt === undefined ||
    !routes
  ) {
    return malformedResult();
  }
  return { ok: true, device, pairingCode, issuedAt, routes };
}

function requireClock(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error("The pairing QR clock must be a non-negative integer timestamp.");
  }
  return value;
}

function parseTimestamp(value: string): number | undefined {
  if (!/^(?:0|[1-9]\d{0,15})$/.test(value)) return undefined;
  const timestamp = Number(value);
  return Number.isSafeInteger(timestamp) ? timestamp : undefined;
}

function parsePairingQrUrl(
  value: unknown,
):
  | { ok: true; url: URL; deviceId: string }
  | { ok: false; reason: "malformed" | "unsupported_version" } {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > PAIRING_QR_MAX_ENCODED_BYTES
  ) {
    return malformedResult();
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return malformedResult();
  }
  if (!hasValidQrAuthority(url)) return malformedResult();
  const path = url.pathname.match(/^\/v(\d+)\/([^/]+)$/);
  if (!path) return malformedResult();
  if (Number(path[1]) !== PAIRING_QR_VERSION) {
    return { ok: false, reason: "unsupported_version" };
  }
  try {
    const deviceId = decodeURIComponent(path[2]);
    return encodeURIComponent(deviceId) === path[2]
      ? { ok: true, url, deviceId }
      : malformedResult();
  } catch {
    return malformedResult();
  }
}

function hasValidQrAuthority(url: URL): boolean {
  return (
    url.protocol === PAIRING_QR_SCHEME &&
    url.hostname === PAIRING_QR_HOST &&
    !url.username &&
    !url.password &&
    !url.port &&
    !url.hash &&
    ![...url.searchParams.keys()].some((key) => !QUERY_KEYS.has(key))
  );
}

function parseQrRoutes(values: string[]): PairingQrRoute[] | undefined {
  if (values.length === 0 || values.length > PAIRING_QR_MAX_ROUTES) {
    return undefined;
  }
  const routes: PairingQrRoute[] = [];
  const seen = new Set<string>();
  for (const value of values) {
    const route = parseSerializedRoute(value);
    if (!route || seen.has(value)) return undefined;
    seen.add(value);
    routes.push(route);
  }
  return routes;
}

function malformedResult(): { ok: false; reason: "malformed" } {
  return { ok: false, reason: "malformed" };
}

function hasUnsafeText(value: string): boolean {
  return [...value].some((character) => {
    const codePoint = character.codePointAt(0) ?? 0;
    return (
      codePoint <= 31 ||
      (codePoint >= 127 && codePoint <= 159) ||
      (codePoint >= 0x2028 && codePoint <= 0x202e) ||
      (codePoint >= 0x2066 && codePoint <= 0x2069)
    );
  });
}

function canonicalEncodeRoutes(values: readonly PairingQrRoute[]): PairingQrRoute[] {
  const routes: PairingQrRoute[] = [];
  const seen = new Set<string>();
  for (const value of values) {
    const route = validatePairingQrRoute(value);
    if (!route) throw new Error("A pairing QR route is invalid or unsafe.");
    const identity = serializeRoute(route);
    if (seen.has(identity)) continue;
    seen.add(identity);
    routes.push(route);
    if (routes.length > PAIRING_QR_MAX_ROUTES) {
      throw new Error(`A pairing QR code supports at most ${PAIRING_QR_MAX_ROUTES} routes.`);
    }
  }
  return routes;
}

function parseSerializedRoute(value: string): PairingQrRoute | undefined {
  const parts = value.split("|");
  if (parts.length !== 3) return undefined;
  const [kind, host, port] = parts;
  const route = validatePairingQrRoute({ kind, host, port });
  return route && serializeRoute(route) === value ? route : undefined;
}

function serializeRoute(route: PairingQrRoute): string {
  return `${route.kind}|${route.host}|${route.port}`;
}

function parseRouteHost(
  kind: PairingQrRouteKind,
  value: unknown,
): string | undefined {
  const numeric = parseNumericRouteHost(value);
  if (numeric) return numeric.kind === kind ? numeric.host : undefined;
  if (kind !== "tailscale" || typeof value !== "string") return undefined;
  const host = value.trim().toLowerCase().replace(/\.$/, "");
  if (
    host.length > 253 ||
    host === "ts.net" ||
    !host.endsWith(".ts.net") ||
    !host.split(".").every(validDnsLabel)
  ) {
    return undefined;
  }
  return host;
}

function parseNumericRouteHost(
  value: unknown,
): { kind: PairingQrRouteKind; host: string } | undefined {
  if (typeof value !== "string") return undefined;
  const octets = parseIpv4(value.trim());
  if (!octets) return undefined;
  const [a, b, , d] = octets;
  if (d === 0 || d === 255) return undefined;
  if (
    a === 10 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  ) {
    return { kind: "lan", host: octets.join(".") };
  }
  if (a === 100 && b >= 64 && b <= 127) {
    return { kind: "tailscale", host: octets.join(".") };
  }
  return undefined;
}

function parseIpv4(value: string): number[] | undefined {
  const parts = value.split(".");
  if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part))) {
    return undefined;
  }
  const octets = parts.map(Number);
  return octets.every((octet) => octet >= 0 && octet <= 255)
    ? octets
    : undefined;
}

function validDnsLabel(label: string): boolean {
  return (
    label.length >= 1 &&
    label.length <= 63 &&
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)
  );
}

function oneQueryValue(url: URL, key: string): string | undefined {
  const values = url.searchParams.getAll(key);
  return values.length === 1 ? values[0] : undefined;
}
