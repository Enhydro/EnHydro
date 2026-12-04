# Skills for board agents

## Why

Agents should work from your written instructions (skills) when a task calls for it, within limits
you set per agent.

## Goals

- Each agent has its own list of allowed skills, empty by default.
- A skill's instructions are given to the agent only for a turn that needs them.
- An agent cannot load a skill outside its list (tested).
- A skill never gives an agent a tool it was not given (tested).
- The board shows which skill an agent used.

Not included: writing or editing skills from the board, skills that run on their own (triggers),
and one writer per file (no board tool writes files yet).

## Approaches

1. **The app picks** (chosen). Before a turn, a short request asks the model which allowed skill
   applies, if any. Costs one extra request per turn.
2. **Always include** every allowed skill. Reliable, but spends context on skills not needed.
3. **The agent loads it** with a tool. The local model often skips tool calls in later turns.

A throwaway test with `qwen2.5:7b` picked correctly 100 of 100 times (10 tasks, 5 tries each, as a
first and as a later turn). The tasks were clear-cut, so vaguer ones may do worse.

## Design

- **Choosing agents' skills:** a "Skills" list beside "Tools" for each agent, showing every
  installed skill. Nothing is ticked at the start.
- **Picking:** only for agents with skills. The request holds the agent's job, the board goal, the
  latest two posts and the allowed skills' names and descriptions. Any answer that is not exactly
  one of those names means no skill.
- **Loading:** at most one skill per turn. Its text is added to that agent's instructions for that
  turn only. The board's rules still apply, and the agent's tools stay as they were.
- **Record:** a "Skill for <agent>" line saying which skill was used, or that it was not loaded. It
  does not count as a turn and agents are not given these lines.
- **Size (my call):** the skill's length comes out of the room kept for the thread. A skill too long
  to fit is not loaded, and the board says so.
- **Changes (my call):** skills are read when the turn happens, so edits apply to the next turn. A
  deleted skill is no longer offered.

| Piece | Where |
| --- | --- |
| Letting Pro list and read skills | `src/main/bootstrap/loadProFeaturesMain.ts` |
| Picking and loading for a turn | `pro/main/board/board-skills.ts` (new) |
| Prompt and size budget | `pro/main/board/board-model.ts` |
| Record line, turn counting | `pro/main/board/board-run.ts` |
| Stored allowlist and checks | `pro/shared/board.ts`, `board-store.ts`, `board-input.ts` |
| Picking skills per agent | `pro/renderer/board/SkillPicker.tsx` (new) |

## Known limits

- Picking adds a model request to every turn of an agent with skills.
- A skill is your own file and is followed as instructions. Only add skills you trust.
