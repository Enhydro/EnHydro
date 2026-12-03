import type { HumanRequiredReason } from './contracts'

const REASON_PATTERNS: ReadonlyArray<{
  reason: Exclude<HumanRequiredReason, 'other'>
  pattern: RegExp
}> = [
  {
    reason: 'payment',
    pattern: /\b(payment|purchase|checkout|billing|credit card|card details|bank details)\b/i
  },
  {
    reason: 'authentication',
    pattern: /\b(sign[ -]?in|log[ -]?in|password|passcode|otp|one[ -]?time code|2fa|two[ -]?factor|authentication|captcha)\b/i
  },
  {
    reason: 'sensitive_input',
    pattern: /\b(sensitive|private|secret|personal information|consent)\b/i
  },
  {
    reason: 'ambiguous_target',
    pattern: /\b(ambiguous|unclear|cannot identify|can't identify|which target|which account|which contact)\b/i
  },
  {
    reason: 'recovery_exhausted',
    pattern: /\b(recovery|retries|retry limit|repeated failure|stuck|cannot continue|can't continue)\b/i
  }
]

/** Normalize a free-form engine handoff into the shared product reason. */
export function classifyHumanRequiredReason(message: string): HumanRequiredReason {
  return REASON_PATTERNS.find(({ pattern }) => pattern.test(message))?.reason ?? 'other'
}
