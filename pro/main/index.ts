import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { registerEntitlementProvider } from './entitlement'
import { registerVaultService } from './vault/vault-service'
import { registerClipboardService } from './clipboard/clipboard-service'
import { registerCaptureService } from './capture/capture-service'
import { registerCrmService } from './crm/crm-service'
import { registerApprovalsService } from './approvals/approvals-service'
import { registerMeetingsService } from './meetings/meetings-service'
import { registerVoiceService } from './voice/voice-service'
import { registerSyncService } from './sync/sync-service'
import { registerNotesService } from './notes/notes-service'
import { registerScribeService } from './writing/scribe-service'
import { registerVideoService } from './video/video-service'
import { registerGodService } from './god/god-service'
import { registerIntelligenceService } from './power/intelligence-service'
import { registerCodingService } from './power/coding-service'
import { registerKnowledgeWorkflowsService } from './power/knowledge-workflows-service'
import { registerPersonalityService } from './personality/personality-service'
import { registerSkillDrafts } from './power/skill-drafts'
import { registerBoardService } from './board/board-service'

export { registerEntitlementProvider }

export function activateEntitlementBootstrapMain(_api: ProMainApi): void {
  // Unlocked locally; full activation starts immediately.
}

export function activateMain(api: ProMainApi): void {
  console.log('[pro] main activated')

  registerVaultService(api)
  registerClipboardService(api)
  registerCaptureService(api)
  registerCrmService(api)
  registerApprovalsService(api)
  registerMeetingsService(api)
  registerVoiceService(api)
  registerSyncService(api)
  registerNotesService(api)
  registerScribeService(api)
  registerVideoService(api)
  registerGodService(api)
  registerIntelligenceService(api)
  registerCodingService(api)
  registerKnowledgeWorkflowsService(api)
  registerPersonalityService(api)
  registerSkillDrafts(api)
  registerBoardService(api)
}
