import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowUp, CalendarClock, Check, ChevronRight, FileText, History, LayoutDashboard, MessageSquare, Mic, Plus, Settings, Users, X } from 'lucide-react'
import { byId } from '../data'
import { workflows } from '../data/workflows'
import type { Company } from '../data/types'
import { cx, greeting } from '../lib/format'
import { PageBar } from '../components/Shell'
import { GravityProvider, Tour } from '../gravity/Gravity'
import { TOURS } from '../gravity/tours'
import { useGravity } from '../gravity/store'
import { NextStepNudge } from '../gravity/Journey'
import { recipesFor } from '../gravity/recipes'
import NotFound from './NotFound'

export function DashThumb({ c }: { c: Company }) {
  const t = c.theme
  return (
    <div className="relative h-full overflow-hidden bg-white p-3" style={{ fontFamily: t.display }}>
      {t.header === 'halftone' && <div className="halftone absolute -top-2 -right-2 h-16 w-28" style={{ ['--c-accent' as string]: t.accent }} />}
      {t.header === 'hazard' && <div className="hazard absolute inset-x-0 top-0 h-1.5" />}
      <div className="text-[6px] text-ink-3">{c.name}</div>
      <div className="mt-1 text-[11px] leading-3 font-bold" style={{ color: t.ink }}>
        {c.dashboard.title}
      </div>
      <div className="mt-2 grid grid-cols-4 gap-1">
        {c.dashboard.tabs[0].kpis.slice(0, 4).map((k) => (
          <div key={k.label} className="rounded-[2px] p-1" style={{ background: t.tint }}>
            <div className="text-[4px] text-ink-3">{k.label}</div>
            <div className="text-[7px] font-bold">{k.value}</div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex h-8 items-end gap-0.5">
        {[7, 5, 4, 6, 5, 5, 6, 4, 5, 3, 6, 4].map((h, i) => (
          <span key={i} className="flex-1 rounded-t-[1px]" style={{ height: h * 4, background: i % 3 ? t.accent2 : t.accent, opacity: 0.85 }} />
        ))}
      </div>
    </div>
  )
}

export function ReportThumb({ c }: { c: Company }) {
  const s = c.report.slides[0]
  const t = c.theme
  return (
    <div className="relative h-full overflow-hidden bg-white p-3" style={{ fontFamily: t.display }}>
      {t.header === 'halftone' && <div className="halftone absolute -right-4 -bottom-4 size-24" style={{ ['--c-accent' as string]: t.accent }} />}
      {t.header === 'circles' && (
        <div className="absolute top-2 right-2 flex -space-x-2">
          {['#1c1c2b', t.accent, '#94a3ff', t.accent2].map((col) => (
            <span key={col} className="size-6 rounded-full" style={{ background: col }} />
          ))}
        </div>
      )}
      {t.header === 'hazard' && <div className="hazard absolute inset-x-0 top-0 h-1.5" />}
      <div className="text-[6px] text-ink-3">{c.name}</div>
      <div className="mt-3 max-w-[70%] text-[13px] leading-[14px] font-extrabold" style={{ color: t.ink }}>
        {s.title}
      </div>
    </div>
  )
}

export default function ProjectHome() {
  const { co } = useParams()
  const c = byId(co)
  const nav = useNavigate()
  const g = useGravity()
  const [q, setQ] = useState('')
  const [hist, setHist] = useState(false)
  const [idle, setIdle] = useState(false)
  const firstTime = g.on && !!g.role && !g.journey.built
  useEffect(() => {
    if (!firstTime) return
    const t = setTimeout(() => setIdle(true), 20000)
    return () => clearTimeout(t)
  }, [firstTime])
  if (!c) return <NotFound />
  const starters = recipesFor(g.role).slice(0, 3)
  const mine = g.built.filter((w) => w.co === c.id)
  const send = (text: string) => {
    if (firstTime && /every|weekly|daily|monday|monthly|send|each client|per client/i.test(text)) return nav(`/p/${c.id}/workflows/new/${starters[0].id}/build`)
    const match = c.chips.find((x) => x.label === text) ?? c.chips.find((x) => text.toLowerCase().split(' ').some((w) => w.length > 4 && x.label.toLowerCase().includes(w)))
    nav(`/p/${c.id}/c/${match?.chatId ?? c.chips[0].chatId}${match ? '' : '?q=' + encodeURIComponent(text)}`)
  }
  return (
    <GravityProvider company={c}>
      <PageBar
        left={
          <button onClick={() => setHist(true)} className="inline-flex items-center gap-1.5 hover:text-ink">
            <History size={14} /> Chat History
          </button>
        }
        right={
          <>
            <button className="hidden h-8 items-center gap-1.5 rounded-[7px] border border-line px-2.5 text-[12px] sm:inline-flex">
              <Users size={13} /> 1 Members
            </button>
            <button className="hidden h-8 items-center gap-1.5 rounded-[7px] border border-line px-2.5 text-[12px] sm:inline-flex">
              <Settings size={13} /> Settings
            </button>
          </>
        }
      />
      <div className="mx-auto max-w-[1080px] px-4 pt-4 pb-14 sm:px-6 sm:pt-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[13px] text-ink-3">{greeting()}, {g.name}</div>
            <h1 className="mt-0.5 flex items-center gap-2 text-[24px] font-medium tracking-[-0.4px]">
              <span className="size-3 rounded-full" style={{ background: c.theme.accent }} /> {c.project}
            </h1>
            <p className="mt-1 max-w-[680px] text-[13px] leading-[19px] text-ink-2">{c.description}</p>
          </div>
          <span className="rounded bg-orion-tint px-2 py-1 text-[11px] font-semibold text-orion">BigQuery · {workflows[c.id].sources.length} tables</span>
        </div>
        <div className="mt-4">
          <NextStepNudge co={c.id} />
        </div>

        <form
          data-tour="ask"
          onSubmit={(e) => {
            e.preventDefault()
            if (q.trim()) send(q)
          }}
          className="mt-4 rounded-[14px] border border-line bg-white p-3 shadow-[0_1px_3px_rgb(0_0_0/0.04)] focus-within:border-ink-4"
        >
          <div className="flex items-center gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={firstTime ? 'Describe a report you send every week…' : `Ask anything about ${c.project}…`} className="min-w-0 flex-1 bg-transparent px-1 py-1.5 text-[15px] outline-none placeholder:text-ink-4" />
            <Mic size={15} className="shrink-0 text-ink-3" />
            <button type="submit" aria-label="Send" className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-white disabled:opacity-30" disabled={!q.trim()}>
              <ArrowUp size={15} />
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 border-t border-line pt-2.5">
            {c.chips.map((chip) => (
              <button type="button" key={chip.label} onClick={() => send(chip.label)} className="rounded-full border border-line px-2.5 py-1 text-[12px] text-ink-2 hover:border-ink-4 hover:text-ink">
                {chip.label}
              </button>
            ))}
          </div>
        </form>
        {firstTime && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5" data-tour="workflow-chips">
            <span className="text-[11px] text-ink-3">Or automate it:</span>
            {starters.map((r) => (
              <Link key={r.id} to={`/p/${c.id}/workflows/new/${r.id}/sample`} className={cx('inline-flex h-7 items-center gap-1.5 rounded-full border border-gravity/30 bg-gravity-tint px-2.5 text-[12px] text-gravity hover:border-gravity', idle && 'grav-pulse')}>
                <CalendarClock size={12} /> {r.title}
              </Link>
            ))}
          </div>
        )}

        <section className="mt-7">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[14px] font-medium">At a glance</h2>
            <Link to={`/p/${c.id}/metrics`} className="inline-flex items-center gap-0.5 text-[12px] text-ink-3 hover:text-ink">All metrics <ChevronRight size={13} /></Link>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-4">
            {c.dashboard.tabs[0].kpis.slice(0, 4).map((k) => (
              <Link key={k.label} to={`/p/${c.id}/dash`} className="rounded-[10px] border border-line bg-white p-3 hover:border-ink-4">
                <div className="truncate text-[11px] text-ink-3">{k.label}</div>
                <div className={cx('mt-1 text-[20px] font-medium tracking-[-0.3px]', k.tone === 'bad' ? 'text-red-600' : k.tone === 'warn' ? 'text-amber-600' : 'text-ink')}>{k.value}</div>
                <div className="mt-0.5 truncate text-[11px] text-ink-3">{k.sub}</div>
              </Link>
            ))}
          </div>
        </section>

        <section data-tour="content" className="mt-7">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[14px] font-medium">Dashboards and reports</h2>
            <Link to={`/p/${c.id}/dash`} className="inline-flex items-center gap-0.5 text-[12px] text-ink-3 hover:text-ink">All content <ChevronRight size={13} /></Link>
          </div>
          <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ContentCard to={`/p/${c.id}/dash`} title={c.dashboard.title} kind="Dashboard · refreshes on schedule" icon={<LayoutDashboard size={13} className="text-[#7c5cfa]" />}>
              <DashThumb c={c} />
            </ContentCard>
            <ContentCard to={`/p/${c.id}/report`} title={c.report.title} kind={`Report · ${c.report.slides.length} slides`} icon={<FileText size={13} className="text-[#e8822a]" />}>
              <ReportThumb c={c} />
            </ContentCard>
          </div>
        </section>

        <div data-tour="rail" className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <section>
            <div className="flex items-baseline justify-between">
              <h2 className="text-[14px] font-medium">Workflows</h2>
              <Link to={`/p/${c.id}/workflows`} className="inline-flex items-center gap-0.5 text-[12px] text-ink-3 hover:text-ink">View all <ChevronRight size={13} /></Link>
            </div>
            <div className="mt-2 space-y-2">
              {[{ id: workflows[c.id].id, name: workflows[c.id].name, to: `/p/${c.id}/workflows/${workflows[c.id].id}`, steps: ['Manual only', `${workflows[c.id].cellCount} cells`, workflows[c.id].outputName], status: workflows[c.id].lastRun ? 'Ran 8d ago · manual' : 'Not run yet', on: false },
                ...mine.map((w) => ({ id: w.id, name: w.name, to: `/p/${c.id}/workflows/new/${w.recipe}/build`, steps: [w.when, `For each ${w.per}`, w.who[0]], status: w.scheduled ? 'Scheduled' : 'Draft', on: w.scheduled }))].map((w) => (
                <Link key={w.id} to={w.to} className="flex items-center gap-3 rounded-[10px] border border-line bg-white p-3 hover:border-ink-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-[9px] bg-[#f1edff] text-[#7c5cfa]"><CalendarClock size={16} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium">{w.name}</span>
                    <span className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-ink-3">
                      {w.steps.map((st, i) => (
                        <span key={i} className="inline-flex min-w-0 items-center gap-1">{i > 0 && <ChevronRight size={10} className="shrink-0 text-ink-4" />}<span className="truncate">{st}</span></span>
                      ))}
                    </span>
                  </span>
                  <span className={cx('shrink-0 rounded px-1.5 py-0.5 text-[10px]', w.on ? 'bg-ok-tint text-ok' : 'bg-surface-2 text-ink-3')}>{w.status}</span>
                </Link>
              ))}
              {mine.length === 0 && (
                <Link to={`/p/${c.id}/workflows/new`} className="flex items-center gap-3 rounded-[10px] border border-dashed border-line-2 p-3 text-[12px] text-ink-2 hover:border-ink-4">
                  <span className="grid size-9 place-items-center rounded-[9px] bg-surface-2 text-ink-3"><Plus size={16} /></span>
                  <span><span className="block font-medium text-ink">Automate a report</span>Send it to every client on a schedule, with alerts only when something changes.</span>
                </Link>
              )}
            </div>
          </section>
          <section>
            <div className="flex items-baseline justify-between">
              <h2 className="text-[14px] font-medium">Recent chats</h2>
              <button onClick={() => setHist(true)} className="inline-flex items-center gap-0.5 text-[12px] text-ink-3 hover:text-ink">History <ChevronRight size={13} /></button>
            </div>
            <div className="mt-2 divide-y divide-line rounded-[10px] border border-line bg-white">
              {c.chats.slice(0, 4).map((ch) => (
                <Link key={ch.id} to={`/p/${c.id}/c/${ch.id}`} className="flex items-center gap-2.5 px-3 py-2.5 text-[13px] hover:bg-surface-2/60">
                  <MessageSquare size={14} className="shrink-0 text-ink-3" />
                  <span className="min-w-0 flex-1 truncate">{ch.title}</span>
                  <ChevronRight size={13} className="text-ink-4" />
                </Link>
              ))}
            </div>
            <div className="mt-2 flex items-center gap-2 rounded-[10px] bg-surface-2/70 px-3 py-2.5 text-[12px] text-ink-2">
              <span className="grid size-5 place-items-center rounded-full bg-ok-tint text-ok"><Check size={12} /></span>
              You’re all caught up. No questions need your input.
            </div>
          </section>
        </div>
      </div>
      {hist && <ChatHistory c={c} onClose={() => setHist(false)} />}
      <Tour id="home" steps={TOURS.home} />
    </GravityProvider>
  )
}

function ContentCard({ to, title, kind, icon, children }: { to: string; title: string; kind: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link to={to} className="group overflow-hidden rounded-[12px] border border-line bg-white transition-shadow hover:shadow-[0_6px_20px_rgb(0_0_0/0.07)]">
      <div className="h-[170px] overflow-hidden border-b border-line bg-surface-2 [&>div]:origin-top-left [&>div]:scale-[1.35] [&>div]:w-[74%] [&>div]:h-[74%]">{children}</div>
      <div className="flex items-center gap-2 px-3 py-2.5">
        {icon}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-medium">{title}</span>
          <span className="block text-[11px] text-ink-3">{kind}</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 rounded bg-orion-tint px-1.5 py-0.5 text-[10px] text-orion"><Users size={10} /> Shared</span>
      </div>
    </Link>
  )
}

function ChatHistory({ c, onClose }: { c: Company; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/20" onMouseDown={onClose}>
      <aside onMouseDown={(e) => e.stopPropagation()} className="fade-up absolute inset-y-0 left-0 w-[300px] max-w-[85vw] overflow-y-auto bg-white p-3 shadow-2xl">
        <div className="flex items-center justify-between">
          <span className="text-[14px] font-medium">Chat History</span>
          <button onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <Link to={`/p/${c.id}/c/${c.chips[0].chatId}`} className="mt-3 flex h-8 items-center gap-2 rounded-[7px] border border-line px-2.5 text-[13px]">
          <Plus size={14} /> New Chat
        </Link>
        <div className="mt-4 text-[11px] font-medium text-ink-3">Rooms {c.rooms.length > 0 && c.rooms.length}</div>
        {c.rooms.length ? (
          c.rooms.map((r) => (
            <div key={r} className="mt-1 rounded-[7px] px-2 py-1.5 text-[13px] text-ink-2 hover:bg-surface-2">
              {r} <span className="block text-[11px] text-ink-4">24/11/2026</span>
            </div>
          ))
        ) : (
          <p className="mt-1 px-2 text-[12px] text-ink-3">No rooms yet. Start a room to collaborate with others.</p>
        )}
        <div className="mt-4 text-[11px] font-medium text-ink-3">Chats</div>
        {c.chats.map((ch) => (
          <Link key={ch.id} to={`/p/${c.id}/c/${ch.id}`} className="mt-1 block rounded-[7px] px-2 py-1.5 text-[13px] text-ink-2 hover:bg-surface-2">
            {ch.title}
            <span className="block text-[11px] text-ink-4">24/11/2026</span>
          </Link>
        ))}
      </aside>
    </div>
  )
}
