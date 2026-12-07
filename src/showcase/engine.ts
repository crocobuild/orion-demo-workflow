import type { Branch, BridgeStep, Entity, Fmt, Project, Status, WorkflowDef } from './types'

/** Small seeded PRNG so every run is reproducible (the "deterministic" promise). */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

export const between = (r: () => number, lo: number, hi: number) => lo + r() * (hi - lo)
export const round = (n: number, d = 0) => Math.round(n * 10 ** d) / 10 ** d
export const pick = <T,>(r: () => number, xs: T[]) => xs[Math.floor(r() * xs.length)]

const cache = new Map<string, Entity[]>()

export function entitiesFor(p: Project, w: WorkflowDef): Entity[] {
  const key = p.id + '/' + w.id
  const hit = cache.get(key)
  if (hit) return hit
  const r = rng(hash(key))
  const names = w.names ?? p.names
  const out: Entity[] = []
  for (let i = 0; i < w.n; i++) {
    const name = names[i % names.length] + (i >= names.length ? ` ${Math.floor(i / names.length) + 1}` : '')
    const o = w.row(i, r, name)
    out.push({ id: `${w.id}-${i}`, name, meta: o.meta ?? '', owner: p.owners[i % p.owners.length], v: o.v, status: o.status, note: o.note })
  }
  cache.set(key, out)
  return out
}

export function fmtv(v: number, f: Fmt): string {
  if (!Number.isFinite(v)) return '–'
  switch (f) {
    case 'usd':
      return (v < 0 ? '−$' : '$') + Math.abs(Math.round(v)).toLocaleString('en-US')
    case 'usd2':
      return (v < 0 ? '−$' : '$') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    case 'usdK': {
      const a = Math.abs(v)
      const s = a >= 1e6 ? `$${(a / 1e6).toFixed(2)}M` : a >= 1e3 ? `$${(a / 1e3).toFixed(1)}K` : `$${Math.round(a)}`
      return (v < 0 ? '−' : '') + s
    }
    case 'pct1':
      return `${v.toFixed(1)}%`
    case 'pct2':
      return `${v.toFixed(2)}%`
    case 'int':
      return Math.round(v).toLocaleString('en-US')
    case 'x':
      return `${v.toFixed(2)}x`
    case 'num1':
      return v.toFixed(1)
    case 'days':
      return `${Math.round(v)}d`
    default:
      return String(v)
  }
}

export const STATUS: Record<Status, { label: string; cls: string; dot: string }> = {
  sent: { label: 'Sent', cls: 'bg-ok-tint text-ok', dot: 'bg-ok' },
  review: { label: 'Held for review', cls: 'bg-amber-50 text-amber-700', dot: 'bg-amber-500' },
  alert: { label: 'Alert sent', cls: 'bg-red-50 text-red-700', dot: 'bg-red-500' },
  flag: { label: 'Flagged', cls: 'bg-gravity-tint text-gravity', dot: 'bg-gravity' },
  quiet: { label: 'No action', cls: 'bg-surface-2 text-ink-3', dot: 'bg-ink-4' },
}

/** Build a waterfall from a start total, signed adjustments and an end label. */
export function bridgeFrom(start: [string, number, string, number], steps: [string, number, string, number][], end: string, endRule: string): BridgeStep[] {
  const out: BridgeStep[] = [{ label: start[0], value: start[1], type: 'total', rule: start[2], rows: start[3] }]
  let t = start[1]
  for (const [label, value, rule, rows] of steps) {
    out.push({ label, value, type: value >= 0 ? 'up' : 'down', rule, rows })
    t += value
  }
  out.push({ label: end, value: t, type: 'total', rule: endRule, rows: 0 })
  return out
}

export const snapshotId = (p: Project, w: WorkflowDef) => `snap_${(hash(p.id + w.id) % 0xfffff).toString(16).padStart(5, '0')}`
export const rowsRead = (key: string) => 1200 + (hash(key) % 480000)

/* ---------- decision branches ---------- */
const is = (...ss: Status[]) => (e: Entity) => ss.includes(e.status)
const short = (s: string) => s.split(/[,(]/)[0].trim()

export function branchesFor(w: WorkflowDef): Branch[] {
  if (w.branches) return w.branches
  if (w.alertIf.startsWith('n/a')) return []
  const alertOnly = /slack|alert|list|digest/i.test(w.deliverable) && !/pdf|deck|brief|report|statement/i.test(w.deliverable)
  if (alertOnly)
    return [
      { id: 'off', label: 'Needs attention', rule: w.alertIf, tone: 'red', test: is('alert', 'review', 'flag'), steps: [{ kind: 'alert', title: 'Message the owner', sub: `${short(w.sendsTo)}, with the reason` }, { kind: 'log', title: 'Add to the morning digest', sub: 'One roll-up, not 40 pings' }] },
      { id: 'ok', label: 'On track', rule: 'No rule fired', tone: 'ok', test: is('quiet', 'sent'), steps: [{ kind: 'log', title: 'Stay quiet', sub: 'Logged; nobody is pinged' }] },
    ]
  return [
    { id: 'problem', label: 'Problem found', rule: w.alertIf, tone: 'red', test: is('alert'), steps: [{ kind: 'alert', title: 'Alert the owner first', sub: 'Slack DM with the reason' }, { kind: 'write', title: `${short(w.deliverable)}, problem explained`, sub: 'What changed and what we recommend' }, { kind: 'deliver', title: short(w.sendsTo), sub: 'After the owner has seen it' }] },
    { id: 'review', label: 'Needs a look', rule: 'A check warned or failed', tone: 'amber', test: is('review', 'flag'), steps: [{ kind: 'hold', title: 'Hold for review', sub: 'Waits in your approval queue' }, { kind: 'approve', title: 'A person approves or edits', sub: 'Then it sends' }] },
    { id: 'ok', label: 'All good', rule: 'Every check passed', tone: 'ok', test: is('sent', 'quiet'), steps: [{ kind: 'write', title: short(w.deliverable), sub: 'Every number traced' }, { kind: 'deliver', title: short(w.sendsTo), sub: w.approval ? 'After approval' : 'Sends automatically' }] },
  ]
}

/* ---------- schedule: when does it run next, in plain words ---------- */
export const NOW = new Date(2026, 11, 7, 10, 30) // Mon Dec 7 2026, 10:30
const at = (d: Date, h: number, m: number) => { const x = new Date(d); x.setHours(h, m, 0, 0); return x }
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400000)
function nthBusinessDay(y: number, mo: number, n: number) {
  let d = new Date(y, mo, 1), c = 0
  for (;;) {
    const wd = d.getDay()
    const holiday = mo === 0 && d.getDate() === 1
    if (wd !== 0 && wd !== 6 && !holiday) c++
    if (c === n) return d
    d = addDays(d, 1)
  }
}
export function nextRun(cadence: string): { when: Date | null; label: string; exact: string } {
  const c = cadence.toLowerCase()
  const tm = c.match(/(\d{1,2}):(\d{2})/)
  const h = tm ? +tm[1] : 7, m = tm ? +tm[2] : 0
  let d: Date | null = null
  if (/daily|every day|every morning/.test(c)) { d = at(NOW, h, m); if (d <= NOW) d = addDays(d, 1) }
  else if (/monday|weekly/.test(c)) { d = at(addDays(NOW, ((8 - NOW.getDay()) % 7) || 7), h, m) }
  else if (/friday/.test(c)) { d = at(addDays(NOW, (5 - NOW.getDay() + 7) % 7 || 7), tm ? h : 8, m) }
  else if (/quarter/.test(c)) { d = at(nthBusinessDay(2027, 0, 5), 9, 0) }
  else if (/month|business day|statement cycle|cycle closes|lock/.test(c)) { const n = +(c.match(/(\d)(st|nd|rd|th) business day/)?.[1] ?? 1); d = at(nthBusinessDay(2027, 0, n), tm ? h : 9, m) }
  if (!d) return { when: null, label: 'When triggered', exact: cadence }
  const mins = Math.round((d.getTime() - NOW.getTime()) / 60000)
  const label = mins < 60 * 24 ? `in ${Math.floor(mins / 60)}h ${mins % 60}m` : mins < 60 * 24 * 7 ? `in ${Math.round(mins / 1440)} days` : `in ${Math.round(mins / 10080)} weeks`
  const exact = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) + ' · ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  return { when: d, label, exact }
}

/** One plain line: what this run will send, to whom, and how much will need a person. */
export function willSend(p: Project, w: WorkflowDef): string {
  const es = entitiesFor(p, w)
  const n = w.n, alert = es.filter((e) => e.status === 'alert').length, held = es.filter((e) => e.status === 'review' || e.status === 'flag').length
  const noun = w.onePer.split(',')[0]
  const pl = n === 1 ? noun : noun.endsWith('y') ? noun.slice(0, -1) + 'ies' : noun + 's'
  const alertOnly = /slack|alert|list/i.test(w.deliverable) && !/pdf|deck|brief|report|statement/i.test(w.deliverable)
  if (alertOnly) return `Checks all ${n} ${pl}; pings ${short(w.sendsTo).toLowerCase()} only for the ~${alert || held} off track`
  return `${n} × ${short(w.deliverable).toLowerCase()} to ${short(w.sendsTo).toLowerCase()}` + (alert ? ` · ~${alert} alerts` : '') + (held ? ` · ~${held} held for you` : '')
}
