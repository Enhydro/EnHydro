import type { DiscoveryScanSnapshot } from './orchestrator';

export type SyncRuntimeHealthState =
  | 'idle'
  | 'starting'
  | 'ready'
  | 'failed'
  | 'stopped';

export interface SyncHealthFact {
  state: SyncRuntimeHealthState;
  error?: string;
  updatedAt?: number;
}

export interface SyncTransportRouteHealth extends SyncHealthFact {
  id: string;
}

export interface SyncTransportHealthSnapshot {
  listener: SyncHealthFact;
  routes: readonly SyncTransportRouteHealth[];
}

export interface SyncDiscoveryRouteHealth {
  id: string;
  browse: SyncHealthFact;
  advertise: SyncHealthFact;
  peerCount: number;
}

export interface SyncDiscoveryHealthSnapshot {
  routes: readonly SyncDiscoveryRouteHealth[];
}

export interface SyncDiscoverabilityHealthInput {
  transport?: SyncTransportHealthSnapshot;
  discovery?: SyncDiscoveryHealthSnapshot;
  scan: DiscoveryScanSnapshot;
  peerCount: number;
}

export type SyncDiscoverabilityStatus =
  | 'discoverable'
  | 'partially_available'
  | 'not_discoverable';

export interface SyncDiscoverabilityRouteProjection {
  id: string;
  listen: SyncHealthFact;
  advertise: SyncHealthFact;
  browse: SyncHealthFact;
  peerCount: number;
  operational: boolean;
  errors: string[];
}

export interface SyncDiscoverabilityHealthProjection {
  status: SyncDiscoverabilityStatus;
  title: 'Discoverable' | 'Partially available' | 'Not discoverable';
  description: string;
  listener: SyncHealthFact;
  routes: SyncDiscoverabilityRouteProjection[];
  discovery: {
    state: DiscoveryScanSnapshot['state'];
    startedAt?: number;
    lastCompletedAt?: number;
    error?: string;
    peerCount: number;
  };
  errors: string[];
}

const UNKNOWN_HEALTH: SyncHealthFact = { state: 'idle' };

export function projectSyncDiscoverabilityHealth(
  input: SyncDiscoverabilityHealthInput
): SyncDiscoverabilityHealthProjection {
  const transportById = new Map(
    (input.transport?.routes ?? []).map((route) => [route.id, route])
  );
  const discoveryById = new Map(
    (input.discovery?.routes ?? []).map((route) => [route.id, route])
  );
  const routeIds = [
    ...new Set([...transportById.keys(), ...discoveryById.keys()])
  ].sort();
  const routes = routeIds.map((id): SyncDiscoverabilityRouteProjection => {
    const transport = transportById.get(id);
    const discovery = discoveryById.get(id);
    const listen = healthFact(transport);
    const advertise = healthFact(discovery?.advertise);
    const browse = healthFact(discovery?.browse);
    const errors = [
      listen.error,
      advertise.error,
      browse.error
    ].filter((error): error is string => Boolean(error));
    return {
      id,
      listen,
      advertise,
      browse,
      peerCount: discovery?.peerCount ?? 0,
      operational:
        listen.state === 'ready' &&
        advertise.state === 'ready',
      errors: [...new Set(errors)]
    };
  });
  const listener = healthFact(input.transport?.listener);
  const operationalCount = routes.filter(({ operational }) => operational).length;
  const errors = [
    listener.error,
    input.scan.error,
    ...routes.flatMap((route) => route.errors)
  ].filter((error): error is string => Boolean(error));
  const status: SyncDiscoverabilityStatus =
    listener.state !== 'ready' || operationalCount === 0
      ? 'not_discoverable'
      : operationalCount < routes.length || errors.length > 0
        ? 'partially_available'
        : 'discoverable';
  return {
    status,
    title:
      status === 'discoverable'
        ? 'Discoverable'
        : status === 'partially_available'
          ? 'Partially available'
          : 'Not discoverable',
    description:
      status === 'discoverable'
        ? 'This device is listening and visible on every available route.'
        : status === 'partially_available'
          ? 'This device can sync, but one or more routes are unavailable.'
          : 'This device is not currently listening and visible to other devices.',
    listener,
    routes,
    discovery: {
      state: input.scan.state,
      ...(input.scan.startedAt ? { startedAt: input.scan.startedAt } : {}),
      ...(input.scan.lastCompletedAt ?? input.scan.finishedAt
        ? { lastCompletedAt: input.scan.lastCompletedAt ?? input.scan.finishedAt }
        : {}),
      ...(input.scan.error ? { error: input.scan.error } : {}),
      peerCount: Math.max(0, Math.floor(input.peerCount))
    },
    errors: [...new Set(errors)]
  };
}

const healthFact = (fact?: SyncHealthFact): SyncHealthFact =>
  fact
    ? {
        state: fact.state,
        ...(fact.error ? { error: fact.error } : {}),
        ...(fact.updatedAt ? { updatedAt: fact.updatedAt } : {})
      }
    : { ...UNKNOWN_HEALTH };
