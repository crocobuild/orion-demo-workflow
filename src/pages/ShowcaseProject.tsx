import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowUp, ChevronRight, Clock, Database, GitBranch, GitFork, Lightbulb, Send, Sparkles, Split } from 'lucide-react'
import { PageBar } from '../components/Shell'
import { projectById } from '../showcase'
import { branchesFor, entitiesFor, nextRun, willSend } from '../showcase/engine'
import type { Project, WorkflowDef } from '../showcase/types'
import { isLive, plural, WorkflowSentence } from '../showcase/ui'
import { cx } from '../lib/format'
import { projectGlance } from '../showcase/metrics'

/* A project's Workflows page in Orion's own layout: describe or start from a starter at the top,
   then every workflow as a card with its steps previewed. Click one to open it on the canvas. */

export const STARTERS: Record<string, string[]> = {
  kestrel: ['Every Monday, send each client a summary of last week’s performance', 'Tell me in Slack when any client overspends by more than 10%', 'Every month, explain to each client why our numbers differ from Shopify'],
  lumen: ['After each campaign ends, send the brand an incrementality readout', 'Every quarter, make a business review deck for every brand', 'Check every IO line against delivery before we bill'],
  fairlane: ['Every month, send each dealer a performance brief', 'Every Monday, tell each AM which dealers to call', 'When a dealer disputes leads, check each one against our credit policy'],
  soundpost: ['Every quarter, send each label a performance report', 'Build each label’s payout statement and tie it to store statements', 'Tell label managers when a label’s streams fall 25%'],
  meridian: ['Every month, send each practice its quality and cost review', 'Every Monday, refresh each practice’s care-gap list', 'Estimate each practice’s shared-savings payout every month'],
  ledgerly: ['Every morning, tell credit risk when a cohort is off its loss curve', 'Every week, build the borrowing-base certificate for each facility', 'Warn compliance when any ACH program nears a Nacha limit'],
}

function MiniChain({ p, w }: { p: Project; w: WorkflowDef }) {
  const steps = [
    { icon: <Clock size={12} />, tint: 'text-[#7c5cfa]', k: 'When', v: w.cadence },
    { icon: <Split size={12} />, tint: 'text-[#2f6bff]', k: `For each ${w.onePer.split(',')[0]}`, v: `${w.n} ${plural(w.onePer, w.n)} · ${p.warehouse}` },
    { icon: <GitBranch size={12} />, tint: 'text-[#d63384]', k: 'Check', v: w.checks.map((c) => c.name).join(' · ') },
    { icon: <Send size={12} />, tint: 'text-[#0d9488]', k: 'Deliver', v: w.deliverable },
  ]
  return (
    <div className="flex flex-col items-center bg-surface-2 px-4 py-4 text-[11px]" style={{ backgroundImage: 'radial-gradient(#d9d9d6 1px, transparent 1px)', backgroundSize: '12px 12px' }}>
      {(branchesFor(w).length > 1 ? steps.slice(0, 3) : steps).map((n, i) => (
        <div key={n.k} className="flex w-full flex-col items-center">
          {i > 0 && <span className="h-2.5 w-px bg-line-2" />}
          <span className="flex w-full max-w-[250px] items-center gap-2 rounded-[7px] border border-line bg-white px-2.5 py-1.5 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
            <span className={n.tint}>{n.icon}</span>
            <span className="min-w-0">
              <span className="block font-medium">{n.k}</span>
              <span className="block truncate text-ink-3">{n.v}</span>
            </span>
          </span>
        </div>
      ))}
      {branchesFor(w).length > 1 && (
        <div className="flex w-full max-w-[290px] flex-col items-center">
          <span className="h-2.5 w-px bg-line-2" />
          <span className="h-px bg-line-2" style={{ width: `${100 - 100 / branchesFor(w).length}%` }} />
          <div className="flex w-full gap-1.5">
            {branchesFor(w).map((b) => (
              <div key={b.id} className="flex min-w-0 flex-1 flex-col items-center">
                <span className="h-2 w-px bg-line-2" />
                <span className="flex w-full items-center gap-1 rounded-[6px] border border-line bg-white px-1.5 py-1 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
                  <span className={cx('size-1.5 shrink-0 rounded-full', b.tone === 'red' ? 'bg-red-500' : b.tone === 'amber' ? 'bg-amber-500' : b.tone === 'gravity' ? 'bg-gravity' : 'bg-ok')} />
                  <span className="truncate text-[10px] font-medium">{b.label}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default function ShowcaseProject() {
  const { proj } = useParams()
  const nav = useNavigate()
  const p = projectById(proj)
  const [tab, setTab] = useState<'all' | 'running' | 'suggested'>('all')
  const [q, setQ] = useState('')
  if (!p) return <Navigate to="/projects" replace />
  const running = p.workflows.filter(isLive)
  const suggested = p.workflows.filter((w) => !isLive(w))
  const list = tab === 'running' ? running : tab === 'suggested' ? suggested : p.workflows
  const go = (text: string) => text.trim() && nav(`/s/${p.id}/new?q=${encodeURIComponent(text.trim())}`)

  return (
    <div>
      <PageBar
        left={
          <>
            <Link to="/projects" className="hover:text-ink">Projects</Link>
            <span className="text-ink-4">/</span>
            <span className="truncate text-ink">{p.name}</span>
          </>
        }
      />
      <div className="px-4 pb-14 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-[20px] font-medium">
              Workflows <span className="rounded-full bg-orion-tint px-2 text-[11px] font-medium text-orion">Proposed concept</span>
            </h1>
            <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-ink-3">
              <span className="size-2 rounded-full" style={{ background: p.color }} /> {p.name} · {p.segment} · {p.warehouse}
            </p>
          </div>
          <Link to={`/s/${p.id}/new`} className="inline-flex h-8 items-center gap-1.5 rounded-[7px] bg-ink px-3 text-[13px] font-medium text-white">
            <Sparkles size={13} /> New workflow
          </Link>
        </div>

        <div className="mt-5 rounded-[14px] border border-line bg-white p-3">
          <div className="flex items-end gap-2">
            <textarea
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), go(q))}
              rows={2}
              placeholder="Describe a workflow and Orion builds it on the canvas…"
              className="min-w-0 flex-1 resize-none bg-transparent text-[14px] leading-[20px] outline-none placeholder:text-ink-4"
            />
            <button onClick={() => go(q)} disabled={!q.trim()} aria-label="Build it" className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-white disabled:opacity-30">
              <ArrowUp size={15} />
            </button>
          </div>
          <div className="mt-1 flex items-start gap-1.5 text-[11px] leading-[15px] text-ink-3">
            <Lightbulb size={12} className="mt-px shrink-0" /> Tip: say what should happen, for whom, how often, and what counts as a problem.
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-line pt-2.5">
            {(STARTERS[p.id] ?? []).map((s) => (
              <button key={s} onClick={() => go(s)} className="rounded-full border border-line px-2.5 py-1 text-left text-[12px] text-ink-2 hover:border-ink-4 hover:text-ink">
                {s}
              </button>
            ))}
          </div>
        </div>

        <section className="mt-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[14px] font-medium">At a glance</h2>
            <Link to={`/s/${p.id}/metrics`} className="inline-flex items-center gap-0.5 text-[12px] text-ink-3 hover:text-ink">All metrics <ChevronRight size={13} /></Link>
          </div>
          {(() => {
            const x = projectGlance(p)
            const tiles: [string, string, string, 'bad' | 'warn' | 'ok' | null][] = [
              ['Sends this cycle', x.sends.toLocaleString(), `across ${x.running} running ${x.running === 1 ? 'workflow' : 'workflows'}`, null],
              ['Alerts', x.alerts.toLocaleString(), 'went straight to the owner', x.alerts ? 'bad' : null],
              ['Waiting for review', x.waiting.toLocaleString(), 'held until a person approves', x.waiting ? 'warn' : null],
              ['Checks passing', `${x.passRate.toFixed(1)}%`, `${x.pass.toLocaleString()} of ${x.total.toLocaleString()} checks`, x.passRate >= 90 ? 'ok' : 'warn'],
            ]
            return (
              <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-4">
                {tiles.map(([k, v, sub, tone]) => (
                  <Link key={k} to={`/s/${p.id}/metrics`} className="rounded-[10px] border border-line bg-white p-3 hover:border-ink-4">
                    <div className="truncate text-[11px] text-ink-3">{k}</div>
                    <div className={cx('mt-1 text-[20px] font-medium tracking-[-0.3px] tabular-nums', tone === 'bad' ? 'text-red-600' : tone === 'warn' ? 'text-amber-600' : tone === 'ok' ? 'text-ok' : 'text-ink')}>{v}</div>
                    <div className="mt-0.5 truncate text-[11px] text-ink-3">{sub}</div>
                  </Link>
                ))}
              </div>
            )
          })()}
        </section>

        <section className="mt-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[14px] font-medium">Coming up</h2>
            <span className="text-[11px] text-ink-3">What Orion will send next, and how much will need you</span>
          </div>
          <div className="mt-2 divide-y divide-line overflow-hidden rounded-[12px] border border-line bg-white">
            {running
              .map((w) => ({ w, nr: nextRun(w.cadence) }))
              .sort((a, b) => (a.nr.when?.getTime() ?? 9e15) - (b.nr.when?.getTime() ?? 9e15))
              .map(({ w, nr }) => (
                <Link key={w.id} to={`/s/${p.id}/${w.id}`} className="flex items-center gap-3 px-3 py-2.5 hover:bg-surface-2/50 sm:px-4">
                  <span className="w-[88px] shrink-0">
                    <span className="block text-[13px] font-semibold text-orion">{nr.label}</span>
                    <span className="block text-[10.5px] text-ink-3">{nr.when ? nr.exact.split(' · ')[0] : ''}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium">{w.name}</span>
                    <span className="block truncate text-[12px] text-ink-2">{willSend(p, w)}</span>
                  </span>
                  <ChevronRight size={14} className="shrink-0 text-ink-4" />
                </Link>
              ))}
          </div>
        </section>

        <div className="mt-7 flex gap-4 overflow-x-auto border-b border-line text-[13px]">
          {([['all', 'All', p.workflows.length], ['running', 'Running', running.length], ['suggested', 'Suggested from your data', suggested.length]] as const).map(([k, l, n]) => (
            <button key={k} onClick={() => setTab(k)} className={cx('-mb-px inline-flex shrink-0 items-center gap-1.5 border-b-2 pb-2', tab === k ? 'border-ink font-medium' : 'border-transparent text-ink-3 hover:text-ink')}>
              {l} <span className="rounded bg-surface-2 px-1.5 text-[11px] text-ink-3">{n}</span>
            </button>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((w) => {
            const live = isLive(w)
            const es = entitiesFor(p, w)
            const waiting = es.filter((e) => e.status === 'review' || e.status === 'flag').length
            const alerts = es.filter((e) => e.status === 'alert').length
            return (
              <Link key={w.id} to={`/s/${p.id}/${w.id}`} className="flex flex-col overflow-hidden rounded-[10px] border border-line bg-white transition-shadow hover:shadow-md">
                <MiniChain p={p} w={w} />
                <div className="flex flex-1 flex-col px-3 py-2.5">
                  <div className="flex items-start gap-2">
                    <span className="min-w-0 flex-1 text-[13px] font-medium">{w.name}</span>
                    {branchesFor(w).length > 1 && <span className="inline-flex shrink-0 items-center gap-1 rounded bg-surface-2 px-1.5 py-0.5 text-[10px] text-ink-2"><GitFork size={10} /> {branchesFor(w).length} paths</span>}
                    {w.kind === 'signature' && <span className="inline-flex shrink-0 items-center gap-1 rounded bg-surface-2 px-1.5 py-0.5 text-[10px] text-ink-2"><GitBranch size={10} /> Every number traced</span>}
                  </div>
                  <div className="mt-1.5"><WorkflowSentence p={p} w={w} live={live} compact /></div>
                  <div className="mt-auto flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-2 text-[11px] text-ink-3">
                    <span className="grid size-4 place-items-center rounded-full bg-surface-3 text-[7px] font-semibold text-ink-2">OA</span>
                    {live ? (
                      <>
                        <span className="inline-flex items-center gap-1 text-ok"><span className="size-1.5 rounded-full bg-ok" /> Next {nextRun(w.cadence).label}</span>
                        {alerts > 0 && <span className="text-red-600">{alerts} alerts</span>}
                        {waiting > 0 && <span className="text-amber-700">{waiting} waiting for you</span>}
                      </>
                    ) : (
                      <>
                        <span className="rounded bg-surface-2 px-1.5 py-0.5">Draft</span>
                        <span className="inline-flex items-center gap-1"><Database size={10} /> built from {w.sources.length} of your tables</span>
                      </>
                    )}
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
