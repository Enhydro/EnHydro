import type { FileRequestMessage } from '../types';
import type { TransferFileSink } from './manager';

export type TransferSinkFactory = (
  deviceId: string,
  request: FileRequestMessage,
) => Promise<TransferFileSink | null> | TransferFileSink | null;

/**
 * Routes one shared FileTransferManager to host-owned sinks without coupling
 * the transfer protocol to filesystem, admission, or application concerns.
 */
export class TransferSinkRegistry {
  private readonly factories = new Map<string, TransferSinkFactory>();

  /**
   * The latest registrant owns the type. Registering again is a HANDOVER, not an error.
   *
   * Throwing on a second registration assumed a registry only ever fills up, which a host that can
   * rebuild a service under a live registry does not obey - a development reload replaces the
   * service module while this one keeps its map, so the rebuilt service throws on its own type and
   * dies mid-start. Losing the throw costs a diagnostic nobody had; keeping it cost the entire
   * receive path, because the sink is registered before the message listener is attached, so the
   * device stopped answering file offers altogether while still cheerfully sending its own.
   *
   * The disposer still only removes ITS factory, so a displaced owner tearing down later cannot
   * unregister the one that replaced it.
   */
  register(mimeType: string, factory: TransferSinkFactory): () => void {
    if (typeof mimeType !== 'string' || mimeType.length === 0) {
      throw new Error('transfer sink MIME type is required');
    }
    if (typeof factory !== 'function') {
      throw new Error('transfer sink factory is required');
    }
    this.factories.set(mimeType, factory);
    return () => {
      if (this.factories.get(mimeType) === factory) {
        this.factories.delete(mimeType);
      }
    };
  }

  async createSink(
    deviceId: string,
    request: FileRequestMessage,
  ): Promise<TransferFileSink | null> {
    const factory = this.factories.get(request.payload.mimeType);
    return factory ? factory(deviceId, request) : null;
  }
}
