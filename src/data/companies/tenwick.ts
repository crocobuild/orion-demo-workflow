import type { Company, Row } from '../types'
import { rng } from '../../lib/rng'
import { weekLabel } from '../../lib/format'

const C = {
  pink: '#d81b72',
  purple: '#5b34e0',
  teal: '#14868f',
  green: '#2fa05a',
  gray: '#6c6c7c',
  orange: '#e89a1e',
  lgray: '#a9a9b9',
}

/* ---------- Sourced pipeline vs plan, monthly (USD) ---------- */
const MONTHS = ['Dec 25', 'Jan 26', 'Feb 26', 'Mar 26', 'Apr 26', 'May 26', 'Jun 26', 'Jul 26', 'Aug 26', 'Sep 26', 'Oct 26', 'Nov 26']
const TOTALS = [10.5, 7.6, 6.3, 7.9, 7.4, 7.6, 8.1, 6.9, 7.4, 5.9, 7.9, 6.8]
const PLAN = [8.6, 6.9, 6.2, 7.5, 7.2, 7.0, 7.2, 6.9, 6.8, 6.2, 7.7, 8.2]
const SHARES: [string, number][] = [
  ['nonbrand', 0.3],
  ['organic', 0.16],
  ['brand', 0.15],
  ['liads', 0.13],
  ['live', 0.06],
  ['other', 0.2],
]
const r1 = rng(11)
const pipeline: Row[] = MONTHS.map((m, i) => {
  const row: Row = { m, plan: PLAN[i] * 1e6 }
  const lgf = i >= 10 ? (i === 10 ? 0.05 : 0.14) : 0
  let left = TOTALS[i] - lgf
  SHARES.forEach(([k, s], j) => {
    const v = j === SHARES.length - 1 ? left : TOTALS[i] * s * (0.88 + r1() * 0.24)
    row[k] = Math.round(v * 1e6)
    left -= v
  })
  row.lgf = Math.round(lgf * 1e6)
  return row
})

/* ---------- Weekly leads, LGF vs other forms ---------- */
const OTHER = [1090, 1100, 1010, 1080, 1080, 970, 860, 810, 870, 940, 940, 880, 830, 930, 1120, 1190, 1000, 1040, 1050, 970, 890, 330, 1040, 1010, 980, 960]
const LGF = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 490, 600, 550, 540, 540, 190, 520, 560, 550, 590]
const weeklyLeads: Row[] = OTHER.map((o, i) => ({ w: weekLabel(i), other: o, lgf: LGF[i] }))
// Platform-reported conversions run 20 to 50% above CRM (trap view)
const r2 = rng(5)
const weeklyPlatform: Row[] = weeklyLeads.map((r) => ({
  w: r.w,
  other: Math.round((r.other as number) * (1.18 + r2() * 0.1)),
  lgf: Math.round((r.lgf as number) * (1.42 + r2() * 0.1)),
}))

/* ---------- Brand impression share ---------- */
const brand: Row[] = Array.from({ length: 26 }, (_, i) => {
  const w = weekLabel(i + 1)
  const own = i < 18 ? 95.5 + Math.sin(i) * 0.6 : i === 18 ? 89 : i === 19 ? 80 : 72.4 + Math.sin(i) * 0.5
  const pk = i < 19 ? null : i === 19 ? 35 : 63 - (i % 3) * 0.8
  return { w, own: +own.toFixed(1), pk }
})

const pipeTotal = (rows: Row[]) => rows

export const tenwick: Company = {
  id: 'tenwick',
  name: 'Tenwick',
  project: 'Tenwick Marketing',
  domain: 'Marketing',
  description:
    'Tenwick is a fictional HR software company. Explore leads, funnel conversion, SDR speed to lead, attribution and brand search to see why LinkedIn Lead Gen Forms lifted lead volume but not pipeline, and what a competitor bidding on the brand is costing.',
  theme: { accent: C.pink, accent2: C.purple, ink: '#17162b', tint: '#f5f3fe', display: 'Unbounded', header: 'halftone', tabStyle: 'pill' },
  rooms: ['General Question'],
  dashboard: {
    title: 'Tenwick Marketing Story',
    viewerTitle: 'Tenwick Marketing: LinkedIn Lead Gen Forms and Pipeline',
    kicker: 'Demand generation',
    subtitleLead: 'Since the LGF launch',
    subtitle: 'Pipeline vs. prorated plan, W-shaped.',
    filters: [
      { label: 'Date range', options: ['All dates', 'Last 12 weeks', 'Last 8 weeks'] },
      { label: 'Channel', options: ['All', 'LinkedIn Lead Gen Forms', 'LinkedIn Ads', 'Paid Search - Brand', 'Paid Search - Non-brand', 'Organic & Direct', 'Tenwick Live'] },
    ],
    footer: 'Tenwick marketing data. W-shaped attribution is the system of record. All data is fictional.',
    tabs: [
      {
        id: 'overview',
        label: 'Overview',
        heading: 'Overview',
        intro: 'Since the LinkedIn Lead Gen Forms (LGF) launch. Pipeline vs. prorated plan, W-shaped. Filters apply to all charts.',
        kpis: [
          {
            label: 'Sourced Pipeline vs. Plan',
            value: '85.3%',
            sub: 'of plan to date',
            why: {
              meaning: 'How much opportunity value marketing created since the LGF launch, against what the plan expected for the same days.',
              formula: 'W-shaped credited pipeline ÷ prorated planned pipeline (each month spread evenly by day).',
              source: 'fct_attribution (model = w_shaped) and fct_marketing_budget.planned_pipeline_usd',
              misread: 'Above 100% means ahead of plan. Summing all attribution models double counts: filter to one model first.',
            },
          },
          {
            label: 'Leads',
            value: '15,323',
            sub: 'since the launch',
            tone: 'accent',
            why: {
              meaning: 'Unique people who filled any Tenwick form since the launch.',
              formula: 'Count of dim_leads where is_duplicate = false, created since the LGF launch date.',
              source: 'dim_leads (CRM), not the ad platforms',
              misread: 'The Metrics page shows 15,397 because it was cached on a later run. Platform-reported conversions run 20 to 50% higher than CRM leads.',
            },
          },
          {
            label: 'Paid CPL',
            value: '$189.72',
            sub: 'per paid lead',
            why: {
              meaning: 'What one lead from paid media costs.',
              formula: 'Paid media spend ÷ CRM leads with a paid original source.',
              source: 'fct_ad_spend_daily.spend_usd ÷ dim_leads.is_paid_source',
              misread: 'The LGF brief targeted CPL under $100. Blended CPL (all spend ÷ all leads) is lower and must be labelled as blended.',
            },
          },
          {
            label: 'Median Speed to Lead',
            value: '29.4',
            sub: 'hours to first touch',
            why: {
              meaning: 'How long a qualified lead waits before an SDR first contacts them.',
              formula: 'Median of first_touch_hours (mql_at → first_sdr_touch_at), MQLs already touched.',
              source: 'dim_leads, routed through the SDR round robin',
              misread: 'This tile and the metric (27h) came from different runs. Before launch the median was 5.5h, so this is a 5x slowdown, not an improvement.',
            },
          },
        ],
        notes: ['Since launch, sourced pipeline is below plan in the latest complete month, after mostly running ahead of plan before.'],
        charts: [
          {
            id: 'pipe',
            title: 'Sourced Pipeline vs. Plan by Month',
            span: 2,
            hotspot: 'lgf-launch',
            chart: {
              kind: 'stackedBarLine',
              data: pipeTotal(pipeline),
              x: 'm',
              yFmt: 'usdM',
              yLabel: 'Sourced pipeline',
              marker: { x: 'Sep 26', label: 'LGF launch', hotspot: 'lgf-launch' },
              bars: [
                { key: 'nonbrand', label: 'Paid Search - Non-brand', color: C.green },
                { key: 'organic', label: 'Organic & Direct', color: C.teal },
                { key: 'brand', label: 'Paid Search - Brand', color: C.gray },
                { key: 'liads', label: 'LinkedIn Ads', color: C.pink },
                { key: 'live', label: 'Tenwick Live', color: C.lgray },
                { key: 'other', label: 'Other', color: C.orange },
                { key: 'lgf', label: 'LinkedIn Lead Gen Forms', color: C.purple },
              ],
              line: { key: 'plan', label: 'Plan', color: '#17162b' },
            },
            insight:
              'Before launch there is no LGF row, so compare total averages. Before: 980 weekly leads from other forms only. Since launch: 926.7 other forms plus 517.7 LGF = 1,444.4. Increase of 464.4 (about 47%).',
          },
          {
            id: 'weekly',
            title: 'Weekly Leads, LGF vs. Other Forms',
            span: 2,
            chart: {
              kind: 'stackedBarLine',
              data: weeklyLeads,
              x: 'w',
              yFmt: 'int',
              yLabel: 'Leads per week',
              marker: { x: weekLabel(16), label: 'LGF launch', hotspot: 'lgf-launch' },
              bars: [
                { key: 'other', label: 'Other forms', color: C.purple },
                { key: 'lgf', label: 'LGF', color: C.pink },
              ],
            },
            views: [
              { id: 'crm', label: 'CRM leads', chart: { kind: 'stackedBarLine', data: weeklyLeads, x: 'w', yFmt: 'int', yLabel: 'Leads per week', marker: { x: weekLabel(16), label: 'LGF launch', hotspot: 'lgf-launch' }, bars: [{ key: 'other', label: 'Other forms', color: C.purple }, { key: 'lgf', label: 'LGF', color: C.pink }] } },
              { id: 'platform', label: 'Platform conversions', trap: 'platform-conv', chart: { kind: 'stackedBarLine', data: weeklyPlatform, x: 'w', yFmt: 'int', yLabel: 'Platform-reported conversions', marker: { x: weekLabel(16), label: 'LGF launch' }, bars: [{ key: 'other', label: 'Other forms', color: C.purple }, { key: 'lgf', label: 'LGF', color: C.pink }] } },
            ],
            insight: 'Average weekly leads rose from 980 before launch to 1,444.4 since, with LGF forms adding 517.7 a week. The Oct 18 dip is the WEB-412 redirect incident.',
          },
        ],
      },
      {
        id: 'funnel',
        label: 'Funnel & Speed to Lead',
        heading: 'Funnel & Speed to Lead',
        intro: 'Since the LGF launch. Recent creation months are maturing. Filters apply to all charts.',
        kpis: [
          {
            label: 'LGF Share of Leads',
            value: '35.5%',
            sub: 'of all leads',
            tone: 'accent',
            why: {
              meaning: 'How much of the new lead flow comes from LinkedIn Lead Gen Forms.',
              formula: "Leads with form_type = 'lgf_linkedin' ÷ all leads, since launch.",
              source: 'dim_leads.form_type',
              misread: 'Some LGF leads sync without UTMs and show original source "offline". They are still LGF: count by form_type, not source.',
            },
          },
          {
            label: 'MQL-to-SQL Rate',
            value: '32.6%',
            sub: 'of MQLs become SQLs',
            why: {
              meaning: 'Share of marketing-qualified leads that sales accepts as real opportunities in the making.',
              formula: 'SQLs ÷ MQLs within a 90-day window, by lead creation month.',
              source: 'dim_leads, RevOps MQL rule (200+ employees and business email, or any demo request)',
              misread: 'The last three creation months are still maturing, so recent rates will rise. Do not compare them to mature months.',
            },
          },
          {
            label: 'MQLs per SDR',
            value: '195',
            sub: 'per SDR per month',
            tone: 'bad',
            why: {
              meaning: 'How many qualified leads each SDR has to work every month.',
              formula: 'MQLs routed in the month ÷ 8 SDRs.',
              source: 'dim_leads.routed_to_sdr and dim_sdrs.monthly_mql_capacity',
              misread: 'Capacity is 160. Above it, follow-up quality drops, and every LGF fill is flagged hot, so it jumps the queue.',
            },
          },
        ],
        notes: [
          'Demo request has the best MQL-to-SQL rate at 43.8%, and LinkedIn LGF ranks fourth of six at 13.2%.',
          'Only 65% of MQLs at 200 and over were touched within 24 hours, versus 96% at 120 to 159.',
        ],
        charts: [
          {
            id: 'formtype',
            title: 'Conversion Rate by Form Type',
            chart: {
              kind: 'formMatrix',
              rows: ['LinkedIn LGF', 'Content download', 'Demo request', 'Contact sales', 'Free tool', 'Webinar registration'],
              highlightRow: 0,
              cols: [
                { title: 'MQL rate', values: [9, 8, null, 9, 8, 35], note: 'MQL by definition' },
                { title: 'MQL to SQL', values: [13, 8, 44, 30, 12, 23] },
                { title: 'SQL to Opp', values: [35, 44, 38, 46, 38, 39] },
              ],
            },
          },
          {
            id: 'touch',
            title: 'Time to First Touch by SDR Load',
            hotspot: 'sdr-capacity',
            chart: {
              kind: 'stackedPct',
              x: 'load',
              capAfter: '120 to 159',
              capLabel: 'Capacity: 160 MQLs per SDR per month',
              data: [
                { load: 'Under 120', a: 1, b: 27, c: 70, d: 2, e: 0 },
                { load: '120 to 159', a: 1, b: 26, c: 69, d: 3, e: 1 },
                { load: '160 to 199', a: 0, b: 22, c: 75, d: 2, e: 1 },
                { load: '200 and over', a: 0, b: 6, c: 58, d: 25, e: 11 },
              ],
              bars: [
                { key: 'a', label: 'Under 1 hour', color: '#d9cdf3' },
                { key: 'b', label: '1 to 4 hours', color: '#ebb5d6' },
                { key: 'c', label: '4 to 24 hours', color: '#e383bb' },
                { key: 'd', label: '24 to 48 hours', color: '#dc4f97' },
                { key: 'e', label: 'Over 48 hours or not touched', color: '#c4135f' },
              ],
            },
          },
        ],
      },
      {
        id: 'attribution',
        label: 'Attribution & Brand',
        heading: 'Attribution & Brand',
        intro: 'Brand search on tenwick.com, complete weeks. W-shaped attribution except in the model comparison.',
        kpis: [
          {
            label: 'Brand Impression Share',
            value: '72.6%',
            sub: 'average weekly share',
            why: {
              meaning: 'How often our own ad shows when someone searches "Tenwick".',
              formula: 'Average of the weekly impression share on the tenwick.com row.',
              source: 'fct_auction_insights',
              misread: 'It fell from 95.9% when PeopleKiln started bidding on our brand. The brand campaign is capped at $27K a month and hits the cap most days.',
            },
          },
          {
            label: 'Brand CPC',
            value: '$5.60',
            sub: 'per brand click',
            why: {
              meaning: 'What we pay for each click on our own brand name.',
              formula: "Brand campaign spend ÷ clicks, keyword = 'tenwick'.",
              source: 'fct_ad_spend_daily',
              misread: 'Brand CPC rises when a competitor bids on your name: you are now in an auction you used to win by default.',
            },
          },
          {
            label: 'Tenwick Live Webinar Credit Share',
            value: '6.4%',
            sub: 'of W-shaped pipeline',
            tone: 'accent',
            why: {
              meaning: 'How much pipeline the monthly webinar series helps create.',
              formula: "Pipeline credited to program = 'Tenwick Live' ÷ all W-shaped pipeline.",
              source: 'fct_attribution (model = w_shaped)',
              misread: 'Under last-touch it gets only 1.1%, which is why the Q-planning draft proposes cutting it. W-shaped is the system of record for budget decisions.',
            },
          },
        ],
        notes: ['Tenwick.com impression share fell from 95.9% before PeopleKiln first appeared to 72.6% in the weeks since.'],
        charts: [
          {
            id: 'brand',
            title: 'Brand Search Impression Share vs. Competitor PeopleKiln, Weekly',
            span: 2,
            hotspot: 'peoplekiln',
            chart: {
              kind: 'line',
              data: brand,
              x: 'w',
              yFmt: 'pct',
              yDomain: [0, 100],
              yLabel: 'Percent',
              marker: { x: weekLabel(20), label: 'PeopleKiln appears', hotspot: 'peoplekiln' },
              lines: [
                { key: 'own', label: 'tenwick.com share', color: C.purple },
                { key: 'pk', label: 'PeopleKiln overlap', color: C.pink },
              ],
            },
            insight: 'Tenwick Live gets 6.4% of pipeline credit under W-shaped but only 1.1% under last-touch.',
          },
          {
            id: 'credit',
            title: 'Pipeline Credit Share by Program',
            span: 2,
            hotspot: 'tenwick-live',
            chart: {
              kind: 'hbarGroup',
              y: 'p',
              xFmt: 'pct',
              xMax: 40,
              xLabel: 'Share of credited pipeline within each model',
              data: [
                { p: 'Paid Search - Non-brand', w: 29, lt: 35 },
                { p: 'Organic & Direct', w: 23, lt: 25 },
                { p: 'Paid Search - Brand', w: 15, lt: 17 },
                { p: 'LinkedIn Ads', w: 10, lt: 7 },
                { p: 'Tenwick Live', w: 6, lt: 1 },
                { p: 'SDR Outreach', w: 3, lt: 10 },
                { p: 'Other', w: 13, lt: 4 },
              ],
              bars: [
                { key: 'w', label: 'W-shaped', color: C.purple },
                { key: 'lt', label: 'Last-touch', color: '#a9a9b9' },
              ],
            },
            views: [
              {
                id: 'both',
                label: 'Compare models',
                chart: {
                  kind: 'hbarGroup', y: 'p', xFmt: 'pct', xMax: 40, xLabel: 'Share of credited pipeline within each model',
                  data: [{ p: 'Paid Search - Non-brand', w: 29, lt: 35 }, { p: 'Organic & Direct', w: 23, lt: 25 }, { p: 'Paid Search - Brand', w: 15, lt: 17 }, { p: 'LinkedIn Ads', w: 10, lt: 7 }, { p: 'Tenwick Live', w: 6, lt: 1 }, { p: 'SDR Outreach', w: 3, lt: 10 }, { p: 'Other', w: 13, lt: 4 }],
                  bars: [{ key: 'w', label: 'W-shaped', color: C.purple }, { key: 'lt', label: 'Last-touch', color: '#a9a9b9' }],
                },
              },
              {
                id: 'lt',
                label: 'Last-touch only',
                trap: 'last-touch',
                chart: {
                  kind: 'hbarGroup', y: 'p', xFmt: 'pct', xMax: 40, xLabel: 'Share of pipeline, last-touch',
                  data: [{ p: 'Paid Search - Non-brand', lt: 35 }, { p: 'Organic & Direct', lt: 25 }, { p: 'Paid Search - Brand', lt: 17 }, { p: 'SDR Outreach', lt: 10 }, { p: 'LinkedIn Ads', lt: 7 }, { p: 'Other', lt: 4 }, { p: 'Tenwick Live', lt: 1 }],
                  bars: [{ key: 'lt', label: 'Last-touch', color: '#8e8ea0' }],
                },
              },
            ],
          },
        ],
      },
    ],
  },
  report: {
    title: 'Tenwick Lead Gen Forms Sync',
    slides: [
      {
        kind: 'title',
        tag: 'Monthly business review',
        title: 'Lead Gen Forms: What to Change',
        subtitle: 'LinkedIn Lead Gen Forms (LGF), since launch',
        snapshot: 'Point-in-time snapshot: data through Oct 20, 2026. The dashboard refreshes daily.',
        body: 'Since the LGF launch, leads rose but many convert poorly and follow-up slowed, so we will reroute weak LGF leads, retain Tenwick Live and raise the brand cap.',
      },
      {
        kind: 'chart',
        tag: 'Which leads fail',
        title: 'LGF trails other forms in every cell with 30 or more LGF MQLs, by 14 to 23 points',
        chartTitle: 'MQL-to-SQL gap in points, LGF minus other forms',
        chart: {
          kind: 'gapGrid',
          colLabels: ['200 to 999 employees', '1,000 plus employees'],
          rowLabels: ['Coordinator', 'Manager', 'Director', 'VP', 'C-level'],
          cells: [
            [{ pts: -23, n: 'LGF n 156' }, { pts: -38, n: 'LGF n 23' }],
            [{ pts: -15, n: 'LGF n 93' }, { pts: -15, n: 'LGF n 22' }],
            [{ pts: -14, n: 'LGF n 76' }, { pts: -13, n: 'LGF n 15' }],
            [{ pts: -19, n: 'LGF n 27' }, { pts: 0, n: 'LGF n 4, too few', muted: true }],
            [{ pts: -29, n: 'LGF n 10, small' }, { pts: 17, n: 'LGF n 6, too few', muted: true }],
          ],
        },
        note: 'Cell gap = LGF minus other forms in the same cell. Deeper magenta is a larger gap. Under 200 employees there are almost no LGF MQLs.',
        means: 'LGF managers convert at 13.9% versus 32.1% for managers on other forms. They trail by 15 points in both size bands, and coordinators at 200 to 999 employees trail by 23.',
        next: 'LGF is 16.0% of MQLs, so this volume pushes SDRs past capacity.',
      },
      {
        kind: 'chart',
        tag: 'What slow follow-up costs',
        title: 'MQL-to-SQL falls from 39.6% for MQLs touched the same day to 22.3% when touched after 48 hours',
        chartTitle: 'MQL-to-SQL rate by follow-up timing',
        chart: {
          kind: 'bars',
          fmt: 'pct1',
          max: 50,
          data: [
            { label: 'Same day (under 24 hrs)', sub: '1,324 MQLs', value: 39.6, color: C.purple },
            { label: 'Next day (24 to 48 hrs)', sub: '1,229 MQLs', value: 30.6, color: C.purple },
            { label: 'Late (over 48 hrs)', sub: '627 MQLs', value: 22.3, color: C.pink },
          ],
        },
        note: 'Untouched MQLs are not counted.',
        means: 'Late-touched MQLs produced about 219 fewer SQLs than the same day rate implies, roughly $2.6M of pipeline. This coincides with slow follow-up and does not prove cause.',
        next: 'Fixing routing and capacity is worth sizing.',
      },
      {
        kind: 'chart',
        tag: 'What each action is worth',
        title: 'Keeping the Tenwick Live webinar series protects the most pipeline, an estimated $1.01M',
        chartTitle: 'Estimated pipeline by action',
        chart: {
          kind: 'bars',
          horizontal: true,
          fmt: 'usdM',
          max: 1.25,
          data: [
            { label: 'Keep Tenwick Live', value: 1.01, color: C.purple },
            { label: 'Raise the brand cap', value: 0.42, color: C.purple },
            { label: 'Reroute weak LGF segment', value: 0.09, color: C.purple },
          ],
        },
        note: 'Tenwick Live: W-shaped credit since launch. Brand cap: brand pipeline drop since PeopleKiln appeared. Reroute: late-touch gap times pipeline per SQL, scaled to segment.',
        means: 'Tenwick Live is the largest estimate because W-shaped credits it $1.01M. Rerouting recovers 3.5% of the $2.6M late-touch gap, matching LGF managers’ share of MQLs.',
        next: 'The plan puts an owner and a target on each action.',
      },
      {
        kind: 'table',
        tag: 'Recommendations',
        title: 'Three changes protect an estimated $1.5M of pipeline, led by keeping Tenwick Live',
        cols: ['Action', 'Owner', 'KPI today', 'Target'],
        rows: [
          { action: 'Reroute weak LGF segment', why: 'Why: low LGF conversion, late touches, slides 2 and 3.', cells: ['Dev Shah', 'MQLs per SDR: 177', '160'] },
          { action: 'Retain Tenwick Live', why: 'Why: largest estimate, $1.01M, slide 4.', cells: ['Nadia Okafor', 'W-shaped credit share: 7.1%', 'No target yet'] },
          { action: 'Raise brand search cap', why: 'Why: brand pipeline fell since PeopleKiln, slide 4.', cells: ['Lena Fischer', 'Brand impression share: 72.9%', '96.0% (proposed target)'] },
        ],
        footer: 'Next review: these KPIs at the next monthly business review.',
      },
    ],
  },
  chips: [
    { label: 'Two new reports published recently', chatId: 'reports' },
    { label: 'Analyze LinkedIn lead-to-pipeline gap', chatId: 'lgf-gap' },
    { label: 'Quantify competitor brand bidding impact', chatId: 'brand-bid' },
  ],
  chats: [
    {
      id: 'speed',
      title: 'Speed to Lead Improvement Analysis',
      prompt: 'how did you reach 29.4 and what was improved in the last 3 months around speed to lead',
      seconds: 10,
      steps: [
        { label: "I'll retry the monthly speed-to-lead slice with corrected syntax, since the last attempt failed on a parse error.", code: 'med_x_n: sum, n_touched: sum | ratio(med_x_n, n_touched) by month(created_date) last 4 months | line', error: 'slicelang: offset 0: recipelib: unknown recipe "" in id "frame.med_x_n:"' },
        { label: 'Retried once' },
      ],
      answer: [
        "I'm going to stop trying slice expressions for this and be straight with you about where things stand.",
        '**How the 29.4 was reached:** I can’t yet tie 29.4 to a specific calculation. The numbers I can source are the metric’s cached value, **27.00 hours** (last run Nov 24 at 17:00 UTC, median hours from MQL to first SDR touch, touched MQLs only, since the LGF launch), and the since-launch median in the run behind the dashboard, **27.09 hours**, against **5.49 hours** in the comparison window before launch.',
        'Neither is 29.4. The most likely explanation is that the tile was rendered from a different run or a rounding or filter difference, but I haven’t verified that, so I’d rather not guess.',
        '**Speed to lead over the last three months:** the one signal I can see is that median speed was 27.09 hours since launch versus 5.49 hours before it, which points to a **deterioration, not an improvement**, since the LGF launch.',
        'Next, I can pull the monthly speed series directly from the dashboard’s speed frame with a simpler expression, or load the underlying MQL data into the notebook for a full month-by-month median.',
      ],
      metricId: 'speed',
    },
    {
      id: 'reports',
      title: 'Recently Published Reports',
      prompt: 'What are the two new reports published recently?',
      seconds: 4,
      steps: [{ label: 'Listing content in Tenwick Marketing published in the last 14 days' }],
      answer: [
        'Two pieces were published to this project recently:',
        '**Tenwick Marketing Story** (dashboard). Three tabs: Overview, Funnel & Speed to Lead, Attribution & Brand. It tracks sourced pipeline against plan since the LinkedIn Lead Gen Forms launch, and it refreshes daily through the "Daily Tenwick Story Dashboard Refresh" workflow.',
        '**Tenwick Lead Gen Forms Sync** (5-slide report). A point-in-time monthly business review with data through Oct 20. It recommends three changes worth an estimated **$1.5M** of pipeline: reroute the weak LGF segment, retain Tenwick Live, and raise the brand search cap.',
        'Both use the governed definitions in "Tenwick marketing definitions and operating notes", so W-shaped attribution and CRM leads are used throughout.',
      ],
    },
    {
      id: 'lgf-gap',
      title: 'LinkedIn Lead-to-Pipeline Gap',
      prompt: 'Analyze the LinkedIn lead-to-pipeline gap',
      seconds: 14,
      steps: [
        { label: 'Loading dim_leads, fct_attribution and dim_sdrs for the window since the LGF launch' },
        { label: 'Computing stage conversion by form type (90-day window, mature months only)', code: 'mql, sql, opp: count by form_type where is_duplicate = false since launch | table' },
        { label: 'Joining first-touch timing to SDR monthly load' },
      ],
      answer: [
        'LGF lifted volume, not pipeline. Since launch it supplies **35.5% of leads** but only **16.0% of MQLs**, and its MQL-to-SQL rate is **13.2%**, fourth of six form types (demo requests convert at 43.8%).',
        'The bigger cost is indirect. Every LGF fill routes straight to the SDR round robin flagged hot, so monthly load rose to **195 MQLs per SDR** against a capacity of 160. Above 200, only 65% of MQLs are touched within 24 hours, versus 96% at 120 to 159.',
        'Slow follow-up costs conversion on all forms: MQL-to-SQL falls from **39.6%** same-day to **22.3%** after 48 hours, about $2.6M of pipeline. That coincides with the load increase but does not prove cause.',
        'The cleanest lever is routing: send LGF coordinators and managers at 200 to 999 employees to nurture instead of the SDR queue. That alone brings load back to about 177 per SDR.',
      ],
      chart: {
        title: 'MQL-to-SQL rate by form type',
        chart: { kind: 'bars', fmt: 'pct1', max: 50, horizontal: true, data: [
          { label: 'Demo request', value: 43.8, color: C.purple },
          { label: 'Contact sales', value: 30.1, color: C.purple },
          { label: 'Webinar registration', value: 23.2, color: C.purple },
          { label: 'LinkedIn LGF', value: 13.2, color: C.pink },
          { label: 'Free tool', value: 12.1, color: C.purple },
          { label: 'Content download', value: 8.4, color: C.purple },
        ] },
      },
      metricId: 'leads',
    },
    {
      id: 'brand-bid',
      title: 'Competitor Brand Bidding Impact',
      prompt: 'Quantify the competitor brand bidding impact',
      seconds: 9,
      steps: [
        { label: 'Reading fct_auction_insights for the tenwick.com and PeopleKiln rows' },
        { label: "Comparing brand demo requests (dim_campaigns.sub_channel = 'brand search') before and after PeopleKiln appeared" },
      ],
      answer: [
        'PeopleKiln first showed on our brand results about seven weeks ago. Since then our impression share fell from **95.9% to 72.6%**, and PeopleKiln now overlaps on about 63% of our auctions.',
        'The brand campaign is capped at **$27K a month** and has hit the cap on most days since, so we cannot buy back the lost share at the current budget. Brand CPC is **$5.60**.',
        'Brand-sourced pipeline is down an estimated **$0.42M** over the period, the second largest item in the Lead Gen Forms review.',
        'Legal has filed a trademark complaint about PeopleKiln’s ad copy, but bidding on the term itself is allowed. The fastest lever is raising the cap. Lena Fischer owns the brand keyword list.',
      ],
      chart: {
        title: 'Brand impression share, weekly',
        chart: { kind: 'line', data: brand, x: 'w', yFmt: 'pct', yDomain: [0, 100], lines: [{ key: 'own', label: 'tenwick.com share', color: C.purple }, { key: 'pk', label: 'PeopleKiln overlap', color: C.pink }] },
      },
      metricId: 'pipe',
    },
  ],
  metrics: [
    { id: 'leads', name: 'Leads', value: '15,397', fresh: '14h ago', kind: 'catalog', definition: "Count of leads (dim_leads, is_duplicate = false) created from the LGF launch date (dim_campaigns.launch_date of '2026 HR Benchmark Report LGF') through yesterday, UTC created_at date. Comparison window: the same number of days immediately before launch. Window derived from the data on each run." },
    { id: 'speed', name: 'Median Speed to Lead', value: '27', fresh: '14h ago', kind: 'catalog', definition: 'Median hours from mql_at to first_sdr_touch_at for MQLs (is_mql = true, is_duplicate = false) created from the LGF launch date through yesterday. Only MQLs already touched are included; untouched MQLs are excluded (SLA is 48 hours). Value is in hours.' },
    { id: 'cpl', name: 'Paid CPL', value: '$190', fresh: '14h ago', kind: 'catalog', definition: 'Paid media spend (all rows of fct_ad_spend_daily, spend_usd) divided by CRM paid leads (dim_leads.is_paid_source = true, is_duplicate = false, created_at date), from the LGF launch date through yesterday. Platform-reported conversions are not used. Null if there are no paid leads in the window.' },
    { id: 'pipe', name: 'Sourced Pipeline vs. Plan', value: '86%', fresh: '14h ago', kind: 'catalog', definition: 'W-shaped sourced pipeline (fct_attribution, model = w_shaped, summed credited_pipeline_usd by opportunity creation date) from the LGF launch date through yesterday, divided by planned pipeline (fct_marketing_budget.planned_pipeline_usd, all channels, prorated evenly by calendar day). Returned as a 0-1 fraction; above 1 means ahead of plan.' },
    { id: 'sla', name: 'SLA Compliance', value: '81%', fresh: '1d ago', kind: 'custom', definition: '% of MQLs touched within 48 hours, out of MQLs already touched or already past 48 hours. Demo requests reported separately (is_demo_request).' },
  ],
  context: {
    title: 'Tenwick marketing definitions and operating notes',
    intro: 'Governed funnel and pipeline definitions, plus recent campaign, paid media and web notes from Marketing. Dates in these notes are relative to today; where an exact date matters, the note names the column that holds it.',
    metrics: [
      ['Paid CPL', 'Paid media spend / leads with a paid original source (dim_leads.is_paid_source).', 'Blended CPL (all spend / all leads) exists but is labeled as such.'],
      ['MQL', 'Lead with company size 200+ and a business email, or any demo request.', 'Set by RevOps. Duplicate records (is_duplicate, about 3% of rows) are merged before routing and are never MQLs. HubSpot lifecycle stage is not the definition.'],
      ['MQL rate, MQL to SQL, SQL to Opp', 'Stage conversion within a 90-day window, by lead creation month.', 'Counted from lead creation (created_at). The last three creation months are still maturing.'],
      ['Speed to lead', 'Median hours from mql_at to first_sdr_touch_at (first_touch_hours).', 'MQLs only. SLA is 48 hours. Every MQL routes to the SDR round robin (routed_to_sdr).'],
      ['SLA compliance', '% of MQLs touched within 48 hours.', 'Out of MQLs already touched or already past 48 hours. Demo requests reported separately.'],
      ['Sourced pipeline', 'Sum of opportunity ACV credited by W-shaped attribution at creation.', 'Model is selectable (fct_attribution.model); W-shaped is the default and the system of record. Filter to one model before summing.'],
      ['Influenced pipeline', 'ACV of opportunities with any marketing touch in the 180 days before creation.', 'A marketing touch is any touch_type except sales_meeting.'],
      ['Pipeline ROI', 'Sourced pipeline / spend.', 'By channel, campaign and program. Tenwick Live cost is in fct_webinars.cost_usd.'],
      ['CAC payback months', 'CAC / (new ARR per logo x gross margin / 12).', 'Gross margin assumption 78%.'],
      ['Brand impression share', 'From auction data.', 'Our own impression share is the tenwick.com row of fct_auction_insights.'],
    ],
    sections: [
      {
        heading: 'Policies and standards',
        paras: [
          'RevOps MQL definition and SLA. MQL = company size 200+ AND business email, OR any demo request. All MQLs route to the SDR round robin. SDR first touch within 48 hours. Dev Shah.',
          'SDR capacity. 8 SDRs. Quality drops above about 160 MQLs per SDR per month, and the team runs close to that in a normal month. No headcount adds this half. Kayla Brooks.',
          'Attribution standard (Marketing Ops). W-shaped is the system of record for budget decisions: 30/30/30 on first touch, lead creation and opportunity creation, 10 across the middle. Last-touch is for channel operations only. Don’t use the SFDC lead_source field. Marco Bianchi.',
          'Ad platform numbers. Platform-reported conversions run about 20 to 50% above what lands in the CRM. Use CRM leads for CPL and funnel math. Marco Bianchi.',
        ],
      },
      {
        heading: 'Recent decisions and notes',
        paras: [
          'Campaign brief, "LinkedIn LGF: 2026 HR Benchmark Report". Launched about ten weeks ago. Budget: move $130K/mo from LinkedIn website-conversion campaigns. Goal: CPL under $100. Every form fill routes straight to the SDR round robin, flagged hot. Owner Chris Patel.',
          'LinkedIn form sync. Some LGF leads sync into HubSpot without UTMs and land with original source "offline". They are still LGF leads (form_type = \'lgf_linkedin\').',
          'Slack #paid-media. PeopleKiln started showing up on our brand search results about seven weeks ago. The brand campaign is capped at $27K a month and has hit the cap on most days since. Brand keyword list owner: Lena Fischer.',
          'Tenwick Live. Monthly webinar series, second Thursday of the month, about $44K a session all in. Owner Chris Patel.',
          'Q-planning draft. Proposal: cut the Tenwick Live webinar series, one of the weakest programs on the last-touch ROI report, and reinvest in paid social. Decision owner Nadia Okafor.',
          'Ticket WEB-412. CMS migration about five weeks ago. A redirect rule stripped query strings for 4 days, so UTMs were lost and paid and organic traffic landed as direct. Exclude the window from channel trends (fct_web_sessions_daily.incident_id = \'WEB-412\').',
        ],
      },
    ],
    owners: 'Nadia Okafor (CMO), Chris Patel (Director Demand Gen), Lena Fischer (Paid Media Lead), Marco Bianchi (Marketing Ops), Kayla Brooks (SDR Manager), Dev Shah (RevOps).',
  },
  lineage: {
    queries: ['auction_weekly', 'attr_comp', 'attr_daily', 'campaign_dim', 'lead_dims', 'web_sessions'],
    tables: [
      { name: 'leads_raw', rows: '461,290 rows' },
      { name: 'sdrs', rows: '8 rows' },
      { name: 'spend_daily', rows: '3,102 rows' },
      { name: 'auction_weekly', rows: '52 rows' },
      { name: 'pipe_plan_daily', rows: '1,218 rows' },
      { name: 'attribution', rows: '88,410 rows' },
    ],
    steps: ['Window since launch', 'Dedupe leads', 'MQL rule', 'Speed to lead', 'W-shaped credit', 'Plan proration'],
    outputs: ['t_pipe', 't_paid', 't_speed', 'd_sel', 't_leads', 'd_lt', 't_brand_cpc', 't_attr', 't_leads_trend', 't_brand_trend', 't_touch_load', 't_pipe_grp'],
  },
  workflow: { name: 'Daily Tenwick Story Dashboard Refresh', status: 'Done', ran: '8d ago', trigger: 'Manual only' },
  hotspots: [
    { id: 'lgf-launch', title: 'LinkedIn Lead Gen Forms launch', when: 'Sep 15, about ten weeks ago', body: '$130K a month moved from LinkedIn website-conversion ads to in-feed forms pre-filled from LinkedIn profiles. Leads rose about 47%, but pipeline did not follow: the latest complete month is below plan.', evidence: ['Weekly leads 980 → 1,444', 'LGF MQL-to-SQL 13.2% (4th of 6)', 'Pipeline 85.3% of plan'], chatId: 'lgf-gap' },
    { id: 'sdr-capacity', title: 'SDRs past capacity', when: 'Since the LGF launch', body: 'Every LGF fill is flagged hot and routed to 8 SDRs. Load went to 195 MQLs per SDR against a capacity of 160, and same-day follow-up collapsed for the busiest reps.', evidence: ['65% touched within 24h at 200+ load', '96% at 120 to 159', 'Median speed 5.5h → 27h'], chatId: 'speed' },
    { id: 'peoplekiln', title: 'PeopleKiln bids on "Tenwick"', when: 'About seven weeks ago', body: 'A competitor started buying ads on our brand name. Our capped brand campaign could not respond, so impression share fell by a quarter.', evidence: ['Impression share 95.9% → 72.6%', 'Brand cap $27K/mo, hit most days', 'Est. $0.42M brand pipeline lost'], chatId: 'brand-bid' },
    { id: 'tenwick-live', title: 'The webinar that last-touch hides', when: 'Q-planning draft, two weeks ago', body: 'Tenwick Live looks weak on last-touch (1.1%) because webinars start journeys rather than end them. W-shaped, the system of record, credits it 6.4%, about $1.01M. Cutting it would be the costliest mistake in the plan.', evidence: ['W-shaped 6.4% vs last-touch 1.1%', '$44K per session', 'Largest action in the review'], chatId: 'reports' },
  ],
  traps: [
    { id: 'last-touch', title: 'Last-touch is for channel ops, not budgets', body: 'Last-touch gives all credit to the final click, so programs that start journeys, like Tenwick Live, look worthless (1.1%). This exact view is behind the draft proposal to cut the series.', fix: 'Use W-shaped, the system of record for budget decisions.' },
    { id: 'platform-conv', title: 'These are platform-reported conversions', body: 'Ad platforms count view-throughs and repeat fills, so they run 20 to 50% above the leads that land in the CRM. LGF is inflated the most.', fix: 'Use CRM leads for CPL and funnel math.' },
  ],
}
