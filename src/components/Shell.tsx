import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Sparkles, ArrowUpRight, BookOpen, ChevronRight, FileText, Folder, Gauge, LayoutDashboard, Menu, Search, SlidersHorizontal, X } from 'lucide-react'
import { companies } from '../data'
import { projects as showcase } from '../showcase'
import { cx } from '../lib/format'
import { GravityToggle, ReplayTours } from '../gravity/Gravity'
import { JourneyChecklist } from '../gravity/Journey'
import { gravity } from '../gravity/store'
import { useGravity } from '../gravity/store'

export function OrionMark({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M12 2v6M12 16v6M2 12h6M16 12h6M5 5l3.5 3.5M15.5 15.5 19 19M19 5l-3.5 3.5M8.5 15.5 5 19" />
    </svg>
  )
}

function Logo() {
  return (
    <Link to="/projects" className="flex items-center gap-2 px-2 text-[19px] font-medium tracking-[-0.3px] text-ink">
      <OrionMark /> Orion
    </Link>
  )
}

function NavItem({ to, icon, children, tour, onClick }: { to: string; icon: ReactNode; children: ReactNode; tour?: string; onClick?: () => void }) {
  return (
    <NavLink
      to={to}
      data-tour={tour}
      onClick={onClick}
      className={({ isActive }) => cx('flex h-8 items-center gap-2.5 rounded-[8px] px-2 text-[13px] whitespace-nowrap', isActive ? 'bg-surface-3 font-medium text-ink' : 'text-ink-2 hover:bg-surface-2')}
    >
      {icon}
      <span className="min-w-0 truncate">{children}</span>
    </NavLink>
  )
}

function Group({ label, tag, open, onToggle, children }: { label: string; tag?: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <div className="mt-3">
      <button onClick={onToggle} aria-expanded={open} className="flex h-7 w-full items-center gap-1.5 rounded-[6px] px-2 text-[11px] font-semibold tracking-[0.04em] text-ink-3 uppercase hover:text-ink-2">
        <ChevronRight size={12} className={cx('shrink-0 transition-transform', open && 'rotate-90')} />
        <span className="truncate">{label}</span>
        {tag && <span className="ml-auto shrink-0 rounded-full bg-orion-tint px-1.5 py-px text-[9.5px] font-semibold tracking-normal text-orion normal-case">{tag}</span>}
      </button>
      {open && <div className="mt-0.5 space-y-px">{children}</div>}
    </div>
  )
}

function ProjectLink({ to, color, name, onClick }: { to: string; color: string; name: string; onClick: () => void }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      title={name}
      className={({ isActive }) => cx('flex h-8 items-center gap-2.5 rounded-[8px] px-2 text-[13px]', isActive ? 'bg-surface-3 font-medium text-ink' : 'text-ink-2 hover:bg-surface-2')}
    >
      <span className="size-2 shrink-0 rounded-full" style={{ background: color }} />
      <span className="min-w-0 truncate">{name}</span>
    </NavLink>
  )
}

function Sidebar({ open, onClose, onSearch }: { open: boolean; onClose: () => void; onSearch: () => void }) {
  const g = useGravity()
  const [today, setToday] = useState(true)
  const [proposed, setProposed] = useState(true)
  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={onClose} />}
      <aside
        className={cx(
          'fixed inset-y-0 left-0 z-50 flex w-[264px] max-w-[85vw] shrink-0 flex-col bg-canvas transition-transform lg:static lg:z-auto lg:w-[248px] lg:translate-x-0 lg:transition-none',
          open ? 'translate-x-0 shadow-xl' : '-translate-x-full',
        )}
      >
        {/* Top: logo, search and main links. Never scrolls. */}
        <div className="shrink-0 px-3 pt-3">
          <div className="flex h-9 items-center justify-between">
            <Logo />
            <button onClick={onClose} className="grid size-7 place-items-center rounded-md text-ink-3 hover:bg-surface-2 lg:hidden" aria-label="Close navigation">
              <X size={16} />
            </button>
          </div>
          <button onClick={onSearch} className="mt-4 flex h-8 w-full items-center gap-2.5 rounded-[8px] border border-line bg-white px-2 text-[13px] text-ink-3 hover:border-ink-4">
            <Search size={15} className="shrink-0" /> <span className="truncate">Search</span>
            <span className="ml-auto shrink-0 rounded-[4px] border border-line px-1 font-mono text-[10px]">⌘K</span>
          </button>
          <nav className="mt-3 space-y-px">
            <NavItem to="/projects" icon={<Folder size={16} className="shrink-0 text-ink-3" />} onClick={onClose}>All projects</NavItem>
            <NavItem to="/context" tour="nav-context" icon={<BookOpen size={16} className="shrink-0 text-ink-3" />} onClick={onClose}>Context</NavItem>
            <NavItem to="/admin" icon={<SlidersHorizontal size={16} className="shrink-0 text-ink-3" />} onClick={onClose}>Admin settings</NavItem>
          </nav>
        </div>

        {/* Middle: the project lists. The only part that scrolls. */}
        <div className="mt-2 min-h-0 flex-1 overflow-y-auto border-t border-line px-3 pb-3">
          <Group label="Orion today" open={today} onToggle={() => setToday((o) => !o)}>
            {companies.map((c) => <ProjectLink key={c.id} to={`/p/${c.id}`} color={c.theme.accent} name={c.project} onClick={onClose} />)}
          </Group>
          <Group label="Proposed" tag="Concept" open={proposed} onToggle={() => setProposed((o) => !o)}>
            {showcase.map((p) => <ProjectLink key={p.id} to={`/s/${p.id}`} color={p.color} name={p.name} onClick={onClose} />)}
          </Group>
          <div className="mt-3"><JourneyChecklist /></div>
        </div>

        {/* Bottom: trial, help and account. Pinned, compact. */}
        <div className="shrink-0 space-y-1 border-t border-line px-3 pt-2.5 pb-3">
          <div className="rounded-[10px] border border-line bg-white px-3 py-2.5">
            <div className="flex items-center justify-between gap-2 text-[12px]">
              <span className="font-medium text-orion"><b className="font-semibold">13 days</b> left in trial</span>
              <a href="#" onClick={(e) => e.preventDefault()} className="inline-flex shrink-0 items-center gap-0.5 font-medium text-ink hover:underline">Talk to us <ArrowUpRight size={12} /></a>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-3">
              <div className="h-full w-[45%] rounded-full bg-orion" />
            </div>
          </div>
          <ReplayTours />
          <Link to="/welcome" onClick={gravity.restartJourney} className="flex h-8 w-full items-center gap-2.5 rounded-[8px] px-2 text-[13px] text-ink-2 hover:bg-surface-2">
            <Sparkles size={15} className="shrink-0 text-ink-3" /> <span className="truncate">Restart onboarding</span>
          </Link>
          <div className="flex h-9 items-center gap-2.5 px-2 text-[13px]">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-3 text-[10px] font-semibold">{g.name.slice(0, 2).toUpperCase()}</span>
            <span className="truncate text-ink-2">{g.name}</span>
          </div>
        </div>
      </aside>
    </>
  )
}

export function AppLayout() {
  const [nav, setNav] = useState(false)
  const [search, setSearch] = useState(false)
  const loc = useLocation()
  useEffect(() => setNav(false), [loc.pathname])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearch((s) => !s)
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  return (
    <div className="flex h-full bg-canvas">
      <Sidebar open={nav} onClose={() => setNav(false)} onSearch={() => setSearch(true)} />
      <div className="flex min-w-0 flex-1 flex-col p-0 lg:py-1.5 lg:pr-1.5">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white lg:rounded-[12px] lg:border lg:border-line">
          <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-line px-3 lg:hidden">
            <button onClick={() => setNav(true)} aria-label="Open navigation" className="grid size-8 place-items-center rounded-md text-ink-2 hover:bg-surface-2">
              <Menu size={18} />
            </button>
            <Logo />
            <button onClick={() => setSearch(true)} aria-label="Search" className="grid size-8 place-items-center text-ink-2">
              <Search size={17} />
            </button>
          </div>
          <main key={loc.pathname} className="min-h-0 flex-1 overflow-y-auto">
            <Outlet />
          </main>
        </div>
      </div>
      {search && <SearchPalette onClose={() => setSearch(false)} />}
    </div>
  )
}

/** Top-right of shell pages: Gravity toggle plus page actions. */
export function PageBar({ left, right }: { left?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-5">
      <div className="flex min-w-0 items-center gap-2 text-[13px] text-ink-2">{left}</div>
      <div className="flex items-center gap-2" data-tour="gravity-toggle">
        {right}
        <GravityToggle />
      </div>
    </div>
  )
}

function SearchPalette({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const items = useMemo(() => {
    const all: { label: string; sub: string; to: string; icon: ReactNode }[] = []
    for (const c of companies) {
      all.push({ label: c.project, sub: 'Project', to: `/p/${c.id}`, icon: <Folder size={15} /> })
      all.push({ label: c.dashboard.title, sub: `Dashboard · ${c.project}`, to: `/p/${c.id}/dash`, icon: <LayoutDashboard size={15} /> })
      all.push({ label: c.report.title, sub: `Report · ${c.project}`, to: `/p/${c.id}/report`, icon: <FileText size={15} /> })
      c.metrics.forEach((m) => all.push({ label: m.name, sub: `Metric · ${c.project} · ${m.value}`, to: `/p/${c.id}/metrics`, icon: <Gauge size={15} /> }))
      all.push({ label: c.context.title, sub: 'Context page', to: `/context/${c.id}`, icon: <BookOpen size={15} /> })
    }
    for (const p of showcase) {
      all.push({ label: p.name, sub: `Project · ${p.segment}`, to: `/s/${p.id}`, icon: <Folder size={15} /> })
      p.workflows.forEach((w) => all.push({ label: w.name, sub: `Workflow · ${p.name}`, to: `/s/${p.id}/${w.id}`, icon: <FileText size={15} /> }))
    }
    const s = q.trim().toLowerCase()
    return (s ? all.filter((i) => (i.label + ' ' + i.sub).toLowerCase().includes(s)) : all).slice(0, 12)
  }, [q])
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center bg-black/30 p-4 pt-[12vh]" onMouseDown={onClose}>
      <div onMouseDown={(e) => e.stopPropagation()} className="fade-up w-[560px] max-w-full overflow-hidden rounded-[14px] bg-white shadow-2xl">
        <div className="flex items-center gap-2 border-b border-line px-4">
          <Search size={16} className="text-ink-3" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search projects, dashboards, metrics, context…" className="h-12 flex-1 bg-transparent text-[14px] outline-none placeholder:text-ink-4" />
          <span className="rounded border border-line px-1.5 font-mono text-[10px] text-ink-3">esc</span>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-1.5">
          {items.map((i) => (
            <li key={i.to + i.label}>
              <button onClick={() => (nav(i.to), onClose())} className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2 text-left hover:bg-surface-2">
                <span className="text-ink-3">{i.icon}</span>
                <span className="min-w-0">
                  <span className="block truncate text-[13px] text-ink">{i.label}</span>
                  <span className="block truncate text-[11px] text-ink-3">{i.sub}</span>
                </span>
              </button>
            </li>
          ))}
          {items.length === 0 && <li className="px-3 py-6 text-center text-[13px] text-ink-3">No matches</li>}
        </ul>
      </div>
    </div>
  )
}
