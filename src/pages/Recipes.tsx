import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Bell, Blocks, Clock, Database, MessageSquare, Play, Send, Split, Zap } from 'lucide-react'
import { byId } from '../data'
import { PageBar } from '../components/Shell'
import { Tour } from '../gravity/Gravity'
import { TOURS } from '../gravity/tours'
import { useGravity, type Role } from '../gravity/store'
import { RECIPES, ROLES, type Recipe } from '../gravity/recipes'
import { cx } from '../lib/format'
import NotFound from './NotFound'

/** A small picture of the finished deliverable, so people see the result before the machinery. */
export function OutputThumb({ r, name, flagged, i = 0 }: { r: Recipe; name: string; flagged?: boolean; i?: number }) {
  const bars = [5, 7, 4, 6, 8, 5, 7].map((h, j) => ((h + i * (j + 1)) % 7) + 2)
  if (r.output === 'Alert digest')
    return (
      <div className="h-full bg-white p-2.5 text-[9px] leading-[12px]">
        <div className="flex items-center gap-1 font-semibold text-ink">
          <span className="grid size-3.5 place-items-center rounded-[3px] bg-[#4a154b] text-[7px] text-white">#</span> {r.primary.split(' · ')[0]}
        </div>
        <div className={cx('mt-1.5 rounded-[4px] border-l-2 px-1.5 py-1', flagged ? 'border-red-500 bg-red-50 text-red-900' : 'border-ok bg-ok-tint text-ink-2')}>
          <b className="font-semibold">{name}</b> · {flagged ? 'needs attention' : 'on track'}
        </div>
        <div className="mt-1 h-1.5 w-3/4 rounded bg-surface-3" />
        <div className="mt-1 h-1.5 w-1/2 rounded bg-surface-3" />
      </div>
    )
  return (
    <div className="relative h-full bg-white p-2.5">
      {flagged && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-red-500" />}
      <div className="text-[7px] text-ink-3">{r.output}</div>
      <div className="mt-0.5 truncate text-[10px] leading-[12px] font-bold text-ink">{name}</div>
      <div className="mt-1 text-[7px] text-ink-3">
        {r.kpi} <b className={cx('font-semibold', flagged ? 'text-red-600' : 'text-ok')}>{flagged ? '−22%' : `+${4 + (i % 9)}%`}</b>
      </div>
      <div className="mt-1.5 flex h-7 items-end gap-0.5">
        {bars.map((h, j) => (
          <span key={j} className="flex-1 rounded-t-[1px]" style={{ height: h * 3, background: j === bars.length - 1 && flagged ? '#ef4444' : '#2f6bff', opacity: 0.35 + j * 0.09 }} />
        ))}
      </div>
    </div>
  )
}

export function RecipeSteps({ r, compact }: { r: Recipe; compact?: boolean }) {
  const rows = [
    { icon: <Zap size={12} />, k: 'When', v: r.when },
    { icon: <Database size={12} />, k: 'Uses', v: r.data.join(', ') },
    { icon: <Split size={12} />, k: 'One per', v: `${r.per} (${r.units.toLocaleString()} in a typical account)` },
    { icon: <Send size={12} />, k: 'Sends to', v: r.primary },
    { icon: <Bell size={12} />, k: 'Alerts', v: `${r.alert}, only if ${r.rule.toLowerCase()}` },
  ]
  return (
    <ul className={cx('space-y-1', compact ? 'text-[11px]' : 'text-[12px]')}>
      {rows.map((x) => (
        <li key={x.k} className="flex gap-2">
          <span className="mt-0.5 text-ink-3">{x.icon}</span>
          <span className="w-[52px] shrink-0 text-ink-3">{x.k}</span>
          <span className="min-w-0 text-ink-2">{x.v}</span>
        </li>
      ))}
    </ul>
  )
}

/** Screen 4: recipe gallery, shown before any blank chat box. */
export default function Recipes() {
  const { co } = useParams()
  const c = byId(co)
  const g = useGravity()
  const [role, setRole] = useState<Role>(g.role ?? 'agency')
  if (!c) return <NotFound />
  const list = RECIPES.filter((r) => r.role === role)
  return (
    <div>
      <PageBar
        left={
          <Link to={`/p/${c.id}/workflows`} className="inline-flex items-center gap-1.5 hover:text-ink">
            <ArrowLeft size={14} /> Workflows
          </Link>
        }
      />
      <div className="px-4 pb-14 sm:px-6">
        <h1 className="text-[22px] font-medium tracking-[-0.3px]">Start from a recipe</h1>
        <Link to={`/p/${c.id}/workflows/new/${list[0].id}/build?blank=1`} className="float-right ml-3 inline-flex h-8 items-center gap-1.5 rounded-[7px] border border-line px-3 text-[12px] text-ink-2 hover:bg-surface-2">
          <Blocks size={13} /> Start blank on the canvas
        </Link>
        <p className="mt-1 max-w-[62ch] text-[13px] text-ink-2">Each recipe is a complete workflow. Run it on sample data first to see exactly what your clients and team would receive, then make it yours in chat.</p>
        <div className="mt-4 flex flex-wrap gap-1.5" role="tablist">
          {ROLES.map((r) => (
            <button key={r.id} role="tab" aria-selected={role === r.id} onClick={() => setRole(r.id)} className={cx('h-8 rounded-full px-3 text-[12px]', role === r.id ? 'bg-ink text-white' : 'bg-surface-2 text-ink-2 hover:bg-surface-3')}>
              {r.label}
              {g.role === r.id && <span className="ml-1.5 opacity-70">· you</span>}
            </button>
          ))}
        </div>
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3" data-tour="recipes">
          {list.map((r, i) => (
            <article key={r.id} className="flex flex-col overflow-hidden rounded-[12px] border border-line bg-white">
              <div className="grid grid-cols-3 gap-1.5 border-b border-line bg-surface-2 p-3">
                {r.sample.slice(0, 3).map((n, j) => (
                  <div key={n} className="h-[88px] overflow-hidden rounded-[6px] border border-line shadow-sm">
                    <OutputThumb r={r} name={n} flagged={j === 1} i={j + i} />
                  </div>
                ))}
              </div>
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-[15px] font-semibold">{r.title}</h2>
                  {i === 0 && g.role === role && <span className="shrink-0 rounded-full bg-gravity-tint px-2 py-0.5 text-[10px] font-medium text-gravity">Most popular</span>}
                </div>
                <p className="mt-1 text-[13px] leading-[18px] text-ink-2">{r.outcome}</p>
                <div className="mt-3">
                  <RecipeSteps r={r} />
                </div>
                <div className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-ok">
                  <Clock size={12} /> {r.saved}
                </div>
                <div className="mt-4 flex flex-wrap gap-2 pt-1">
                  <Link to={`/p/${c.id}/workflows/new/${r.id}/sample`} className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-ink px-3.5 text-[13px] font-medium text-white">
                    <Play size={13} /> Try on sample data
                  </Link>
                  <Link to={`/p/${c.id}/workflows/new/${r.id}/build`} className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-line px-3 text-[13px] text-ink-2 hover:bg-surface-2">
                    <MessageSquare size={13} /> Customize in chat
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
      <Tour id="recipes" steps={TOURS.recipes} />
    </div>
  )
}
