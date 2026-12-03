/**
 * Which address to dial a resolved peer on - ONE rule, for every platform.
 *
 * This is policy, not I/O, so it does not belong inside an adapter. It lived in the React Native
 * adapter while the Node adapter grew its own inline copy, and the two drifted: one returned
 * undefined for an undialable peer, the other returned an empty string; one knew the hostname rule,
 * the other did not. Adding a third platform should need a new adapter and NO new address logic.
 *
 * The only genuinely per-platform input is `allowHostname`, which is why it is a parameter.
 *
 * The predicates live in `address-rules`, shared with `advertisableAddress`: which of THEIR addresses
 * to dial and which of MY OWN to publish are the same question in opposite directions.
 */

import {
  isIpv4,
  isLinkLocal,
  isNumericAddress,
  isUnspecified,
} from "./address-rules";

/**
 * The address to dial a resolved peer on, or undefined when there is nothing dialable.
 *
 * ROUTABLE numeric addresses first, then any numeric one, then the hostname - and on Android, never
 * the hostname at all. Bonjour advertises a `.local` name, and while mDNS can resolve it, Android's
 * TCP stack cannot: `getaddrinfo` has no mDNS resolver, so connecting fails with "host unreachable".
 *
 * Routability is checked because a device commonly advertises MORE THAN ONE address - an iPhone
 * offering `169.254.39.21` alongside `192.168.1.14`, or a phone offering an `fe80::` link-local
 * before its real one. Taking the first numeric match dialled the junk entry and reported a peer
 * sitting on the same network as undiscoverable.
 *
 * Returning undefined is deliberate: a peer with no dialable address is better reported as
 * undiscovered than offered as a route that cannot connect.
 */
export function connectableHost(
  svc: { addresses?: string[]; host?: string },
  /** Whether THIS platform's TCP stack resolves an mDNS `.local` name. Apple does; Android does not. */
  allowHostname = false,
): string | undefined {
  const numeric = (svc.addresses ?? []).filter(
    (address) => isNumericAddress(address) && !isUnspecified(address),
  );
  const routable = numeric.filter((address) => !isLinkLocal(address));

  return (
    routable.find(isIpv4) ??
    routable[0] ??
    // Only link-local left. Still worth a try - it is what an ad-hoc/AirDrop-style link looks like -
    // but only after every routable option has been ruled out.
    numeric.find(isIpv4) ??
    numeric[0] ??
    (svc.host && allowHostname ? svc.host : undefined)
  );
}
