import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUp, CalendarClock, Check, ChevronDown, Filter as FilterIcon, GitBranch, History, LayoutDashboard, Link2, ListOrdered, MessageCircle, MoreHorizontal, NotebookPen, Pencil, RefreshCw, ShieldCheck, Users, X } from 'lucide-react'
import { byId } from '../data'
import type { Chart, ChartCard as CardT, Company, Kpi, Tab } from '../data/types'
import { cx } from '../lib/format'
import { ChartRenderer } from '../components/charts/ChartRenderer'
import { NotebookSidePanel } from '../components/Notebook'
import { workflows } from '../data/workflows'
import { GravityProvider, GravityToggle, HotspotChip, InsightProgress, Tour, WhyTip, useGravityCtx } from '../gravity/Gravity'
import { TOURS } from '../gravity/tours'
import NotFound from './NotFound'

export function themeVars(c: Company): CSSProperties {
  return { ['--c-accent' as string]: c.theme.accent, ['--c-accent2' as string]: c.theme.accent2, ['--c-ink' as string]: c.theme.ink, ['--c-tint' as string]: c.theme.tint }
}

/* Top bar shared by dashboard, report and lineage viewers */
export function ViewerBar({ c, title, icon, children }: { c: Company; title: string; icon: ReactNode; children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-line bg-white px-3 py-1.5 sm:px-4">
      <div className="flex min-w-0 items-center gap-3 text-[13px]">
        <Link to={`/p/${c.id}`} className="inline-flex shrink-0 items-center gap-1.5 text-ink-2 hover:text-ink">
          <ArrowLeft size={14} /> <span className="hidden sm:inline">Back to Project</span>
        </Link>
        <span className="hidden h-4 w-px bg-line sm:block" />
        <span className="flex min-w-0 items-center gap-1.5 font-medium">
          <span className="shrink-0 text-ink-3">{icon}</span>
          <span className="truncate">{title}</span>
        </span>
      </div>
      <div className="flex items-center gap-1 sm:gap-1.5">{children}</div>
    </header>
  )
}

function BarBtn({ icon, label, onClick, active, tour }: { icon: ReactNode; label: string; onClick?: () => void; active?: boolean; tour?: string }) {
  return (
    <button data-tour={tour} onClick={onClick} className={cx('inline-flex h-8 items-center gap-1.5 rounded-[7px] px-2 text-[13px] text-ink-2 hover:bg-surface-2', active && 'bg-surface-2 text-ink')}>
      {icon}
      <span className="hidden md:inline">{label}</span>
    </button>
  )
}

function Popover({ open, onClose, children, className }: { open: boolean; onClose: () => void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => ref.current && !ref.current.parentElement?.contains(e.target as Node) && onClose()
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open, onClose])
  if (!open) return null
  return (
    <div ref={ref} className={cx('fade-up absolute top-10 right-0 z-50 rounded-[10px] border border-line bg-white p-1.5 shadow-xl', className)}>
      {children}
    </div>
  )
}

export default function Dashboard() {
  const { co } = useParams()
  const c = byId(co)
  if (!c) return <NotFound />
  return <DashboardInner key={c.id} c={c} />
}

function DashboardInner({ c }: { c: Company }) {
  const nav = useNavigate()
  const [tab, setTab] = useState(c.dashboard.tabs[0].id)
  const [filters, setFilters] = useState<Record<string, string>>(Object.fromEntries(c.dashboard.filters.map((f) => [f.label, f.options[0]])))
  const [ask, setAsk] = useState(false)
  const [nb, setNb] = useState(false)
  const [more, setMore] = useState(false)
  const [ctl, setCtl] = useState(false)
  const [running, setRunning] = useState(false)
  const [ranAt, setRanAt] = useState<string | null>(null)
  const [views, setViews] = useState<Record<string, string>>({})
  const t = c.dashboard.tabs.find((x) => x.id === tab)!

  const run = () => {
    setRunning(true)
    setTimeout(() => {
      setRunning(false)
      setRanAt('just now')
    }, 1600)
  }
  // Governed fallback for trap nudges: reset every chart view showing a trap
  const governed = (trapId: string) => {
    const next = { ...views }
    c.dashboard.tabs.flatMap((x) => x.charts).forEach((card) => card.views?.forEach((v) => v.trap === trapId && (next[card.id] = card.views![0].id)))
    setViews(next)
  }

  return (
    <GravityProvider company={c} onGoverned={governed}>
      <div className="flex h-full flex-col bg-white" style={themeVars(c)}>
        <ViewerBar c={c} title={c.dashboard.viewerTitle} icon={<LayoutDashboard size={14} />}>
          <InsightProgress company={c} />
          <span className="hidden lg:inline-flex">
            <BarBtn icon={<Users size={14} />} label="Shared" />
          </span>
          <div className="relative">
            <BarBtn icon={<ShieldCheck size={14} />} label="" onClick={() => setCtl((o) => !o)} />
            <Popover open={ctl} onClose={() => setCtl(false)} className="w-[260px] p-3">
              <div className="flex items-center gap-2 text-[13px] font-medium">
                Controlled <span className="rounded bg-surface-2 px-1.5 text-[10px] text-ink-3">Admin only</span>
              </div>
              <p className="mt-1 text-[12px] text-ink-3">Edits wait as a draft until an admin approves them. Also applies to the metrics and views this dashboard uses.</p>
            </Popover>
          </div>
          <span className="hidden md:inline-flex">
            <BarBtn icon={<History size={14} />} label="History" />
          </span>
          <BarBtn icon={ask ? <X size={14} /> : <MessageCircle size={14} />} label={ask ? 'Close Chat' : 'Ask Orion'} onClick={() => (setAsk((a) => !a), setNb(false))} active={ask} />
          <BarBtn icon={<RefreshCw size={14} className={running ? 'animate-spin' : ''} />} label={running ? 'Running' : 'Run'} onClick={run} />
          <div className="relative">
            <BarBtn tour="more" icon={<MoreHorizontal size={15} />} label="More" onClick={() => setMore((o) => !o)} />
            <Popover open={more} onClose={() => setMore(false)} className="w-[190px]">
              {[
                { i: <Pencil size={14} />, l: 'Edit' },
                { i: <GitBranch size={14} />, l: 'How we got these numbers', to: `/p/${c.id}/lineage` },
                { i: <NotebookPen size={14} />, l: 'View Notebook', act: () => (setNb(true), setAsk(false)) },
                { i: <Link2 size={14} />, l: 'Share Link' },
                { i: <ListOrdered size={14} />, l: 'Run history', to: `/p/${c.id}/workflows/${workflows[c.id].id}` },
                { i: <CalendarClock size={14} />, l: 'Not scheduled', to: `/p/${c.id}/workflows/${workflows[c.id].id}` },
              ].map((m) => (
                <button key={m.l} onClick={() => (setMore(false), m.act?.(), m.to && nav(m.to))} className="flex h-8 w-full items-center gap-2 rounded-[6px] px-2 text-[13px] text-ink-2 hover:bg-surface-2">
                  {m.i}
                  {m.l}
                </button>
              ))}
            </Popover>
          </div>
          <span className="hidden sm:inline-flex">
            <GravityToggle />
          </span>
        </ViewerBar>

        <div className="flex min-h-0 flex-1">
          <div className="min-w-0 flex-1 overflow-y-auto">
            <BrandHeader c={c} />
            <div className="mx-auto max-w-[1120px] px-4 pb-16 sm:px-6">
              {ranAt && (
                <div className="fade-up mb-3 flex items-center gap-2 rounded-[8px] bg-ok-tint px-3 py-2 text-[12px] text-ok">
                  <Check size={14} /> Refreshed {ranAt} from BigQuery. Numbers unchanged: the practice warehouse is a fixed snapshot.
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3" style={{ borderColor: c.theme.header === 'hazard' ? '#111' : undefined }}>
                <Tabs c={c} tab={tab} setTab={setTab} />
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[12px] font-medium text-ink-2">
                    <FilterIcon size={12} /> Filters
                  </span>
                  {c.dashboard.filters.map((f) => (
                    <Select key={f.label} label={f.label} value={filters[f.label]} options={f.options} onChange={(v) => setFilters({ ...filters, [f.label]: v })} />
                  ))}
                </div>
              </div>
              <TabBody c={c} t={t} filters={filters} views={views} setView={(id, v) => setViews({ ...views, [id]: v })} />
              <p className="mt-10 border-t border-line pt-4 text-[11px] text-ink-3">{c.dashboard.footer}</p>
            </div>
          </div>
          {ask && <AskPanel c={c} onClose={() => setAsk(false)} />}
          {nb && <NotebookSidePanel wf={workflows[c.id]} onClose={() => setNb(false)} />}
        </div>
      </div>
      <Tour id="dashboard" steps={TOURS.dashboard} />
    </GravityProvider>
  )
}

function BrandHeader({ c }: { c: Company }) {
  const t = c.theme
  const d = c.dashboard
  if (t.header === 'hazard')
    return (
      <div>
        <div className="hazard h-2" />
        <div className="mx-auto max-w-[1120px] px-4 pt-5 pb-5 sm:px-6" style={{ fontFamily: t.display }}>
          <div className="border-2 border-black">
            <div className="flex items-stretch border-b-2 border-black">
              <div className="border-r-2 border-black px-3 py-2">
                <div className="text-[18px] leading-5 font-bold tracking-wide">STELLWOOD</div>
                <div className="text-[10px] text-ink-3">Supply operations</div>
              </div>
              <div className="flex items-center px-3 text-[14px] font-semibold">{d.kicker}</div>
              <div className="ml-auto hidden items-center border-l-2 border-black px-3 sm:flex">
                <div className="flex h-8 items-end gap-[1.5px]">
                  {Array.from({ length: 38 }, (_, i) => (
                    <span key={i} className="bg-black" style={{ width: i % 3 === 0 ? 3 : 1, height: '100%' }} />
                  ))}
                </div>
              </div>
            </div>
            <div className="px-3 py-3">
              <h1 className="text-[28px] leading-8 font-bold sm:text-[34px] sm:leading-10">{d.title}</h1>
              <p className="text-[13px] text-ink-2" style={{ fontFamily: 'Inter' }}>
                {d.subtitle}
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  return (
    <div className="relative overflow-hidden">
      {t.header === 'halftone' && <div className="halftone pointer-events-none absolute top-0 right-0 h-[150px] w-[55%] max-w-[480px]" />}
      <div className="relative mx-auto max-w-[1120px] px-4 pt-6 pb-5 sm:px-6">
        <div className="flex items-center gap-3">
          <BrandMark c={c} />
          <span className="h-4 w-px bg-line-2" />
          <span className="text-[12px] text-ink-2">{d.kicker}</span>
        </div>
        <h1 className="mt-3 text-[28px] leading-[34px] font-extrabold tracking-[-0.5px] sm:text-[36px] sm:leading-[44px]" style={{ fontFamily: t.display, color: t.ink }}>
          {d.title}
        </h1>
        <p className="mt-2 text-[13px] text-ink-2">
          {d.subtitleLead && <b className="mr-2 font-semibold text-ink">{d.subtitleLead}</b>}
          {d.subtitle}
        </p>
      </div>
    </div>
  )
}

export function BrandMark({ c }: { c: Company }) {
  const t = c.theme
  if (c.id === 'tenwick')
    return (
      <span className="flex items-center gap-1 text-[18px] font-bold" style={{ fontFamily: t.display, color: t.ink }}>
        tenwick
        <span className="ml-1 flex items-center gap-[3px]">
          <span className="size-1 rounded-full" style={{ background: t.accent }} />
          <span className="size-1.5 rounded-full" style={{ background: t.accent }} />
          <span className="size-2 rounded-full" style={{ background: t.accent }} />
        </span>
      </span>
    )
  if (c.id === 'teamloft')
    return (
      <span className="flex items-center gap-2 text-[17px] font-extrabold" style={{ fontFamily: t.display, color: t.ink }}>
        <span className="flex -space-x-1.5">
          {['#1c1c2b', t.accent, '#94a3ff', t.accent2].map((col) => (
            <span key={col} className="size-4 rounded-full border border-white" style={{ background: col }} />
          ))}
        </span>
        Teamloft
      </span>
    )
  return (
    <span className="text-[17px] font-bold tracking-wide" style={{ fontFamily: t.display, color: t.ink }}>
      {c.name.toUpperCase()}
    </span>
  )
}

function Tabs({ c, tab, setTab }: { c: Company; tab: string; setTab: (t: string) => void }) {
  const s = c.theme.tabStyle
  return (
    <div data-tour="tabs" className={cx('flex max-w-full overflow-x-auto', s === 'pill' && 'gap-1.5', s === 'segment' && 'rounded-[12px] bg-surface-2 p-1')} style={{ fontFamily: c.theme.header === 'hazard' ? c.theme.display : undefined }}>
      {c.dashboard.tabs.map((t) => {
        const on = t.id === tab
        return (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cx(
              'h-8 shrink-0 px-3.5 text-[13px] whitespace-nowrap transition-colors',
              s === 'pill' && cx('rounded-full border font-medium', on ? 'border-transparent text-white' : 'border-[var(--c-ink)] text-[var(--c-ink)] hover:bg-surface-2'),
              s === 'segment' && cx('rounded-[9px] font-medium', on ? 'bg-white text-ink shadow-sm' : 'text-ink-2'),
              s === 'underline' && cx('h-9 border-b-2 font-semibold', on ? 'border-[var(--c-ink)] text-ink' : 'border-transparent text-ink-3 hover:text-ink'),
              c.theme.header === 'hazard' && 'text-[15px]',
            )}
            style={s === 'pill' && on ? { background: c.theme.ink } : undefined}
          >
            {t.label}
          </button>
        )
      })}
    </div>
  )
}

function Select({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <label className="relative inline-flex h-7 items-center gap-1 rounded-[7px] border border-line bg-white pr-6 pl-2 text-[12px]">
      <span className="text-ink-3">{label}</span>
      <span className="max-w-[140px] truncate font-medium">{value}</span>
      <ChevronDown size={12} className="absolute right-1.5 text-ink-3" />
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0">
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  )
}

/** Apply the date-range filter to time series and the segment filters as a series focus. */
function applyFilters(chart: Chart, filters: Record<string, string>): { chart: Chart; focus: string | null } {
  const dr = Object.entries(filters).find(([k]) => /date|week/i.test(k))?.[1] ?? ''
  const n = /12/.test(dr) ? 12 : /8/.test(dr) ? 8 : 0
  const seg = Object.entries(filters).find(([k, v]) => !/date|week/i.test(k) && v !== 'All')?.[1] ?? null
  let out = chart
  if (n && 'data' in chart && Array.isArray(chart.data) && chart.data.length > n + 2 && ['stackedBarLine', 'line', 'areaStack', 'control', 'marginGap'].includes(chart.kind)) {
    out = { ...chart, data: chart.data.slice(-n) } as Chart
  }
  if (n && chart.kind === 'heatmap' && chart.cols.length > n) {
    out = { ...chart, cols: chart.cols.slice(-n), values: chart.values.map((r) => r.slice(-n)) }
  }
  return { chart: out, focus: seg }
}

function TabBody({ c, t, filters, views, setView }: { c: Company; t: Tab; filters: Record<string, string>; views: Record<string, string>; setView: (id: string, v: string) => void }) {
  const cols = t.kpis.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
  return (
    <section className="fade-up pt-5" key={t.id}>
      <h2 className="text-[16px] font-semibold" style={{ fontFamily: c.theme.header !== 'halftone' ? c.theme.display : undefined, color: c.theme.ink }}>
        {t.heading}
      </h2>
      <p className="mt-1 text-[13px] text-ink-2">{t.intro}</p>
      <div data-tour="kpis" className={cx('mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2', cols)}>
        {t.kpis.map((k) => (
          <KpiTile key={k.label} c={c} k={k} />
        ))}
      </div>
      {t.notes && (
        <div className={cx('mt-2 grid gap-3 text-[12px] text-ink-3', t.notes.length > 1 && 'md:grid-cols-2')}>
          {t.notes.map((n) => (
            <p key={n}>{n}</p>
          ))}
        </div>
      )}
      {t.section && (
        <div className="mt-7">
          <h3 className="text-[16px] font-semibold" style={{ fontFamily: c.theme.display, color: c.theme.ink }}>
            {t.section.heading}
          </h3>
          <p className="text-[13px] text-ink-2">{t.section.intro}</p>
        </div>
      )}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {t.charts.map((card) => (
          <ChartCardView key={card.id} c={c} card={card} filters={filters} view={views[card.id]} setView={(v) => setView(card.id, v)} />
        ))}
      </div>
    </section>
  )
}

function KpiTile({ c, k }: { c: Company; k: Kpi }) {
  const h = c.theme.header
  const tone = k.tone ?? 'plain'
  if (h === 'hazard')
    return (
      <div className="border-2 border-black" style={{ fontFamily: c.theme.display }}>
        <div className={cx('flex items-center gap-2 border-b-2 border-black px-2.5 py-1.5 text-[14px] font-semibold', tone === 'accent' && 'bg-[#f5c400]')}>
          {(tone === 'bad' || tone === 'warn') && <span className="size-2 bg-[#e03a4e]" />}
          {k.label}
          <WhyTip label={k.label} why={k.why} className="ml-auto" />
        </div>
        <div className="px-2.5 py-2">
          <div className="text-[26px] leading-8 font-semibold tabular">{k.value}</div>
          <div className="text-[11px] text-ink-3" style={{ fontFamily: 'Inter' }}>
            {k.sub}
          </div>
        </div>
      </div>
    )
  const bg = h === 'halftone' ? c.theme.tint : tone === 'warn' ? '#fdf6dc' : h === 'circles' ? '#f1f4ff' : '#fff'
  return (
    <div
      className={cx('relative rounded-[10px] px-3.5 py-3', h === 'plain' && 'border border-line')}
      style={{ background: bg, borderLeft: tone === 'accent' && h === 'halftone' ? `3px solid ${c.theme.accent}` : undefined }}
    >
      <div className="flex items-center gap-1.5 text-[12px] font-medium text-ink-2" style={{ fontFamily: h === 'plain' ? c.theme.display : undefined }}>
        {h === 'plain' && <span className="h-3.5 w-[3px] rounded-full" style={{ background: tone === 'accent' || tone === 'bad' ? c.theme.accent : c.theme.ink }} />}
        {h === 'circles' && (tone === 'warn' || tone === 'bad') && <span className={cx('size-2 rounded-full', tone === 'bad' ? 'bg-red-500' : 'bg-amber-400')} />}
        <span className="truncate">{k.label}</span>
        <WhyTip label={k.label} why={k.why} className="ml-auto" />
      </div>
      <div className="mt-1.5 text-[26px] leading-8 font-semibold tracking-[-0.3px] tabular" style={{ color: h === 'plain' && (tone === 'accent' || tone === 'bad') ? c.theme.accent : c.theme.ink, fontFamily: h === 'plain' ? c.theme.display : undefined }}>
        {k.value}
      </div>
      <div className="mt-1 text-[11px] text-ink-3" style={{ color: h === 'plain' && (tone === 'accent' || tone === 'bad') ? c.theme.accent : undefined }}>
        {k.sub}
      </div>
    </div>
  )
}

function ChartCardView({ c, card, filters, view, setView }: { c: Company; card: CardT; filters: Record<string, string>; view?: string; setView: (v: string) => void }) {
  const { fireTrap } = useGravityCtx()
  const active = card.views?.find((v) => v.id === view) ?? card.views?.[0]
  const base = active ? active.chart : card.chart
  const { chart, focus } = useMemo(() => applyFilters(base, filters), [base, filters])
  const hz = c.theme.header === 'hazard'
  return (
    <div className={cx('flex min-w-0 flex-col', card.span === 2 && 'lg:col-span-2')}>
      <div className={cx('flex-1 bg-white p-4', hz ? 'border border-line-2' : 'rounded-[12px] border border-line')}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="text-[14px] font-semibold" style={{ fontFamily: hz || c.theme.header === 'plain' ? c.theme.display : undefined, color: c.theme.ink, fontSize: hz ? 16 : undefined }}>
            {card.title}
          </h3>
          <div className="flex flex-wrap items-center gap-1.5" data-tour={card.hotspot ? 'hotspot' : undefined}>
            {card.hotspot && <HotspotChip id={card.hotspot} label={c.hotspots.find((h) => h.id === card.hotspot)?.title} />}
            {card.views && (
              <span className="inline-flex rounded-[7px] bg-surface-2 p-0.5">
                {card.views.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => {
                      setView(v.id)
                      if (v.trap) fireTrap(v.trap)
                    }}
                    className={cx('h-6 rounded-[5px] px-2 text-[11px] whitespace-nowrap', (active?.id ?? card.views![0].id) === v.id ? 'bg-white font-medium shadow-sm' : 'text-ink-3')}
                  >
                    {v.label}
                  </button>
                ))}
              </span>
            )}
          </div>
        </div>
        <div className="mt-3">
          <ChartRenderer chart={chart} focus={focus} height={card.span === 2 ? 270 : 250} />
        </div>
      </div>
      {card.insight && <p className="mt-2 text-[12px] text-ink-3">{card.insight}</p>}
    </div>
  )
}

function AskPanel({ c, onClose }: { c: Company; onClose: () => void }) {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  return (
    <aside className="fixed inset-0 z-40 flex flex-col border-l border-line bg-white md:static md:w-[380px] md:shrink-0">
      <div className="flex items-center justify-between border-b border-line px-4 py-2 md:hidden">
        <span className="text-[13px] font-medium">Ask Orion</span>
        <button onClick={onClose} aria-label="Close chat">
          <X size={16} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-5 pt-10">
        <div className="text-[17px] font-medium">Good morning.</div>
        <div className="text-[17px] text-ink-3">
          Explore something new in <span className="font-medium text-ink">{c.dashboard.title}</span>.
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            nav(`/p/${c.id}/c/${c.chips[1]?.chatId ?? c.chips[0].chatId}`)
          }}
          className="mt-5 rounded-[12px] border border-line bg-surface-2/60 p-2.5"
        >
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask Orion..." className="w-full bg-transparent px-1 text-[13px] outline-none" />
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {c.chips.map((ch) => (
              <button type="button" key={ch.chatId} onClick={() => nav(`/p/${c.id}/c/${ch.chatId}`)} className="h-6 rounded-full border border-line bg-white px-2 text-[10px] text-ink-2">
                {ch.label}
              </button>
            ))}
            <button type="submit" aria-label="Send" className="ml-auto grid size-6 place-items-center rounded-full bg-ink-3 text-white">
              <ArrowUp size={12} />
            </button>
          </div>
        </form>
      </div>
    </aside>
  )
}
