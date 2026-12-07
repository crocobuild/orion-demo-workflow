import { Link } from 'react-router-dom'
import { ArrowRight, Check, Sparkles } from 'lucide-react'
import { cx } from '../lib/format'
import { useGravity, type GravityState, type JourneyStep } from './store'
import { recipesFor, roleCo } from './recipes'

/* The first-workflow journey: a sidebar checklist plus one "next best step"
   nudge. Both read the same state so the person always sees one clear action. */

const STEPS: { id: JourneyStep; label: string }[] = [
  { id: 'sample', label: 'See a workflow run' },
  { id: 'built', label: 'Build your own' },
  { id: 'connected', label: 'Connect your data' },
  { id: 'scheduled', label: 'Schedule it' },
  { id: 'invited', label: 'Invite a teammate' },
]

export function builderUrl(g: GravityState, focus: string) {
  const w = g.built[0]
  if (w) return `/p/${w.co}/workflows/new/${w.recipe}/build?focus=${focus}`
  return `/p/${roleCo(g.role)}/workflows/new`
}

function linkFor(g: GravityState, id: JourneyStep) {
  if (id === 'sample') return `/p/${roleCo(g.role)}/workflows/new`
  if (id === 'built') return g.built[0] ? builderUrl(g, 'trigger') : `/p/${roleCo(g.role)}/workflows/new`
  if (id === 'connected') return builderUrl(g, 'data')
  if (id === 'scheduled') return builderUrl(g, 'trigger')
  return builderUrl(g, 'results')
}

export function JourneyChecklist() {
  const g = useGravity()
  if (!g.on || !g.role) return null
  const done = STEPS.filter((s) => g.journey[s.id]).length
  if (done === STEPS.length) return null
  const next = STEPS.find((s) => !g.journey[s.id])
  return (
    <div className="rounded-[10px] border border-gravity/25 bg-white p-3" data-tour="journey">
      <div className="flex items-center gap-1.5 text-[12px] font-semibold text-gravity">
        <Sparkles size={12} /> Your first workflow
        <span className="ml-auto font-normal text-ink-3 tabular">
          {done}/{STEPS.length}
        </span>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-gravity-tint">
        <div className="h-full rounded-full bg-gravity transition-all" style={{ width: `${(done / STEPS.length) * 100}%` }} />
      </div>
      <ul className="mt-2 space-y-0.5">
        {STEPS.map((s) => {
          const ok = g.journey[s.id]
          const isNext = s.id === next?.id
          return (
            <li key={s.id}>
              <Link to={linkFor(g, s.id)} className={cx('flex h-7 items-center gap-2 rounded-[6px] px-1.5 text-[12px]', isNext ? 'bg-gravity-tint font-medium text-gravity' : 'text-ink-2 hover:bg-surface-2')}>
                <span className={cx('grid size-4 shrink-0 place-items-center rounded-full border', ok ? 'border-ok bg-ok text-white' : isNext ? 'border-gravity' : 'border-line-2')}>{ok && <Check size={10} />}</span>
                <span className={cx('truncate', ok && 'text-ink-3 line-through')}>{s.label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** One sentence, one button: the right next step for this person right now. */
export function NextStepNudge({ co }: { co: string }) {
  const g = useGravity()
  if (!g.on) return null
  const w = g.built[0]
  const reader = g.persona === 'reader'
  let msg: { title: string; body: string; cta: string; to: string } | null = null
  if (!g.role) msg = { title: 'Tell Orion about your work', body: 'Two questions, and Gravity picks the right starting workflow for you.', cta: 'Start', to: '/welcome' }
  else if (!g.journey.sample) msg = { title: 'See a workflow run in two minutes', body: `Pick a recipe and watch it build ${recipesFor(g.role)[0].perPlural === 'clients' ? 'a brief for 20 sample clients' : 'reports for 20 sample accounts'}. No data or setup needed.`, cta: 'Browse recipes', to: `/p/${co}/workflows/new` }
  else if (!w) msg = { title: 'Make one for your own team', body: 'You’ve seen a recipe run. Orion will ask four questions and draft yours.', cta: 'Build my workflow', to: `/p/${co}/workflows/new` }
  else if (!w.connected)
    msg = reader
      ? { title: 'Your workflow only needs data', body: 'You don’t need credentials. Send a setup link to whoever runs your data warehouse.', cta: 'Send to my data person', to: builderUrl(g, 'data') }
      : { title: 'Your workflow only needs data', body: 'Connect BigQuery, Snowflake or Databricks and Orion maps your tables to the recipe.', cta: 'Connect data', to: builderUrl(g, 'data') }
  else if (!w.scheduled) msg = { title: `“${w.name}” has never run on its own`, body: 'Until it has a schedule, nothing happens unless someone presses Run.', cta: 'Schedule it', to: builderUrl(g, 'trigger') }
  else if (!g.journey.invited) msg = { title: 'Bring a teammate into the room', body: 'Workflows stick when two people own them. Invite the person who reads these reports.', cta: 'Invite a teammate', to: builderUrl(g, 'results') }
  else
    msg = reader
      ? { title: 'Send this week’s brief to one real client', body: 'Turn on external delivery for one client and keep approval on.', cta: 'Open workflow', to: builderUrl(g, 'trigger') }
      : { title: 'Ready for recipe two?', body: 'Teams that run two workflows keep using Orion. Builder office hours are on Thursdays.', cta: 'Browse recipes', to: `/p/${co}/workflows/new` }
  return (
    <div className="fade-up flex flex-wrap items-center gap-3 rounded-[12px] border border-gravity/25 bg-gravity-tint/60 px-3.5 py-3" data-tour="nudge">
      <Sparkles size={16} className="shrink-0 text-gravity" />
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-semibold text-ink">{msg.title}</div>
        <div className="text-[12px] leading-[17px] text-ink-2">{msg.body}</div>
      </div>
      <Link to={msg.to} className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[8px] bg-gravity px-3 text-[12px] font-medium text-white">
        {msg.cta} <ArrowRight size={13} />
      </Link>
    </div>
  )
}
