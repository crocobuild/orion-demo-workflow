import { useEffect } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Lock, MessageCircle, MoreHorizontal, Users } from 'lucide-react'
import { byId } from '../data'
import type { Company, Slide } from '../data/types'
import { cx } from '../lib/format'
import { ChartRenderer } from '../components/charts/ChartRenderer'
import { BrandMark, ViewerBar, themeVars } from './Dashboard'
import { GravityProvider, GravityToggle } from '../gravity/Gravity'
import NotFound from './NotFound'

export default function Report() {
  const { co } = useParams()
  const c = byId(co)
  const [sp, setSp] = useSearchParams()
  const n = c ? c.report.slides.length : 1
  const i = Math.min(n, Math.max(1, Number(sp.get('slide_index')) || 1)) - 1
  const go = (k: number) => setSp({ slide_index: String(Math.min(n, Math.max(1, k + 1))) }, { replace: true })
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(i + 1)
      if (e.key === 'ArrowLeft') go(i - 1)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })
  if (!c) return <NotFound />
  return (
    <GravityProvider company={c}>
      <div className="flex h-full flex-col" style={themeVars(c)}>
        <ViewerBar c={c} title={c.report.title} icon={<Lock size={13} />}>
          <span className="hidden sm:inline-flex h-8 items-center gap-1.5 px-2 text-[13px] text-ink-2">
            <Users size={14} /> Shared
          </span>
          <span className="inline-flex h-8 items-center gap-1.5 px-2 text-[13px] text-ink-2">
            <MessageCircle size={14} /> <span className="hidden md:inline">Ask Orion</span>
          </span>
          <MoreHorizontal size={15} className="mx-1 text-ink-2" />
          <span className="hidden sm:inline-flex">
            <GravityToggle />
          </span>
        </ViewerBar>
        <div className="flex min-h-0 flex-1 bg-surface-3">
          <div className="hidden w-[150px] shrink-0 space-y-3 overflow-y-auto bg-surface-2 p-3 md:block">
            {c.report.slides.map((s, k) => (
              <button key={k} onClick={() => go(k)} className="block w-full text-center">
                <div className={cx('aspect-[16/10] overflow-hidden rounded-[6px] border-2 bg-white p-1.5 text-left', k === i ? 'border-orion' : 'border-transparent')}>
                  <div className="text-[5px] text-ink-3">{c.name}</div>
                  <div className="mt-1 line-clamp-3 text-[6px] leading-[7px] font-bold">{s.title}</div>
                </div>
                <span className={cx('mt-1 inline-block rounded px-1 text-[10px]', k === i ? 'bg-orion text-white' : 'text-ink-3')}>{k + 1}</span>
              </button>
            ))}
          </div>
          <div className="min-w-0 flex-1 overflow-y-auto p-3 sm:p-6">
            <div className="mx-auto max-w-[1000px]">
              <SlideView c={c} s={c.report.slides[i]} i={i} n={n} />
              <div className="mt-3 flex items-center justify-center gap-3 text-[12px] text-ink-2">
                <button onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous slide" className="grid size-7 place-items-center rounded-full bg-white disabled:opacity-40">
                  <ChevronLeft size={14} />
                </button>
                {i + 1} / {n}
                <button onClick={() => go(i + 1)} disabled={i === n - 1} aria-label="Next slide" className="grid size-7 place-items-center rounded-full bg-white disabled:opacity-40">
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </GravityProvider>
  )
}

function SlideView({ c, s, i, n }: { c: Company; s: Slide; i: number; n: number }) {
  const t = c.theme
  return (
    <div className="relative overflow-hidden bg-white px-5 py-6 shadow-sm sm:px-10 sm:py-8 lg:min-h-[560px]">
      {t.header === 'hazard' && <div className="hazard absolute inset-x-0 top-0 h-2" />}
      <div className="relative flex items-center justify-between">
        <BrandMark c={c} />
        <span className="text-[12px] text-ink-3">
          {i + 1} of {n}
        </span>
      </div>
      {s.kind === 'title' ? (
        <div className="relative mt-10 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <span className="inline-block rounded-full border border-ink px-3 py-1 text-[12px]">{s.tag}</span>
            <h1 className="mt-5 text-[34px] leading-[38px] font-extrabold tracking-[-0.6px] sm:text-[48px] sm:leading-[52px]" style={{ fontFamily: t.display, color: t.ink }}>
              {s.title}
            </h1>
            <p className="mt-6 text-[17px] text-ink-2">{s.subtitle}</p>
            <p className="mt-4 text-[12px] font-medium" style={{ color: t.accent2 }}>
              {s.snapshot}
            </p>
            <p className="mt-4 text-[17px] leading-[26px] text-ink">{s.body}</p>
            <div className="mt-6 h-1 w-14 rounded-full" style={{ background: t.accent }} />
          </div>
          <div className="relative hidden min-h-[300px] lg:block">
            {t.header === 'halftone' && <div className="halftone absolute inset-0 [mask-image:radial-gradient(circle_at_80%_80%,#000_20%,transparent_75%)]" />}
            {t.header === 'circles' && (
              <div className="absolute inset-0 flex items-center justify-center">
                {['#1c1c2b', t.accent, '#94a3ff', t.accent2].map((col, k) => (
                  <span key={col} className="absolute size-28 rounded-full" style={{ background: col, transform: `translate(${(k % 2) * 70 - 35}px, ${Math.floor(k / 2) * 70 - 35}px)` }} />
                ))}
              </div>
            )}
            {t.header === 'plain' && (
              <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full text-[#1f3d2f]/25">
                {Array.from({ length: 14 }, (_, k) => (
                  <path key={k} d={`M0 ${40 + k * 10} Q 60 ${10 + k * 12} 110 ${50 + k * 9} T 200 ${30 + k * 11}`} fill="none" stroke="currentColor" strokeWidth="0.8" />
                ))}
              </svg>
            )}
          </div>
        </div>
      ) : (
        <div className="relative mt-6">
          <span className="inline-block rounded-full border border-ink px-3 py-1 text-[12px]">{s.tag}</span>
          <h2 className="mt-4 border-b border-line pb-4 text-[22px] leading-[28px] font-extrabold tracking-[-0.3px] sm:text-[27px] sm:leading-[34px]" style={{ fontFamily: t.display, color: t.ink }}>
            {s.title}
          </h2>
          {s.kind === 'chart' ? (
            <>
              <div className="mt-4 text-[13px] font-semibold">{s.chartTitle}</div>
              <div className="mt-2">
                <ChartRenderer chart={s.chart} height={230} />
              </div>
              {s.note && <p className="mt-2 text-[12px] text-ink-2">{s.note}</p>}
              <div className="mt-3 space-y-1 border-t border-line pt-3 text-[13px] leading-[19px]">
                <p>
                  <b style={{ color: t.accent2 }}>What it means:</b> {s.means}
                </p>
                <p>
                  <b style={{ color: t.accent2 }}>Next:</b> {s.next}
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="mt-5 overflow-x-auto rounded-[10px] border border-line">
                <table className="w-full min-w-[560px] border-collapse text-[13px]">
                  <thead>
                    <tr style={{ background: t.tint }}>
                      {s.cols.map((h) => (
                        <th key={h} className="px-4 py-3 text-left font-medium text-ink-2">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {s.rows.map((r) => (
                      <tr key={r.action} className="border-t border-line">
                        <td className="px-4 py-4">
                          <div className="text-[15px] font-semibold">{r.action}</div>
                          <div className="text-[11px] text-ink-3">{r.why}</div>
                        </td>
                        {r.cells.map((x, k) => (
                          <td key={k} className={cx('px-4 py-4', k === r.cells.length - 1 && 'font-semibold')} style={k === r.cells.length - 1 ? { color: t.accent2 } : undefined}>
                            {x}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-[14px]">{s.footer}</p>
            </>
          )}
        </div>
      )}
      <p className="relative mt-6 border-t border-line pt-3 text-[10px] text-ink-3">Point-in-time snapshot. Source: {c.name} warehouse, governed definitions. Fictional data.</p>
    </div>
  )
}
