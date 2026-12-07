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
      .dreamtrace-item-sub { font-size: 11.5px; color: var(--dsw-alias-label-secondary); margin-top: 3px; line-height: 1.5; }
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
      const [zhihuId, setZhihuId] = useState('')
      const [zhihuIdHydrated, setZhihuIdHydrated] = useState(false)
      const [draft, setDraft] = useState('')
      const [selected, setSelected] = useState([])
      useEffect(() => {
        if (!workspace && data?.workspaces?.length) setWorkspace(data.workspaces[0].path)
      }, [data, workspace])
      useEffect(() => {
        if (zhihuIdHydrated || !data) return
        setZhihuId(String(data.settings?.zhihuId || ''))
        setZhihuIdHydrated(true)
      }, [data, zhihuIdHydrated])
      const persistZhihuId = async value => {
        const next = String(value || '').trim()
        if (next === String(data?.settings?.zhihuId || '')) return
        try {
          await api('save-settings', { patch: { zhihuId: next } })
          await reload()
        } catch {
          // 自动保存失败不阻塞生成；下次失焦或生成时会再试
        }
      }
      const project = useMemo(() => (data?.projects || []).find(item => item.rootPath === workspace), [data, workspace])
      const cards = data?.cards?.mine || []
      const generate = async () => {
        setBusy('generate'); setError(''); setNotice('')
        try {
          await persistZhihuId(zhihuId)
          const value = await api('generate-card', { workspacePath: workspace, zhihuId })
          setDraft(value.md)
          setNotice(`人设卡生成完成（${value.attempts} 次尝试）。${value.warning ? ` ${value.warning}` : ''}确认后保存到“我的卡”。`)
        } catch (err) { setError(err?.message || String(err)) } finally { setBusy('') }
      }
      const save = async () => {
        setBusy('save'); setError(''); setNotice('')
        try {
          await api('save-card', { md: draft })
          setDraft('')
          setNotice('已保存到我的卡。')
          await reload()
        } catch (err) { setError(err?.message || String(err)) } finally { setBusy('') }
      }
      const remove = async id => {
        if (!window.confirm('删除这张卡片？')) return
        try { await api('delete-card', { kind: 'mine', id }); await reload() } catch (err) { setError(err?.message || String(err)) }
      }
      const publish = async () => {
        if (!selected.length) return
        setBusy('publish'); setError(''); setNotice('')
        try {
          const value = await api('publish-cards', { ids: selected })
          setNotice(JSON.stringify(value.results, null, 2))
          setSelected([])
        } catch (err) { setError(err?.message || String(err)) } finally { setBusy('') }
      }
      return h('div', { className: 'dreamtrace-grid' },
        h('div', { className: 'dreamtrace-card' },
          h('h2', null, '生成人设卡'),
          h('p', null, '选择一个工作区，只读取该工作区的用户原话和偏好/决定记忆，生成固定四行格式的 Markdown 卡片；助手发言、系统事实和待办不会进入人设。'),
          h(Field, { label: '工作区' },
            h('select', { className: 'dreamtrace-select', value: workspace, onChange: e => setWorkspace(e.target.value) },
              (data?.workspaces || []).map(item => h('option', { key: item.path, value: item.path }, `${item.title} — ${item.path}`)),
            ),
          ),
          h(Field, { label: '你的知乎 ID 或主页链接' },
            h('input', { className: 'dreamtrace-input', value: zhihuId, onChange: e => setZhihuId(e.target.value), onBlur: e => { void persistZhihuId(e.target.value) }, placeholder: '例如 https://www.zhihu.com/people/xxx' }),
          ),
          h('div', { className: 'dreamtrace-muted', style: { marginTop: -4 } }, '会自动保存到 DreamTrace 设置，下次进入无需重填。'),
          h('div', { className: 'dreamtrace-muted' }, project ? `记忆：${project.counts?.total || 0} 条（voice ${project.counts?.voice || 0} 条 / ${project.counts?.voiceChars || 0} 字，生成需 2 条 / 80 字）${project.knowledgeBase ? ` · 知识库：${project.knowledgeBase.name}` : ''}` : '这个工作区还没有项目记忆，先生成会话记忆或绑定知识库。'),
          h('div', { className: 'dreamtrace-row', style: { marginTop: 12 } },
            h('button', { className: 'dreamtrace-btn primary', disabled: !workspace || !zhihuId || busy === 'generate', onClick: generate }, busy === 'generate' ? '生成中…' : '生成人设卡'),
          ),
        ),
        h('div', { className: 'dreamtrace-card' },
          h('div', { className: 'dreamtrace-split' }, h('h2', null, '我的卡'), h('span', { className: 'dreamtrace-badge' }, `${cards.length} 张`)),
          h('p', null, '保存后进入本地卡片库；勾选后可以上传（未配置网站 endpoint 时写入 outbox）。'),
          draft ? h('div', null,
            h(Field, { label: '生成结果（可编辑后保存）' },
              h('textarea', { className: 'dreamtrace-textarea', value: draft, onChange: e => setDraft(e.target.value) }),
            ),
            h('div', { className: 'dreamtrace-row' },
              h('button', { className: 'dreamtrace-btn primary', disabled: busy === 'save', onClick: save }, busy === 'save' ? '保存中…' : '保存到我的卡'),
              h('button', { className: 'dreamtrace-btn', onClick: () => setDraft('') }, '放弃'),
            ),
          ) : null,
          h('div', { className: 'dreamtrace-list' },
            cards.length === 0 ? h('div', { className: 'dreamtrace-empty' }, '还没有自己的卡片。') : cards.map(card => h(Item, {
              key: card.id,
              title: card.title,
              sub: `${card.intro}\n@${card.zhihuId}`,
              actions: [
                h('label', { key: 'pick', className: 'dreamtrace-muted', style: { display: 'flex', gap: 4, alignItems: 'center' } },
                  h('input', {
                    type: 'checkbox', checked: selected.includes(card.id),
                    onChange: e => setSelected(current => e.target.checked ? [...current, card.id] : current.filter(id => id !== card.id)),
                  }), '上传',
                ),
                h('button', { key: 'del', className: 'dreamtrace-btn danger', onClick: () => remove(card.id) }, '删除'),
              ],
            })),
          ),
          cards.length ? h('div', { className: 'dreamtrace-row', style: { marginTop: 12 } },
            h('button', { className: 'dreamtrace-btn', disabled: !selected.length || busy === 'publish', onClick: publish }, busy === 'publish' ? '上传中…' : `上传选中的 ${selected.length} 张`),
          ) : null,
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
        h('p', null, '从网站下载的 Markdown 原样导入。第 1 行标题、第 2 行简介、第 3 行知乎 ID、第 4 行起 prompt。导入卡只用于双人对话，不会注入主 Agent。'),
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
      const abortRef = useRef(null)
      const chatRef = useRef(null)
      const rooms = data?.rooms || []
      useEffect(() => {
        if (!myCardId && myCards[0]) setMyCardId(myCards[0].id)
        if (!otherCardId && importedCards[0]) setOtherCardId(importedCards[0].id)
      }, [myCards, importedCards, myCardId, otherCardId])
      useEffect(() => { if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight }, [messages])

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
        if (!myCardId || !otherCardId) { setError('请先选择我的卡和导入卡'); return }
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

      return h('div', { className: 'dreamtrace-grid-3' },
        h('div', { className: 'dreamtrace-card' },
          h('h2', null, '发起双人对话'),
          h('p', null, '插件本地跑两个模型角色。对方卡必须先导入到“导入卡”。'),
          h(Field, { label: '我的卡' },
            h('select', { className: 'dreamtrace-select', value: myCardId, onChange: e => setMyCardId(e.target.value) },
              myCards.map(card => h('option', { key: card.id, value: card.id }, `${card.title} — @${card.zhihuId}`)),
            ),
          ),
          h(Field, { label: '对方卡（导入卡）' },
            h('select', { className: 'dreamtrace-select', value: otherCardId, onChange: e => setOtherCardId(e.target.value) },
              importedCards.map(card => h('option', { key: card.id, value: card.id }, `${card.title} — @${card.zhihuId}`)),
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
              h('div', { className: 'dreamtrace-item-title' }, `${item.myTitle} × ${item.otherTitle}`),
              h('div', { className: 'dreamtrace-item-sub' }, `${item.status} · ${item.turnsDone}/${item.turnLimit} 轮`),
            )),
          ),
        ),
        h('div', { className: 'dreamtrace-card', style: { minHeight: 360 } },
          h('div', { className: 'dreamtrace-split' },
            h('h2', null, room ? `${room.myTitle} × ${room.otherTitle}` : '对话记录'),
            h('span', { className: 'dreamtrace-badge' }, status || 'idle'),
          ),
          h('div', { className: 'dreamtrace-chat', ref: chatRef },
            messages.length === 0 ? h('div', { className: 'dreamtrace-empty' }, '开始后这里会流式显示两个角色的对话。') : messages.map((message, index) => h('div', {
              key: `${message.index || index}-${message.roleId}`,
              className: `dreamtrace-bubble ${message.roleId === 'mine' ? 'mine' : 'other'}`,
            },
              h('span', { className: 'who' }, `${message.title || (message.roleId === 'mine' ? '我的卡' : '对方卡')}`),
              message.text || '…',
            )),
          ),
          room?.error ? h('div', { className: 'dreamtrace-error', style: { marginTop: 10 } }, room.error) : null,
        ),
      )
    }

    function Panel() {
      const state = useApiState()
      const [tab, setTab] = useState('knowledge')
      const tabs = [
        ['knowledge', '知识库'],
        ['mine', '我的卡'],
        ['imported', '导入卡'],
        ['rooms', '双人对话'],
      ]
      return h('div', { className: 'dreamtrace-root', 'data-tab': tab },
        h('style', null, CSS),
        h('div', { className: 'dreamtrace-head' },
          h('div', { className: 'dreamtrace-title' }, h('h1', null, '梦溯 DreamTrace'), h('span', null, '项目记忆 · 人设卡 · 双人对话')),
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
