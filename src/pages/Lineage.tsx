import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Database, GitBranch } from 'lucide-react'
import { byId } from '../data'
import { cx } from '../lib/format'
import { ViewerBar } from './Dashboard'
import { GravityProvider, GravityToggle, Tour } from '../gravity/Gravity'
import { TOURS } from '../gravity/tours'
import NotFound from './NotFound'

interface Node {
  id: string
  col: number
  label: string
  sub: string
}
const COLS = [
  { title: 'Source', color: '#2f6bff' },
  { title: 'SQL queries', color: '#7c5cfa' },
  { title: 'Source data', color: '#0ea5e9' },
  { title: 'Notebook steps', color: '#10b981' },
  { title: 'Notebook outputs', color: '#22c55e' },
  { title: 'KPIs & charts', color: '#ec4899' },
]

export default function Lineage() {
  const { co } = useParams()
  const c = byId(co)
  const [sel, setSel] = useState<string | null>(null)
  const [tab, setTab] = useState(0)

  const graph = useMemo(() => {
    if (!c) return null
    const t = c.dashboard.tabs[tab]
    const nodes: Node[] = [
      { id: 's', col: 0, label: 'BIGQUERY', sub: 'orion-demo-warehouse' },
      ...c.lineage.queries.map((q, i) => ({ id: 'q' + i, col: 1, label: q, sub: 'sql' })),
      ...c.lineage.tables.map((x, i) => ({ id: 't' + i, col: 2, label: x.name, sub: x.rows })),
      ...c.lineage.steps.map((x, i) => ({ id: 'n' + i, col: 3, label: x, sub: `Step ${i + 1}` })),
      ...c.lineage.outputs.map((x, i) => ({ id: 'o' + i, col: 4, label: x, sub: 'Notebook output' })),
      ...[...t.kpis.map((k) => k.label), ...t.charts.map((x) => x.title)].map((x, i) => ({ id: 'k' + i, col: 5, label: x, sub: i < t.kpis.length ? 'KPI' : 'Chart' })),
    ]
    const by = (col: number) => nodes.filter((n) => n.col === col)
    const edges: [string, string][] = []
    for (let col = 1; col < COLS.length; col++) {
      const prev = by(col - 1)
      by(col).forEach((n, i) => {
        const a = prev[i % prev.length]
        const b = prev[(i * 3 + 1) % prev.length]
        edges.push([a.id, n.id])
        if (b.id !== a.id && col > 1) edges.push([b.id, n.id])
      })
    }
    return { nodes, edges }
  }, [c, tab])

  if (!c || !graph) return <NotFound />
  const lit = new Set<string>()
  if (sel) {
    const stack = [sel]
    while (stack.length) {
      const x = stack.pop()!
      if (lit.has(x)) continue
      lit.add(x)
      graph.edges.filter(([, b]) => b === x).forEach(([a]) => stack.push(a))
    }
  }
  return (
    <GravityProvider company={c}>
      <div className="flex h-full flex-col bg-white">
        <ViewerBar c={c} title={`Lineage: ${c.dashboard.viewerTitle}`} icon={<GitBranch size={14} />}>
          <span className="hidden sm:inline-flex">
            <GravityToggle />
          </span>
        </ViewerBar>
        <div className="flex flex-wrap items-center gap-1 border-b border-line px-4 py-2">
          {c.dashboard.tabs.map((t, i) => (
            <button key={t.id} onClick={() => (setTab(i), setSel(null))} className={cx('h-7 rounded-[6px] px-2.5 text-[12px]', tab === i ? 'bg-ink text-white' : 'text-ink-2 hover:bg-surface-2')}>
              {t.label} <span className="opacity-60">{t.kpis.length + t.charts.length}</span>
            </button>
          ))}
          <span className="ml-auto text-[11px] text-ink-3">Click a KPI to trace it to its sources</span>
        </div>
        <div className="min-h-0 flex-1 overflow-auto bg-surface-2/50 p-4">
          <div className="grid min-w-[1100px] grid-cols-6 gap-4">
            {COLS.map((col, ci) => (
              <div key={col.title} data-tour={ci === 5 ? 'lineage-kpis' : undefined}>
                <div className="mb-2 text-[11px] font-semibold tracking-wide uppercase" style={{ color: col.color }}>
                  {col.title}
                </div>
                <div className="space-y-2">
                  {graph.nodes
                    .filter((n) => n.col === ci)
                    .map((n) => {
                      const on = lit.has(n.id)
                      return (
                        <button
                          key={n.id}
                          onClick={() => ci === 5 && setSel(sel === n.id ? null : n.id)}
                          className={cx(
                            'block w-full rounded-[8px] border bg-white px-2.5 py-2 text-left transition-all',
                            on ? 'shadow-md' : sel ? 'opacity-35' : '',
                            ci === 5 ? 'cursor-pointer hover:shadow-sm' : 'cursor-default',
                          )}
                          style={{ borderColor: on ? col.color : '#e7e7e5', boxShadow: `inset 0 3px 0 ${col.color}` }}
                        >
                          <span className="flex items-center gap-1.5 truncate text-[12px] font-medium">
                            {ci === 0 && <Database size={12} />}
                            <span className="truncate font-mono">{n.label}</span>
                          </span>
                          <span className="block truncate text-[10px] text-ink-3">{n.sub}</span>
                        </button>
                      )
                    })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <Tour id="lineage" steps={TOURS.lineage} />
    </GravityProvider>
  )
}
