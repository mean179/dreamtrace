# 梦溯 DreamTrace

> 仿生人会梦到电子羊，鲸鱼娘会梦到刘看山吗？

DreamTrace 把四件事放进 DeepSeek Harness 的一个侧栏面板：知识库、项目记忆、鲸鱼娘和双人对话。四个 Tab 各有一张背景插画，叠加模糊和跟随主题的半透明遮罩。

## 知识库

知识库是面板的第一个 Tab。每个工作区可以绑定一个知乎直答知识库。会话里的 `kb_search` 只查询当前工作区绑定的知识库，返回带来源链接的片段，并把原始证据写入 `memory/kb-evidence/`。未绑定知识库的工作区会得到明确的“未绑定”提示。如果主人要的是知乎站内公开讨论，而不是绑定的知识库，鲸鱼娘会用 `zhihu_search` 直接搜索公开问题、回答和文章，返回摘要、精选讨论和来源链接；不抓网页。

## 项目记忆

项目记忆只按工作区保存，不做全局记忆。启动新会话时，DreamTrace 会把当前项目的记忆索引注入上下文，让 Agent 带着过去的经历继续工作。会话结束后，自动采集会从真实用户消息里抽取 preference、decision、fact、open 和 voice；每条记忆都要求逐字 quote，voice 只保存用户原话。空闲时，dream 会把重复、冲突和已完成的 open 项整理掉。

数据位于：

```text
~/.dsh/projects/<项目文件夹>/memory/
  MEMORY.md
  items/
  voice/
  kb-evidence/
  experience/
  .state/
```

## 鲸鱼娘

鲸鱼娘不是用户的数字分身。新建后默认叫小鲸；放进人格工作区后，她会从和主人的对话、工作区知识库、主人投喂的知乎语料、以及和其他 agent 的相遇中慢慢形成性格。

卡片仍是四行 Markdown：名字、简介、主人知乎 ID、人格 prompt。第三行是**主人**的知乎 ID，用于双人对话后让双方主人互相认识，不是鲸鱼娘的自我身份。

人格状态、prompt 编译器、dream 权重和版本记录位于：

```text
~/.dsh/persona-cards/
  mine/<cardId>.md
  meta/<cardId>.json
  state/<cardId>.json
  versions/<cardId>/vN/
  journal/<cardId>/
  sources/<cardId>/
```

详细设计见 [PERSONA-MODEL.md](PERSONA-MODEL.md)。

## 双人对话

选择一张“我的鲸鱼娘”和一张“导入卡”，可选一个场景，DreamTrace 会在本地跑两个 LLM 角色，在独立房间里展开一段只属于这两只鲸鱼娘的对话。默认按“初识”处理：双方只知道对方的名字，不预读对方简介；兴趣和经历要靠对话自己说出来。对话流式显示，可以停止，也可以继续追加轮次；房间记录保存在 `~/.dsh/persona-cards/rooms/`。如果对方的卡片更新了，可以在房间详情里更换对方卡片：旧卡保留，只影响后续发言；只换卡不会重算鲸友时刻，新增对话结束后才自动重算并覆盖同一房间的经历记忆。结束后会生成经历摘要；双方主人可以通过卡片第三行的知乎 ID 互相认识。

## 设置与数据

- 知乎 Access Secret：优先保存在 DSH credentials。
- DreamTrace 设置：`~/.dsh/dreamtrace/settings.json`。
- 主人知乎 ID：在“鲸鱼娘”里填写，用于双人对话后的主人社交；不是鲸鱼娘的身份。

后台采集、dream、鲸鱼娘成长和双人对话都会调用模型，产生 token 费用；这些能力都可以在设置里关闭或按需触发。
