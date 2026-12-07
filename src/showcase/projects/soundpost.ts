import { between, bridgeFrom, round } from '../engine'
import type { Check, Project } from '../types'

const B = (r: () => number, lo: number, hi: number, d = 0) => round(between(r, lo, hi), d)
const C = (name: string, rule: string, cite: string, test: Check['test']): Check => ({ name, rule, cite, test })
const LABELS = ['Low Tide Records', 'Paper Moon Music', 'Glasshouse Recordings', 'Night Bus Audio', 'Saltwater Sound', 'Concrete Bloom', 'Copper Wire Records', 'Halfway House Music', 'Velvet Static', 'Moth & Lantern', 'Northern Lights Label', 'Blue Hour Records', 'Riverbed Audio', 'Sugar Shack Sounds', 'Analog Heart', 'Fever Dream Records', 'Kite String Music', 'Lighthouse Collective', 'Stray Cat Records', 'Ghost Orchard', 'Polaroid Pop', 'Rust Belt Records', 'Midnight Bakery', 'Sunroom Sessions', 'Iron Lung Music', 'Cassette Kids', 'Driftless Records', 'Neon Prairie', 'Starling Audio', 'Basement Tapes Co', 'Wildflower Records', 'Echo Canyon', 'Silver Screen Sound', 'Vinyl Lantern', 'Cloud Nine Records', 'Firefly Audio', 'Gravel Road Music', 'Heatwave Records', 'Indie Orbit', 'Juniper Sound', 'Kaleidoscope Music', 'Loose Thread Records', 'Mango Tree Audio', 'Nocturne Label', 'Open Window Music', 'Prism Records', 'Quiet Storm Audio', 'Red Brick Records', 'Seventh Wave', 'Tin Roof Music']

export const soundpost: Project = {
  id: 'soundpost',
  name: 'Soundpost Distribution',
  segment: '2 · Partner marketplace (distributor)',
  icp: 'A music distributor with 6,000 labels and artists; a 5-person analytics team answers royalty questions all quarter.',
  color: '#be185d',
  warehouse: 'Snowflake',
  description: 'Digital music distributor paying 6,000 labels from store statements across 40+ streaming and download services.',
  entityNoun: 'labels',
  names: LABELS,
  owners: ['Ava R. (Label mgr)', 'Ben T. (Label mgr)', 'Chloe N. (Label mgr)', 'Diego P. (Label mgr)'],
  workflows: [
    {
      id: 'label-report',
      name: 'Quarterly label performance report',
      kind: 'common',
      summary: 'Each label gets a quarterly report on streams, revenue by store and territory, and its top tracks.',
      cadence: 'Quarterly, after all store statements arrive',
      trigger: 'Last store statement for the quarter lands',
      onePer: 'label',
      sendsTo: 'Label manager for review (top 50), then the label',
      alertIf: 'n/a: calendar report',
      deliverable: '10-page PDF report',
      approval: true,
      n: 50,
      sources: [
        { name: 'store_lines', table: 'SOUNDPOST.ROYALTY.FCT_STORE_LINES', fields: ['store', 'territory', 'isrc', 'label_id', 'units', 'gross_revenue', 'currency', 'period'], rows: '3.4B' },
        { name: 'catalog', table: 'SOUNDPOST.CATALOG.DIM_TRACKS', fields: ['isrc', 'label_id', 'title', 'release_date'], rows: '2.9M' },
      ],
      checks: [C('All stores reported', 'Statements loaded for every store with activity', 'Ingestion checklist', () => ({ result: 'pass', detail: '43 of 43 stores' }))],
      cols: [
        { key: 'streams', label: 'Streams', fmt: 'int', trace: { table: 'FCT_STORE_LINES', column: 'units', expr: 'SUM(units)', filter: "period = '2026-Q3' AND usage_type = 'stream'" } },
        { key: 'rev', label: 'Gross revenue', fmt: 'usd', trace: { table: 'FCT_STORE_LINES', column: 'gross_revenue', expr: 'SUM(gross_revenue × fx_rate)' } },
        { key: 'top', label: 'Top store share', fmt: 'pct1', trace: { table: 'FCT_STORE_LINES', column: 'gross_revenue', expr: 'MAX(store revenue) / total' } },
        { key: 'qoq', label: 'Revenue QoQ', fmt: 'pct1', trace: { table: 'derived', column: 'qoq', expr: '(Q3 − Q2) / Q2' } },
      ],
      row: (i, r) => {
        const streams = B(r, 180000, 42000000)
        const v = { streams, rev: round(streams * between(r, 0.0028, 0.0046)), top: B(r, 38, 71, 1), qoq: B(r, -18, 34, 1) }
        return i < 10 ? { v, status: 'review', note: 'Top-50 label: manager reviewing' } : { v, status: 'sent', note: 'Report delivered to label portal and email' }
      },
      narrative: () => ['This quarter your catalog earned [[streams]] streams and [[rev]] gross ([[qoq]] vs last quarter). One store accounted for [[top]] of revenue.'],
    },
    {
      id: 'payout',
      name: 'Payout statement that explains every cent',
      kind: 'signature',
      summary: 'Each label’s payout, rebuilt line by line from store statements: units × rate, FX, fee, recoupment and tax, tied to what stores paid us.',
      cadence: 'Monthly statement cycle',
      trigger: 'Statement cycle closes',
      onePer: 'label',
      sendsTo: 'Finance for sign-off, then the label',
      alertIf: 'Totals do not tie to store statements within $0.01, or a rate is outside its usual range',
      deliverable: 'Statement (PDF + line-level CSV)',
      approval: true,
      n: 50,
      sources: [
        { name: 'store_lines', table: 'SOUNDPOST.ROYALTY.FCT_STORE_LINES', fields: ['store', 'territory', 'isrc', 'units', 'gross_revenue', 'currency', 'period', 'statement_id'], rows: '3.4B' },
        { name: 'store_statements', table: 'SOUNDPOST.ROYALTY.FCT_STORE_STATEMENTS', fields: ['statement_id', 'store', 'total_paid', 'currency'], rows: '18K' },
        { name: 'fx', table: 'SOUNDPOST.REF.FX_MONTH_END', fields: ['month', 'ccy', 'usd_rate'], rows: '4,100' },
        { name: 'deals', table: 'SOUNDPOST.CONTRACTS.DIM_LABEL_DEALS', fields: ['label_id', 'dist_fee_pct', 'advance_balance', 'withholding_pct'], rows: '6,000' },
      ],
      checks: [
        C('Ties to store statements', 'Σ label lines = Σ store statement totals ± $0.01', 'Finance close checklist FC-1', (e) => (e.v.tie === 0 ? { result: 'pass', detail: 'Tied to the cent' } : { result: 'fail', detail: `Off by $${e.v.tie.toFixed(2)}: statement held` })),
        C('Per-stream rates in range', 'Effective rate within the store’s 3-month band', 'Rate anomaly rule RA-3', (e) => (e.v.rateflag ? { result: 'warn', detail: 'One store paid 41% below its band' } : { result: 'pass', detail: 'All stores in band' })),
        C('Deal terms applied', 'Fee, recoupment and withholding from the signed deal', 'Distribution agreement §4–6', () => ({ result: 'pass', detail: 'Deal v3 (signed 2025-02-11)' })),
      ],
      cols: [
        { key: 'gross', label: 'Gross (USD)', fmt: 'usd2', trace: { table: 'FCT_STORE_LINES', column: 'gross_revenue', expr: 'SUM(gross_revenue × usd_rate)', filter: 'statement cycle 2026-11' } },
        { key: 'fee', label: 'Distribution fee', fmt: 'usd2', trace: { table: 'DIM_LABEL_DEALS', column: 'dist_fee_pct', expr: 'gross × dist_fee_pct', def: 'Agreement §4' } },
        { key: 'recoup', label: 'Advance recouped', fmt: 'usd2', trace: { table: 'DIM_LABEL_DEALS', column: 'advance_balance', expr: 'MIN(advance_balance, net × 50%)', def: 'Agreement §5' } },
        { key: 'net', label: 'Net payout', fmt: 'usd2', trace: { table: 'derived', column: 'net_payout', expr: 'gross − fee − recoup − withholding' } },
      ],
      row: (_i, r) => {
        const gross = B(r, 1800, 240000, 2)
        const fee = round(gross * 0.15, 2)
        const recoup = r() < 0.3 ? round((gross - fee) * between(r, 0.1, 0.5), 2) : 0
        const wh = r() < 0.2 ? round((gross - fee - recoup) * 0.3, 2) : 0
        const tie = r() < 0.06 ? B(r, 0.4, 212, 2) : 0
        const rateflag = r() < 0.1 ? 1 : 0
        const v = { gross, fee, recoup, wh, tie, rateflag, net: round(gross - fee - recoup - wh, 2) }
        if (tie) return { v, status: 'flag', note: `Off by $${tie.toFixed(2)} vs store statements: held until finance resolves` }
        if (rateflag) return { v, status: 'review', note: 'One store paid well below its usual rate: finance to confirm before sending' }
        return { v, status: 'sent', note: 'Tied to the cent and sent' }
      },
      narrative: () => ['Stores reported [[gross]] for your catalog this cycle. After the [[fee]] distribution fee and [[recoup]] recouped against your advance, your payout is [[net]]. Every line below links back to the store statement it came from.'],
      bridgeTitle: 'From store revenue to your payout',
      bridgeUnit: 'usd2',
      bridge: (e) => bridgeFrom(['Gross store revenue (USD)', e.v.gross, 'FCT_STORE_LINES × FX_MONTH_END', 1840221], [
        ['Distribution fee (15%)', -e.v.fee, 'DIM_LABEL_DEALS.dist_fee_pct (§4)', 1],
        ['Advance recouped', -e.v.recoup, 'DIM_LABEL_DEALS.advance_balance (§5)', 1],
        ['Withholding tax', -e.v.wh, 'Treaty rate on file (§6)', 1],
      ], 'Net payout', 'Paid on the 25th'),
    },
    {
      id: 'label-health',
      name: 'Label health alert',
      kind: 'common',
      summary: 'Label managers hear about labels slipping: falling streams, long gaps since a release, or repeated payout questions.',
      cadence: 'Weekly, Monday',
      trigger: 'Weekly schedule',
      onePer: 'label, rolled up per manager',
      sendsTo: 'Label manager in Slack',
      alertIf: 'Streams down 25%+ over 8 weeks or 3+ payout tickets in 30 days',
      deliverable: 'Slack list',
      approval: false,
      n: 50,
      sources: [
        { name: 'daily_streams', table: 'SOUNDPOST.TRENDS.FCT_DAILY_STREAMS', fields: ['label_id', 'date', 'streams'], rows: '220M' },
        { name: 'tickets', table: 'SOUNDPOST.SUPPORT.FCT_TICKETS', fields: ['label_id', 'topic', 'created_at'], rows: '310K' },
      ],
      checks: [C('Slipping', 'Streams trend > −25% and tickets < 3', 'Label success playbook', (e) => (e.v.trend > -25 && e.v.tickets < 3 ? { result: 'pass', detail: 'Healthy' } : { result: 'fail', detail: 'Needs a call' }))],
      cols: [
        { key: 'trend', label: 'Streams, 8 wk', fmt: 'pct1', trace: { table: 'FCT_DAILY_STREAMS', column: 'streams', expr: 'last 8 wks vs prior 8 wks' } },
        { key: 'gap', label: 'Days since release', fmt: 'days', trace: { table: 'DIM_TRACKS', column: 'release_date', expr: 'today − MAX(release_date)' } },
        { key: 'tickets', label: 'Payout tickets (30d)', fmt: 'int', trace: { table: 'FCT_TICKETS', column: 'topic', expr: "COUNT(*) WHERE topic = 'payout'" } },
      ],
      row: (_i, r) => {
        const trend = B(r, -32, 30, 1), tickets = r() < 0.1 ? 3 + Math.floor(r() * 4) : Math.floor(r() * 3)
        const v = { trend, tickets, gap: B(r, 4, 260) }
        return trend <= -25 || tickets >= 3 ? { v, status: 'alert', note: tickets >= 3 ? `${tickets} payout tickets this month` : `Streams ${trend}% over 8 weeks` } : { v, status: 'quiet', note: 'Healthy' }
      },
      narrative: () => ['Streams moved [[trend]] over eight weeks, the last release was [[gap]] ago, and the label filed [[tickets]] payout tickets this month.'],
    },
  ],
}
