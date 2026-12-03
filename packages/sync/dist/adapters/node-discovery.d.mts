import { D as DiscoveryService, a as DeviceInfo, b as DiscoveredDevice, S as SyncDiscoveryHealthSnapshot } from '../index-BoobMSrk.mjs';
import { w as watchLocalAddress } from '../local-address-watch-BBgYp1-c.mjs';

type DiscoveryErrorHandler = (error: Error) => void;
interface BonjourServiceRecord {
    name: string;
    host?: string;
    addresses?: string[];
    port: number;
    txt?: Record<string, string>;
}
interface BonjourBrowserBoundary {
    on(event: 'up' | 'down', callback: (service: BonjourServiceRecord) => void): void;
    /**
     * A peer whose service name mDNS ALREADY knows. `up` fires once per name and never again, so a
     * device that comes back on a new port or address is reported through these instead - and an
     * adapter deaf to them keeps dialling wherever that device used to be.
     */
    on(event: 'srv-update' | 'txt-update', callback: (service: BonjourServiceRecord, previous: BonjourServiceRecord) => void): void;
    stop(): void;
}
interface PublishedServiceBoundary {
    stop?(callback?: () => void): void;
}
interface BonjourBoundary {
    find(options: {
        type: string;
    }): BonjourBrowserBoundary;
    publish(options: {
        name: string;
        type: string;
        port: number;
        /** The SRV target. Must be a `.local.` name for mDNS resolvers to find it. */
        host?: string;
        txt: Record<string, string>;
    }): PublishedServiceBoundary;
    destroy(): void;
}
type BonjourFactory = (onError: DiscoveryErrorHandler, interfaceAddress?: string) => BonjourBoundary;
/**
 * Node Bonjour adapter with an explicit native-error boundary. `bonjour-service` throws from
 * its default error callback, which Electron turns into a blocking "JavaScript error occurred"
 * dialog when macOS denies multicast. Discovery is optional infrastructure, so report the failure
 * and keep the app alive while setup directs the user to Local Network settings.
 */
declare class NodeDiscovery implements DiscoveryService {
    /** The current instance. Replaced when this machine's address moves, so it cannot be readonly. */
    private get bonjour();
    private browser?;
    private published?;
    private foundCallback?;
    private lostCallback?;
    private browserGeneration;
    private readonly peers;
    private browseState;
    private advertiseState;
    private lastError?;
    private healthUpdatedAt;
    private bonjourInstance;
    private readonly onError;
    private readonly factory;
    private interfaceAddress?;
    private advertised?;
    private stopAddressWatch?;
    constructor(onError?: DiscoveryErrorHandler, factory?: BonjourFactory, readInterfaceAddress?: () => string | undefined, startAddressWatch?: typeof watchLocalAddress);
    private createBoundBonjour;
    /**
     * Move to the interface this machine now holds, and restore what was running on the old one.
     *
     * Browsing and advertising are both re-established, because a peer that cannot see us is the same
     * outage as us not seeing them - and the advertisement carries the address, so a stale one is worse
     * than none.
     */
    private rebind;
    start(): Promise<void>;
    startBrowsing(): Promise<void>;
    stopBrowsing(): Promise<void>;
    advertise(device: DeviceInfo): Promise<void>;
    stopAdvertising(): Promise<void>;
    onDeviceFound(callback: (device: DiscoveredDevice) => void): void;
    onDeviceLost(callback: (deviceId: string) => void): void;
    rescan(): Promise<void>;
    getDiscoveryHealthSnapshot(): SyncDiscoveryHealthSnapshot;
    stop(): Promise<void>;
}

export { type BonjourBoundary, type BonjourBrowserBoundary, type BonjourFactory, type BonjourServiceRecord, type DiscoveryErrorHandler, NodeDiscovery, type PublishedServiceBoundary };
