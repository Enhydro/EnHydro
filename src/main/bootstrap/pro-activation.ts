/** A build that includes Pro also includes its lifetime entitlement. */
export function getForcedProActivation(
  proBundled: boolean,
  environmentOverride: string | undefined
): boolean {
  return proBundled && environmentOverride !== '0'
}
