import type { Company, Row } from '../types'
import { weekLabel } from '../../lib/format'

const C = { navy: '#2b4a6b', gray: '#a5abb3', yellow: '#f5c400', red: '#e03a4e', ink: '#111111', brown: '#a07a45', lgray: '#b7bcc3' }

const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const monWeek = (i: number) => {
  const d = new Date(2026, 4, 25 + i * 7)
  return `${M[d.getMonth()]} ${String(d.getDate()).padStart(2, '0')}`
}

/* Open backorder value, weekly, Kessler vs. everyone else (USD) */
const KESSLER = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 10, 25, 40, 55, 80, 130, 200, 290, 390, 520, 680, 860]
const OTHERS = [80, 92, 104, 98, 84, 96, 98, 100, 94, 96, 98, 101, 104, 102, 104, 106, 108, 112, 116, 112, 118, 112, 108, 112, 116, 120]
const backorders: Row[] = KESSLER.map((k, i) => ({ w: weekLabel(i), kessler: k * 1000, others: OTHERS[i] * 1000 }))

/* Governed OTIF heatmap by DC and week */
const COLS = Array.from({ length: 26 }, (_, i) => monWeek(i))
const EAST = [95, 96, 95, 94, 95, 95, 95, 94, 94, 95, 95, 95, 94, 95, 94, 92, 93, 90, 88, 84, 84, 81, 77, 75, 74, 81]
const CENTRAL = [96, 96, 96, 96, 96, 96, 96, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 96, 94, 95, 96, 95, 96, 96]
const SOUTH = [95, 96, 95, 95, 95, 95, 95, 96, 95, 95, 95, 95, 95, 95, 96, 96, 95, 93, 94, 94, 96, 95, 95, 95, 95, 96]
const WEST = [96, 95, 96, 96, 95, 95, 96, 96, 96, 95, 95, 95, 93, 93, 95, 94, 95, 94, 95, 94, 95, 95, 94, 95, 95, 96]
const governedHeat = [EAST, CENTRAL, SOUTH, WEST]
// Line-level OTIF on the original promise date reads 2 to 3 points higher, more when in-full failures rise
const lineHeat = governedHeat.map((row, r) => row.map((v, i) => Math.min(99, v + 2 + (r === 0 && i >= 16 ? Math.round((96 - v) * 0.55) : i % 2))))

/* Weekly OTIF control chart, selected DCs */
const CTRL = [95.5, 95.8, 95.3, 95.2, 95.0, 95.2, 95.4, 95.2, 95.0, 94.8, 95.0, 95.1, 94.7, 94.8, 94.7, 94.0, 94.3, 92.2, 91.9, 90.4, 90.9, 89.4, 87.9, 86.6, 86.8, 90.3]
const control: Row[] = CTRL.map((v, i) => ({ w: weekLabel(i + 1), otif: v }))
// fct_otif_weekly reads differently from the governed explore for the same week
const controlWeekly: Row[] = CTRL.map((v, i) => ({ w: weekLabel(i + 1), otif: +(v + 1.6 + (i % 3) * 0.4).toFixed(1) }))

/* Freight cost per unit by component */
const freight: Row[] = Array.from({ length: 26 }, (_, i) => {
  const late = Math.max(0, i - 20)
  return {
    w: weekLabel(i + 1),
    inbound: +(0.105 + (i % 4) * 0.004 + late * 0.02).toFixed(3),
    outbound: +(0.195 + (i % 3) * 0.006 + late * 0.006).toFixed(3),
    transfer: +(0.1 + (i % 5) * 0.003 + late * 0.008).toFixed(3),
  }
})

export const stellwood: Company = {
  id: 'stellwood',
  name: 'Stellwood',
  project: 'Stellwood Operations',
  domain: 'Operations',
  description:
    'Stellwood Supply is a fictional industrial distributor. Explore orders, OTIF, inventory, suppliers and freight to see why DC-East service fell after a key supplier moved production to a new plant, and what it costs in contract penalties and expedited freight.',
  theme: { accent: C.yellow, accent2: C.navy, ink: C.ink, tint: '#ffffff', display: 'Barlow Condensed', header: 'hazard', tabStyle: 'underline' },
  rooms: [],
  dashboard: {
    title: 'Stellwood Operations: Greenville Story',
    viewerTitle: 'Stellwood Operations: Greenville Story',
    kicker: 'Greenville story',
    subtitle: 'Governed order-level OTIF, backorders and freight. Last 8 complete weeks vs. prior 12-week baseline.',
    filters: [
      { label: 'Weeks', options: ['All dates', 'Last 12 weeks', 'Last 8 weeks'] },
      { label: 'DC', options: ['All', 'DC-East', 'DC-Central', 'DC-South', 'DC-West'] },
    ],
    footer: 'Governed definitions follow the Stellwood Supply operations knowledge base. All data is fictional.',
    tabs: [
      {
        id: 'overview',
        label: 'Overview',
        heading: 'Overview',
        intro: 'Network service, open backorders and freight for the selected weeks.',
        kpis: [
          { label: 'OTIF % (Governed)', value: '89.3%', sub: 'Governed order-level OTIF, selected weeks', tone: 'accent', why: { meaning: 'Share of orders delivered on time and complete on the first shipment.', formula: 'On time = delivered by the customer-confirmed promise date (revised if accepted). In full = first shipment complete for every line. Order-level.', source: 'order_service.governed_otif_pct (weighted by order count)', misread: 'Line-level OTIF on the original promise date reads 2 to 3 points higher, and more when backorders rise. Contracts use this governed figure.' } },
          { label: 'Key Accounts Below OTIF Threshold', value: '7', sub: 'Last complete week, selected DCs', tone: 'bad', why: { meaning: 'Top-50 accounts whose trailing 4-week OTIF is under the 90% contract threshold.', formula: 'Count of key accounts with trailing 4-week governed OTIF < 90%.', source: 'order_service × key account contract terms', misread: 'Each one triggers a 2% credit on monthly invoiced revenue. That is the penalty exposure.' } },
          { label: 'Open Backorder Value', value: '$980,182', sub: 'First-shipment backorders unshipped at last week end', tone: 'bad', why: { meaning: 'Value of ordered goods that missed the first shipment and still have not shipped.', formula: 'Open backordered quantity × unit price, backorder_ship_date empty.', source: 'order_lines.open_backorder_value', misread: 'Over a range of weeks use the average week-end value. fct_otif_weekly.backorder_value_usd is week-end only.' } },
          { label: 'Freight Cost per Unit', value: '$0.47', sub: 'Selected DCs. Per-DC freight can differ slightly from the governed network figure', why: { meaning: 'All freight spend spread over the units shipped.', formula: '(Inbound + outbound + transfer freight) ÷ units shipped.', source: 'fct_freight_weekly', misread: 'An expedited second shipment counts in both expedite cost and split-shipment cost. Do not add them.' } },
        ],
        charts: [
          {
            id: 'bo',
            title: 'Open Backorder Value, Kessler vs. All Other Suppliers, Weekly',
            span: 2,
            hotspot: 'greenville',
            chart: { kind: 'areaStack', data: backorders, x: 'w', yFmt: 'usdK', yLabel: 'Open backorder value (USD)', marker: { x: weekLabel(13), label: 'Greenville move', hotspot: 'greenville' }, areas: [{ key: 'kessler', label: 'Kessler Fastening Co.', color: C.navy }, { key: 'others', label: 'All other suppliers', color: C.gray }] },
          },
          {
            id: 'heat',
            title: 'Governed OTIF by DC and Week, Heatmap',
            span: 2,
            hotspot: 'dc-west',
            chart: { kind: 'heatmap', rows: ['DC-East', 'DC-Central', 'DC-South', 'DC-West'], cols: COLS, values: governedHeat, min: 70, max: 97, marker: { x: COLS[14], label: 'Greenville move' } },
            views: [
              { id: 'gov', label: 'Governed (order-level)', chart: { kind: 'heatmap', rows: ['DC-East', 'DC-Central', 'DC-South', 'DC-West'], cols: COLS, values: governedHeat, min: 70, max: 97, marker: { x: COLS[14], label: 'Greenville move' } } },
              { id: 'line', label: 'Line-level, original promise', trap: 'line-otif', chart: { kind: 'heatmap', rows: ['DC-East', 'DC-Central', 'DC-South', 'DC-West'], cols: COLS, values: lineHeat, min: 70, max: 97, marker: { x: COLS[14], label: 'Greenville move' } } },
            ],
            insight: 'DC-West dips in mid-August are the planned five-day racking shutdown: orders were rerouted through DC-Central with accepted +2 day promise dates.',
          },
        ],
      },
      {
        id: 'service',
        label: 'Service & Supply',
        heading: 'Service & Supply',
        intro: 'DC-East service and Kessler’s Greenville plant, selected weeks.',
        kpis: [
          { label: 'OTIF %, Selected DCs', value: '80.5%', sub: 'Governed OTIF at DC-East, selected weeks', why: { meaning: 'Governed order-level OTIF for DC-East only.', formula: 'governed_otif_pct where dc_id = DC-East.', source: 'order_service', misread: 'DC-East is where Kessler’s Greenville POs land. The other DCs are near 95%.' } },
          { label: 'In-Full %, Selected DCs', value: '81.4%', sub: 'First shipment in full at DC-East, selected weeks', why: { meaning: 'Share of DC-East orders whose first shipment had every line.', formula: 'Orders with a complete first shipment ÷ orders shipped.', source: 'order_service', misread: 'In-full is the half of OTIF that broke. One backordered line fails the whole order.' } },
          { label: 'Kessler On-Time %, Greenville', value: '56.4%', sub: 'Greenville POs received on time, selected weeks', tone: 'bad', why: { meaning: 'How often Kessler’s new plant delivers by the promised date.', formula: 'POs received by promised date ÷ POs received, ship_from_location = Greenville.', source: 'purchase_orders.supplier_on_time_pct', misread: 'The weekly supplier scorecard blends Greenville with the Midwest warehouse, which hides the problem. Split by ship_from.' } },
        ],
        charts: [
          {
            id: 'box',
            title: 'Kessler PO Lead Time by Ship-From',
            hotspot: 'greenville',
            chart: {
              kind: 'box',
              xMax: 60,
              xLabel: 'Days from order to receipt',
              rows: [
                { label: 'Greenville into DC-East', min: 12, q1: 30, med: 36, q3: 42, max: 59, outliers: [3, 5, 9, 11], promised: 37 },
                { label: 'Midwest into DC-Central', min: 12, q1: 19, med: 21, q3: 23, max: 30, outliers: [3, 4, 9, 10, 11, 31, 32], promised: 25 },
              ],
            },
          },
          {
            id: 'ctrl',
            title: 'Weekly OTIF vs. Normal Range, Selected DCs (Control Chart)',
            chart: { kind: 'control', data: control, x: 'w', y: 'otif', center: 93.3, ucl: 94.0, lcl: 92.6, yDomain: [86, 100], marker: { x: weekLabel(13), label: 'Greenville move' } },
            views: [
              { id: 'gov', label: 'Governed explore', chart: { kind: 'control', data: control, x: 'w', y: 'otif', center: 93.3, ucl: 94.0, lcl: 92.6, yDomain: [86, 100], marker: { x: weekLabel(13), label: 'Greenville move' } } },
              { id: 'weekly', label: 'Weekly table', trap: 'weekly-table', chart: { kind: 'control', data: controlWeekly, x: 'w', y: 'otif', center: 94.9, ucl: 95.6, lcl: 94.2, yDomain: [86, 100], marker: { x: weekLabel(13), label: 'Greenville move' } } },
            ],
          },
        ],
      },
      {
        id: 'inventory',
        label: 'Inventory & Freight',
        heading: 'Inventory & Freight',
        intro: 'Stockouts since the ABC reclass job paused, and where freight cost is rising.',
        kpis: [
          { label: 'Stockout Rate, Actual-A SKUs', value: '5.3%', sub: 'Actual-A = top 80% of revenue in the last 90 days', tone: 'bad', why: { meaning: 'How often the SKUs that really drive revenue are out of stock.', formula: '% of SKU-DC-days with zero available units, SKUs with demand in the last 30 days, actual velocity class A.', source: 'fct_inventory_daily', misread: 'Report by both system ABC class and actual velocity class. They have drifted apart.' } },
          { label: 'SKUs in Wrong ABC Class', value: '2,840', sub: 'SKU-DC pairs where system class differs from actual velocity class', tone: 'bad', why: { meaning: 'Items the planning system still treats as slow movers even though they now sell fast (and the reverse).', formula: 'Count of SKU-DC pairs where dim_sku.system_abc_class ≠ actual velocity class.', source: 'dim_sku (abc_last_refreshed)', misread: 'The nightly reclass job was paused for the ERP cutover (INV-3307) and never restarted, so classes are frozen.' } },
          { label: 'Expedite % of Freight', value: '13.9%', sub: 'Selected DCs. Per-DC freight can differ slightly from the governed network figure', why: { meaning: 'Share of freight spend paid for rush shipping.', formula: 'Expedited freight ÷ total freight.', source: 'fct_freight_weekly', misread: 'Expedites over $5K need approval and bill to the requesting DC. DC-East is driving the rise.' } },
        ],
        charts: [
          {
            id: 'stockout',
            title: 'Stockout Rate by System ABC Class, Before vs. Since ABC Job Paused',
            hotspot: 'abc-pause',
            chart: {
              kind: 'stackedBarLine',
              grouped: true,
              labels: true,
              x: 'cls',
              yFmt: 'pct1',
              yLabel: 'Stockout rate',
              data: [
                { cls: 'Class A', before: 2.0, since: 2.2 },
                { cls: 'Class B', before: 2.2, since: 2.5 },
                { cls: 'Class C', before: 2.1, since: 13.8 },
              ],
              bars: [
                { key: 'before', label: 'Before ABC job paused', color: C.lgray },
                { key: 'since', label: 'Since ABC job paused', color: C.navy },
              ],
            },
          },
          {
            id: 'freight',
            title: 'Freight Cost per Unit by Component, Weekly',
            chart: {
              kind: 'stackedBarLine',
              x: 'w',
              yFmt: 'usd2',
              yLabel: 'Freight cost per unit (USD)',
              data: freight,
              bars: [
                { key: 'inbound', label: 'Inbound', color: C.navy },
                { key: 'outbound', label: 'Outbound', color: C.brown },
                { key: 'transfer', label: 'Transfer', color: C.lgray },
              ],
            },
          },
        ],
      },
    ],
  },
  report: {
    title: 'Stellwood Supply Operations',
    slides: [
      { kind: 'title', tag: 'Operations review', title: 'Greenville Supply Recovery: What to Change', subtitle: 'Kessler Fastening’s move to its Greenville plant', snapshot: 'Point-in-time snapshot: data through Nov 15, 2026. The dashboard refreshes daily.', body: 'Since Kessler moved East Coast production to Greenville, DC-East OTIF fell below the contract threshold and backorders grew tenfold. We will move eligible SKUs to the approved alternate supplier, restart the ABC reclass job and cap DC-East expedites.' },
      {
        kind: 'chart',
        tag: 'What broke',
        title: 'DC-East OTIF fell from 95% to as low as 74%; the other three DCs held near 95%',
        chartTitle: 'Governed OTIF by DC, last 8 weeks vs. prior 12-week baseline',
        chart: { kind: 'stackedBarLine', grouped: true, labels: true, x: 'dc', yFmt: 'pct1', data: [{ dc: 'DC-East', base: 94.8, last8: 80.5 }, { dc: 'DC-Central', base: 95.4, last8: 95.3 }, { dc: 'DC-South', base: 95.3, last8: 95.0 }, { dc: 'DC-West', base: 94.9, last8: 94.9 }], bars: [{ key: 'base', label: 'Prior 12 weeks', color: C.lgray }, { key: 'last8', label: 'Last 8 weeks', color: C.navy }] },
        means: 'The drop is isolated to the DC that receives Greenville POs. In-full failed, not on-time: one backordered Kessler line fails the whole order.',
        next: 'Size what it costs under the key account contracts.',
      },
      {
        kind: 'chart',
        tag: 'What it costs',
        title: 'Seven key accounts are below 90% OTIF, about $0.38M a month in contract credits',
        chartTitle: 'Monthly cost of the Greenville disruption',
        chart: { kind: 'bars', horizontal: true, fmt: 'usdM', max: 0.5, data: [{ label: 'Contract penalty credits', value: 0.38, color: C.red }, { label: 'Extra expedited freight', value: 0.17, color: C.navy }, { label: 'Split-shipment cost', value: 0.06, color: C.lgray }] },
        note: 'Penalty = 2% of monthly invoiced revenue for each top-50 account below 90% trailing 4-week OTIF.',
        means: 'The penalty credits alone exceed the expedite spend. Kessler said the ramp would normalize in 4 to 6 weeks; it is now 12.',
        next: 'The alternate supplier policy is already triggered.',
      },
      {
        kind: 'chart',
        tag: 'What each action is worth',
        title: 'Moving 204 Kessler SKUs to Tidecrest recovers the most, an estimated $0.41M a month',
        chartTitle: 'Estimated monthly value by action',
        chart: { kind: 'bars', horizontal: true, fmt: 'usdM', max: 0.5, data: [{ label: 'Switch 204 SKUs to Tidecrest', value: 0.41, color: C.navy }, { label: 'Restart ABC reclass job', value: 0.14, color: C.navy }, { label: 'Cap DC-East expedites', value: 0.08, color: C.navy }] },
        note: 'Tidecrest: ~12-day lead time, unit cost ~+6%. Policy allows it once primary on-time is below 80% for 4+ weeks.',
        means: 'Kessler on-time from Greenville has been 56% for more than 4 weeks, so the switch needs no new approval.',
        next: 'Owners and targets below.',
      },
      {
        kind: 'table',
        tag: 'Recommendations',
        title: 'Three changes bring DC-East back above the contract threshold',
        cols: ['Action', 'Owner', 'KPI today', 'Target'],
        rows: [
          { action: 'Move Kessler SKUs to Tidecrest', why: 'Why: Greenville on-time 56%, slides 2 to 4.', cells: ['Aisha Bello', 'Kessler on-time: 56.4%', 'DC-East OTIF 90%+'] },
          { action: 'Restart ABC reclass job', why: 'Why: Class C stockouts 13.8%, INV-3307 still open.', cells: ['Dev Kapoor', 'SKUs in wrong class: 2,840', 'Under 300'] },
          { action: 'Cap DC-East expedites', why: 'Why: expedite share 13.9% of freight.', cells: ['Frank Lombardi', 'Expedite share: 13.9%', '8%'] },
        ],
        footer: 'Next review: weekly until DC-East is above 90% for 4 straight weeks.',
      },
    ],
  },
  chips: [
    { label: 'Why is our OTIF metric broken?', chatId: 'otif' },
    { label: 'Analyze Greenville supplier transition impact', chatId: 'greenville' },
    { label: 'Calculate OTIF contract penalty costs', chatId: 'penalty' },
  ],
  chats: [
    {
      id: 'otif',
      title: 'Why OTIF Looks Broken',
      prompt: 'Why is our OTIF metric broken?',
      seconds: 11,
      steps: [
        { label: 'Comparing order_service.governed_otif_pct with order_service.line_otif_original_pct and fct_otif_weekly for the same weeks' },
        { label: 'Checking promise-date revisions (fct_sales_orders.customer_accepted_revision)' },
      ],
      answer: [
        'The metric isn’t broken: there are **three different OTIF numbers** in the warehouse and they disagree by design.',
        '**Governed OTIF** (order-level, customer-confirmed promise date, first shipment complete) is the one contracts use. Last 8 weeks: **89.3%** network, **80.5%** at DC-East.',
        '**Line-level OTIF on the original promise date** is a labelled alternate. It reads 2 to 3 points higher in a normal week and much higher now, because one backordered Kessler line fails its whole order but not the order’s other lines.',
        '**fct_otif_weekly** is a pre-aggregated table that can read differently for the same week. It is not used for reported OTIF.',
        'Also: DC-West’s mid-August dip is the planned racking shutdown. Promise dates were moved +2 days with written customer acceptance, so those orders count as on time.',
      ],
      metricId: 'otif',
    },
    {
      id: 'greenville',
      title: 'Greenville Supplier Transition',
      prompt: 'Analyze the Greenville supplier transition impact',
      seconds: 15,
      steps: [
        { label: 'Splitting Kessler POs by fct_purchase_orders.ship_from_location' },
        { label: 'Lead time distribution and on-time rate per ship-from', code: 'lead_days: p25, median, p75; on_time: ratio by ship_from where supplier = Kessler | box' },
        { label: 'Tracing late POs to backordered order lines at DC-East' },
      ],
      answer: [
        'Kessler moved East Coast production to its new **Greenville** plant about twelve weeks ago and said delays would normalize in 4 to 6 weeks. They haven’t.',
        'Greenville POs into DC-East arrive in a median **36 days** against a 37-day promise, with a long tail to 59 days, and only **56.4%** arrive on time. Kessler’s Midwest warehouse into DC-Central is unaffected: median 21 days, promise 25.',
        'Late Kessler parts become first-shipment backorders at DC-East. Open backorders went from about $100K to **$980K**, almost all Kessler, and DC-East governed OTIF fell to **74 to 81%**.',
        'The weekly supplier scorecard blends both ship-from locations, which is why Kessler still looked acceptable there.',
        'The approved alternate, **Tidecrest Fastener Supply**, covers 204 of these SKUs at ~12 days lead time and ~+6% unit cost. The policy trigger (primary on-time below 80% for 4+ weeks) has been met.',
      ],
      chart: { title: 'Open backorder value, Kessler vs. others', chart: { kind: 'areaStack', data: backorders, x: 'w', yFmt: 'usdK', areas: [{ key: 'kessler', label: 'Kessler Fastening Co.', color: C.navy }, { key: 'others', label: 'All other suppliers', color: C.gray }] } },
      metricId: 'bo',
    },
    {
      id: 'penalty',
      title: 'OTIF Contract Penalty Costs',
      prompt: 'Calculate the OTIF contract penalty costs',
      seconds: 9,
      steps: [
        { label: 'Computing trailing 4-week governed OTIF for each of the top 50 key accounts' },
        { label: 'Applying the 2% credit on monthly invoiced revenue where OTIF < 90%' },
      ],
      answer: [
        '**Seven** key accounts are below the 90% threshold on trailing 4-week order-level OTIF, all served from DC-East.',
        'At 2% of their monthly invoiced revenue, penalty exposure is about **$0.38M a month**. Add roughly $0.17M of extra expedited freight and $0.06M of split-shipment cost.',
        'Note the contract uses the customer-confirmed promise date, including revisions accepted in writing, so DC-West’s shutdown orders do not count against us.',
      ],
      metricId: 'pen',
    },
  ],
  metrics: [
    { id: 'otif', name: 'OTIF % (Governed)', value: '89.3%', fresh: '14h ago', kind: 'catalog', definition: 'Order-level. On time = delivered on or before the customer-confirmed promise date (the revised date if the customer accepted it). In full = the first shipment is complete for every line. order_service.governed_otif_pct, weighted by order count.' },
    { id: 'bo', name: 'Open Backorder Value', value: '$980K', fresh: '14h ago', kind: 'catalog', definition: 'Open backordered quantity × unit price, where the line was backordered on the first shipment and backorder_ship_date is empty. Point-in-time as of yesterday.' },
    { id: 'fcpu', name: 'Freight Cost per Unit', value: '$0.47', fresh: '14h ago', kind: 'catalog', definition: '(Inbound + outbound + transfer freight) ÷ units shipped, from fct_freight_weekly.' },
    { id: 'kot', name: 'Kessler On-Time % (Greenville)', value: '56%', fresh: '14h ago', kind: 'catalog', definition: 'Kessler POs received by the promised date ÷ POs received, ship_from_location = Greenville.' },
    { id: 'pen', name: 'Penalty Exposure', value: '$0.38M/mo', fresh: '1d ago', kind: 'custom', definition: 'Sum of key account monthly invoiced revenue × penalty_pct where trailing 4-week OTIF is below the 90% threshold.' },
  ],
  context: {
    title: 'Stellwood Supply operations definitions and operating notes',
    intro: 'Governed service, inventory, supplier and freight definitions, plus supplier, policy and DC notes from Supply Chain. Where an exact date matters, the note names the column that holds it.',
    metrics: [
      ['OTIF', 'Order-level. On time = delivered by the customer-confirmed promise date (revised if accepted). In full = the first shipment is complete for every line.', 'Contracts use order_service.governed_otif_pct. Line-level OTIF on the original promise date is a labeled alternate: 2 to 3 points higher in a normal week.'],
      ['Fill rate', 'Units shipped on the first shipment / units ordered.', 'Line fill rate is order_service.line_fill_rate_pct.'],
      ['Backorder value', 'Open backordered quantity x unit price.', 'fct_otif_weekly.backorder_value_usd is the value open at the end of each week.'],
      ['Stockout rate', '% of SKU-DC-days with zero available units, for SKUs with demand in the trailing 30 days.', 'Report by system ABC class and by actual velocity class.'],
      ['Inventory turns, days on hand', 'Trailing 90-day COGS, annualized / month-end inventory value.', 'fct_inventory_monthly.'],
      ['Actual velocity class', 'ABC recomputed from trailing 90-day revenue (80 / 15 / 5).', 'Compare against dim_sku.system_abc_class.'],
      ['Supplier on-time delivery, lead time', 'POs received by the promised date / POs received.', 'The weekly scorecard blends ship-from locations unless you split by ship_from.'],
      ['Freight cost per unit', '(Inbound + outbound + transfer freight) / units shipped.', 'An expedited second shipment counts in both expedite and split-shipment cost.'],
      ['Penalty exposure', 'Key account monthly invoiced revenue x penalty_pct where trailing 4-week OTIF is below threshold.', ''],
    ],
    sections: [
      {
        heading: 'Policies and standards',
        paras: [
          'Key account contract terms. Top 50 accounts: OTIF measured on trailing 4 weeks, order-level. Below 90% = 2% credit on monthly invoiced revenue. Revised promise dates count if the customer accepted in writing.',
          'Approved alternate supplier list. Tidecrest Fastener Supply approved for 204 Kessler SKUs (bridge_alt_supplier). Lead time ~12 days, unit cost ~+6%. Use when primary on-time drops below 80% for 4+ weeks. Aisha Bello.',
          'Inventory policy. ABC by trailing 90-day revenue, refreshed by the nightly reclass job. Safety stock is 14 days of demand on every class. Carrying cost 22% per year. Dev Kapoor.',
          'Expedite approval policy. Any expedite over $5K needs approval: Frank Lombardi for DC-East, Glen Hartley for the other DCs.',
        ],
      },
      {
        heading: 'Recent notes',
        paras: [
          'Supplier email from Kessler Fastening. Moving production for East Coast shipments to our new Greenville plant (about twelve weeks ago). Expect minor delays during ramp, should normalize in 4 to 6 weeks. Midwest warehouse unaffected.',
          'IT ticket INV-3307. Paused nightly ABC reclass job during ERP upgrade cutover (dim_sku.abc_last_refreshed). Restart after cutover. Status: open.',
          'DC-West shutdown plan. Racking upgrade, five days, about three weeks ago. All West orders route via DC-Central. Promise dates +2 days, acceptances logged.',
        ],
      },
    ],
    owners: 'Monica Reyes (VP Supply Chain), Dev Kapoor (Director Inventory Planning), Aisha Bello (Procurement Manager), Frank Lombardi (DC-East GM), Glen Hartley (Transportation Manager).',
  },
  lineage: {
    queries: ['order_service', 'order_lines', 'purchase_orders', 'inventory_daily', 'freight_weekly', 'shipments_outbound'],
    tables: [
      { name: 'fct_sales_orders', rows: '412,880 rows' },
      { name: 'fct_order_lines', rows: '1,904,312 rows' },
      { name: 'fct_purchase_orders', rows: '18,604 rows' },
      { name: 'fct_inventory_daily', rows: '7,316,050 rows' },
      { name: 'fct_freight_weekly', rows: '104 rows' },
      { name: 'dim_sku', rows: '12,410 rows' },
    ],
    steps: ['Governed OTIF', 'Promise revisions', 'Open backorders', 'Velocity reclass', 'Freight components', 'Penalty exposure'],
    outputs: ['t_otif', 't_key_accts', 't_backorder', 't_fcpu', 't_bo_supplier', 't_heat', 't_east', 't_infull', 't_kessler_lead', 't_ctrl', 't_stockout', 't_freight'],
  },
  workflow: { name: 'Stellwood Greenville Story Dashboard Refresh', status: 'Not run yet', ran: '', trigger: 'Weekly · Mondays' },
  hotspots: [
    { id: 'greenville', title: 'Kessler moves to Greenville', when: 'About twelve weeks ago (week of Aug 23)', body: 'Kessler Fastening moved East Coast production to a new plant. They promised 4 to 6 weeks of ramp delays. Twelve weeks on, only 56% of Greenville POs arrive on time, and the late parts turn into backorders at DC-East.', evidence: ['Backorders $100K → $980K', 'DC-East OTIF down to 74%', 'Median lead 36 days'], chatId: 'greenville' },
    { id: 'dc-west', title: 'DC-West’s dip was planned', when: 'Mid-August, five days', body: 'A racking upgrade closed DC-West. Orders went through DC-Central and customers accepted +2 day promise dates in writing, so governed OTIF barely moved. This is noise, not the story.', evidence: ['93% for two weeks', 'Revisions accepted', 'Not a supplier issue'], chatId: 'otif' },
    { id: 'abc-pause', title: 'The ABC job never restarted', when: 'ERP cutover, ticket INV-3307', body: 'The nightly job that reclassifies SKUs by sales velocity was paused for the ERP upgrade and is still off. Fast-moving SKUs stuck in class C get monthly min/max reviews, so they run out.', evidence: ['Class C stockouts 2.1% → 13.8%', '2,840 SKUs misclassified', 'Ticket still open'], chatId: 'otif' },
  ],
  traps: [
    { id: 'line-otif', title: 'Line-level OTIF flatters the problem', body: 'Counting lines on the original promise date hides backorders: one late Kessler line fails the whole order, but the order’s other lines still count as perfect. DC-East looks several points healthier here than in the contract figure.', fix: 'Use governed order-level OTIF, as the contracts do.' },
    { id: 'weekly-table', title: 'fct_otif_weekly is not the reported number', body: 'The pre-aggregated weekly table reads about 1.5 points higher than the governed explore for the same weeks and is not used for reported OTIF.', fix: 'Use order_service.governed_otif_pct.' },
  ],
}
