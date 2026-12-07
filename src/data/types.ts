/* Shared shapes for the four fictional Orion demo companies. */

export type Row = Record<string, string | number | null>
export interface Series {
  key: string
  label: string
  color: string
  dashed?: boolean
}
export interface Marker {
  x: string
  label: string
  /** Story hotspot this marker opens when Gravity is on. */
  hotspot?: string
}

export type Chart =
  | { kind: 'stackedBarLine'; data: Row[]; x: string; bars: Series[]; line?: Series; yFmt?: Fmt; yLabel?: string; marker?: Marker; grouped?: boolean; labels?: boolean }
  | { kind: 'line'; data: Row[]; x: string; lines: Series[]; yFmt?: Fmt; yDomain?: [number, number]; yLabel?: string; xLabel?: string; marker?: Marker; ref?: { y: number; label: string } }
  | { kind: 'hbarGroup'; data: Row[]; y: string; bars: Series[]; xFmt?: Fmt; xLabel?: string; xMax?: number }
  | { kind: 'formMatrix'; rows: string[]; cols: { title: string; values: (number | null)[]; note?: string }[]; highlightRow: number }
  | { kind: 'stackedPct'; data: Row[]; x: string; bars: Series[]; capAfter?: string; capLabel?: string; horizontal?: boolean }
  | { kind: 'heatmap'; rows: string[]; cols: string[]; values: number[][]; min: number; max: number; marker?: Marker }
  | { kind: 'box'; rows: { label: string; min: number; q1: number; med: number; q3: number; max: number; outliers: number[]; promised: number }[]; xMax: number; xLabel: string }
  | { kind: 'control'; data: Row[]; x: string; y: string; center: number; ucl: number; lcl: number; yDomain: [number, number]; marker?: Marker }
  | { kind: 'waterfall'; steps: { label: string; value: number; type: 'total' | 'up' | 'down' }[]; unit: string }
  | { kind: 'dumbbell'; rows: { label: string; before: number; after: number }[]; xMax: number; xLabel: string }
  | { kind: 'ciBar'; bars: { label: string; value: number; lo: number; hi: number; n: number; color: string }[]; yMax: number }
  | { kind: 'areaStack'; data: Row[]; x: string; areas: Series[]; yFmt?: Fmt; yLabel?: string; marker?: Marker }
  | { kind: 'bars'; data: { label: string; value: number; sub?: string; color: string }[]; fmt: Fmt; horizontal?: boolean; max?: number }
  | { kind: 'marginGap'; data: Row[]; x: string; now: string; prior: string; marker?: Marker; yDomain: [number, number] }
  | { kind: 'gapGrid'; rowLabels: string[]; colLabels: string[]; cells: { pts: number; n: string; muted?: boolean }[][] }

export type Fmt = 'usd2' | 'usd' | 'usdK' | 'usdM' | 'pct' | 'pct1' | 'int' | 'num1' | 'num2' | 'days' | 'hrs'

export interface Why {
  /** Plain-English meaning */
  meaning: string
  /** Governed formula */
  formula: string
  /** Where the number comes from */
  source: string
  /** The classic misread Gravity warns about */
  misread?: string
}

export interface Kpi {
  label: string
  value: string
  sub: string
  /** visual emphasis: accent (brand bar), warn (amber), bad (red) */
  tone?: 'accent' | 'warn' | 'bad' | 'plain'
  why?: Why
}

/** An alternate way of viewing a chart. Non-governed views fire a trap. */
export interface ChartView {
  id: string
  label: string
  chart: Chart
  trap?: string
}

export interface ChartCard {
  id: string
  title: string
  chart: Chart
  /** One-line takeaway shown under the card */
  insight?: string
  /** 2 = full width on desktop */
  span?: 1 | 2
  views?: ChartView[]
  hotspot?: string
}

export interface Tab {
  id: string
  label: string
  heading: string
  intro: string
  kpis: Kpi[]
  /** short notes under the KPI row (one per column group) */
  notes?: string[]
  charts: ChartCard[]
  /** optional extra section heading before the charts */
  section?: { heading: string; intro: string }
}

export interface Filter {
  label: string
  options: string[]
}

export type Slide =
  | { kind: 'title'; tag: string; title: string; subtitle: string; snapshot: string; body: string }
  | { kind: 'chart'; tag: string; title: string; chartTitle: string; chart: Chart; note?: string; means: string; next: string }
  | { kind: 'table'; tag: string; title: string; cols: string[]; rows: { action: string; why: string; cells: string[] }[]; footer: string }

export interface ChatStep {
  label: string
  code?: string
  error?: string
}
export interface ChatScript {
  id: string
  title: string
  prompt: string
  seconds: number
  steps: ChatStep[]
  /** paragraphs; **bold** supported */
  answer: string[]
  chart?: { title: string; chart: Chart }
  metricId?: string
}

export interface Metric {
  id: string
  name: string
  value: string
  definition: string
  fresh: string
  kind: 'catalog' | 'custom'
}

export interface ContextDoc {
  title: string
  intro: string
  metrics: [string, string, string][]
  sections: { heading: string; paras: string[] }[]
  owners: string
}

export interface Lineage {
  queries: string[]
  tables: { name: string; rows: string }[]
  steps: string[]
  outputs: string[]
}

export interface Hotspot {
  id: string
  title: string
  when: string
  body: string
  evidence: string[]
  chatId?: string
}

export interface Trap {
  id: string
  title: string
  body: string
  fix: string
}

export interface Theme {
  accent: string
  accent2: string
  ink: string
  tint: string
  display: string
  header: 'halftone' | 'circles' | 'hazard' | 'plain'
  tabStyle: 'pill' | 'segment' | 'underline'
}

export interface Company {
  id: string
  name: string
  project: string
  description: string
  domain: string
  theme: Theme
  dashboard: {
    title: string
    viewerTitle: string
    kicker: string
    subtitle: string
    subtitleLead?: string
    filters: Filter[]
    tabs: Tab[]
    footer: string
  }
  report: { title: string; slides: Slide[] }
  chips: { label: string; chatId: string }[]
  chats: ChatScript[]
  metrics: Metric[]
  context: ContextDoc
  lineage: Lineage
  workflow: { name: string; status: 'Done' | 'Not run yet'; ran: string; trigger: string }
  hotspots: Hotspot[]
  traps: Trap[]
  rooms: string[]
}
