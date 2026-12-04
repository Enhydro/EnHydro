type DesktopApi = Window['api']
type AvailableDesktopApi = Partial<Omit<DesktopApi, 'browser' | 'tasks'>> & {
  browser?: Partial<NonNullable<DesktopApi['browser']>>
  tasks?: Partial<NonNullable<DesktopApi['tasks']>>
}

/** Browser previews and older preload bridges may only expose part of the desktop API. */
export function availableDesktopApi(): AvailableDesktopApi {
  return (window as { api?: AvailableDesktopApi }).api ?? {}
}
