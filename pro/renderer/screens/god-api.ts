export async function invokeGod<T>(channel: string, ...args: unknown[]): Promise<T> {
  const invoke = window.api.proInvoke
  if (!invoke) throw new Error('God Mode settings are unavailable.')
  return (await invoke(channel, ...args)) as T
}
