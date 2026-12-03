/**
 * Find Off Grid listeners on this device's own subnet when mDNS finds nothing.
 *
 * Many networks (offices, mesh routers, guest Wi-Fi) drop multicast while TCP between devices still
 * works, so a pairing code failed with "Device is not on this network" (OGAD#276). The code proves
 * who is at an address; this only finds addresses to try. Nothing leaves the local network.
 */

export interface LocalNetworkAddress {
  /** This device's IPv4 address on the interface. */
  address: string;
  /** Prefix length of the interface's subnet, e.g. 24. */
  prefix: number;
}

export interface SubnetSweepOptions {
  networks: readonly LocalNetworkAddress[];
  ports: readonly number[];
  /** True when something accepts a TCP connection at host:port. */
  probe: (host: string, port: number) => Promise<boolean>;
  /** Hosts per subnet at most; a /22 is 1022, larger subnets are cut to the hosts nearest this one. */
  maxHostsPerNetwork?: number;
  concurrency?: number;
  /** Stop once one endpoint answers: when the probe itself checks identity, one is all that is needed. */
  stopAtFirst?: boolean;
}

export interface SweptEndpoint {
  host: string;
  port: number;
}

const DEFAULT_MAX_HOSTS = 1_024;
const DEFAULT_CONCURRENCY = 128;

function toInt(ip: string): number | undefined {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) {
    return undefined;
  }
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

function toIp(value: number): string {
  return [value >>> 24, (value >>> 16) & 255, (value >>> 8) & 255, value & 255].join(".");
}

/** Every other host on a private IPv4 subnet, nearest to this device first, at most `max`. */
export function subnetHosts(network: LocalNetworkAddress, max = DEFAULT_MAX_HOSTS): string[] {
  const self = toInt(network.address);
  if (self === undefined || network.prefix < 16 || network.prefix > 30) return [];
  const first = network.address.split(".")[0];
  const second = Number(network.address.split(".")[1]);
  const isPrivate =
    first === "10" ||
    (first === "192" && second === 168) ||
    (first === "172" && second >= 16 && second <= 31);
  if (!isPrivate) return [];
  const size = 2 ** (32 - network.prefix);
  const base = (self & ~(size - 1)) >>> 0;
  const lastHost = base + size - 2;
  const hosts: string[] = [];
  // Outward from this device: on a big subnet the other device is usually close by.
  for (let step = 1; hosts.length < max && step < size; step += 1) {
    const below = self - step;
    const above = self + step;
    if (below > base) hosts.push(toIp(below));
    if (above <= lastHost && hosts.length < max) hosts.push(toIp(above));
    if (below <= base && above > lastHost) break;
  }
  return hosts;
}

/** Every host:port on this device's subnets that accepts a connection. */
export async function sweepSubnets(options: SubnetSweepOptions): Promise<SweptEndpoint[]> {
  const targets: SweptEndpoint[] = [];
  const seen = new Set<string>();
  for (const network of options.networks) {
    for (const host of subnetHosts(network, options.maxHostsPerNetwork)) {
      for (const port of options.ports) {
        const key = `${host}:${port}`;
        if (seen.has(key)) continue;
        seen.add(key);
        targets.push({ host, port });
      }
    }
  }
  const found: SweptEndpoint[] = [];
  let next = 0;
  const worker = async (): Promise<void> => {
    while (next < targets.length && !(options.stopAtFirst && found.length > 0)) {
      const target = targets[next++];
      if (await options.probe(target.host, target.port).catch(() => false)) found.push(target);
    }
  };
  const workers = Math.min(options.concurrency ?? DEFAULT_CONCURRENCY, targets.length);
  await Promise.all(Array.from({ length: workers }, worker));
  return found;
}
