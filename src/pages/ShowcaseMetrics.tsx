import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, Search } from 'lucide-react'
import { PageBar } from '../components/Shell'
import { projectById } from '../showcase'
import { colMetric, workflowStats } from '../showcase/metrics'
import { isLive, plural } from '../showcase/ui'
import { cx } from '../lib/format'

/** Every number a proposed project's workflows produce, grouped by workflow. */
export default function ShowcaseMetrics() {
  const { proj } = useParams()
  const p = projectById(proj)
  const [tab, setTab] = useState<'all' | 'running' | 'suggested'>('all')
  const [q, setQ] = useState('')
  if (!p) return <Navigate to="/projects" replace />
  const wfs = p.workflows.filter((w) => (tab === 'all' || (tab === 'running') === isLive(w)))
  const match = (t: string) => t.toLowerCase().includes(q.toLowerCase())

  return (
    <div>
      <PageBar
        left={
          <Link to={`/s/${p.id}`} className="inline-flex items-center gap-1.5 hover:text-ink">
            <ArrowLeft size={14} /> Back to {p.name}
          </Link>
        }
      />
      <div className="mx-auto max-w-[920px] px-4 pb-12">
        <h1 className="text-[20px] font-medium">Metrics</h1>
        <p className="text-[13px] text-ink-3">Every number this project's workflows produce. Money and counts are totals; rates and ratios are averages across the {p.entityNoun.split(',')[0]}s each workflow covers.</p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1">
            {(['all', 'running', 'suggested'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={cx('h-7 rounded-full px-3 text-[12px] capitalize', tab === t ? 'bg-ink text-white' : 'bg-surface-2 text-ink-2')}>
                {t}
              </button>
            ))}
          </div>
          <label className="flex h-8 w-full items-center gap-2 rounded-[7px] border border-line px-2.5 sm:w-[220px]">
            <Search size={13} className="text-ink-3" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search metrics..." className="w-full bg-transparent text-[12px] outline-none" />
          </label>
        </div>

        <div className="mt-5 space-y-6">
          {wfs.map((w) => {
            const s = workflowStats(p, w)
            const noun = plural(w.onePer, s.n)
            const cards = [
              { name: `${noun.charAt(0).toUpperCase() + noun.slice(1)} covered`, value: s.n.toLocaleString(), sub: 'one output each', tone: '' },
              { name: 'Alerts', value: s.alerts.toLocaleString(), sub: 'sent straight to the owner', tone: s.alerts ? 'text-red-600' : '' },
              { name: 'Waiting for review', value: s.waiting.toLocaleString(), sub: 'held or flagged', tone: s.waiting ? 'text-amber-600' : '' },
              { name: 'Checks passing', value: s.total ? `${((100 * s.pass) / s.total).toFixed(1)}%` : '—', sub: `${s.pass} of ${s.total}`, tone: '' },
              ...w.cols.map((c) => ({ c, m: colMetric(p, w, c) })).filter((x) => x.m).map(({ c, m }) => ({ name: c.label, value: m!.value, sub: `${m!.how} across ${m!.over} ${plural(w.onePer, m!.over)}`, tone: '' })),
            ].filter((x) => !q || match(x.name) || match(w.name))
            if (!cards.length) return null
            return (
              <section key={w.id}>
                <div className="flex flex-wrap items-baseline gap-2">
                  <Link to={`/s/${p.id}/${w.id}`} className="text-[14px] font-medium hover:underline">{w.name}</Link>
                  <span className={cx('rounded-full px-2 py-0.5 text-[10px] font-medium', isLive(w) ? 'bg-ok-tint text-ok' : 'bg-surface-2 text-ink-3')}>{isLive(w) ? 'Running' : 'Suggested'}</span>
                  <span className="text-[11px] text-ink-3">{w.cadence}</span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {cards.map((x) => (
                    <div key={x.name} className="rounded-[10px] border border-line bg-white p-3">
                      <div className="truncate text-[11px] text-ink-3">{x.name}</div>
                      <div className={cx('mt-1 text-[20px] font-semibold tabular-nums', x.tone)}>{x.value}</div>
                      <div className="mt-0.5 truncate text-[11px] text-ink-3">{x.sub}</div>
                    </div>
                  ))}
                </div>
              </section>
            )
          })}
          {wfs.length === 0 && <p className="py-10 text-center text-[13px] text-ink-3">No workflows in this view.</p>}
        </div>
      </div>
    </div>
  )
}
