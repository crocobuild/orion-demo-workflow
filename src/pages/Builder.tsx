import { useEffect, useMemo, useRef, useState, type DragEvent, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  AlignLeft, ArrowLeft, ArrowUp, Bell, Blocks, CheckCircle2, ChevronDown, Circle, Clock, Copy, Database, FileText, GitFork, GripVertical, Loader2,
  Mail, Maximize, MessageSquare, Minus, Play, Plus, Send, Sheet, Sparkles, Split, Trash2, UserPlus, X,
} from 'lucide-react'
import { byId } from '../data'
import { GravityToggle, Tour } from '../gravity/Gravity'
import { TOURS } from '../gravity/tours'
import { OrionMark } from '../components/Shell'
import { CodeBlock } from '../components/Notebook'
import { gravity, useGravity, type BuiltWorkflow } from '../gravity/store'
import { recipeById, type Recipe } from '../gravity/recipes'
import { cx } from '../lib/format'
import { OutputThumb } from './Recipes'
import NotFound from './NotFound'

/* The workflow builder: Orion's canvas, built live from a chat brief or by dragging blocks.
   Gravity watches the canvas and always shows the one thing left to do before the workflow
   can run on its own. */

type Kind = 'trigger' | 'data' | 'split' | 'decision' | 'output' | 'deliver' | 'export'
interface WfNode {
  id: string
  kind: Kind
}
interface Cfg {
  schedule: 'Manual' | 'Hourly' | 'Daily' | 'Weekly' | 'Monthly' | 'On data change'
  time: string
  warehouse: 'BigQuery' | 'Snowflake' | 'Databricks'
  connected: boolean
  tables: string[]
  per: string
  units: number
  threshold: number
  template: 'Brand default' | 'Each client’s brand' | 'Minimal'
  output: Recipe['output']
  recipients: string[]
  alertTo: string
  approval: boolean
  firstToMe: boolean
}
interface Saved {
  nodes: WfNode[]
  cfg: Cfg
  ran: boolean
  chatDone: number
}

const ORDER: Kind[] = ['trigger', 'data', 'split', 'decision', 'output', 'deliver', 'export']
const META: Record<Kind, { label: string; icon: ReactNode; tint: string; tag: string; help: string }> = {
  trigger: { label: 'When', icon: <Clock size={15} />, tint: 'bg-[#f1edff] text-[#7c5cfa]', tag: 'When', help: 'When the workflow starts' },
  data: { label: 'Data source', icon: <Database size={15} />, tint: 'bg-[#e9f9f1] text-[#16a34a]', tag: 'Check', help: 'Tables Orion reads' },
  split: { label: 'For each…', icon: <Split size={15} />, tint: 'bg-[#eef3ff] text-[#2f6bff]', tag: 'For each client', help: 'One report per client, region…' },
  decision: { label: 'Decision', icon: <GitFork size={15} />, tint: 'bg-[#fdf0f6] text-[#d63384]', tag: 'Decide', help: 'Only act when a rule fires' },
  output: { label: 'Write the report', icon: <FileText size={15} />, tint: 'bg-[#fff6e5] text-[#e8822a]', tag: 'Write the report', help: 'Deck, dashboard or document' },
  deliver: { label: 'Deliver', icon: <Send size={15} />, tint: 'bg-[#e6f7f7] text-[#0d9488]', tag: 'Deliver', help: 'Email, Slack, shared room' },
  export: { label: 'Export to Sheet', icon: <Sheet size={15} />, tint: 'bg-[#f0fdf4] text-[#15803d]', tag: 'Export', help: 'Write results to Google Sheets' },
}

const uid = () => Math.random().toString(36).slice(2, 8)
const insertSorted = (nodes: WfNode[], kind: Kind) => {
  const n = [...nodes, { id: uid(), kind }]
  return n.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind))
}

export default function Builder() {
  const { co, recipe } = useParams()
  const c = byId(co)
  const r = recipeById(recipe)
  if (!c || !r) return <NotFound />
  return <Canvas key={r.id + c.id} co={c.id} r={r} />
}

function Canvas({ co, r }: { co: string; r: Recipe }) {
  const g = useGravity()
  const [sp] = useSearchParams()
  const id = `${r.id}-${co}`
  const saved = g.built.find((w) => w.id === id)
  const init = (saved?.canvas as Saved | undefined) ?? null
  const blank = sp.get('blank') === '1'
  const [nodes, setNodes] = useState<WfNode[]>(init?.nodes ?? [])
  const [cfg, setCfg] = useState<Cfg>(
    init?.cfg ?? {
      schedule: 'Manual', time: r.when, warehouse: 'BigQuery', connected: false, tables: r.data, per: r.per, units: r.units, threshold: 15,
      template: 'Brand default', output: r.output, recipients: [r.primary], alertTo: r.alert, approval: true, firstToMe: true,
    },
  )
  const [ran, setRan] = useState(init?.ran ?? false)
  const [chatDone, setChatDone] = useState(init?.chatDone ?? (blank ? 5 : 0))
  const [sel, setSel] = useState<string | null>(null)
  const [chatOpen, setChatOpen] = useState(!blank)
  const [zoom, setZoom] = useState(1)
  const [fresh, setFresh] = useState<string | null>(null)
  const [running, setRunning] = useState<{ i: number; built: number } | null>(null)
  const [results, setResults] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState<number | null>(null)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3600)
    return () => clearTimeout(t)
  }, [toast])

  const nodesRef = useRef(nodes)
  nodesRef.current = nodes
  const has = (k: Kind) => nodes.some((n) => n.kind === k)
  const set = (p: Partial<Cfg>) => setCfg((x) => ({ ...x, ...p }))
  const add = (kind: Kind, quiet?: boolean) => {
    if (kind === 'trigger' && nodesRef.current.some((n) => n.kind === 'trigger')) return setToast('A workflow has one trigger. Click it to change when it runs.')
    if (kind !== 'export' && kind !== 'decision' && nodesRef.current.some((n) => n.kind === kind)) return setToast(`This workflow already has a ${META[kind].label.toLowerCase()} step.`)
    nodesRef.current = insertSorted(nodesRef.current, kind)
    setNodes(nodesRef.current)
    setFresh(kind)
    if (!quiet) timers.current.push(window.setTimeout(() => setSel(kind), 50))
  }
  const remove = (nid: string) => {
    setNodes((n) => n.filter((x) => x.id !== nid))
    setSel(null)
  }
  const selNode = nodes.find((n) => n.id === sel || n.kind === sel)

  /* persist to the journey store */
  const complete = has('trigger') && has('data') && has('split') && has('output') && has('deliver')
  const scheduled = cfg.schedule !== 'Manual'
  useEffect(() => {
    if (!complete && !saved) return
    const w: BuiltWorkflow = {
      id, co, recipe: r.id, name: r.title, when: scheduled ? (cfg.schedule === 'On data change' ? 'When data changes' : cfg.time) : 'Manual only', per: cfg.per, units: cfg.units,
      who: [...cfg.recipients, `${cfg.alertTo} (only when the rule fires)`], connected: cfg.connected, scheduled, approval: cfg.approval, createdAt: saved?.createdAt ?? Date.now(),
      canvas: { nodes, cfg, ran, chatDone } satisfies Saved,
    }
    gravity.saveWorkflow(w)
    if (complete) gravity.mark('built')
    if (cfg.connected) gravity.mark('connected')
    if (scheduled) gravity.mark('scheduled')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes, cfg, ran, chatDone])

  /* Gravity coach: the one next thing */
  const coach = useMemo(() => {
    if (!nodes.length) return { k: 'start', title: 'Start your workflow', body: chatOpen ? 'Answer Orion’s first question on the left, or drag a Trigger block onto the canvas.' : 'Drag a Trigger from Blocks onto the canvas, or open the chat and let Orion draft it.', cta: chatOpen ? null : 'Open chat', act: () => setChatOpen(true) }
    if (!complete) {
      const miss = (['trigger', 'data', 'split', 'output', 'deliver'] as Kind[]).find((k) => !has(k))!
      return { k: miss, title: `Add a ${META[miss].label.toLowerCase()} step`, body: `${META[miss].help}. ${chatDone < 5 ? 'Keep answering Orion, or drag it in from Blocks.' : 'Drag it in from Blocks or click + between steps.'}`, cta: `Add ${META[miss].label.toLowerCase()}`, act: () => add(miss) }
    }
    if (!cfg.connected)
      return g.persona === 'reader'
        ? { k: 'data', title: 'It only needs data', body: 'You don’t need credentials: send a setup link to whoever runs your warehouse.', cta: 'Open data step', act: () => setSel(nodes.find((n) => n.kind === 'data')!.id) }
        : { k: 'data', title: 'Connect your warehouse', body: 'Orion reads your tables read-only and maps them to this recipe.', cta: 'Connect data', act: () => setSel(nodes.find((n) => n.kind === 'data')!.id) }
    if (!ran) return { k: 'run', title: 'Do a test run', body: cfg.firstToMe ? 'The first run goes only to you, so nothing reaches a client yet.' : 'Run it once to check the output before scheduling.', cta: 'Run now', act: () => runNow() }
    if (!scheduled) return { k: 'trigger', title: 'Now let it run on its own', body: 'It’s still Manual only, so nothing happens unless someone presses Run.', cta: 'Set a schedule', act: () => setSel(nodes.find((n) => n.kind === 'trigger')!.id) }
    if (!g.journey.invited) return { k: 'invite', title: 'Invite a teammate', body: 'Workflows stick when two people own them.', cta: 'See results', act: () => setResults(true) }
    return { k: 'done', title: 'This workflow runs on its own', body: g.persona === 'reader' ? 'Next: turn on delivery for one real client, with approval kept on.' : 'Next: add a second recipe. Teams with two workflows keep using Orion.', cta: null, act: () => {} }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes, cfg, ran, chatOpen, chatDone, g.persona, g.journey.invited])

  function runNow() {
    if (running || !nodes.length) return
    setSel(null)
    const t = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms))
    let at = 0
    nodes.forEach((n, i) => {
      t(at, () => setRunning({ i, built: 0 }))
      if (n.kind === 'output') for (let b = 1; b <= 20; b++) t(at + b * 55, () => setRunning({ i, built: b }))
      at += n.kind === 'output' ? 1300 : 650
    })
    t(at, () => {
      setRunning(null)
      setRan(true)
      gravity.mark('sample')
      setResults(true)
    })
  }

  /* drag and drop from the block palette */
  const onDrop = (e: DragEvent, slot: number) => {
    e.preventDefault()
    e.stopPropagation()
    setDragOver(null)
    const kind = e.dataTransfer.getData('text/orion-block') as Kind
    if (kind) add(kind)
    void slot
  }

  const firstFocus = sp.get('focus')
  useEffect(() => {
    if (!firstFocus) return
    const n = nodes.find((x) => x.kind === firstFocus)
    if (n) setSel(n.id)
    if (firstFocus === 'results' && ran) setResults(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const status = running ? 'Running' : ran ? 'Succeeded' : 'No runs'
  const outputIdx = nodes.findIndex((n) => n.kind === 'output')

  return (
    <div className="flex h-full flex-col">
      {/* Top bar, as in Orion */}
      <header className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-1.5 sm:px-4">
        <div className="flex min-w-0 items-center gap-3 text-[13px]">
          <Link to={`/p/${co}/workflows`} className="inline-flex shrink-0 items-center gap-1.5 text-ink-2 hover:text-ink">
            <ArrowLeft size={14} /> <span className="hidden sm:inline">Workflows</span>
          </Link>
          <span className="hidden h-4 w-px bg-line sm:block" />
          <span className="truncate font-medium">{r.title}</span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded bg-surface-2 px-1.5 py-0.5 text-[11px] text-ink-2">
            <span className={cx('size-1.5 rounded-full', scheduled ? 'bg-ok' : 'bg-amber-500')} /> {scheduled ? 'Scheduled' : complete ? 'Manual' : 'Draft'}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={cx('hidden h-8 items-center gap-1.5 px-2 text-[12px] font-medium sm:inline-flex', status === 'Succeeded' ? 'text-ok' : status === 'Running' ? 'text-orion' : 'text-ink-3')}>
            {status === 'Running' ? <Loader2 size={13} className="animate-spin" /> : status === 'Succeeded' ? <CheckCircle2 size={13} /> : <Circle size={13} />} {status}
          </span>
          <button onClick={() => setChatOpen((o) => !o)} className={cx('inline-flex h-8 items-center gap-1.5 rounded-[7px] border px-2.5 text-[13px]', chatOpen ? 'border-ink bg-ink text-white' : 'border-line text-ink-2 hover:bg-surface-2')}>
            <MessageSquare size={14} /> <span className="hidden sm:inline">Chat</span>
          </button>
          <button data-tour="bc-run" onClick={runNow} disabled={!!running || !complete} title={complete ? 'Run once now' : 'Finish the workflow first'} className="inline-flex h-8 items-center gap-1.5 rounded-[7px] border border-line px-2.5 text-[13px] font-medium hover:bg-surface-2 disabled:opacity-40">
            {running ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />} Run Now
          </button>
          <span className="hidden xl:inline-flex">
            <GravityToggle />
          </span>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1">
        {/* Orion chat that builds the canvas */}
        {chatOpen && (
          <aside data-tour="bc-chat" className="absolute inset-0 z-30 flex flex-col border-r border-line bg-white md:static md:w-[360px] md:shrink-0">
            <BuildChat
              r={r}
              done={chatDone}
              cfg={cfg}
              onClose={() => setChatOpen(false)}
              onAnswer={(step, patch) => {
                set(patch)
                setChatDone(step + 1)
                const k: Kind[][] = [['trigger'], ['data'], ['split'], ['output', 'deliver']]
                k[step].forEach((kind, j) => timers.current.push(window.setTimeout(() => add(kind, true), 250 + j * 350)))
                if (step === 3) {
                  timers.current.push(window.setTimeout(() => add('decision', true), 1100))
                  timers.current.push(window.setTimeout(() => setChatDone(5), 1300))
                }
              }}
            />
          </aside>
        )}

        {/* Canvas */}
        <div
          data-tour="bc-canvas"
          className="relative min-w-0 flex-1 overflow-auto bg-white"
          style={{ backgroundImage: 'radial-gradient(#d9d9d6 1px, transparent 1px)', backgroundSize: '16px 16px' }}
          onClick={(e) => e.target === e.currentTarget && setSel(null)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => onDrop(e, nodes.length)}
        >
          {/* Blocks palette + Summary (hidden while a step's settings are open, to keep the canvas clear) */}
          <div hidden={!!selNode} className="relative z-10 m-3 flex max-w-[260px] flex-col gap-2 lg:absolute lg:top-3 lg:left-3 lg:m-0 lg:w-[220px]">
            <Palette onAdd={add} />
            <div className="rounded-[10px] border border-line bg-white p-3 text-[12px] shadow-sm">
              <div className="flex items-center gap-1.5 font-medium">
                <AlignLeft size={13} className="text-ink-3" /> Summary
              </div>
              <dl className="mt-1.5 space-y-1 text-ink-2">
                <div>
                  <dt className="inline text-ink-3">Runs: </dt>
                  <dd className="inline">{scheduled ? (cfg.schedule === 'On data change' ? 'When data changes' : cfg.time) : 'Manual only'}</dd>
                </div>
                <div>
                  <dt className="inline text-ink-3">Builds: </dt>
                  <dd className="inline">{has('split') ? `${cfg.units.toLocaleString()} ${cfg.output.toLowerCase()}s` : '—'}</dd>
                </div>
                <div>
                  <dt className="inline text-ink-3">Data: </dt>
                  <dd className="inline">{cfg.connected ? `${cfg.warehouse}, connected` : 'Sample data'}</dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Gravity coach */}
          {g.on && !selNode && (
            <div data-tour="bc-coach" className="relative z-10 m-3 max-w-[300px] lg:absolute lg:top-3 lg:right-3 lg:m-0 lg:w-[280px]">
              <Coach coach={coach} nodes={nodes} cfg={cfg} ran={ran} scheduled={scheduled} complete={complete} />
            </div>
          )}

          {/* Nodes */}
          <div className={cx('flex min-w-[300px] justify-center px-4 pt-2 pb-28 lg:min-h-full lg:pt-6', !selNode && 'lg:pr-[300px] lg:pl-[240px]')}>
            <div className="flex origin-top flex-col items-center transition-transform" style={{ transform: `scale(${zoom})` }}>
              {nodes.length === 0 && (
                <div
                  onDragOver={(e) => (e.preventDefault(), setDragOver(0))}
                  onDragLeave={() => setDragOver(null)}
                  onDrop={(e) => onDrop(e, 0)}
                  className={cx('mt-6 grid h-[150px] w-[280px] place-items-center rounded-[12px] border-2 border-dashed px-6 text-center text-[13px] text-ink-3', dragOver === 0 ? 'border-orion bg-orion-tint' : 'border-line-2 bg-white/70')}
                >
                  <span>
                    <Blocks size={20} className="mx-auto mb-2 text-ink-4" />
                    Your workflow appears here as Orion builds it. You can also drag blocks in.
                  </span>
                </div>
              )}
              {nodes.map((n, i) => {
                const isRun = running?.i === i
                const isDone = !!running && running.i > i
                return (
                  <div key={n.id} className="flex flex-col items-center">
                    {i > 0 && <Connector onAdd={add} over={dragOver === i} setOver={(v) => setDragOver(v ? i : null)} onDrop={(e) => onDrop(e, i)} />}
                    <NodeCard
                      n={n}
                      cfg={cfg}
                      r={r}
                      active={sel === n.id}
                      fresh={fresh === n.kind}
                      coached={g.on && coach.k === n.kind}
                      pulse={isRun}
                      done={isDone}
                      sub={isRun && n.kind === 'output' ? `Building ${running!.built} of 20 sample ${cfg.per === r.per ? r.perPlural : cfg.per + 's'}` : undefined}
                      onClick={() => setSel(n.id)}
                      ran={ran && i === outputIdx}
                      onResults={() => setResults(true)}
                    />
                  </div>
                )
              })}
              {nodes.length > 0 && <Connector onAdd={add} end over={dragOver === 99} setOver={(v) => setDragOver(v ? 99 : null)} onDrop={(e) => onDrop(e, nodes.length)} />}
            </div>
          </div>

          <div className="fixed bottom-4 z-10 ml-3 flex flex-col gap-1 rounded-[8px] border border-line bg-white p-1 shadow-sm lg:absolute lg:left-3 lg:ml-0">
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
        </div>

        {/* Step settings */}
        {selNode && (
          <aside className="fade-up absolute inset-0 z-40 flex flex-col border-l border-line bg-white md:static md:w-[400px] md:shrink-0">
            <Panel n={selNode} r={r} cfg={cfg} set={set} onClose={() => setSel(null)} onRemove={() => remove(selNode.id)} setToast={setToast} />
          </aside>
        )}
      </div>

      {results && <Results r={r} cfg={cfg} onClose={() => setResults(false)} />}
      {toast && (
        <div role="status" className="fade-up fixed bottom-4 left-1/2 z-[60] w-[calc(100%-32px)] max-w-[420px] -translate-x-1/2 rounded-[10px] bg-ink px-4 py-2.5 text-[13px] text-white shadow-xl">
          {toast}
        </div>
      )}
      <Tour id={g.persona === 'reader' ? 'builder-canvas-lite' : 'builder-canvas'} steps={g.persona === 'reader' ? TOURS['builder-canvas-lite'] : TOURS['builder-canvas']} />
    </div>
  )
}

/* ---------------- Canvas pieces ---------------- */
function NodeCard(p: { n: WfNode; cfg: Cfg; r: Recipe; active: boolean; fresh: boolean; coached: boolean; pulse: boolean; done: boolean; sub?: string; onClick: () => void; ran: boolean; onResults: () => void }) {
  const m = META[p.n.kind]
  const { cfg, r } = p
  const title: Record<Kind, string> = {
    trigger: cfg.schedule === 'Manual' ? 'Manual Run' : 'Scheduled Run',
    data: `${cfg.tables.length} tables · ${cfg.connected ? cfg.warehouse : 'sample data'}`,
    split: `One per ${cfg.per}`,
    decision: `If ${r.kpi} moves more than ${cfg.threshold}%`,
    output: `${cfg.output} · ${cfg.template}`,
    deliver: cfg.recipients.map((x) => x.split(' · ')[0]).join(', '),
    export: 'Google Sheet · results tab',
  }
  const sub: Record<Kind, string> = {
    trigger: cfg.schedule === 'Manual' ? 'Manual only' : cfg.schedule === 'On data change' ? 'When data changes' : cfg.time,
    data: cfg.tables.join(', '),
    split: `${cfg.units.toLocaleString()} ${cfg.output.toLowerCase()}s per run`,
    decision: `Then alert ${cfg.alertTo.split(' · ')[0].toLowerCase()}`,
    output: `Written by Orion for each ${cfg.per}`,
    deliver: `${cfg.approval ? 'Approval on' : 'No approval'}${cfg.firstToMe ? ' · first run to you' : ''}`,
    export: 'Appends one row per run',
  }
  const warn = (p.n.kind === 'data' && !cfg.connected) || (p.n.kind === 'trigger' && cfg.schedule === 'Manual')
  return (
    <div
      data-tour={`bn-${p.n.kind}`}
      className={cx(
        'w-[280px] overflow-hidden rounded-[10px] border bg-white shadow-sm transition-all',
        p.fresh && 'fade-up',
        p.active ? 'border-orion ring-2 ring-orion/20' : p.pulse ? 'border-orion ring-4 ring-orion/15' : p.coached ? 'border-gravity ring-2 ring-gravity/25' : 'border-line',
      )}
    >
      <button onClick={p.onClick} className="block w-full px-3 py-2.5 text-left hover:bg-surface-2/50">
        <span className="flex items-start gap-2.5">
          <span className={cx('grid size-8 shrink-0 place-items-center rounded-[8px]', m.tint)}>{p.pulse ? <Loader2 size={15} className="animate-spin" /> : p.done ? <CheckCircle2 size={15} /> : m.icon}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium">{title[p.n.kind]}</span>
            <span className="block truncate text-[11px] text-ink-3">{p.sub ?? sub[p.n.kind]}</span>
          </span>
          <span className="shrink-0 rounded bg-surface-2 px-1.5 py-0.5 text-[10px] text-ink-3">{m.tag}</span>
        </span>
        {warn && (
          <span className="mt-2 flex items-center gap-1.5 border-t border-line pt-2 text-[11px] text-amber-700">
            <span className="size-1.5 rounded-full bg-amber-500" /> {p.n.kind === 'data' ? 'Using sample data until you connect' : 'Runs only when someone presses Run'}
          </span>
        )}
      </button>
      {p.ran && (
        <button onClick={p.onResults} className="flex w-full items-center gap-3 border-t border-line p-2 text-left hover:bg-surface-2">
          <span className="h-10 w-16 shrink-0 overflow-hidden rounded-[4px] border border-line">
            <OutputThumb r={r} name={r.sample[0]} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] font-medium">View latest results</span>
            <span className="block text-[11px] text-ink-3">20 sample reports · just now</span>
          </span>
        </button>
      )}
    </div>
  )
}

function Connector({ onAdd, end, over, setOver, onDrop }: { onAdd: (k: Kind) => void; end?: boolean; over: boolean; setOver: (v: boolean) => void; onDrop: (e: DragEvent) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div
      className={cx('relative flex flex-col items-center', end ? 'h-10' : 'h-14')}
      onDragOver={(e) => (e.preventDefault(), e.stopPropagation(), setOver(true))}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => (e.stopPropagation(), onDrop(e))}
    >
      <span className={cx('w-px', end ? 'h-1/2' : 'h-full', over ? 'bg-orion' : 'bg-line-2')} />
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Add a step"
        className={cx('absolute top-1/2 grid -translate-y-1/2 place-items-center rounded-full border bg-white transition-all', over ? 'size-8 border-orion text-orion' : 'size-5 border-line-2 text-ink-3 hover:border-orion hover:text-orion')}
      >
        <Plus size={11} />
      </button>
      {open && (
        <div className="fade-up absolute top-9 left-1/2 z-50 w-[220px] -translate-x-1/2 rounded-[10px] border border-line bg-white p-1.5 shadow-xl" onMouseLeave={() => setOpen(false)}>
          <div className="px-2 py-1 text-[11px] text-ink-3">Add a step</div>
          {(['decision', 'output', 'deliver', 'export', 'data', 'split'] as Kind[]).map((k) => (
            <button key={k} onClick={() => (onAdd(k), setOpen(false))} className="flex w-full items-center gap-2 rounded-[6px] px-2 py-1.5 text-left text-[13px] hover:bg-surface-2">
              <span className={cx('grid size-5 place-items-center rounded-[5px]', META[k].tint)}>{META[k].icon}</span>
              {META[k].label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Palette({ onAdd }: { onAdd: (k: Kind) => void }) {
  const [open, setOpen] = useState(true)
  return (
    <div data-tour="bc-palette" className="rounded-[10px] border border-line bg-white shadow-sm">
      <button onClick={() => setOpen((o) => !o)} className="flex h-9 w-full items-center gap-2 px-3 text-[12px] font-medium">
        <Blocks size={13} className="text-ink-3" /> Blocks
        <ChevronDown size={13} className={cx('ml-auto text-ink-3 transition-transform', !open && '-rotate-90')} />
      </button>
      {open && (
        <ul className="space-y-0.5 border-t border-line p-1.5">
          {ORDER.map((k) => (
            <li key={k}>
              <button
                draggable
                onDragStart={(e) => (e.dataTransfer.setData('text/orion-block', k), (e.dataTransfer.effectAllowed = 'copy'))}
                onClick={() => onAdd(k)}
                className="flex w-full cursor-grab items-center gap-2 rounded-[6px] px-1.5 py-1.5 text-left hover:bg-surface-2 active:cursor-grabbing"
                title={`Drag onto the canvas, or click to add. ${META[k].help}.`}
              >
                <GripVertical size={12} className="shrink-0 text-ink-4" />
                <span className={cx('grid size-6 shrink-0 place-items-center rounded-[6px]', META[k].tint)}>{META[k].icon}</span>
                <span className="min-w-0">
                  <span className="block text-[12px] font-medium">{META[k].label}</span>
                  <span className="block truncate text-[10px] text-ink-3">{META[k].help}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Coach({ coach, nodes, cfg, ran, scheduled, complete }: { coach: { k: string; title: string; body: string; cta: string | null; act: () => void }; nodes: WfNode[]; cfg: Cfg; ran: boolean; scheduled: boolean; complete: boolean }) {
  const checks = [
    { ok: complete, label: 'All five steps on the canvas' },
    { ok: cfg.connected, label: 'Real data connected' },
    { ok: ran, label: 'Test run checked' },
    { ok: scheduled, label: 'Runs on a schedule' },
    { ok: cfg.recipients.length > 0 && nodes.some((n) => n.kind === 'deliver'), label: 'Someone receives it' },
  ]
  const n = checks.filter((c) => c.ok).length
  return (
    <div className="fade-up rounded-[12px] border border-gravity/30 bg-white shadow-[0_8px_24px_rgb(76_29_149/0.12)]">
      <div className="border-b border-gravity/15 bg-gravity-tint/60 px-3 py-2.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-gravity uppercase">
          <Sparkles size={12} /> Gravity · next step
        </div>
        <div className="mt-1 text-[14px] font-semibold text-ink">{coach.title}</div>
        <p className="mt-0.5 text-[12px] leading-[17px] text-ink-2">{coach.body}</p>
        {coach.cta && (
          <button onClick={coach.act} className="mt-2 h-8 rounded-[8px] bg-gravity px-3 text-[12px] font-medium text-white">
            {coach.cta}
          </button>
        )}
      </div>
      <div className="px-3 py-2.5">
        <div className="flex items-center justify-between text-[11px] text-ink-3">
          Ready to run on its own <span className="tabular">{n}/5</span>
        </div>
        <ul className="mt-1.5 space-y-1">
          {checks.map((c) => (
            <li key={c.label} className={cx('flex items-center gap-2 text-[12px]', c.ok ? 'text-ink-3' : 'text-ink')}>
              {c.ok ? <CheckCircle2 size={13} className="text-ok" /> : <Circle size={13} className="text-ink-4" />}
              {c.label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/* ---------------- Orion chat that drafts the canvas ---------------- */
function BuildChat({ r, done, cfg, onAnswer, onClose }: { r: Recipe; done: number; cfg: Cfg; onAnswer: (step: number, patch: Partial<Cfg>) => void; onClose: () => void }) {
  const g = useGravity()
  const [text, setText] = useState('')
  const [hint, setHint] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [done])
  const qs: { ask: string; why: string; opts: { label: string; patch: Partial<Cfg>; note?: string }[] }[] = [
    {
      ask: 'When should this run?',
      why: 'I’ll add a trigger. It stays Manual until you switch the schedule on.',
      opts: [...new Set([r.when, 'Every Monday, 06:00', 'Every day, 08:00'])].map((w) => ({ label: w, patch: { time: w } })).concat([{ label: 'When the data changes', patch: { time: 'When data changes' } }]),
    },
    {
      ask: `Which data? For this recipe I’d read: ${r.data.join(', ')}.`,
      why: 'I’ll add a data step. Until you connect, it runs on sample data.',
      opts: [
        { label: 'Use those', patch: { tables: r.data } },
        { label: r.role === 'fintech' ? 'Add risk scores too' : 'Add CRM notes too', patch: { tables: [...r.data, r.role === 'fintech' ? 'Risk scores' : 'CRM notes'] } },
      ],
    },
    {
      ask: 'One report per what?',
      why: 'This is the fan-out: one finished report each.',
      opts: [
        { label: `Per ${r.per}`, patch: { per: r.per, units: r.units }, note: `${r.units.toLocaleString()} reports` },
        { label: 'Per region', patch: { per: 'region', units: 6 }, note: '6 reports' },
        { label: 'One combined report', patch: { per: 'whole business', units: 1 }, note: '1 report' },
      ],
    },
    {
      ask: 'Who receives it?',
      why: 'I’ll add the report and delivery steps, plus an alert only when a rule fires.',
      opts: [
        { label: `${r.primary.split(' · ')[0]}; alert the ${r.alert.split(' · ')[0].toLowerCase()} when ${r.rule.toLowerCase()}`, patch: { recipients: [r.primary], alertTo: r.alert }, note: 'Recommended' },
        { label: 'Only me while I test', patch: { recipients: ['You · email'], alertTo: 'You · email' } },
        { label: 'Our team Slack channel', patch: { recipients: ['#analytics · Slack'], alertTo: '#analytics · Slack' } },
      ],
    },
  ]
  const answers = [cfg.time, cfg.tables.join(', '), `Per ${cfg.per}`, cfg.recipients.join('; ')]
  const typed = () => {
    const t = text.trim()
    if (!t || done > 3) return
    const q = qs[done]
    onAnswer(done, done === 0 ? { time: t } : q.opts[0].patch)
    if (done < 3 && !/client|team|slack|email|manager|send|\bme\b/i.test(t)) setHint(true)
    setText('')
  }
  return (
    <>
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-line px-3 text-[13px]">
        <span className="inline-flex items-center gap-2 font-medium">
          <MessageSquare size={14} /> Build with Orion
        </span>
        <button onClick={onClose} aria-label="Close chat" className="text-ink-3 hover:text-ink">
          <X size={16} />
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
        <Bubble>
          Let’s build <b className="font-semibold">{r.title.toLowerCase()}</b>. Four questions, and you’ll watch each step appear on the canvas. You can also drag blocks in yourself.
        </Bubble>
        {qs.slice(0, Math.min(done + 1, 4)).map((q, i) => (
          <div key={i} className="space-y-2">
            <Bubble>
              <span className="text-[11px] text-ink-3">Question {i + 1} of 4</span>
              <br />
              {q.ask}
              <span className="mt-1 block text-[12px] text-ink-3">{q.why}</span>
            </Bubble>
            {i < done ? (
              <div className="flex justify-end">
                <span className="max-w-[85%] rounded-[12px] bg-surface-2 px-3 py-2 text-[13px]">{answers[i]}</span>
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5 pl-9">
                {q.opts.map((o) => (
                  <button key={o.label} onClick={() => onAnswer(i, o.patch)} className="inline-flex min-h-8 items-center gap-1.5 rounded-[14px] border border-line bg-white px-3 py-1 text-left text-[12px] text-ink-2 hover:border-ink">
                    {o.label}
                    {o.note && <span className={cx('rounded-full px-1.5 text-[10px]', o.note === 'Recommended' ? 'bg-ok-tint text-ok' : 'bg-surface-2 text-ink-3')}>{o.note}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {done >= 5 && (
          <Bubble>
            Drafted. I also added a <b className="font-semibold">decision</b> step so the {r.alert.split(' · ')[0].toLowerCase()} only hears about {r.perPlural} where {r.rule.toLowerCase()}. Click any step on the canvas to change it. Gravity, top right, shows what’s left before it can run on its own.
          </Bubble>
        )}
        <div ref={end} />
      </div>
      {hint && g.on && (
        <div className="mx-3 mb-2 flex items-start gap-2 rounded-[8px] bg-gravity-tint px-3 py-2 text-[12px] text-gravity">
          <Sparkles size={13} className="mt-0.5 shrink-0" /> Tip: say who receives it, or Orion sends it only to you.
        </div>
      )}
      <form onSubmit={(e) => (e.preventDefault(), typed())} className="flex items-center gap-2 border-t border-line p-2.5">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={done < 4 ? 'Or type your own answer…' : 'Ask Orion to change a step…'} className="h-9 min-w-0 flex-1 rounded-[8px] bg-surface-2 px-3 text-[14px] outline-none" />
        <button type="submit" aria-label="Send" disabled={!text.trim()} className="grid size-9 place-items-center rounded-full bg-ink text-white disabled:opacity-30">
          <ArrowUp size={15} />
        </button>
      </form>
    </>
  )
}

function Bubble({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-2.5">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-white">
        <OrionMark size={14} />
      </span>
      <div className="min-w-0 pt-1 text-[13px] leading-[19px]">{children}</div>
    </div>
  )
}

/* ---------------- Step settings panels ---------------- */
function Panel({ n, r, cfg, set, onClose, onRemove, setToast }: { n: WfNode; r: Recipe; cfg: Cfg; set: (p: Partial<Cfg>) => void; onClose: () => void; onRemove: () => void; setToast: (s: string) => void }) {
  const g = useGravity()
  const tech = g.persona !== 'reader'
  const titles: Record<Kind, [string, string]> = {
    trigger: ['When it runs', 'When this workflow runs automatically.'],
    data: ['Data Source', 'The tables Orion reads, read-only.'],
    split: ['One report per…', 'How many finished reports each run builds.'],
    decision: ['Decision', 'Only act when a rule fires.'],
    output: ['Report Configuration', 'How results are packaged.'],
    deliver: ['Delivery', 'Who receives each report, and how.'],
    export: ['Export', 'Write each run’s results somewhere else.'],
  }
  return (
    <>
      <div className="flex items-start justify-between border-b border-line px-4 py-3">
        <div>
          <div className="text-[14px] font-medium">{titles[n.kind][0]}</div>
          <div className="text-[12px] text-ink-3">{titles[n.kind][1]}</div>
        </div>
        <button onClick={onClose} aria-label="Close step settings" className="text-ink-3 hover:text-ink">
          <X size={16} />
        </button>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto p-4 text-[13px]">
        {n.kind === 'trigger' && (
          <>
            <Field label="Schedule">
              <div className="grid grid-cols-3 gap-1 rounded-[8px] bg-surface-2 p-1">
                {(['Manual', 'Daily', 'Weekly', 'Monthly', 'Hourly', 'On data change'] as Cfg['schedule'][]).map((o) => (
                  <button key={o} onClick={() => set({ schedule: o, time: o === 'Weekly' ? 'Every Monday, 06:00' : o === 'Daily' ? 'Every day, 08:00' : o === 'Monthly' ? 'First business day, 08:00' : o === 'Hourly' ? 'Every hour' : cfg.time })} className={cx('h-8 rounded-[6px] text-[11px]', cfg.schedule === o ? 'bg-white font-medium shadow-sm' : 'text-ink-2')}>
                    {o}
                  </button>
                ))}
              </div>
            </Field>
            {cfg.schedule !== 'Manual' && cfg.schedule !== 'On data change' && (
              <Field label="When">
                <input id="sched-time" value={cfg.time} onChange={(e) => set({ time: e.target.value })} className="h-9 w-full rounded-[8px] border border-line px-3 text-[14px] outline-none focus:border-ink-4" />
              </Field>
            )}
            <Note>{cfg.schedule === 'Manual' ? 'Manual means nothing happens unless someone presses Run Now. Pick a schedule once a test run looks right.' : 'Each run uses that day’s data, in each recipient’s time zone.'}</Note>
          </>
        )}
        {n.kind === 'data' && <DataPanel r={r} cfg={cfg} set={set} tech={tech} />}
        {n.kind === 'split' && (
          <>
            <Field label="One report per">
              <div className="flex flex-wrap gap-1.5">
                {[
                  [r.per, r.units],
                  ['region', 6],
                  ['whole business', 1],
                ].map(([p, u]) => (
                  <button key={p as string} onClick={() => set({ per: p as string, units: u as number })} className={cx('h-9 rounded-[8px] border px-3 text-[12px]', cfg.per === p ? 'border-ink font-medium ring-1 ring-ink' : 'border-line')}>
                    {p as string}
                  </button>
                ))}
              </div>
            </Field>
            <Note>
              Each run builds <b className="font-medium">{cfg.units.toLocaleString()}</b> {cfg.output.toLowerCase()}s, one per {cfg.per}. This is where Orion saves the most time: {r.saved.toLowerCase()}.
            </Note>
          </>
        )}
        {n.kind === 'decision' && (
          <>
            <Field label={`Alert when ${r.kpi} moves more than`}>
              <div className="flex items-center gap-3">
                <input id="threshold" type="range" min={5} max={40} value={cfg.threshold} onChange={(e) => set({ threshold: +e.target.value })} className="flex-1 accent-[#d63384]" />
                <span className="w-12 text-right font-medium tabular">{cfg.threshold}%</span>
              </div>
            </Field>
            <Note>
              At {cfg.threshold}%, about {Math.max(1, Math.round((cfg.units * (40 - cfg.threshold)) / 400))} of {cfg.units.toLocaleString()} {cfg.per === r.per ? r.perPlural : 'reports'} would alert in a typical week. Lower it and people get more pings; raise it and they may miss problems.
            </Note>
            {tech && <CodeBlock lang="py" code={`if abs(kpi.wow_change) > ${cfg.threshold / 100}:\n    flag(${r.fields[0]})\n    explain(top=3, lineage=True)`} />}
          </>
        )}
        {n.kind === 'output' && (
          <>
            <Field label="Format">
              <div className="flex flex-wrap gap-1.5">
                {(['Slide deck', 'Dashboard', 'Document'] as const).map((o) => (
                  <button key={o} onClick={() => set({ output: o })} className={cx('h-9 rounded-[8px] border px-3 text-[12px]', cfg.output === o ? 'border-ink font-medium ring-1 ring-ink' : 'border-line')}>
                    {o}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Template">
              <div className="flex flex-wrap gap-1.5">
                {(['Brand default', 'Each client’s brand', 'Minimal'] as const).map((o) => (
                  <button key={o} onClick={() => set({ template: o })} className={cx('h-9 rounded-[8px] border px-3 text-[12px]', cfg.template === o ? 'border-ink font-medium ring-1 ring-ink' : 'border-line')}>
                    {o}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Preview">
              <div className="grid grid-cols-2 gap-2">
                {r.sample.slice(0, 2).map((s, i) => (
                  <div key={s} className="h-[110px] overflow-hidden rounded-[8px] border border-line">
                    <OutputThumb r={{ ...r, output: cfg.output }} name={s} flagged={i === 1} i={i} />
                  </div>
                ))}
              </div>
            </Field>
            <Field label="Report style">
              <textarea placeholder="e.g. Lead with the decision, one chart per point, no jargon" className="h-16 w-full resize-none rounded-[8px] border border-line px-3 py-2 text-[14px] outline-none placeholder:text-ink-4" />
            </Field>
          </>
        )}
        {n.kind === 'deliver' && (
          <>
            <Field label="Recipients">
              <ul className="space-y-1.5">
                {cfg.recipients.map((x) => (
                  <li key={x} className="flex items-center gap-2 rounded-[8px] border border-line px-3 py-2 text-[12px]">
                    <Mail size={13} className="text-ink-3" /> {x}
                  </li>
                ))}
                <li className="flex items-center gap-2 rounded-[8px] border border-line px-3 py-2 text-[12px]">
                  <Bell size={13} className="text-ink-3" /> {cfg.alertTo} <span className="ml-auto text-[11px] text-ink-3">only when the rule fires</span>
                </li>
              </ul>
            </Field>
            <Toggle on={cfg.firstToMe} set={(v) => set({ firstToMe: v })} label="First run goes only to me" sub="Clients start receiving from run 2." />
            <Toggle on={cfg.approval} set={(v) => set({ approval: v })} label="Approve before anything reaches a client" sub="You get a review link; nothing external sends until you approve." />
            <Field label={`Who gets what, first 4 of ${cfg.units.toLocaleString()}`}>
              <table className="w-full text-[12px]">
                <tbody>
                  {r.sample.slice(0, 4).map((s, i) => (
                    <tr key={s} className="border-t border-line">
                      <td className="py-1.5 pr-2">{s}</td>
                      <td className="py-1.5 text-ink-3">
                        {cfg.recipients[0].split(' · ')[0]}
                        {i === 1 && <span className="ml-1 rounded bg-red-50 px-1 text-[10px] text-red-700">+ alert</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Field>
          </>
        )}
        {n.kind === 'export' && <Note>Each run appends one row per {cfg.per} to a Google Sheet tab called “Orion results”. Useful for finance or anyone who lives in spreadsheets.</Note>}
        <div className="flex flex-wrap gap-2 border-t border-line pt-3">
          <button onClick={() => setToast('In Orion this opens the chat pinned to this step, so Orion can update everything that depends on it.')} className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-line px-3 text-[12px] hover:bg-surface-2">
            <MessageSquare size={13} /> Ask Orion to change this
          </button>
          {n.kind !== 'trigger' && (
            <button onClick={onRemove} className="inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-[12px] text-red-600 hover:bg-red-50">
              <Trash2 size={13} /> Remove step
            </button>
          )}
        </div>
      </div>
    </>
  )
}

function DataPanel({ r, cfg, set, tech }: { r: Recipe; cfg: Cfg; set: (p: Partial<Cfg>) => void; tech: boolean }) {
  const g = useGravity()
  const [testing, setTesting] = useState(false)
  const [copied, setCopied] = useState(false)
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const grant =
    cfg.warehouse === 'BigQuery'
      ? 'GRANT `roles/bigquery.dataViewer`\n  ON SCHEMA analytics\n  TO "serviceAccount:orion-reader@orion.iam.gserviceaccount.com";'
      : cfg.warehouse === 'Snowflake'
        ? 'CREATE ROLE ORION_READER;\nGRANT USAGE ON DATABASE ANALYTICS TO ROLE ORION_READER;\nGRANT SELECT ON ALL TABLES IN SCHEMA ANALYTICS.MARTS TO ROLE ORION_READER;'
        : 'GRANT SELECT ON SCHEMA analytics.marts TO `orion-reader`;'
  const cols: Record<string, [string, number]> = { client_id: ['account_name', 72], brand_id: ['brand_key', 96], account_id: ['account_id', 99], segment_id: ['merchant_segment', 91], facility_id: ['facility_code', 94], team_id: ['sales_team', 88] }
  const dataPerson = (
    <div className={cx('rounded-[10px] border p-3', g.persona === 'reader' ? 'border-gravity/30 bg-gravity-tint/50' : 'border-line')}>
      <div className="flex items-center gap-1.5 text-[13px] font-medium">
        <Mail size={14} /> Don’t have credentials?
      </div>
      <p className="mt-1 text-[12px] text-ink-2">Send a setup link to whoever runs your warehouse. It opens on this step.</p>
      {sent ? (
        <p className="mt-2 rounded-[8px] bg-ok-tint px-2.5 py-2 text-[12px] text-ok">Setup link created for {email}. (Demo: nothing is emailed.)</p>
      ) : (
        <form onSubmit={(e) => (e.preventDefault(), email.includes('@') && setSent(true))} className="mt-2 flex gap-2">
          <input id="data-person" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="data@yourcompany.com" className="h-9 min-w-0 flex-1 rounded-[8px] border border-line px-2.5 text-[14px] outline-none focus:border-ink" />
          <button className="h-9 rounded-[8px] border border-line px-3 text-[12px] font-medium hover:bg-surface-2">Send</button>
        </form>
      )}
    </div>
  )
  if (cfg.connected)
    return (
      <>
        <div className="flex items-center gap-1.5 font-medium text-ok">
          <CheckCircle2 size={15} /> Connected to {cfg.warehouse}
        </div>
        <Field label="Column matching">
          <table className="w-full text-[12px]">
            <tbody>
              {r.fields.map((f) => {
                const [col, conf] = cols[f] ?? [f, 98]
                return (
                  <tr key={f} className="border-t border-line">
                    <td className="py-1.5 font-mono text-[11px]">{f}</td>
                    <td className="py-1.5 font-mono text-[11px]">{col}</td>
                    <td className={cx('py-1.5 text-right tabular', conf < 80 ? 'font-medium text-amber-600' : 'text-ok')}>{conf}%</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Field>
        {tech && <CodeBlock lang="sql" code={`SELECT ${r.fields.join(', ')}\nFROM analytics.${r.per.replace(/ /g, '_')}_daily\nWHERE date >= CURRENT_DATE - 14`} />}
      </>
    )
  return (
    <>
      {g.persona === 'reader' && dataPerson}
      <Field label="Tables this step reads">
        <div className="flex flex-wrap gap-1.5">
          {cfg.tables.map((t) => (
            <span key={t} className="rounded-full bg-surface-2 px-2.5 py-1 text-[12px]">
              {t}
            </span>
          ))}
        </div>
      </Field>
      <Field label="Warehouse">
        <div className="flex flex-wrap gap-1.5">
          {(['BigQuery', 'Snowflake', 'Databricks'] as const).map((x) => (
            <button key={x} onClick={() => set({ warehouse: x })} className={cx('h-9 rounded-[8px] border px-3 text-[12px]', cfg.warehouse === x ? 'border-ink font-medium ring-1 ring-ink' : 'border-line')}>
              {x}
            </button>
          ))}
        </div>
      </Field>
      <Field label="1. Give Orion read-only access">
        <div className="relative">
          <pre className="overflow-x-auto rounded-[8px] bg-ink p-3 pr-16 font-mono text-[11px] leading-[16px] text-white">{grant}</pre>
          <button onClick={() => (navigator.clipboard?.writeText(grant).catch(() => {}), setCopied(true))} className="absolute top-2 right-2 inline-flex h-7 items-center gap-1 rounded-[6px] bg-white/15 px-2 text-[11px] text-white">
            <Copy size={11} /> {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </Field>
      <Field label="2. Test the connection">
        <button
          onClick={() => {
            setTesting(true)
            setTimeout(() => (setTesting(false), set({ connected: true })), 1300)
          }}
          className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-ink px-3.5 text-[12px] font-medium text-white"
        >
          {testing ? <Loader2 size={14} className="animate-spin" /> : <Database size={14} />} {testing ? 'Checking access…' : `Connect ${cfg.warehouse}`}
        </button>
      </Field>
      {g.persona !== 'reader' && dataPerson}
    </>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 text-[12px] font-medium">{label}</div>
      {children}
    </div>
  )
}

function Note({ children }: { children: ReactNode }) {
  const g = useGravity()
  return (
    <p className={cx('rounded-[8px] px-3 py-2 text-[12px] leading-[17px] text-ink-2', g.on ? 'bg-gravity-tint' : 'bg-surface-2')}>
      {g.on && <Sparkles size={12} className="mr-1 inline text-gravity" />}
      {children}
    </p>
  )
}

function Toggle({ on, set, label, sub }: { on: boolean; set: (v: boolean) => void; label: string; sub: string }) {
  return (
    <div className="flex items-start gap-3">
      <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => set(!on)} className={cx('mt-0.5 h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors', on ? 'bg-ok' : 'bg-surface-3')}>
        <span className={cx('block size-4 rounded-full bg-white shadow transition-transform', on && 'translate-x-4')} />
      </button>
      <span>
        <span className="block text-[13px] font-medium">{label}</span>
        <span className="block text-[12px] text-ink-3">{sub}</span>
      </span>
    </div>
  )
}

/* ---------------- Run results ---------------- */
const FLAGGED = [1, 7, 13]
function Results({ r, cfg, onClose }: { r: Recipe; cfg: Cfg; onClose: () => void }) {
  const g = useGravity()
  const [mate, setMate] = useState('')
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  const hours = Math.round((cfg.units * r.minutesPerUnit) / 60)
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/30 p-4" onMouseDown={onClose}>
      <div onMouseDown={(e) => e.stopPropagation()} className="fade-up max-h-[90vh] w-[820px] max-w-full overflow-y-auto rounded-[14px] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <span className="flex items-center gap-1.5 text-[14px] font-medium">
            <CheckCircle2 size={15} className="text-ok" /> Run succeeded{!cfg.connected && ' on sample data'}
          </span>
          <button onClick={onClose} aria-label="Close results" className="grid size-8 place-items-center rounded-md hover:bg-surface-2">
            <X size={16} />
          </button>
        </div>
        <div className="grid gap-4 p-4 md:grid-cols-[minmax(0,1fr)_260px]">
          <div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {r.sample.slice(0, 12).map((s, i) => (
                <div key={s} className={cx('h-[92px] overflow-hidden rounded-[8px] border border-line', FLAGGED.includes(i) && 'ring-2 ring-red-400/60')}>
                  <OutputThumb r={{ ...r, output: cfg.output }} name={s} flagged={FLAGGED.includes(i)} i={i} />
                </div>
              ))}
            </div>
            <p className="mt-2 text-[12px] text-ink-3">Showing 12 of 20 test reports. {cfg.firstToMe ? 'All of them went only to you.' : ''}</p>
          </div>
          <div className="space-y-3">
            <div className="rounded-[10px] border border-line p-3">
              <div className="text-[12px] text-ink-3">At full scale, each run</div>
              <div className="mt-1 text-[24px] font-semibold tabular">{cfg.units.toLocaleString()}</div>
              <div className="text-[12px] text-ink-2">{cfg.output.toLowerCase()}s, saving about {hours.toLocaleString()} hours</div>
            </div>
            <div className="space-y-1.5">
              {FLAGGED.map((i) => (
                <div key={i} className="rounded-[8px] border-l-[3px] border-red-500 bg-red-50 px-2.5 py-1.5 text-[12px] leading-[16px] text-red-950">
                  {r.alertLine(r.sample[i])}
                </div>
              ))}
            </div>
            <div className="rounded-[10px] border border-line p-3">
              <div className="flex items-center gap-1.5 text-[13px] font-medium">
                <UserPlus size={14} /> Invite a teammate
              </div>
              {g.journey.invited ? (
                <p className="mt-1.5 text-[12px] text-ok">Invited to this workflow’s room.</p>
              ) : (
                <form onSubmit={(e) => (e.preventDefault(), mate.includes('@') && gravity.mark('invited'))} className="mt-2 flex gap-2">
                  <input id="invite" type="email" value={mate} onChange={(e) => setMate(e.target.value)} placeholder="teammate@company.com" className="h-9 min-w-0 flex-1 rounded-[8px] border border-line px-2.5 text-[14px] outline-none focus:border-ink" />
                  <button className="h-9 rounded-[8px] bg-ink px-3 text-[12px] font-medium text-white">Invite</button>
                </form>
              )}
            </div>
          </div>
        </div>
        {g.on && (
          <p className="mx-4 mb-4 flex gap-2 rounded-[8px] bg-gravity-tint px-3 py-2 text-[12px] text-ink-2">
            <Sparkles size={13} className="mt-0.5 shrink-0 text-gravity" />
            {cfg.connected ? 'Looks right? Close this and set a schedule on the Trigger so it runs without you.' : 'This used sample data. Connect your warehouse on the Data step to see your own clients here.'}
          </p>
        )}
      </div>
    </div>
  )
}
