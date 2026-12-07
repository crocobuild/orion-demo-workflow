import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ChevronDown, Clock, LayoutGrid, List, Plus, Search, Users } from 'lucide-react'
import { companies } from '../data'
import { cx } from '../lib/format'
import { PageBar } from '../components/Shell'
import { Tour } from '../gravity/Gravity'
import { TOURS } from '../gravity/tours'
import { useGravity } from '../gravity/store'
import { roleCo } from '../gravity/recipes'
import { projects as showcase } from '../showcase'

export default function Projects() {
  const [q, setQ] = useState('')
  const [grid, setGrid] = useState(true)
  const g = useGravity()
  if (!g.role) return <Navigate to="/welcome" replace />
  const start = roleCo(g.role)
  const list = companies.filter((c) => (c.project + c.description).toLowerCase().includes(q.toLowerCase()))
  return (
    <div>
      <PageBar />
      <div className="px-4 pb-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-[22px] font-medium tracking-[-0.3px]">Projects</h1>
          <button className="inline-flex h-8 items-center gap-1.5 rounded-[7px] bg-ink px-3 text-[13px] font-medium text-white">
            <Plus size={14} /> New Project
          </button>
        </div>
        <div className="mt-5">
          <h2 className="text-[16px] font-medium">Orion today</h2>
          <p className="mt-0.5 text-[12px] text-ink-3">How Orion works now: a team asks questions of its own data and builds analysis workflows for itself.</p>
        </div>
        <div className="mt-4 flex border-b border-line">
          <span className="-mb-px inline-flex items-center gap-2 border-b-2 border-ink pr-2 pb-2.5 text-[13px] font-medium">
            Shared with You <span className="rounded bg-surface-2 px-1.5 text-[11px] text-ink-3">{companies.length}</span>
          </span>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <label className="flex h-8 w-full items-center gap-2 rounded-[7px] border border-line px-2.5 sm:w-[260px]">
            <Search size={14} className="text-ink-3" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search projects..." className="w-full bg-transparent text-[13px] outline-none placeholder:text-ink-4" />
          </label>
          <div className="flex items-center gap-2">
            <span className="flex rounded-[7px] border border-line p-0.5">
              <button onClick={() => setGrid(true)} aria-label="Grid" className={cx('grid size-6 place-items-center rounded-[5px]', grid && 'bg-surface-2')}>
                <LayoutGrid size={13} />
              </button>
              <button onClick={() => setGrid(false)} aria-label="List" className={cx('grid size-6 place-items-center rounded-[5px]', !grid && 'bg-surface-2')}>
                <List size={13} />
              </button>
            </span>
            <button className="inline-flex h-8 items-center gap-1 rounded-[7px] border border-line px-2.5 text-[12px]">
              Latest run <ChevronDown size={13} />
            </button>
            <button className="h-8 rounded-[7px] border border-line px-2.5 text-[12px]">Filter by Group</button>
          </div>
        </div>
        <div data-tour="project-cards" className={cx('mt-5 grid gap-3', grid ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4' : 'grid-cols-1')}>
          {list.map((c) => (
            <Link key={c.id} to={`/p/${c.id}`} className={cx('group flex flex-col rounded-[10px] border bg-white p-3.5 transition-shadow hover:shadow-[0_4px_16px_rgb(0_0_0/0.06)]', g.on && c.id === start && !g.journey.built ? 'border-gravity ring-1 ring-gravity/40' : 'border-line')}>
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-full" style={{ background: c.theme.accent }} />
                <span className="text-[14px] font-medium">{c.project}</span>
                {g.on && c.id === start && !g.journey.built && <span className="rounded-full bg-gravity px-2 py-0.5 text-[10px] font-medium text-white">Start here</span>}
                {g.on && <span className="ml-auto rounded-full bg-gravity-tint px-2 py-0.5 text-[10px] font-medium text-gravity">{c.hotspots.length + c.traps.length} insights</span>}
              </div>
              <p className={cx('mt-1.5 text-[13px] leading-[18px] text-ink-2', grid && 'line-clamp-2')}>{c.description}</p>
              <div className="mt-3 flex items-center gap-3 text-[11px] text-ink-3">
                <span className="inline-flex items-center gap-1">
                  <Users size={12} /> 1
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock size={12} /> Activity 1w ago
                </span>
                <span className="ml-auto rounded bg-orion-tint px-1.5 py-0.5 text-[10px] font-semibold text-orion">BigQuery</span>
              </div>
            </Link>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap items-baseline gap-2">
          <h2 className="text-[16px] font-medium">Proposed: client-facing workflows</h2>
          <span className="rounded-full bg-orion-tint px-2 py-0.5 text-[10px] font-semibold text-orion">Concept</span>
          <p className="w-full text-[12px] text-ink-3">Where Orion could go: one company per target segment, each sending a report or alert to every one of its clients or partners, with every number traced. Not in Orion today.</p>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {showcase.filter((p) => (p.name + p.description + p.segment).toLowerCase().includes(q.toLowerCase())).map((p) => (
            <Link key={p.id} to={`/s/${p.id}`} className="group flex flex-col rounded-[10px] border border-line bg-white p-3.5 transition-shadow hover:shadow-[0_4px_16px_rgb(0_0_0/0.06)]">
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-full" style={{ background: p.color }} />
                <span className="text-[14px] font-medium">{p.name}</span>
              </div>
              <div className="mt-1 text-[11px] text-ink-3">{p.segment}</div>
              <p className="mt-1.5 line-clamp-2 text-[13px] leading-[18px] text-ink-2">{p.icp}</p>
              <div className="mt-3 flex items-center gap-3 text-[11px] text-ink-3">
                <span>{p.workflows.length} workflows</span>
                <span>{Math.max(...p.workflows.map((w) => w.n))} {p.entityNoun.split(',')[0]}</span>
                <span className="ml-auto rounded bg-orion-tint px-1.5 py-0.5 text-[10px] font-semibold text-orion">{p.warehouse}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
      <Tour id="projects" steps={TOURS.projects} />
    </div>
  )
}
