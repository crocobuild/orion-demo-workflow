import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlignLeft, ArrowLeft, ArrowRight, BarChart3, Calendar, CheckCircle2, ChevronDown, ChevronUp, Circle, Clock, Code2, ExternalLink, FileText,
  GitFork, History, LayoutDashboard, Loader2, Maximize, MessageSquare, Minus, Pencil, Play, Plus, RefreshCw, Sheet, Sparkles, Target, Users, X,
} from 'lucide-react'
import { byId } from '../data'
import { workflows, type WorkflowSpec } from '../data/workflows'
import type { Company } from '../data/types'
import { cx } from '../lib/format'
import { CellRow, CellsBadge, SourceRow, allCells } from '../components/Notebook'
import { DashThumb } from './ProjectHome'
import { GravityProvider, GravityToggle, Tour } from '../gravity/Gravity'
import { TOURS } from '../gravity/tours'
import { useGravity } from '../gravity/store'
import NotFound from './NotFound'

type NodeId = 'trigger' | 'analysis' | 'output'
type Schedule = 'None' | 'Hourly' | 'Daily' | 'Weekly' | 'Monthly' | 'At times'
interface Run {
  id: number
  status: 'Succeeded' | 'Running'
  when: string
  duration: string
  outputDuration: string
}

const SCHEDULE_TEXT: Record<Schedule, string> = {
  None: 'Schedule off · On demand',
  Hourly: 'Every hour, on the hour',
  Daily: 'Every day at 08:00 UTC',
  Weekly: 'Every Monday at 08:00 UTC',
  Monthly: 'On the 1st of each month at 08:00 UTC',
  'At times': 'At 08:00 and 17:00 UTC',
}

export default function WorkflowCanvas() {
  const { co } = useParams()
  const c = byId(co)
  const wf = co ? workflows[co] : undefined
  if (!c || !wf) return <NotFound />
  return <Canvas key={c.id} c={c} wf={wf} />
}

function Canvas({ c, wf }: { c: Company; wf: WorkflowSpec }) {
  const nav = useNavigate()
  const g = useGravity()
  const [sel, setSel] = useState<NodeId | null>(null)
  const [summary, setSummary] = useState(true)
  const [zoom, setZoom] = useState(1)
  const [schedule, setSchedule] = useState<Schedule>('None')
  const [runs, setRuns] = useState<Run[]>(wf.lastRun ? [{ id: 1, status: 'Succeeded', when: wf.ranAgo ?? '1w ago', duration: wf.runDuration ?? '6m 0s', outputDuration: wf.outputDuration ?? '50s' }] : [])
  const [running, setRunning] = useState<null | { step: NodeId; cell: number }>(null)
  const [lastRun, setLastRun] = useState(wf.lastRun)
  const [menu, setMenu] = useState<null | 'status' | 'history' | { add: string }>(null)
  const [runDetail, setRunDetail] = useState<Run | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const runNow = () => {
    if (running) return
    setSel(null)
    const total = wf.cellCount
    setRunning({ step: 'trigger', cell: 0 })
    const t = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms))
    t(600, () => setRunning({ step: 'analysis', cell: 1 }))
    for (let i = 2; i <= total; i++) t(600 + (i - 1) * (2400 / total), () => setRunning({ step: 'analysis', cell: i }))
    t(3200, () => setRunning({ step: 'output', cell: total }))
    t(4300, () => {
      setRunning(null)
      setLastRun(new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }))
      setRuns((r) => [{ id: r.length + 1, status: 'Succeeded', when: 'just now', duration: '4s (practice)', outputDuration: '1s' }, ...r])
      setToast('Run succeeded. The dashboard was republished from the practice warehouse.')
    })
  }
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 3800)
    return () => clearTimeout(id)
  }, [toast])

  const status = running ? 'Running' : runs.length ? 'Succeeded' : 'No runs'
  const claimsDaily = /daily|every day/i.test(wf.name + ' ' + wf.purpose)

  return (
    <GravityProvider company={c}>
      <div className="flex h-full flex-col">
        {/* Top bar */}
        <header className="relative flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-1.5 sm:px-4">
          <div className="flex min-w-0 items-center gap-3 text-[13px]">
            <Link to={`/p/${c.id}/workflows`} className="inline-flex shrink-0 items-center gap-1.5 text-ink-2 hover:text-ink">
              <ArrowLeft size={14} /> <span className="hidden sm:inline">Workflows</span>
            </Link>
            <span className="hidden h-4 w-px bg-line sm:block" />
            <span className="truncate font-medium">{wf.name}</span>
            <span className="hidden shrink-0 items-center gap-1 rounded bg-surface-2 px-1.5 py-0.5 text-[11px] text-ink-2 sm:inline-flex">
              <span className={cx('size-1.5 rounded-full', schedule === 'None' ? 'bg-ink-4' : 'bg-ok')} /> {schedule === 'None' ? 'Manual' : 'Scheduled'}
            </span>
          </div>
          <div className="flex items-center gap-1 sm:gap-1.5">
            <span className="hidden items-center gap-1.5 px-2 text-[13px] text-ink-2 lg:inline-flex">
              <Users size={14} /> Shared <ChevronDown size={12} />
            </span>
            <div className="relative">
              <button data-tour="wf-status" onClick={() => setMenu(menu === 'status' ? null : 'status')} className={cx('inline-flex h-8 items-center gap-1.5 rounded-[7px] px-2 text-[12px] font-medium', status === 'Succeeded' ? 'text-ok' : status === 'Running' ? 'text-orion' : 'text-ink-3')}>
                {status === 'Running' ? <Loader2 size={13} className="animate-spin" /> : status === 'Succeeded' ? <CheckCircle2 size={13} /> : <Circle size={13} />}
                {status}
                <ChevronDown size={12} />
              </button>
              {menu === 'status' && (
                <Pop onClose={() => (setMenu(null), setRunDetail(null))} className="w-[320px]">
                  {runDetail ? (
                    <RunDetails wf={wf} run={runDetail} onBack={() => setRunDetail(null)} />
                  ) : (
                    <>
                      <div className="flex items-center justify-between px-2 py-1.5 text-[11px] text-ink-3">
                        <span className="font-medium text-ink-2">Run History</span>
                        {runs.length} run{runs.length === 1 ? '' : 's'}
                      </div>
                      {runs.length === 0 && <p className="px-2 pb-3 text-[12px] text-ink-3">This workflow has never run. Press Run Now to run it once.</p>}
                      {runs.map((r) => (
                        <button key={r.id} onClick={() => setRunDetail(r)} className="flex w-full items-center gap-2 rounded-[7px] px-2 py-2 text-left hover:bg-surface-2">
                          <CheckCircle2 size={14} className="text-ok" />
                          <span className="min-w-0 flex-1">
                            <span className="block text-[12px] font-medium text-ok">{r.status}</span>
                            <span className="block text-[11px] text-ink-3">Manual run · {r.when}</span>
                          </span>
                          <ArrowRight size={13} className="text-ink-4" />
                        </button>
                      ))}
                    </>
                  )}
                </Pop>
              )}
            </div>
            <span className="hidden items-center gap-1.5 px-1 text-[12px] text-ink-3 md:inline-flex">
              <span className="grid size-5 place-items-center rounded-full bg-surface-3 text-[8px] font-semibold text-ink-2">OA</span> orion agents · 1w ago
            </span>
            <button onClick={() => setMenu('history')} className="inline-flex h-8 items-center gap-1.5 rounded-[7px] border border-line px-2.5 text-[13px] text-ink-2 hover:bg-surface-2">
              <History size={14} /> <span className="hidden sm:inline">History</span>
            </button>
            <button data-tour="wf-run" onClick={runNow} disabled={!!running} className="inline-flex h-8 items-center gap-1.5 rounded-[7px] border border-line px-2.5 text-[13px] font-medium hover:bg-surface-2 disabled:opacity-60">
              {running ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />} Run Now
            </button>
            <span className="hidden xl:inline-flex">
              <GravityToggle />
            </span>
          </div>
        </header>

        {/* Canvas + side panel */}
        <div className="relative flex min-h-0 flex-1">
          <div
            data-tour="wf-canvas"
            className="relative min-w-0 flex-1 overflow-auto bg-white"
            style={{ backgroundImage: 'radial-gradient(#d9d9d6 1px, transparent 1px)', backgroundSize: '16px 16px' }}
            onClick={(e) => e.target === e.currentTarget && setSel(null)}
          >
            {/* Summary */}
            <div className="relative z-10 m-3 max-w-[330px] md:absolute md:top-3 md:left-3 md:m-0 md:w-[330px]">
              <div className="rounded-[10px] border border-line bg-white shadow-sm">
                <button onClick={() => setSummary((s) => !s)} className="flex h-9 w-full items-center gap-2 px-3 text-[12px] font-medium">
                  <AlignLeft size={13} className="text-ink-3" /> Summary
                  <span className="ml-auto text-ink-3">{summary ? <ChevronUp size={13} /> : <ChevronDown size={13} />}</span>
                </button>
                {summary && (
                  <div className="divide-y divide-line border-t border-line px-3 text-[12px]">
                    <SumRow icon={<Clock size={11} />} label="Runs" color="text-[#7c5cfa]">
                      {SCHEDULE_TEXT[schedule]}
                    </SumRow>
                    <SumRow icon={<History size={11} />} label="Last run" color="text-ink-3">
                      {lastRun ? `${lastRun} GMT+5:30` : 'No runs yet'}
                    </SumRow>
                    <SumRow icon={<AlignLeft size={11} />} label="Purpose" color="text-ink-3">
                      {wf.purpose}
                    </SumRow>
                    <SumRow icon={<FileText size={11} />} label="Outcomes" color="text-[#e8822a]">
                      {wf.outputName}
                    </SumRow>
                  </div>
                )}
              </div>
              {g.on && claimsDaily && schedule === 'None' && (
                <div className="fade-up mt-2 rounded-[10px] border border-gravity/25 bg-gravity-tint p-3 text-[12px] leading-[17px] text-ink-2 shadow-sm">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-gravity uppercase">
                    <Sparkles size={12} /> Gravity · named daily, scheduled never
                  </div>
                  <p className="mt-1">
                    This workflow says it refreshes {/every day at/i.test(wf.purpose) ? 'every day at 08:00 UTC' : 'daily'}, but its trigger is <b className="font-medium text-ink">Manual only</b>.{' '}
                    {runs.length ? 'It last ran a week ago, so the dashboard is a week stale.' : 'It has never run: the dashboard still shows the data it was built with.'}
                  </p>
                  <button onClick={() => (setSchedule('Daily'), setSel('trigger'))} className="mt-2 rounded-[7px] bg-gravity px-2.5 py-1 text-[11px] font-medium text-white">
                    Set it to Daily
                  </button>
                </div>
              )}
            </div>

            {/* Nodes */}
            <div className="flex min-w-[300px] justify-center px-4 pt-2 pb-24 md:min-h-full md:pt-6 md:pl-[350px]">
              <div className="flex origin-top flex-col items-center transition-transform" style={{ transform: `scale(${zoom})` }}>
                <Node
                  tour="wf-trigger"
                  active={sel === 'trigger'}
                  pulse={running?.step === 'trigger'}
                  done={!!running && running.step !== 'trigger'}
                  onClick={() => setSel('trigger')}
                  icon={<Clock size={15} />}
                  tint="bg-[#f1edff] text-[#7c5cfa]"
                  title={schedule === 'None' ? 'Manual Run' : 'Scheduled Run'}
                  sub={schedule === 'None' ? 'Manual only' : SCHEDULE_TEXT[schedule]}
                  tag="When"
                />
                <Connector onAdd={() => setMenu({ add: 'a' })} open={typeof menu === 'object' && menu?.add === 'a'} close={() => setMenu(null)} c={c} nav={nav} setToast={setToast} />
                <Node
                  tour="wf-analysis"
                  active={sel === 'analysis'}
                  pulse={running?.step === 'analysis'}
                  done={running?.step === 'output'}
                  onClick={() => setSel('analysis')}
                  icon={<Code2 size={15} />}
                  tint="bg-[#e9f9f1] text-[#16a34a]"
                  title={wf.analysisName}
                  sub={running?.step === 'analysis' ? `Running cell ${running.cell} of ${wf.cellCount}` : `${wf.cellCount} Cells`}
                  tag="Analysis"
                  footer={<CellsBadge wf={wf} />}
                />
                <Connector onAdd={() => setMenu({ add: 'b' })} open={typeof menu === 'object' && menu?.add === 'b'} close={() => setMenu(null)} c={c} nav={nav} setToast={setToast} />
                <Node
                  tour="wf-output"
                  active={sel === 'output'}
                  pulse={running?.step === 'output'}
                  onClick={() => setSel('output')}
                  icon={<LayoutDashboard size={15} />}
                  tint="bg-[#fff6e5] text-[#e8822a]"
                  title={wf.outputName}
                  sub="Dashboard"
                  tag="Output"
                  attached={
                    runs.length > 0 && (
                      <Link to={`/p/${c.id}/dash`} className="flex items-center gap-3 border-t border-line p-2 hover:bg-surface-2">
                        <span className="h-10 w-16 shrink-0 overflow-hidden rounded-[4px] border border-line">
                          <span className="block origin-top-left scale-[0.32]" style={{ width: 200, height: 125 }}>
                            <DashThumb c={c} />
                          </span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[12px] font-medium">View latest result</span>
                          <span className="block text-[11px] text-ink-3">{runs[0].when === 'just now' ? 'just now' : '8d ago'}</span>
                        </span>
                        <ArrowRight size={13} className="text-ink-4" />
                      </Link>
                    )
                  }
                />
              </div>
            </div>

            {/* Zoom + chat */}
            <div className="fixed bottom-4 z-10 ml-3 flex flex-col gap-1 rounded-[8px] border border-line bg-white p-1 shadow-sm lg:absolute lg:bottom-4 lg:left-3 lg:ml-0">
              <button aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(1.4, +(z + 0.1).toFixed(1)))} className="grid size-6 place-items-center rounded hover:bg-surface-2">
                <Plus size={13} />
              </button>
              <button aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.1).toFixed(1)))} className="grid size-6 place-items-center rounded hover:bg-surface-2">
                <Minus size={13} />
              </button>
              <button aria-label="Fit view" onClick={() => setZoom(1)} className="grid size-6 place-items-center rounded hover:bg-surface-2">
                <Maximize size={12} />
              </button>
            </div>
            <Link to={`/p/${c.id}/c/${c.chips[0].chatId}`} className="absolute right-3 bottom-4 z-10 inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-line bg-white px-2.5 text-[12px] shadow-sm hover:bg-surface-2">
              <MessageSquare size={13} /> Open in Chat
            </Link>
          </div>

          {sel && (
            <aside className="fade-up absolute inset-0 z-30 flex flex-col border-l border-line bg-white md:static md:w-[400px] md:shrink-0">
              {sel === 'trigger' && <TriggerPanel schedule={schedule} setSchedule={setSchedule} lastRun={lastRun} onClose={() => setSel(null)} />}
              {sel === 'analysis' && <AnalysisPanel wf={wf} onClose={() => setSel(null)} />}
              {sel === 'output' && <OutputPanel c={c} wf={wf} lastRun={lastRun} onClose={() => setSel(null)} />}
            </aside>
          )}
        </div>
      </div>

      {menu === 'history' && (
        <div className="fixed inset-0 z-50 bg-white/60" onMouseDown={() => setMenu(null)}>
          <aside onMouseDown={(e) => e.stopPropagation()} className="fade-up absolute inset-y-0 right-0 w-[520px] max-w-full border-l border-line bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-4 py-3 text-[13px]">
              <span>
                {wf.name} / <b className="font-semibold">History</b>
              </span>
              <span className="flex items-center gap-3 text-[11px] text-ink-3">
                0 versions
                <button onClick={() => setMenu(null)} aria-label="Close history" className="grid size-7 place-items-center rounded-[6px] border border-line text-ink-2">
                  <X size={14} />
                </button>
              </span>
            </div>
            <p className="px-4 py-3 text-[13px] text-ink-2">No versions yet.</p>
            {g.on && (
              <p className="mx-4 flex gap-2 rounded-[8px] bg-gravity-tint px-3 py-2 text-[12px] text-ink-2">
                <Sparkles size={13} className="mt-0.5 shrink-0 text-gravity" />
                Versions appear when someone edits a step. This project is Controlled, so edits wait as a draft until an admin approves them.
              </p>
            )}
          </aside>
        </div>
      )}

      {toast && (
        <div role="status" className="fade-up fixed bottom-4 left-1/2 z-[60] w-[calc(100%-32px)] max-w-[420px] -translate-x-1/2 rounded-[10px] bg-ink px-4 py-2.5 text-[13px] text-white shadow-xl">
          {toast}
        </div>
      )}
      <Tour id="workflow" steps={TOURS.workflow} />
    </GravityProvider>
  )
}

function SumRow({ icon, label, color, children }: { icon: ReactNode; label: string; color: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[86px_1fr] gap-2 py-2">
      <span className={cx('inline-flex h-5 items-center gap-1 self-start rounded bg-surface-2 px-1.5 text-[11px]', color)}>
        {icon} {label}
      </span>
      <span className="text-ink">{children}</span>
    </div>
  )
}

function Node(p: { tour: string; active: boolean; pulse?: boolean; done?: boolean; onClick: () => void; icon: ReactNode; tint: string; title: string; sub: string; tag: string; footer?: ReactNode; attached?: ReactNode }) {
  return (
    <div data-tour={p.tour} className={cx('w-[260px] overflow-hidden rounded-[10px] border bg-white shadow-sm transition-all', p.active ? 'border-orion ring-2 ring-orion/20' : p.pulse ? 'border-orion ring-4 ring-orion/15' : 'border-line')}>
      <button onClick={p.onClick} className="block w-full px-3 py-2.5 text-left hover:bg-surface-2/50">
        <span className="flex items-start gap-2.5">
          <span className={cx('grid size-8 shrink-0 place-items-center rounded-[8px]', p.tint)}>{p.pulse ? <Loader2 size={15} className="animate-spin" /> : p.done ? <CheckCircle2 size={15} /> : p.icon}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium">{p.title}</span>
            <span className="block truncate text-[11px] text-ink-3">{p.sub}</span>
          </span>
          <span className="shrink-0 rounded bg-surface-2 px-1.5 py-0.5 text-[10px] text-ink-3">{p.tag}</span>
        </span>
        {p.footer && <span className="mt-2 block border-t border-line pt-2">{p.footer}</span>}
      </button>
      {p.attached}
    </div>
  )
}

function Connector({ onAdd, open, close, c, nav, setToast }: { onAdd: () => void; open: boolean; close: () => void; c: Company; nav: ReturnType<typeof useNavigate>; setToast: (s: string) => void }) {
  const opts = [
    { label: 'Add Report Step', icon: <FileText size={13} />, tint: 'bg-[#fff6e5] text-[#e8822a]', prompt: 'Add a step that publishes a slide report after each run' },
    { label: 'Add Export Step', icon: <Sheet size={13} />, tint: 'bg-[#e6f7f7] text-[#0d9488]', prompt: 'Add a step that exports the results to a Google Sheet' },
    { label: 'Add Decision Step', icon: <GitFork size={13} />, tint: 'bg-[#f1edff] text-[#7c5cfa]', prompt: 'Add a decision step that only publishes when the KPIs change' },
  ]
  return (
    <div className="relative flex h-14 flex-col items-center">
      <span className="h-full w-px bg-line-2" />
      <button onClick={onAdd} aria-label="Add a step" className="absolute top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded-full border border-line-2 bg-white text-ink-3 hover:border-orion hover:text-orion">
        <Plus size={11} />
      </button>
      {open && (
        <Pop onClose={close} className="top-9 right-auto left-1/2 w-[200px] -translate-x-1/2">
          <div className="px-2 py-1 text-[11px] text-ink-3">Ask Orion to add</div>
          {opts.map((o) => (
            <button
              key={o.label}
              onClick={() => {
                close()
                setToast(`In Orion, this opens a chat where Orion builds the step: “${o.prompt}”.`)
                setTimeout(() => nav(`/p/${c.id}/c/${c.chips[0].chatId}?q=${encodeURIComponent(o.prompt)}`), 1400)
              }}
              className="flex w-full items-center gap-2 rounded-[6px] px-2 py-1.5 text-[13px] hover:bg-surface-2"
            >
              <span className={cx('grid size-5 place-items-center rounded-[5px]', o.tint)}>{o.icon}</span>
              {o.label}
            </button>
          ))}
        </Pop>
      )}
    </div>
  )
}

function Pop({ onClose, className, children }: { onClose: () => void; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && !ref.current.parentElement?.firstElementChild?.contains(e.target as Node) && onClose()
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('mousedown', h)
    window.addEventListener('keydown', k)
    return () => {
      document.removeEventListener('mousedown', h)
      window.removeEventListener('keydown', k)
    }
  }, [onClose])
  return (
    <div ref={ref} className={cx('fade-up absolute top-10 right-0 z-50 rounded-[10px] border border-line bg-white p-1.5 shadow-xl', className)}>
      {children}
    </div>
  )
}

function RunDetails({ wf, run, onBack }: { wf: WorkflowSpec; run: Run; onBack: () => void }) {
  return (
    <div>
      <div className="flex items-center gap-2 border-b border-line px-2 py-1.5 text-[12px]">
        <button onClick={onBack} aria-label="Back to run history" className="text-ink-3 hover:text-ink">
          <ArrowLeft size={13} />
        </button>
        Run Details
      </div>
      <div className="px-2 py-2">
        <div className="flex items-center gap-1.5 text-[12px] font-medium text-ok">
          <CheckCircle2 size={13} /> {run.status}
        </div>
        <div className="mt-0.5 text-[11px] text-ink-3">
          Manual run · {run.duration} · {run.when}
        </div>
      </div>
      <div className="px-2 pt-1 text-[10px] tracking-wide text-ink-3 uppercase">Steps (2)</div>
      {[
        { name: 'Notebook', dur: '' },
        { name: wf.outputName, dur: run.outputDuration, view: true },
      ].map((s) => (
        <div key={s.name} className="flex items-center gap-2 px-2 py-1.5 text-[12px]">
          <CheckCircle2 size={12} className="shrink-0 text-ok" />
          <span className="min-w-0 flex-1 truncate">{s.name}</span>
          {s.view && (
            <span className="inline-flex items-center gap-0.5 text-orion">
              View <ExternalLink size={10} />
            </span>
          )}
          <span className="text-ok">Completed</span>
          {s.dur && <span className="text-ink-3">{s.dur}</span>}
        </div>
      ))}
    </div>
  )
}

function PanelHead({ title, sub, onClose }: { title: string; sub: string; onClose: () => void }) {
  return (
    <div className="flex items-start justify-between border-b border-line px-4 py-3">
      <div>
        <div className="text-[14px] font-medium">{title}</div>
        <div className="text-[12px] text-ink-3">{sub}</div>
      </div>
      <button onClick={onClose} aria-label="Close step details" className="text-ink-3 hover:text-ink">
        <X size={16} />
      </button>
    </div>
  )
}

function TriggerPanel({ schedule, setSchedule, lastRun, onClose }: { schedule: Schedule; setSchedule: (s: Schedule) => void; lastRun: string | null; onClose: () => void }) {
  const g = useGravity()
  const opts: Schedule[] = ['None', 'Hourly', 'Daily', 'Weekly', 'Monthly', 'At times']
  return (
    <>
      <PanelHead title="When it runs" sub="Configure when this workflow runs automatically." onClose={onClose} />
      <div className="space-y-4 overflow-y-auto p-4">
        <div>
          <div className="mb-2 text-[12px] font-medium">Schedule</div>
          <div className="grid grid-cols-3 gap-1 rounded-[8px] bg-surface-2 p-1 sm:grid-cols-6">
            {opts.map((o) => (
              <button key={o} onClick={() => setSchedule(o)} className={cx('h-7 rounded-[6px] text-[11px] whitespace-nowrap', schedule === o ? 'bg-white font-medium shadow-sm' : 'text-ink-2')}>
                {o}
              </button>
            ))}
          </div>
          {schedule !== 'None' && (
            <div className="fade-up mt-2 flex items-center gap-2 rounded-[8px] border border-line px-3 py-2 text-[12px]">
              <Calendar size={13} className="text-ink-3" /> {SCHEDULE_TEXT[schedule]}
            </div>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-line pt-3 text-[12px]">
          <span className="inline-flex items-center gap-1.5 text-ink-2">
            <Clock size={13} /> Last Run
          </span>
          <span>{lastRun ?? 'Never'}</span>
        </div>
        {g.on && (
          <div className="flex gap-2 rounded-[8px] bg-gravity-tint px-3 py-2 text-[12px] leading-[17px] text-ink-2">
            <Sparkles size={13} className="mt-0.5 shrink-0 text-gravity" />
            <span>
              <b className="font-medium text-gravity">Gravity.</b> Dashboards built on “since launch” windows need a daily run, or the window stops moving and every number goes stale. Practice workspace: schedule changes here are not saved.
            </span>
          </div>
        )}
      </div>
    </>
  )
}

function AnalysisPanel({ wf, onClose }: { wf: WorkflowSpec; onClose: () => void }) {
  const [reexec, setReexec] = useState(true)
  const [srcOpen, setSrcOpen] = useState(true)
  const [tech, setTech] = useState(false)
  const [open, setOpen] = useState<Set<number>>(new Set())
  const cells = allCells(wf)
  return (
    <>
      <PanelHead title="Analysis Notebook" sub="Data sources, transformations, and notebook code." onClose={onClose} />
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        <div className="flex items-center justify-between rounded-[8px] border border-line px-3 py-2 text-[12px]">
          <span className="inline-flex items-center gap-1.5">
            <RefreshCw size={13} className="text-ink-3" /> Re-execute on run
          </span>
          <button role="switch" aria-checked={reexec} aria-label="Re-execute on run" onClick={() => setReexec((r) => !r)} className={cx('relative h-[18px] w-8 rounded-full transition-colors', reexec ? 'bg-ink' : 'bg-line-2')}>
            <span className={cx('absolute top-[2px] size-[14px] rounded-full bg-white transition-all', reexec ? 'left-[16px]' : 'left-[2px]')} />
          </button>
        </div>
        <div className="rounded-[8px] border border-line">
          <button onClick={() => setSrcOpen((o) => !o)} className="flex h-9 w-full items-center gap-2 px-3 text-[13px] font-medium">
            {srcOpen ? <ChevronDown size={13} /> : <ArrowRight size={13} />}
            <BarChart3 size={13} className="text-ink-3" /> Data Sources
            <span className="ml-auto rounded bg-surface-2 px-1.5 text-[11px] text-ink-3">{wf.sources.length}</span>
          </button>
          {srcOpen && (
            <div className="space-y-1.5 px-2 pb-2">
              {wf.sources.map((s) => (
                <SourceRow key={s.name} s={s} />
              ))}
            </div>
          )}
          {tech && (
            <div className="border-t border-line">
              <div className="flex h-9 items-center gap-2 px-3 text-[13px] font-medium">
                <Code2 size={13} className="text-ink-3" /> Code Cells
                <span className="ml-auto rounded bg-surface-2 px-1.5 text-[11px] text-ink-3">{wf.cellCount}</span>
              </div>
              <div className="space-y-1.5 px-2 pb-2">
                {cells.map((cl, i) => (
                  <CellRow key={i} c={cl} i={i} compact open={open.has(i)} onToggle={() => setOpen((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n })} />
                ))}
              </div>
            </div>
          )}
          <button onClick={() => setTech((t) => !t)} className="flex h-9 w-full items-center gap-1.5 border-t border-line px-3 text-[12px] text-ink-2 hover:bg-surface-2">
            {tech ? <ChevronUp size={13} /> : <ArrowRight size={13} />} {tech ? 'Hide technical details' : 'Show technical details'}
          </button>
        </div>
      </div>
    </>
  )
}

function OutputPanel({ c, wf, lastRun, onClose }: { c: Company; wf: WorkflowSpec; lastRun: string | null; onClose: () => void }) {
  const [title, setTitle] = useState(wf.outputName)
  return (
    <>
      <PanelHead title="Report Configuration" sub="How your analysis results are packaged and delivered." onClose={onClose} />
      <div className="flex-1 divide-y divide-line overflow-y-auto px-4 text-[12px]">
        <Section title="Recent Results" sub="Latest outputs from workflow runs">
          {lastRun ? (
            <Link to={`/p/${c.id}/dash`} className="flex items-center gap-2 rounded-[8px] border border-line px-3 py-2 hover:bg-surface-2">
              <CheckCircle2 size={13} className="text-ok" /> {lastRun}
              <ExternalLink size={12} className="ml-auto text-ink-3" />
            </Link>
          ) : (
            <p className="text-ink-3">No results yet. Run the workflow to publish one.</p>
          )}
        </Section>
        <Section title="Title">
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="h-9 w-full rounded-[8px] border border-line px-3 text-[13px] outline-none focus:border-ink-4" />
        </Section>
        <Section title="Dashboard Seed" sub="Each run republishes this dashboard spec; its cards fetch the latest data live. Edit the seed to change what every future run publishes.">
          <button className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-line px-3 text-[12px]">
            <Pencil size={12} /> Edit dashboard seed
          </button>
        </Section>
        <Section title="Publish URL" sub="The URL where the report can be viewed.">
          <div className="flex h-9 items-center rounded-[8px] border border-line px-3 text-ink-4">Click to set</div>
        </Section>
        <Section title="Who can see it" sub="Same as the workflow. Change it from the workflow's top bar." />
        <Section title="Context Sources" sub="The data sources and context used to generate the report">
          <div className="space-y-2 rounded-[8px] border border-line p-2">
            <div>
              <div className="flex items-center gap-1.5 text-ink-2">
                <Code2 size={12} /> Notebooks
              </div>
              <div className="mt-1 rounded bg-surface-2 px-2 py-1">{wf.analysisName}</div>
            </div>
            <div className="flex items-center justify-between border-t border-line pt-2 text-ink-2">
              <span className="inline-flex items-center gap-1.5">
                <FileText size={12} /> Context pages
              </span>
              <Link to={`/context/${c.id}`} className="text-orion">
                Add
              </Link>
            </div>
          </div>
        </Section>
        <Section title="Report Style" sub="Formatting, structure, length, tone, and emphasis for this report">
          <textarea placeholder="e.g. Lead with the decision, one chart per point, no jargon" className="h-16 w-full resize-none rounded-[8px] border border-line px-3 py-2 outline-none placeholder:text-ink-4" />
        </Section>
        <Section title="Report Context" sub="Key substantive material/framing the report should be built from">
          <textarea placeholder="e.g. The board cares about pipeline vs. plan, not lead volume" className="h-16 w-full resize-none rounded-[8px] border border-line px-3 py-2 outline-none placeholder:text-ink-4" />
        </Section>
        <div className="py-3">
          <span className="inline-flex items-center gap-1 text-[11px] text-ink-3">
            <Target size={11} /> Output type: Dashboard
          </span>
        </div>
      </div>
    </>
  )
}

function Section({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="space-y-2 py-3">
      <div>
        <div className="text-[13px] font-medium text-ink">{title}</div>
        {sub && <div className="text-ink-3">{sub}</div>}
      </div>
      {children}
    </div>
  )
}
