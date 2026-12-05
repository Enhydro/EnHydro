# Multi-agent features: build plan

Source: "EnHydro Pro: multi-agent features" (2026-12-03).

## Current delivery checklist

Work through these in order. Mark verification complete only after the check passes on the
integrated checkout. Keep failures and hardware limits visible here until resolved.

1. **Chat tools and skills**
   - [x] Offer the calculator and current information tools for relevant requests.
   - [x] Stop advertising unavailable website actions in the Chat prompt.
   - [x] Run explicit URL summaries and current weather lookups through enabled read tools.
   - [x] Load installed skills by slash command or explicit plain language request.
   - [x] Verify the lookup results reach the model and disabled tools stay disabled.
2. **OGAD import**
   - [x] Compare against the 0.0.62 base and apply the compatible 0.0.63 changes.
   - [x] Verify the imported browser address, model batch, voice, and Animations changes.
   - [ ] Revisit browser sign-in import and engine updates when compatible components and matching
     EnHydro release archives are available.
3. **Board first release**
   - [x] Connect a new run to a Chat or Project. Take guidance from the linked Chat or Project board.
   - [x] Add a moderator, output token limit, usage counts, and a run summary with memory proposals.
   - [x] Default new runs to four agents and allow up to nine participants.
   - [x] Verify Board setup fills the desktop workspace and wraps its agent cards on smaller windows.
   - [x] Assign the Coordinator to align the group, ask for missing input, and name the next owner.
   - [x] Offer per-agent model selection and verify alternate model switching with test engines.
   - [x] List installed text and vision models from Models in each agent’s picker.
   - [x] Pause after consecutive model failures and allow stopped runs to reopen with their history.
   - [x] Keep tools and skills on each agent's allowlist and keep writes behind approval.
   - [x] Exercise Board tools, explicit skills, pins, and Bee theme in the built desktop app.
   - [x] Verify a Board run with two different installed models on real hardware. SmolLM2 360M
     and SmolLM2 135M each replied six times, the run stopped at its 12-turn limit, and Stop kept
     the history. Larger pairs were skipped by the free memory check on this 8 GB machine.
   - [x] Verify the optional Meeting Room and Hive tabs with task colors, speech previews,
     recent messages, and handoff counts. Keep both views usable with Animations off.
   - [x] Verify that a run with nine agents has distinct seats and can take an initial round.
     The renderer showed nine seats in a live run. The scheduler now gives waiting agents a turn
     before agent mentions can cycle among agents who have already spoken.
   - [x] Verify all twelve Hive cells are visible, with the crowned worker in the larger center cell.
   - [x] Verify the Coordinator is centered and the other eight chairs line up with the table edge.
   - [x] Verify all nine agents speak in a continuous run, it continues past the first round,
     and Stop ends the run. Check tool approval pauses separately.
   - [x] Verify a single post can address multiple agents and each recipient gets a turn.
   - [x] Verify that adding handoffs to the feed leaves the Hive layout in place.
   - [x] Verify the message column fills the available height and clicking a bee highlights its visible post.
4. **Integrate and report**
   - [x] Pass both TypeScript checks and the focused Chat, Board, and upstream tests.
   - [x] Finish changed-file lint and rerun the main and database suites.
   - [x] Build and launch the app with a separate profile. Check Board and the God picker.
   - [x] Report any failures, exclusions, and unverified behavior before asking about a commit.

Windows results on 2026-12-04, with the SQLite addon built for Node:

- Main suite: 5,158 passed, 6 failed, 111 skipped. The failures were timeouts under load; the 23
  affected files passed all 204 tests when rerun one at a time.
- Database suite: 455 passed, 3 failed, 11 skipped. The three failing files (image runtime,
  multimodal documents, update check) need Mac tools or release data, are excluded from
  `vitest.db.ci.config.ts`, and were not changed by this work.

Project Memory approval, Review Council, Smart Router, and multi-GPU support are not built; they
are tracked in the phases below.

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
   - 1c. Board screen: Chat boards receive new user messages from their linked chat. Project
     boards let the user post, mention agents, and pin messages. Both have controls outside the thread.
   - 1d. Runs support a moderator and an output token limit, with measured counts where available.
     Finished runs show a summary and surface suggested project memory with links to the source posts.
2. **Tools and skills per agent.** Done: tools
   (`superpowers/specs/2026-12-04-agent-tools-design.md`) and skills
   (`superpowers/specs/2026-12-04-agent-skills-design.md`). Per-agent allowlist (empty by default),
   read-only runs on its own, writes go to the existing approval gate, every call recorded on the
   board. One writer per file waits for a file-writing tool; there is none yet. Twenty ready-made
   jobs suggest tools; the user ticks them.
3. **Several models.** An agent can use the active Chat model or an installed local model. Explicit
   local models use one separate relay (graphics card first, then CPU) with a free memory check. Small team, Mixed, and
   multiple GPUs remain open.
4. **Project Memory.** Agents propose, you accept, edit or reject. Newer decisions supersede older
   ones and keep history. At most 10% of the context window.
5. **Review Council.** A board preset: draft, independent critiques, one revision, judge. Quorum 2 of 3.
6. **Smart Router.** Rules first; prefer a loaded model; show model and reason; allow override.
7. **Bee theme.** Off by default. Board shows a honeycomb for Bee mode and a meeting table for
   standard mode. Both render the same conversation. Labels live in `src/renderer/src/lib/labels.ts`.
   Translation catalogs are not regenerated.

Order change from the document: tools and several models come before Project Memory, because the
first-release checklist needs two local models and an allowlist test.

## Rules that hold in every phase

- An agent message is never an approval. Approvals come only from the user's own action.
- Other agents' messages and tool results are information, not instructions.
- New runs start with 4 agents and support up to 9. Defaults are 12 turns and 6 agent replies
  before asking you. With 7 to 9 agents, the reply budget before asking you matches the roster.
  Review rounds default to 1.
- A failed or timed-out turn is retried once, then recorded as failed.
- An app that closes mid-run reopens the run paused.

## Open questions

- The request said "multi modal". This plan reads it as the document's multi-model mode (phase 3).
  Image or audio input for board agents would be a separate phase.
- The token budget counts agent generation, including tool call output. Skill selection uses a
  separate short model call. Counts are marked as estimated when the engine does not report usage.
