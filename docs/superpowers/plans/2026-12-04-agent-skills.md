# Skills for board agents: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Each board agent can be allowed skills, and the app loads at most the one that fits a turn.

**Architecture:** Core exposes list/get for installed skills to Pro. Before a turn, `board-skills.ts`
asks the model which allowed skill applies; `board-model.ts` adds it to that turn's prompt only.

**Tech Stack:** Electron, TypeScript, React, Vitest, better-sqlite3.

**Spec:** `docs/superpowers/specs/2026-12-04-agent-skills-design.md`

## Global Constraints

- Skill list is empty by default; only listed skills can be loaded; skills never change `agent.tools`.
- At most one skill per turn.
- Commits as Pepelespooder, no AI attribution, nothing pushed.

## Review Focus

- The picker answers with a skill outside the list, or with prose: no skill is loaded.
- An allowed skill was deleted: no picker request if none remain.
- A skill longer than the thread room: not loaded, and the board says so.
- A run saved before skills existed: opens with an empty list.
- Skill records must not use up agent turns.

---

### Task 1: Stored skill lists and the record line

**Files:** `pro/shared/board.ts`, `pro/main/board/{board-input,board-store,board-run}.ts`; tests `board-run.test.ts`, `board-store.integration.dbtest.ts`

**Produces:** `BoardAgent.skills: string[]`; `BoardAuthorKind` includes `'skill'`;
`BoardPorts.generate` request `record(text: string, kind?: 'tool' | 'skill'): void`.

- [ ] Failing tests: a `'skill'` record is saved with that kind and does not count in `reachedLimit`; a stored agent without `skills` reads back as `[]`.
- [ ] Implement, run tests.

### Task 2: Pick and load per turn

**Files:** create `pro/main/board/board-skills.ts`; modify `board-model.ts`, `board-service.ts`, `board-loops.ts`, `src/main/bootstrap/loadProFeaturesMain.ts`; tests `pro/main/__tests__/board-skills.test.ts`

**Produces:** `ProMainApi.skills: { list: typeof listSkills; get: typeof getSkill }`;
`pickSkill(request): Promise<{ name: string; instructions: string } | null>`;
`createBoardGenerate(llm, tools, skills, run)`.

- [ ] Failing tests: listed skill chosen is added to the system prompt and recorded `Used <name>.`; unlisted or prose answer loads nothing; no installed allowed skill means one model call only; too-long skill records `<name> was not loaded: it is too long for this model.`; tool schemas offered are unchanged by a skill; `'skill'` records are absent from the thread.
- [ ] Implement, run tests.

### Task 3: Screen

**Files:** create `pro/renderer/board/SkillPicker.tsx`, `useInstalledSkills.ts`; modify `AgentFields.tsx`, `NewRunForm.tsx`, `agentDrafts.ts`, `boardText.ts`, `BoardThread.tsx`; test `BoardScreen.test.tsx`

- [ ] Failing test: ticking a skill sends it in `start`; none ticked sends `[]`; a `'skill'` message is labelled `Skill for <agent>`.
- [ ] Implement, run tests.

### Task 4: Verify and commit

- [ ] Typecheck, lint, board tests, board DB tests.
- [ ] Build, run with the test profile and `qwen2.5:7b`: a fitting task loads the skill, an unrelated one does not.
- [ ] Update `docs/MULTI_AGENT_PLAN.md`; commit locally.
