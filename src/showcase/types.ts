/* ICP showcase: fictional projects that run one workflow per client/partner,
   with lineage on every number. Data is generated deterministically from a seed
   so every reload (and every "rerun") shows the same values. */

export type Fmt = 'usd' | 'usdK' | 'usd2' | 'pct1' | 'pct2' | 'int' | 'x' | 'num1' | 'days' | 'text'
export type Status = 'sent' | 'review' | 'alert' | 'flag' | 'quiet'

export interface Trace {
  table: string
  column: string
  /** the governed expression that produced the value */
  expr: string
  filter?: string
  /** definition this metric follows (e.g. a contract clause or measure spec) */
  def?: string
}

export interface Col {
  key: string
  label: string
  fmt: Fmt
  trace: Trace
}

export interface Source {
  name: string
  table: string
  fields: string[]
  rows: string
}

export interface CheckResult {
  result: 'pass' | 'warn' | 'fail'
  detail: string
}

export interface Check {
  name: string
  rule: string
  /** where the rule comes from: contract clause, published rule, measure spec */
  cite: string
  test: (e: Entity) => CheckResult
}

export interface BridgeStep {
  label: string
  value: number
  type: 'total' | 'up' | 'down'
  rule: string
  rows: number
}

export interface Entity {
  id: string
  name: string
  meta: string
  owner: string
  v: Record<string, number>
  status: Status
  note: string
}

export interface RowOut {
  v: Record<string, number>
  status: Status
  note: string
  meta?: string
}

export type StepKind = 'alert' | 'hold' | 'approve' | 'write' | 'deliver' | 'escalate' | 'log' | 'fix'
export interface BranchStep {
  kind: StepKind
  title: string
  sub: string
}
/** One path out of the Decide step. Every entity that passes `test` takes this path. */
export interface Branch {
  id: string
  label: string
  rule: string
  tone: 'red' | 'amber' | 'ok' | 'gravity'
  test: (e: Entity) => boolean
  steps: BranchStep[]
}

export interface WorkflowDef {
  id: string
  name: string
  kind: 'common' | 'signature'
  distinct?: boolean
  summary: string
  cadence: string
  trigger: string
  onePer: string
  sendsTo: string
  alertIf: string
  deliverable: string
  approval: boolean
  n: number
  /** optional per-workflow entity names (campaigns, cohorts, programs) */
  names?: string[]
  sources: Source[]
  checks: Check[]
  cols: Col[]
  row: (i: number, r: () => number, name: string) => RowOut
  /** text with [[key]] tokens that render as traceable numbers */
  narrative: (e: Entity) => string[]
  bridge?: (e: Entity) => BridgeStep[]
  /** explicit decision paths; when absent, defaults are derived from statuses */
  branches?: Branch[]
  bridgeTitle?: string
  bridgeUnit?: Fmt
}

export interface Project {
  id: string
  name: string
  segment: string
  icp: string
  color: string
  warehouse: 'BigQuery' | 'Snowflake' | 'Databricks'
  description: string
  entityNoun: string
  names: string[]
  owners: string[]
  workflows: WorkflowDef[]
}
