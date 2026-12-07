import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Bell, Check, Clock, Database, FileText, GitBranch, Loader2, Send, Split, X, Zap } from 'lucide-react'
import { byId } from '../data'
import { PageBar } from '../components/Shell'
import { gravity, useGravity } from '../gravity/store'
import { recipeById, type Recipe } from '../gravity/recipes'
import { cx } from '../lib/format'
import { OutputThumb } from './Recipes'
import NotFound from './NotFound'

const FLAGGED = [3, 11, 16]

/** Screen 5: the recipe runs on 20 sample clients so value shows up before any credentials. */
export default function SampleRun() {
  const { co, recipe } = useParams()
  const c = byId(co)
  const r = recipeById(recipe)
  if (!c || !r) return <NotFound />
  return <Run key={r.id} co={c.id} r={r} />
}

function Run({ co, r }: { co: string; r: Recipe }) {
  const g = useGravity()
  const steps = [
    { icon: <Zap size={14} />, label: 'When', sub: r.when },
    { icon: <Database size={14} />, label: 'Read data', sub: r.data.join(', ') },
    { icon: <Split size={14} />, label: `For each ${r.per}`, sub: `20 sample ${r.perPlural}` },
    { icon: <GitBranch size={14} />, label: 'Decide', sub: r.rule },
    { icon: <FileText size={14} />, label: `Build ${r.output.toLowerCase()}s`, sub: `One per ${r.per}` },
    { icon: <Send size={14} />, label: 'Deliver', sub: `${r.primary}; alerts to ${r.alert.split(' · ')[0].toLowerCase()}` },
  ]
  const [stage, setStage] = useState(0)
  const [built, setBuilt] = useState(0)
  const [open, setOpen] = useState<number | null>(null)
  const buildStage = 4
  useEffect(() => {
    if (stage === buildStage && built < 20) {
      const t = setTimeout(() => setBuilt((b) => b + 1), 70)
      return () => clearTimeout(t)
    }
    if (stage < steps.length) {
      const t = setTimeout(() => setStage((s) => s + 1), 650)
      return () => clearTimeout(t)
    }
  }, [stage, built, steps.length])
  const done = stage >= steps.length
  useEffect(() => {
    if (done) gravity.mark('sample')
  }, [done])
  const hours = Math.round((20 * r.minutesPerUnit) / 6) / 10

  return (
    <div>
      <PageBar
        left={
          <Link to={`/p/${co}/workflows/new`} className="inline-flex items-center gap-1.5 hover:text-ink">
            <ArrowLeft size={14} /> Recipes
          </Link>
        }
      />
      <div className="px-4 pb-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-[12px] text-ink-3">Sample run · no data connected</div>
            <h1 className="text-[22px] font-medium tracking-[-0.3px]">{r.title}</h1>
          </div>
          {done && (
            <Link to={`/workflows/new?recipe=${r.id}`} className="fade-up inline-flex h-10 items-center gap-2 rounded-[10px] bg-ink px-4 text-[13px] font-medium text-white" data-tour="make-mine">
              Make this for my {r.perPlural} <ArrowRight size={15} />
            </Link>
          )}
        </div>

        <ol className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
          {steps.map((s, i) => {
            const state = i < stage ? 'done' : i === stage ? 'run' : 'wait'
            return (
              <li key={s.label} className={cx('rounded-[10px] border p-2.5 transition-colors', state === 'done' ? 'border-ok/30 bg-ok-tint' : state === 'run' ? 'border-orion/40 bg-orion-tint' : 'border-line bg-white')}>
                <div className="flex items-center gap-1.5 text-[12px] font-medium">
                  <span className={cx(state === 'done' ? 'text-ok' : state === 'run' ? 'text-orion' : 'text-ink-4')}>{state === 'done' ? <Check size={14} /> : state === 'run' ? <Loader2 size={14} className="animate-spin" /> : s.icon}</span>
                  {s.label}
                </div>
                <div className="mt-0.5 line-clamp-2 text-[11px] leading-[15px] text-ink-3">{i === buildStage && stage === buildStage ? `${built} of 20 built` : s.sub}</div>
              </li>
            )
          })}
        </ol>

        <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section>
            <div className="mb-2 text-[13px] font-medium">
              {built} {r.output.toLowerCase()}s, one per {r.per}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-5">
              {r.sample.map((n, i) => (
                <button
                  key={n}
                  onClick={() => i < built && setOpen(i)}
                  className={cx('h-[100px] overflow-hidden rounded-[8px] border text-left transition-all', i < built ? 'fade-up border-line shadow-sm hover:-translate-y-0.5 hover:shadow-md' : 'border-dashed border-line bg-surface-2', FLAGGED.includes(i) && i < built && 'ring-2 ring-red-400/60')}
                  aria-label={i < built ? `Open ${n}` : `${n} not built yet`}
                >
                  {i < built && <OutputThumb r={r} name={n} flagged={FLAGGED.includes(i)} i={i} />}
                </button>
              ))}
            </div>
          </section>
          <aside className="space-y-3">
            <div className="rounded-[12px] border border-line p-3">
              <div className="flex items-center gap-1.5 text-[13px] font-medium">
                <Bell size={14} /> Alerts sent
              </div>
              <ul className="mt-2 space-y-2">
                {FLAGGED.map((i, k) => (
                  <li key={i} className={cx('rounded-[8px] border-l-[3px] border-red-500 bg-red-50 px-2.5 py-2 text-[12px] leading-[16px] text-red-950 transition-opacity', done ? 'opacity-100' : 'opacity-0')} style={{ transitionDelay: `${k * 150}ms` }}>
                    <div className="text-[10px] text-red-700">{r.alert}</div>
                    {r.alertLine(r.sample[i])}
                  </li>
                ))}
              </ul>
            </div>
            {done && (
              <div className="fade-up rounded-[12px] border border-ok/30 bg-ok-tint p-3">
                <div className="flex items-center gap-1.5 text-[13px] font-medium text-ok">
                  <Clock size={14} /> About {hours} hours of work, done
                </div>
                <p className="mt-1 text-[12px] leading-[17px] text-ink-2">
                  20 {r.perPlural} at {r.saved.toLowerCase().replace('about ', 'about ')}. Your real account has about {r.units.toLocaleString()}.
                </p>
              </div>
            )}
            {done && g.on && (
              <div className="fade-up rounded-[12px] border border-gravity/25 bg-gravity-tint p-3 text-[12px] leading-[17px] text-ink-2">
                <b className="text-gravity">Gravity:</b> only 3 of 20 {r.perPlural} triggered an alert. {g.persona === 'reader' ? 'You hear about problems, not noise.' : 'Your account managers hear about problems, not noise.'} Open any report to see where each number came from.
              </div>
            )}
          </aside>
        </div>
      </div>
      {open !== null && <DeckModal r={r} i={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

function DeckModal({ r, i, onClose }: { r: Recipe; i: number; onClose: () => void }) {
  const name = r.sample[i]
  const flagged = FLAGGED.includes(i)
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/30 p-4" onMouseDown={onClose}>
      <div onMouseDown={(e) => e.stopPropagation()} className="fade-up w-[640px] max-w-full overflow-hidden rounded-[14px] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <span className="text-[14px] font-medium">
            {name} · {r.output}
          </span>
          <button onClick={onClose} aria-label="Close" className="grid size-8 place-items-center rounded-md hover:bg-surface-2">
            <X size={16} />
          </button>
        </div>
        <div className="grid gap-4 p-4 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div className="h-[220px] overflow-hidden rounded-[10px] border border-line">
            <OutputThumb r={r} name={name} flagged={flagged} i={i} />
          </div>
          <div className="text-[13px] leading-[19px] text-ink-2">
            <div className="font-medium text-ink">What Orion wrote</div>
            <p className="mt-1">{flagged ? r.alertLine(name) + ' Orion recommends a call this week.' : `${name} is on track. ${r.kpi} improved and no rule fired, so nobody was pinged.`}</p>
            <div className="mt-3 font-medium text-ink">Where the numbers came from</div>
            <ul className="mt-1 space-y-1 font-mono text-[11px] text-ink-3">
              {r.fields.map((f) => (
                <li key={f}>sample_warehouse.{r.per.replace(/ /g, '_')}_daily.{f}</li>
              ))}
            </ul>
            <p className="mt-2 text-[12px] text-ink-3">Every number has a “How we got this” link back to its table, so nobody has to trust a made-up figure.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
