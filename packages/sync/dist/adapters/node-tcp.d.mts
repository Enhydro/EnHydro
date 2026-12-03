import { T as TransportBridge, c as SyncConnection, d as SyncTransportHealthSnapshot } from '../index-BoobMSrk.mjs';

declare class NodeTcpTransport implements TransportBridge {
    private server?;
    /** The port actually bound after listen() (useful when listening on 0). */
    boundPort?: number;
    private health;
    listen(port: number, onConnection: (conn: SyncConnection) => void): Promise<void>;
    /**
     * Report the listener, so a host using this adapter DIRECTLY is not reported as unreachable.
     *
     * Without this the method is absent, `input.transport` is undefined, and the health projection reads
     * the listener as idle - so Windows showed a red "Not discoverable" and `LAN: idle/ready/ready` while
     * its socket was bound and accepting connections. macOS never hit it because it wraps this adapter in
     * MultiTransportBridge, which does report health; every non-darwin desktop used the bare adapter.
     */
    getTransportHealthSnapshot(): SyncTransportHealthSnapshot;
    connect(host: string, port: number): Promise<SyncConnection>;
    stop(): Promise<void>;
}

export { NodeTcpTransport };
