/**
 * @offgrid/use - the durable action pipeline (the assistant's spine).
 *
 * The model only ever proposes a structured Action; this pipeline guarantees
 * it happens - exactly once, gated, verified. Platform-free: hosts inject
 * storage (SQLite), the gate callback, and a DeviceController for the rails.
 *
 * Populated in R1 (see OGAD docs/R1_CHECKLIST.md): the Action contract, the
 * state machine, the durable queue, retry policy, gate seam, DeviceController
 * port, and the engine facade.
 */

export const USE_ENGINE_VERSION = '0.0.1'

export * from './action'

export * from './machine'
export * from './queue'
export * from './retry'
export * from './gate'
export * from './device'
export * from './registry'
export * from './engine'

// The planner / actor / evaluator contract (OGAD docs/MODEL_CONTRACT.md).
export * from './agent-contract'
export * from './agent-grammar'
export * from './agent-loop'
export * from './agent-page-view'
export * from './agent-ledger'
