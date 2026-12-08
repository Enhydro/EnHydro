import { createElement } from 'react'
import { Button } from '@renderer/components/ui/button'
import {
  CalendarBlank,
  ChartLineUp,
  ChatsCircle,
  CheckSquare,
  ClipboardText,
  Code,
  Devices as DevicesIcon,
  FilmStrip,
  Graph,
  MagnifyingGlass,
  Microphone,
  Notebook,
  PenNib,
  Rewind,
  ShieldCheck,
  Waveform,
  Broadcast
} from '@phosphor-icons/react'
import type { ProRendererApi } from '@offgrid/core/renderer/src/bootstrap/loadProFeaturesRenderer'
import type { ProViewContext } from '@offgrid/core/renderer/src/bootstrap/proView'
import { SLOTS } from '@offgrid/core/renderer/src/bootstrap/slotRegistry'
import {
  NOTIFICATION_METADATA_HOOK,
  NOTIFICATION_RESOLVE_TARGET_HOOK,
  type NotificationSourceRecord
} from '@offgrid/core/renderer/src/lib/notification-hooks'
import { resolveProNotificationTarget } from '../shared/notification-target'
import { VaultScreen } from './screens/VaultScreen'
import { SkillsScreen } from './screens/SkillsScreen'
import { ClipboardScreen } from './screens/ClipboardScreen'
import { DayScreen } from './screens/DayScreen'
import { ReflectScreen } from './screens/ReflectScreen'
import { ReplayScreen } from './screens/ReplayScreen'
import { EntitiesScreen } from './screens/EntitiesScreen'
import { SearchScreen } from './screens/SearchScreen'
import { ActionsScreen } from './screens/ActionsScreen'
import { MeetingsScreen } from './screens/MeetingsScreen'
import { VoiceScreen } from './screens/VoiceScreen'
import { DevicesScreen } from './screens/DevicesScreen'
import { NotificationsScreen } from './screens/NotificationsScreen'
import { NotesScreen } from './screens/NotesScreen'
import { ScribeScreen } from './screens/ScribeScreen'
import { CodingScreen } from './screens/CodingScreen'
import { VideoScreen } from './screens/VideoScreen'
import { BoardScreen } from './screens/BoardScreen'
import { BoardSettingsSection } from './board/BoardSettingsPanel'
import { GodBadgeSlot, GodRootSlot, GodScreenSlot } from './screens/GodScreen'
import { ApprovalPopup } from './approvals/ApprovalPopup'
import { WatchedBrowserPane } from './components/browser/WatchedBrowserPane'
import {
  CaptureSettingsSection,
  ComputerUseSettingsSection,
  FeaturesSettingsSection,
  IdentitySettingsSection,
  ProactiveSettingsSection,
  SecretarySettingsSection,
  SyncSettingsSection
} from './settings/ProSettingsSections'

function ConnectorSetupSlot(): React.JSX.Element {
  return createElement(
    'div',
    {
      className:
        'rounded-lg border border-neutral-800 bg-neutral-900/40 p-3 text-xs text-neutral-300'
    },
    'Configure connector credentials locally in this device.'
  )
}

function GodSettingsSlot(): React.JSX.Element {
  return createElement(
    'div',
    { className: 'flex flex-wrap items-center gap-3' },
    createElement(
      Button,
      {
        size: 'sm',
        variant: 'outline',
        onClick: () => window.dispatchEvent(new CustomEvent('og:navigate', { detail: 'god' }))
      },
      'Open God Mode'
    ),
    createElement(
      'p',
      { className: 'text-sm text-muted-foreground' },
      'Use God Mode settings to edit companion guidance or manage routines.'
    )
  )
}

export function renderProRouteView(viewMode: string, ctx: ProViewContext): React.ReactNode | null {
  switch (viewMode) {
    case 'day':
      return createElement(DayScreen, { ctx })
    case 'replay':
      return createElement(ReplayScreen, { ctx })
    case 'reflect':
      return createElement(ReflectScreen)
    case 'entities':
      return createElement(EntitiesScreen, { ctx })
    case 'search':
      return createElement(SearchScreen, { ctx })
    case 'actions':
      return createElement(ActionsScreen, { ctx })
    case 'meetings':
      return createElement(MeetingsScreen, { ctx })
    case 'notifications':
      return createElement(NotificationsScreen, { ctx })
    case 'clipboard':
      return createElement(ClipboardScreen)
    case 'voice':
      return createElement(VoiceScreen)
    case 'vault':
      return createElement(VaultScreen)
    case 'devices':
      return createElement(DevicesScreen, { ctx })
    case 'video':
      return createElement(VideoScreen)
    case 'scribe':
      return createElement(ScribeScreen)
    case 'coding':
      return createElement(CodingScreen)
    case 'notes':
      return createElement(NotesScreen, { ctx })
    case 'board':
      return createElement(BoardScreen, {
        onOpenChat: (conversationId) => ctx.openChatOwner({ conversationId })
      })
    default:
      return null
  }
}

export function activateRenderer(api: ProRendererApi): void {
  api.registerProView(renderProRouteView)

  // Register navigation entries
  const navEntries = [
    { route: 'day', label: 'Day', icon: CalendarBlank, order: 100 },
    { route: 'reflect', label: 'Reflect', icon: ChartLineUp, order: 105 },
    { route: 'replay', label: 'Replay', icon: Rewind, order: 110 },
    { route: 'meetings', label: 'Meetings', icon: Microphone, order: 115 },
    { route: 'actions', label: 'Actions', icon: CheckSquare, order: 120 },
    { route: 'board', label: 'Board', icon: ChatsCircle, order: 122 },
    { route: 'entities', label: 'Entities', icon: Graph, order: 125 },
    { route: 'search', label: 'Search', icon: MagnifyingGlass, order: 130 },
    { route: 'notifications', label: 'Notifications', icon: Broadcast, order: 135 },
    { route: 'voice', label: 'Voice', icon: Waveform, order: 140 },
    { route: 'scribe', label: 'Scribe', icon: PenNib, order: 145 },
    { route: 'coding', label: 'Coding Mode', icon: Code, order: 147 },
    { route: 'notes', label: 'Notes', icon: Notebook, order: 150 },
    { route: 'vault', label: 'Vault', icon: ShieldCheck, order: 155 },
    { route: 'clipboard', label: 'Clipboard', icon: ClipboardText, order: 160 },
    { route: 'devices', label: 'Devices', icon: DevicesIcon, order: 165 },
    { route: 'video', label: 'Video', icon: FilmStrip, order: 170 }
  ]
  for (const entry of navEntries) {
    api.registerNav(entry)
  }

  // Register slots
  api.registerSlot(SLOTS.connectorSetup, ConnectorSetupSlot)
  api.registerSlot(SLOTS.godScreen, GodScreenSlot)
  api.registerSlot(SLOTS.skillsScreen, SkillsScreen)
  api.registerSlot(SLOTS.godRoot, GodRootSlot)
  api.registerSlot(SLOTS.godBadge, GodBadgeSlot)
  api.registerSlot(SLOTS.godSettings, GodSettingsSlot)
  api.registerSlot(SLOTS.appRoot, ApprovalPopup)
  api.registerSlot(SLOTS.taskWorkspace, WatchedBrowserPane)

  // Register all Pro settings sections matching PRO_SETTINGS_SLOTS
  api.registerSettingsSection({ id: 'features', component: FeaturesSettingsSection, order: 100 })
  api.registerSettingsSection({ id: 'board', component: BoardSettingsSection, order: 105 })
  api.registerSettingsSection({ id: 'capture', component: CaptureSettingsSection, order: 110 })
  api.registerSettingsSection({
    id: 'computer-use',
    component: ComputerUseSettingsSection,
    order: 120
  })
  api.registerSettingsSection({ id: 'sync', component: SyncSettingsSection, order: 130 })
  api.registerSettingsSection({ id: 'identity', component: IdentitySettingsSection, order: 140 })
  api.registerSettingsSection({ id: 'proactive', component: ProactiveSettingsSection, order: 150 })
  api.registerSettingsSection({ id: 'secretary', component: SecretarySettingsSection, order: 160 })

  // Register renderer hooks
  api.registerHook(NOTIFICATION_METADATA_HOOK, (record?: NotificationSourceRecord | null) => {
    if (!record || typeof record.recordId !== 'number') return undefined
    return {
      dedupeKey: `${record.source}:${record.recordId}`,
      target: { view: 'actions', actionId: record.recordId }
    }
  })

  api.registerHook(NOTIFICATION_RESOLVE_TARGET_HOOK, (target: unknown) =>
    resolveProNotificationTarget(target)
  )
}

export function activateEntitlementBootstrapRenderer(_api: ProRendererApi): void {
  // Unlocked locally; full renderer activation handles all screens.
}

export function activateQuickConnectionRenderer(_api: {
  registerSlot: ProRendererApi['registerSlot']
}): void {
  // Quick connections available when configured.
}
