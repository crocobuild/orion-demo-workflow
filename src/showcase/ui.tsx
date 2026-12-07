import { Fragment, useMemo, useState } from 'react'
import { AlertTriangle, Check, CheckCircle2, ChevronRight, Clock, FileText, GitBranch, Send, ShieldCheck, X, XCircle } from 'lucide-react'
import { branchesFor, entitiesFor, fmtv, hash, nextRun, rng, rowsRead, snapshotId, STATUS } from './engine'
import type { BridgeStep, Col, Entity, Fmt, Project, Status, WorkflowDef } from './types'
import { cx } from '../lib/format'

/* ---------- small pieces ---------- */

export const WOULD: Record<Status, string> = { sent: 'Would send', review: 'Would hold', alert: 'Would alert', flag: 'Would flag', quiet: 'No action' }
export function Pill({ s, preview }: { s: Status; preview?: boolean }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap', STATUS[s].cls)}><span className={cx('size-1.5 rounded-full', STATUS[s].dot)} />{preview ? WOULD[s] : STATUS[s].label}</span>
}

export function Chip({ label, children, tone = 'ink', onClick }: { label: string; children: React.ReactNode; tone?: 'ink' | 'orion' | 'red' | 'ok'; onClick?: () => void }) {
  const t = { ink: 'border-line-2 bg-white', orion: 'border-orion/30 bg-orion-tint text-orion', red: 'border-red-200 bg-red-50 text-red-700', ok: 'border-ok/30 bg-ok-tint text-ok' }[tone]
  return (
    <button type="button" onClick={onClick} title={`Change ${label.toLowerCase()}`} className={cx('inline-flex max-w-full items-center rounded-[7px] border px-2 py-0.5 text-left font-medium underline decoration-dotted decoration-1 underline-offset-[3px] hover:brightness-95', t)}>
      {children}
    </button>
  )
}

/** "How we got this number" */
export function Lineage({ p, w, e, col, onClose }: { p: Project; w: WorkflowDef; e: Entity; col: Col; onClose: () => void }) {
  const key = `${p.id}/${w.id}/${e.id}/${col.key}`
  const src = w.sources.find((s) => s.table.endsWith(col.trace.table) || s.name === col.trace.table)
  return (
    <div className="rounded-[10px] border border-orion/30 bg-orion-tint/40 p-3 text-[12px]">
      <div className="flex items-center gap-2">
        <GitBranch size={14} className="text-orion" />
        <span className="font-medium">How we got {fmtv(e.v[col.key], col.fmt)}</span>
        <span className="text-ink-3">· {col.label}</span>
        <button onClick={onClose} className="ml-auto text-ink-3 hover:text-ink" aria-label="Close"><X size={14} /></button>
      </div>
      <ol className="mt-2 space-y-1.5">
        <li className="flex gap-2"><span className="w-[74px] shrink-0 text-ink-3">From</span><code className="font-mono text-[11px] break-all">{src ? src.table : col.trace.table === 'derived' ? 'calculated from the numbers above' : col.trace.table}.{col.trace.column}</code></li>
        <li className="flex gap-2"><span className="w-[74px] shrink-0 text-ink-3">Formula</span><code className="font-mono text-[11px] break-all">{col.trace.expr}</code></li>
        {col.trace.filter && <li className="flex gap-2"><span className="w-[74px] shrink-0 text-ink-3">Only rows</span><code className="font-mono text-[11px] break-all">{col.trace.filter}</code></li>}
        <li className="flex gap-2"><span className="w-[74px] shrink-0 text-ink-3">For</span><span>{e.name}</span></li>
        {col.trace.def && <li className="flex gap-2"><span className="w-[74px] shrink-0 text-ink-3">Definition</span><span>{col.trace.def}</span></li>}
        <li className="flex gap-2"><span className="w-[74px] shrink-0 text-ink-3">Data as of</span><span><code className="font-mono text-[11px]">{snapshotId(p, w)}</code> · {rowsRead(key).toLocaleString()} rows read</span></li>
      </ol>
      <div className="mt-2 flex items-center gap-1.5 text-[11px] text-ok"><CheckCircle2 size={12} /> Re-running on this snapshot gives the same value</div>
    </div>
  )
}

export function Narrative({ text, w, e, onPick }: { text: string; w: WorkflowDef; e: Entity; onPick: (c: Col) => void }) {
  const parts = text.split(/\[\[(\w+)\]\]/)
  return (
    <p className="text-[13px] leading-[21px] text-ink">
      {parts.map((s, i) => {
        if (i % 2 === 0) return <Fragment key={i}>{s}</Fragment>
        const col = w.cols.find((c) => c.key === s)
        const v = e.v[s]
        if (!col) return <b key={i}>{fmtv(v, 'num1')}</b>
        return (
          <button key={i} onClick={() => onPick(col)} title="How we got this" className="rounded-[4px] bg-orion-tint px-1 font-medium text-orion underline decoration-orion/40 decoration-dotted underline-offset-2 hover:bg-orion/15">
            {fmtv(v, col.fmt)}
          </button>
        )
      })}
    </p>
  )
}

export function Waterfall({ steps, unit }: { steps: BridgeStep[]; unit: Fmt }) {
  let run = 0
  const rows = steps.map((s) => {
    const from = s.type === 'total' ? 0 : run
    const to = s.type === 'total' ? s.value : run + s.value
    run = s.type === 'total' ? s.value : to
    return { ...s, lo: Math.min(from, to), hi: Math.max(from, to) }
  })
  const max = Math.max(...rows.map((r) => r.hi), 1)
  const min = Math.min(0, ...rows.map((r) => r.lo))
  const span = max - min || 1
  return (
    <div className="space-y-1.5">
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-[minmax(0,1fr)_92px] items-center gap-x-3 sm:grid-cols-[200px_minmax(0,1fr)_92px]">
          <div className="text-[12px] leading-[15px]">
            <div className={cx(r.type === 'total' && 'font-medium')}>{r.label}</div>
            <div className="text-[10.5px] leading-[14px] text-ink-3">{r.rule}{r.rows ? ` · ${r.rows.toLocaleString()} rows` : ''}</div>
          </div>
          <div className="relative col-span-2 h-4 rounded-[3px] bg-surface-2 sm:col-span-1 sm:row-auto max-sm:order-last">
            <span
              className={cx('absolute inset-y-0 rounded-[3px]', r.type === 'total' ? 'bg-ink-2' : r.type === 'up' ? 'bg-ok' : 'bg-red-400')}
              style={{ left: `${((r.lo - min) / span) * 100}%`, width: `${Math.max(((r.hi - r.lo) / span) * 100, 0.6)}%` }}
            />
          </div>
          <div className={cx('text-right font-mono text-[12px] tabular-nums', r.type === 'down' && 'text-red-600', r.type === 'up' && 'text-ok', r.type === 'total' && 'font-semibold')}>
            {r.type === 'up' ? '+' : ''}{fmtv(r.value, unit)}
          </div>
        </div>
      ))}
    </div>
  )
}

/* ---------- drawer ---------- */

export function Drawer({ p, w, e, onClose, live }: { p: Project; w: WorkflowDef; e: Entity; onClose: () => void; live: boolean }) {
  const [col, setCol] = useState<Col | null>(null)
  const [decided, setDecided] = useState<'' | 'sent' | 'held'>('')
  const bridge = w.bridge?.(e)
  const results = w.checks.map((c) => ({ c, r: c.test(e) }))
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/25" onClick={onClose}>
      <aside data-drawer onClick={(ev) => ev.stopPropagation()} className="flex h-full w-full max-w-[640px] flex-col overflow-y-auto bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-line bg-white px-5 py-3">
          <div className="min-w-0 flex-1">
            <div className="truncate text-[15px] font-medium">{e.name}</div>
            <div className="text-[11px] text-ink-3">{w.name} · owner {e.owner}</div>
          </div>
          <Pill s={e.status} preview={!live} />
          <button onClick={onClose} className="grid size-7 place-items-center rounded-md text-ink-3 hover:bg-surface-2" aria-label="Close"><X size={16} /></button>
        </div>
        <div className="space-y-5 px-5 py-4">
          <div className={cx('rounded-[8px] px-3 py-2 text-[12px]', e.status === 'alert' ? 'bg-red-50 text-red-800' : e.status === 'flag' ? 'bg-gravity-tint text-gravity' : e.status === 'review' ? 'bg-amber-50 text-amber-800' : 'bg-surface-2 text-ink-2')}>
            {e.note}
          </div>

          <section>
            <h3 className="mb-2 flex items-center gap-1.5 text-[12px] font-medium text-ink-3"><FileText size={13} /> What {e.name.split(' ·')[0]} receives</h3>
            <div className="space-y-2 rounded-[10px] border border-line p-4">
              <div className="text-[11px] text-ink-3">{w.deliverable} · to {w.sendsTo}</div>
              {w.narrative(e).map((t, i) => <Narrative key={i} text={t} w={w} e={e} onPick={setCol} />)}
              <div className="pt-1 text-[11px] text-ink-3">Click any highlighted number to see how we got it.</div>
            </div>
          </section>

          {col && <Lineage p={p} w={w} e={e} col={col} onClose={() => setCol(null)} />}

          <section>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {w.cols.map((c) => (
                <div key={c.key} className={cx('rounded-[8px] border p-2.5', col?.key === c.key ? 'border-orion' : 'border-line')}>
                  <div className="text-[11px] leading-[14px] text-ink-3">{c.label}</div>
                  <div className="mt-0.5 font-mono text-[15px] font-medium tabular-nums">{fmtv(e.v[c.key], c.fmt)}</div>
                  <button onClick={() => setCol(c)} className="mt-1 text-[10.5px] text-orion hover:underline">How we got this</button>
                </div>
              ))}
            </div>
          </section>

          {bridge && (
            <section>
              <h3 className="mb-2 text-[12px] font-medium text-ink-3">{w.bridgeTitle}</h3>
              <div className="rounded-[10px] border border-line p-3"><Waterfall steps={bridge} unit={w.bridgeUnit ?? 'usd'} /></div>
              <p className="mt-1.5 text-[11px] text-ink-3">Every step is a written rule applied to rows you can open. Anything we can’t explain is shown as its own step, never hidden.</p>
            </section>
          )}

          <section>
            <h3 className="mb-2 text-[12px] font-medium text-ink-3">Checks before sending</h3>
            <div className="divide-y divide-line rounded-[10px] border border-line">
              {results.map(({ c, r }) => (
                <div key={c.name} className="flex gap-2.5 px-3 py-2">
                  {r.result === 'pass' ? <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-ok" /> : r.result === 'warn' ? <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-500" /> : <XCircle size={15} className="mt-0.5 shrink-0 text-red-500" />}
                  <div className="min-w-0 flex-1 text-[12px]">
                    <div className="flex flex-wrap items-baseline gap-x-2"><span className="font-medium">{c.name}</span><span className="text-ink-2">{r.detail}</span></div>
                    <div className="text-[11px] text-ink-3">{c.rule} · <span className="italic">{c.cite}</span></div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="mb-2 text-[12px] font-medium text-ink-3">History</h3>
            <ol className="space-y-1.5 text-[12px] text-ink-2">
              <li className="flex gap-2"><Clock size={13} className="mt-0.5 text-ink-4" /> Ran on snapshot <code className="font-mono text-[11px]">{snapshotId(p, w)}</code>, data definitions v{(hash(w.id) % 7) + 2}</li>
              <li className="flex gap-2"><ShieldCheck size={13} className="mt-0.5 text-ink-4" /> {results.filter((x) => x.r.result === 'pass').length} of {results.length} checks passed</li>
              {e.status === 'sent' && live && <li className="flex gap-2"><Send size={13} className="mt-0.5 text-ink-4" /> {w.approval ? `Approved by ${e.owner} and sent` : 'Sent automatically'}</li>}
              {decided && <li className="flex gap-2 text-ink"><Check size={13} className="mt-0.5 text-ok" /> {decided === 'sent' ? 'You approved it. Sent just now.' : 'You held it. Nothing was sent.'}</li>}
            </ol>
          </section>
        </div>
        {(e.status === 'review' || e.status === 'flag') && !decided && (
          <div className="sticky bottom-0 mt-auto flex flex-wrap items-center gap-2 border-t border-line bg-white px-5 py-3">
            <span className="mr-auto text-[12px] text-ink-3">{live ? 'This one is waiting for you.' : 'Preview only: nothing will be sent.'}</span>
            <button onClick={() => setDecided('held')} className="h-8 rounded-[7px] border border-line px-3 text-[12px]">Hold</button>
            <button onClick={() => setDecided('sent')} disabled={!live} className="inline-flex h-8 items-center gap-1.5 rounded-[7px] bg-ink px-3 text-[12px] font-medium text-white disabled:opacity-40"><Send size={12} /> Approve &amp; send</button>
          </div>
        )}
      </aside>
    </div>
  )
}

/* ---------- run timeline ---------- */

export function useRuns(p: Project | undefined, w: WorkflowDef | undefined, es: Entity[]) {
  return useMemo(() => {
    if (!p || !w || !es.length) return []
    const r = rng(hash(p.id + w.id + 'runs'))
    const now = new Date(2026, 11, 7, 9, 0)
    const stepDays = /daily/i.test(w.cadence) ? 1 : /week|monday|friday/i.test(w.cadence) ? 7 : /quarter/i.test(w.cadence) ? 91 : 30
    const failReasons = [
      `their ${p.warehouse === 'BigQuery' ? 'Meta Ads' : 'source'} connection expired`,
      'the data hadn’t landed yet at run time',
      'their email address bounced',
    ]
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getTime() - i * stepDays * 86400000)
      const c: Record<Status, number> = { sent: 0, review: 0, alert: 0, flag: 0, quiet: 0 }
      if (i === 0) es.forEach((e) => c[e.status]++)
      else es.forEach(() => { const x = r(); c[x < 0.62 ? (w.alertIf.startsWith('n/a') ? 'sent' : es[0].status === 'quiet' ? 'quiet' : 'sent') : x < 0.78 ? 'review' : x < 0.92 ? 'alert' : 'flag']++ })
      const failed = i === 1 ? 2 : i === 4 ? 1 : 0
      return { d, c, failed, reason: failReasons[i % failReasons.length] }
    })
  }, [p, w, es])
}


const pl1 = (w: string) => (w.endsWith('y') && !/[aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's')
export const plural = (noun: string, n: number) => {
  const base = noun.split(',')[0].trim()
  if (n === 1) return base
  return base.split(' or ').map(pl1).join(' or ')
}

/** Turns a schedule label ("Monthly, 1st business day") into words that read inside a sentence ("on the 1st business day of each month"). */
export function cadencePhrase(c: string): string {
  const t = (x: string) => x.replace(/(\d{1,2}:\d{2})/, 'at $1')
  const rules: [RegExp, (...m: string[]) => string][] = [
    [/^Daily (\d{1,2}:\d{2}), (brief|digest) Mondays$/i, (_, h, k) => `every day at ${h}, with a ${k.toLowerCase()} on Mondays`],
    [/^Daily (\d{1,2}:\d{2})$/i, (_, h) => `every day at ${h}`],
    [/^Daily, (.+)$/i, (_, r) => `every day, ${r}`],
    [/^Every day,? (\d{1,2}:\d{2})$/i, (_, h) => `every day at ${h}`],
    [/^Every (\w+day),? (\d{1,2}:\d{2})$/i, (_, d, h) => `every ${d} at ${h}`],
    [/^Weekly, (\w+day)(?: (\d{1,2}:\d{2}))?$/i, (_, d, h) => `every ${d}${h ? ` at ${h}` : ''}`],
    [/^Weekly certificate, daily pre-check$/i, () => 'every week, with a daily pre-check'],
    [/^Monthly, (\d+(?:st|nd|rd|th)) business day(?: \((.+)\))?$/i, (_, n, x) => `on the ${n} business day of each month${x ? ` (${x})` : ''}`],
    [/^Monthly, and (.+)$/i, (_, r) => `every month, and ${r}`],
    [/^Monthly, frozen per period$/i, () => 'every month, using figures frozen for that month'],
    [/^Monthly, (.+)$/i, (_, r) => `every month, ${t(r)}`],
    [/^Monthly$/i, () => 'every month'],
    [/^Monthly statement cycle$/i, () => 'at the close of each monthly statement cycle'],
    [/^Monthly estimate, annual true-up$/i, () => 'every month as an estimate, with a true-up each year'],
    [/^Quarterly assignment \+ monthly check$/i, () => 'every quarter, with a check each month'],
    [/^Quarterly, (.+)$/i, (_, r) => `every quarter, ${r}`],
    [/^At flight end \+ (\d+) days$/i, (_, d) => `${d} days after each campaign ends`],
    [/^At flight end, after sales settle$/i, () => 'when each campaign ends and its sales settle'],
    [/^When (.+)$/i, (_, r) => `whenever ${r}`],
  ]
  for (const [re, f] of rules) {
    const m = c.match(re)
    if (m) return f(...m)
  }
  return c.charAt(0).toLowerCase() + c.slice(1)
}

/** Live workflows run on a schedule; signature ones start as drafts suggested from the user's own tables. */
export const isLive = (w: WorkflowDef) => w.kind === 'common'

const lc = (t: string) => (/^[A-Z][a-z]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t)
type Part = 'when' | 'each' | 'check' | 'decide' | 'deliver'

/** The whole workflow in one sentence, led by when it next runs and what it will send. */
export function WorkflowSentence({ p, w, live = true, paused = false, onPick, compact = false }: { p: Project; w: WorkflowDef; live?: boolean; paused?: boolean; onPick?: (k: Part) => void; compact?: boolean }) {
  const nr = nextRun(w.cadence)
  const es = entitiesFor(p, w)
  const paths = branchesFor(w)
  const lead = !live ? 'Not scheduled yet' : paused ? 'Paused' : nr.when ? `Next run ${nr.label}` : 'Runs when triggered'
  const all = `${w.n === 1 ? 'your' : `all ${w.n.toLocaleString()}`} ${plural(w.onePer, w.n)}`
  const Arrow = () => <ChevronRight size={compact ? 12 : 14} className="mx-0.5 inline text-ink-4" />
  if (compact)
    return (
      <p className="text-[11.5px] leading-[17px] text-ink-2">
        <b className="font-semibold text-orion">{lead}</b>
        {live && !paused && nr.when && <span className="text-ink-3"> ({nr.exact})</span>}. Runs {cadencePhrase(w.cadence).split(' (')[0]} for {all}
        {!w.alertIf.startsWith('n/a') && <><Arrow />flags when {lc(w.alertIf).split(/[,(]/)[0].trim()}</>}
        <Arrow />sends to {lc(w.sendsTo.split(/[,(]/)[0].trim())}
      </p>
    )
  return (
    <div className="text-[13.5px] leading-[28px]">
      <span className="mr-1 inline-flex items-baseline gap-1.5 rounded-[7px] bg-orion px-2 py-0.5 font-semibold text-white">{lead}{live && !paused && nr.when && <span className="text-[11px] font-normal opacity-80">{nr.exact}</span>}</span>
      <span className="text-ink-3">Runs</span> <Chip label="When" onClick={onPick && (() => onPick('when'))}>{cadencePhrase(w.cadence)}</Chip> <span className="text-ink-3">for</span> <Chip label="For whom" tone="orion" onClick={onPick && (() => onPick('each'))}>{all}</Chip>
      <Arrow />checks <Chip label="Checks" onClick={onPick && (() => onPick('check'))}>{w.checks.map((c) => c.name.toLowerCase()).join(', ')}</Chip>
      {!w.alertIf.startsWith('n/a') && (
        <>
          <Arrow />flags any where <Chip label="What counts as a problem" tone="red" onClick={onPick && (() => onPick('decide'))}>{lc(w.alertIf)}</Chip>
        </>
      )}
      <Arrow />{w.approval ? 'after a person approves, sends ' : 'sends '}<Chip label="Deliver" tone="ok" onClick={onPick && (() => onPick('deliver'))}>{w.deliverable}</Chip> to <Chip label="Recipient" onClick={onPick && (() => onPick('deliver'))}>{w.sendsTo}</Chip>
      {paths.length > 1 && (
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] leading-[18px] text-ink-2">
          <span className="text-ink-3">{live ? 'Last run split:' : 'On your data this would split:'}</span>
          {paths.map((b) => {
            const n = es.filter(b.test).length
            return (
              <span key={b.id} className="inline-flex items-center gap-1.5">
                <span className={cx('size-1.5 rounded-full', b.tone === 'red' ? 'bg-red-500' : b.tone === 'amber' ? 'bg-amber-500' : b.tone === 'gravity' ? 'bg-gravity' : 'bg-ok')} />
                <b className="font-medium">{n}</b> {lc(b.label)} <span className="text-ink-3">→ {lc(b.steps[0].title)}</span>
              </span>
            )
          })}
        </div>
      )}
    </div>
  )
}
