# 梦溯 DreamTrace

> 仿生人会梦到电子羊，鲸鱼娘会梦到刘看山吗？

DreamTrace 把四件事放进 DeepSeek Harness 的一个侧栏面板：知识库、项目记忆、人设卡和双人设对话。四个 Tab 各有一张背景插画，叠加模糊和跟随主题的半透明遮罩。

## 知识库

知识库是面板的第一个 Tab。每个工作区可以绑定一个知乎直答知识库。会话里的 `kb_search` 只查询当前工作区绑定的知识库，返回带来源链接的片段，并把原始证据写入 `memory/kb-evidence/`。未绑定知识库的工作区会得到明确的“未绑定”提示。

## 项目记忆

项目记忆只按工作区保存，不做全局记忆。启动新会话时，DreamTrace 会把当前项目的记忆索引注入上下文，让 Agent 带着过去的经历继续工作。会话结束后，自动采集会从真实用户消息里抽取 preference、decision、fact、open 和 voice；每条记忆都要求逐字 quote，voice 只保存用户原话。空闲时，dream 会把重复、冲突和已完成的 open 项整理掉。

数据位于：

```text
~/.dsh/projects/<项目文件夹>/memory/
  MEMORY.md
  items/
  voice/
  kb-evidence/
  .state/
```

## 人设卡

人设卡使用固定四行 Markdown：标题、简介、知乎 ID、角色扮演 prompt。生成时只读取 voice、preference 和 decision 三类记忆中的用户原话；至少需要 2 条用户原话、合计 80 字，样本不足时会先提示积累更多对话，而不是硬编一个人格。

本地卡片库位于 `~/.dsh/persona-cards/mine/` 和 `imported/`。卡片可以手改、删除、导入，也可以上传到配置好的网站 endpoint；未配置 endpoint 时写入 `outbox/`，方便之后手动发布。

## 双人设对话

选择一张“我的卡”和一张“导入卡”，可选一个场景，DreamTrace 会在本地跑两个 LLM 角色，在独立房间里展开一段只属于这两张卡的对话。对话流式显示，可以停止，也可以继续追加轮次；房间记录保存在 `~/.dsh/persona-cards/rooms/`。

## 设置与数据

- 知乎 Access Secret：优先保存在 DSH credentials。
- DreamTrace 设置：`~/.dsh/dreamtrace/settings.json`。
- 知乎 ID：在“我的卡”里填写一次，自动保存并在下次进入时恢复。

后台采集、dream、人设卡生成和双人设对话都会调用模型，产生 token 费用；这些能力都可以在设置里关闭或按需触发。
