import { entitiesFor, fmtv } from './engine'
import type { Col, Project, WorkflowDef } from './types'

const isLive = (w: WorkflowDef) => w.kind === 'common'
const SUMMED = new Set(['usd', 'usdK', 'usd2', 'int'])
/** Money or count columns that are per-unit rates, where a total would mean nothing. */
const AVERAGED = /\bCPA\b|PMPM|score|percentile|^peers$|median|fee/i

/** Status counts and check results for one workflow, from the same rows its pages show. */
export function workflowStats(p: Project, w: WorkflowDef) {
  const es = entitiesFor(p, w)
  const count = (s: string) => es.filter((e) => e.status === s).length
  let pass = 0, total = 0
  for (const c of w.checks) for (const e of es) { total++; if (c.test(e).result === 'pass') pass++ }
  return { n: es.length, sent: count('sent'), alerts: count('alert'), waiting: count('review') + count('flag'), quiet: count('quiet'), pass, total }
}

/** One project-level metric per column: money and counts are totalled, rates and ratios averaged. */
export function colMetric(p: Project, w: WorkflowDef, c: Col) {
  const vals = entitiesFor(p, w).map((e) => e.v[c.key]).filter((v) => Number.isFinite(v))
  if (!vals.length || c.fmt === 'text') return null
  const sum = vals.reduce((a, b) => a + b, 0)
  const summed = SUMMED.has(c.fmt) && !AVERAGED.test(c.label)
  return { value: fmtv(summed ? sum : sum / vals.length, c.fmt), how: summed ? 'Total' : 'Average', over: vals.length }
}

/** The four "At a glance" numbers for a proposed project, across its running workflows. */
export function projectGlance(p: Project) {
  const live = p.workflows.filter(isLive)
  const t = { sends: 0, alerts: 0, waiting: 0, pass: 0, total: 0 }
  for (const w of live) {
    const s = workflowStats(p, w)
    t.sends += s.n; t.alerts += s.alerts; t.waiting += s.waiting; t.pass += s.pass; t.total += s.total
  }
  return { ...t, running: live.length, passRate: t.total ? (100 * t.pass) / t.total : 100 }
}
