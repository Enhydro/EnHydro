import type { DeviceInfo, DiscoveredDevice } from '../types';
import type { SyncDiscoveryHealthSnapshot } from '../discoverability-health';

export { connectableHost } from './connectable-host';
// Which of MY addresses to publish - the same rules as connectableHost, pointed the other way.
export { advertisableAddress, type LocalAddressCandidate } from './advertisable-address';
export {
  watchLocalAddress,
  DEFAULT_LOCAL_ADDRESS_POLL_MS,
  type LocalAddressWatchOptions,
  type LocalAddressWatchHandle,
} from './local-address-watch';

// mDNS Service Configuration
export const MDNS_BARE_SERVICE_TYPE = 'offgrid';
export const MDNS_SERVICE_TYPE = `_${MDNS_BARE_SERVICE_TYPE}._tcp`;
export const MDNS_SERVICE_NAME = 'Off Grid';
export const MDNS_DOMAIN = 'local';

// TXT Record Keys
export const TXT_DEVICE_ID = 'id';
export const TXT_DEVICE_NAME = 'name';
export const TXT_PLATFORM = 'platform';
export const TXT_VERSION = 'version';
export const TXT_CAPABILITIES = 'caps';
/**
 * The advertiser's own numeric address, so a peer never has to resolve an mDNS hostname.
 *
 * Bonjour names the host - the Mac announces `Users-MacBook-Pro.local` - and resolving that name is
 * the platform's business. Android's resolver does not do it (`ping Users-MacBook-Pro.local` answers
 * "unknown host" on Android 16), so a phone that only learns the name cannot dial the Mac at all: the
 * LAN route reports itself available and then fails with "host unreachable". Carrying the address we
 * already know removes the dependency on somebody else's resolver.
 */
export const TXT_ADDRESS = 'addr';

/**
 * Create TXT record data for mDNS advertisement
 */
export function createTxtRecord(device: DeviceInfo): Record<string, string> {
  return {
    [TXT_DEVICE_ID]: device.id,
    [TXT_DEVICE_NAME]: device.name,
    [TXT_PLATFORM]: device.platform,
    [TXT_VERSION]: device.version,
    ...(device.capabilities?.modelTransfer
      ? { [TXT_CAPABILITIES]: 'model-transfer' }
      : {}),
    // Only a real address is worth publishing. A wildcard bind (0.0.0.0) or a name says nothing a
    // peer can dial, so it is left out rather than advertised as though it were an address.
    ...(isDialableAddress(device.host) ? { [TXT_ADDRESS]: device.host } : {}),
  };
}

/** A numeric address a peer can connect to, as opposed to a hostname or a wildcard bind. */
export function isDialableAddress(host: string | undefined): host is string {
  if (!host) return false;
  if (host === '0.0.0.0' || host === '::' || host === '127.0.0.1') return false;
  return /^[0-9.]+$/.test(host) || host.includes(':');
}

/**
 * The TXT record to read a re-sighting from, which is the NEW one whenever it identifies the peer.
 *
 * mDNS reports a peer whose name it already knows through an UPDATE rather than a fresh discovery,
 * and an update may carry only the record that changed - an SRV-only announcement has no TXT at all.
 * `parseTxtRecord` drops a sighting with no device id, so a bare port change would be lost, which is
 * the exact failure this exists to end: a phone that restarts keeps its service name and takes a new
 * ephemeral port, and a desktop that ignored the update went on dialling the port the phone left.
 *
 * The previous record therefore supplies IDENTITY only. Its address is deliberately not carried
 * over: an advertised address beats a resolved one in `parseTxtRecord`, and a remembered address is
 * precisely the stale answer being replaced.
 *
 * Lives here, not in an adapter, because both mDNS adapters need the same answer and a rule written
 * twice is a rule that will disagree with itself.
 */
export function sightingTxt(
  txt: Record<string, string> | undefined,
  previousTxt: Record<string, string> | undefined,
): Record<string, string> {
  const current = txt ?? {};
  if (!previousTxt || current[TXT_DEVICE_ID]) return current;
  return {
    [TXT_DEVICE_ID]: previousTxt[TXT_DEVICE_ID] ?? '',
    [TXT_DEVICE_NAME]: previousTxt[TXT_DEVICE_NAME] ?? '',
    [TXT_PLATFORM]: previousTxt[TXT_PLATFORM] ?? '',
    [TXT_VERSION]: previousTxt[TXT_VERSION] ?? '',
    ...(previousTxt[TXT_CAPABILITIES]
      ? { [TXT_CAPABILITIES]: previousTxt[TXT_CAPABILITIES] }
      : {}),
    ...current,
  };
}

/**
 * Parse TXT record data from mDNS discovery
 */
export function parseTxtRecord(
  txt: Record<string, string>,
  host: string,
  port: number,
): DeviceInfo | null {
  const id = txt[TXT_DEVICE_ID];
  const name = txt[TXT_DEVICE_NAME];
  const platform = txt[TXT_PLATFORM] as DeviceInfo['platform'];
  const version = txt[TXT_VERSION];
  const capabilities = new Set((txt[TXT_CAPABILITIES] ?? '').split(','));

  if (!id || !name || !platform || !version) {
    return null;
  }

  // The advertiser's own address wins over whatever the local resolver produced: it is numeric by
  // construction, and it is the one thing in this record that does not depend on the peer's resolver.
  const advertised = txt[TXT_ADDRESS];
  const resolved = isDialableAddress(advertised)
    ? advertised
    : isDialableAddress(host)
      ? host
      : host;

  return {
    id,
    name,
    platform,
    version,
    host: resolved,
    port,
    ...(capabilities.has('model-transfer')
      ? { capabilities: { modelTransfer: true } }
      : {}),
  };
}

/**
 * Create a DiscoveredDevice from DeviceInfo
 */
export function createDiscoveredDevice(device: DeviceInfo): DiscoveredDevice {
  return {
    ...device,
    lastSeen: Date.now(),
  };
}

/**
 * Check if a discovered device is stale (not seen recently)
 */
export function isDeviceStale(
  device: DiscoveredDevice,
  maxAgeMs: number = 30000,
): boolean {
  return Date.now() - device.lastSeen > maxAgeMs;
}

/**
 * Filter out stale devices from a list
 */
export function filterStaleDevices(
  devices: DiscoveredDevice[],
  maxAgeMs: number = 30000,
): DiscoveredDevice[] {
  return devices.filter((device) => !isDeviceStale(device, maxAgeMs));
}

/**
 * Update or add a device to a list of discovered devices
 */
export function updateDeviceList(
  devices: DiscoveredDevice[],
  newDevice: DiscoveredDevice,
): DiscoveredDevice[] {
  const existingIndex = devices.findIndex((d) => d.id === newDevice.id);

  if (existingIndex >= 0) {
    // Update existing device
    const updated = [...devices];
    updated[existingIndex] = { ...newDevice, lastSeen: Date.now() };
    return updated;
  }

  // Add new device
  return [...devices, newDevice];
}

/**
 * Remove a device from the list by ID
 */
export function removeDevice(
  devices: DiscoveredDevice[],
  deviceId: string,
): DiscoveredDevice[] {
  return devices.filter((d) => d.id !== deviceId);
}

// Platform-specific discovery interfaces (implemented in desktop/mobile packages)
export interface DiscoveryService {
  start(): Promise<void>;
  /** Start or resume browsing without changing this device's advertisement. */
  startBrowsing?(): Promise<void>;
  /** Stop browsing without changing this device's advertisement or active Sync sessions. */
  stopBrowsing?(): Promise<void>;
  /** Refresh nearby results without removing listeners, advertisements, or remembered presence. */
  rescan(): Promise<void>;
  stop(): Promise<void>;
  advertise(device: DeviceInfo): Promise<void>;
  stopAdvertising(): Promise<void>;
  onDeviceFound(callback: (device: DiscoveredDevice) => void): void;
  onDeviceLost(callback: (deviceId: string) => void): void;
  /** Factual browse/advertise health when the adapter can report it. */
  getDiscoveryHealthSnapshot?(): SyncDiscoveryHealthSnapshot;
}
