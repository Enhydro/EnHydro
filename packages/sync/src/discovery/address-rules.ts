/**
 * What makes an address worth dialling or advertising - the predicates, in ONE place.
 *
 * Two questions share these rules, and they are the same question asked in opposite directions:
 * which of a PEER's addresses do I dial (`connectableHost`), and which of MY OWN do I publish
 * (`advertisableAddress`). Both must reject a wildcard, both must reject the address an interface
 * gives itself when DHCP never answered, and both prefer IPv4.
 *
 * They were written twice - once in shared for the peer's side, once in the desktop host for its own -
 * and a rule written twice is a rule that will disagree with itself. Adding a platform should need an
 * adapter that lists addresses, and no new address logic at all.
 */

/** Self-assigned when DHCP failed. On the wire beside a real address, and never routable. */
export function isLinkLocal(address: string): boolean {
  return (
    address.startsWith("169.254.") || address.toLowerCase().startsWith("fe80:")
  );
}

/** "No address", advertised as though it were one. */
export function isUnspecified(address: string): boolean {
  return address === "0.0.0.0" || address === "::";
}

export function isNumericAddress(address: string): boolean {
  return /^[0-9.]+$/.test(address) || address.includes(":");
}

export function isIpv4(address: string): boolean {
  return address.includes(".") && !address.includes(":");
}

/**
 * An interface that is not the network the other device is on.
 *
 * A VPN tunnel, a Thunderbolt bridge, a container bridge, or Apple's peer-to-peer radios: each has a
 * real address that no peer in the room can reach back on. The NAMES are per-platform - these are the
 * BSD/macOS ones - but "a tunnel is not the LAN" is policy, so it lives with the other rules. A
 * platform whose API does not name its interfaces simply passes no name.
 */
export function isVirtualInterface(name: string): boolean {
  return (
    name.startsWith("utun") ||
    name.startsWith("tun") ||
    name.startsWith("tap") ||
    name.startsWith("bridge") ||
    name.startsWith("awdl") ||
    name.startsWith("llw") ||
    name.startsWith("ap") ||
    name.startsWith("vmnet") ||
    name.startsWith("docker")
  );
}
