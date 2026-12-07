import type { Company, Row } from '../types'

const C = { green: '#1f3d2f', mid: '#5e8c74', light: '#a9c6b5', orange: '#e8622c', red: '#c0392b', blue: '#3b6f8f', gray: '#8f9590', paleRed: '#e8a7a4' }

const MONTHS = ['Nov 25', 'Dec 25', 'Jan 26', 'Feb 26', 'Mar 26', 'Apr 26', 'May 26', 'Jun 26', 'Jul 26', 'Aug 26', 'Sep 26', 'Oct 26']
const DSO = [44.1, 44.3, 43.4, 44.0, 44.5, 44.6, 41.9, 42.6, 45.8, 47.0, 50.0, 52.3]
const dso: Row[] = MONTHS.map((m, i) => ({ m, dso: DSO[i] }))
// 30-day basis swings with preseason shipments (trap)
const DSO30 = [39.2, 51.8, 36.1, 47.9, 40.4, 55.3, 34.2, 49.9, 41.0, 58.6, 44.7, 63.1]
const dso30: Row[] = MONTHS.map((m, i) => ({ m, dso: DSO30[i] }))

const entity: Row[] = MONTHS.map((m, i) => ({
  m,
  ca: [46.8, 47.2, 46.5, 46.1, 47.0, 46.2, 45.4, 47.6, 47.1, 46.9, 47.8, 46.6][i],
  emea: [39.0, 40.1, 39.6, 38.6, 39.1, 41.2, 31.5, 32.9, 43.1, 47.4, 55.2, 64.1][i],
  us: [45.9, 45.4, 46.1, 46.3, 46.6, 46.0, 45.8, 45.6, 46.8, 47.2, 47.0, 47.8][i],
}))
const entityAvg: Row[] = entity.map((r) => ({ m: r.m, avg: +(((r.ca as number) + (r.emea as number) + (r.us as number)) / 3).toFixed(1) }))

const margin: Row[] = MONTHS.map((m, i) => ({
  m,
  now: [45.6, 45.4, 46.0, 46.1, 46.1, 46.0, 46.0, 45.7, 45.6, 44.5, 43.8, 43.8][i],
  prior: [45.6, 45.5, 46.0, 46.2, 46.0, 45.7, 46.0, 46.1, 45.9, 46.3, 45.9, 45.6][i],
}))

const opex = (booked: boolean): Row[] =>
  [
    ['Distribution and Logistics', 6.75, 6.76],
    ['Product Design', 4.68, booked ? 5.42 : 4.73],
    ['Ecommerce', 4.6, 4.45],
    ['Wholesale Sales', 4.27, 4.22],
    ['G&A', 4.17, booked ? 3.47 : 4.14],
    ['Marketing', 3.45, booked ? 4.99 : 3.32],
    ['IT', 2.85, 2.94],
    ['Product Engineering', 2.44, 2.39],
    ['Sourcing and Production', 2.29, 2.22],
    ['Finance', 1.92, 2.0],
    ['Customer Service', 1.79, 1.82],
    ['People', 1.13, 1.2],
  ].map(([d, b, a]) => ({ d, budget: (b as number) * 1e6, actual: (a as number) * 1e6 }))

export const halvorsen: Company = {
  id: 'halvorsen',
  name: 'Halvorsen',
  project: 'Halvorsen Finance',
  domain: 'Finance',
  description:
    'Halvorsen Outdoor Co. is a fictional outdoor gear brand that sells wholesale, direct and through marketplaces. Explore AR, DSO, gross margin, freight and opex against budget across the US, Canada and EMEA to see why the cash cycle stretched and margin fell after the freight renewal.',
  theme: { accent: C.orange, accent2: C.green, ink: C.green, tint: '#ffffff', display: 'Archivo Narrow', header: 'plain', tabStyle: 'underline' },
  rooms: [],
  dashboard: {
    title: 'Halvorsen Finance Story',
    viewerTitle: 'Halvorsen Finance Story',
    kicker: 'Finance',
    subtitle: 'Cash, margin and opex by entity. Windows are derived from the data on every run.',
    filters: [{ label: 'Entity', options: ['All', 'United States', 'Canada', 'EMEA (Europe)'] }],
    footer: 'Governed definitions follow the Halvorsen Outdoor Co. finance knowledge base. All data is fictional.',
    tabs: [
      {
        id: 'overview',
        label: 'Overview',
        heading: 'Overview',
        intro: 'Collections, margin and working capital for the selected entities.',
        section: { heading: 'Overview trends', intro: 'Where the cash cycle sits against last year and against target.' },
        kpis: [
          { label: 'Governed DSO', value: '52.3', sub: 'days, latest complete month', tone: 'accent', why: { meaning: 'How many days of credit sales are sitting in receivables.', formula: 'Ending AR on credit sales ÷ trailing 90-day credit revenue × 90.', source: 'fct_ar_monthly (credit_sale_flag = true)', misread: 'Target is under 50. Do not use a 30-day basis: preseason shipments make it swing. Sum AR and revenue across entities before dividing.' } },
          { label: 'Gross Margin %', value: '43.8%', sub: 'of net revenue, latest complete month', why: { meaning: 'What is left of each sales dollar after product and freight costs.', formula: '(Net revenue − COGS) ÷ net revenue. COGS includes landed inbound freight, outbound freight and reserves.', source: 'fct_margin_monthly', misread: 'Inbound freight is capitalized and relieved about 75 days after receipt, so a freight increase shows up in margin a quarter late.' } },
          { label: 'Inventory Days Less Payable Days', value: '30.8', sub: 'days, latest complete month', why: { meaning: 'The part of the cash cycle driven by inventory and suppliers.', formula: 'DIO − DPO, trailing three months of COGS.', source: 'fct_inventory_month_end, AP balances', misread: 'Uses trailing three months, not 90 days. DIO includes capitalized freight.' } },
          { label: 'Opex vs. Budget (Restated)', value: '-$152.6k', sub: 'USD vs. budget, trailing three complete months', why: { meaning: 'How far operating expenses ran under budget, after correcting for the FIN-014 cost move.', formula: 'Actual − budget on 6xxx accounts, restated basis (FIN-014 applied to every month).', source: 'fct_department_opex_monthly (restated)', misread: 'Negative is favorable for expenses. The booked view shows big swings in G&A and Product Design that are just the policy move.' } },
        ],
        charts: [
          {
            id: 'ccc',
            title: 'Cash Conversion Cycle Bridge',
            chart: { kind: 'waterfall', unit: 'd', steps: [{ label: 'CCC a year earlier', value: 70.6, type: 'total' }, { label: 'DSO change', value: 8.2, type: 'up' }, { label: 'DIO change', value: 7.0, type: 'up' }, { label: 'DPO change', value: -2.6, type: 'down' }, { label: 'CCC now', value: 83.2, type: 'total' }] },
          },
          {
            id: 'dso',
            title: 'Governed DSO by Month vs. Target',
            hotspot: 'emea-terms',
            chart: { kind: 'line', data: dso, x: 'm', yFmt: 'num1', yDomain: [40, 54], yLabel: 'DSO (days)', ref: { y: 50, label: 'Target' }, marker: { x: 'Jun 26', label: 'EMEA terms change', hotspot: 'emea-terms' }, lines: [{ key: 'dso', label: 'Governed DSO', color: C.green }] },
            views: [
              { id: 'gov', label: '90-day (governed)', chart: { kind: 'line', data: dso, x: 'm', yFmt: 'num1', yDomain: [40, 54], yLabel: 'DSO (days)', ref: { y: 50, label: 'Target' }, marker: { x: 'Jun 26', label: 'EMEA terms change' }, lines: [{ key: 'dso', label: 'Governed DSO', color: C.green }] } },
              { id: '30', label: '30-day basis', trap: 'dso-30', chart: { kind: 'line', data: dso30, x: 'm', yFmt: 'num1', yDomain: [30, 66], yLabel: 'DSO (days)', ref: { y: 50, label: 'Target' }, marker: { x: 'Jun 26', label: 'EMEA terms change' }, lines: [{ key: 'dso', label: 'DSO, 30-day basis', color: C.orange }] } },
            ],
          },
        ],
      },
      {
        id: 'cash',
        label: 'Cash & DSO',
        heading: 'Cash & DSO',
        intro: 'How much cash is held by the net-60 concession and how collections are behaving.',
        section: { heading: 'Cash & DSO detail', intro: 'Entity view of DSO and the aging of open receivables.' },
        kpis: [
          { label: 'Cash Held by Net-60 Terms', value: '$8.16m', sub: 'USD open AR, latest month end', tone: 'accent', why: { meaning: 'Receivables sitting with the 20 EMEA accounts the CFO moved to net-60.', formula: "Open AR on invoices with payment_terms = 'net_60' for the concession accounts.", source: 'fct_ar_invoices × dim_customer (default_terms = net_60)', misread: 'This is an approved trade, not a collections failure: the CFO said "don’t chase these" in exchange for preseason commitments.' } },
          { label: 'Days Beyond Terms', value: '13.3', sub: 'days, receipts in trailing 90 days', why: { meaning: 'How late customers pay after their due date, on average.', formula: 'Amount-weighted days paid after due date, receipts in the last 90 days.', source: 'receipts_90d_usd', misread: 'Weight entities by receipts. Never average the three entity figures.' } },
          { label: 'Governed DSO a Quarter Earlier', value: '45.8', sub: 'days, a quarter before the latest month', why: { meaning: 'Governed DSO three months ago, for comparison.', formula: 'Same governed DSO, as of the month three months before the latest.', source: 'fct_ar_monthly', misread: 'The 6.5-day rise since then is almost all EMEA terms, not slower payment.' } },
        ],
        charts: [
          {
            id: 'entity',
            title: 'Governed DSO by Entity, Monthly',
            hotspot: 'emea-terms',
            chart: { kind: 'line', data: entity, x: 'm', yFmt: 'num1', yDomain: [30, 66], yLabel: 'DSO (days)', marker: { x: 'Jun 26', label: 'EMEA terms change to net 60' }, lines: [{ key: 'ca', label: 'Canada', color: C.blue }, { key: 'emea', label: 'EMEA (Europe)', color: C.green }, { key: 'us', label: 'United States', color: C.gray }] },
            views: [
              { id: 'gov', label: 'By entity', chart: { kind: 'line', data: entity, x: 'm', yFmt: 'num1', yDomain: [30, 66], yLabel: 'DSO (days)', marker: { x: 'Jun 26', label: 'EMEA terms change to net 60' }, lines: [{ key: 'ca', label: 'Canada', color: C.blue }, { key: 'emea', label: 'EMEA (Europe)', color: C.green }, { key: 'us', label: 'United States', color: C.gray }] } },
              { id: 'avg', label: 'Average of entities', trap: 'avg-entities', chart: { kind: 'line', data: entityAvg, x: 'm', yFmt: 'num1', yDomain: [30, 66], yLabel: 'DSO (days)', lines: [{ key: 'avg', label: 'Simple average of entity DSOs', color: C.orange }] } },
            ],
          },
          {
            id: 'aging',
            title: 'AR Aging by Entity, Latest Month End',
            chart: {
              kind: 'stackedPct',
              horizontal: true,
              x: 'e',
              data: [
                { e: 'United States', cur: 71, d30: 28, d60: 1, d90: 0, d90p: 0 },
                { e: 'EMEA (Europe)', cur: 83, d30: 14, d60: 3, d90: 0, d90p: 0 },
                { e: 'Canada', cur: 65, d30: 34, d60: 1, d90: 0, d90p: 0 },
              ],
              bars: [
                { key: 'cur', label: 'Current', color: C.green },
                { key: 'd30', label: '1 to 30 days', color: C.mid },
                { key: 'd60', label: '31 to 60 days', color: C.light },
                { key: 'd90', label: '61 to 90 days', color: '#e9937a' },
                { key: 'd90p', label: '90+ days', color: C.red },
              ],
            },
            insight: 'EMEA is mostly current: its DSO rose because invoices are not due yet, not because customers pay late.',
          },
        ],
      },
      {
        id: 'margin',
        label: 'Margin & Opex',
        heading: 'Margin & Opex',
        intro: 'Freight pressure on margin and where opex runs against budget.',
        section: { heading: 'Margin & Opex detail', intro: 'Margin against last year, freight cost by lane and department opex versus budget.' },
        kpis: [
          { label: 'Freight Effect on Gross Margin (pts)', value: '-1.5', sub: 'pts, latest month vs. a year earlier', tone: 'accent', why: { meaning: 'How much of the margin drop comes from higher freight costs.', formula: 'Change in freight % of net revenue, latest month vs. the same month last year.', source: 'fct_margin_monthly × carrier invoices', misread: 'Landed inbound freight sits in inventory for about 75 days, so the renewal is still rolling into margin.' } },
          { label: 'Freight Cost per Unit vs. Prior Rate Card', value: '1.19', sub: 'x prior rate card cost, current volumes', why: { meaning: 'New freight contracts cost 19% more for the same shipments.', formula: "Cost per unit on rate_card_version = 'current' ÷ prior rate card, current lane mix.", source: 'carrier invoices', misread: 'Includes drayage and the Rotterdam road leg billed on the Larkmoor card. Fuel is now floating 21 to 24%.' } },
          { label: 'Marketing Opex vs. Budget (Amortized)', value: '-$128.3k', sub: 'USD vs. budget, trailing three complete months', why: { meaning: 'Marketing spend against budget once the co-op prepaid is spread over its 12 months.', formula: 'Marketing 6xxx actuals with prepaids amortized − budget.', source: 'fct_department_opex_monthly (amortized)', misread: 'Booked, the $1.68M Larchpine invoice hit one month in full and makes Marketing look $1.5M over. It belongs in prepaids at $140K a month.' } },
        ],
        charts: [
          {
            id: 'gm',
            title: 'Gross Margin % by Month vs. Prior Year',
            hotspot: 'freight-renewal',
            chart: { kind: 'marginGap', data: margin, x: 'm', now: 'now', prior: 'prior', yDomain: [43.5, 46.5], marker: { x: 'May 26', label: 'Freight renewal', hotspot: 'freight-renewal' } },
          },
          {
            id: 'lane',
            title: 'Freight Cost per Unit by Lane',
            chart: {
              kind: 'stackedBarLine',
              grouped: true,
              labels: true,
              x: 'lane',
              yFmt: 'usd2',
              yLabel: 'Cost per unit (USD)',
              data: [
                { lane: 'Asia LA/LB', prior: 4.65, current: 5.56 },
                { lane: 'Asia Rotterdam', prior: 4.22, current: 5.03 },
                { lane: 'Asia Vancouver', prior: 4.72, current: 5.61 },
                { lane: 'LA/LB Denver', prior: 0.48, current: 0.57 },
                { lane: 'Rotterdam port', prior: 0.5, current: 0.58 },
                { lane: 'Vancouver Mississauga', prior: 0.52, current: 0.62 },
                { lane: 'Western US', prior: 2.4, current: 2.68 },
              ],
              bars: [
                { key: 'prior', label: 'Prior rate card', color: C.gray },
                { key: 'current', label: 'Current rate card', color: C.green },
              ],
            },
          },
          {
            id: 'opex',
            title: 'Opex vs. Budget by Department',
            span: 2,
            hotspot: 'larchpine',
            chart: { kind: 'hbarGroup', y: 'd', xFmt: 'usdM', xLabel: 'Opex, trailing three months', data: opex(false), bars: [{ key: 'budget', label: 'Budget', color: '#c7d3cc' }, { key: 'actual', label: 'Actual', color: C.green }] },
            views: [
              { id: 'restated', label: 'Restated', chart: { kind: 'hbarGroup', y: 'd', xFmt: 'usdM', xLabel: 'Opex, trailing three months (restated)', data: opex(false), bars: [{ key: 'budget', label: 'Budget', color: '#c7d3cc' }, { key: 'actual', label: 'Actual', color: C.green }] } },
              { id: 'booked', label: 'Booked', trap: 'fin-014', chart: { kind: 'hbarGroup', y: 'd', xFmt: 'usdM', xLabel: 'Opex, trailing three months (as booked)', data: opex(true), bars: [{ key: 'budget', label: 'Budget', color: '#c7d3cc' }, { key: 'actual', label: 'Actual', color: C.orange }] } },
            ],
          },
        ],
      },
    ],
  },
  report: {
    title: 'Halvorsen Outdoor Co. FP&A',
    slides: [
      { kind: 'title', tag: 'Monthly finance review', title: 'Cash, Margin and Freight: What to Change', subtitle: 'Halvorsen Outdoor Co., US, Canada and EMEA', snapshot: 'Point-in-time snapshot: data through Oct 31, 2026. The dashboard refreshes daily.', body: 'The cash cycle stretched 12.6 days, mostly from the approved EMEA net-60 concession, and margin is falling as the freight renewal rolls through inventory. We will hold the EMEA terms, take freight to the pricing committee and fix the Larchpine prepaid.' },
      {
        kind: 'chart',
        tag: 'Why cash is tied up',
        title: 'The cash cycle grew from 70.6 to 83.2 days; DSO explains two thirds of it',
        chartTitle: 'Cash conversion cycle bridge, year over year',
        chart: { kind: 'waterfall', unit: 'd', steps: [{ label: 'CCC a year earlier', value: 70.6, type: 'total' }, { label: 'DSO change', value: 8.2, type: 'up' }, { label: 'DIO change', value: 7.0, type: 'up' }, { label: 'DPO change', value: -2.6, type: 'down' }, { label: 'CCC now', value: 83.2, type: 'total' }] },
        means: 'EMEA DSO went from 33 to 64 days after 20 DACH and Nordic accounts moved to net-60. Their AR is $8.16M and mostly current.',
        next: 'This was approved. Hold the terms and track preseason commitments, not DSO.',
      },
      {
        kind: 'chart',
        tag: 'Why margin is falling',
        title: 'New freight contracts cost 19% more per unit, and the increase is still rolling into margin',
        chartTitle: 'Freight cost per unit by lane, prior vs. current rate card',
        chart: { kind: 'stackedBarLine', grouped: true, labels: true, x: 'lane', yFmt: 'usd2', data: [{ lane: 'Asia LA/LB', prior: 4.65, current: 5.56 }, { lane: 'Asia Rotterdam', prior: 4.22, current: 5.03 }, { lane: 'Asia Vancouver', prior: 4.72, current: 5.61 }, { lane: 'Western US', prior: 2.4, current: 2.68 }], bars: [{ key: 'prior', label: 'Prior rate card', color: C.gray }, { key: 'current', label: 'Current rate card', color: C.green }] },
        note: 'Inbound freight is capitalized and relieved about 75 days after receipt.',
        means: 'Gross margin is 1.5 points below last year and will fall further as inventory bought on the new rates sells.',
        next: 'The pricing committee meets in about three weeks.',
      },
      {
        kind: 'chart',
        tag: 'What each action is worth',
        title: 'A freight surcharge protects the most margin, an estimated $1.9M a year',
        chartTitle: 'Estimated annual value by action',
        chart: { kind: 'bars', horizontal: true, fmt: 'usdM', max: 2.5, data: [{ label: 'Freight surcharge (pricing committee)', value: 1.9, color: C.green }, { label: 'Fix Larchpine prepaid (reporting)', value: 1.54, color: C.mid }, { label: 'Tighten Canada collections', value: 0.31, color: C.mid }] },
        means: 'The surcharge offsets most of the freight renewal. The Larchpine reclass changes no cash but removes a $1.54M false overrun from Marketing.',
        next: 'Owners and targets below.',
      },
      {
        kind: 'table',
        tag: 'Recommendations',
        title: 'Three decisions for the next pricing committee and close',
        cols: ['Action', 'Owner', 'KPI today', 'Target'],
        rows: [
          { action: 'Propose a freight surcharge', why: 'Why: rate card 1.19x, margin −1.5 pts, slide 3.', cells: ['Marcus Oyelaran', 'Freight effect: −1.5 pts', 'Back to 0'] },
          { action: 'Hold EMEA net-60, track commitments', why: 'Why: approved concession, slide 2.', cells: ['Katrin Vogel', 'EMEA DSO: 64.1', 'Preseason orders on plan'] },
          { action: 'Reclass Larchpine to prepaids', why: 'Why: $1.68M hit 6420 in full.', cells: ['Dana Whitfield', 'Marketing vs budget (booked): +$1.5M', 'Amortized $140K/mo'] },
        ],
        footer: 'Next review: at month-end close.',
      },
    ],
  },
  chips: [
    { label: 'Explore Halvorsen Finance Story v2', chatId: 'story' },
    { label: 'Analyze freight renewal margin impact', chatId: 'freight' },
    { label: 'Investigate stretched DSO cash cycle', chatId: 'dso' },
  ],
  chats: [
    {
      id: 'dso',
      title: 'Stretched DSO and Cash Cycle',
      prompt: 'Investigate the stretched DSO cash cycle',
      seconds: 13,
      steps: [
        { label: 'Computing governed DSO: sum ending credit AR and trailing 90-day credit revenue across entities, then divide' },
        { label: 'Splitting by entity and by default_terms (dim_customer, versioned by valid_from)' },
        { label: 'Building the CCC bridge from fct_ar_monthly and fct_inventory_month_end' },
      ],
      answer: [
        'Governed DSO is **52.3 days**, above the under-50 target and up from **45.8** a quarter earlier. The cash cycle stretched from **70.6 to 83.2 days**: DSO +8.2, DIO +7.0, DPO −2.6.',
        'Almost all the DSO rise is **EMEA**, which went from about 33 to **64.1 days**. In June the CFO approved moving 20 DACH and Nordic accounts to **net-60** in exchange for preseason order commitments, and said not to chase them. Those accounts hold **$8.16M** of open AR, and 83% of EMEA AR is current.',
        'Collections themselves are fine: days beyond terms is **13.3**, receipt-weighted. The US and Canada are flat near 47.',
        'So this is a deliberate trade, not a collections problem. The right thing to track is whether the preseason commitments arrive, not EMEA DSO.',
      ],
      chart: { title: 'Governed DSO by entity', chart: { kind: 'line', data: entity, x: 'm', yFmt: 'num1', yDomain: [30, 66], lines: [{ key: 'ca', label: 'Canada', color: C.blue }, { key: 'emea', label: 'EMEA (Europe)', color: C.green }, { key: 'us', label: 'United States', color: C.gray }] } },
      metricId: 'dso',
    },
    {
      id: 'freight',
      title: 'Freight Renewal Margin Impact',
      prompt: 'Analyze the freight renewal margin impact',
      seconds: 12,
      steps: [
        { label: "Comparing carrier invoices on rate_card_version = 'current' with the prior card at current lane volumes" },
        { label: 'Tracing landed freight relieved through COGS (capitalized to 1210, ~75 days)' },
      ],
      answer: [
        'Procurement signed the renewals in late spring: Larkmoor ocean **+14%**, Western LTL **+11%**, and the fuel cap is gone (now floating 21 to 24%). At current volumes that is **1.19x** the prior rate card per unit.',
        'Gross margin is now **43.8%**, about **1.5 points** below the same month last year, and the gap has widened every month since August.',
        'It will get worse before it stabilises: inbound freight is capitalized to inventory and relieved through COGS about **75 days** after receipt, so goods bought on the new rates are only now selling.',
        'The pricing committee (CFO, VP Sales, VP Ops, FP&A) owns surcharges and meets in about three weeks. That is the right venue.',
      ],
      chart: { title: 'Gross margin % vs. prior year', chart: { kind: 'marginGap', data: margin, x: 'm', now: 'now', prior: 'prior', yDomain: [43.5, 46.5], marker: { x: 'May 26', label: 'Freight renewal' } } },
      metricId: 'gm',
    },
    {
      id: 'story',
      title: 'Halvorsen Finance Story v2',
      prompt: 'Explore Halvorsen Finance Story v2',
      seconds: 4,
      steps: [{ label: 'Opening the Halvorsen Finance Story dashboard definition' }],
      answer: [
        '**Halvorsen Finance Story v2** has three tabs. **Overview**: governed DSO, gross margin, DIO − DPO and restated opex vs budget, with the cash-cycle bridge. **Cash & DSO**: the net-60 concession, days beyond terms, DSO by entity and AR aging. **Margin & Opex**: the freight effect on margin, cost per unit by lane, and department opex on a restated basis.',
        'Version 2 switched opex to the **restated** FIN-014 basis, so design tool costs that moved from G&A to Product Design compare fairly with a budget set before the change.',
      ],
    },
  ],
  metrics: [
    { id: 'dso', name: 'Governed DSO', value: '52.3', fresh: '14h ago', kind: 'catalog', definition: 'Ending AR on credit sales ÷ trailing 90-day credit revenue × 90. Credit sales only (DTC and marketplace are card-settled). Sum AR and revenue across entities before dividing. Target under 50 days.' },
    { id: 'gm', name: 'Gross Margin %', value: '43.8%', fresh: '14h ago', kind: 'catalog', definition: '(Net revenue − COGS) ÷ net revenue. COGS = product at standard + landed inbound freight relieved on sale + outbound freight + inventory reserve.' },
    { id: 'ccc', name: 'Cash Conversion Cycle', value: '83.2 d', fresh: '14h ago', kind: 'catalog', definition: 'Governed DSO + DIO − DPO. DIO and DPO use COGS of the balance month and the two months before it.' },
    { id: 'opex', name: 'Opex vs. Budget (Restated)', value: '-$152.6K', fresh: '14h ago', kind: 'catalog', definition: 'Actual − budget on 6xxx accounts by department, restated on the FIN-014 basis for every month. Negative is favorable.' },
    { id: 'dbt', name: 'Days Beyond Terms', value: '13.3', fresh: '1d ago', kind: 'custom', definition: 'Amount-weighted days paid after the due date, on receipts in the trailing 90 days. Weighted across entities by receipts_90d_usd.' },
  ],
  context: {
    title: 'Halvorsen Outdoor Co. finance definitions and operating notes',
    intro: 'Finance’s working notes: governed definitions, policies, recent decisions and who owns what. Where an exact date matters, the note names the column that holds it.',
    metrics: [
      ['Net revenue', 'Gross revenue minus discounts, returns and allowances.', 'Reported in USD at the day’s rate. Constant currency uses the fiscal year’s budget rate.'],
      ['Gross margin %', '(Net revenue - COGS) / net revenue.', 'COGS includes landed inbound freight relieved on sale and outbound freight.'],
      ['DSO (governed)', 'Ending AR on credit sales / trailing 90-day credit revenue x 90.', 'Don’t use a 30-day basis. Target under 50 days. Sum AR and revenue across entities before dividing.'],
      ['Countback DSO', 'Days of most recent credit revenue it takes to add up to ending AR.', 'Alternate view only.'],
      ['Days beyond terms (DBT)', 'Amount-weighted days paid after the due date, trailing 90 days.', 'Weight across entities by receipts, never average the entity figures.'],
      ['DIO, DPO, CCC', 'CCC = governed DSO + DIO - DPO.', 'Trailing three months, not 90 days.'],
      ['Freight % of net revenue', '(Inbound landed freight relieved to COGS + outbound freight) / net revenue.', ''],
      ['Opex by department', 'Sum of 6xxx accounts by department.', 'Booked, amortized and restated (FIN-014 basis) in fct_department_opex_monthly.'],
      ['Budget variance', 'Actual - budget.', 'Favorable positive for revenue, negative for expense.'],
    ],
    sections: [
      {
        heading: 'Policies',
        paras: [
          'AR and credit policy. Collector escalation at 30+ days past due. Credit hold at 60+ days past due. Disputed invoices do not trigger a hold.',
          'Accounting policy, landed cost and prepaids. Inbound freight and duties are capitalized to inventory (1210) and relieved through COGS about 75 days after receipt. Invoices over $25K covering more than three months go to 1410 Prepaid Expenses and amortize straight-line.',
          'FIN-014 cost allocation policy. Design software and the four IT staff who support design move from G&A (dept 600) to Product Design (dept 300), with a six-month catch-up in the effective month. Compare departments on a restated basis.',
          'Pricing committee charter. Quarterly. Owns list price changes and surcharges. Next meeting is in about three weeks.',
        ],
      },
      {
        heading: 'Recent decisions and notes',
        paras: [
          'Email, CFO approval of EMEA terms concession. Move 20 DACH and Nordic accounts to net-60 in exchange for preseason order commitments. Expect DSO to rise, don’t chase these. Katrin to monitor. Ingrid.',
          'Slack #ops-finance. Freight renewals signed. Larkmoor ocean +14%, Western LTL +11%, fuel cap gone, now floating 21 to 24%. Expect margin hit starting next quarter as landed cost rolls through inventory. Ray.',
          'Controller close checklist. Larchpine co-op invoice ($1.68M, 12 mo) hit 6420 in full. Reclass to 1410, amortize $140K/mo, catch up the months already run. Dana.',
          'CMO note. Cutting paid social 20% to fund the spring retail program. Net marketing should land at or a little under budget. Tess.',
        ],
      },
    ],
    owners: 'Ingrid Lund (CFO), Dana Whitfield (Controller), Marcus Oyelaran (Director FP&A), Katrin Vogel (AR Manager, EMEA), Ray Delgado (VP Operations and Logistics), Tess Moreau (CMO).',
  },
  lineage: {
    queries: ['ar_monthly', 'ar_invoices', 'margin_monthly', 'carrier_invoices', 'dept_opex', 'budget_versions'],
    tables: [
      { name: 'fct_ar_invoices', rows: '284,115 rows' },
      { name: 'fct_ar_monthly', rows: '1,296 rows' },
      { name: 'fct_margin_monthly', rows: '432 rows' },
      { name: 'fct_carrier_invoices', rows: '52,880 rows' },
      { name: 'fct_department_opex_monthly', rows: '2,592 rows' },
      { name: 'dim_customer', rows: '6,914 rows' },
    ],
    steps: ['Credit sales only', 'Sum then divide', 'CCC bridge', 'Freight relief lag', 'FIN-014 restatement', 'Prepaid amortization'],
    outputs: ['t_dso', 't_gm', 't_dio_dpo', 't_opex_var', 't_ccc', 't_dso_month', 't_net60', 't_dbt', 't_entity', 't_aging', 't_freight_gm', 't_lane', 't_dept'],
  },
  workflow: { name: 'Daily Halvorsen Finance Story Refresh', status: 'Not run yet', ran: '', trigger: 'Daily · 05:00 UTC' },
  hotspots: [
    { id: 'emea-terms', title: 'EMEA moves to net-60', when: 'CFO approval, June', body: 'Twenty DACH and Nordic wholesale accounts got net-60 terms in exchange for committing to preseason orders. DSO was always going to rise. The CFO’s note says "don’t chase these".', evidence: ['EMEA DSO 33 → 64', '$8.16M held', '83% of EMEA AR current'], chatId: 'dso' },
    { id: 'freight-renewal', title: 'Freight renewal hits margin', when: 'Contracts signed in late spring', body: 'Ocean +14%, LTL +11% and no fuel cap. Inbound freight sits in inventory for about 75 days before it reaches COGS, so the margin hit arrived a quarter after the contracts.', evidence: ['1.19x prior rate card', 'Margin −1.5 pts', 'Pricing committee in 3 weeks'], chatId: 'freight' },
    { id: 'larchpine', title: 'A $1.68M invoice in the wrong account', when: 'Controller close checklist', body: 'The Larchpine co-op invoice covers 12 months but was booked to expense in one month, because Larchpine used to bill monthly. On a booked basis Marketing looks $1.5M over budget. Amortized, it is under.', evidence: ['$140K/mo once amortized', 'Marketing −$128K vs budget', 'Reclass to 1410'], chatId: 'story' },
  ],
  traps: [
    { id: 'dso-30', title: 'A 30-day basis makes DSO swing', body: 'Preseason shipments land in lumps, so a 30-day revenue base jumps around and DSO looks like it is collapsing and recovering every other month. FP&A policy is a 90-day basis.', fix: 'Use governed 90-day DSO.' },
    { id: 'avg-entities', title: 'Never average entity DSOs', body: 'A simple average gives Canada, a small entity, the same weight as the US. Governed DSO sums AR and revenue across entities first, then divides.', fix: 'Sum, then divide.' },
    { id: 'fin-014', title: 'Booked opex hides a policy move and a miscoded invoice', body: 'FIN-014 moved design tools from G&A to Product Design with a six-month catch-up, and the Larchpine prepaid hit Marketing in full. Booked, three departments look wildly off budget for accounting reasons only.', fix: 'Compare departments on the restated basis.' },
  ],
}
