import type { DeviceInfo } from "./types";

/**
 * The default TCP port for Off Grid Sync.
 *
 * Hosts can expose a port setting, but every platform starts from this one value.
 */
export const OFFGRID_SYNC_PORT = 37_878;

export function parseSyncPort(value: unknown): number | undefined {
  const port = typeof value === "number" ? value : Number(String(value).trim());
  return Number.isSafeInteger(port) && port >= 1_024 && port <= 65_535
    ? port
    : undefined;
}

function ipv4Octets(value: string): number[] | undefined {
  const parts = value.trim().split(".");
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
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label)
  );
}

/** One exact private-network IPv4 address or DNS/machine name. */
export function parsePrivateNetworkHost(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toLowerCase().replace(/\.$/, "");
  const octets = ipv4Octets(normalized);
  if (octets) return octets.join(".");
  if (/^\d+(?:\.\d+){3}$/.test(normalized)) return undefined;
  if (!normalized || normalized.length > 253) return undefined;
  return normalized.split(".").every(validDnsLabel) ? normalized : undefined;
}

/** A peer must advertise an address another device can dial, not a local bind address. */
export function isDialableRemoteHost(value: unknown): value is string {
  const host = parsePrivateNetworkHost(value);
  return !!host && host !== '0.0.0.0' && host !== '127.0.0.1' && host !== 'localhost';
}

/** An authenticated placeholder must not erase the last usable route facts. */
export function mergeAuthenticatedEndpointFacts(
  previous: DeviceInfo,
  current: DeviceInfo,
): DeviceInfo {
  return {
    ...previous,
    ...current,
    host: isDialableRemoteHost(current.host) ? current.host : previous.host,
    gatewayPort: parseSyncPort(current.gatewayPort) ?? previous.gatewayPort,
    privateHost: isDialableRemoteHost(current.privateHost)
      ? current.privateHost
      : previous.privateHost,
  };
}

/** Replace only the route for one known device. Identity never changes, so one device stays one row. */
export function withPrivateNetworkEndpoint(
  device: DeviceInfo,
  hostInput: unknown,
  portInput: unknown,
): DeviceInfo {
  const host = parsePrivateNetworkHost(hostInput);
  const port = parseSyncPort(portInput);
  if (!host)
    throw new Error("Enter a valid device IP address or machine name.");
  if (!port) throw new Error("Enter a port from 1024 to 65535.");
  return { ...device, host, port };
}

/** Replace low-level transport details with one useful private-network recovery step. */
export function privateNetworkConnectionFailureMessage(
  error: unknown,
  deviceName: string,
): string | undefined {
  const message = error instanceof Error ? error.message : String(error);
  if (
    !/no transport route could connect|connection timed out|ECONNREFUSED|EHOSTUNREACH|ENETUNREACH/i.test(
      message,
    )
  ) {
    return undefined;
  }
  return `Could not reach ${deviceName} at this private address. Connect the private network on both devices, then try again.`;
}
