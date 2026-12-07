import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle, ArrowLeft, ArrowUp, Check, CheckCircle2, ChevronDown, ChevronRight, ChevronUp, Circle, Clock, Database, FileText, GitFork,
  History, LayoutGrid, Loader2, Maximize, MessageSquare, Minus, Pause, Play, Plus, RotateCcw, Search, Send, ShieldCheck, Sheet, SkipForward, Split,
  UserCheck, Workflow, X,
} from 'lucide-react'
import { GravityToggle } from '../gravity/Gravity'
import { OrionMark } from '../components/Shell'
import { projectById } from '../showcase'
import { branchesFor, entitiesFor, fmtv, nextRun, snapshotId, STATUS } from '../showcase/engine'
import type { Branch, BranchStep, Col, Entity, Project, Status, WorkflowDef } from '../showcase/types'
import { cadencePhrase, Drawer, isLive, Lineage, Narrative, Pill, plural, useRuns, WOULD } from '../showcase/ui'
import { STARTERS } from './ShowcaseProject'
import { cx } from '../lib/format'

/* Orion's workflow canvas for the client-workflow projects.
   Steps read top to bottom in plain words: When → Data → For each → Check → Decide → Write the report → Approve → Deliver.
   New workflows are built here too: four questions in the chat, each answer drops its steps onto the canvas. */

type NK = 'when' | 'data' | 'each' | 'check' | 'decide' | 'write' | 'approve' | 'deliver' | 'export'
const ORDER: NK[] = ['when', 'data', 'each', 'check', 'decide', 'write', 'approve', 'deliver', 'export']
const META: Record<NK, { icon: ReactNode; tint: string; tag: string }> = {
  when: { icon: <Clock size={15} />, tint: 'bg-[#f1edff] text-[#7c5cfa]', tag: 'When' },
  data: { icon: <Database size={15} />, tint: 'bg-[#e9f9f1] text-[#16a34a]', tag: 'Data' },
  each: { icon: <Split size={15} />, tint: 'bg-[#eef3ff] text-[#2f6bff]', tag: 'For each' },
  check: { icon: <ShieldCheck size={15} />, tint: 'bg-[#e6f7f7] text-[#0d9488]', tag: 'Check' },
  decide: { icon: <GitFork size={15} />, tint: 'bg-[#fdf0f6] text-[#d63384]', tag: 'Decide' },
  write: { icon: <FileText size={15} />, tint: 'bg-[#fff6e5] text-[#e8822a]', tag: 'Write the report' },
  approve: { icon: <UserCheck size={15} />, tint: 'bg-amber-50 text-amber-700', tag: 'Approve' },
  deliver: { icon: <Send size={15} />, tint: 'bg-[#e6f7f7] text-[#0d9488]', tag: 'Deliver' },
  export: { icon: <Sheet size={15} />, tint: 'bg-[#f0fdf4] text-[#15803d]', tag: 'Export' },
}
const sortNodes = (ks: NK[]) => [...new Set(ks)].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b))
const nodesFor = (w: WorkflowDef): NK[] => sortNodes(['when', 'data', 'each', 'check', ...(w.alertIf.startsWith('n/a') ? [] : (['decide'] as NK[])), 'write', ...(w.approval ? (['approve'] as NK[]) : []), 'deliver'])

const CADENCES = ['Every day, 07:00', 'Every Monday, 07:00', 'Monthly, 1st business day', 'Quarterly, after month close']

export function ViewToggle({ proj, wf, view }: { proj: string; wf: string; view: 'canvas' | 'overview' }) {
  return (
    <span className="flex rounded-[7px] border border-line p-0.5 text-[12px]">
      <Link to={`/s/${proj}/${wf}`} className={cx('inline-flex h-7 items-center gap-1 rounded-[5px] px-2', view === 'canvas' ? 'bg-surface-3 font-medium' : 'text-ink-3 hover:text-ink')}><Workflow size={12} /> Canvas</Link>
      <Link to={`/s/${proj}/${wf}/overview`} className={cx('inline-flex h-7 items-center gap-1 rounded-[5px] px-2', view === 'overview' ? 'bg-surface-3 font-medium' : 'text-ink-3 hover:text-ink')}><LayoutGrid size={12} /> Overview</Link>
    </span>
  )
}

export default function ShowcaseCanvas() {
  const { proj, wf } = useParams()
  const p = projectById(proj)
  const w = p?.workflows.find((x) => x.id === wf)
  if (!p || (!w && wf !== 'new')) return <Navigate to="/projects" replace />
  return <Canvas key={p.id + (wf ?? '')} p={p} base={w ?? null} />
}

/* ---------------- canvas ---------------- */

function Canvas({ p, base }: { p: Project; base: WorkflowDef | null }) {
  const [sp] = useSearchParams()
  const building = !base
  /* build-mode state: answers to the four questions */
  const [tpl, setTpl] = useState<WorkflowDef | null>(base)
  const [who, setWho] = useState<'all' | 'top' | 'me' | null>(base ? 'all' : null)
  const [cadence, setCadence] = useState<string | null>(base ? base.cadence : null)
  const [problem, setProblem] = useState<string | null>(base ? base.alertIf : null)
  const [nodes, setNodes] = useState<NK[]>(base ? nodesFor(base) : [])
  const [fresh, setFresh] = useState<NK | null>(null)
  const [chat, setChat] = useState(building)

  const live0 = base ? isLive(base) : false
  const [stage, setStage] = useState<'draft' | 'preview' | 'me' | 'live'>(live0 ? 'live' : 'draft')
  const [paused, setPaused] = useState(false)
  const [sel, setSel] = useState<NK | null>(null)
  const [selB, setSelB] = useState<string | null>(null)
  const [panel, setPanel] = useState<'results' | null>(null)
  const [menu, setMenu] = useState<null | 'history' | number>(null)
  const [summary, setSummary] = useState(true)
  const [zoom, setZoom] = useState(1)
  const [run, setRun] = useState<{ i: number; built: number } | null>(null)
  const [ranOnce, setRanOnce] = useState(live0)
  const [open, setOpen] = useState<Entity | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [fixed, setFixed] = useState<'' | 'retried' | 'skipped'>('')
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3400)
    return () => clearTimeout(t)
  }, [toast])

  /* the effective workflow: template + the user's answers */
  const w: WorkflowDef | null = useMemo(() => {
    if (!tpl) return null
    const n = who === 'top' ? Math.min(10, tpl.n) : who === 'me' ? tpl.n : tpl.n
    return { ...tpl, cadence: cadence ?? tpl.cadence, alertIf: problem ?? tpl.alertIf, n, sendsTo: who === 'me' ? 'You, one summary' : tpl.sendsTo }
  }, [tpl, who, cadence, problem])
  const es = useMemo(() => (p && tpl ? entitiesFor(p, tpl).slice(0, w?.n ?? 0) : []), [p, tpl, w?.n])
  const runs = useRuns(p, w ?? undefined, es)
  const noun = w ? w.onePer.split(',')[0] : 'client'
  const isPreview = stage === 'draft' || stage === 'preview'
  const shown = stage === 'preview' ? es.slice(0, 3) : es
  const tally = (s: Status) => shown.filter((e) => e.status === s).length

  const addNodes = (ks: NK[]) => {
    setNodes((n) => sortNodes([...n, ...ks]))
    setFresh(ks[ks.length - 1])
    timers.current.push(window.setTimeout(() => setFresh(null), 1200))
  }

  /* answering in build mode */
  const answerWhat = (t: WorkflowDef) => {
    setTpl(t)
    addNodes(['data', 'write'])
  }
  const answerWho = (x: 'all' | 'top' | 'me') => {
    setWho(x)
    addNodes(['each'])
  }
  const answerWhen = (c: string) => {
    setCadence(c)
    addNodes(['when'])
  }
  const answerProblem = (x: string) => {
    setProblem(x)
    addNodes(x === 'n/a' ? ['check', 'deliver'] : ['check', 'decide', 'approve', 'deliver'])
  }
  /* free text: match a template + cadence + threshold */
  const parse = (text: string) => {
    const SYN: [RegExp, string][] = [
      [/overspen|underspen|over budget|off track|pacing/, ' pacing pace budget plan'],
      [/numbers differ|don.t match|shopify|reconcil/, ' differ bridge shopify'],
      [/invoice|bill/, ' invoice billing billed'],
      [/\bio\b|io line|deliver(ed|y) vs|against delivery/, ' billed delivered'],
      [/payout|royalt|statement/, ' payout statement'],
      [/nacha|ach|return rate/, ' nacha return'],
      [/covenant|borrowing|lender|facility/, ' borrowing covenant facility'],
      [/call|churn|at risk|health/, ' health call'],
    ]
    const t = text.toLowerCase() + SYN.filter(([re]) => re.test(text.toLowerCase())).map(([, x]) => x).join('')
    const words = (s: string) => [...new Set(s.toLowerCase().split(/[^a-z]+/).filter((x) => x.length > 3))]
    const score = (x: WorkflowDef) => words(x.name).filter((s) => t.includes(s)).length * 3 + words(x.summary + ' ' + x.alertIf).filter((s) => t.includes(s)).length
    const best = [...p.workflows].sort((a, b) => score(b) - score(a))[0]
    answerWhat(best)
    answerWho(/just me|tell me|me in slack/.test(t) ? 'me' : 'all')
    const c = /every (day|morning)|daily/.test(t) ? CADENCES[0] : /monday|weekly|every week/.test(t) ? CADENCES[1] : /quarter/.test(t) ? CADENCES[3] : /month/.test(t) ? CADENCES[2] : best.cadence
    answerWhen(c)
    const pct = t.match(/(\d+(?:\.\d+)?)\s*%/)
    answerProblem(pct ? best.alertIf.replace(/\d+(\.\d+)?%/, pct[1] + '%') : best.alertIf)
  }
  useEffect(() => {
    const q = sp.get('q')
    if (!building || !q) return
    const t = window.setTimeout(() => parse(q), 400)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const complete = !!(tpl && who && cadence && problem)

  /* Run Now: steps light up in order; "For each" counts up; results open */
  const runNow = () => {
    if (!w || run || !complete) return
    setSel(null)
    setPanel(null)
    setSelB(null)
    const total = stage === 'draft' ? 3 : w.n
    const eachIdx = linear.indexOf('each')
    let t = 0
    linear.forEach((_, i) => {
      timers.current.push(window.setTimeout(() => setRun({ i, built: i > eachIdx ? total : 0 }), t))
      t += i === eachIdx ? 0 : 420
      if (i === eachIdx) {
        for (let b = 1; b <= total; b++) {
          timers.current.push(window.setTimeout(() => setRun({ i, built: b }), t))
          t += Math.max(18, 900 / total)
        }
        t += 200
      }
    })
    if (branches.length) {
      timers.current.push(window.setTimeout(() => setRun({ i: linear.length, built: total }), t))
      t += 900
      timers.current.push(window.setTimeout(() => setRun({ i: linear.length + 1, built: total }), t))
      t += 420
    }
    timers.current.push(window.setTimeout(() => {
      setRun(null)
      setRanOnce(true)
      if (stage === 'draft') setStage('preview')
      setPanel('results')
    }, t + 200))
  }

  const branches = w && nodes.includes('decide') ? branchesFor(w) : []
  const linear = branches.length ? nodes.filter((k) => !['write', 'approve', 'deliver', 'export'].includes(k)) : nodes
  const status = run ? 'Running' : ranOnce ? 'Succeeded' : 'No runs'
  const title = w ? (building ? `${w.name} (new)` : w.name) : 'New workflow'

  return (
    <div className="flex h-full min-h-[640px] flex-col">
      {/* header */}
      <header className="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line bg-white px-4 py-2 sm:px-6">
        <div className="flex min-w-0 items-center gap-3 text-[13px]">
          <Link to={`/s/${p.id}`} aria-label="Back to workflows" className="grid size-8 shrink-0 place-items-center rounded-full text-ink-3 hover:bg-surface-2 hover:text-ink"><ArrowLeft size={16} /></Link>
          <span className="truncate text-[15px] font-medium tracking-[-0.1px]">{title}</span>
          <span className={cx('inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium', stage === 'live' ? (paused ? 'bg-amber-50 text-amber-700' : 'bg-ok-tint text-ok') : 'bg-surface-2 text-ink-3')}>
            <span className={cx('size-1.5 rounded-full', stage === 'live' ? (paused ? 'bg-amber-500' : 'bg-ok') : 'bg-amber-500')} />
            {stage === 'live' ? (paused ? 'Paused' : 'Scheduled') : 'Draft'}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {!building && <span className="hidden md:inline-flex"><ViewToggle proj={p.id} wf={w!.id} view="canvas" /></span>}
          <span className={cx('hidden h-8 items-center gap-1.5 px-1 text-[12px] lg:inline-flex', status === 'No runs' && '!hidden', status === 'Running' ? 'text-orion' : 'text-ink-3')}>
            {status === 'Running' ? <Loader2 size={13} className="animate-spin" /> : status === 'Succeeded' ? <CheckCircle2 size={13} /> : <Circle size={13} />} {status}
          </span>
          <div className="relative">
            <button onClick={() => setMenu(menu === 'history' ? null : 'history')} disabled={!ranOnce} aria-label="Run history" title="Run history" className="grid size-9 place-items-center rounded-full text-ink-2 hover:bg-surface-2 disabled:opacity-30">
              <History size={16} />
            </button>
            {menu === 'history' && w && (
              <div className="fade-up absolute top-10 right-0 z-50 w-[340px] max-w-[90vw] rounded-[10px] border border-line bg-white p-1.5 shadow-xl">
                <div className="flex items-center justify-between px-2 py-1.5 text-[11px] text-ink-3"><span className="font-medium text-ink-2">Run history</span><button onClick={() => setMenu(null)} aria-label="Close"><X size={13} /></button></div>
                {(stage === 'live' ? runs : runs.slice(0, 1)).map((r, i) => (
                  <div key={i} className="rounded-[7px] px-2 py-2 hover:bg-surface-2">
                    <button onClick={() => (setMenu(null), setPanel('results'))} className="flex w-full items-center gap-2 text-left">
                      <CheckCircle2 size={14} className="shrink-0 text-ok" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[12px] font-medium">{r.d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}{i === 0 ? ' · latest' : ''}</span>
                        <span className="block text-[11px] text-ink-3">{(Object.keys(r.c) as Status[]).filter((s) => r.c[s]).map((s) => `${r.c[s]} ${STATUS[s].label.toLowerCase()}`).join(' · ')}</span>
                      </span>
                      <ChevronRight size={13} className="text-ink-4" />
                    </button>
                    {r.failed > 0 && stage === 'live' && (
                      <div className="mt-1.5 rounded-[6px] bg-amber-50 px-2 py-1.5 text-[11px] leading-[15px] text-amber-900">
                        <div className="flex gap-1.5"><AlertTriangle size={12} className="mt-px shrink-0" /> The {noun} report for {r.failed} {plural(noun, r.failed)} didn’t send because {r.reason}.</div>
                        {i === 1 && !fixed && (
                          <div className="mt-1.5 flex gap-1.5 pl-[18px]">
                            <button onClick={() => (setFixed('retried'), setToast('Retried: both reports sent.'))} className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 font-medium"><RotateCcw size={11} /> Retry</button>
                            <button onClick={() => (setFixed('skipped'), setToast(`Skipped those ${plural(noun, 2)} for this run.`))} className="inline-flex items-center gap-1 rounded px-2 py-0.5"><SkipForward size={11} /> Skip these {plural(noun, 2)}</button>
                          </div>
                        )}
                        {(i !== 1 || fixed) && <div className="mt-0.5 pl-[18px] text-ink-3">{i === 1 && fixed === 'skipped' ? 'Skipped' : 'Fixed and resent'}</div>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
          {stage === 'live' && (
            <button onClick={() => (setPaused((x) => !x), setToast(paused ? 'Resumed. Next run goes out on schedule.' : 'Paused. Nothing will send until you resume.'))} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] text-ink-2 hover:bg-surface-2">
              {paused ? <Play size={13} /> : <Pause size={13} />} {paused ? 'Resume' : 'Pause'}
            </button>
          )}
          <button onClick={runNow} disabled={!!run || !complete} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-[13px] font-medium text-white hover:bg-ink/90 disabled:opacity-30">
            {run ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />} {stage === 'draft' ? `Preview 3 ${plural(noun, 3)}` : 'Run Now'}
          </button>
          <span className="hidden xl:inline-flex"><GravityToggle /></span>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1">
        {/* build chat */}
        {chat && (
          <BuildChat
            p={p} tpl={tpl} who={who} cadence={cadence} problem={problem} complete={complete} w={w}
            onWhat={answerWhat} onWho={answerWho} onWhen={answerWhen} onProblem={answerProblem} onText={parse}
            onClose={() => setChat(false)} onRun={runNow}
          />
        )}

        {/* canvas */}
        <div
          className="group/canvas relative min-w-0 flex-1 overflow-auto bg-white"
          style={{ backgroundColor: '#fbfbfa', backgroundImage: 'radial-gradient(#e4e4e1 1px, transparent 1px)', backgroundSize: '20px 20px' }}
          onClick={(e) => e.target === e.currentTarget && setSel(null)}
        >
          {/* Brief */}
          <div className={cx('relative z-10 m-4 max-w-[360px] md:absolute md:top-6 md:left-6 md:m-0 md:w-[340px]', chat && 'lg:hidden')}>
            {w ? (
              <Brief p={p} w={w} es={es} noun={noun} live={stage === 'live'} paused={paused} ranOnce={ranOnce} open={summary} toggle={() => setSummary((x) => !x)} />
            ) : (
              <div className="rounded-[16px] border border-line bg-white p-5 text-[13px] leading-[20px] text-ink-3 shadow-[0_1px_2px_rgb(0_0_0/0.03)]">Answer the questions on the left. Each answer adds its steps to the canvas.</div>
            )}
            {stage !== 'live' && w && complete && (
              <SafeLaunch stage={stage} noun={noun} w={w} onPreview={runNow} onMe={() => (setStage('me'), setToast(`First run sent to your inbox only. No ${noun} received anything.`))} onLive={() => (setStage('live'), setToast(w.n > 25 ? `Scheduled. ${w.n} recipients, so your Orion contact will join the first live send.` : 'Scheduled. You can pause it any time.'))} />
            )}
          </div>

          {/* nodes */}
          <div className={cx('flex min-h-full w-max min-w-full justify-center px-6 pt-8 pb-28 md:pt-14 md:pl-[388px]', chat && 'lg:pl-6')} style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}>
            <div className="flex flex-col items-center">
              {nodes.length === 0 && (
                <div className="grid w-[280px] place-items-center rounded-[12px] border-2 border-dashed border-line-2 bg-white/80 px-5 py-8 text-center text-[13px] text-ink-3">
                  <Workflow size={18} className="mb-2 text-ink-4" />
                  Your workflow appears here as you answer. Each answer adds a step.
                </div>
              )}
              {linear.map((k, i) => (
                <div key={k} className="flex flex-col items-center">
                  {i > 0 && <Connector onAdd={() => setMenu(menu === i ? null : i)} open={menu === i} close={() => setMenu(null)} onPick={(kind) => (addNodes([kind]), setMenu(null), setSel(kind), setToast(`${META[kind].tag} step added.`))} have={nodes} />}
                  {w && (
                    <NodeCard
                      k={k} p={p} w={w} es={es} who={who}
                      active={sel === k} fresh={fresh === k}
                      running={!!run && run.i === i} done={!!run && run.i > i}
                      built={run && k === 'each' ? run.built : null}
                      total={stage === 'draft' ? 3 : w.n}
                      ranOnce={ranOnce}
                      onClick={() => (setSelB(null), setSel(sel === k ? null : k))}
                      onResults={() => setPanel('results')}
                    />
                  )}
                </div>
              ))}
              {w && branches.length > 0 && (
                <>
                  <BranchBlock
                    branches={branches} es={es} noun={noun} preview={stage !== 'live'}
                    running={!!run && run.i === linear.length} done={(!!run && run.i > linear.length) || (!run && ranOnce)}
                    sel={selB} onPick={(id) => (setSel(null), setPanel(null), setSelB(selB === id ? null : id))}
                  />
                  <LogNode w={w} es={es} noun={noun} running={!!run && run.i === linear.length + 1} ranOnce={ranOnce} onResults={() => (setSelB(null), setPanel('results'))} />
                  {nodes.includes('export') && (
                    <div className="flex flex-col items-center">
                      <span className="h-6 w-px bg-line-2" />
                      <NodeCard k="export" p={p} w={w} es={es} who={who} active={sel === 'export'} fresh={fresh === 'export'} running={false} done={false} built={null} total={w.n} ranOnce={ranOnce} onClick={() => setSel(sel === 'export' ? null : 'export')} onResults={() => setPanel('results')} />
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* zoom + chat */}
          <div className="fixed right-4 bottom-16 z-20 flex flex-col overflow-hidden rounded-[12px] border border-line bg-white shadow-[0_2px_8px_-2px_rgb(0_0_0/0.08)] lg:absolute">
            {[[<Plus size={13} key="p" />, () => setZoom((z) => Math.min(1.3, z + 0.1)), 'Zoom in'], [<Minus size={13} key="m" />, () => setZoom((z) => Math.max(0.6, z - 0.1)), 'Zoom out'], [<Maximize size={12} key="f" />, () => setZoom(1), 'Fit']].map(([icon, fn, l]) => (
              <button key={l as string} onClick={fn as () => void} aria-label={l as string} className="grid size-8 place-items-center text-ink-3 hover:bg-surface-2">{icon as ReactNode}</button>
            ))}
          </div>
          {!chat && (
            <button onClick={() => setChat(true)} className="fixed right-4 bottom-4 z-20 inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white px-4 text-[13px] font-medium shadow-[0_2px_8px_-2px_rgb(0_0_0/0.08),0_12px_24px_-12px_rgb(0_0_0/0.15)] hover:bg-surface-2 lg:absolute">
              <MessageSquare size={14} /> {building ? 'Build with Orion' : 'Open in Chat'}
            </button>
          )}
        </div>

        {/* step panel */}
        {selB && w && !panel && !sel && (() => {
          const b = branches.find((x) => x.id === selB)
          return b ? <BranchPanel b={b} w={w} es={es} noun={noun} preview={stage !== 'live'} onClose={() => setSelB(null)} openEntity={setOpen} /> : null
        })()}
        {sel && w && !panel && <StepPanel k={sel} p={p} w={w} es={es} stage={stage} onClose={() => setSel(null)} setCadence={setCadence} openEntity={setOpen} />}
        {panel === 'results' && w && (
          <ResultsPanel p={p} w={w} es={shown} preview={isPreview} stage={stage} tally={tally} onClose={() => setPanel(null)} openEntity={setOpen} />
        )}
      </div>

      {open && w && <Drawer p={p} w={w} e={open} onClose={() => setOpen(null)} live={stage === 'live'} />}
      {toast && <div className="fade-up fixed bottom-16 left-1/2 z-[70] max-w-[92vw] -translate-x-1/2 rounded-[10px] bg-ink px-4 py-2.5 text-[13px] text-white shadow-xl">{toast}</div>}
    </div>
  )
}

/* ---------------- branches ---------------- */

const TONE: Record<Branch['tone'], { chip: string; dot: string; line: string }> = {
  red: { chip: 'border-red-100 bg-red-50/60 text-red-700', dot: 'bg-red-500', line: 'bg-line-2' },
  amber: { chip: 'border-amber-100 bg-amber-50/60 text-amber-800', dot: 'bg-amber-500', line: 'bg-line-2' },
  ok: { chip: 'border-ok/20 bg-ok-tint/50 text-ok', dot: 'bg-ok', line: 'bg-line-2' },
  gravity: { chip: 'border-gravity/20 bg-gravity-tint/50 text-gravity', dot: 'bg-gravity', line: 'bg-line-2' },
}
const STEP_META: Record<BranchStep['kind'], { icon: ReactNode; tint: string }> = {
  alert: { icon: <AlertTriangle size={13} />, tint: 'bg-red-50 text-red-600' },
  hold: { icon: <Pause size={13} />, tint: 'bg-amber-50 text-amber-700' },
  approve: { icon: <UserCheck size={13} />, tint: 'bg-amber-50 text-amber-700' },
  write: { icon: <FileText size={13} />, tint: 'bg-[#fff6e5] text-[#e8822a]' },
  deliver: { icon: <Send size={13} />, tint: 'bg-[#e6f7f7] text-[#0d9488]' },
  escalate: { icon: <AlertTriangle size={13} />, tint: 'bg-red-100 text-red-700' },
  log: { icon: <History size={13} />, tint: 'bg-surface-2 text-ink-3' },
  fix: { icon: <RotateCcw size={13} />, tint: 'bg-gravity-tint text-gravity' },
}

function BranchBlock({ branches, es, running, done, sel, onPick }: { branches: Branch[]; es: Entity[]; noun?: string; preview?: boolean; running: boolean; done: boolean; sel: string | null; onPick: (id: string) => void }) {
  const COL = 248, GAP = 28
  const width = branches.length * COL + (branches.length - 1) * GAP
  const half = COL / 2
  return (
    <div className="flex flex-col items-center">
      <span className="h-5 w-px bg-line-2" />
      <div className="relative" style={{ width }}>
        {branches.length > 1 && <span className="absolute top-0 h-px bg-line-2" style={{ left: half, right: half }} />}
        <div className="flex items-stretch" style={{ gap: GAP }}>
          {branches.map((b) => {
            const n = es.filter(b.test).length
            const t = TONE[b.tone]
            return (
              <div key={b.id} className="flex flex-col items-center" style={{ width: COL }}>
                <span className="h-4 w-px bg-line-2" />
                <button onClick={() => onPick(b.id)} className={cx('w-full rounded-[12px] border px-3.5 py-2.5 text-left transition-all', t.chip, sel === b.id && 'ring-4 ring-orion/10', running && 'animate-pulse')}>
                  <span className="flex items-center gap-2 text-[12.5px] font-semibold"><span className={cx('size-2 rounded-full', t.dot)} />{b.label}<span className="ml-auto text-[11.5px] font-medium tabular-nums opacity-80">{n}</span></span>
                  <span className="mt-0.5 block truncate text-[11.5px] font-normal text-ink-3">If {b.rule.charAt(0).toLowerCase() + b.rule.slice(1)}</span>
                </button>
                {b.steps.map((st, j) => (
                  <div key={j} className="flex w-full flex-col items-center">
                    <span className={cx('h-5 w-px', t.line)} />
                    <button onClick={() => onPick(b.id)} className={cx('flex w-full items-center gap-3 rounded-[12px] border bg-white px-3.5 py-2.5 text-left shadow-[0_1px_2px_rgb(0_0_0/0.04),0_6px_16px_-10px_rgb(0_0_0/0.10)]', sel === b.id ? 'border-orion/50' : 'border-line hover:border-line-2')}>
                      <span className={cx('grid size-8 shrink-0 place-items-center rounded-[9px]', STEP_META[st.kind].tint)}>{done && n ? <CheckCircle2 size={13} /> : STEP_META[st.kind].icon}</span>
                      <span className="min-w-0">
                        <span className="block truncate text-[12.5px] font-medium">{st.title}</span>
                        <span className="block truncate text-[11.5px] text-ink-3">{st.sub}</span>
                      </span>
                    </button>
                  </div>
                ))}
                <span className="h-5 w-px flex-1 bg-line-2" />
              </div>
            )
          })}
        </div>
        {branches.length > 1 && <span className="absolute bottom-0 h-px bg-line-2" style={{ left: half, right: half }} />}
      </div>
    </div>
  )
}

function LogNode({ w, es, noun, running, ranOnce, onResults }: { w: WorkflowDef; es: Entity[]; noun: string; running: boolean; ranOnce: boolean; onResults: () => void }) {
  return (
    <div className="flex flex-col items-center">
      <span className="h-5 w-px bg-line-2" />
      <div className={cx('w-[300px] overflow-hidden rounded-[14px] border bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04),0_6px_16px_-10px_rgb(0_0_0/0.10)]', running ? 'border-orion ring-4 ring-orion/15' : 'border-line')}>
        <div className="flex items-center gap-3 px-4 py-3.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-surface-2 text-ink-2">{running ? <Loader2 size={15} className="animate-spin" /> : <History size={15} />}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-[10.5px] font-medium tracking-[0.05em] text-ink-4 uppercase">Log</span>
            <span className="mt-0.5 block truncate text-[13.5px] font-medium">Save the run</span>
            <span className="block truncate text-[12px] text-ink-3">Every path logged, reruns match</span>
          </span>
        </div>
        {ranOnce && (
          <button onClick={onResults} className="flex w-full items-center gap-2.5 border-t border-line px-3 py-2 text-left hover:bg-surface-2/50">
            <span className="grid h-9 w-14 shrink-0 place-items-center rounded-[4px] border border-line bg-[#141a2e]"><span className="flex h-4 items-end gap-px">{[3, 4, 2, 5, 4].map((h, i) => <span key={i} className="w-1 rounded-t-[1px] bg-[#5b7cfa]" style={{ height: h * 3 }} />)}</span></span>
            <span className="min-w-0 flex-1"><span className="block text-[12px] font-medium">View latest results</span><span className="block text-[11px] text-ink-3">{es.length} {plural(noun, es.length)} · {w.deliverable}</span></span>
            <ChevronRight size={13} className="text-ink-4" />
          </button>
        )}
      </div>
    </div>
  )
}

function BranchPanel({ b, w, es, noun, preview, onClose, openEntity }: { b: Branch; w: WorkflowDef; es: Entity[]; noun: string; preview: boolean; onClose: () => void; openEntity: (e: Entity) => void }) {
  const list = es.filter(b.test)
  return (
    <PanelShell title={b.label} sub={`${list.length} of ${es.length} ${plural(noun, es.length)} take this path`} onClose={onClose}>
      <div className={cx('rounded-[8px] border px-3 py-2 text-[12.5px]', TONE[b.tone].chip)}>If {b.rule.charAt(0).toLowerCase() + b.rule.slice(1)}</div>
      <div className="mt-4 mb-1.5 text-[11px] font-medium tracking-wide text-ink-3 uppercase">Then</div>
      <ol className="space-y-1.5">
        {b.steps.map((st, i) => (
          <li key={i} className="flex items-center gap-2 text-[12.5px]">
            <span className={cx('grid size-6 shrink-0 place-items-center rounded-[6px]', STEP_META[st.kind].tint)}>{STEP_META[st.kind].icon}</span>
            <span><b className="font-medium">{st.title}</b> <span className="text-ink-3">· {st.sub}</span></span>
          </li>
        ))}
      </ol>
      <div className="mt-4 mb-1.5 text-[11px] font-medium tracking-wide text-ink-3 uppercase">{preview ? 'Would take this path' : 'Took this path last run'}</div>
      <div className="divide-y divide-line rounded-[8px] border border-line">
        {list.map((e) => (
          <button key={e.id} onClick={() => openEntity(e)} className="block w-full px-3 py-2 text-left text-[12px] hover:bg-surface-2">
            <span className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate font-medium">{e.name}</span><span className="font-mono tabular-nums text-ink-2">{fmtv(e.v[w.cols[0].key], w.cols[0].fmt)}</span></span>
            <span className="mt-0.5 line-clamp-1 block text-[11px] text-ink-3">{e.note}</span>
          </button>
        ))}
        {!list.length && <p className="px-3 py-4 text-[12px] text-ink-3">No {plural(noun, 2)} took this path in the latest run. The path stays ready.</p>}
      </div>
    </PanelShell>
  )
}

/* ---------------- pieces ---------------- */

function Brief({ p, w, es, noun, live, paused, ranOnce, open, toggle }: { p: Project; w: WorkflowDef; es: Entity[]; noun: string; live: boolean; paused: boolean; ranOnce: boolean; open: boolean; toggle: () => void }) {
  const nr = nextRun(w.cadence)
  const paths = branchesFor(w)
  const head = !live ? 'Not scheduled yet' : paused ? 'Paused' : nr.when ? nr.label.replace(/^in /, 'In ') : 'When triggered'
  const facts: [string, string][] = [
    ['Runs', w.cadence],
    ['Problem if', w.alertIf.startsWith('n/a') ? 'Nothing. It always sends' : w.alertIf],
    ['Sends', `${w.deliverable} to ${w.sendsTo}`],
    ['Data', `${w.sources.length} tables in ${p.warehouse}, read-only`],
  ]
  return (
    <div className="rounded-[16px] border border-line bg-white shadow-[0_1px_2px_rgb(0_0_0/0.03),0_8px_24px_-12px_rgb(0_0_0/0.08)]">
      <button onClick={toggle} className="flex w-full items-start justify-between gap-3 px-5 pt-5 pb-4 text-left">
        <span>
          <span className="block text-[11px] font-medium tracking-[0.04em] text-ink-3 uppercase">{live && !paused ? 'Next run' : 'Status'}</span>
          <span className="mt-1 block text-[24px] leading-[28px] font-semibold tracking-[-0.4px]">{head}</span>
          {live && !paused && nr.when && <span className="mt-1 block text-[12px] text-ink-3">{nr.exact}</span>}
        </span>
        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full text-ink-3 hover:bg-surface-2">{open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}</span>
      </button>
      {open && (
        <>
          <p className="px-5 pb-5 text-[13.5px] leading-[22px] text-ink-2">
            {w.summary} It runs <span className="text-ink">{cadencePhrase(w.cadence)}</span> and covers <span className="text-ink">{w.n === 1 ? `your one ${noun}` : `all ${w.n.toLocaleString()} ${plural(noun, w.n)}`}</span>.
          </p>
          {paths.length > 1 && (
            <div className="border-t border-line px-5 py-4">
              <div className="mb-2.5 text-[11px] font-medium tracking-[0.04em] text-ink-3 uppercase">{live || ranOnce ? 'Last run' : 'On your data, it would'}</div>
              <ul className="space-y-2">
                {paths.map((b) => {
                  const n = es.filter(b.test).length
                  return (
                    <li key={b.id} className="flex items-center gap-2.5 text-[13px]">
                      <span className={cx('size-2 shrink-0 rounded-full', b.tone === 'red' ? 'bg-red-500' : b.tone === 'amber' ? 'bg-amber-500' : b.tone === 'gravity' ? 'bg-gravity' : 'bg-ok')} />
                      <span className="min-w-0 flex-1 truncate text-ink-2">{b.label}</span>
                      <span className="font-medium tabular-nums">{n}</span>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
          <dl className="space-y-3 border-t border-line px-5 py-4 text-[12.5px] leading-[18px]">
            {facts.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[76px_1fr] gap-3">
                <dt className="text-ink-3">{k}</dt>
                <dd className="text-ink-2">{v}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </div>
  )
}

function SafeLaunch({ stage, noun, w, onPreview, onMe, onLive }: { stage: string; noun: string; w: WorkflowDef; onPreview: () => void; onMe: () => void; onLive: () => void }) {
  const steps = [`Preview 3 ${plural(noun, 3)}`, 'First real run to you only', `Send to every ${noun}`]
  const idx = stage === 'draft' ? 0 : stage === 'preview' ? 1 : 2
  const btn = 'mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-ink text-[13px] font-medium text-white hover:bg-ink/90'
  return (
    <div className="mt-3 rounded-[16px] border border-line bg-white p-5 shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
      <div className="text-[11px] font-medium tracking-[0.04em] text-ink-3 uppercase">Launch safely</div>
      <ol className="mt-3 space-y-2.5 text-[13px]">
        {steps.map((s, i) => (
          <li key={s} className="flex items-center gap-3">
            <span className={cx('grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-semibold', i < idx ? 'bg-ok text-white' : i === idx ? 'bg-ink text-white' : 'border border-line-2 text-ink-4')}>{i < idx ? <Check size={11} /> : i + 1}</span>
            <span className={cx(i === idx ? 'text-ink' : i < idx ? 'text-ink-3 line-through decoration-ink-4' : 'text-ink-3')}>{s}</span>
          </li>
        ))}
      </ol>
      {stage === 'draft' && <button onClick={onPreview} className={btn}><Play size={13} /> Preview 3 {plural(noun, 3)}</button>}
      {stage === 'preview' && <button onClick={onMe} className={btn}><Send size={13} /> Send the first run to me</button>}
      {stage === 'me' && <button onClick={onLive} className={btn}><Check size={13} /> Looks good, go live</button>}
      {stage === 'me' && w.n > 25 && <p className="mt-3 text-[12px] leading-[17px] text-ink-3">This goes to {w.n} recipients, so someone from Orion will join you for the first live send.</p>}
    </div>
  )
}

function Connector({ onAdd, open, close, onPick, have }: { onAdd: () => void; open: boolean; close: () => void; onPick: (k: NK) => void; have: NK[] }) {
  const opts: { k: NK; label: string }[] = [
    { k: 'decide', label: 'Only act when a rule fires' },
    { k: 'approve', label: 'Ask me before sending' },
    { k: 'export', label: 'Export results to a Sheet' },
  ]
  return (
    <div className="relative flex h-14 flex-col items-center">
      <span className="h-full w-px bg-line-2" />
      <button onClick={onAdd} aria-label="Add a step" className="absolute top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full border border-line bg-white text-ink-4 opacity-0 shadow-sm transition-opacity group-hover/canvas:opacity-100 hover:border-orion hover:text-orion focus:opacity-100"><Plus size={11} /></button>
      {open && (
        <div className="fade-up absolute top-9 left-1/2 z-30 w-[230px] -translate-x-1/2 rounded-[10px] border border-line bg-white p-1.5 shadow-xl">
          <div className="flex items-center justify-between px-2 py-1 text-[11px] text-ink-3">Add a step <button onClick={close} aria-label="Close"><X size={12} /></button></div>
          {opts.map((o) => (
            <button key={o.k} disabled={have.includes(o.k)} onClick={() => onPick(o.k)} className="flex w-full items-center gap-2 rounded-[6px] px-2 py-1.5 text-left text-[12.5px] hover:bg-surface-2 disabled:opacity-40">
              <span className={cx('grid size-6 shrink-0 place-items-center rounded-[6px]', META[o.k].tint)}>{META[o.k].icon}</span>
              <span className="min-w-0"><span className="block font-medium">{META[o.k].tag}</span><span className="block text-[11px] text-ink-3">{have.includes(o.k) ? 'Already in this workflow' : o.label}</span></span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function NodeCard(props: { k: NK; p: Project; w: WorkflowDef; es: Entity[]; who: string | null; active: boolean; fresh: boolean; running: boolean; done: boolean; built: number | null; total: number; ranOnce: boolean; onClick: () => void; onResults: () => void }) {
  const { k, p, w, es, active, fresh, running, done, built, total, ranOnce } = props
  const noun = w.onePer.split(',')[0]
  const c: Record<Status, number> = { sent: 0, review: 0, alert: 0, flag: 0, quiet: 0 }
  es.forEach((e) => c[e.status]++)
  const content: Record<NK, { title: string; sub: string; footer?: ReactNode }> = {
    when: { title: w.cadence, sub: w.trigger },
    data: {
      title: `${w.sources.length} tables in ${p.warehouse}`,
      sub: 'Read-only',
      footer: <span className="flex flex-wrap gap-1">{w.sources.map((s) => <span key={s.name} className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-ink-2">{s.table.split('.').pop()}</span>)}</span>,
    },
    each: {
      title: props.who === 'me' ? 'One summary for you' : `For each ${noun}`,
      sub: `${w.n} ${plural(noun, w.n)} · one result each`,
      footer: built !== null ? (
        <span className="block">
          <span className="flex justify-between text-[11px] text-ink-3"><span>Building</span><span>{built} of {total}</span></span>
          <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-surface-3"><span className="block h-full rounded-full bg-orion transition-all" style={{ width: `${(built / total) * 100}%` }} /></span>
        </span>
      ) : ranOnce ? (
        <span className="flex h-1.5 overflow-hidden rounded-full bg-surface-3">
          {(Object.keys(c) as Status[]).map((s) => (c[s] ? <span key={s} className={STATUS[s].dot} style={{ width: `${(c[s] / es.length) * 100}%` }} /> : null))}
        </span>
      ) : undefined,
    },
    check: { title: `${w.checks.length} check${w.checks.length > 1 ? 's' : ''} before sending`, sub: w.checks.map((x) => x.name).join(' · ') },
    decide: { title: 'Flag it if…', sub: w.alertIf },
    write: {
      title: w.deliverable,
      sub: 'Written by Orion · every number traced',
      footer: ranOnce ? (
        <span role="button" onClick={(e) => (e.stopPropagation(), props.onResults())} className="flex items-center gap-2.5">
          <span className="grid h-9 w-14 shrink-0 place-items-center rounded-[4px] border border-line bg-[#141a2e]"><span className="flex h-4 items-end gap-px">{[3, 4, 2, 5, 4].map((h, i) => <span key={i} className="w-1 rounded-t-[1px] bg-[#5b7cfa]" style={{ height: h * 3 }} />)}</span></span>
          <span className="min-w-0 flex-1"><span className="block text-[12px] font-medium">View latest results</span><span className="block text-[11px] text-ink-3">{es.length} {plural(noun, es.length)}</span></span>
          <ChevronRight size={13} className="text-ink-4" />
        </span>
      ) : undefined,
    },
    approve: { title: 'A person approves first', sub: ranOnce ? `${c.review + c.flag} waiting for approval` : 'Held items wait for you' },
    deliver: { title: w.sendsTo.split(',')[0], sub: w.deliverable + (w.alertIf.startsWith('n/a') ? '' : ' · alerts only when a rule fires') },
    export: { title: 'Google Sheet', sub: 'One row per ' + noun },
  }
  const x = content[k]
  return (
    <div className={cx('w-[300px] overflow-hidden rounded-[14px] border bg-white transition-all shadow-[0_1px_2px_rgb(0_0_0/0.04),0_6px_16px_-10px_rgb(0_0_0/0.10)]', active ? 'border-orion ring-4 ring-orion/10' : running ? 'border-orion ring-4 ring-orion/15' : fresh ? 'fade-up border-gravity ring-4 ring-gravity/15' : 'border-line hover:border-line-2')}>
      <button onClick={props.onClick} className="block w-full px-4 py-3.5 text-left">
        <span className="flex items-center gap-3">
          <span className={cx('grid size-9 shrink-0 place-items-center rounded-[10px]', META[k].tint)}>{running ? <Loader2 size={15} className="animate-spin" /> : done ? <CheckCircle2 size={15} /> : META[k].icon}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-[10.5px] font-medium tracking-[0.05em] text-ink-4 uppercase">{META[k].tag}</span>
            <span className="mt-0.5 block truncate text-[13.5px] font-medium">{x.title}</span>
            <span className="block truncate text-[12px] text-ink-3">{x.sub}</span>
          </span>
        </span>
        {x.footer && <span className="mt-3 block border-t border-line pt-3">{x.footer}</span>}
      </button>
    </div>
  )
}

function PanelShell({ title, sub, onClose, children, wide }: { title: string; sub: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <aside className={cx('fixed inset-0 z-40 flex flex-col overflow-hidden bg-white lg:static lg:z-auto lg:border-l lg:border-line', wide ? 'lg:w-[560px]' : 'lg:w-[380px]')}>
      <div className="flex items-start justify-between border-b border-line px-4 py-3">
        <div className="min-w-0">
          <div className="text-[14px] font-medium">{title}</div>
          <div className="text-[12px] text-ink-3">{sub}</div>
        </div>
        <button onClick={onClose} aria-label="Close step details" className="text-ink-3 hover:text-ink"><X size={16} /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">{children}</div>
    </aside>
  )
}

function StepPanel({ k, p, w, es, stage, onClose, setCadence, openEntity }: { k: NK; p: Project; w: WorkflowDef; es: Entity[]; stage: string; onClose: () => void; setCadence: (c: string) => void; openEntity: (e: Entity) => void }) {
  const [col, setCol] = useState<Col | null>(null)
  const noun = w.onePer.split(',')[0]
  const e0 = es[0]
  const H = ({ children }: { children: ReactNode }) => <div className="mt-4 mb-1.5 text-[11px] font-medium tracking-wide text-ink-3 uppercase first:mt-0">{children}</div>
  if (k === 'when')
    return (
      <PanelShell title="When" sub="When this workflow runs" onClose={onClose}>
        <H>Schedule</H>
        <div className="space-y-1.5">
          {[...new Set([w.cadence, ...CADENCES])].map((c) => (
            <button key={c} onClick={() => setCadence(c)} className={cx('flex w-full items-center gap-2 rounded-[8px] border px-3 py-2 text-left text-[13px]', c === w.cadence ? 'border-ink' : 'border-line hover:border-ink-4')}>
              <span className={cx('grid size-4 place-items-center rounded-full border', c === w.cadence ? 'border-ink bg-ink text-white' : 'border-line-2')}>{c === w.cadence && <Check size={10} />}</span>{c}
            </button>
          ))}
        </div>
        <H>Starts when</H>
        <p className="text-[13px] text-ink-2">{w.trigger}</p>
      </PanelShell>
    )
  if (k === 'data')
    return (
      <PanelShell title="Data" sub={`Read-only access to ${p.warehouse}`} onClose={onClose}>
        {w.sources.map((s) => (
          <div key={s.name} className="mb-2 rounded-[8px] border border-line p-2.5">
            <div className="flex items-center gap-2"><Database size={13} className="text-[#16a34a]" /><code className="min-w-0 flex-1 truncate font-mono text-[11.5px]">{s.table}</code><span className="text-[11px] text-ink-3">{s.rows} rows</span></div>
            <div className="mt-1.5 flex flex-wrap gap-1">{s.fields.map((f) => <span key={f} className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-ink-2">{f}</span>)}</div>
          </div>
        ))}
        <p className="mt-2 text-[12px] text-ink-3">Orion matched these by their column names. Every run reads a frozen snapshot ({snapshotId(p, w)}), so a rerun gives the same numbers.</p>
      </PanelShell>
    )
  if (k === 'each')
    return (
      <PanelShell title={`For each ${noun}`} sub={`${w.n} ${plural(noun, w.n)}, one result each`} onClose={onClose}>
        <div className="divide-y divide-line rounded-[8px] border border-line">
          {es.map((e) => (
            <button key={e.id} onClick={() => openEntity(e)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] hover:bg-surface-2">
              <span className="min-w-0 flex-1"><span className="block truncate font-medium">{e.name}</span><span className="block text-[11px] text-ink-3">{e.owner}</span></span>
              <Pill s={e.status} preview={stage !== 'live'} />
            </button>
          ))}
        </div>
      </PanelShell>
    )
  if (k === 'check' || k === 'decide')
    return (
      <PanelShell title={k === 'check' ? 'Check' : 'Decide'} sub={k === 'check' ? 'Rules every result must pass before it sends' : 'What counts as a problem'} onClose={onClose}>
        {k === 'decide' && <div className="mb-3 rounded-[8px] bg-[#fdf0f6] px-3 py-2 text-[13px] text-[#9d174d]">{w.alertIf}</div>}
        {w.checks.map((c) => {
          const fails = es.filter((e) => c.test(e).result !== 'pass').length
          return (
            <div key={c.name} className="mb-2 rounded-[8px] border border-line p-2.5 text-[12px]">
              <div className="flex items-center gap-2"><ShieldCheck size={13} className="text-[#0d9488]" /><span className="flex-1 font-medium">{c.name}</span><span className={cx(fails ? 'text-amber-700' : 'text-ok')}>{fails ? `${fails} need a look` : `All ${es.length} pass`}</span></div>
              <div className="mt-1 text-ink-2">{c.rule}</div>
              <div className="mt-0.5 text-[11px] text-ink-3 italic">Source: {c.cite}</div>
            </div>
          )
        })}
      </PanelShell>
    )
  if (k === 'write')
    return (
      <PanelShell title="Write the report" sub={`${w.deliverable} · sample for ${e0?.name}`} onClose={onClose}>
        {e0 && (
          <div className="space-y-2 rounded-[10px] border border-line p-3">
            {w.narrative(e0).map((t, i) => <Narrative key={i} text={t} w={w} e={e0} onPick={setCol} />)}
            <div className="text-[11px] text-ink-3">Click a highlighted number to see how we got it.</div>
          </div>
        )}
        {col && e0 && <div className="mt-3"><Lineage p={p} w={w} e={e0} col={col} onClose={() => setCol(null)} /></div>}
        {w.bridgeTitle && <p className="mt-3 text-[12px] text-ink-2">Each result also includes <b className="font-medium">{w.bridgeTitle.toLowerCase()}</b>, one written rule per step.</p>}
        {e0 && <button onClick={() => openEntity(e0)} className="mt-3 text-[12px] font-medium text-orion hover:underline">Open the full result for {e0.name} →</button>}
      </PanelShell>
    )
  if (k === 'approve')
    return (
      <PanelShell title="Approve" sub="Nothing leaves until a person says so" onClose={onClose}>
        <div className="divide-y divide-line rounded-[8px] border border-line">
          {es.filter((e) => e.status === 'review' || e.status === 'flag').map((e) => (
            <button key={e.id} onClick={() => openEntity(e)} className="block w-full px-3 py-2 text-left text-[12px] hover:bg-surface-2">
              <span className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate font-medium">{e.name}</span><Pill s={e.status} preview={stage !== 'live'} /></span>
              <span className="mt-0.5 block text-ink-3">{e.note}</span>
            </button>
          ))}
          {!es.some((e) => e.status === 'review' || e.status === 'flag') && <p className="px-3 py-4 text-[12px] text-ink-3">Nothing is waiting for approval.</p>}
        </div>
      </PanelShell>
    )
  return (
    <PanelShell title={k === 'export' ? 'Export' : 'Deliver'} sub={k === 'export' ? 'Write results to Google Sheets' : 'Who gets what'} onClose={onClose}>
      <H>Sends</H>
      <p className="text-[13px]">{w.deliverable}</p>
      <H>To</H>
      <p className="text-[13px]">{w.sendsTo}</p>
      <H>Safety</H>
      <ul className="space-y-1.5 text-[12px] text-ink-2">
        <li className="flex gap-2"><ShieldCheck size={13} className="mt-0.5 text-ok" /> First real run goes to you only</li>
        <li className="flex gap-2"><ShieldCheck size={13} className="mt-0.5 text-ok" /> {w.approval ? 'A person approves every held result' : 'Alerts only when a rule fires'}</li>
        <li className="flex gap-2"><Pause size={13} className="mt-0.5 text-amber-600" /> Pause any time from the top bar</li>
      </ul>
    </PanelShell>
  )
}

function ResultsPanel({ p, w, es, preview, stage, tally, onClose, openEntity }: { p: Project; w: WorkflowDef; es: Entity[]; preview: boolean; stage: string; tally: (s: Status) => number; onClose: () => void; openEntity: (e: Entity) => void }) {
  const [f, setF] = useState<Status | 'all'>('all')
  const [q, setQ] = useState('')
  const noun = w.onePer.split(',')[0]
  const list = es.filter((e) => (f === 'all' || e.status === f) && e.name.toLowerCase().includes(q.toLowerCase()))
  const c0 = w.cols[0]
  return (
    <PanelShell wide title={stage === 'preview' ? `Preview · 3 ${plural(noun, 3)}` : `Latest run · ${es.length} ${plural(noun, es.length)}`} sub={`${snapshotId(p, w)} · ${preview ? 'nothing was sent' : 'Mon, Dec 7 · 9:00'}`} onClose={onClose}>
      <div className="flex flex-wrap items-center gap-1.5">
        <button onClick={() => setF('all')} className={cx('h-7 rounded-full border px-2.5 text-[11px]', f === 'all' ? 'border-ink bg-ink text-white' : 'border-line')}>All {es.length}</button>
        {(Object.keys(STATUS) as Status[]).filter((s) => tally(s)).map((s) => (
          <button key={s} onClick={() => setF(s)} className={cx('inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px]', f === s ? 'border-ink bg-ink text-white' : 'border-line')}>
            <span className={cx('size-1.5 rounded-full', STATUS[s].dot)} />{preview ? WOULD[s] : STATUS[s].label} {tally(s)}
          </button>
        ))}
        {es.length > 3 && (
          <label className="ml-auto flex h-7 w-full items-center gap-1.5 rounded-[7px] border border-line px-2 sm:w-[170px]">
            <Search size={12} className="text-ink-3" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Find a ${noun}…`} className="w-full bg-transparent text-[12px] outline-none" />
          </label>
        )}
      </div>
      <div className="mt-3 space-y-1.5">
        {list.map((e) => (
          <button key={e.id} onClick={() => openEntity(e)} className="block w-full rounded-[8px] border border-line px-3 py-2 text-left hover:bg-surface-2/60">
            <span className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium">{e.name}</span>
              <span className="font-mono text-[12px] tabular-nums text-ink-2">{fmtv(e.v[c0.key], c0.fmt)}</span>
              <Pill s={e.status} preview={preview} />
            </span>
            <span className="mt-0.5 line-clamp-1 block text-[11px] text-ink-3">{e.note}</span>
          </button>
        ))}
      </div>
      <p className="mt-3 text-[11px] text-ink-3">Open any {noun} to see what they receive, the checks, and how every number was made.</p>
    </PanelShell>
  )
}

/* ---------------- build chat (four questions) ---------------- */

function BuildChat(props: {
  p: Project; tpl: WorkflowDef | null; who: string | null; cadence: string | null; problem: string | null; complete: boolean; w: WorkflowDef | null
  onWhat: (t: WorkflowDef) => void; onWho: (x: 'all' | 'top' | 'me') => void; onWhen: (c: string) => void; onProblem: (x: string) => void; onText: (t: string) => void; onClose: () => void; onRun: () => void
}) {
  const { p, tpl, who, cadence, problem, complete, w } = props
  const [text, setText] = useState('')
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [tpl, who, cadence, problem])
  const noun = tpl ? tpl.onePer.split(',')[0] : 'client'
  const step = !tpl ? 1 : !who ? 2 : !cadence ? 3 : !problem ? 4 : 5
  const Bot = ({ children }: { children: ReactNode }) => <div className="fade-up text-[13.5px] leading-[21px] text-ink-2">{children}</div>
  const Q = ({ n, children, optional }: { n: number; children: ReactNode; optional?: boolean }) => (
    <div className="fade-up">
      <div className="text-[11px] font-medium tracking-[0.04em] text-ink-4 uppercase">Step {n} of 4{optional ? ' · optional' : ''}</div>
      <div className="mt-1 text-[15px] leading-[21px] font-medium tracking-[-0.1px] text-ink">{children}</div>
    </div>
  )
  const Me = ({ children }: { children: ReactNode }) => (
    <div className="fade-up ml-auto w-fit max-w-[85%] rounded-[18px] rounded-br-[6px] bg-ink px-3.5 py-2 text-[13px] leading-[19px] text-white">{children}</div>
  )
  const Opts = ({ items }: { items: { l: string; sub?: string; on: () => void }[] }) => (
    <div className="fade-up mt-3 space-y-1.5">
      {items.map((o) => (
        <button key={o.l} onClick={o.on} className="group flex w-full items-center gap-3 rounded-[12px] border border-line bg-white px-3.5 py-2.5 text-left transition-all hover:border-ink-4 hover:shadow-[0_4px_12px_-6px_rgb(0_0_0/0.12)]">
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] leading-[18px] font-medium text-ink">{o.l}</span>
            {o.sub && <span className="mt-0.5 block truncate text-[11.5px] text-ink-3">{o.sub}</span>}
          </span>
          <ChevronRight size={14} className="shrink-0 text-ink-4 transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
        </button>
      ))}
    </div>
  )
  const send = () => text.trim() && (props.onText(text), setText(''))
  return (
    <section className="fixed inset-0 z-40 flex flex-col bg-[#fcfcfb] lg:static lg:z-auto lg:w-[400px] lg:shrink-0 lg:border-r lg:border-line">
      <div className="border-b border-line bg-white px-5 pt-4 pb-3.5">
        <div className="flex items-center gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#1b2340] to-[#0b0f1c] text-white shadow-sm"><OrionMark size={14} /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] leading-[18px] font-medium">Build with Orion</span>
            <span className="block text-[12px] text-ink-3">{step > 4 ? 'Ready to preview' : `Step ${step} of 4`}</span>
          </span>
          <button onClick={props.onClose} aria-label="Close chat" className="grid size-8 place-items-center rounded-full text-ink-3 hover:bg-surface-2 hover:text-ink"><X size={16} /></button>
        </div>
        <div className="mt-3.5 grid grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((i) => <span key={i} className={cx('h-1 rounded-full transition-colors duration-500', i < step ? 'bg-ink' : i === step ? 'bg-ink/30' : 'bg-surface-3')} />)}
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-6">
        <Bot>Answer four quick questions and the workflow draws itself on the canvas. You can change any step later by clicking it.</Bot>

        <div>
          <Q n={1}>What should happen?</Q>
          {!tpl && <Opts items={p.workflows.map((x) => ({ l: x.name, sub: x.cadence, on: () => props.onWhat(x) }))} />}
        </div>
        {tpl && <Me>{tpl.name}</Me>}

        {tpl && (
          <>
            <div>
              <Q n={2}>Who is it for?</Q>
              {!who && <Opts items={[{ l: `Each of your ${tpl.n} ${plural(noun, tpl.n)}`, sub: 'One result per ' + noun, on: () => props.onWho('all') }, { l: `Just the top ${Math.min(10, tpl.n)}`, sub: 'Start small', on: () => props.onWho('top') }, { l: 'Just me', sub: 'One summary across everyone', on: () => props.onWho('me') }]} />}
            </div>
            {who && <Me>{who === 'all' ? `Each of my ${tpl.n} ${plural(noun, tpl.n)}` : who === 'top' ? `The top ${Math.min(10, tpl.n)}` : 'Just me'}</Me>}
          </>
        )}
        {tpl && who && (
          <>
            <div>
              <Q n={3}>How often?</Q>
              {!cadence && <Opts items={[...new Set([tpl.cadence, ...CADENCES])].map((c, i) => ({ l: c, sub: i === 0 ? 'Suggested for this workflow' : undefined, on: () => props.onWhen(c) }))} />}
            </div>
            {cadence && <Me>{cadence}</Me>}
          </>
        )}
        {tpl && who && cadence && (
          <>
            <div>
              <Q n={4} optional>What counts as a problem?</Q>
              {!problem && <Opts items={[{ l: tpl.alertIf.startsWith('n/a') ? 'Nothing, always send' : tpl.alertIf, sub: tpl.alertIf.startsWith('n/a') ? undefined : 'Alert the owner and hold it', on: () => props.onProblem(tpl.alertIf) }, ...(tpl.alertIf.startsWith('n/a') ? [] : [{ l: 'Skip it', sub: 'Always send a plain report', on: () => props.onProblem('n/a') }])]} />}
            </div>
            {problem && <Me>{problem.startsWith('n/a') ? 'Skip, always send' : problem}</Me>}
          </>
        )}
        {complete && w && (
          <div className="fade-up rounded-[16px] border border-line bg-white p-4 shadow-[0_1px_2px_rgb(0_0_0/0.03),0_8px_24px_-14px_rgb(0_0_0/0.12)]">
            <div className="flex items-center gap-2 text-[13px] font-medium"><CheckCircle2 size={15} className="text-ok" /> Your workflow is ready</div>
            <p className="mt-2 text-[13px] leading-[21px] text-ink-2">
              It will run <span className="text-ink">{cadencePhrase(w.cadence)}</span> for <span className="text-ink">{w.n === 1 ? `your one ${noun}` : `all ${w.n.toLocaleString()} ${plural(noun, w.n)}`}</span>.
              {!w.alertIf.startsWith('n/a') && <> Any that meet your problem rule (<span className="text-ink">{/^[A-Z][a-z]/.test(w.alertIf) ? w.alertIf.charAt(0).toLowerCase() + w.alertIf.slice(1) : w.alertIf}</span>) get flagged.</>} Each one is delivered as <span className="text-ink">{w.deliverable}</span>{w.approval ? ', after a person approves it' : ''}.
            </p>
            <p className="mt-2 text-[12px] leading-[17px] text-ink-3">Nothing is sent yet. Preview 3 {plural(noun, 3)} first; the first real run goes only to you.</p>
            <button onClick={props.onRun} className="mt-3.5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-ink text-[13px] font-medium text-white hover:bg-ink/90"><Play size={13} /> Preview 3 {plural(noun, 3)}</button>
          </div>
        )}
        <div ref={end} />
      </div>

      <div className="px-4 pt-2 pb-4">
        {!tpl && (
          <div className="mb-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
            {(STARTERS[p.id] ?? []).slice(0, 3).map((x) => <button key={x} onClick={() => props.onText(x)} className="max-w-[240px] shrink-0 truncate rounded-full border border-line bg-white px-3 py-1.5 text-[12px] text-ink-2 hover:border-ink-4 hover:text-ink">{x}</button>)}
          </div>
        )}
        <div className="flex items-end gap-2 rounded-[18px] border border-line bg-white p-2 pl-4 shadow-[0_2px_8px_-2px_rgb(0_0_0/0.06),0_12px_32px_-16px_rgb(0_0_0/0.14)] transition-colors focus-within:border-ink-4">
          <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), send())} placeholder="Describe what should happen, for whom, how often, and what counts as a problem…" className="min-w-0 flex-1 resize-none bg-transparent py-1.5 text-[13.5px] leading-[20px] outline-none placeholder:text-ink-4" />
          <button onClick={send} disabled={!text.trim()} aria-label="Send" className="grid size-9 shrink-0 place-items-center rounded-full bg-ink text-white transition-opacity disabled:opacity-20"><ArrowUp size={15} /></button>
        </div>
      </div>
    </section>
  )
}
