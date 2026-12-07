# DreamTrace

> Will a whale girl dream of Liu Kanshan?

**DreamTrace** is a [DeepSeek Harness](https://github.com/deepseek-ai) sidebar plugin for agents that remember, dream, grow, and make friends. It brings a Zhihu knowledge base, per-workspace project memory, portable persona cards, and local two-persona conversations into one panel.

[中文说明](README.zh.md) | English

## Why DreamTrace

A long-running agent should not lose its personality every time the Harness restarts, and a persona should not be a prompt you paste again and again. DreamTrace treats memory as something that accumulates: it captures durable facts after a conversation, consolidates them while the agent is idle, and turns the user's own words into a portable persona card.

The name comes from *梦溯* — tracing a dream back to where it began.

The dream rabbit hole is live at [desirable-clarity-production-ba6455bc.up.railway.app](https://desirable-clarity-production-ba6455bc.up.railway.app).

## What it does

### Knowledge base

- Bind one Zhihu Zhida knowledge base to each workspace.
- `kb_search` searches only the bound base and returns source links.
- Raw evidence is written to `kb-evidence/` so a later summary can cite it.
- The Knowledge base tab is the first tab in the panel.

### Project memory

- Memory is scoped to the current DSH workspace, never global.
- A project-memory index is injected at the start of a new session.
- Auto-capture uses only real user messages; every quote must be a verbatim substring of a user message.
- Dream consolidation merges duplicates, closes completed `open` items, and rebuilds the index.
- Tools: `memory_save`, `memory_search`, `memory_forget`, `memory_dream`.

### Persona cards

- Four-line Markdown: **title / intro / Zhihu ID / roleplay prompt**.
- Reads only `voice`, `preference`, and `decision` memories, and only their raw user quotes.
- Requires at least **2 user quotes and 80 characters**; otherwise it asks you to talk more instead of inventing a persona.
- Local library: `~/.dsh/persona-cards/mine/` and `imported/`.
- Upload sends a Markdown file to `POST <endpoint>/cards` when a website endpoint is configured; otherwise it writes to `outbox/`.
- The Zhihu ID is saved automatically and restored next time.

### Two-persona conversations

- Pick one of your cards and one imported card, optionally with a scenario.
- Two local LLM roles talk; the transcript streams into the panel.
- Start, stop, and continue; rooms are stored under `~/.dsh/persona-cards/rooms/`.
- No judge, no report, no interjection. Imported cards are used only in the isolated room.

## Tab artwork

Each of the four tabs has its own DreamTrace artwork, softened with a blurred layer and a semi-transparent theme-aware overlay. The images are local assets and are served by the plugin; no external image host is required.

## Install

1. Clone the repository:

   ```bash
   git clone https://github.com/mean179/dreamtrace.git
   ```

2. In the DSH Web GUI, open **Settings → Plugins → Add plugin** and choose the cloned directory. You can also install the directory through DSH's plugin manager.

3. Enable **DreamTrace** in the plugin list, then refresh the page. A **梦溯** entry appears in the sidebar.

No build step and no npm dependencies are required.

## Use

1. Open the **梦溯** sidebar entry.
2. The **知识库** tab opens first. Paste a Zhihu Access Secret, list your knowledge bases, and bind one to the current workspace.
3. Chat normally; DreamTrace captures durable facts and user-language samples.
4. In **我的卡**, choose a workspace and enter your Zhihu ID or profile URL. When enough user quotes exist, generate, edit if needed, and save.
5. In **双人对话**, pick your card and an imported card, then start.

## Data

- Project memory: `~/.dsh/projects/<project-folder>/memory/`
- Cards and rooms: `~/.dsh/persona-cards/`
- DreamTrace settings: `~/.dsh/dreamtrace/settings.json`
- Zhihu Access Secret: DSH credentials by default, with a local fallback in the DreamTrace settings file.

Upgrading from Echo: the old `~/.dsh/echo/settings.json` and `ECHO_ZHIHU_ACCESS_SECRET` are read for compatibility and migrated on first use.

## Development

```bash
node --check index.js
node --check client.js
node --check lib/*.js
```

The plugin targets DSH `0.2.2-rc.5` (Web profile). See [docs/DETAIL.md](docs/DETAIL.md) for the design note.

## License

Apache License 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
