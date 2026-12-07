import { useState } from 'react'
import { Link, NavLink, useParams } from 'react-router-dom'
import { ArrowLeft, BookOpen, Library, Pencil, Search, Sparkles, Users, Zap, Database, LayoutDashboard, CheckCircle2, Circle } from 'lucide-react'
import { byId, companies } from '../data'
import { workflows } from '../data/workflows'
import { cx } from '../lib/format'
import { PageBar } from '../components/Shell'
import { Tour, WhyTip } from '../gravity/Gravity'
import { useGravity } from '../gravity/store'
import { recipeById } from '../gravity/recipes'
import { TOURS } from '../gravity/tours'
import NotFound from './NotFound'

/* ---------------- Metrics ---------------- */
export function Metrics() {
  const { co } = useParams()
  const c = byId(co)
  const [tab, setTab] = useState<'all' | 'catalog' | 'custom' | 'views'>('all')
  const [q, setQ] = useState('')
  if (!c) return <NotFound />
  const kpiWhy = Object.fromEntries(c.dashboard.tabs.flatMap((t) => t.kpis).map((k) => [k.label, k.why]))
  const list = c.metrics.filter((m) => (tab === 'all' || m.kind === tab) && (m.name + m.definition).toLowerCase().includes(q.toLowerCase()))
  return (
    <div>
      <PageBar
        left={
          <Link to={`/p/${c.id}`} className="inline-flex items-center gap-1.5 hover:text-ink">
            <ArrowLeft size={14} /> Back to Project
          </Link>
        }
      />
      <div className="mx-auto max-w-[860px] px-4 pb-12">
        <h1 className="text-[20px] font-medium">Metrics</h1>
        <p className="text-[13px] text-ink-3">Every metric in this project. Private metrics are visible only to you.</p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1">
            {(['all', 'catalog', 'custom', 'views'] as const).map((t) => (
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
        <div data-tour="metric-grid" className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((m) => (
            <div key={m.id} className="group flex flex-col rounded-[10px] border border-line p-3">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[13px] font-medium">{m.name}</span>
                <span className="flex items-center gap-1">
                  <WhyTip label={m.name} why={kpiWhy[m.name] ?? { meaning: m.definition.split('. ')[0] + '.', formula: m.definition, source: 'Governed metric, Metrics Catalog' }} />
                  <Users size={13} className="text-orion" />
                </span>
              </div>
              <p className="mt-0.5 line-clamp-2 text-[11px] text-ink-3 group-hover:line-clamp-none">{m.definition}</p>
              <div className="mt-2 text-[22px] font-semibold tabular">{m.value}</div>
              <div className="mt-auto flex items-center justify-between pt-2 text-[11px] text-ink-3">
                {m.fresh}
                <span className="inline-flex items-center gap-1 rounded-full bg-ok-tint px-2 py-0.5 text-ok">
                  <Sparkles size={10} /> {m.kind === 'catalog' ? 'Orion Suggested' : 'Custom'}
                </span>
              </div>
            </div>
          ))}
          {list.length === 0 && <p className="col-span-full py-10 text-center text-[13px] text-ink-3">No metrics in this view yet.</p>}
        </div>
      </div>
      <Tour id="metrics" steps={TOURS.metrics} />
    </div>
  )
}

/* ---------------- Workflows ---------------- */
export function Workflows() {
  const { co } = useParams()
  const c = byId(co)
  const wf = co ? workflows[co] : undefined
  const g = useGravity()
  if (!c || !wf) return <NotFound />
  const mine = g.built.filter((x) => x.co === c.id)
  const w = { name: wf.name, status: wf.lastRun ? 'Done' : 'No runs', ran: wf.lastRun ? '8d ago' : '', trigger: 'Manual only' }
  return (
    <div>
      <PageBar
        left={
          <Link to={`/p/${c.id}`} className="inline-flex items-center gap-1.5 hover:text-ink">
            <ArrowLeft size={14} /> Back to Project
          </Link>
        }
      />
      <div className="px-4 pb-12 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="flex items-center gap-2 text-[20px] font-medium">
            Workflows <span className="rounded-full bg-pink-50 px-2 text-[11px] font-medium text-pink-600">Beta</span>
          </h1>
          <Link to={`/p/${c.id}/workflows/new`} className="inline-flex h-8 items-center gap-1.5 rounded-[7px] bg-ink px-3 text-[13px] font-medium text-white">
            <Sparkles size={13} /> New workflow
          </Link>
        </div>
        {g.on && mine.length === 0 && (
          <Link to={`/p/${c.id}/workflows/new`} className="mt-4 flex flex-wrap items-center gap-3 rounded-[12px] border border-gravity/25 bg-gravity-tint/60 px-4 py-3 hover:border-gravity/50">
            <Sparkles size={16} className="text-gravity" />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold">You haven’t built a workflow yet</span>
              <span className="block text-[12px] text-ink-2">Most people start from a recipe and run it on sample data first. It takes about two minutes.</span>
            </span>
            <span className="text-[12px] font-medium text-gravity">Browse recipes →</span>
          </Link>
        )}
        <div className="mt-4 flex gap-4 border-b border-line text-[13px]">
          <span className="-mb-px border-b-2 border-ink pb-2 font-medium">Shared</span>
          <span className="pb-2 text-ink-3">Yours</span>
        </div>
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {mine.map((m) => {
            const r = recipeById(m.recipe)
            return (
              <Link key={m.id} to={`/p/${c.id}/workflows/new/${m.recipe}/build?focus=${m.scheduled ? 'results' : m.connected ? 'trigger' : 'data'}`} className="overflow-hidden rounded-[10px] border border-line transition-shadow hover:shadow-md">
                <div className="flex flex-col items-center gap-2 bg-surface-2 px-4 py-5 text-[11px]">
                  {[
                    { icon: <Zap size={12} />, k: 'When', v: m.scheduled ? m.when : 'Not scheduled yet' },
                    { icon: <Database size={12} />, k: 'For each', v: `${m.per} · ${m.units.toLocaleString()}` },
                    { icon: <LayoutDashboard size={12} />, k: 'Deliver', v: `${r?.output ?? 'Report'} · ${m.who[0]}` },
                  ].map((n, i) => (
                    <div key={n.k} className="flex flex-col items-center">
                      {i > 0 && <span className="mb-2 h-4 w-px bg-line-2" />}
                      <span className="flex w-[220px] items-center gap-2 rounded-[7px] border border-line bg-white px-2.5 py-1.5">
                        <span className="text-ink-3">{n.icon}</span>
                        <span className="min-w-0">
                          <span className="block font-medium">{n.k}</span>
                          <span className="block truncate text-ink-3">{n.v}</span>
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
                <div className="px-3 py-2.5">
                  <div className="text-[13px] font-medium">{m.name}</div>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-ink-3">
                    <span className={cx('rounded px-1', m.scheduled ? 'bg-ok-tint text-ok' : 'bg-amber-50 text-amber-700')}>{m.scheduled ? 'Scheduled' : m.connected ? 'Needs a schedule' : 'Draft · needs data'}</span>
                    Yours
                  </div>
                </div>
              </Link>
            )
          })}
          <Link to={`/p/${c.id}/workflows/${wf.id}`} className="overflow-hidden rounded-[10px] border border-line transition-shadow hover:shadow-md">
            <div className="flex flex-col items-center gap-2 bg-surface-2 px-4 py-5 text-[11px]">
              {[
                { icon: <Zap size={12} />, k: 'When', v: w.trigger },
                { icon: <Database size={12} />, k: 'Check', v: `${wf.cellCount} cells · ${wf.analysisName}` },
                { icon: <LayoutDashboard size={12} />, k: 'Deliver', v: `Dashboard · ${wf.outputName}` },
              ].map((n, i) => (
                <div key={n.k} className="flex flex-col items-center">
                  {i > 0 && <span className="mb-2 h-4 w-px bg-line-2" />}
                  <span className="flex w-[220px] items-center gap-2 rounded-[7px] border border-line bg-white px-2.5 py-1.5">
                    <span className="text-ink-3">{n.icon}</span>
                    <span className="min-w-0">
                      <span className="block font-medium">{n.k}</span>
                      <span className="block truncate text-ink-3">{n.v}</span>
                    </span>
                  </span>
                </div>
              ))}
            </div>
            <div className="px-3 py-2.5">
              <div className="text-[13px] font-medium">{w.name}</div>
              <div className="mt-1 flex items-center gap-2 text-[11px] text-ink-3">
                <span className="grid size-4 place-items-center rounded-full bg-surface-3 text-[8px]">OA</span> orion agents
                <span className={cx('inline-flex items-center gap-1', w.status === 'Done' ? 'text-ok' : 'text-ink-3')}>
                  {w.status === 'Done' ? <CheckCircle2 size={11} /> : <Circle size={11} />} {w.status}
                </span>
                <span className="rounded bg-surface-2 px-1">Manual</span>
                {w.status === 'Done' && w.ran}
              </div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  )
}

/* ---------------- Context wiki ---------------- */
export function ContextWiki() {
  const { page } = useParams()
  const c = byId(page)
  return (
    <div className="flex h-full flex-col md:flex-row">
      <aside data-tour="context-tree" className="shrink-0 border-b border-line p-3 md:w-[260px] md:border-r md:border-b-0">
        <div className="flex items-center justify-between px-1 text-[13px] font-medium">Context</div>
        <label className="mt-2 flex h-7 items-center gap-2 rounded-[6px] bg-surface-2 px-2">
          <Search size={12} className="text-ink-3" />
          <input placeholder="Search pages..." className="w-full bg-transparent text-[12px] outline-none" />
        </label>
        <div className="mt-3 flex items-center gap-1.5 px-1 text-[12px] text-ink-2">
          <Library size={13} /> Metrics Catalog
        </div>
        <div className="mt-2 space-y-0.5 border-t border-line pt-2">
          {companies.map((x) => (
            <NavLink key={x.id} to={`/context/${x.id}`} className={({ isActive }) => cx('flex items-start gap-1.5 rounded-[6px] px-1.5 py-1.5 text-[12px]', isActive ? 'bg-surface-3 text-ink' : 'text-ink-2 hover:bg-surface-2')}>
              <BookOpen size={12} className="mt-0.5 shrink-0" />
              <span className="line-clamp-2">{x.context.title}</span>
            </NavLink>
          ))}
        </div>
      </aside>
      <div className="min-w-0 flex-1 overflow-y-auto">
        <PageBar />
        {!c ? (
          <div className="mx-auto max-w-[460px] px-4 py-16 text-center">
            <Library className="mx-auto text-ink-3" size={30} />
            <h1 className="mt-3 text-[22px] font-medium">Context</h1>
            <p className="mt-1 text-[13px] text-ink-2">Centralized company knowledge that powers Orion’s work: written pages, and the shared metrics your projects use.</p>
            <div className="mt-5 space-y-2 text-left">
              {companies.map((x) => (
                <Link key={x.id} to={`/context/${x.id}`} className="flex items-center gap-3 rounded-[10px] border border-line p-3 hover:bg-surface-2">
                  <BookOpen size={15} className="text-ink-3" />
                  <span className="text-[13px]">{x.context.title}</span>
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <article className="mx-auto max-w-[780px] px-4 pb-16 sm:px-6">
            <div className="flex items-center gap-2 text-[11px] text-ink-3">
              <span className="grid size-5 place-items-center rounded-full bg-surface-3 text-[8px]">OA</span> orion agents · Created Nov 24, 2026, 10:15 PM
              <button className="ml-auto inline-flex items-center gap-1 rounded-[6px] border border-line px-2 py-1 text-ink-2">
                <Pencil size={11} /> Edit
              </button>
            </div>
            <h1 className="mt-3 text-[24px] leading-8 font-semibold tracking-[-0.3px]">{c.context.title}</h1>
            <p className="mt-2 text-[14px] leading-[22px] text-ink-2">{c.context.intro}</p>
            <h2 className="mt-7 text-[16px] font-semibold">Metric definitions</h2>
            <div className="mt-2 overflow-x-auto rounded-[8px] border border-line">
              <table className="w-full min-w-[620px] border-collapse text-[12px]">
                <thead>
                  <tr className="bg-surface-2 text-left">
                    {['Metric', 'Governed definition', 'Notes'].map((h) => (
                      <th key={h} className="px-3 py-2 font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {c.context.metrics.map(([m, d, n]) => (
                    <tr key={m} className="border-t border-line align-top">
                      <td className="px-3 py-2 font-medium">{m}</td>
                      <td className="px-3 py-2 text-ink-2">{d}</td>
                      <td className="px-3 py-2 text-ink-3">{n}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {c.context.sections.map((s) => (
              <section key={s.heading}>
                <h2 className="mt-7 text-[16px] font-semibold">{s.heading}</h2>
                {s.paras.map((p) => (
                  <p key={p.slice(0, 40)} className="mt-2.5 text-[14px] leading-[22px] text-ink-2">
                    {p}
                  </p>
                ))}
              </section>
            ))}
            <h2 className="mt-7 text-[16px] font-semibold">Owners</h2>
            <p className="mt-2 text-[14px] leading-[22px] text-ink-2">{c.context.owners}</p>
          </article>
        )}
      </div>
      <Tour id="context" steps={TOURS.context} />
    </div>
  )
}

export function Admin() {
  return (
    <div>
      <PageBar />
      <div className="mx-auto max-w-[720px] px-4 pb-12">
        <h1 className="text-[20px] font-medium">Admin Settings</h1>
        <div className="mt-5 divide-y divide-line rounded-[10px] border border-line">
          {[
            ['Data connection', 'BigQuery · orion-demo-warehouse · Connected'],
            ['Governance', 'Controlled: edits wait as a draft until an admin approves them'],
            ['Members', '1 member · theadityapati'],
            ['Plan', 'Trial · 13 days left'],
          ].map(([k, v]) => (
            <div key={k} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[13px]">
              <span className="font-medium">{k}</span>
              <span className="text-ink-3">{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
