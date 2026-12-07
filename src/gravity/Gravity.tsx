import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, ArrowRight, BookOpen, Database, HelpCircle, Info, Lightbulb, Sparkles, Target, X } from 'lucide-react'
import type { Company, Hotspot, Trap, Why } from '../data/types'
import { cx } from '../lib/format'
import { gravity, useGravity } from './store'

/* ---------------------------------------------------------------- */
/* Metric "why" tooltip                                              */
/* ---------------------------------------------------------------- */
export function WhyTip({ label, why, className }: { label: string; why?: Why; className?: string }) {
  const g = useGravity()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])
  if (!g.on || !why) return null
  const fresh = !g.whyOpened[label]
  return (
    <span ref={ref} className={cx('relative inline-flex', className)}>
      <button
        type="button"
        aria-label={`What ${label} means`}
        onClick={(e) => {
          e.stopPropagation()
          setOpen((o) => !o)
          gravity.openedWhy(label)
        }}
        className={cx('grid size-[18px] place-items-center rounded-full text-gravity transition-colors hover:bg-gravity-tint', fresh && 'bg-gravity-tint')}
      >
        <Info size={13} />
      </button>
      {open && (
        <span className="fade-up absolute top-6 right-0 z-40 block w-[300px] max-w-[80vw] rounded-[12px] border border-gravity/20 bg-white p-3.5 text-left text-[12px] leading-[17px] font-normal text-ink-2 normal-case shadow-[0_12px_32px_rgb(76_29_149/0.18)]">
          <span className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-gravity uppercase">
            <Sparkles size={12} /> Gravity · {label}
          </span>
          <span className="block text-[13px] text-ink">{why.meaning}</span>
          <span className="mt-2.5 flex gap-2">
            <Target size={13} className="mt-0.5 shrink-0 text-ink-3" />
            <span>
              <b className="font-medium text-ink">Formula.</b> {why.formula}
            </span>
          </span>
          <span className="mt-1.5 flex gap-2">
            <Database size={13} className="mt-0.5 shrink-0 text-ink-3" />
            <span className="font-mono text-[11px]">{why.source}</span>
          </span>
          {why.misread && (
            <span className="mt-2.5 flex gap-2 rounded-[8px] bg-amber-50 px-2.5 py-2 text-amber-900">
              <AlertTriangle size={13} className="mt-0.5 shrink-0" />
              <span>{why.misread}</span>
            </span>
          )}
        </span>
      )}
    </span>
  )
}

/* ---------------------------------------------------------------- */
/* Story hotspots + trap nudges share one panel per company          */
/* ---------------------------------------------------------------- */
interface Ctx {
  company?: Company
  openHotspot: (id: string) => void
  fireTrap: (id: string) => void
}
const GravityCtx = createContext<Ctx>({ openHotspot: () => {}, fireTrap: () => {} })
export const useGravityCtx = () => useContext(GravityCtx)

export function GravityProvider({ company, children, onGoverned }: { company?: Company; children: ReactNode; onGoverned?: (trapId: string) => void }) {
  const g = useGravity()
  const [hot, setHot] = useState<Hotspot | null>(null)
  const [trap, setTrap] = useState<Trap | null>(null)
  const openHotspot = useCallback(
    (id: string) => {
      const h = company?.hotspots.find((x) => x.id === id)
      if (!h) return
      setHot(h)
      gravity.discover(`${company!.id}:${id}`)
    },
    [company],
  )
  const fireTrap = useCallback(
    (id: string) => {
      const t = company?.traps.find((x) => x.id === id)
      if (!t || !g.on) return
      setTrap(t)
      gravity.discover(`${company!.id}:${id}`)
    },
    [company, g.on],
  )
  return (
    <GravityCtx.Provider value={{ company, openHotspot, fireTrap }}>
      {children}
      {hot && company && <HotspotCard company={company} h={hot} onClose={() => setHot(null)} />}
      {trap && (
        <TrapNudge
          t={trap}
          onClose={() => setTrap(null)}
          onFix={() => {
            onGoverned?.(trap.id)
            setTrap(null)
          }}
        />
      )}
    </GravityCtx.Provider>
  )
}

export function HotspotChip({ id, label }: { id: string; label?: string }) {
  const g = useGravity()
  const { company, openHotspot } = useGravityCtx()
  if (!g.on || !company) return null
  const h = company.hotspots.find((x) => x.id === id)
  if (!h) return null
  const seen = g.found[`${company.id}:${id}`]
  return (
    <button
      type="button"
      onClick={() => openHotspot(id)}
      className={cx(
        'inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border px-2 text-[11px] font-medium transition-colors',
        seen ? 'border-gravity/20 bg-white text-gravity' : 'border-gravity/30 bg-gravity-tint text-gravity',
      )}
    >
      <span className={cx('size-2 rounded-full bg-gravity', !seen && 'grav-pulse')} />
      {label ?? h.title}
    </button>
  )
}

function HotspotCard({ company, h, onClose }: { company: Company; h: Hotspot; onClose: () => void }) {
  const nav = useNavigate()
  useEsc(onClose)
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/25 p-3 sm:items-center" onMouseDown={onClose}>
      <div role="dialog" aria-label={h.title} onMouseDown={(e) => e.stopPropagation()} className="fade-up w-[460px] max-w-full overflow-hidden rounded-[16px] bg-white shadow-2xl">
        <div className="bg-gradient-to-br from-gravity to-[#4f46e5] px-5 pt-4 pb-5 text-white">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase opacity-90">
              <Lightbulb size={13} /> Story moment · {company.name}
            </span>
            <button onClick={onClose} aria-label="Close" className="opacity-80 hover:opacity-100">
              <X size={17} />
            </button>
          </div>
          <h3 className="mt-2 text-[19px] leading-6 font-semibold">{h.title}</h3>
          <div className="mt-0.5 text-[12px] opacity-80">{h.when}</div>
        </div>
        <div className="px-5 py-4">
          <p className="text-[14px] leading-[21px] text-ink-2">{h.body}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {h.evidence.map((e) => (
              <span key={e} className="rounded-full bg-surface-2 px-2.5 py-1 text-[12px] text-ink">
                {e}
              </span>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3">
          <button onClick={() => (onClose(), nav(`/context/${company.id}`))} className="inline-flex items-center gap-1.5 text-[13px] text-ink-3 hover:text-ink">
            <BookOpen size={14} /> Read the operating notes
          </button>
          {h.chatId && (
            <button onClick={() => (onClose(), nav(`/p/${company.id}/c/${h.chatId}`))} className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-ink px-3 text-[13px] font-medium text-white">
              Ask Orion about this <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}

function TrapNudge({ t, onClose, onFix }: { t: Trap; onClose: () => void; onFix: () => void }) {
  useEsc(onClose)
  return createPortal(
    <div role="alert" className="fade-up fixed right-3 bottom-3 left-3 z-[60] mx-auto max-w-[400px] rounded-[14px] border border-amber-300 bg-white shadow-[0_16px_40px_rgb(0_0_0/0.18)] sm:left-auto">
      <div className="flex items-start gap-3 p-4">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-700">
          <AlertTriangle size={16} />
        </span>
        <div className="min-w-0">
          <div className="text-[11px] font-semibold tracking-wide text-amber-700 uppercase">Gravity · trap caught</div>
          <div className="mt-0.5 text-[14px] font-semibold text-ink">{t.title}</div>
          <p className="mt-1 text-[13px] leading-[19px] text-ink-2">{t.body}</p>
        </div>
        <button onClick={onClose} aria-label="Dismiss" className="text-ink-3 hover:text-ink">
          <X size={16} />
        </button>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-2.5">
        <span className="text-[12px] text-ink-3">{t.fix}</span>
        <button onClick={onFix} className="shrink-0 rounded-[8px] bg-ink px-3 py-1.5 text-[12px] font-medium text-white">
          Switch to governed view
        </button>
      </div>
    </div>,
    document.body,
  )
}

/* ---------------------------------------------------------------- */
/* Insight progress                                                   */
/* ---------------------------------------------------------------- */
export function InsightProgress({ company }: { company: Company }) {
  const g = useGravity()
  const [open, setOpen] = useState(false)
  const { openHotspot } = useGravityCtx()
  if (!g.on) return null
  const items = [...company.hotspots.map((h) => ({ id: h.id, title: h.title, kind: 'Story' as const })), ...company.traps.map((t) => ({ id: t.id, title: t.title, kind: 'Trap' as const }))]
  const done = items.filter((i) => g.found[`${company.id}:${i.id}`]).length
  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} data-tour="progress" className="inline-flex h-8 items-center gap-2 rounded-[8px] border border-gravity/25 bg-gravity-tint px-2.5 text-[12px] font-medium text-gravity">
        <Sparkles size={14} />
        <span className="hidden sm:inline">Insights</span>
        <span className="tabular">
          {done}/{items.length}
        </span>
      </button>
      {open && (
        <div className="fade-up absolute top-10 right-0 z-50 w-[300px] rounded-[12px] border border-line bg-white p-3 shadow-xl">
          <div className="text-[13px] font-semibold">What this dataset is hiding</div>
          <div className="mt-0.5 text-[12px] text-ink-3">Open story moments and catch traps to fill the bar.</div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3">
            <div className="h-full rounded-full bg-gravity transition-all" style={{ width: `${(done / items.length) * 100}%` }} />
          </div>
          <ul className="mt-3 space-y-1">
            {items.map((i) => {
              const f = g.found[`${company.id}:${i.id}`]
              return (
                <li key={i.id}>
                  <button
                    disabled={i.kind === 'Trap' && !f}
                    onClick={() => i.kind === 'Story' && (openHotspot(i.id), setOpen(false))}
                    className="flex w-full items-center gap-2 rounded-[6px] px-1.5 py-1 text-left text-[12px] hover:bg-surface-2 disabled:hover:bg-transparent"
                  >
                    <span className={cx('size-2 shrink-0 rounded-full', f ? 'bg-gravity' : 'border border-ink-4')} />
                    <span className={cx('truncate', f ? 'text-ink' : 'text-ink-3')}>{i.kind === 'Trap' && !f ? 'Hidden trap: try a misleading view' : i.title}</span>
                    <span className="ml-auto text-[10px] text-ink-4 uppercase">{i.kind}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}

export function GravityToggle() {
  const g = useGravity()
  return (
    <button
      onClick={gravity.toggle}
      title="Gravity: in-app guidance for your data"
      className={cx('inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[12px] font-medium transition-colors', g.on ? 'border-gravity/30 bg-gravity text-white' : 'border-line bg-white text-ink-3')}
    >
      <Sparkles size={13} /> Gravity {g.on ? 'on' : 'off'}
    </button>
  )
}

/* ---------------------------------------------------------------- */
/* First-visit tours                                                  */
/* ---------------------------------------------------------------- */
export interface TourStep {
  target?: string // data-tour attribute value
  title: string
  body: string
}

export function Tour({ id, steps }: { id: string; steps: TourStep[] }) {
  const g = useGravity()
  const [i, setI] = useState(0)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const active = g.on && g.touring && !g.tours[id]
  const step = steps[i]

  useLayoutEffect(() => {
    if (!active) return
    const measure = () => {
      const el = step.target ? (document.querySelector(`[data-tour="${step.target}"]`) as HTMLElement | null) : null
      if (el && el.offsetParent !== null) {
        el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
        setRect(el.getBoundingClientRect())
      } else setRect(null)
    }
    const t = setTimeout(measure, 120)
    window.addEventListener('resize', measure)
    return () => {
      clearTimeout(t)
      window.removeEventListener('resize', measure)
    }
  }, [active, step, i])

  if (!active) return null
  const finish = () => {
    gravity.completeTour(id)
    setI(0)
  }
  const pad = 6
  const W = 320
  let pos: React.CSSProperties = { left: '50%', top: '50%', transform: 'translate(-50%,-50%)' }
  if (rect) {
    const below = rect.bottom + 180 < window.innerHeight
    const left = Math.min(Math.max(12, rect.left), window.innerWidth - Math.min(W, window.innerWidth - 24) - 12)
    pos = below ? { left, top: rect.bottom + 12 } : { left, top: Math.max(12, rect.top - 190) }
  }
  return createPortal(
    <div className="fixed inset-0 z-[70]">
      {rect ? (
        <div
          className="pointer-events-none absolute rounded-[10px] ring-2 ring-gravity transition-all duration-200"
          style={{ left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2, boxShadow: '0 0 0 9999px rgb(17 12 40 / 0.45)' }}
        />
      ) : (
        <div className="absolute inset-0 bg-[rgb(17_12_40/0.45)]" />
      )}
      <div className="fade-up absolute rounded-[14px] bg-white p-4 shadow-2xl" style={{ ...pos, width: Math.min(W, window.innerWidth - 24) }}>
        <div className="flex items-center justify-between text-[11px] font-semibold tracking-wide text-gravity uppercase">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles size={12} /> Gravity tour · {i + 1} of {steps.length}
          </span>
          <button onClick={finish} className="font-normal text-ink-3 normal-case hover:text-ink">
            Skip
          </button>
        </div>
        <div className="mt-2 text-[15px] font-semibold text-ink">{step.title}</div>
        <p className="mt-1 text-[13px] leading-[19px] text-ink-2">{step.body}</p>
        <div className="mt-3 flex items-center justify-between">
          <div className="flex gap-1">
            {steps.map((_, j) => (
              <span key={j} className={cx('h-1.5 rounded-full transition-all', j === i ? 'w-4 bg-gravity' : 'w-1.5 bg-surface-3')} />
            ))}
          </div>
          <div className="flex gap-2">
            {i > 0 && (
              <button onClick={() => setI(i - 1)} className="rounded-[8px] px-2.5 py-1.5 text-[12px] text-ink-2 hover:bg-surface-2">
                Back
              </button>
            )}
            <button onClick={() => (i < steps.length - 1 ? setI(i + 1) : finish())} className="rounded-[8px] bg-gravity px-3 py-1.5 text-[12px] font-medium text-white">
              {i < steps.length - 1 ? 'Next' : 'Got it'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function ReplayTours() {
  return (
    <button onClick={gravity.showTour} title="Start a short tour of this page" className="flex h-8 w-full items-center gap-2.5 rounded-[8px] px-2 text-[13px] text-ink-2 hover:bg-surface-2">
      <HelpCircle size={15} className="shrink-0 text-ink-3" /> <span className="truncate">Show me around</span>
    </button>
  )
}

function useEsc(fn: () => void) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && fn()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [fn])
}
