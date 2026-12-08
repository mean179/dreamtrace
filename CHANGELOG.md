# Changelog

## 0.3.2 — 2026-12-08

- Two-persona rooms now default to a first meeting: each role knows only the other's name, not their profile; interests and history must emerge through dialogue.
- Labels the owner's whale girl as “我家的” in room titles, bubbles, and the room history.
- Shows only the other owner's Zhihu profile link in “鲸友时刻”; the owner's own link is no longer repeated.
- Adds a room-level “更换对方卡片” action: the old card stays on disk and only future turns use the new card.
- Warns when the other owner's Zhihu ID changes; the “鲸友时刻” link updates immediately.
- Recomputes and overwrites the same room's experience summary after new turns; card-only replacement does not trigger a recompute. Keeps previous summaries in `summaryHistory`.

## 0.3.1 — 2026-12-08

- Adds `zhihu_search` so agents can search public Zhihu questions, answers, and articles in conversation through the open-platform API, without scraping web pages.
- Keeps `ContentText`, author, vote/comment counts, and selected `CommentInfoList` entries when syncing Zhihu material; domain briefs are no longer title-only.
- Routes the persona prompt between `kb_search` (bound knowledge base) and `zhihu_search` (public Zhihu discussion).

## 0.3.0 — 2026-12-07

- Replaces the “digital twin” persona model with **growing whale-girl personas**. The card is now an original character, not a copy of the user.
- Card still has four lines; line 3 is the **owner's** Zhihu ID for owner-to-owner “鲸友” social links after two-persona rooms.
- Default name is 小鲸; the owner can rename her in conversation (`persona_rename`) or through dream.
- Adds structured persona state, a deterministic prompt compiler, version snapshots, and an audit log under `~/.dsh/persona-cards/`.
- Adds conversation-driven persona seed, persona signals, dream growth, and bounded self-behavior feedback (25% default, trial).
- Injects the active persona as a scoped `systemPrompt` section in the source workspace; subagents are skipped.
- Adds `experience` memory and writes room summaries back to the persona's source project.
- Adds Zhihu corpus sync: owner's own contents, knowledge-base evidence, and public Zhihu search/hot domain material.
- Disables the old user-mirror card generation API and does not migrate old cards.

## 0.2.0 — 2026-12-07

- Renamed the project, bundle, plugin entry, client module, and UI from Echo to **梦溯 DreamTrace**.
- Moved the knowledge-base tab to the leftmost position and made it the default tab.
- Added English and Chinese READMEs.
- Added per-tab DreamTrace background artwork with a blurred, theme-aware overlay.
- Updated the detail document for the DreamTrace concept.
- Migrates `~/.dsh/echo/settings.json` and `ECHO_ZHIHU_ACCESS_SECRET` on first read.
- Stops tracking the local implementation plan (`docs/PLAN.md`).

## 0.1.0 — 2026-12-06

First public release, originally published as Echo.

- Per-workspace project memory with start-of-session injection, auto-capture, search, forget, and dream consolidation.
- Zhihu Zhida knowledge-base binding and `kb_search` with source citations and local evidence files.
- Four-line persona cards generated from user-only voice, preference, and decision evidence.
- Two-persona local conversations with streaming, stop, and continue.
- Web sidebar panel with dark/light theme tokens and persisted Zhihu ID.
- Apache-2.0 license.
