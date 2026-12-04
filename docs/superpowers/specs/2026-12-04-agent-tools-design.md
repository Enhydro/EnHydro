# Tools for board agents

## Why

Board agents could only talk. They need to look things up and act, without the user losing control
of what leaves the computer or what changes.

## Goals

- Each agent has its own tool list, empty by default.
- Every call and its result appears on the board under the agent that made it.
- A call that changes something waits in the Approvals screen, and the run pauses until you decide.
- An agent cannot call a tool outside its list (tested).

Not included: screen reading, image generation, skills per agent, one writer per file (no board tool
writes files yet).

## Approaches

1. **Reuse the chat tool loop.** Least code, but its approval check treats chat as watched, so some
   actions run without being queued. Rejected.
2. **A small tool loop owned by the board** (picked). It checks the agent's list before every call
   and queues changes as unattended work. One small core addition lets Pro list and run tools.
3. **Let the model describe actions and run them after the turn.** No live results, so agents could
   not use what they looked up. Rejected.

## Design

| Piece | Where |
| --- | --- |
| Which tools exist, running them, approval queueing | `src/main/tools/agent-tools.ts` |
| One agent turn with tools, list check, 3 rounds at most | `pro/main/board/board-tools.ts` |
| Waiting for approval, posting the result, resuming | `pro/main/board/board-loops.ts` |
| Picking tools per agent | `pro/renderer/board/ToolPicker.tsx` |

Runs on its own: calculator, date and time, memory search, web search, read a web page, and
connector tools marked read-only. Every other connector tool needs approval, whatever its name.
Web search, page reading and connectors are labelled as sending text off the computer.

A tool result is information for other agents. No agent post counts as approval. Tool calls do not
use up the run's agent turns.

## Known limits

- An agent with memory search and a web tool could be steered by text on a web page into sending
  private data out. The picker labels these tools; chat has the same exposure.
- Stopping a run declines its waiting action, which may leave a row in the approvals list.
- After an app restart a waiting approval is no longer followed. Resume the run; the result of the
  earlier action is not posted to the board.
