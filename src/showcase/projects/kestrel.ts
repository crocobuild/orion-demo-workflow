import { between, bridgeFrom, round } from '../engine'
import type { Check, Project } from '../types'

const B = (r: () => number, lo: number, hi: number, d = 0) => round(between(r, lo, hi), d)
const C = (name: string, rule: string, cite: string, test: Check['test']): Check => ({ name, rule, cite, test })
const CLIENTS = ['Atlas Mattress', 'Bloom & Basil', 'Cinder Coffee Roasters', 'Driftwood Apparel', 'Evergreen Vitamins', 'Foxglove Beauty', 'Granite Gear Co', 'Halcyon Sleep', 'Indigo Denim', 'Juniper Home', 'Keystone Supplements', 'Lark Luggage', 'Mosaic Rugs', 'Nomad Coolers', 'Oriel Eyewear', 'Pinecone Toys', 'Quill Stationery', 'Rook Chess Club', 'Sable Fragrance', 'Tern Running', 'Umber Leather', 'Vesper Wine Club', 'Wren Kitchenware', 'Yarrow Herbal', 'Zephyr Fans', 'Arbor Dog Treats', 'Beacon Bikes', 'Cove Swimwear', 'Delta Hydration', 'Ember Grills', 'Fable Books', 'Grove Candles', 'Hatch Baby', 'Isle Surf', 'Jolt Energy', 'Kiln Ceramics', 'Loom Socks', 'Mantle Watches', 'Nectar Smoothies', 'Otter Outerwear', 'Pebble Phone Cases', 'Quartz Water', 'Ridge Wallets', 'Sprig Plant Co', 'Tidal Towels', 'Uplift Yoga', 'Vale Skincare', 'Woolly Blankets']

export const kestrel: Project = {
  id: 'kestrel',
  name: 'Kestrel Performance',
  segment: '1b · Performance & retail-media agency',
  icp: 'A 160-person performance and affiliate agency with 48 DTC and CPG clients, an Improvado-fed BigQuery warehouse and a 4-person analytics team.',
  color: '#0f766e',
  warehouse: 'BigQuery',
  description: '48 clients across Meta, Google, Amazon, Walmart, Instacart and three affiliate networks, all landing in BigQuery.',
  entityNoun: 'clients',
  names: CLIENTS,
  owners: ['Jordan P. (AM)', 'Alexis K. (AM)', 'Sam O. (AM)', 'Riley M. (AM)', 'Casey T. (AM)', 'Morgan D. (AM)'],
  workflows: [
    {
      id: 'pacing',
      name: 'Daily budget-pacing alert',
      kind: 'common',
      summary: 'At 7am every client’s month-to-date spend is checked against its plan. AMs only hear about the ones off track.',
      cadence: 'Daily 7:00',
      trigger: 'Daily schedule',
      onePer: 'client',
      sendsTo: 'Owning account manager in Slack',
      alertIf: 'Pace outside 90–110%, a campaign stops spending, or month-end projection exceeds budget',
      deliverable: 'Slack alert',
      approval: false,
      n: 48,
      sources: [
        { name: 'spend_daily', table: 'kestrel-dw.marts.fct_spend_daily', fields: ['client_id', 'platform', 'campaign_id', 'date', 'spend'], rows: '3.8M' },
        { name: 'budget_plan', table: 'kestrel-dw.ops.budget_plan', fields: ['client_id', 'month', 'platform', 'budget'], rows: '2,304' },
      ],
      checks: [
        C('Pacing band', 'MTD spend ÷ expected MTD within 90–110%', 'Kestrel pacing SOP', (e) => (e.v.pace < 90 || e.v.pace > 110 ? { result: 'fail', detail: `Pace ${e.v.pace}%` } : { result: 'pass', detail: `Pace ${e.v.pace}%` })),
        C('Dark campaigns', 'No active campaign with $0 spend for 24h', 'Kestrel pacing SOP', (e) => (e.v.dark > 0 ? { result: 'fail', detail: `${e.v.dark} campaign(s) stopped spending` } : { result: 'pass', detail: 'All spending' })),
      ],
      cols: [
        { key: 'budget', label: 'Monthly budget', fmt: 'usdK', trace: { table: 'budget_plan', column: 'budget', expr: 'SUM(budget)', filter: "month = '2026-12'" } },
        { key: 'mtd', label: 'Spend MTD', fmt: 'usdK', trace: { table: 'fct_spend_daily', column: 'spend', expr: 'SUM(spend)', filter: "date BETWEEN '2026-12-01' AND CURRENT_DATE() - 1" } },
        { key: 'pace', label: 'Pace', fmt: 'pct1', trace: { table: 'derived', column: 'pace', expr: 'mtd / (budget × days_elapsed / days_in_month)' } },
        { key: 'proj', label: 'Projected month-end', fmt: 'usdK', trace: { table: 'derived', column: 'projected', expr: 'mtd + avg_spend_last_7d × days_remaining' } },
      ],
      row: (_i, r) => {
        const budget = B(r, 30000, 480000)
        const pace = r() < 0.2 ? (r() < 0.5 ? B(r, 60, 89, 1) : B(r, 111, 141, 1)) : B(r, 91, 109, 1)
        const dark = r() < 0.08 ? 1 + Math.floor(r() * 3) : 0
        const v = { budget, pace, dark, mtd: round(budget * 0.21 * (pace / 100)), proj: round(budget * (pace / 100)) }
        if (dark) return { v, status: 'alert', note: `${dark} campaign(s) stopped spending overnight (Meta ad set disapproved)` }
        if (pace < 90) return { v, status: 'alert', note: `Under-pacing ${pace}%: about ${Math.round((100 - pace) / 100 * budget / 1000)}K left on the table` }
        if (pace > 110) return { v, status: 'alert', note: `Over-pacing ${pace}%: budget gone by the 26th` }
        return { v, status: 'quiet', note: 'On pace' }
      },
      narrative: (e) => [`Spent [[mtd]] of [[budget]] month to date, a pace of [[pace]]. Projected month-end: [[proj]].${e.v.dark ? ` ${e.v.dark} campaign(s) have not spent in 24 hours.` : ''}`],
    },
    {
      id: 'weekly-brief',
      name: 'Weekly client performance brief',
      kind: 'common',
      summary: 'Every Monday each client gets a written brief on last week, drafted by Orion and approved by the AM.',
      cadence: 'Every Monday 9:00',
      trigger: 'Weekly schedule',
      onePer: 'client',
      sendsTo: 'AM for approval, then the client’s marketing lead',
      alertIf: 'ROAS drops more than 15% week over week (held for review)',
      deliverable: 'Email brief + 6-slide PDF',
      approval: true,
      n: 48,
      sources: [
        { name: 'perf_daily', table: 'kestrel-dw.marts.fct_performance_daily', fields: ['client_id', 'platform', 'date', 'spend', 'conversions', 'revenue'], rows: '4.6M' },
        { name: 'creative', table: 'kestrel-dw.marts.fct_creative_daily', fields: ['client_id', 'ad_id', 'thumbstop_rate', 'ctr'], rows: '9.1M' },
        { name: 'targets', table: 'kestrel-dw.ops.client_targets', fields: ['client_id', 'roas_target', 'cpa_target'], rows: '48' },
      ],
      checks: [C('Week-over-week drop', 'ROAS change ≥ −15%', 'Client success playbook', (e) => (e.v.wow >= -15 ? { result: 'pass', detail: `${e.v.wow}% WoW` } : { result: 'warn', detail: `${e.v.wow}% WoW: held for AM` }))],
      cols: [
        { key: 'spend', label: 'Spend', fmt: 'usdK', trace: { table: 'fct_performance_daily', column: 'spend', expr: 'SUM(spend)', filter: 'last full week' } },
        { key: 'rev', label: 'Revenue', fmt: 'usdK', trace: { table: 'fct_performance_daily', column: 'revenue', expr: 'SUM(revenue)', filter: 'last full week', def: '7-day click, 1-day view' } },
        { key: 'roas', label: 'ROAS', fmt: 'x', trace: { table: 'derived', column: 'roas', expr: 'revenue / spend' } },
        { key: 'wow', label: 'ROAS WoW', fmt: 'pct1', trace: { table: 'derived', column: 'roas_wow', expr: '(roas_w − roas_w−1) / roas_w−1' } },
        { key: 'cpa', label: 'CPA', fmt: 'usd2', trace: { table: 'derived', column: 'cpa', expr: 'spend / conversions' } },
      ],
      row: (_i, r) => {
        const spend = B(r, 8000, 120000)
        const roas = B(r, 1.4, 6.2, 2)
        const wow = r() < 0.15 ? B(r, -38, -16, 1) : B(r, -12, 22, 1)
        const v = { spend, roas, wow, rev: round(spend * roas), cpa: B(r, 18, 140, 2) }
        return wow < -15 ? { v, status: 'review', note: `ROAS ${wow}% WoW: brief held so the AM can add context` } : { v, status: 'sent', note: 'Approved by AM and sent Monday 9:14' }
      },
      narrative: (e) => [
        'Last week you spent [[spend]] and drove [[rev]] in revenue, a ROAS of [[roas]] ([[wow]] vs the week before). Cost per acquisition was [[cpa]].',
        e.v.wow < -15 ? 'The drop came from Meta prospecting after the creative refresh on Tuesday; retargeting held steady. We have paused the two weakest new ads and restored last month’s winners.' : 'Google Shopping carried the week, and the new UGC creative on Meta lifted click-through by 18%. Next week we will move 10% of budget toward the best-performing ad sets.',
      ],
    },
    {
      id: 'retail-review',
      name: 'Cross-retailer business review',
      kind: 'common',
      distinct: true,
      summary: 'Monthly, each brand client gets one review across Amazon, Walmart, Instacart and Kroger, with the networks put side by side.',
      cadence: 'Monthly, 3rd business day (quarterly deck in week 1)',
      trigger: 'Month close',
      onePer: 'brand client',
      sendsTo: 'AM for review, then client e-commerce lead',
      alertIf: 'A network’s ROAS falls 30%+ below the client’s cross-network average',
      deliverable: '10-slide deck',
      approval: true,
      n: 26,
      names: CLIENTS.slice(0, 26),
      sources: [
        { name: 'amazon_ads', table: 'kestrel-dw.retail.amazon_sp_sb_sd', fields: ['client_id', 'date', 'cost', 'sales_14d', 'ntb_orders'], rows: '7.2M' },
        { name: 'walmart', table: 'kestrel-dw.retail.walmart_connect', fields: ['client_id', 'date', 'ad_spend', 'attributed_sales_14d'], rows: '1.9M' },
        { name: 'instacart', table: 'kestrel-dw.retail.instacart_ads', fields: ['client_id', 'date', 'spend', 'attributed_sales'], rows: '880K' },
        { name: 'kroger', table: 'kestrel-dw.retail.kroger_pm', fields: ['client_id', 'date', 'spend', 'sales'], rows: '410K' },
      ],
      checks: [C('Weak network', 'Network ROAS ≥ 70% of cross-network average', 'Retail media playbook §2', (e) => (Math.min(e.v.amz, e.v.wmt, e.v.ic, e.v.kr) >= 0.7 * e.v.avg ? { result: 'pass', detail: 'All networks within range' } : { result: 'warn', detail: 'One network 30%+ below average' }))],
      cols: [
        { key: 'amz', label: 'Amazon', fmt: 'x', trace: { table: 'amazon_sp_sb_sd', column: 'sales_14d', expr: 'SUM(sales_14d) / SUM(cost)', def: '14-day attribution, normalized' } },
        { key: 'wmt', label: 'Walmart', fmt: 'x', trace: { table: 'walmart_connect', column: 'attributed_sales_14d', expr: 'SUM(attributed_sales_14d) / SUM(ad_spend)', def: '14-day, normalized' } },
        { key: 'ic', label: 'Instacart', fmt: 'x', trace: { table: 'instacart_ads', column: 'attributed_sales', expr: 'SUM(attributed_sales) / SUM(spend)', def: 'Restated to 14-day' } },
        { key: 'kr', label: 'Kroger', fmt: 'x', trace: { table: 'kroger_pm', column: 'sales', expr: 'SUM(sales) / SUM(spend)', def: 'Restated to 14-day' } },
        { key: 'avg', label: 'Blended', fmt: 'x', trace: { table: 'derived', column: 'blended_roas', expr: 'Σ sales / Σ spend across 4 networks' } },
      ],
      row: (_i, r) => {
        const amz = B(r, 2.4, 6.8, 2), wmt = B(r, 1.6, 5.9, 2), ic = B(r, 1.2, 5.4, 2), kr = r() < 0.25 ? B(r, 0.8, 1.9, 2) : B(r, 1.8, 5.1, 2)
        const avg = round(amz * 0.55 + wmt * 0.22 + ic * 0.15 + kr * 0.08, 2)
        const v = { amz, wmt, ic, kr, avg }
        const low = Math.min(amz, wmt, ic, kr)
        return low < 0.7 * avg ? { v, status: 'review', note: `${low === kr ? 'Kroger' : low === ic ? 'Instacart' : low === wmt ? 'Walmart' : 'Amazon'} ROAS 30%+ below average: reallocation slide added` } : { v, status: 'sent', note: 'Deck approved and sent' }
      },
      narrative: () => ['Blended across four retailers, ROAS was [[avg]]: Amazon [[amz]], Walmart [[wmt]], Instacart [[ic]] and Kroger [[kr]], all restated to the same 14-day definition so they can be compared.'],
    },
    {
      id: 'numbers-differ',
      name: '“Why our numbers differ” bridge',
      kind: 'signature',
      summary: 'A waterfall from what the ad platforms claim to what the client’s Shopify actually booked, one rule per step.',
      cadence: 'Monthly, and on demand when a client asks',
      trigger: 'Month close, or gap > 5%',
      onePer: 'client',
      sendsTo: 'AM, then the client’s finance or e-commerce lead',
      alertIf: 'More than 2% of the gap is unexplained',
      deliverable: '1-page reconciliation (PDF)',
      approval: true,
      n: 48,
      sources: [
        { name: 'platform_conversions', table: 'kestrel-dw.marts.fct_platform_conversions', fields: ['client_id', 'platform', 'order_id', 'conv_value', 'is_view_through', 'conv_ts_utc'], rows: '22M' },
        { name: 'shopify_orders', table: 'kestrel-dw.shopify.orders', fields: ['client_id', 'order_id', 'created_at_local', 'total_price', 'currency', 'financial_status'], rows: '14M' },
        { name: 'refunds', table: 'kestrel-dw.shopify.refunds', fields: ['order_id', 'amount', 'processed_at'], rows: '1.1M' },
        { name: 'fx', table: 'kestrel-dw.ref.fx_daily', fields: ['date', 'ccy', 'usd_rate'], rows: '38K' },
      ],
      checks: [
        C('Gap explained', 'Unexplained residual ≤ 2% of platform revenue', 'Reconciliation policy RP-2', (e) => (Math.abs(e.v.resid) <= 2 ? { result: 'pass', detail: `${e.v.resid}% unexplained` } : { result: 'fail', detail: `${e.v.resid}% unexplained: analyst review` })),
        C('Time zones aligned', 'Platform UTC timestamps shifted to store time zone', 'RP-2 §3', () => ({ result: 'pass', detail: 'Store TZ America/New_York' })),
      ],
      cols: [
        { key: 'plat', label: 'Platform-reported', fmt: 'usdK', trace: { table: 'fct_platform_conversions', column: 'conv_value', expr: 'SUM(conv_value)', filter: 'all platforms, month' } },
        { key: 'shop', label: 'Shopify net revenue', fmt: 'usdK', trace: { table: 'shopify.orders', column: 'total_price', expr: 'SUM(total_price × usd_rate) − refunds', filter: "financial_status IN ('paid','partially_refunded')" } },
        { key: 'gap', label: 'Gap', fmt: 'pct1', trace: { table: 'derived', column: 'gap', expr: '(platform − shopify) / shopify' } },
        { key: 'resid', label: 'Unexplained', fmt: 'pct1', trace: { table: 'derived', column: 'residual', expr: 'gap left after all bridge rules / platform' } },
      ],
      row: (_i, r) => {
        const plat = B(r, 180000, 2600000)
        const view = round(plat * between(r, 0.06, 0.16))
        const dup = round(plat * between(r, 0.03, 0.11))
        const tz = round(plat * between(r, -0.015, 0.015))
        const ref = round(plat * between(r, 0.02, 0.06))
        const fx = round(plat * between(r, -0.01, 0.01))
        const resid = r() < 0.12 ? B(r, 2.2, 4.5, 1) : B(r, -1.4, 1.6, 1)
        const shop = round(plat - view - dup + tz - ref + fx - (plat * resid) / 100)
        const v = { plat, view, dup, tz, ref, fx, resid, shop, gap: round(((plat - shop) / shop) * 100, 1) }
        return Math.abs(resid) > 2 ? { v, status: 'flag', note: `${resid}% still unexplained: likely untracked wholesale orders` } : { v, status: 'sent', note: 'Bridge ties out: sent to client finance' }
      },
      narrative: () => ['The ad platforms claimed [[plat]] in revenue; Shopify booked [[shop]] net. The [[gap]] gap is explained step by step below, leaving [[resid]] unexplained.'],
      bridgeTitle: 'From platform-reported revenue to Shopify revenue',
      bridgeUnit: 'usdK',
      bridge: (e) => bridgeFrom(['Platform-reported revenue', e.v.plat, 'Σ conv_value across Meta, Google, TikTok', 61204], [
        ['View-through conversions', -e.v.view, 'is_view_through = TRUE removed (client counts clicks only)', 18322],
        ['Same order claimed by 2+ platforms', -e.v.dup, 'order_id matched across platforms, counted once', 9140],
        ['Time-zone shift (UTC → store time)', e.v.tz, 'conv_ts_utc converted to America/New_York at month edges', 1288],
        ['Refunds and cancellations', -e.v.ref, 'shopify.refunds within the month', 4417],
        ['Currency conversion', e.v.fx, 'fx_daily on order date, not report date', 732],
        ['Unexplained', -round((e.v.plat * e.v.resid) / 100), 'Residual: shown, never hidden', 0],
      ], 'Shopify net revenue', 'shopify.orders, paid and partially refunded'),
    },
    {
      id: 'spend-invoice',
      name: 'Spend-to-invoice check',
      kind: 'signature',
      summary: 'Before billing, every client’s invoice is rebuilt from platform spend, credits, FX and the fee schedule, and compared with the draft.',
      cadence: 'Monthly, 1st business day',
      trigger: 'Month close',
      onePer: 'client',
      sendsTo: 'Finance (Kestrel), then client billing contact',
      alertIf: 'Rebuilt invoice differs from the draft by more than $50',
      deliverable: 'Invoice backup (PDF + CSV)',
      approval: true,
      n: 48,
      sources: [
        { name: 'platform_spend', table: 'kestrel-dw.marts.fct_spend_daily', fields: ['client_id', 'platform', 'date', 'spend', 'currency'], rows: '3.8M' },
        { name: 'platform_credits', table: 'kestrel-dw.billing.platform_credits', fields: ['client_id', 'platform', 'amount', 'reason'], rows: '1,912' },
        { name: 'fee_schedule', table: 'kestrel-dw.billing.fee_schedule', fields: ['client_id', 'pct_of_spend', 'min_fee', 'tech_fee'], rows: '48' },
        { name: 'draft_invoices', table: 'kestrel-dw.billing.netsuite_draft_invoices', fields: ['client_id', 'month', 'line', 'amount'], rows: '3,140' },
      ],
      checks: [
        C('Draft matches rebuild', '|rebuilt − draft| ≤ $50', 'Finance policy FP-4', (e) => (Math.abs(e.v.var) <= 50 ? { result: 'pass', detail: `Variance $${Math.abs(e.v.var)}` } : { result: 'fail', detail: `Variance $${Math.abs(e.v.var).toLocaleString()}` })),
        C('Minimum fee applied', 'Fee ≥ contract minimum', 'Client MSA, fee schedule', () => ({ result: 'pass', detail: 'Applied' })),
      ],
      cols: [
        { key: 'spend', label: 'Media spend', fmt: 'usd', trace: { table: 'fct_spend_daily', column: 'spend', expr: 'SUM(spend × usd_rate)', filter: "month = '2026-11'" } },
        { key: 'rebuilt', label: 'Rebuilt invoice', fmt: 'usd', trace: { table: 'derived', column: 'rebuilt_total', expr: 'spend − credits + fee + tech_fee', def: 'Fee schedule v2026' } },
        { key: 'draft', label: 'Draft invoice', fmt: 'usd', trace: { table: 'netsuite_draft_invoices', column: 'amount', expr: 'SUM(amount)' } },
        { key: 'var', label: 'Variance', fmt: 'usd', trace: { table: 'derived', column: 'variance', expr: 'draft − rebuilt' } },
      ],
      row: (_i, r) => {
        const spend = B(r, 25000, 520000)
        const credits = r() < 0.3 ? B(r, 200, 6000) : 0
        const fee = round(spend * between(r, 0.08, 0.15))
        const tech = 1500
        const rebuilt = spend - credits + fee + tech
        const v_ = r() < 0.17 ? B(r, 380, 9200) * (r() < 0.6 ? 1 : -1) : B(r, -40, 40)
        const v = { spend, credits, fee, tech, rebuilt, var: v_, draft: rebuilt + v_ }
        if (Math.abs(v_) > 50) return { v, status: 'flag', note: v_ > 0 ? `Draft over-bills by $${Math.round(v_).toLocaleString()}: Google credit not applied` : `Draft under-bills by $${Math.round(-v_).toLocaleString()}: Amazon DSP spend missing` }
        return { v, status: 'sent', note: 'Ties out: backup attached to invoice' }
      },
      narrative: () => ['Media spend was [[spend]]. Rebuilt from spend, credits and the fee schedule, the invoice should be [[rebuilt]]; the draft says [[draft]], a variance of [[var]].'],
      bridgeTitle: 'From platform spend to the invoice total',
      bridgeUnit: 'usd',
      bridge: (e) => bridgeFrom(['Platform spend (USD)', e.v.spend, 'fct_spend_daily × fx_daily', 81244], [
        ['Platform credits', -e.v.credits, 'billing.platform_credits', 3],
        ['Agency fee', e.v.fee, 'fee_schedule.pct_of_spend (MSA §4)', 1],
        ['Technology fee', e.v.tech, 'fee_schedule.tech_fee', 1],
      ], 'Rebuilt invoice', 'Compared with NetSuite draft'),
    },
    {
      id: 'clawback',
      name: 'Affiliate commission clawback finder',
      kind: 'signature',
      summary: 'Finds orders returned or cancelled after a publisher was paid, traced order by order, and builds the reversal file before the locking period ends.',
      cadence: 'Monthly, 10 days before each network’s lock date',
      trigger: 'Network lock date approaching',
      onePer: 'affiliate client',
      sendsTo: 'Affiliate manager, then the network (reversal upload)',
      alertIf: 'Reversible commission > $500 with fewer than 10 days to lock',
      deliverable: 'Reversal CSV + summary',
      approval: true,
      n: 22,
      names: CLIENTS.slice(4, 26),
      sources: [
        { name: 'network_actions', table: 'kestrel-dw.affiliate.network_actions', fields: ['client_id', 'network', 'action_id', 'order_id', 'publisher_id', 'commission', 'locking_date', 'state'], rows: '2.7M' },
        { name: 'shopify_orders', table: 'kestrel-dw.shopify.orders', fields: ['order_id', 'cancelled_at', 'financial_status'], rows: '14M' },
        { name: 'refunds', table: 'kestrel-dw.shopify.refunds', fields: ['order_id', 'amount', 'processed_at'], rows: '1.1M' },
      ],
      checks: [
        C('Inside locking period', 'Reversals only for actions not yet locked', 'Network terms (e.g. action locking date)', (e) => (e.v.days >= 3 ? { result: 'pass', detail: `${e.v.days} days to lock` } : { result: 'warn', detail: `Only ${e.v.days} days left` })),
        C('Order really refunded', 'Refund or cancel recorded in Shopify', 'Client affiliate policy §6', () => ({ result: 'pass', detail: 'Every row has a refund or cancel record' })),
      ],
      cols: [
        { key: 'paid', label: 'Commission pending', fmt: 'usd', trace: { table: 'network_actions', column: 'commission', expr: "SUM(commission) WHERE state = 'pending'" } },
        { key: 'orders', label: 'Reversible orders', fmt: 'int', trace: { table: 'shopify.orders', column: 'order_id', expr: 'COUNT(order_id) with refund or cancel', filter: 'joined on order_id' } },
        { key: 'claw', label: 'Clawback', fmt: 'usd', trace: { table: 'network_actions', column: 'commission', expr: 'SUM(commission) for reversible orders' } },
        { key: 'days', label: 'Days to lock', fmt: 'days', trace: { table: 'network_actions', column: 'locking_date', expr: 'MIN(locking_date) − today' } },
      ],
      row: (_i, r) => {
        const paid = B(r, 6000, 140000)
        const ret = round(paid * between(r, 0.03, 0.12))
        const can = round(paid * between(r, 0.01, 0.04))
        const dup = round(paid * between(r, 0, 0.015))
        const claw = ret + can + dup
        const days = Math.floor(between(r, 1, 21))
        const v = { paid, ret, can, dup, claw, days, orders: Math.round(claw / between(r, 6, 18)) }
        if (claw > 500 && days < 10) return { v, status: 'alert', note: `$${Math.round(claw).toLocaleString()} recoverable, locks in ${days} days: upload today` }
        return { v, status: 'review', note: 'Reversal file ready for the affiliate manager' }
      },
      narrative: () => ['[[paid]] in commission is still pending. [[orders]] of those orders were refunded or cancelled, so [[claw]] can be reversed before the lock date in [[days]].'],
      bridgeTitle: 'From pending commission to valid commission',
      bridgeUnit: 'usd',
      bridge: (e) => bridgeFrom(['Pending commission', e.v.paid, "network_actions WHERE state = 'pending'", 8812], [
        ['Refunded orders', -e.v.ret, 'shopify.refunds joined on order_id', 412],
        ['Cancelled orders', -e.v.can, 'orders.cancelled_at IS NOT NULL', 98],
        ['Duplicate or test orders', -e.v.dup, 'same order_id credited twice / test SKUs', 7],
      ], 'Valid commission', 'Reversal file = pending − valid'),
    },
  ],
}
