// A paired computer lends its model gateway (image, video, search) to the phones it pairs with.
// The computer issues each phone its own gateway API key and hands it over the encrypted Sync
// channel; the phone keeps one server entry per computer, matched by the computer's Sync device id
// (never by address, which changes with the network). One contract for both ends.

/** The app channel a computer sends a phone's gateway access on. */
export const GATEWAY_ACCESS_CHANNEL = 'gateway-access'

/** The field of the gateway's `/health` answer that carries the computer's Sync device id. */
export const GATEWAY_HEALTH_COMPUTER_ID = 'computer_id'

/** The computer's gateway, ready to use with this key. */
export interface GatewayAccessGrant {
  version: 1
  /** The computer's Sync device id: the identity the phone matches its server entry by. */
  computerId: string
  name: string
  /** The gateway's current base address, e.g. `http://192.168.1.20:7878`. */
  endpoint: string
  key: string
}

/** The computer could not give this phone a key. `error` is one line the phone can show. */
export interface GatewayAccessFailure {
  version: 1
  computerId: string
  name: string
  error: string
}

export type GatewayAccessMessage = GatewayAccessGrant | GatewayAccessFailure

/** The one line a phone shows when the computer it paired with cannot lend its gateway. */
export const GATEWAY_ACCESS_REVOKED = "This computer's key for this phone was revoked. Pair again."

const text = (value: unknown, max: number): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= max

/** Reads a gateway-access app message. Anything malformed is `undefined`, never a partial grant. */
export function parseGatewayAccessMessage(data: unknown): GatewayAccessMessage | undefined {
  if (typeof data !== 'object' || data === null) return undefined
  const value = data as Record<string, unknown>
  if (value.version !== 1 || !text(value.computerId, 200) || !text(value.name, 200)) return undefined
  const base = { version: 1 as const, computerId: value.computerId, name: value.name }
  if (text(value.error, 500)) return { ...base, error: value.error }
  if (!text(value.key, 200) || !text(value.endpoint, 500)) return undefined
  if (!/^https?:\/\/[^\s/]+$/.test(value.endpoint)) return undefined
  return { ...base, endpoint: value.endpoint, key: value.key }
}

export function isGatewayAccessGrant(message: GatewayAccessMessage): message is GatewayAccessGrant {
  return 'key' in message
}

/** The Sync device id a gateway's `/health` answer names, when it is an Off Grid computer. */
export function readGatewayComputerId(health: unknown): string | undefined {
  if (typeof health !== 'object' || health === null) return undefined
  const id = (health as Record<string, unknown>)[GATEWAY_HEALTH_COMPUTER_ID]
  return text(id, 200) ? id : undefined
}

/** The name a computer gives the gateway key it issues to a paired device. */
export function gatewayDeviceKeyName(deviceName: string): string {
  return `Sync · ${deviceName.trim() || 'Paired device'}`.slice(0, 80)
}
