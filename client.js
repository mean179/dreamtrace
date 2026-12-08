window.__ModuleLoader__.load({
  id: '@local/dreamtrace',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useMemo, useRef, useState } = React

    const CSS = `
      .dreamtrace-root { position: relative; isolation: isolate; overflow: hidden; height: 100%; min-height: 0; display: flex; flex-direction: column; color: var(--dsw-alias-label-primary); background: transparent; }
      .dreamtrace-root[data-tab="knowledge"] { --dt-bg: url('/dreamtrace/assets/bg-knowledge.jpg'); }
      .dreamtrace-root[data-tab="mine"] { --dt-bg: url('/dreamtrace/assets/bg-mine.jpg'); }
      .dreamtrace-root[data-tab="imported"] { --dt-bg: url('/dreamtrace/assets/bg-imported.jpg'); }
      .dreamtrace-root[data-tab="rooms"] { --dt-bg: url('/dreamtrace/assets/bg-rooms.jpg'); }
      .dreamtrace-root::before { content: ''; position: absolute; inset: -28px; z-index: 0; background-image: var(--dt-bg); background-size: cover; background-position: center; filter: blur(12px) saturate(.95); transform: scale(1.06); opacity: .92; pointer-events: none; }
      .dreamtrace-root::after { content: ''; position: absolute; inset: 0; z-index: 0; background: linear-gradient(to bottom, color-mix(in srgb, var(--dsw-alias-bg-base) 78%, transparent) 0%, color-mix(in srgb, var(--dsw-alias-bg-base) 44%, transparent) 55%, color-mix(in srgb, var(--dsw-alias-bg-base) 60%, transparent) 100%); pointer-events: none; }
      .dreamtrace-head { position: relative; z-index: 1; padding: 22px 28px 0; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .dreamtrace-title { display: flex; align-items: baseline; gap: 10px; margin: 0 0 14px; }
      .dreamtrace-title h1 { font-size: 18px; font-weight: 650; margin: 0; letter-spacing: .01em; color: var(--dsw-alias-label-primary); }
      .dreamtrace-title span { font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .dreamtrace-tabs { display: flex; gap: 4px; }
      .dreamtrace-tab { border: 0; background: transparent; color: var(--dsw-alias-label-secondary); padding: 9px 14px 12px; font-size: 13px; cursor: pointer; border-bottom: 2px solid transparent; }
      .dreamtrace-tab:hover { color: var(--dsw-alias-label-primary); }
      .dreamtrace-tab.is-active { color: var(--dsw-alias-label-primary); border-bottom-color: var(--dsw-alias-link); font-weight: 600; }
      .dreamtrace-body { position: relative; z-index: 1; flex: 1; min-height: 0; overflow: auto; padding: 22px 28px 40px; }
      .dreamtrace-grid { display: grid; grid-template-columns: minmax(280px, 1.05fr) minmax(280px, .95fr); gap: 18px; align-items: start; }
      .dreamtrace-grid-3 { display: grid; grid-template-columns: 300px minmax(0, 1fr); gap: 18px; align-items: start; }
      .dreamtrace-card { border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; padding: 16px; background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 78%, transparent); backdrop-filter: blur(10px); }
      .dreamtrace-card h2 { font-size: 14px; margin: 0 0 6px; font-weight: 650; color: var(--dsw-alias-label-primary); }
      .dreamtrace-card p { font-size: 12px; line-height: 1.6; color: var(--dsw-alias-label-secondary); margin: 0 0 12px; }
      .dreamtrace-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
      .dreamtrace-field { display: flex; flex-direction: column; gap: 5px; margin: 10px 0; }
      .dreamtrace-field label { font-size: 11px; color: var(--dsw-alias-label-secondary); }
      .dreamtrace-input, .dreamtrace-select, .dreamtrace-textarea { width: 100%; box-sizing: border-box; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 88%, transparent); color: var(--dsw-alias-label-primary); padding: 8px 10px; font: inherit; font-size: 13px; outline: none; }
      .dreamtrace-input:focus, .dreamtrace-select:focus, .dreamtrace-textarea:focus { border-color: var(--dsw-alias-link); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-link) 22%, transparent); }
      .dreamtrace-textarea { min-height: 120px; resize: vertical; line-height: 1.55; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
      .dreamtrace-input::placeholder, .dreamtrace-textarea::placeholder { color: var(--dsw-alias-label-secondary); opacity: .85; }
      .dreamtrace-btn { border: 1px solid var(--dsw-alias-border-l2); background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 88%, transparent); color: var(--dsw-alias-label-primary); border-radius: 8px; padding: 7px 12px; font-size: 12px; cursor: pointer; }
      .dreamtrace-btn:hover { border-color: var(--dsw-alias-border-l4); background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, var(--dsw-alias-bg-layer-2)); }
      .dreamtrace-btn.primary { background: var(--dsw-alias-button-primary-fill); border-color: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-inverted); }
      .dreamtrace-btn.primary:hover { background: var(--dsw-alias-button-primary-hover); border-color: var(--dsw-alias-button-primary-hover); }
      .dreamtrace-btn.danger { color: var(--dsw-alias-state-error-primary); }
      .dreamtrace-btn:disabled { opacity: .6; cursor: not-allowed; }
      .dreamtrace-muted { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.6; }
      .dreamtrace-error { color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 1.5; white-space: pre-wrap; }
      .dreamtrace-notice { color: var(--dsw-alias-label-primary); border-left: 2px solid var(--dsw-alias-state-success-primary); padding-left: 9px; font-size: 12px; line-height: 1.5; white-space: pre-wrap; }
      .dreamtrace-list { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
      .dreamtrace-item { border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; padding: 11px 12px; display: flex; gap: 10px; align-items: flex-start; justify-content: space-between; }
      .dreamtrace-item-main { min-width: 0; }
      .dreamtrace-item-title { font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--dsw-alias-label-primary); }
      .dreamtrace-item-sub { font-size: 11.5px; color: var(--dsw-alias-label-secondary); margin-top: 3px; line-height: 1.5; white-space: pre-line; }
      .dreamtrace-pill { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; padding: 2px 7px; border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-link) 14%, transparent); color: var(--dsw-alias-label-primary); }
      .dreamtrace-chat { display: flex; flex-direction: column; gap: 10px; min-height: 200px; max-height: 46vh; overflow: auto; padding: 4px 2px 8px; }
      .dreamtrace-bubble { max-width: 88%; border-radius: 12px; padding: 9px 12px; font-size: 13px; line-height: 1.6; white-space: pre-wrap; word-break: break-word; color: var(--dsw-alias-label-primary); }
      .dreamtrace-bubble.mine { align-self: flex-start; background: color-mix(in srgb, var(--dsw-alias-link) 12%, transparent); border: 1px solid color-mix(in srgb, var(--dsw-alias-link) 30%, transparent); }
      .dreamtrace-bubble.other { align-self: flex-end; background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); border: 1px solid color-mix(in srgb, var(--dsw-alias-state-success-primary) 30%, transparent); }
      .dreamtrace-bubble .who { display: block; font-size: 10.5px; color: var(--dsw-alias-label-secondary); margin-bottom: 3px; }
      .dreamtrace-roomlist { display: flex; flex-direction: column; gap: 6px; max-height: 52vh; overflow: auto; }
      .dreamtrace-roomrow { text-align: left; border: 1px solid transparent; background: transparent; border-radius: 8px; padding: 8px 9px; cursor: pointer; color: var(--dsw-alias-label-primary); }
      .dreamtrace-roomrow:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent); border-color: var(--dsw-alias-border-l1); }
      .dreamtrace-roomrow.is-active { background: color-mix(in srgb, var(--dsw-alias-label-primary) 12%, transparent); border-color: var(--dsw-alias-border-l2); }
      .dreamtrace-split { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
      .dreamtrace-empty { padding: 26px 0; text-align: center; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.8; }
      .dreamtrace-code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; white-space: pre-wrap; word-break: break-word; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; padding: 10px; max-height: 220px; overflow: auto; }
      .dreamtrace-badge { font-size: 10.5px; color: var(--dsw-alias-label-secondary); border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px; padding: 2px 7px; }
      @media (max-width: 980px) { .dreamtrace-grid, .dreamtrace-grid-3 { grid-template-columns: 1fr; } }
    `

    async function api(action, payload) {
      const response = await fetch('/dreamtrace/api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...(payload || {}) }),
      })
      const value = await response.json().catch(() => ({ ok: false, error: `HTTP ${response.status}` }))
      if (!response.ok || value?.ok === false) throw new Error(value?.error || `HTTP ${response.status}`)
      return value
    }

    function useApiState() {
      const [data, setData] = useState(null)
      const [error, setError] = useState('')
      const [notice, setNotice] = useState('')
      const [busy, setBusy] = useState('')
      const reload = async () => {
        try {
          const value = await api('state')
          setData(value)
          setError('')
          return value
        } catch (err) {
          setError(err?.message || String(err))
          return null
        }
      }
      useEffect(() => { void reload() }, [])
      return { data, setData, error, setError, notice, setNotice, busy, setBusy, reload }
    }

    function Field(props) {
      return h('div', { className: 'dreamtrace-field' }, props.label ? h('label', null, props.label) : null, props.children)
    }

    function zhihuProfileUrl(id) {
      const value = String(id || '').trim().replace(/^@/, '')
      if (!value || value === '未填写') return ''
      if (/^https?:\/\//i.test(value)) return value
      return `https://www.zhihu.com/people/${encodeURIComponent(value)}`
    }

    function myWhaleTitle(title) {
      const value = String(title || '小鲸').trim()
      return value.startsWith('我家的') ? value : `我家的 ${value}`
    }

    function cardOptionLabel(card, { mine = false } = {}) {
      const intro = String(card?.intro || '').replace(/\s+/g, ' ').trim()
      const clipped = intro.length > 32 ? `${intro.slice(0, 31)}…` : intro
      const title = mine ? myWhaleTitle(card?.title) : (card?.title || '未命名鲸鱼娘')
      return `${title}${clipped ? ` — ${clipped}` : ''} — 主人 @${card?.zhihuId || '未填写'}`
    }

    function Item(props) {
      return h('div', { className: 'dreamtrace-item' },
        h('div', { className: 'dreamtrace-item-main' },
          h('div', { className: 'dreamtrace-item-title' }, props.title),
          h('div', { className: 'dreamtrace-item-sub' }, props.sub || ''),
        ),
        props.actions ? h('div', { className: 'dreamtrace-row' }, props.actions) : null,
      )
    }

    function TabMine(state) {
      const { data, reload, setError, setNotice, busy, setBusy } = state
      const [workspace, setWorkspace] = useState('')
      const [name, setName] = useState('小鲸')
      const [owner, setOwner] = useState('')
      const [selectedId, setSelectedId] = useState('')
      const [detail, setDetail] = useState(null)
      const [draftName, setDraftName] = useState('')
      const [draftOwner, setDraftOwner] = useState('')
      const [privacy, setPrivacy] = useState(true)
      const [autoUpdate, setAutoUpdate] = useState(true)
      const [kbStyle, setKbStyle] = useState(false)
      const [domainQuery, setDomainQuery] = useState('')
      const [showPrompt, setShowPrompt] = useState(false)
      const personas = data?.personas || []
      const projects = data?.projects || []
      const project = projects.find(item => item.rootPath === workspace)
      useEffect(() => {
        if (!workspace && data?.workspaces?.length) setWorkspace(data.workspaces[0].path)
      }, [data, workspace])
      useEffect(() => {
        if (!owner && data?.settings?.zhihuId) setOwner(data.settings.zhihuId)
      }, [data, owner])
      useEffect(() => {
        if (!selectedId) { setDetail(null); return }
        let cancelled = false
        const load = async () => {
          try {
            const value = await api('get-persona', { id: selectedId })
            if (!cancelled) setDetail(value.persona)
          } catch (err) {
            if (!cancelled) setError(err?.message || String(err))
          }
        }
        void load()
        return () => { cancelled = true }
      }, [selectedId])
      useEffect(() => {
        if (!detail) return
        setDraftName(detail.title || '小鲸')
        setDraftOwner(detail.ownerZhihuId === '未填写' ? '' : detail.ownerZhihuId || '')
        setPrivacy(detail.showOwnerInRooms !== false)
        setAutoUpdate(detail.meta?.autoUpdate !== false)
        setKbStyle(detail.meta?.kbStyle === true)
      }, [detail?.id, detail?.version])
      const activeProject = detail ? projects.find(item => item.persona?.activeCardId === detail.id) : null
      const create = async () => {
        if (!workspace) { setError('请先选择工作区'); return }
        setBusy('create'); setError(''); setNotice('')
        try {
          const value = await api('create-persona', {
            workspacePath: workspace,
            name: name.trim() || '小鲸',
            ownerZhihuId: owner.trim(),
          })
          setSelectedId(value.persona.id)
          setDetail(value.persona)
          setNotice('鲸鱼娘已经出生。新开一个会话，她会先和你打招呼；在那里慢慢告诉她你想让她成为什么样。')
          await reload()
        } catch (err) { setError(err?.message || String(err)) } finally { setBusy('') }
      }
      const apply = async (enabled = true) => {
        if (!detail) return
        const target = detail.sourceProject?.path || workspace
        if (!target) { setError('没有可应用的工作区'); return }
        setBusy('apply'); setError(''); setNotice('')
        try {
          await api('set-active-persona', { workspacePath: target, cardId: enabled ? detail.id : '', enabled })
          setNotice(enabled ? '已应用到该工作区；新会话会自动带上她的人格。' : '已停用该工作区的人格。')
          await reload()
        } catch (err) { setError(err?.message || String(err)) } finally { setBusy('') }
      }
      const grow = async () => {
        if (!detail) return
        setBusy('grow'); setError(''); setNotice('')
        try {
          const value = await api('run-persona-dream', { id: detail.id })
          if (value.persona) setDetail(value.persona)
          setNotice(`成长完成${value.changes?.length ? `：${value.changes.join('；')}` : ''}${value.summary ? `\n${value.summary}` : ''}`)
          await reload()
        } catch (err) { setError(err?.message || String(err)) } finally { setBusy('') }
      }
      const rollback = async () => {
        if (!detail || detail.version <= 1) return
        setBusy('rollback'); setError(''); setNotice('')
        try {
          const value = await api('rollback-persona', { id: detail.id, version: detail.version - 1 })
          setDetail(value.persona)
          await reload()
          setNotice(`已回滚到 v${detail.version - 1}。`)
        } catch (err) { setError(err?.message || String(err)) } finally { setBusy('') }
      }
      const exportCard = async () => {
        if (!detail) return
        setBusy('export'); setError(''); setNotice('')
        try {
          const value = await api('export-card', { id: detail.id })
          setNotice(`已导出到 ${value.path}（${value.bytes} 字节）`)
        } catch (err) { setError(err?.message || String(err)) } finally { setBusy('') }
      }
      const syncOwn = async () => {
        if (!detail) return
        setBusy('sync-own'); setError(''); setNotice('')
        try {
          const value = await api('sync-zhihu', { id: detail.id, mode: 'own', limit: 50 })
          const fresh = await api('get-persona', { id: detail.id })
          setDetail(fresh.persona)
          await reload()
          setNotice(`已同步 ${value.count} 条主人创作，作为她的学习语料。点“让她成长”把素材纳入人格。`)
        } catch (err) { setError(err?.message || String(err)) } finally { setBusy('') }
      }
      const syncDomain = async () => {
        if (!detail) return
        if (!domainQuery.trim()) { setError('先写一个想搜的领域/关键词，例如“天文”“写作”'); return }
        setBusy('sync-domain'); setError(''); setNotice('')
        try {
          const value = await api('sync-zhihu', { id: detail.id, mode: 'domain', query: domainQuery.trim() })
          const fresh = await api('get-persona', { id: detail.id })
          setDetail(fresh.persona)
          await reload()
          setNotice(`已聚合「${value.query}」的 ${value.count} 条知乎素材（摘要与精选讨论）。点“让她成长”把素材纳入人格。`)
        } catch (err) { setError(err?.message || String(err)) } finally { setBusy('') }
      }
      const save = async () => {
        if (!detail) return
        setBusy('save'); setError(''); setNotice('')
        try {
          const value = await api('update-persona', {
            id: detail.id,
            name: draftName.trim() || '小鲸',
            ownerZhihuId: draftOwner.trim(),
            showOwnerInRooms: privacy,
            autoUpdate,
            kbStyle,
          })
          setDetail(value.persona)
          setNotice('鲸鱼娘资料已保存。')
          await reload()
        } catch (err) { setError(err?.message || String(err)) } finally { setBusy('') }
      }
      const remove = async () => {
        if (!detail || !window.confirm(`删除「${detail.title}」？`)) return
        setBusy('delete'); setError(''); setNotice('')
        try {
          if (activeProject) await api('set-active-persona', { workspacePath: activeProject.rootPath, cardId: '', enabled: false })
          await api('delete-card', { kind: 'mine', id: detail.id })
          setSelectedId('')
          setDetail(null)
          setNotice('已删除。')
          await reload()
        } catch (err) { setError(err?.message || String(err)) } finally { setBusy('') }
      }
      const traitNames = { liveliness: '活泼', curiosity: '好奇', warmth: '温暖', formality: '正式', verbosity: '话量' }
      const traitEntries = detail?.state?.traits ? Object.entries(detail.state.traits) : []
      return h('div', { className: 'dreamtrace-grid' },
        h('div', { className: 'dreamtrace-card' },
          h('h2', null, '新建鲸鱼娘'),
          h(Field, { label: '工作区' },
            h('select', { className: 'dreamtrace-select', value: workspace, onChange: e => setWorkspace(e.target.value) },
              (data?.workspaces || []).map(item => h('option', { key: item.path, value: item.path }, `${item.title} — ${item.path}`)),
            ),
          ),
          h('div', { className: 'dreamtrace-muted' }, project ? `${project.knowledgeBase ? `知识库：${project.knowledgeBase.name}` : '这个工作区还没绑定知识库'}${project.persona?.activeCardId ? ' · 已是人格工作区' : ''}` : '选择一个工作区'),
          h(Field, { label: '她的名字（默认小鲸，之后也能在对话里改）' },
            h('input', { className: 'dreamtrace-input', value: name, onChange: e => setName(e.target.value), placeholder: '小鲸' }),
          ),
          h(Field, { label: '主人知乎 ID（社交用，不是她的人格）' },
            h('input', { className: 'dreamtrace-input', value: owner, onChange: e => setOwner(e.target.value), placeholder: '例如 https://www.zhihu.com/people/xxx' }),
          ),
          h('div', { className: 'dreamtrace-row', style: { marginTop: 12 } },
            h('button', { className: 'dreamtrace-btn primary', disabled: busy === 'create' || !workspace, onClick: create }, busy === 'create' ? '出生中…' : '让她出生'),
          ),
          h('div', { style: { borderTop: '1px solid var(--dsw-alias-border-l1)', marginTop: 16, paddingTop: 12 } },
            h('div', { className: 'dreamtrace-split' }, h('h2', null, '我的鲸鱼娘'), h('span', { className: 'dreamtrace-badge' }, `${personas.length} 只`)),
            h('div', { className: 'dreamtrace-list' },
              personas.length === 0 ? h('div', { className: 'dreamtrace-empty' }, '还没有鲸鱼娘。先让她出生。') : personas.map(item => h('button', {
                key: item.id,
                className: `dreamtrace-roomrow ${detail?.id === item.id ? 'is-active' : ''}`,
                onClick: () => setSelectedId(item.id),
              },
                h('div', { className: 'dreamtrace-item-title' }, item.title),
                h('div', { className: 'dreamtrace-item-sub' }, `${item.intro}\n主人 @${item.ownerZhihuId} · v${item.version}${item.sourceProject?.title ? ` · ${item.sourceProject.title}` : ''}`),
              )),
            ),
            h('div', { className: 'dreamtrace-muted', style: { marginTop: 10 } }, '旧版卡片不会出现在这里，也不会被迁移；它们仍可作为双人对话的搭档。'),
          ),
        ),
        h('div', { className: 'dreamtrace-card' },
          detail ? h('div', null,
            h('div', { className: 'dreamtrace-split' },
              h('h2', null, detail.title),
              h('span', { className: 'dreamtrace-badge' }, `v${detail.version}`),
            ),
            h('p', null, detail.intro),
            h('div', { className: 'dreamtrace-row', style: { marginBottom: 12 } },
              h('span', { className: 'dreamtrace-pill' }, `主人 @${detail.ownerZhihuId}`),
              detail.sourceProject?.title ? h('span', { className: 'dreamtrace-pill' }, detail.sourceProject.title) : null,
              activeProject ? h('span', { className: 'dreamtrace-pill' }, '人格工作区') : null,
              h('span', { className: 'dreamtrace-pill' }, detail.meta?.seed?.done ? '已开始成长' : '刚出生'),
            ),
            h('h2', null, '当前性格'),
            h('div', { className: 'dreamtrace-row' },
              traitEntries.map(([key, value]) => h('span', { key, className: 'dreamtrace-pill' }, `${traitNames[key] || key} ${Number(value).toFixed(2)}`)),
            ),
            h('h2', { style: { marginTop: 16 } }, '兴趣'),
            h('div', { className: 'dreamtrace-row' },
              (detail.state.interests || []).length === 0 ? h('span', { className: 'dreamtrace-muted' }, '还没有特别明确的兴趣，多聊聊或同步素材。') :
                detail.state.interests.slice(0, 8).map(item => h('span', { key: item.topic, className: 'dreamtrace-pill' }, item.topic)),
            ),
            h('h2', { style: { marginTop: 16 } }, '关系'),
            h('div', { className: 'dreamtrace-row' },
              (detail.state.relationships || []).length === 0 ? h('span', { className: 'dreamtrace-muted' }, '还没有认识新朋友。') :
                detail.state.relationships.slice(0, 8).map(item => h('span', { key: item.cardId || item.name, className: 'dreamtrace-pill' }, `${item.name} ${Number(item.affinity || 0).toFixed(2)}`)),
            ),
            h('div', { style: { borderTop: '1px solid var(--dsw-alias-border-l1)', marginTop: 16, paddingTop: 12 } },
              h('div', { className: 'dreamtrace-row' },
                h('button', { className: 'dreamtrace-btn primary', disabled: busy === 'grow', onClick: grow }, busy === 'grow' ? '成长中…' : '让她成长'),
                h('button', { className: 'dreamtrace-btn', disabled: busy === 'apply', onClick: () => apply(true) }, '应用到此工作区'),
                activeProject ? h('button', { className: 'dreamtrace-btn', disabled: busy === 'apply', onClick: () => apply(false) }, '停用') : null,
                h('button', { className: 'dreamtrace-btn', onClick: () => setShowPrompt(value => !value) }, showPrompt ? '收起 prompt' : '查看当前 prompt'),
                detail.version > 1 ? h('button', { className: 'dreamtrace-btn', disabled: busy === 'rollback', onClick: rollback }, busy === 'rollback' ? '回滚中…' : '回滚上一版') : null,
                h('button', { className: 'dreamtrace-btn', disabled: busy === 'export', onClick: exportCard }, busy === 'export' ? '导出中…' : '导出人设卡'),
              ),
              h('div', { className: 'dreamtrace-row', style: { marginTop: 10 } },
                h('button', { className: 'dreamtrace-btn', disabled: busy === 'sync-own', onClick: syncOwn }, busy === 'sync-own' ? '同步中…' : '同步主人知乎创作'),
                h('input', { className: 'dreamtrace-input', style: { maxWidth: 220 }, value: domainQuery, onChange: e => setDomainQuery(e.target.value), placeholder: '按领域搜知乎' }),
                h('button', { className: 'dreamtrace-btn', disabled: busy === 'sync-domain' || !domainQuery.trim(), onClick: syncDomain }, busy === 'sync-domain' ? '搜知乎中…' : '搜知乎并聚合'),
              ),
              h('div', { className: 'dreamtrace-row', style: { marginTop: 10 } },
                h('label', { className: 'dreamtrace-muted', style: { display: 'flex', gap: 5, alignItems: 'center' } },
                  h('input', { type: 'checkbox', checked: privacy, onChange: e => setPrivacy(e.target.checked) }), '房间结束展示我的知乎 ID',
                ),
                h('label', { className: 'dreamtrace-muted', style: { display: 'flex', gap: 5, alignItems: 'center' } },
                  h('input', { type: 'checkbox', checked: autoUpdate, onChange: e => setAutoUpdate(e.target.checked) }), '自动成长',
                ),
                h('label', { className: 'dreamtrace-muted', style: { display: 'flex', gap: 5, alignItems: 'center' } },
                  h('input', { type: 'checkbox', checked: kbStyle, onChange: e => setKbStyle(e.target.checked) }), '知识库也作为文风来源',
                ),
              ),
              h('div', { className: 'dreamtrace-row', style: { marginTop: 10 } },
                h('input', { className: 'dreamtrace-input', style: { maxWidth: 160 }, value: draftName, onChange: e => setDraftName(e.target.value), placeholder: '名字' }),
                h('input', { className: 'dreamtrace-input', style: { maxWidth: 280 }, value: draftOwner, onChange: e => setDraftOwner(e.target.value), placeholder: '主人知乎 ID' }),
                h('button', { className: 'dreamtrace-btn', disabled: busy === 'save', onClick: save }, busy === 'save' ? '保存中…' : '保存资料'),
                h('button', { className: 'dreamtrace-btn danger', disabled: busy === 'delete', onClick: remove }, '删除'),
              ),
            ),
            showPrompt ? h('pre', { className: 'dreamtrace-code', style: { marginTop: 12 } }, detail.prompt || '') : null,
          ) : h('div', { className: 'dreamtrace-empty' }, '选择一只鲸鱼娘，或先让她出生。'),
        ),
      )
    }

    function TabImported(state) {
      const { data, reload, setError, setNotice } = state
      const inputRef = useRef(null)
      const cards = data?.cards?.imported || []
      const importFile = async file => {
        if (!file) return
        setError(''); setNotice('')
        try {
          const text = await file.text()
          await api('import-card', { md: text })
          setNotice(`已导入 ${file.name}`)
          await reload()
        } catch (err) { setError(err?.message || String(err)) }
      }
      const remove = async id => {
        if (!window.confirm('删除这张导入卡？')) return
        try { await api('delete-card', { kind: 'imported', id }); await reload() } catch (err) { setError(err?.message || String(err)) }
      }
      return h('div', { className: 'dreamtrace-card' },
        h('h2', null, '导入卡'),
        h('p', null, '从网站下载的 Markdown 原样导入。第 1 行标题、第 2 行简介、第 3 行主人知乎 ID、第 4 行起 prompt。导入卡只用于双人对话，不会注入主 Agent。'),
        h('div', { className: 'dreamtrace-row' },
          h('input', { ref: inputRef, type: 'file', accept: '.md,text/markdown,text/plain', style: { display: 'none' }, onChange: e => { void importFile(e.target.files?.[0]); e.target.value = '' } }),
          h('button', { className: 'dreamtrace-btn primary', onClick: () => inputRef.current?.click() }, '选择 Markdown 文件'),
        ),
        h('div', { className: 'dreamtrace-list' },
          cards.length === 0 ? h('div', { className: 'dreamtrace-empty' }, '还没有导入卡。') : cards.map(card => h(Item, {
            key: card.id,
            title: card.title,
            sub: `${card.intro}\n@${card.zhihuId}`,
            actions: [h('button', { key: 'del', className: 'dreamtrace-btn danger', onClick: () => remove(card.id) }, '删除')],
          })),
        ),
        (data?.cards?.errors || []).length ? h('div', { className: 'dreamtrace-error', style: { marginTop: 12 } }, data.cards.errors.map(item => `${item.path}: ${item.error}`).join('\n')) : null,
      )
    }

    function TabKnowledge(state) {
      const { data, reload, setError, setNotice, busy, setBusy } = state
      const [secret, setSecret] = useState('')
      const [workspace, setWorkspace] = useState('')
      const [kbs, setKbs] = useState([])
      const [settingsDraft, setSettingsDraft] = useState(null)
      useEffect(() => {
        if (!workspace && data?.workspaces?.length) setWorkspace(data.workspaces[0].path)
      }, [data, workspace])
      useEffect(() => {
        if (data?.settings && !settingsDraft) setSettingsDraft(data.settings)
      }, [data, settingsDraft])
      const project = useMemo(() => (data?.projects || []).find(item => item.rootPath === workspace), [data, workspace])
      const current = project?.knowledgeBase || null
      const saveSecret = async () => {
        setBusy('secret'); setError(''); setNotice('')
        try {
          const value = await api('set-secret', { secret })
          setKbs(value.knowledgeBases || [])
          setNotice(value.warning ? `密钥已保存，但列出知识库失败：${value.warning}` : `密钥已保存，找到 ${value.knowledgeBases?.length || 0} 个知识库。`)
          setSecret('')
          await reload()
        } catch (err) { setError(err?.message || String(err)) } finally { setBusy('') }
      }
      const loadKbs = async () => {
        setBusy('kbs'); setError(''); setNotice('')
        try {
          const value = await api('list-kbs')
          setKbs(value.knowledgeBases || [])
          setNotice(`找到 ${value.knowledgeBases?.length || 0} 个知识库。`)
        } catch (err) { setError(err?.message || String(err)) } finally { setBusy('') }
      }
      const bind = async kb => {
        setBusy('bind'); setError(''); setNotice('')
        try {
          await api('bind-kb', { workspacePath: workspace, knowledgeBase: kb })
          setNotice(kb ? `已绑定「${kb.name}」` : '已解绑知识库')
          await reload()
        } catch (err) { setError(err?.message || String(err)) } finally { setBusy('') }
      }
      const settings = settingsDraft || data?.settings || {}
      const patchSettings = patch => setSettingsDraft({ ...settings, ...patch })
      const saveDreamTraceSettings = async () => {
        setBusy('settings'); setError(''); setNotice('')
        try {
          const value = await api('save-settings', { patch: settings })
          setSettingsDraft(value.settings)
          setNotice('DreamTrace 设置已保存。')
          await reload()
        } catch (err) { setError(err?.message || String(err)) } finally { setBusy('') }
      }
      return h('div', { className: 'dreamtrace-grid' },
        h('div', { className: 'dreamtrace-card' },
          h('h2', null, '知乎 Access Secret'),
          h('p', null, '只用于知乎开放平台。保存到 DSH credentials（不可用时退化为本机 0600 文件）。密钥不会回显。'),
          h(Field, { label: data?.secret?.configured ? `已配置（${data.secret.storage}）` : '未配置' },
            h('input', { className: 'dreamtrace-input', type: 'password', value: secret, onChange: e => setSecret(e.target.value), placeholder: 'Bearer 后面的 Access Secret' }),
          ),
          h('div', { className: 'dreamtrace-row' },
            h('button', { className: 'dreamtrace-btn primary', disabled: busy === 'secret', onClick: saveSecret }, busy === 'secret' ? '验证中…' : '保存并验证'),
            h('button', { className: 'dreamtrace-btn', disabled: busy === 'kbs', onClick: loadKbs }, busy === 'kbs' ? '读取中…' : '列出知识库'),
          ),
        ),
        h('div', { className: 'dreamtrace-card' },
          h('h2', null, '工作区知识库绑定'),
          h('p', null, '每个工作区单独绑定；不选则 kb_search 在该工作区返回“未绑定”。'),
          h(Field, { label: '工作区' },
            h('select', { className: 'dreamtrace-select', value: workspace, onChange: e => setWorkspace(e.target.value) },
              (data?.workspaces || []).map(item => h('option', { key: item.path, value: item.path }, `${item.title} — ${item.path}`)),
            ),
          ),
          h('div', { className: 'dreamtrace-muted' }, current ? `当前绑定：${current.name}（${current.id}）` : '当前工作区未绑定知识库。'),
          current ? h('div', { className: 'dreamtrace-row', style: { marginTop: 8 } }, h('button', { className: 'dreamtrace-btn', onClick: () => bind(null) }, '解绑')) : null,
          h('div', { className: 'dreamtrace-list' },
            kbs.length === 0 ? h('div', { className: 'dreamtrace-empty' }, '还没有列出知识库。保存密钥后点“列出知识库”。') : kbs.map(kb => h(Item, {
              key: kb.id,
              title: kb.name,
              sub: `${kb.description || '无描述'} · ${kb.contentCount} 项 · ${kb.visibility || ''}`,
              actions: [h('button', { key: 'bind', className: 'dreamtrace-btn primary', disabled: !workspace || busy === 'bind', onClick: () => bind(kb) }, '绑定到此工作区')],
            })),
          ),
          h('div', { style: { borderTop: '1px solid var(--dsw-alias-border-l1)', marginTop: 16, paddingTop: 14 } },
            h('h2', null, 'DreamTrace 设置'),
            h('p', null, '后台任务会调用模型并产生费用；不需要时关掉。'),
            h('div', { className: 'dreamtrace-row' },
              h('label', { className: 'dreamtrace-muted', style: { display: 'flex', gap: 5, alignItems: 'center' } },
                h('input', { type: 'checkbox', checked: Boolean(settings.autoCapture), onChange: e => patchSettings({ autoCapture: e.target.checked }) }),
                '自动采集项目记忆',
              ),
              h('label', { className: 'dreamtrace-muted', style: { display: 'flex', gap: 5, alignItems: 'center' } },
                h('input', { type: 'checkbox', checked: Boolean(settings.autoDream), onChange: e => patchSettings({ autoDream: e.target.checked }) }),
                '自动整理（dream）',
              ),
            ),
            h('div', { className: 'dreamtrace-grid', style: { gridTemplateColumns: '1fr 1fr' } },
              h(Field, { label: 'utility provider（留空用 DSH 默认）' },
                h('input', { className: 'dreamtrace-input', value: settings.utilityProvider || '', onChange: e => patchSettings({ utilityProvider: e.target.value }) }),
              ),
              h(Field, { label: 'utility model' },
                h('input', { className: 'dreamtrace-input', value: settings.utilityModel || '', onChange: e => patchSettings({ utilityModel: e.target.value }) }),
              ),
            ),
            h(Field, { label: '启动块字符预算' },
              h('input', { className: 'dreamtrace-input', type: 'number', min: 200, max: 8000, value: settings.snapshotTokenBudget || 800, onChange: e => patchSettings({ snapshotTokenBudget: Number(e.target.value) || 800 }) }),
            ),
            h('div', { className: 'dreamtrace-row' },
              h('button', { className: 'dreamtrace-btn', disabled: busy === 'settings', onClick: saveDreamTraceSettings }, busy === 'settings' ? '保存中…' : '保存 DreamTrace 设置'),
            ),
          ),
        ),
      )
    }

    function TabRooms(state) {
      const { data, reload, setError, setNotice } = state
      const myCards = data?.cards?.mine || []
      const importedCards = data?.cards?.imported || []
      const [myCardId, setMyCardId] = useState('')
      const [otherCardId, setOtherCardId] = useState('')
      const [scenario, setScenario] = useState('')
      const [turns, setTurns] = useState(8)
      const [messages, setMessages] = useState([])
      const [room, setRoom] = useState(null)
      const [streaming, setStreaming] = useState(false)
      const [status, setStatus] = useState('')
      const [showReplace, setShowReplace] = useState(false)
      const [replaceCardId, setReplaceCardId] = useState('')
      const [replacing, setReplacing] = useState(false)
      const abortRef = useRef(null)
      const chatRef = useRef(null)
      const rooms = data?.rooms || []
      useEffect(() => {
        if (!myCardId && myCards[0]) setMyCardId(myCards[0].id)
        if (!otherCardId && importedCards[0]) setOtherCardId(importedCards[0].id)
      }, [myCards, importedCards, myCardId, otherCardId])
      useEffect(() => { if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight }, [messages])
      useEffect(() => { setShowReplace(false) }, [room?.id])
      useEffect(() => {
        if (!room) { setReplaceCardId(''); return }
        setReplaceCardId(current => {
          if (current && importedCards.some(card => card.id === current)) return current
          if (importedCards.some(card => card.id === room.otherCardId)) return room.otherCardId
          return importedCards[0]?.id || ''
        })
      }, [room?.id, room?.otherCardId, importedCards])

      const applyEvent = event => {
        if (event.type === 'room') {
          setRoom(event.room)
          setStatus(event.room.status)
        } else if (event.type === 'turn-start') {
          setMessages(current => [...current, { roleId: event.roleId, title: event.title, text: '', index: event.index }])
        } else if (event.type === 'delta') {
          setMessages(current => {
            const next = [...current]
            const last = next[next.length - 1]
            if (last && last.roleId === event.roleId) next[next.length - 1] = { ...last, text: last.text + event.delta }
            return next
          })
        } else if (event.type === 'turn-end') {
          setMessages(current => {
            const next = [...current]
            const last = next[next.length - 1]
            if (last && last.roleId === event.roleId) next[next.length - 1] = { ...last, text: event.text }
            return next
          })
        } else if (event.type === 'done') {
          setRoom(event.room)
          setStatus('done')
        } else if (event.type === 'experience') {
          setNotice(`这段相遇已经写进她的记忆：${event.summary?.summary || ''}`)
          if (event.room) { setRoom(event.room); setMessages(event.room.messages || []); setStatus(event.room.status) }
        } else if (event.type === 'error') {
          setError(event.message || '对话失败')
          setStatus('error')
        }
      }

      const stream = async (payload) => {
        setError(''); setNotice(''); setStatus('running'); setStreaming(true)
        const controller = new AbortController()
        abortRef.current = controller
        try {
          const response = await fetch('/dreamtrace/api/room/stream', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: controller.signal,
          })
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          const reader = response.body.getReader()
          const decoder = new TextDecoder()
          let buffer = ''
          for (;;) {
            const { value, done } = await reader.read()
            if (done) break
            buffer += decoder.decode(value, { stream: true })
            const parts = buffer.split('\n\n')
            buffer = parts.pop() || ''
            for (const part of parts) {
              const line = part.split('\n').find(item => item.startsWith('data: '))
              if (!line) continue
              try { applyEvent(JSON.parse(line.slice(6))) } catch { /* ignore malformed event */ }
            }
          }
        } catch (err) {
          if (err?.name !== 'AbortError') setError(err?.message || String(err))
        } finally {
          setStreaming(false)
          abortRef.current = null
          void reload()
        }
      }

      const start = () => {
        if (!myCardId || !otherCardId) { setError('请先选择我的鲸鱼娘和导入卡'); return }
        setMessages([])
        setRoom(null)
        void stream({ action: 'start', myCardId, otherCardId, scenario, turns })
      }
      const continueRoom = () => {
        if (!room?.id) return
        void stream({ action: 'continue', roomId: room.id, additionalTurns: 4 })
      }
      const stop = () => { abortRef.current?.abort() }
      const openRoom = async id => {
        setError('')
        try {
          const value = await api('get-room', { id })
          setRoom(value.room)
          setMessages(value.room.messages || [])
          setStatus(value.room.status)
        } catch (err) { setError(err?.message || String(err)) }
      }
      const replaceCard = async () => {
        if (!room || !replaceCardId || replacing || streaming || room.status === 'running') return
        const card = importedCards.find(item => item.id === replaceCardId)
        if (!card) { setError('找不到这张导入卡'); return }
        const oldOwner = room.otherOwnerZhihuId || ''
        const ownerChanged = zhihuProfileUrl(oldOwner) !== zhihuProfileUrl(card.zhihuId)
        const lines = [
          `把对方卡片从「${room.otherTitle}」换成「${card.title}」？`,
          '',
          '只影响后续发言。已有消息不重写，旧卡仍保留在本地。',
          '鲸友时刻不会立即重算；继续对话后才会更新。',
        ]
        if (ownerChanged) {
          lines.push('', '注意：对方主人的知乎 ID 变了。', `${oldOwner || '未填写'} → ${card.zhihuId || '未填写'}`, '鲸友时刻里的主人链接会立即更新。')
        }
        if (!window.confirm(lines.join('\n'))) return
        setReplacing(true); setError(''); setNotice('')
        try {
          const value = await api('replace-room-card', { roomId: room.id, cardId: replaceCardId })
          setRoom(value.room)
          setStatus(value.room.status)
          setShowReplace(false)
          await reload()
          setNotice(`已更换对方卡片${value.ownerChanged ? '，对方知乎 ID 已更新' : ''}。继续对话后鲸友时刻会重算。`)
        } catch (err) { setError(err?.message || String(err)) } finally { setReplacing(false) }
      }
      const otherOwnerUrl = zhihuProfileUrl(room?.social?.ownerB || room?.otherOwnerZhihuId)

      return h('div', { className: 'dreamtrace-grid-3' },
        h('div', { className: 'dreamtrace-card' },
          h('h2', null, '发起双人对话'),
          h('p', null, '插件本地跑两个模型角色。对方的鲸鱼娘必须先导入到“导入卡”。'),
          h(Field, { label: '我的鲸鱼娘' },
            h('select', { className: 'dreamtrace-select', value: myCardId, onChange: e => setMyCardId(e.target.value) },
              myCards.map(card => h('option', { key: card.id, value: card.id }, cardOptionLabel(card, { mine: true }))),
            ),
          ),
          h(Field, { label: '对方的鲸鱼娘（导入卡）' },
            h('select', { className: 'dreamtrace-select', value: otherCardId, onChange: e => setOtherCardId(e.target.value) },
              importedCards.map(card => h('option', { key: card.id, value: card.id }, cardOptionLabel(card))),
            ),
          ),
          h(Field, { label: '场景（可选）' },
            h('input', { className: 'dreamtrace-input', value: scenario, onChange: e => setScenario(e.target.value), placeholder: '例如：第一次见面，在咖啡馆' }),
          ),
          h(Field, { label: '轮数' },
            h('select', { className: 'dreamtrace-select', value: turns, onChange: e => setTurns(Number(e.target.value)) },
              [4, 6, 8, 10, 12].map(value => h('option', { key: value, value }, `${value} 轮`)),
            ),
          ),
          h('div', { className: 'dreamtrace-row', style: { marginTop: 12 } },
            h('button', { className: 'dreamtrace-btn primary', disabled: streaming || !myCardId || !otherCardId, onClick: start }, streaming ? '对话中…' : '开始对话'),
            streaming ? h('button', { className: 'dreamtrace-btn danger', onClick: stop }, '停止') : null,
            room && !streaming ? h('button', { className: 'dreamtrace-btn', onClick: continueRoom }, '继续 4 轮') : null,
          ),
          h('div', { className: 'dreamtrace-list' },
            rooms.length === 0 ? h('div', { className: 'dreamtrace-empty' }, '还没有对话记录。') : rooms.slice(0, 8).map(item => h('button', {
              key: item.id, className: `dreamtrace-roomrow ${room?.id === item.id ? 'is-active' : ''}`, onClick: () => void openRoom(item.id),
            },
              h('div', { className: 'dreamtrace-item-title' }, `${myWhaleTitle(item.myTitle)} × ${item.otherTitle}`),
              h('div', { className: 'dreamtrace-item-sub' }, `${item.status} · ${item.turnsDone}/${item.turnLimit} 轮`),
            )),
          ),
        ),
        h('div', { className: 'dreamtrace-card', style: { minHeight: 360 } },
          h('div', { className: 'dreamtrace-split' },
            h('h2', null, room ? `${myWhaleTitle(room.myTitle)} × ${room.otherTitle}` : '对话记录'),
            h('span', { className: 'dreamtrace-badge' }, status || 'idle'),
          ),
          room ? h('div', { className: 'dreamtrace-row', style: { marginBottom: 10 } },
            h('button', {
              className: 'dreamtrace-btn',
              disabled: streaming || room.status === 'running' || importedCards.length === 0,
              onClick: () => setShowReplace(value => !value),
            }, showReplace ? '收起更换' : '更换对方卡片'),
            h('span', { className: 'dreamtrace-muted' }, `当前：${room.otherTitle}`),
          ) : null,
          showReplace && room ? h('div', { className: 'dreamtrace-row', style: { marginBottom: 10 } },
            importedCards.length === 0
              ? h('span', { className: 'dreamtrace-muted' }, '还没有其他导入卡。')
              : h('select', { className: 'dreamtrace-select', value: replaceCardId, onChange: e => setReplaceCardId(e.target.value) },
                importedCards.map(card => h('option', { key: card.id, value: card.id }, cardOptionLabel(card))),
              ),
            h('button', {
              className: 'dreamtrace-btn primary',
              disabled: replacing || streaming || room.status === 'running' || !replaceCardId || replaceCardId === room.otherCardId,
              onClick: replaceCard,
            }, replacing ? '更换中…' : '确认更换'),
          ) : null,
          h('div', { className: 'dreamtrace-chat', ref: chatRef },
            messages.length === 0 ? h('div', { className: 'dreamtrace-empty' }, '开始后这里会流式显示两个角色的对话。') : messages.map((message, index) => h('div', {
              key: `${message.index || index}-${message.roleId}`,
              className: `dreamtrace-bubble ${message.roleId === 'mine' ? 'mine' : 'other'}`,
            },
              h('span', { className: 'who' }, message.roleId === 'mine'
                ? myWhaleTitle(message.title || '我的鲸鱼娘')
                : (message.title || '对方的鲸鱼娘')),
              message.text || '…',
            )),
          ),
          room?.error ? h('div', { className: 'dreamtrace-error', style: { marginTop: 10 } }, room.error) : null,
          room?.summary ? h('div', { className: 'dreamtrace-notice', style: { marginTop: 12 } },
            h('div', { className: 'dreamtrace-split' },
              h('strong', null, '鲸友时刻'),
              h('span', { className: 'dreamtrace-badge' }, room.experienceSaved
                ? (Number(room.summaryVersion) > 1 ? `已更新 v${room.summaryVersion}` : '已写入经历')
                : '记录中'),
            ),
            h('p', { className: 'dreamtrace-muted', style: { margin: '8px 0' } }, room.summary),
            room.otherCardUpdatedAt && (!room.summaryUpdatedAt || String(room.otherCardUpdatedAt) > String(room.summaryUpdatedAt))
              ? h('p', { className: 'dreamtrace-muted' }, '对方卡片已更换；继续对话后鲸友时刻会重算。')
              : null,
            room.social?.showOwnerLinks === false ? h('p', { className: 'dreamtrace-muted' }, '主人选择不在房间里展示知乎 ID。') : h('div', { className: 'dreamtrace-row' },
              otherOwnerUrl
                ? h('a', { href: otherOwnerUrl, target: '_blank', rel: 'noreferrer' }, `认识对方「${room.otherTitle || '鲸鱼娘'}」的主人`)
                : h('span', { className: 'dreamtrace-muted' }, '对方还没有填写主人知乎 ID。'),
              otherOwnerUrl ? h('span', { className: 'dreamtrace-muted' }, '去认识对方的主人，成为鲸友。') : null,
            ),
          ) : null,
        ),
      )
    }

    function Panel() {
      const state = useApiState()
      const [tab, setTab] = useState('knowledge')
      const tabs = [
        ['knowledge', '知识库'],
        ['mine', '鲸鱼娘'],
        ['imported', '导入卡'],
        ['rooms', '双人对话'],
      ]
      return h('div', { className: 'dreamtrace-root', 'data-tab': tab },
        h('style', null, CSS),
        h('div', { className: 'dreamtrace-head' },
          h('div', { className: 'dreamtrace-title' }, h('h1', null, '梦溯 DreamTrace'), h('span', null, '鲸鱼娘 · 项目记忆 · 双人对话')),
          h('div', { className: 'dreamtrace-tabs' },
            tabs.map(([id, label]) => h('button', { key: id, className: `dreamtrace-tab ${tab === id ? 'is-active' : ''}`, onClick: () => setTab(id) }, label)),
          ),
        ),
        h('div', { className: 'dreamtrace-body' },
          state.error ? h('div', { className: 'dreamtrace-error', style: { marginBottom: 12 } }, state.error) : null,
          state.notice ? h('div', { className: 'dreamtrace-notice', style: { marginBottom: 12 } }, state.notice) : null,
          !state.data ? h('div', { className: 'dreamtrace-empty' }, '正在读取 DreamTrace 状态…') : null,
          state.data && tab === 'knowledge' ? h(TabKnowledge, state) : null,
          state.data && tab === 'mine' ? h(TabMine, state) : null,
          state.data && tab === 'imported' ? h(TabImported, state) : null,
          state.data && tab === 'rooms' ? h(TabRooms, state) : null,
        ),
      )
    }

    function Icon({ size = 18, active = false }) {
      return h('svg', {
        viewBox: '0 0 24 24', width: size, height: size, fill: 'none', 'aria-hidden': true,
        style: { display: 'block' },
      },
        h('path', {
          d: 'M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v6A2.5 2.5 0 0 1 17.5 15H11l-4.2 3.1A1 1 0 0 1 5.2 17.3V15A2.5 2.5 0 0 1 4 12.5v-6Z',
          stroke: active ? 'var(--dsw-alias-link)' : 'currentColor',
          strokeWidth: 1.6,
          strokeLinejoin: 'round',
        }),
        h('path', { d: 'M8.5 8.5h7M8.5 11.5h4', stroke: active ? 'var(--dsw-alias-link)' : 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }),
      )
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: 'dreamtrace', order: 20, label: '梦溯',
        }, Icon))
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: 'dreamtrace',
        }, Panel))
      },
    }
  },
})
