/**
 * The action-handler registry - the curated set of typed action handlers.
 *
 * The assistant is not a general "call any tool" agent (architecture doc,
 * Section 5): each action type registers ONE handler declaring its rail, its
 * default risk, and how it verifies. Adding a capability = registering a
 * handler; callers depend on the registry, never on a concrete handler, so
 * a new handler needs zero caller changes.
 *
 * Registration fails closed on incoherent declarations: a handler that
 * claims a real verification method must implement verify(); a fuzzy one
 * must not pretend to.
 */
import type { ActionRecord, ActionType, Rail, RiskClass, VerificationMethod } from './action'

export interface ActionHandler {
  type: ActionType
  /** Optional longer bound for rails that supervise an interactive task. */
  attemptTimeoutMs?: number
  /** The cheapest reliable rail for this type - the router's first choice. */
  rail: Rail
  /** Used when a proposal understates risk; the stricter of the two wins. */
  defaultRisk: RiskClass
  verification: VerificationMethod
  /**
   * read_back / status handlers implement this: did the effect actually
   * happen? none_fuzzy handlers must omit it - pretending to verify is how
   * double-fires happen.
   */
  verify?: (action: ActionRecord) => Promise<boolean>
  /**
   * Reversibility as a capability, not a flag: a handler that can DELETE
   * its created effect (by the record's effectId) is reversible, and that
   * is what earns a mutation auto-run under Approval UX v2. Never declared
   * on send-like handlers - an outbound message cannot be unsent.
   */
  undo?: (action: ActionRecord) => Promise<{ ok: boolean; detail?: string }>
}

export class HandlerRegistry {
  private readonly handlers = new Map<ActionType, ActionHandler>()

  /** Fails closed: duplicates and incoherent verification declarations refuse. */
  register(handler: ActionHandler): void {
    if (this.handlers.has(handler.type)) {
      throw new Error(`handler for '${handler.type}' is already registered`)
    }
    if (handler.verification === 'none_fuzzy' && handler.verify) {
      throw new Error(
        `handler for '${handler.type}' declares none_fuzzy but implements verify() - declare the method it actually has`
      )
    }
    if (handler.verification !== 'none_fuzzy' && !handler.verify) {
      throw new Error(
        `handler for '${handler.type}' declares ${handler.verification} but implements no verify()`
      )
    }
    this.handlers.set(handler.type, handler)
  }

  /** Undefined for an unknown type - the engine refuses, never guesses. */
  get(type: string): ActionHandler | undefined {
    return this.handlers.get(type as ActionType)
  }

  has(type: string): boolean {
    return this.handlers.has(type as ActionType)
  }

  /** The declared rail for a type; undefined when no handler exists. */
  route(type: string): Rail | undefined {
    return this.get(type)?.rail
  }

  types(): ActionType[] {
    return [...this.handlers.keys()]
  }
}
