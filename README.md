# Echo

![Echo icon](icon.svg)

Echo is a [DeepSeek Harness](https://github.com/deepseek-ai) sidebar plugin that combines **per-workspace project memory**, **Zhihu knowledge-base recall**, **portable persona cards**, and **local two-persona conversations** in one panel.

It is built for the “Zhihu persona” workflow: keep durable facts from a workspace, recall your own Zhihu knowledge base with citations, turn your own words into a four-line persona card, then watch two LLM personas talk locally.

> Verified on DeepSeek Harness `0.2.2-rc.5` (Web profile). Plain JavaScript, no build step, no npm dependencies.

## Features

### 1. Project memory

- Memory is scoped to the current DSH workspace, never global.
- Stored under `~/.dsh/projects/<project-folder>/memory/`:
  - `MEMORY.md` — index
  - `items/` — preference / decision / fact / open
  - `voice/` — verbatim user-language samples
  - `kb-evidence/` — Zhihu search evidence
- A project-memory block is injected at the start of a new session.
- Auto-capture runs after a turn ends; only **real user messages** are used, and every quote must be a verbatim substring of a user message.
- Background dream consolidation runs through `ctx.llm.stream` + a project lock, not a subagent.
- Tools: `memory_save`, `memory_search`, `memory_forget`, `memory_dream`.

### 2. Zhihu knowledge base

- Bind one Zhihu Zhida knowledge base per workspace.
- `kb_search` only searches the bound base and returns source links plus evidence written to `kb-evidence/`.
- The Access Secret is stored in DSH credentials when available; the local fallback is `~/.dsh/echo/settings.json` with owner-only permissions.
- Unbound workspaces return a clear “not bound” error.

### 3. Persona cards

- Four-line Markdown format: **title / intro / Zhihu ID / roleplay prompt**.
- Reads only `voice`, `preference`, and `decision` memories, and only their raw user quotes.
- Assistant messages, system facts, open tasks, and model-written summaries never enter a persona card.
- Requires at least **2 user quotes and 80 characters** in total; otherwise it refuses and asks you to talk more instead of inventing a persona.
- Local library: `~/.dsh/persona-cards/mine/` and `imported/`.
- Upload writes to `outbox/` when no website endpoint is configured; with an endpoint it sends a Markdown file to `POST <endpoint>/cards`.
- The Zhihu ID field is saved automatically and restored next time.

### 4. Two-persona conversations

- Pick one of your cards and one imported card, optionally a scenario.
- Two local LLM roles talk; the UI streams the transcript.
- Start, stop, and continue; rooms are persisted under `~/.dsh/persona-cards/rooms/`.
- No judge, no report, no interjection; imported cards are used only in the isolated room, never injected into the main agent.

## Install

1. Clone this repository:

   ```bash
   git clone https://github.com/mean179/dsh-echo.git
   ```

2. In the DSH Web GUI, open **Settings → Plugins → Add plugin** and choose the cloned directory. Alternatively, install the directory through DSH's plugin manager.

3. Enable **Echo** in the plugin list, then refresh the page. An **Echo** entry appears in the sidebar.

No build or package install is required.

## Use

1. Open the **Echo** sidebar entry.
2. Go to **知识库** to paste a Zhihu Access Secret, list your knowledge bases, and bind one to the current workspace.
3. Chat normally; Echo captures durable facts and user-language samples.
4. In **我的卡**, choose a workspace and enter your Zhihu ID or profile URL. When enough user quotes exist, generate, edit if needed, and save.
5. In **双人对话**, pick your card and an imported card, then start.

The four tabs are: **我的卡 / 导入卡 / 双人对话 / 知识库**.

## Data and privacy

- Project memory: `~/.dsh/projects/<project-folder>/memory/`
- Cards and rooms: `~/.dsh/persona-cards/`
- Echo settings: `~/.dsh/echo/settings.json`
- Zhihu Access Secret: DSH credentials by default; local fallback in the Echo settings file with owner-only permissions.

Background capture, dream, card generation, and two-persona rooms all call models and may cost tokens. Disable automatic capture/dream in the Echo settings if you do not want background calls.

## Known limitations

- The Zhihu ID inside a card is user-supplied and is **not verified**; the card UI treats it as untrusted. The website, not this plugin, owns permission checks.
- Imported Markdown is treated as untrusted prompt material and is used only inside the isolated two-persona room.
- The website upload contract is intentionally minimal; without a website endpoint the plugin writes a local outbox.
- Project memory is scoped to the current DSH workspace; moving or renaming a workspace does not automatically migrate old memory.
- The tested target is DSH `0.2.2-rc.5`; newer pre-release APIs may need adaptation.

## Development

```bash
# syntax check only; there is no build step
node --check index.js
node --check client.js
node --check lib/*.js
```

See [docs/PLAN.md](docs/PLAN.md) for the implementation plan and [docs/DETAIL.md](docs/DETAIL.md) for the short design note.

## License

Apache License 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
