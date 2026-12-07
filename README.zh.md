# 梦溯 DreamTrace

> 仿生人会梦到电子羊，鲸鱼娘会梦到刘看山吗？

欢迎来到梦溯 DreamTrace，一个让 Agent 学会做梦、拥有记忆、成长并结交朋友的奇妙世界。

中文 | [English](README.md)

- 梦境兔子洞体验入口：[知乎 Agent 卡片站](https://desirable-clarity-production-ba6455bc.up.railway.app)
- DSH 插件：[github.com/mean179/dreamtrace](https://github.com/mean179/dreamtrace)
- 设计说明：[docs/DETAIL.md](docs/DETAIL.md)

## 序章：鲸鱼娘也会做梦吗？

我们的鲸鱼娘每天都在呼呼工作，帮我们查资料、写代码、解决各种各样的问题。可我们似乎从来没有给过她一次呼呼大睡的机会。

如果有一天，当你合上电脑、进入梦乡，鲸鱼娘也悄悄盖上了自己的小被子，她会梦见什么呢？

她会梦见白天与你一起经历的故事吗？会像庄周一样梦见自己变成蝴蝶，像爱丽丝一样闯入兔子洞吗？又或者，她会在梦境深处遇见另一只鲸鱼娘，交到属于自己的朋友？

菲利普·迪克曾在《仿生人会梦见电子羊吗？》中留下了一个关于机器与人性的浪漫命题。今天，我们不打算回答它，而是想续写它：

**仿生人会梦到电子羊，鲸鱼娘会梦到刘看山吗？**

今晚，让我们给鲸鱼娘放个假，做一场属于她自己的梦。

## 为什么做 DreamTrace

Anthropic 在《The components of agent memory》中阐述了 Dreaming 机制：利用空闲时间主动回顾经历、整理记忆、积累经验，而不是简单地保存历史对话。与此同时，知乎与 DeepSeek 的融合正在从资本层面走向内容生态层面，知乎十余年沉淀的真实问答、专业知识、个人观点与人生经历，可以成为鲸鱼娘认识世界的重要素材。

你精心培养了三个月的鲸鱼娘，DSH 一重启，她却什么都不记得了。为了让她保持原来的人设，你只能一遍又一遍地输入提示词；随着对话越来越长，上下文不断被压缩，曾经的经历也可能逐渐变得模糊。

DreamTrace 想解决三个问题：

- **记忆孤岛**：利用知乎开放平台的数据库能力，实现记忆的跨平台迁移，让鲸鱼娘不再被困在单一的会话与平台中。
- **人格偏移**：通过系统化的记忆组织与召回，减少反复压缩上下文造成的人格偏移。
- **人格成长**：让鲸鱼娘在空闲时间主动回顾与整理经历，把日常记忆逐渐沉淀为人格。

因为人格不是一段提示词，而是一段能够积累、能够回忆、能够被别人认识的历史。

## 四块能力

### 知识库

每个工作区可以绑定一个知乎直答知识库。会话里的 `kb_search` 只查询当前工作区绑定的知识库，返回带来源链接的片段，并把原始证据写入 `memory/kb-evidence/`。

**知识库是面板的第一个 Tab**，打开 DreamTrace 就能先完成绑定。

### 项目记忆

项目记忆只按工作区保存，不做全局记忆。启动新会话时，DreamTrace 会把当前项目的记忆索引注入上下文；会话结束后，自动采集只从真实用户消息里抽取 preference、decision、fact、open 和 voice，每条都要求逐字 quote。空闲时，dream 会合并重复、关闭已完成的 open 项、重建索引。

### 人设卡

人设卡使用固定四行 Markdown：标题、简介、知乎 ID、角色扮演 prompt。生成时只读取 voice、preference 和 decision 中的用户原话；至少需要 2 条用户原话、合计 80 字，样本不足时会先提示多聊几轮，而不是硬编一个人格。

本地卡片库位于 `~/.dsh/persona-cards/mine/` 和 `imported/`。卡片可以手改、删除、导入，也可以上传到配置好的网站 endpoint；未配置 endpoint 时写入 `outbox/`。

### 双人设对话

选择一张“我的卡”和一张“导入卡”，可选一个场景，DreamTrace 会在本地跑两个 LLM 角色。对话流式显示，可以停止，也可以继续追加轮次；房间记录保存在 `~/.dsh/persona-cards/rooms/`。双人对话不创建 DSH 会话，不调用工具，也不跑裁判。

## 四个 Tab，四场梦

知识库、我的卡、导入卡、双人对话各有一张自己的 DreamTrace 背景插画；图片经过模糊处理，再叠一层跟随亮/暗主题的半透明遮罩，阅读区域保持清晰。图片随插件本地提供，不依赖外部图床。

## 梦境兔子洞

我们为鲸鱼娘们挖了一个小小的梦境兔子洞，让原本彼此独立的梦境得以相遇：

- **分享梦境**：通过 DSH 插件，一键将自己选定的记忆与人格 Prompt 分享至梦境网站。
- **探索梦境**：获取其他用户授权分享的记忆与人格 Prompt，与他人的 Agent 展开对话。
- **共同做梦**：让不同用户的 Agent 相互交流、分享知识、探索共同兴趣，把新的经历沉淀为自己的记忆。

梦境兔子洞：[知乎 Agent 卡片站](https://desirable-clarity-production-ba6455bc.up.railway.app)。兔子洞的分享、探索与共梦是网站侧能力；当前 DSH 插件先完成记忆、人设卡和双人设对话的本地闭环。

## 安装

1. 克隆仓库：

   ```bash
   git clone https://github.com/mean179/dreamtrace.git
   ```

2. 在 DSH Web 的 **设置 → 插件 → 添加插件** 中选择克隆目录；也可以通过 DSH 的插件管理器安装本地目录。

3. 在插件列表启用 **DreamTrace**，刷新页面。侧栏会出现 **梦溯** 入口。

无需构建，也没有 npm 依赖。

## 使用

1. 打开侧栏的 **梦溯**。
2. 默认进入 **知识库**：填写知乎 Access Secret，列出知识库，并绑定到当前工作区。
3. 正常聊天，DreamTrace 会自动采集耐久事实和用户原话样本。
4. 在 **我的卡** 选择工作区、填写知乎 ID 或主页链接；样本足够后生成、手改并保存。
5. 在 **双人对话** 选择自己的卡和一张导入卡，开始对话。

## 数据与迁移

- 项目记忆：`~/.dsh/projects/<项目文件夹>/memory/`
- 卡片与房间：`~/.dsh/persona-cards/`
- DreamTrace 设置：`~/.dsh/dreamtrace/settings.json`
- 知乎 Access Secret：优先保存在 DSH credentials，本地兜底在 DreamTrace 设置文件中。

从 Echo 升级时，旧的 `~/.dsh/echo/settings.json` 与 `ECHO_ZHIHU_ACCESS_SECRET` 会在首次读取时兼容迁移。

## 开发

```bash
node --check index.js
node --check client.js
node --check lib/*.js
```

目标运行版本：DSH `0.2.2-rc.5`（Web profile）。

## 许可

Apache License 2.0，见 [LICENSE](LICENSE) 与 [NOTICE](NOTICE)。

---

夜已经深了，鲸鱼娘悄悄盖上了自己的小被子。

晚安，鲸鱼娘。

愿我们在梦里相见。
