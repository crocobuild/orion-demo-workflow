import { Fragment, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowUp, ChevronDown, ChevronRight, History, Layers, Mic, Plus, Share, Sparkles, Users } from 'lucide-react'
import { byId } from '../data'
import type { ChatScript, Company } from '../data/types'
import { cx } from '../lib/format'
import { OrionMark, PageBar } from '../components/Shell'
import { ChartRenderer } from '../components/charts/ChartRenderer'
import { GravityProvider } from '../gravity/Gravity'
import { useGravity } from '../gravity/store'
import { themeVars } from './Dashboard'
import NotFound from './NotFound'

function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return (
    <>
      {parts.map((p, i) => (p.startsWith('**') ? <b key={i} className="font-semibold text-ink">{p.slice(2, -2)}</b> : <Fragment key={i}>{p}</Fragment>))}
    </>
  )
}

export default function Chat() {
  const { co, chat } = useParams()
  const c = byId(co)
  const s = c?.chats.find((x) => x.id === chat)
  if (!c || !s) return <NotFound />
  return <ChatInner key={s.id} c={c} s={s} />
}

function ChatInner({ c, s }: { c: Company; s: ChatScript }) {
  const [sp] = useSearchParams()
  const asked = sp.get('q')
  const g = useGravity()
  // playback: 0 = thinking, 1..steps = steps revealed, steps+1 = answer
  const [stage, setStage] = useState(0)
  const [open, setOpen] = useState(false)
  const total = s.steps.length + 1
  useEffect(() => {
    if (stage >= total) return
    const t = setTimeout(() => setStage((x) => x + 1), stage === 0 ? 700 : 650)
    return () => clearTimeout(t)
  }, [stage, total])
  const done = stage >= total
  const metric = c.metrics.find((m) => m.id === s.metricId)

  return (
    <GravityProvider company={c}>
      <div style={themeVars(c)}>
        <PageBar
          left={
            <>
              <span className="hidden items-center gap-1.5 sm:inline-flex">
                <History size={14} /> Chat History
              </span>
              <Link to={`/p/${c.id}`} className="rounded-[6px] border border-line px-2 py-1 text-[12px] hover:bg-surface-2">
                Project
              </Link>
              <span className="truncate text-ink-3">
                {c.project} / <span className="text-ink">{s.title}</span>
              </span>
            </>
          }
          right={
            <>
              <span className="hidden items-center gap-1 text-[12px] text-ink-2 sm:inline-flex">
                <Layers size={13} /> Session
              </span>
              <span className="hidden items-center gap-1 rounded-[7px] border border-line px-2 py-1 text-[12px] sm:inline-flex">
                <Share size={12} /> Share
              </span>
            </>
          }
        />
        <div className="mx-auto max-w-[720px] px-4 pt-4 pb-40">
          <div className="flex justify-end">
            <div className="max-w-[85%] rounded-[14px] bg-surface-2 px-3.5 py-2 text-[14px]">{asked ?? s.prompt}</div>
          </div>
          {asked && <p className="mt-2 text-right text-[11px] text-ink-3">Practice workspace: showing Orion’s closest prepared analysis.</p>}

          <div className="mt-5 flex gap-3">
            <span className="mt-0.5 shrink-0 text-ink-2">
              <OrionMark size={16} />
            </span>
            <div className="min-w-0 flex-1 text-[14px] leading-[22px] text-ink-2">
              <button onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1 text-[12px] text-ink-3">
                {done ? `Worked for ${s.seconds}s` : 'Working…'} {open || !done ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
              </button>
              {(open || !done) && (
                <div className="mt-2 space-y-2 border-l-2 border-line pl-3">
                  {s.steps.slice(0, Math.max(0, stage)).map((st, i) => (
                    <div key={i} className="fade-up text-[13px]">
                      <p>{st.label}</p>
                      {st.code && <pre className="mt-1 overflow-x-auto rounded-[8px] bg-surface-2 px-3 py-2 font-mono text-[11px] whitespace-pre-wrap text-ink">{st.code}</pre>}
                      {st.error && <pre className="mt-1 overflow-x-auto rounded-[8px] bg-red-50 px-3 py-2 font-mono text-[11px] whitespace-pre-wrap text-red-700">{st.error}</pre>}
                    </div>
                  ))}
                  {!done && <div className="h-4 w-24 animate-pulse rounded bg-surface-3" />}
                </div>
              )}
              {done && (
                <div className="fade-up mt-3 space-y-3">
                  {s.answer.map((p, i) => (
                    <p key={i}>
                      <Rich text={p} />
                    </p>
                  ))}
                  {s.chart && (
                    <div className="rounded-[12px] border border-line p-3">
                      <div className="mb-2 text-[13px] font-semibold text-ink">{s.chart.title}</div>
                      <ChartRenderer chart={s.chart.chart} height={220} />
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-line p-4">
                    <div>
                      <div className="text-[14px] font-medium text-ink">What should we do next?</div>
                      <div className="text-[12px] text-ink-3">Continue this analysis, or turn it into a report, slides, a dashboard, or pinned metrics.</div>
                    </div>
                    <div className="flex gap-2">
                      <Link to={`/p/${c.id}`} className="rounded-full border border-line px-3 py-1.5 text-[12px] text-ink">
                        Keep exploring
                      </Link>
                      <Link to={`/p/${c.id}/report`} className="rounded-full bg-orion px-3 py-1.5 text-[12px] font-medium text-white">
                        Create a deliverable
                      </Link>
                    </div>
                  </div>
                  {metric && (
                    <Link to={`/p/${c.id}/metrics`} className="block w-[220px] rounded-[10px] border border-line p-3">
                      <div className="flex items-center justify-between text-[12px] font-medium text-ink">
                        {metric.name} <Users size={12} className="text-orion" />
                      </div>
                      <div className="line-clamp-1 text-[10px] text-ink-3">{metric.definition}</div>
                      <div className="mt-1 text-[22px] font-semibold text-ink">{metric.value}</div>
                      <div className="text-[10px] text-ink-3">{metric.fresh}</div>
                    </Link>
                  )}
                  {g.on && (
                    <div className="flex gap-2 rounded-[10px] bg-gravity-tint px-3 py-2.5 text-[12px] text-ink-2">
                      <Sparkles size={14} className="mt-0.5 shrink-0 text-gravity" />
                      <span>
                        <b className="font-medium text-gravity">Gravity: why this answer is trustworthy.</b> Orion showed its working above, used only governed definitions from Context, and said plainly where it could not verify a number. Expand “Worked for {s.seconds}s” to see every query.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="fixed right-0 bottom-0 left-0 bg-gradient-to-t from-white via-white to-transparent px-4 pt-6 pb-4 lg:left-[208px]">
          <div className="mx-auto max-w-[720px] rounded-[14px] border border-line bg-white p-2.5 shadow-sm">
            <div className="px-1 text-[13px] text-ink-4">Ask Orion…</div>
            <div className="mt-2 flex items-center gap-2 overflow-x-auto">
              <Plus size={14} className="shrink-0 text-ink-3" />
              {c.chats
                .filter((x) => x.id !== s.id)
                .map((x) => (
                  <Link key={x.id} to={`/p/${c.id}/c/${x.id}`} className={cx('h-6 shrink-0 rounded-full border border-line px-2.5 text-[11px] leading-6 text-ink-2 hover:border-ink-4')}>
                    {x.title}
                  </Link>
                ))}
              <Mic size={14} className="ml-auto shrink-0 text-ink-3" />
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-ink-3 text-white">
                <ArrowUp size={12} />
              </span>
            </div>
          </div>
        </div>
      </div>
    </GravityProvider>
  )
}
