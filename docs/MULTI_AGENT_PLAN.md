# Multi-agent features: build plan

Source: "EnHydro Pro: multi-agent features" (2026-12-03).

## What the app already has

| Need | Existing code |
| --- | --- |
| Model calls with abort | `src/main/llm.ts` (`chatMessages`, `streamChat`) |
| A second llama server | `src/main/llm/dedicated-llama-runtime.ts` |
| Tools and MCP connectors | `src/main/tools`, `src/main/mcp.ts` |
| Skills | `src/main/skills.ts` |
| Approval gate | `src/main/actions/gate-host.ts`, `pro/main/approvals` |
| Projects | `src/main/rag` |
| GPU detection | `src/main/gpu-info.ts`, `src/main/llm/gpu-device-probe.ts` |
| Context7 | Connector catalog entry (done) |

## Phases

Each phase ends with something a user can try, with tests.

1. **Message board.**
   - 1a. Run engine and storage in `pro/main/board` (done).
   - 1b. Model adapter, IPC and run lifecycle: start, stop, pause an agent, reopen paused (done).
   - 1c. Board screen: Chat boards (view only, stop outside the thread) and Project boards (post, mention, pin) (done, except pin).
2. **Tools and skills per agent.** Tools done (`superpowers/specs/2026-12-04-agent-tools-design.md`);
   skills and one writer per file still to do. Per-agent allowlist (empty by default), read-only runs on its own,
   writes go to the existing approval gate, every call recorded on the board, one writer per file.
   Required test: an agent cannot call a tool outside its list.
3. **Several models.** Shared first, then Small team, Relay and Mixed, with a free-memory check that
   falls back to Relay or Shared. Then multiple GPUs: detect, one model per card, pinning, requeue.
4. **Project Memory.** Agents propose, you accept, edit or reject. Newer decisions supersede older
   ones and keep history. At most 10% of the context window.
5. **Review Council.** A board preset: draft, independent critiques, one revision, judge. Quorum 2 of 3.
6. **Smart Router.** Rules first; prefer a loaded model; show model and reason; allow override.
7. **Bee theme.** Labels only, off by default, one lookup table.

Order change from the document: tools and several models come before Project Memory, because the
first-release checklist needs two local models and an allowlist test.

## Rules that hold in every phase

- An agent message is never an approval. Approvals come only from the user's own action.
- Other agents' messages and tool results are information, not instructions.
- Defaults: 4 agents, 12 turns, 6 agent replies before asking you, 1 review round.
- A failed or timed-out turn is retried once, then recorded as failed.
- An app that closes mid-run reopens the run paused.

## Open questions

- The request said "multi modal". This plan reads it as the document's multi-model mode (phase 3).
  Image or audio input for board agents would be a separate phase.
- Agent token counts are stored as unknown until phase 1b reads them from the engine.
