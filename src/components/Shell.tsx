import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Sparkles, ArrowUpRight, BookOpen, ChevronDown, ChevronUp, FileText, Folder, Gauge, LayoutDashboard, Menu, PanelLeft, Plus, Search, SlidersHorizontal, X } from 'lucide-react'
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
      className={({ isActive }) => cx('flex h-8 items-center gap-2.5 rounded-[8px] px-2 text-[13px]', isActive ? 'bg-surface-3 font-medium text-ink' : 'text-ink-2 hover:bg-surface-2')}
    >
      {icon}
      {children}
    </NavLink>
  )
}

function Sidebar({ open, onClose, onSearch }: { open: boolean; onClose: () => void; onSearch: () => void }) {
  const g = useGravity()
  const [projOpen, setProjOpen] = useState(true)
  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={onClose} />}
      <aside
        className={cx(
          'fixed inset-y-0 left-0 z-50 flex overflow-y-auto w-[236px] max-w-[85vw] flex-col bg-canvas px-2.5 py-3 transition-transform lg:static lg:z-auto lg:w-[208px] lg:translate-x-0 lg:transition-none',
          open ? 'translate-x-0 shadow-xl' : '-translate-x-full',
        )}
      >
        <div className="flex items-center justify-between px-1">
          <button onClick={onClose} className="grid size-7 place-items-center rounded-md text-ink-3 hover:bg-surface-2" aria-label="Toggle sidebar">
            <PanelLeft size={16} />
          </button>
          <span className="lg:hidden">
            <button onClick={onClose} aria-label="Close" className="grid size-7 place-items-center text-ink-3">
              <X size={16} />
            </button>
          </span>
        </div>
        <div className="mt-6 mb-8">
          <Logo />
        </div>
        <button onClick={onSearch} className="flex h-8 items-center gap-2.5 rounded-[8px] px-2 text-[13px] text-ink-2 hover:bg-surface-2">
          <Search size={16} className="text-ink-3" /> Search
          <span className="ml-auto rounded-[4px] border border-line px-1 font-mono text-[10px] text-ink-3">⌘K</span>
        </button>
        <div className="mt-1 flex items-center">
          <NavItem to="/projects" icon={<Folder size={16} className="text-ink-3" />}>
            Projects
          </NavItem>
          <button onClick={() => setProjOpen((o) => !o)} className="ml-auto grid size-7 place-items-center text-ink-3" aria-label="Expand projects">
            {projOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
        {projOpen && (
          <div className="mt-1 mb-2 space-y-0.5 pl-3">
            <div className="flex items-center justify-between px-2 text-[11px] text-ink-3">
              Orion today <Plus size={12} />
            </div>
            {companies.map((c) => (
              <NavLink key={c.id} to={`/p/${c.id}`} onClick={onClose} className={({ isActive }) => cx('flex h-7 items-center gap-2 rounded-[6px] px-2 text-[12px]', isActive ? 'bg-surface-3 text-ink' : 'text-ink-2 hover:bg-surface-2')}>
                <span className="size-2 rounded-full" style={{ background: c.theme.accent }} />
                <span className="truncate">{c.project}</span>
              </NavLink>
            ))}
            <div className="flex items-center justify-between px-2 pt-2 text-[11px] text-ink-3">Proposed: client workflows</div>
            {showcase.map((p) => (
              <NavLink key={p.id} to={`/s/${p.id}`} onClick={onClose} className={({ isActive }) => cx('flex h-7 items-center gap-2 rounded-[6px] px-2 text-[12px]', isActive ? 'bg-surface-3 text-ink' : 'text-ink-2 hover:bg-surface-2')}>
                <span className="size-2 rounded-full" style={{ background: p.color }} />
                <span className="truncate">{p.name}</span>
              </NavLink>
            ))}
          </div>
        )}
        <div className="my-2 border-t border-line" />
        <NavItem to="/admin" icon={<SlidersHorizontal size={16} className="text-ink-3" />} onClick={onClose}>
          Admin Settings
        </NavItem>
        <NavItem to="/context" tour="nav-context" icon={<BookOpen size={16} className="text-ink-3" />} onClick={onClose}>
          Context
        </NavItem>

        <div className="mt-auto space-y-2">
          <JourneyChecklist />
          <div className="rounded-[10px] border border-line bg-white p-3">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[24px] font-semibold text-orion">13</span>
              <span className="text-[13px] font-medium text-orion">Days left in trial</span>
            </div>
            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-3">
              <div className="h-full w-[45%] rounded-full bg-orion" />
            </div>
            <p className="mt-3 text-[12px] leading-[16px] text-ink-2">Have questions? Get a personalized session with our solutions team.</p>
            <button className="mt-2.5 flex h-8 w-full items-center justify-center gap-1 rounded-[7px] bg-ink text-[12px] font-medium text-white">
              Talk to our team <ArrowUpRight size={13} />
            </button>
          </div>
          <ReplayTours />
          <Link to="/welcome" onClick={gravity.restartJourney} className="flex h-8 w-full items-center gap-2 rounded-[8px] px-2 text-[13px] text-ink-2 hover:bg-surface-2">
            <Sparkles size={16} className="text-ink-3" /> Restart onboarding
          </Link>
          <div className="flex items-center gap-2 px-2 py-1 text-[13px]">
            <span className="grid size-6 place-items-center rounded-full bg-surface-3 text-[10px] font-semibold">{g.name.slice(0, 2).toUpperCase()}</span>
            <span className="truncate text-ink-2">{g.name.toLowerCase()}</span>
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
