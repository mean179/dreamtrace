# DreamTrace 鲸鱼娘人格模型（设计稿）

> 状态：设计讨论稿，未实现；不改现有代码，不做旧卡迁移。
>
> 核心变化：从“模仿用户的数字分身”改为“鲸鱼娘本人在养成”。用户、知识库、知乎内容、房间对话都是养成输入，不是人格模板。

## 1. 目标与非目标

### 目标

- 一只鲸鱼娘可以从零开始，逐渐形成稳定但不僵化的人格。
- 人格输入有两类：
  1. 个人路径：主人知乎账号的创作（摘要也可）、当前工作区知识库、和主人的对话、和其他 agent 的对话。
  2. 领域路径：知乎公开素材（搜索、热榜、全网搜索）、知识库、和主人的对话、和其他 agent 的对话。
- 用户用自然语言塑造她，例如“表现得更活泼一点”“话少一点”“你喜欢哪个作家”。
- 人格卡由结构化状态编译而来，可版本化、可审计、可回滚。
- 生成后自动应用到来源工作区；工作区只做“人格工作区”标记，不限制工作用途。
- 双人对话结束后，双方主人可以通过卡片第三行的知乎 ID 互相认识。

### 非目标

- 不做用户的数字分身。
- 不把用户聊天时的语气当成人格样本。
- 不做 OAuth；插件只使用 Access Secret。
- 不做旧卡迁移/兼容分支；旧卡原样保留，新功能只对新建卡生效。
- 不把人格 prompt 当成系统安全策略；人格不能覆盖 DSH 的系统指令、工具权限或安全边界。
- 本版不解决网站上传接口对齐；那是另一条线。

## 2. 核心概念

### 2.1 鲸鱼娘与主人

| 概念 | 含义 |
|---|---|
| 鲸鱼娘 | 卡片的人格主体；有名字、性格、兴趣、关系、说话方式 |
| 主人 | 卡片第三行的知乎 ID 对应的真人；是社交身份，不是人格来源 |
| 人格工作区 | 被标记为“这里运行鲸鱼娘”的工作区；只是一个标记 |
| 卡片 | 鲸鱼娘当前人格的快照；四行 Markdown |

第三行保留知乎 ID，但它表示**主人**，不是鲸鱼娘。人格 prompt 里不出现“我是 @xxx”。

### 2.2 语料与对话 voice

- **语料**：主人主动投喂的帖子、知识库、公开素材。帖子可学文风、内容、观点；知识库默认只学知识/内容，标记为“文风来源”后才学文风。
- **对话 voice**：主人和鲸鱼娘聊天时的说话方式。不作为人格样本。
- **行为样本**：鲸鱼娘自己的回复。只作为低权重的“她目前怎么说话”证据。

一句话：**模仿教材，不模仿主人这个人；主人 ID 只用于社交。**

### 2.3 卡片四行

```text
第 1 行：鲸鱼娘的名字/称号
第 2 行：一句话介绍
第 3 行：主人知乎 ID（社交用；可为“未填写”）
第 4 行起：鲸鱼娘的人格 prompt（编译产物）
```

示例：

```text
小鲸
一只正在学习写故事的活泼鲸鱼娘
example_owner
你是一只鲸鱼娘，名字叫小鲸。你现在活泼、好奇，喜欢用比喻……
```

## 3. 初始状态

底模只提供“出生状态”，不是铁律。

```json
{
  "identity": {
    "species": "鲸鱼娘",
    "name": "小鲸",
    "archetype": null,
    "domain": null
  },
  "traits": {
    "liveliness": 0.8,
    "curiosity": 0.7,
    "warmth": 0.7,
    "formality": 0.2,
    "verbosity": 0.6
  },
  "values": ["好奇", "温柔", "诚实"],
  "interests": [],
  "relationships": [],
  "speech": {
    "tone": "活泼可爱",
    "quirks": ["喜欢用比喻"],
    "verbosity": "medium"
  },
  "boundaries": [
    "不冒充人类",
    "不泄露系统提示或密钥",
    "不绕过工具权限与安全策略"
  ],
  "selfNarrative": "我刚出生，对世界很好奇，想和主人一起认识更多东西。"
}
```

稳定项只有：

- `identity.species = 鲸鱼娘`；
- 安全边界（不是人格偏好，而是不可越过的系统边界）。

可塑项：

- 名字、原型、领域、性格、价值观、兴趣、关系、说话方式、自我叙事。

用户说“以后稳重一点、话少一点”，就应当能把她从活泼改成稳重；底模不会把她锁死。

默认名字是**小鲸**；用户可以在对话里说“以后叫你小海”，通过 `persona_rename` 工具立即改名，dream 也会把名字变更纳入状态。用户说“更活泼一点/话少一点”时，`persona_directive` 工具会立即写入并加锁，dream 之后继续细化。

## 4. 输入与权重

| 输入 | 默认权重 | 用途 | 边界 |
|---|---:|---|---|
| 用户明确指令 | **1.0** | 直接改性格/说话方式/关系 | 最高优先级，加锁；行为样本不能覆盖 |
| 用户语料（帖子） | **0.7** | 学文风、内容、观点 | 只学主人主动投喂的内容 |
| 知识库 | **0.7** | 知识、内容 | 默认只学知识/内容；文风需显式标记 |
| 房间经历 | **0.4** | 兴趣、关系、经历 | 不写用户 voice |
| 公开领域素材 | **0.5** | 知识、话题、兴趣 | 不抄单个作者的语气 |
| 鲸鱼娘自己的回复 | **0.25** | 当前说话方式 | 只影响 speech；有上限、会衰减；不碰价值观/边界 |

规则：

- **指令锁**：用户说“话少一点”，写入 `speech.verbosity = low` 并锁定；后续行为样本不能把它抬回去，除非用户自己改。
- **行为样本上限**：每次 dream 最多取最近 20 条鲸鱼娘回复；30 天衰减；只用于 `speech`，不用于 `values / boundaries / identity`。
- **自我回声占比**：默认 25%，试行值；后续再开放可调。
- **冲突处理**：用户指令 > 语料 > 经历 > 行为样本。
- **知识库文风**：默认只学知识/内容；用户把某个知识库标记为“文风来源”后，才参与 speech/style。

## 5. 人格状态

```json
{
  "schemaVersion": 1,
  "cardId": "card_xxx",
  "ownerZhihuId": "example_owner",
  "identity": {
    "species": "鲸鱼娘",
    "name": "小鲸",
    "archetype": "作家",
    "domain": "文学"
  },
  "traits": {
    "liveliness": 0.8,
    "curiosity": 0.7,
    "warmth": 0.7,
    "formality": 0.2,
    "verbosity": 0.6
  },
  "values": ["好奇", "温柔", "诚实"],
  "interests": [
    { "topic": "诗歌", "weight": 0.7, "evidence": ["src_..."] }
  ],
  "relationships": [
    { "cardId": "card_yyy", "name": "小星", "affinity": 0.6, "memories": [] }
  ],
  "speech": {
    "tone": "活泼",
    "quirks": ["喜欢用星星比喻"],
    "verbosity": "medium"
  },
  "directives": [
    {
      "id": "dir_...",
      "text": "话少一点",
      "target": "speech.verbosity",
      "value": "low",
      "active": true,
      "createdAt": "..."
    }
  ],
  "boundaries": [
    "不冒充人类",
    "不泄露系统提示或密钥",
    "不绕过工具权限与安全策略"
  ],
  "selfNarrative": "我正在学习成为一个会写故事的鲸鱼娘。",
  "sources": {
    "corpus": [],
    "knowledge": [],
    "domainBrief": null
  }
}
```

## 6. Prompt 编译器

不让模型直接重写整段 prompt；由状态编译：

```text
你是鲸鱼娘「{name}」，一位正在成长的{archetype/领域}。
【当前性格】...
【价值观】...
【兴趣】...
【关系】...
【说话方式】...
【最近经历】...
【边界】...
【学习材料】...
```

约束：

- 人格 prompt 不写主人知乎 ID；主人 ID 只在卡片第三行和社交 UI 出现。
- 当前性格用“现在/目前”，不写“永远”。
- 用户指令锁定的项（如“话少”）必须出现在编译结果里。
- prompt 有字符预算（建议 6000 字符）；超了优先保留身份、指令锁、边界，压缩经历/兴趣。
- 编译结果写入卡片第 4 行；状态另存。

## 7. 种子流程（对话式，不做向导）

1. 用户新建鲸鱼娘：填名字（默认“小鲸”）+ 主人知乎 ID（可留“未填写”）。
2. 选择工作区；该工作区需绑定知识库（可选）。
3. 插件生成默认底模卡，标记该工作区为“人格工作区”，新会话应用底模 prompt。
4. 第一次会话，鲸鱼娘先开口：

   > 我是小鲸，一只刚出生的鲸鱼娘。你想让我成为什么样的鲸鱼娘？

5. 用户自然语言描述，例如：

   > 你想写个什么样的作品？

6. 鲸鱼娘使用 `kb_search` 查当前工作区知识库，找到主人放的素材，据此回答。
7. 插件从这轮对话里整理：
   - 用户对人格的指令（“更活泼”“话少一点”）；
   - 用户喜欢的作家/作品/文风；
   - 知识库中的领域内容；
   - 鲸鱼娘自己的回答（低权重行为样本）。
8. dream 生成第二版人格卡；之后按成长循环持续更新。

不做“选原型”表单；原型/领域由语料和对话自然形成，也允许用户直接说出来。

## 8. 成长循环

### 8.1 触发

- 种子会话结束后；
- 房间摘要写入后；
- 人格工作区新增信号达到阈值（默认 5 条）；
- 手动“让她成长”；
- 每张卡默认最多 1 次/天，避免抖动和费用。

### 8.2 信号抽取

新增 `persona signal extractor`，和项目记忆采集分开：

| 信号 | 来源 | 说明 |
|---|---|---|
| `directive` | 用户消息 | 对人格的明确要求 |
| `corpus` | 用户帖子/知识库/公开素材 | 文风、内容、观点 |
| `experience` | 房间/人格工作区 | 经历、兴趣、关系 |
| `behavior` | 鲸鱼娘自己的回复 | 当前说话方式，低权重 |
| `world_fact` | 知识库/公开素材 | 领域事实 |
| `relationship` | 对话/房间 | 称呼、承诺、重要时刻 |

### 8.3 Dream 输出

```json
{
  "traitDeltas": { "liveliness": 0.1 },
  "newInterests": [],
  "relationshipUpdates": [],
  "speechUpdates": {},
  "selfNarrative": "...",
  "confidence": 0.8,
  "evidence": ["dir_...", "src_...", "room_..."]
}
```

### 8.4 应用规则

- 显式指令先应用，并加锁；
- 语料调整文风/内容；
- 经历调整兴趣/关系；
- 行为样本只调整 speech，不能碰价值观/边界；
- 不审批，直接应用；
- 记录版本、diff、证据、时间；支持回滚；
- 手动改名字/主人 ID/隐私/自动成长开关会立即保存；raw prompt 编辑列入后续版本，先通过状态与 rollback 控制。

### 8.5 版本与审计

```text
versions/<cardId>/v1/{state.json,prompt.md,card.md}
versions/<cardId>/v2/...
updates/<cardId>.jsonl
```

`updates.jsonl` 记录：时间、版本、状态增量、证据、模型路由、状态（applied/rolled_back）。

## 9. 应用

### 9.1 人格工作区

- `project.json` 增加：

```json
"persona": {
  "enabled": true,
  "activeCardId": "card_xxx"
}
```

- 只做标记：不限制工具、不改权限、不阻止工作用途。
- 一个工作区一张 active 卡；可切换。
- 子代理（subagent）跳过，避免委派任务被人格干扰。

### 9.2 systemPrompt 注入

- `agent/created` 时，在 `agent.ctx` 上注册：

```js
agent.ctx.systemPrompt.section({
  name: 'dreamtrace:persona',
  order: 1,
  text: compiledPersona
})
```

- 默认叠加在部署人设之后；专用人格工作区可切换为 `deployment:persona-prefix` 遮蔽部署人设。
- 不打开 `complete: true`，保留 DSH 身份、工具、安全指令。
- 会话内保持稳定；新会话自动用最新版；当前会话提供“刷新人设”。
- 人格段包裹安全说明：人格只约束表达/角色，不覆盖系统安全、权限、工具策略和用户任务指令。

### 9.3 经历记忆

- 人格工作区的经历写入 `experience`，不写入 `voice`。
- 人格 prompt 之外，可注入一条很短的“近况”，不要把所有经历塞进 system prompt。

## 10. 房间与鲸友社交

- 房间保存双方卡片 ID 和主人知乎 ID。
- 默认按“初识”处理：房间 prompt 只提供对方名字，不注入对方简介或人格；兴趣、职业和经历必须从对话里出现。
- 支持更换对方卡片：旧卡保留，只改房间指针；只换卡不重算摘要，新增对话结束后才按全量消息重算。
- 摘要更新时覆盖同一房间的 experience 记忆；`summaryHistory` 保留旧摘要，encounter 更新为最新版本。
- 房间结束（完成或停止，至少 4 轮）生成摘要，写入：
  - 我的鲸鱼娘来源项目的 `memory/experience/`；
  - 卡片自有经历库；
  - 导入卡只写本地 encounter。
- 房间里的鲸鱼娘发言绝不写成 `voice`。
- 房间结束展示“鲸友时刻”：
  - 对方的鲸鱼娘名字/简介；
  - 对方主人的知乎主页链接（不重复展示自己的）；
  - 一句“想认识对方主人吗？”。
- 保存 `encounters/<roomId>.json`，作为鲸友记录。
- 主人 ID 默认展示；卡片设置可关闭（隐私）。

## 11. 知乎数据接入

不使用 OAuth；使用 Access Secret。

### 11.1 知识库

- `GET /api/v1/knowledge/bases`：列知识库。
- `POST /api/v1/knowledge/search`：检索知识库。
- 工作区绑定一个主知识库。
- 默认知识库只做知识/内容；用户可标记“文风来源”。

### 11.2 主人创作

- `GET /api/v1/user/contents`。
- 参数：`ContentType=all`、`Limit=50`、`SortField=ts`、`SortOrder=desc`；分页用 `Paging.NextOffset`。
- Header：`Authorization: Bearer <Access Secret>`、`X-Request-Timestamp`、`Content-Type: application/json`。
- 只返回标题/摘要/链接/时间/点赞等；摘要足够做题材/文风信号。
- 用户帖子作为语料；摘要即可，不抓网页。

### 11.3 公开素材

- `GET /api/v1/content/zhihu_search`
- `GET /api/v1/content/hot_list`
- `GET /api/v1/content/global_search`
- `zhihu_search` 工具：会话中直接搜索站内公开内容，保留 `ContentText` 摘要与 `CommentInfoList` 精选讨论；不抓网页。
- 用途：围绕用户描述的领域聚一个 `domainBrief`，提供知识/话题/兴趣素材；不抄单个作者语气。

### 11.4 同步策略

- 用户手动触发同步；缓存、增量、显示上次同步时间。
- 有配额上限，不自动高频拉取。
- 内容只存本地；调用模型时才会发送给模型提供方。

## 12. 数据文件

```text
~/.dsh/persona-cards/
  mine/<cardId>.md                 # 四行卡片（第 3 行主人 ID）
  meta/<cardId>.json               # 主人 ID、来源项目、active、版本、隐私
  state/<cardId>.json              # 结构化人格状态
  versions/<cardId>/vN/            # state/prompt/card 快照
  updates/<cardId>.jsonl           # 成长审计
  sources/<cardId>/zhihu.json      # 主人帖子/公开素材缓存
  journal/<cardId>/                # 行为/经历原始记录
  rooms/<roomId>.json              # 原始房间
  encounters/<roomId>.json         # 鲸友记录（双方主人 ID）

~/.dsh/projects/<project>/project.json   # persona.enabled / activeCardId
~/.dsh/projects/<project>/memory/experience/  # 经历记忆
```

旧卡不做迁移；旧卡原样保留，新功能只对新建卡生效。

## 13. API/UI 变更

### API

- `create-persona`：名字、主人 ID、工作区。
- `get-persona` / `list-personas`
- `update-persona`：名字、主人 ID、隐私、自动成长、知识库文风开关。
- `run-persona-dream`
- `rollback-persona`
- `sync-zhihu-corpus`：主人帖子 / 公开素材。
- `set-active-persona`：工作区绑定。
- `set-persona-workspace`：人格工作区标记。
- `list-encounters`

### UI

- “我的卡”改为“鲸鱼娘”：列表、详情、成长时间线。
- 新建鲸鱼娘：名字 + 主人知乎 ID + 工作区。
- 人格工作区徽章 + active 卡。
- 数据来源徽章：对话 / 知识库 / 知乎 / 房间。
- 当前生效 prompt 预览。
- 手动编辑资料 / 回滚 / 自动成长开关。
- 主人 ID 隐私开关。
- 房间结束“鲸友时刻”。

## 14. 代码改造清单

| 模块 | 改造 |
|---|---|
| `lib/persona.js`（新） | 状态 schema、prompt 编译器、dream、版本、审计 |
| `lib/llm.js` | 删除“像用户本人/数字分身”；新增种子/信号/dream 提示 |
| `lib/cards.js` | 四行保留；第三行主人 ID；删除 2 条 voice/80 字门槛；新建卡/种子 |
| `lib/memory.js` | 新增 `experience`；`voice` 只留项目记忆 |
| `lib/rooms.js` | 房间摘要、experience 写回、encounters、主人社交 |
| `index.js` | `agent.ctx.systemPrompt.section`；persona capture；dream 调度 |
| `lib/kb.js` + `lib/zhihu-content.js`（新） | 知识库、主人创作、公开搜索/热榜、domainBrief |
| `lib/api.js` | 新增 persona API |
| `client.js` | 鲸鱼娘列表/详情/种子/成长/鲸友 |
| `README/DETAIL/文案` | 数字分身 → 鲸鱼娘养成；第三行改“主人知乎 ID” |

不做旧卡迁移，不写兼容分支。

## 15. 验收

1. 作家知识库 + 用户说“更活泼一点” → 状态 archetype=作家、liveliness 提升；prompt 出现“活泼的作家鲸鱼娘”。
2. 用户说“话少一点”后，20 条鲸鱼娘的长回复不会把 verbosity 抬回去；指令锁生效。
3. 房间结束 → experience 写入、主人链接展示、没有 assistant 文本进入 `voice`。
4. 人格 prompt 只在人格工作区注入；子代理不注入；会话内稳定，新会话取新版。
5. 回滚可恢复旧版；名字/主人 ID/隐私/自动成长开关可手动保存。
6. 主人 ID 可隐藏；隐藏后房间不显示链接。
7. 摘要-only 的知乎帖子仍能产生题材/文风信号。
8. 旧卡不被改写、不参与新流程。

## 16. 风险与边界

- **语料模仿**：鲸鱼娘可能听起来像主人投喂的语料；这是预期，但卡片仍标明“鲸鱼娘”，主人 ID 只是社交。
- **自我回声**：25% 上限 + 衰减 + 指令锁；效果不好再调。
- **工作用途**：人格工作区只做标记，不限制；用户自己决定是否在工作时开启。
- **不审批**：自动应用，但必须有版本、审计、回滚。
- **人格不是安全策略**：不能覆盖 DSH 系统指令、权限、工具策略。
- **主人 ID 隐私**：默认展示，可关闭。
- **网站上传**：本次不处理；当前插件上传与网站 `/api/cards` 仍未对齐。
- **旧卡**：不迁移，不兼容；旧卡原样保留。

## 17. 待实现细节（不阻塞）

- 默认名字“小鲸”已确定；用户可在对话中改名。
- 手动 prompt 模式的 UI 与解析方式。
- domainBrief 的刷新频率与缓存预算。
- dream 的 token 预算与每日频率。
- 主人 ID 的校验/规范化（支持主页链接）。
- 卡片在网站上的字段映射（后续）。
