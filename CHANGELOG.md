# Changelog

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
