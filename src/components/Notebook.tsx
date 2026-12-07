import { Fragment, useState, type ReactNode } from 'react'
import { ChevronDown, ChevronRight, Copy, Check, Database, ExternalLink, Sparkles, Terminal } from 'lucide-react'
import type { Cell, Source, WorkflowSpec } from '../data/workflows'
import { cx } from '../lib/format'
import { useGravity } from '../gravity/store'

const SQL_KW = /\b(SELECT|FROM|WHERE|GROUP BY|ORDER BY|JOIN|LEFT JOIN|CROSS JOIN|ON|AS|AND|OR|NOT|NULL|IS|IN|WITH|UNNEST|IF|CASE|WHEN|THEN|ELSE|END|COUNT|SUM|AVG|MIN|MAX|COALESCE|DATE|DATE_TRUNC|DATE_DIFF|DATE_ADD|INTERVAL|MONTH|WEEK|DAY|MONDAY|LOWER|DISTINCT|TRUE|FALSE|SAFE_DIVIDE|COUNTIF|GENERATE_DATE_ARRAY|LAST_DAY|CURRENT_DATE)\b/g
const PY_KW = /\b(import|from|as|def|return|if|else|for|in|not|and|or|None|True|False|print|lambda)\b/g

/** Tiny syntax highlighter: strings, keywords, numbers. */
function highlight(code: string, lang: 'sql' | 'py'): ReactNode[] {
  const out: ReactNode[] = []
  const re = /('[^']*'|"[^"]*"|`[^`]*`|#.*$)/gm
  let last = 0
  let m: RegExpExecArray | null
  let k = 0
  const words = (s: string) => {
    const kw = lang === 'sql' ? SQL_KW : PY_KW
    const parts = s.split(kw)
    return parts.map((p, i) =>
      i % 2 === 1 ? (
        <span key={k++} className={lang === 'sql' ? 'text-[#a626a4]' : 'text-[#7c3aed]'}>
          {p}
        </span>
      ) : (
        <Fragment key={k++}>
          {p.split(/(\b\d+(?:\.\d+)?\b)/).map((q, j) => (j % 2 ? <span key={j} className="text-[#c2410c]">{q}</span> : q))}
        </Fragment>
      ),
    )
  }
  while ((m = re.exec(code))) {
    out.push(...words(code.slice(last, m.index)))
    const t = m[0]
    out.push(
      <span key={k++} className={t.startsWith('#') ? 'text-ink-4 italic' : t.startsWith('`') ? 'text-[#0369a1]' : 'text-[#15803d]'}>
        {t}
      </span>,
    )
    last = m.index + t.length
  }
  out.push(...words(code.slice(last)))
  return out
}

export function CodeBlock({ code, lang, numbered }: { code: string; lang: 'sql' | 'py'; numbered?: boolean }) {
  const [copied, setCopied] = useState(false)
  const lines = code.split('\n')
  return (
    <div className="group relative rounded-[8px] bg-surface-2 px-3 py-2.5 font-mono text-[11px] leading-[17px] text-ink">
      <button
        aria-label="Copy"
        onClick={() => {
          navigator.clipboard?.writeText(code).catch(() => {})
          setCopied(true)
          setTimeout(() => setCopied(false), 1200)
        }}
        className="absolute top-2 right-2 grid size-6 place-items-center rounded-[5px] text-ink-3 opacity-60 hover:bg-white hover:opacity-100"
      >
        {copied ? <Check size={12} /> : <Copy size={12} />}
      </button>
      {numbered ? (
        <div className="overflow-x-auto pr-6">
          {lines.map((l, i) => (
            <div key={i} className="flex gap-3 whitespace-pre">
              <span className="w-4 shrink-0 text-right text-ink-4 select-none">{i + 1}</span>
              <span>{highlight(l, lang)}</span>
            </div>
          ))}
        </div>
      ) : (
        <pre className="pr-6 break-words whitespace-pre-wrap">{highlight(code, lang)}</pre>
      )}
    </div>
  )
}

function SourceIcon({ kind }: { kind: Source['kind'] }) {
  return kind === 'Looker' ? (
    <span className="grid size-4 place-items-center rounded-full bg-[#5b4fd6] text-[8px] font-bold text-white">L</span>
  ) : (
    <span className="grid size-4 place-items-center rounded-full bg-[#4285f4] text-white">
      <Database size={9} />
    </span>
  )
}

export function SourceRow({ s, named }: { s: Source; named?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="rounded-[8px] border border-line bg-white">
      <button onClick={() => setOpen((o) => !o)} className="flex h-9 w-full items-center gap-2 px-2.5 text-left text-[12px]">
        {open ? <ChevronDown size={13} className="text-ink-3" /> : <ChevronRight size={13} className="text-ink-3" />}
        <SourceIcon kind={s.kind} />
        <span className={cx('truncate', named ? 'font-mono' : 'font-medium')}>{named ? s.name : s.kind}</span>
        {named && <span className="ml-auto text-[10px] text-ink-3">{s.kind}</span>}
      </button>
      {open && (
        <div className="px-2.5 pb-2.5">
          {s.sql && <CodeBlock code={s.sql} lang="sql" />}
          {s.looker && (
            <div className="rounded-[8px] bg-surface-2 px-3 py-2.5 text-[12px]">
              <div>
                <span className="text-ink-3">Model:</span> <span className="font-mono">{s.looker.model}</span>
              </div>
              <div>
                <span className="text-ink-3">Explore:</span> <span className="font-mono">{s.looker.explore}</span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {s.looker.fields.map((f) => (
                  <span key={f} className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px]">
                    {f}
                  </span>
                ))}
              </div>
              <div className="mt-1.5 text-ink-3">Filters: {s.looker.filter}</div>
              <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-orion">
                View in Looker <ExternalLink size={11} />
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function firstLine(code: string) {
  const l = code.split('\n')[0]
  return l.length > 62 ? l.slice(0, 60) + '…' : l
}

export function CellRow({ c, i, open, onToggle, compact }: { c: Cell; i: number; open: boolean; onToggle: () => void; compact?: boolean }) {
  const g = useGravity()
  return (
    <div className="rounded-[8px] border border-line bg-white">
      <button onClick={onToggle} className="flex min-h-9 w-full items-center gap-2 px-2.5 py-1.5 text-left">
        {open ? <ChevronDown size={13} className="shrink-0 text-ink-3" /> : <ChevronRight size={13} className="shrink-0 text-ink-3" />}
        {compact && <span className="w-5 shrink-0 rounded bg-surface-2 text-center font-mono text-[10px] text-ink-3">{i + 1}</span>}
        <span className={cx('min-w-0 flex-1 truncate', compact ? 'font-mono text-[11px]' : 'text-[13px]')}>{firstLine(c.code)}</span>
        {g.on && c.gravity && <Sparkles size={12} className="shrink-0 text-gravity" />}
        {!compact && <span className="shrink-0 text-[10px] text-ink-4">{i + 1}</span>}
      </button>
      {open && (
        <div className="space-y-2 px-2.5 pb-2.5">
          <CodeBlock code={c.code} lang="py" numbered={!compact} />
          {g.on && c.gravity && (
            <div className="flex gap-2 rounded-[8px] bg-gravity-tint px-2.5 py-2 text-[12px] leading-[17px] text-ink-2">
              <Sparkles size={13} className="mt-0.5 shrink-0 text-gravity" />
              <span>
                <b className="font-medium text-gravity">Gravity.</b> {c.gravity}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** Pads the observed/representative cells up to the notebook's real cell count. */
export function allCells(wf: WorkflowSpec): Cell[] {
  const out = [...wf.cells]
  while (out.length < wf.cellCount) out.push({ code: out.length % 3 === 0 ? 'import polars as pl' : 'from datetime import date, timedelta' })
  return out
}

/** Notebook shown beside a dashboard ("View Notebook"). */
export function NotebookSidePanel({ wf, onClose }: { wf: WorkflowSpec; onClose: () => void }) {
  const cells = allCells(wf)
  const [open, setOpen] = useState<Set<number>>(new Set())
  const all = open.size === cells.length
  return (
    <aside className="fixed inset-0 z-40 flex flex-col border-l border-line bg-white md:static md:w-[440px] md:shrink-0 lg:w-[520px]">
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <span className="text-[14px] font-medium">{wf.analysisName}</span>
        <button onClick={onClose} aria-label="Close notebook" className="text-ink-3 hover:text-ink">
          ✕
        </button>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <div>
          <div className="mb-2 text-[11px] font-semibold tracking-wide text-ink-3 uppercase">Data sources</div>
          <div className="space-y-1.5">
            {wf.sources.map((s) => (
              <SourceRow key={s.name} s={s} named />
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wide text-ink-3 uppercase">Notebook cells</span>
            <button onClick={() => setOpen(all ? new Set() : new Set(cells.map((_, i) => i)))} className="rounded-[6px] border border-line px-2 py-0.5 text-[11px] text-ink-2">
              {all ? 'Collapse all' : 'Expand all'}
            </button>
          </div>
          <div className="space-y-1.5">
            {cells.map((c, i) => (
              <CellRow key={i} c={c} i={i} open={open.has(i)} onToggle={() => setOpen((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n })} />
            ))}
          </div>
        </div>
      </div>
    </aside>
  )
}

export function CellsBadge({ wf }: { wf: WorkflowSpec }) {
  return (
    <span className="flex items-center gap-1.5 text-[10px]">
      {wf.connections.bq > 0 && (
        <span className="inline-flex items-center gap-1 rounded bg-surface-2 px-1.5 py-0.5">
          <SourceIcon kind="BigQuery" /> {wf.connections.bq}
        </span>
      )}
      {wf.connections.looker > 0 && (
        <span className="inline-flex items-center gap-1 rounded bg-surface-2 px-1.5 py-0.5">
          <SourceIcon kind="Looker" /> {wf.connections.looker}
        </span>
      )}
      <span className="inline-flex items-center gap-1 rounded bg-surface-2 px-1.5 py-0.5 font-mono">
        <Terminal size={10} /> {wf.cellCount}
      </span>
    </span>
  )
}
