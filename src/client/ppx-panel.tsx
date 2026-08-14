/**
 * The ppx panel, mounted in the composer overlay slot (above the input) and
 * opened by `/ppx-context` (context form) or `/ppx-paper` (paper search).
 * Paper search happens in this panel's own input, so multi-word queries work;
 * picking a result inserts the paper id into the composer.
 */

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactElement,
} from 'react'
import { Button, IconCloseOutline16, IconSearchOutline16, IconSettingsOutline16 } from '@deepseek-ai/dsh-client-ui-primitives'
import { getContext, setContext, searchPapers } from './ppx/api.ts'
import type { PaperSummary } from './ppx/api.ts'
import { closePanel, getPanelState, subscribePanel } from './panel-store.ts'

type Translate = (key: string) => string

export interface PpxPanelProps {
  t: Translate
  insertText: (text: string) => boolean
}

const cardStyle: CSSProperties = {
  // Same bottom-anchored positioning as the trigger menu (MenuView), so the
  // panel floats ABOVE the composer instead of flowing below it.
  position: 'absolute',
  bottom: 'calc(100% + 4px)',
  left: 0,
  zIndex: 100,
  minWidth: 'min(260px, 100%)',
  maxWidth: 'min(537px, 100%)',
  maxHeight: 320,
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  border: '1px solid var(--dsw-alias-border-inverted, rgba(128, 128, 128, 0.4))',
  borderRadius: 12,
  background: 'var(--dsw-specific-menu, #1e1e2e)',
  color: 'var(--dsw-alias-label-primary, #e5e7eb)',
  boxShadow: 'var(--dsw-shadow-lv3, 0 2px 8px rgba(0, 0, 0, 0.18))',
  fontFamily: 'system-ui, sans-serif',
  fontSize: 14,
}

const headerStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '10px 12px',
  borderBottom: '1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.35))',
}

const bodyStyle: CSSProperties = {
  padding: '12px',
  display: 'grid',
  gap: 10,
  alignContent: 'start',
  minHeight: 0,
  overflowY: 'auto',
}

const labelStyle: CSSProperties = {
  display: 'block',
  marginBottom: 4,
  fontSize: 12,
  color: 'var(--dsw-alias-label-tertiary, rgba(229, 231, 235, 0.7))',
}

const inputStyle: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  height: 32,
  padding: '0 8px',
  borderRadius: 8,
  border: '1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.5))',
  background: 'var(--dsw-alias-bg-layer-1, rgba(0, 0, 0, 0.25))',
  color: 'var(--dsw-alias-label-primary, inherit)',
  fontSize: 14,
  lineHeight: '22px',
  outline: 'none',
}

const mutedStyle: CSSProperties = {
  fontSize: 12,
  color: 'var(--dsw-alias-label-secondary, rgba(229, 231, 235, 0.8))',
}

const resultStyle: CSSProperties = {
  display: 'block',
  width: '100%',
  textAlign: 'left',
  padding: '8px',
  borderRadius: 8,
  border: 'none',
  background: 'transparent',
  color: 'inherit',
  cursor: 'pointer',
  fontFamily: 'inherit',
}

function deriveFrontendUrl(baseUrl: string): string {
  return baseUrl.replace(/\/api\/v1\/?$/, '').replace(/\/+$/, '')
}

function formatMeta(paper: PaperSummary): string {
  const parts: string[] = []
  const authors = paper.authors.filter(Boolean)
  if (authors.length > 0) {
    const head = authors.slice(0, 3).join(', ')
    parts.push(authors.length > 3 ? `${head} 等` : head)
  }
  if (paper.year != null) parts.push(String(paper.year))
  return parts.join(' · ')
}

function ContextForm({ t }: { t: Translate }): ReactElement {
  const [baseUrl, setBaseUrl] = useState('')
  const [projectId, setProjectId] = useState('')
  const [globalWrite, setGlobalWrite] = useState(true)
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    getContext().then(
      (ctx) => {
        if (cancelled) return
        setBaseUrl(ctx.baseUrl)
        setProjectId(ctx.projectId)
      },
      (err: unknown) => {
        if (cancelled) return
        setStatus(err instanceof Error ? err.message : String(err))
      },
    )
    return () => { cancelled = true }
  }, [])

  const save = async (): Promise<void> => {
    setSaving(true)
    setStatus('')
    try {
      const ctx = await setContext({ baseUrl, projectId, global: globalWrite })
      setBaseUrl(ctx.baseUrl)
      setProjectId(ctx.projectId)
      setStatus(t('panel.saved'))
    } catch (err) {
      setStatus(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  const projectUrl = projectId.trim() !== ''
    ? `${deriveFrontendUrl(baseUrl)}/projects/${encodeURIComponent(projectId.trim())}`
    : undefined

  return (
    <div style={bodyStyle}>
      <div>
        <label style={labelStyle}>{t('panel.baseUrl')}</label>
        <input style={inputStyle} value={baseUrl} placeholder="http://127.0.0.1:8000/api/v1" onChange={e => setBaseUrl(e.target.value)} />
      </div>
      <div>
        <label style={labelStyle}>{t('panel.projectId')}</label>
        <input style={inputStyle} value={projectId} placeholder={t('panel.projectIdPlaceholder')} onChange={e => setProjectId(e.target.value)} />
      </div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--dsw-alias-label-tertiary, inherit)' }}>
        <input type="checkbox" checked={globalWrite} onChange={e => setGlobalWrite(e.target.checked)} />
        {t('panel.globalWrite')}
      </label>
      {projectUrl ? (
        <a href={projectUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'underline', wordBreak: 'break-all', fontSize: 13 }}>
          {t('panel.openProject')}
        </a>
      ) : (
        <div style={mutedStyle}>{t('panel.noProject')}</div>
      )}
      <div>
        <Button variant="primary" size="md" onClick={save} disabled={saving}>
          {saving ? t('panel.saving') : t('panel.save')}
        </Button>
      </div>
      {status ? <div style={mutedStyle}>{status}</div> : null}
    </div>
  )
}

function SearchForm({ t, insertText }: { t: Translate; insertText: (text: string) => boolean }): ReactElement {
  const [query, setQuery] = useState('')
  const [papers, setPapers] = useState<PaperSummary[]>([])
  const [state, setState] = useState<'loading' | 'error' | 'empty' | 'ready'>('loading')

  useEffect(() => {
    let cancelled = false
    const id = setTimeout(() => {
      setState('loading')
      searchPapers(query.trim()).then(
        (res) => {
          if (cancelled) return
          setPapers(res.papers)
          setState(res.papers.length === 0 ? 'empty' : 'ready')
        },
        (err: unknown) => {
          if (cancelled) return
          setPapers([])
          setState('error')
          void err
        },
      )
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(id)
    }
  }, [query])

  const pick = (paper: PaperSummary): void => {
    insertText(paper.paper_id)
    closePanel()
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
      <div style={{ padding: '12px 12px 8px' }}>
        <input
          style={inputStyle}
          value={query}
          placeholder={t('search.placeholder')}
          autoFocus
          onChange={e => setQuery(e.target.value)}
        />
      </div>
      <div style={{ padding: '0 12px 12px', overflowY: 'auto', minHeight: 0, flex: 1 }}>
        {state === 'loading' ? <div style={mutedStyle}>{t('search.loading')}</div> : null}
        {state === 'empty' ? <div style={mutedStyle}>{t('search.noResults')}</div> : null}
        {state === 'error' ? <div style={mutedStyle}>{t('search.loading')}</div> : null}
        {papers.length > 0 ? (
          <div style={{ display: 'grid', gap: 2 }}>
            {papers.map(paper => (
              <button key={paper.paper_id} type="button" style={resultStyle} onClick={() => pick(paper)}>
                <div style={{ fontWeight: 600 }}>{paper.title}</div>
                <div style={mutedStyle}>{formatMeta(paper) || paper.paper_id}</div>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}

export function PpxPanel(props: PpxPanelProps): ReactElement | null {
  const { t, insertText } = props
  const { open, mode } = useSyncExternalStore(subscribePanel, getPanelState)

  if (!open) return null

  return (
    <div style={cardStyle}>
      <div style={headerStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {mode === 'context' ? <IconSettingsOutline16 size={16} /> : <IconSearchOutline16 size={16} />}
          <strong>{mode === 'context' ? t('panel.title') : t('cmd.paper')}</strong>
        </div>
        <Button variant="ghost" size="sm" onClick={closePanel} aria-label={t('panel.close')}>
          <IconCloseOutline16 size={16} />
        </Button>
      </div>
      {mode === 'context' ? <ContextForm t={t} /> : <SearchForm t={t} insertText={insertText} />}
    </div>
  )
}
