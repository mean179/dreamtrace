# DreamTrace

> Will a whale girl dream of Liu Kanshan?

**DreamTrace** is a [DeepSeek Harness](https://github.com/deepseek-ai) sidebar plugin for agents that remember, dream, grow, and make friends. It brings a Zhihu knowledge base, per-workspace project memory, growing whale-girl personas, and local two-persona conversations into one panel.

[中文说明](README.md) | English

## Why DreamTrace

A long-running agent should not lose its personality every time the Harness restarts, and a persona should not be a prompt you paste again and again. DreamTrace treats memory as something that accumulates: it captures durable facts after a conversation, consolidates them while the agent is idle, and lets a whale-girl persona grow from the user's conversations, the bound knowledge base, and the material the user deliberately feeds her.

The name comes from *梦溯* — tracing a dream back to where it began.

The dream rabbit hole is live at [desirable-clarity-production-ba6455bc.up.railway.app](https://desirable-clarity-production-ba6455bc.up.railway.app).

## What it does

### Knowledge base

- Bind one Zhihu Zhida knowledge base to each workspace.
- `kb_search` searches only the bound base and returns source links.
- `zhihu_search` queries public Zhihu questions, answers, and articles directly through the open-platform API, returning excerpts, selected comments, and source links. It does not scrape web pages or need a browser.
- Raw evidence is written to `kb-evidence/` so a later summary can cite it.
- The Knowledge base tab is the first tab in the panel.

### Project memory

- Memory is scoped to the current DSH workspace, never global.
- A project-memory index is injected at the start of a new session.
- Auto-capture uses only real user messages; every quote must be a verbatim substring of a user message.
- Dream consolidation merges duplicates, closes completed `open` items, and rebuilds the index.
- Tools: `memory_save`, `memory_search`, `memory_forget`, `memory_dream`.

### Whale-girl personas

- A whale girl is **not** a digital twin of the user. She starts as a lively, cute whale girl named 小鲸 and grows through conversation, the workspace knowledge base, Zhihu material the user feeds her, and encounters with other agents.
- The four-line card stays: **name / intro / owner Zhihu ID / persona prompt**. The third line identifies the **owner**, not the whale girl; it is used after a two-persona room so the two owners can meet.
- She can become quieter, more formal, more playful, or change her name in conversation.
- Persona state, prompt compilation, dream updates, versions, and the acceptance model are documented in [docs/PERSONA-MODEL.md](docs/PERSONA-MODEL.md).
- Local library: `~/.dsh/persona-cards/mine/`; imported cards still work as room partners.

### Two-persona conversations

- Pick one of your whale girls and one imported card, optionally with a scenario.
- This is a first meeting by default: each side knows only the other's name, not their profile; interests and history have to come out in conversation.
- If the other card changes, use “更换对方卡片” in the room: the old card stays on disk, future turns use the new card, and the room summary is recomputed only after new turns.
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
4. In **鲸鱼娘**, choose a workspace, give her a name (default 小鲸) and the owner's Zhihu ID, then create her. Open a new session in that workspace and tell her what kind of whale girl you want.
5. In **双人对话**, pick your card and an imported card, then start.

## Data

- Project memory: `~/.dsh/projects/<project-folder>/memory/`
- Cards, persona state, versions, rooms, and encounters: `~/.dsh/persona-cards/`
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
