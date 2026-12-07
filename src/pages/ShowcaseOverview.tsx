import { useMemo, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, Check, ChevronRight, CircleSlash, Database, GitBranch, Lock, MessageSquare, Pause, Play, RotateCcw, Search, Send, ShieldCheck, SkipForward } from 'lucide-react'
import { PageBar } from '../components/Shell'
import { projectById } from '../showcase'
import { entitiesFor, fmtv, snapshotId, STATUS } from '../showcase/engine'
import type { Entity, Status } from '../showcase/types'
import { cx } from '../lib/format'
import { Drawer, isLive, Pill, plural, useRuns, WorkflowSentence, WOULD } from '../showcase/ui'
import { ViewToggle } from './ShowcaseCanvas'

/* ---------- page ---------- */

export default function ShowcaseOverview() {
  const { proj, wf } = useParams()
  const [sp] = useSearchParams()
  const p = projectById(proj)
  const w = p?.workflows.find((x) => x.id === wf)
  const [paused, setPaused] = useState(false)
  const [filter, setFilter] = useState<Status | 'all'>('all')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<Entity | null>(null)
  const [details, setDetails] = useState(false)
  const [stage, setStage] = useState<'preview' | 'me' | 'clients'>('preview')
  const [fixed, setFixed] = useState<'' | 'retried' | 'skipped'>('')
  const es = useMemo(() => (p && w ? entitiesFor(p, w) : []), [p, w])
  const runs = useRuns(p, w, es)
  if (!p || !w) return <Navigate to="/projects" replace />
  const live = isLive(w)
  const noun = w.onePer.split(',')[0]
  const shown = es.filter((e) => (filter === 'all' || e.status === filter) && e.name.toLowerCase().includes(q.toLowerCase()))
  const tally = (s: Status) => es.filter((e) => e.status === s).length
  const previewOnly = !live && sp.get('preview') === '1'
  const list = previewOnly ? es.slice(0, 3) : shown

  return (
    <div>
      <PageBar
        left={
          <>
            <Link to="/projects" className="hidden hover:text-ink sm:inline">Projects</Link>
            <span className="hidden text-ink-4 sm:inline">/</span>
            <Link to={`/s/${p.id}`} className="truncate hover:text-ink">{p.name}</Link>
            <span className="text-ink-4">/</span>
            <span className="truncate text-ink">{w.name}</span>
          </>
        }
      />
      <div className="mx-auto max-w-[1120px] px-4 pb-16 sm:px-6">
        {/* header */}
        <div className="flex flex-wrap items-start gap-3">
          <Link to={`/s/${p.id}`} className="mt-1 grid size-7 place-items-center rounded-md border border-line text-ink-3 hover:bg-surface-2" aria-label="Back"><ArrowLeft size={14} /></Link>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[20px] font-medium tracking-[-0.3px]">{w.name}</h1>
              {live ? (
                paused ? <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">Paused</span> : <span className="inline-flex items-center gap-1 rounded-full bg-ok-tint px-2 py-0.5 text-[11px] font-medium text-ok"><span className="size-1.5 rounded-full bg-ok" /> On</span>
              ) : (
                <span className="rounded-full bg-gravity-tint px-2 py-0.5 text-[11px] font-medium text-gravity">{stage === 'clients' ? 'On' : 'Not scheduled yet'}</span>
              )}
              {w.kind === 'signature' && <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] text-ink-2"><GitBranch size={11} /> Every number traced</span>}
            </div>
            <p className="mt-1 max-w-[760px] text-[13px] leading-[19px] text-ink-2">{w.summary}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ViewToggle proj={p.id} wf={w.id} view="overview" />
            <button className="inline-flex h-8 items-center gap-1.5 rounded-[7px] border border-line px-3 text-[12px]"><MessageSquare size={13} /> Discuss</button>
            {live && (
              <button onClick={() => setPaused((x) => !x)} className={cx('inline-flex h-8 items-center gap-1.5 rounded-[7px] border px-3 text-[12px] font-medium', paused ? 'border-ok/40 text-ok' : 'border-amber-300 text-amber-700')}>
                {paused ? <><Play size={13} /> Resume</> : <><Pause size={13} /> Pause</>}
              </button>
            )}
            {live && <button className="inline-flex h-8 items-center gap-1.5 rounded-[7px] bg-ink px-3 text-[12px] font-medium text-white"><Play size={13} /> Run now</button>}
          </div>
        </div>

        {/* sentence */}
        <div className="mt-5 rounded-[12px] border border-line bg-white p-4">
          <div className="text-[11px] font-medium tracking-wide text-ink-3 uppercase">What this does</div>
          <div className="mt-2"><WorkflowSentence p={p} w={w} live={live} paused={paused} /></div>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-ink-3">
            <span className="inline-flex items-center gap-1"><Database size={12} /> {w.sources.length} tables in {p.warehouse}</span>
            <span className="inline-flex items-center gap-1"><Lock size={12} /> Read-only</span>
            {w.approval && <span className="inline-flex items-center gap-1"><ShieldCheck size={12} /> A person approves before anything leaves</span>}
            <button onClick={() => setDetails((d) => !d)} className="ml-auto font-medium text-ink-2 hover:text-ink">{details ? 'Hide details' : 'Show details'}</button>
          </div>
          {details && (
            <div className="mt-4 grid gap-2 md:grid-cols-4">
              {[
                { h: 'When', b: [w.trigger, w.cadence] },
                { h: 'Check', b: [...w.sources.map((s) => `${s.table} (${s.rows} rows)`), ...w.checks.map((c) => `${c.name}: ${c.rule}`)] },
                { h: 'Decide', b: [w.alertIf.startsWith('n/a') ? 'No alert rule: always sends' : w.alertIf, w.approval ? 'Held items wait for approval' : 'Sends automatically'] },
                { h: 'Deliver', b: [w.deliverable, `To ${w.sendsTo}`, `One per ${noun}`] },
              ].map((lane, i) => (
                <div key={lane.h} className="rounded-[10px] bg-surface-2 p-3">
                  <div className="flex items-center gap-1.5 text-[12px] font-medium"><span className="grid size-5 place-items-center rounded-full bg-white text-[10px] text-ink-3">{i + 1}</span>{lane.h}</div>
                  <ul className="mt-2 space-y-1 text-[11px] leading-[15px] text-ink-2">
                    {lane.b.map((x) => <li key={x} className="break-words">{x}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* safe launch for suggested workflows */}
        {!live && (
          <div className="mt-4 rounded-[12px] border border-gravity/30 bg-gravity-tint/40 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <ol className="flex flex-1 flex-wrap items-center gap-2 text-[12px]">
                {[['preview', `Preview 3 ${plural(noun, 3)}`], ['me', 'First run to me only'], ['clients', `Send to ${plural(noun, 2)}`]].map(([k, l], i) => {
                  const idx = ['preview', 'me', 'clients'].indexOf(stage)
                  return (
                    <li key={k} className="flex items-center gap-2">
                      <span className={cx('grid size-5 place-items-center rounded-full text-[10px] font-semibold', i < idx ? 'bg-ok text-white' : i === idx ? 'bg-ink text-white' : 'bg-white text-ink-3')}>{i < idx ? <Check size={11} /> : i + 1}</span>
                      <span className={cx(i === idx ? 'font-medium' : 'text-ink-3')}>{l}</span>
                      {i < 2 && <ChevronRight size={13} className="text-ink-4" />}
                    </li>
                  )
                })}
              </ol>
              {stage === 'preview' && <button onClick={() => setStage('me')} className="inline-flex h-8 items-center gap-1.5 rounded-[7px] bg-ink px-3 text-[12px] font-medium text-white"><Send size={12} /> Send the first run to me only</button>}
              {stage === 'me' && (
                <>
                  <span className="text-[12px] text-ink-2">Sent all {w.n} to your inbox. Nothing reached a {noun}.</span>
                  <button onClick={() => setStage('clients')} className="inline-flex h-8 items-center gap-1.5 rounded-[7px] bg-ink px-3 text-[12px] font-medium text-white"><Check size={12} /> Looks good, send to {plural(noun, 2)} next time</button>
                </>
              )}
              {stage === 'clients' && <span className="text-[12px] text-ok">Scheduled. Next run: {w.cadence}. {w.n > 25 ? 'More than 25 recipients, so your Orion contact will check in before it goes live.' : ''}</span>}
            </div>
          </div>
        )}

        {/* run timeline */}
        {live && (
          <section className="mt-6">
            <h2 className="text-[14px] font-medium">Recent runs</h2>
            <ol className="mt-2 divide-y divide-line rounded-[12px] border border-line bg-white">
              {runs.map((r, i) => (
                <li key={i} className="px-4 py-2.5">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px]">
                    <span className="w-[118px] shrink-0 font-medium">{r.d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}{i === 0 && <span className="ml-1.5 text-[10px] font-normal text-ink-3">latest</span>}</span>
                    {(Object.keys(r.c) as Status[]).filter((s) => r.c[s]).map((s) => (
                      <span key={s} className="inline-flex items-center gap-1 text-ink-2"><span className={cx('size-1.5 rounded-full', STATUS[s].dot)} />{r.c[s]} {STATUS[s].label.toLowerCase()}</span>
                    ))}
                  </div>
                  {r.failed > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 rounded-[8px] bg-amber-50 px-3 py-2 text-[12px] text-amber-900">
                      <AlertTriangle size={13} className="shrink-0" />
                      <span className="min-w-0 flex-1">{r.failed} {plural(noun, r.failed)} didn’t send because {r.reason}.</span>
                      {i === 1 && fixed ? (
                        <span className="text-ok">{fixed === 'retried' ? 'Retried. Both sent.' : 'Skipped for this run.'}</span>
                      ) : i === 1 ? (
                        <>
                          <button onClick={() => setFixed('retried')} className="inline-flex h-7 items-center gap-1 rounded-[6px] bg-white px-2.5 font-medium"><RotateCcw size={12} /> Retry</button>
                          <button onClick={() => setFixed('skipped')} className="inline-flex h-7 items-center gap-1 rounded-[6px] px-2.5"><SkipForward size={12} /> Skip</button>
                        </>
                      ) : (
                        <span className="text-ink-3">Fixed, then resent</span>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* results */}
        <section className="mt-6">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="mr-2 text-[14px] font-medium">{previewOnly ? `Preview: first 3 ${plural(noun, 3)}` : live ? `Latest run · ${w.n} ${plural(noun, w.n)}` : `Preview of all ${w.n} ${plural(noun, w.n)}`}</h2>
            <span className="font-mono text-[11px] text-ink-3">{snapshotId(p, w)}</span>
            {!previewOnly && (
              <label className="ml-auto flex h-8 w-full items-center gap-2 rounded-[7px] border border-line px-2.5 sm:w-[220px]">
                <Search size={13} className="text-ink-3" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Find a ${noun}…`} className="w-full bg-transparent text-[12px] outline-none placeholder:text-ink-4" />
              </label>
            )}
          </div>
          {!previewOnly && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button onClick={() => setFilter('all')} className={cx('h-7 rounded-full border px-2.5 text-[11px]', filter === 'all' ? 'border-ink bg-ink text-white' : 'border-line')}>All {es.length}</button>
              {(Object.keys(STATUS) as Status[]).filter((s) => tally(s)).map((s) => (
                <button key={s} onClick={() => setFilter(s)} className={cx('inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px]', filter === s ? 'border-ink bg-ink text-white' : 'border-line')}>
                  <span className={cx('size-1.5 rounded-full', STATUS[s].dot)} />{live ? STATUS[s].label : WOULD[s]} {tally(s)}
                </button>
              ))}
            </div>
          )}

          {previewOnly ? (
            <div className="mt-3 grid gap-3 lg:grid-cols-3">
              {list.map((e) => (
                <button key={e.id} onClick={() => setOpen(e)} className="flex flex-col rounded-[12px] border border-line bg-white p-4 text-left hover:shadow-[0_4px_16px_rgb(0_0_0/0.06)]">
                  <div className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate text-[13px] font-medium">{e.name}</span><Pill s={e.status} preview={!live} /></div>
                  <div className="mt-1 text-[11px] text-ink-3">{w.deliverable}</div>
                  <p className="mt-2 line-clamp-5 text-[12px] leading-[18px] text-ink-2">{w.narrative(e)[0].replace(/\[\[(\w+)\]\]/g, (_m, k: string) => { const c = w.cols.find((x) => x.key === k); return fmtv(e.v[k], c ? c.fmt : 'num1') })}</p>
                  <span className="mt-auto pt-3 text-[11px] font-medium text-orion">Open · see how each number was made</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="mt-3 overflow-x-auto rounded-[12px] border border-line bg-white">
              <table className="w-full min-w-[720px] text-[12px]">
                <thead>
                  <tr className="border-b border-line text-left text-[11px] text-ink-3">
                    <th className="px-3 py-2 font-medium capitalize">{noun}</th>
                    {w.cols.map((c) => <th key={c.key} className="px-3 py-2 text-right font-medium">{c.label}</th>)}
                    <th className="px-3 py-2 font-medium">Result</th>
                    <th className="px-3 py-2 font-medium">Why</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((e) => (
                    <tr key={e.id} onClick={() => setOpen(e)} className="cursor-pointer border-b border-line last:border-0 hover:bg-surface-2/60">
                      <td className="max-w-[220px] px-3 py-2"><div className="truncate font-medium">{e.name}</div><div className="truncate text-[10.5px] text-ink-3">{e.owner}</div></td>
                      {w.cols.map((c) => <td key={c.key} className="px-3 py-2 text-right font-mono tabular-nums">{fmtv(e.v[c.key], c.fmt)}</td>)}
                      <td className="px-3 py-2"><Pill s={e.status} preview={!live && stage !== 'clients'} /></td>
                      <td className="max-w-[280px] px-3 py-2 text-ink-2"><div className="line-clamp-2">{e.note}</div></td>
                    </tr>
                  ))}
                  {!list.length && (
                    <tr><td colSpan={w.cols.length + 3} className="px-3 py-8 text-center text-ink-3"><CircleSlash size={16} className="mx-auto mb-1" />No {plural(noun, 2)} match.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
          {previewOnly && (
            <div className="mt-3 text-[12px]"><Link to={`/s/${p.id}/${w.id}`} className="font-medium text-orion hover:underline">See all {w.n} {plural(noun, w.n)}</Link></div>
          )}
        </section>
      </div>
      {open && <Drawer p={p} w={w} e={open} onClose={() => setOpen(null)} live={live || stage === 'clients'} />}
    </div>
  )
}
