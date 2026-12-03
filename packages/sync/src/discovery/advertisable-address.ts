import {
  isIpv4,
  isLinkLocal,
  isNumericAddress,
  isUnspecified,
  isVirtualInterface,
} from "./address-rules";

/** One address this device holds, as its platform reports it. */
export interface LocalAddressCandidate {
  address: string;
  /** The interface it belongs to, when the platform names them. Apple and Node do; NetInfo does not. */
  interfaceName?: string;
  /** Loopback, or otherwise not a network any peer shares. */
  internal?: boolean;
}

/**
 * The address to PUBLISH as this device's own, or undefined when it has none worth advertising.
 *
 * The socket binds the wildcard so it accepts on every interface, but a wildcard is not something a
 * peer can dial. Bonjour's own answer is a hostname, which Apple resolves and Android cannot. So the
 * advertisement has to carry the address this device actually has - and the device is the only one
 * that knows it. A peer's resolver only knows what it cached, which is how a phone that moved from one
 * network to another kept being dialled at the address it used to have.
 *
 * IPv4 only, deliberately. The published address has to be dialable by the LEAST capable peer on the
 * mesh, and this one also has to be bindable by the hosts that listen on it. Revisit when a v6-only
 * network turns up; until then an IPv6 address here would be a route half the mesh cannot take.
 *
 * Order is preserved from the platform, because the platform already reports its interfaces in a
 * meaningful order - Wi-Fi and Ethernet come first on macOS (en0, en1, ...).
 */
export function advertisableAddress(
  candidates: readonly LocalAddressCandidate[],
): string | undefined {
  return candidates.find(
    (candidate) =>
      !candidate.internal &&
      !(candidate.interfaceName && isVirtualInterface(candidate.interfaceName)) &&
      isNumericAddress(candidate.address) &&
      isIpv4(candidate.address) &&
      !isUnspecified(candidate.address) &&
      !isLinkLocal(candidate.address),
  )?.address;
}
