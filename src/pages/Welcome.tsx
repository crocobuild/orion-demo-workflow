import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Hash, MessageSquareText, Play } from 'lucide-react'
import { OrionMark } from '../components/Shell'
import { gravity, useGravity, type Role } from '../gravity/store'
import { RECIPES, type Recipe } from '../gravity/recipes'
import { cx } from '../lib/format'

/* First screen: lead with the result. Pick the job you want gone; see the finished
   output and the Slack message before anything is connected. */

const ROLE_TABS: { id: Role; label: string }[] = [
  { id: 'agency', label: 'Agency' },
  { id: 'platform', label: 'Platform' },
  { id: 'fintech', label: 'Finance' },
  { id: 'saas', label: 'Ops' },
]

export function OutputThumb({ r }: { r: Recipe }) {
  const name = r.sample[0]
  if (r.output === 'Alert digest')
    return (
      <div className="h-full bg-white p-2.5">
        <div className="text-[7px] font-semibold text-ink-3 uppercase">{r.title}</div>
        {r.sample.slice(0, 4).map((n, i) => (
          <div key={n} className="mt-1 flex items-center gap-1.5">
            <span className={cx('size-1.5 shrink-0 rounded-full', i < 2 ? 'bg-red-500' : 'bg-ok')} />
            <span className="truncate text-[8px] font-medium">{n}</span>
            <span className={cx('ml-auto shrink-0 text-[7px] whitespace-nowrap', i < 2 ? 'text-red-600' : 'text-ink-4')}>{i < 2 ? 'Alert' : 'OK'}</span>
          </div>
        ))}
      </div>
    )
  if (r.output === 'Document')
    return (
      <div className="h-full bg-white p-2.5">
        <div className="text-[7px] text-ink-3">{name}</div>
        <div className="mt-0.5 text-[10px] leading-[11px] font-bold">{r.title}</div>
        {[90, 75, 82].map((w, i) => <div key={i} className="mt-1.5 h-1 rounded bg-surface-3" style={{ width: `${w}%` }} />)}
        <div className="mt-2 grid grid-cols-3 gap-0.5">
          {Array.from({ length: 9 }, (_, i) => <span key={i} className={cx('h-2 rounded-[1px]', i < 3 ? 'bg-ink-3/60' : 'bg-surface-2')} />)}
        </div>
      </div>
    )
  return (
    <div className="h-full bg-[#141a2e] p-2.5 text-white">
      <div className="text-[7px] text-white/60">{name} · {r.output === 'Slide deck' ? 'Slide 1 of 6' : 'Dashboard'}</div>
      <div className="mt-0.5 text-[10px] leading-[11px] font-bold">{r.kpi} this period</div>
      <div className="mt-2 flex h-9 items-end gap-0.5">
        {[5, 6, 4, 7, 6, 8, 5, 7, 9, 6].map((h, i) => <span key={i} className="flex-1 rounded-t-[1px]" style={{ height: h * 4, background: i === 8 ? '#f97316' : '#5b7cfa' }} />)}
      </div>
    </div>
  )
}

export default function Welcome() {
  const g = useGravity()
  const nav = useNavigate()
  const [role, setRole] = useState<Role>(g.role ?? 'agency')
  const cards = [...RECIPES.filter((r) => r.role === role), ...RECIPES.filter((r) => r.role !== role)].slice(0, 6)
  const pick = (r: Recipe) => {
    gravity.onboard(role, g.persona ?? 'builder')
    nav(`/p/${r.co}/workflows/new/${r.id}/sample`)
  }
  return (
    <div className="min-h-full bg-canvas px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-[1040px]">
        <div className="flex items-center gap-2 text-[19px] font-medium"><OrionMark /> Orion</div>
        <h1 className="mt-8 text-[28px] leading-[34px] font-semibold tracking-[-0.4px] sm:text-[36px] sm:leading-[42px]">What do you want off your plate, {g.name}?</h1>
        <p className="mt-2 max-w-[60ch] text-[15px] leading-[22px] text-ink-2">Pick one. You’ll see it run on sample data in under two minutes, before you connect anything.</p>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="text-[13px] text-ink-3">I work at</span>
          <div className="flex rounded-[10px] border border-line bg-white p-0.5">
            {ROLE_TABS.map((t) => (
              <button key={t.id} onClick={() => setRole(t.id)} aria-pressed={role === t.id} className={cx('h-8 rounded-[8px] px-3 text-[13px]', role === t.id ? 'bg-ink font-medium text-white' : 'text-ink-2 hover:bg-surface-2')}>
                {t.label}
              </button>
            ))}
          </div>
          <span className="text-[13px] text-ink-3">· we’ll put your most common jobs first</span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((r) => (
            <button key={r.id} onClick={() => pick(r)} className="group flex flex-col overflow-hidden rounded-[14px] border border-line bg-white text-left transition-shadow hover:shadow-[0_6px_24px_rgb(0_0_0/0.08)]">
              <div className="grid grid-cols-[1fr_1.1fr] gap-2 bg-surface-2 p-3">
                <div className="h-[92px] overflow-hidden rounded-[6px] border border-line shadow-sm"><OutputThumb r={r} /></div>
                <div className="flex flex-col rounded-[6px] border border-line bg-white p-2">
                  <div className="flex items-center gap-1 text-[8px] text-ink-3"><Hash size={8} /> {r.alert.split('·')[0].trim().toLowerCase().replace(/\s+/g, '-')}</div>
                  <div className="mt-1 flex gap-1.5">
                    <span className="grid size-4 shrink-0 place-items-center rounded-[3px] bg-ink text-white"><OrionMark size={9} /></span>
                    <div className="min-w-0">
                      <div className="text-[8px] font-semibold">Orion <span className="font-normal text-ink-4">7:02 AM</span></div>
                      <div className="line-clamp-4 text-[8.5px] leading-[11px] text-ink-2">{r.alertLine(r.sample[1])}</div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <div className="text-[15px] font-medium">{r.title}</div>
                <p className="mt-1 text-[12.5px] leading-[18px] text-ink-2">{r.outcome}</p>
                <p className="mt-1.5 text-[11.5px] text-ok">Saves {r.saved.replace(/^About /, 'about ')}</p>
                <div className="mt-auto flex items-center gap-2 pt-3 text-[11px] text-ink-3">
                  <span className="min-w-0 truncate">{r.when}</span>
                  <span className="ml-auto inline-flex shrink-0 items-center gap-1 font-medium whitespace-nowrap text-ink group-hover:text-orion"><Play size={11} /> See it run</span>
                </div>
              </div>
            </button>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link to="/workflows/new" onClick={() => gravity.onboard(role, g.persona ?? 'builder')} className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-line bg-white px-4 text-[13px] font-medium hover:border-ink-4">
            <MessageSquareText size={15} /> None of these? Describe it in your own words <ArrowRight size={14} />
          </Link>
          <button onClick={() => (gravity.onboard(role, g.persona ?? 'builder'), nav('/projects'))} className="h-10 px-2 text-[13px] text-ink-3 hover:text-ink">
            Skip, I’ll explore on my own
          </button>
        </div>
      </div>
    </div>
  )
}
