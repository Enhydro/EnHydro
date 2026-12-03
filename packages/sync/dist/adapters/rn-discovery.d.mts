export { c as connectableHost } from '../connectable-host-BXjbbE4b.mjs';
import { D as DiscoveryService, a as DeviceInfo, b as DiscoveredDevice, S as SyncDiscoveryHealthSnapshot } from '../index-BoobMSrk.mjs';

/** Minimal shape of a react-native-zeroconf resolved service. */
interface RnZeroconfService {
    txt?: Record<string, string>;
    addresses?: string[];
    host?: string;
    port: number;
    name: string;
}
/** Minimal shape of the react-native-zeroconf instance we use. Publish methods
 *  are optional — not every RN zeroconf build can advertise; discovery still
 *  works one-way (we browse; a peer that can advertise gets found and dialed). */
interface RnZeroconf {
    on(event: "resolved", cb: (service: RnZeroconfService) => void): void;
    on(event: "remove", cb: (name: string) => void): void;
    on(event: "error", cb: (err: unknown) => void): void;
    scan(type: string, protocol: string, domain: string): void;
    stop(): void;
    removeDeviceListeners?(): void;
    publishService?(type: string, protocol: string, domain: string, name: string, port: number, txt?: Record<string, string>): void;
    unpublishService?(name: string): void;
}
declare class RnDiscovery implements DiscoveryService {
    private readonly zeroconf;
    private readonly options;
    private foundCb?;
    private lostCb?;
    private publishedName?;
    private listenersRegistered;
    private readonly peers;
    private browseHealth;
    private advertiseHealth;
    constructor(zeroconf: RnZeroconf, options?: {
        /** True only where the OS resolves `.local` names for TCP connects (Apple platforms). */
        allowHostname?: boolean;
        log?: (message: string) => void;
    });
    private get allowHostname();
    private get log();
    start(): Promise<void>;
    startBrowsing(): Promise<void>;
    stopBrowsing(): Promise<void>;
    rescan(): Promise<void>;
    advertise(device: DeviceInfo): Promise<void>;
    stopAdvertising(): Promise<void>;
    onDeviceFound(callback: (device: DiscoveredDevice) => void): void;
    onDeviceLost(callback: (deviceId: string) => void): void;
    stop(): Promise<void>;
    getDiscoveryHealthSnapshot(): SyncDiscoveryHealthSnapshot;
}

export { RnDiscovery, type RnZeroconf, type RnZeroconfService };
