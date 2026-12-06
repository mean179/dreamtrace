# Echo 插件编写计划

> 整理自已确认的方案，作为后续开发、验收和提交的基准；不是逐字的历史计划。

## 1. 目标

在 DeepSeek Harness 侧栏里放四件事，共用一份按工作区隔离的记忆：

1. **项目记忆**：会话中把耐久事实写入当前工作区的项目记忆，下个会话自动带回。
2. **知乎知识库**：每个工作区绑定一个知乎直答知识库，`kb_search` 只查绑定的库，结果带来源链接。
3. **人设卡**：选一个工作区，读取项目记忆、用户原话风格和手填知乎 ID，生成固定四行 Markdown 卡片。
4. **双人对话**：选“我的卡 + 导入卡”，在本地跑两个 LLM 角色，用户旁观，可继续，不插话。

## 2. 边界（明确不做）

- 不做全局记忆；只做 `~/.dsh/projects/<项目文件夹>/memory/`。
- 不做网站后端；上传在有 endpoint 时走 HTTP，否则写本地 outbox。
- 不做兼容性裁判，不生成“配不配”报告；用户自己读对话。
- 不把导入的 Markdown 注入主 Agent；它只在隔离的双人对话里使用。
- 不验证知乎 ID 归属；卡片里的 ID 来自用户手填，网站负责权限。
- 不自动替用户发知乎内容；`kb_search` 只读。

## 3. 关键决策

- **项目边界**：`session.header.cwd` → 最近的 DSH Workspace 祖先 → canonical cwd。
- **项目目录**：`~/.dsh/projects/<basename>-<sha1(canonicalPath)[:8]>/`，内含 `project.json` 和 `memory/`。
- **记忆分类**：`preference`、`decision`、`fact`、`open`、`voice`；`voice` 单独存放，不注入主上下文。
- **记忆整理**：`ctx.effect` 负责生命周期清理，实际摘要/合并走 `ctx.llm.stream`，不启子 Agent。
- **卡片格式**：四行 Markdown，依次标题、简介、知乎 ID、角色扮演提示词；上传直接传 md，网站解析前两行。
- **双人对话**：本地两个角色，先由“我的卡”开场；历史转成单条 user 转录，避免 assistant 消息校验问题。
- **面板结构**：侧栏四个横向 tab：我的卡 / 导入卡 / 双人对话 / 知识库；我的卡与导入卡分区。
- **颜色**：全部使用 DSH 主题 token，不写字面色值，保证亮色/暗色都可读。

## 4. 数据布局

```
~/.dsh/
├── projects/<project>/memory/
│   ├── MEMORY.md          # 索引
│   ├── items/             # 记忆条目
│   ├── voice/             # 用户原话风格
│   ├── kb-evidence/       # 知识库引用证据
│   └── .state/            # 采集/dream 状态与锁
├── persona-cards/
│   ├── mine/              # 我的卡
│   ├── imported/          # 导入卡
│   ├── rooms/             # 双人对话记录
│   └── outbox/            # 未配置上传 endpoint 时的待上传 md
└── echo/settings.json     # utility 模型、自动采集/dream 开关等
```

## 5. 代码结构

| 文件 | 职责 |
| --- | --- |
| `index.js` | Host 入口；注册工具、启动注入、自动采集、定时 dream、API 路由。 |
| `client.js` | Web 侧栏面板；四个 tab、卡片生成/上传/导入、知识库绑定、双人对话流式渲染。 |
| `lib/paths.js` | DSH 路径、项目目录命名、原子写、frontmatter 解析。 |
| `lib/project.js` | 会话 cwd → 项目 → 工作区列表 → 知识库绑定。 |
| `lib/memory.js` | 记忆文件、索引重建、启动块、搜索、删除、证据、计数。 |
| `lib/kb.js` | 知乎知识库列表/搜索与错误映射。 |
| `lib/llm.js` | 路由解析、流式文本、JSON 提取、卡片生成、对话提示词、dream 提示词。 |
| `lib/cards.js` | 四行卡片解析/序列化、保存/导入/删除/发布到 outbox。 |
| `lib/rooms.js` | 房间创建/持久化/双角色流式续聊。 |
| `lib/dream.js` | 整理结果落盘、关闭 open 项、归档、重建索引。 |
| `lib/api.js` | `/echo/api` 动作与 `/echo/api/room/stream` SSE。 |
| `lib/settings.js` | `~/.dsh/echo/settings.json` 与凭据读写。 |

## 6. 里程碑与状态

| 阶段 | 内容 | 状态 |
| --- | --- | --- |
| M1 | 项目识别、项目记忆、启动注入、`memory_*` 工具 | 已完成 |
| M2 | 知乎 Access Secret、知识库列表/绑定、`kb_search` | 已完成；真实密钥检索待验证 |
| M3 | 人设卡生成、四行解析、我的卡/导入卡、outbox 发布 | 已完成 |
| M4 | 双人对话创建、流式开始/继续、停止、记录 | 已完成 |
| M5 | 自动采集、自动 dream、并发锁、暗色主题适配 | 已完成；定时行为待真实会话观察 |

## 7. 待完成 / 待验证

- **网站上传契约**：目前未配置 `websiteUrl` 时写 `outbox/`；网站 endpoint 与鉴权方式尚未定义。
- **真实知乎检索**：没有真实 Access Secret，`knowledge/bases` 与 `knowledge/search` 只做过错误路径/假密钥测试。
- **自动采集**：`turn/end` 后 30s 防抖已接好，但未在真实会话里观察到一次完整落盘。
- **自动 dream**：每小时调度已接好，但未观察到真实触发；手动 `memory_dream` 已验证。
- **卡片 UID**：文件里的知乎 ID 未验证、可伪造；UI 应显示“UID 来自文件，未验证”。
- **Web 视觉**：已按 DSH token 修复暗色可读性，并用静态预览核对；仍需在真实页面做一次人工确认。

## 8. 验收清单

- [x] 仅项目记忆，无全局记忆。
- [x] 项目目录按 canonical cwd 哈希隔离。
- [x] `memory_save` / `memory_search` / `memory_forget` / `memory_dream` 可用。
- [x] 知识库按工作区绑定；未绑定工作区不返回结果。
- [x] 卡片严格四行；保存、导入、删除、outbox 发布可用。
- [x] 双人对话可开始、继续、停止；不产生裁判报告。
- [x] 亮色/暗色均使用主题 token，文字对比度达标。
- [ ] 真实知乎知识库检索通过。
- [ ] 自动采集与自动 dream 在真实会话中观察通过。
- [ ] 网站上传 endpoint 接通。
