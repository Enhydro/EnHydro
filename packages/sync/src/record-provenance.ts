import type { DeviceInfo } from './types';

/** Stable provenance carried by every portable record, independently of later edits. */
export interface RecordProvenance {
  /** Stable Off Grid device identity. This is authoritative. */
  originDeviceId: string;
  /** Creation-time display snapshot, retained after rename or device eviction. */
  originDeviceName: string;
}

/** The common record header shared by StateSync entities and future portable record types. */
export interface PortableRecordIdentity {
  entity: string;
  entityId: string;
  provenance: RecordProvenance;
}

/** Build immutable record provenance from the host's current device identity. */
export function createRecordProvenance(
  device: Pick<DeviceInfo, 'id' | 'name'>
): RecordProvenance {
  return {
    originDeviceId: device.id,
    originDeviceName: device.name,
  };
}

/** Admit peer-controlled or persisted provenance without trusting arbitrary objects. */
export function isRecordProvenance(value: unknown): value is RecordProvenance {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<RecordProvenance>;
  return (
    typeof candidate.originDeviceId === 'string' &&
    candidate.originDeviceId.length > 0 &&
    candidate.originDeviceId.length <= 256 &&
    typeof candidate.originDeviceName === 'string' &&
    candidate.originDeviceName.length > 0 &&
    candidate.originDeviceName.length <= 256
  );
}
