import { between, bridgeFrom, round } from '../engine'
import type { Check, Entity, Project } from '../types'

const B = (r: () => number, lo: number, hi: number, d = 0) => round(between(r, lo, hi), d)
const BRANDS = ['Brightwell Foods', 'Pacific Pet Co', 'Oakline Home', 'Sunfield Snacks', 'Harbor & Vine', 'Coastline Coffee', 'Meadowgrain Bakery', 'Kinfolk Kids', 'Tidewater Beverages', 'Northpeak Outdoor', 'Glow Theory Skincare', 'Summit Nutrition', 'Fernhill Organics', 'Bluejay Cleaning', 'Ridgeback Tools', 'Lumi Baby', 'Copperleaf Tea', 'Velvet Crumb', 'Ironclad Fitness', 'Daybreak Cereal', 'Saltmarsh Seafood', 'Wildroot Hair', 'Parlor Ice Cream', 'Crisp & Co', 'Maple Hollow', 'Thistle Paper Goods', 'Silverline Audio', 'Puddle Rain Gear', 'Redwood Grill', 'Orchard Lane Juice', 'Nimbus Sleep', 'Cobalt Pet Health', 'Greenstep Shoes', 'Frost Valley Dairy', 'Lantern Candles', 'Sprout Lab', 'Quarry Stone Kitchen', 'Bramble Jam', 'Tandem Bikes', 'Seaglass Swim', 'Willow Wellness', 'Hearth Bread']
const CAMPAIGNS = ['Holiday Stock-Up', 'New Year Reset', 'Back to School', 'Summer Grilling', 'Spring Clean', 'Game Day', 'Fall Harvest', 'Big Game Snacks']
const C = (name: string, rule: string, cite: string, test: Check['test']): Check => ({ name, rule, cite, test })

export const lumen: Project = {
  id: 'lumen',
  name: 'Lumen Commerce Media',
  segment: '1a · Commerce-media platform',
  icp: 'A retail-media platform that sells sponsored products and offsite ads for 42 grocery and CPG brands, and owes each one proof that the spend worked.',
  color: '#ea580c',
  warehouse: 'Snowflake',
  description: 'Retail-media network reporting to 42 brand advertisers: closed-loop sales, incrementality studies and invoices, all from Snowflake.',
  entityNoun: 'brands',
  names: BRANDS,
  owners: ['Priya S. (AM)', 'Marcus L. (AM)', 'Dana W. (AM)', 'Theo R. (AM)', 'Ines C. (AM)'],
  workflows: [
    {
      id: 'inc-readout',
      name: 'Post-campaign incrementality readout',
      kind: 'common',
      distinct: true,
      summary: 'When a campaign ends and sales settle, each brand gets a narrated readout of what the spend actually added.',
      cadence: 'At flight end + 14 days',
      trigger: 'A campaign end date passes and the 14-day attribution window closes',
      onePer: 'campaign',
      sendsTo: 'Brand contact, cc account manager',
      alertIf: 'iROAS falls below the brand’s 1.50x benchmark',
      deliverable: '6-slide readout (PDF)',
      approval: true,
      n: 36,
      names: BRANDS.map((b, i) => `${b} · ${CAMPAIGNS[i % CAMPAIGNS.length]}`),
      sources: [
        { name: 'campaign_delivery', table: 'LUMEN.ADS.FCT_CAMPAIGN_DELIVERY', fields: ['campaign_id', 'brand_id', 'flight_start', 'flight_end', 'spend_usd', 'impressions'], rows: '18.4M' },
        { name: 'closed_loop_sales', table: 'LUMEN.SALES.FCT_BASKET_LINES', fields: ['basket_id', 'loyalty_id', 'sku_id', 'sale_ts', 'net_sales_usd', 'is_promoted_sku'], rows: '1.2B' },
        { name: 'holdout_assignment', table: 'LUMEN.MEASURE.DIM_HOLDOUT', fields: ['loyalty_id', 'campaign_id', 'group', 'seed'], rows: '96M' },
        { name: 'brand_benchmarks', table: 'LUMEN.ADS.DIM_BRAND_TARGETS', fields: ['brand_id', 'iroas_benchmark', 'ntb_goal'], rows: '42' },
      ],
      checks: [
        C('Holdout is big enough', 'Control group ≥ 5% of reachable shoppers', 'Lumen methodology v3.2 §4.1 (IAB/MRC sets no minimum; disclosure required)', (e) => (e.v.holdout >= 5 ? { result: 'pass', detail: `Holdout ${e.v.holdout}%` } : { result: 'fail', detail: `Holdout only ${e.v.holdout}%: readout held` })),
        C('Sales window has closed', '14-day attribution window fully elapsed', 'IO terms §5 attribution window', () => ({ result: 'pass', detail: 'Window closed 2 days ago' })),
        C('Below benchmark', 'iROAS vs the brand’s benchmark', 'DIM_BRAND_TARGETS.iroas_benchmark', (e) => (e.v.iroas >= 1.5 ? { result: 'pass', detail: `${e.v.iroas.toFixed(2)}x ≥ 1.50x` } : { result: 'warn', detail: `${e.v.iroas.toFixed(2)}x < 1.50x: AM alerted` })),
      ],
      cols: [
        { key: 'spend', label: 'Spend', fmt: 'usdK', trace: { table: 'FCT_CAMPAIGN_DELIVERY', column: 'spend_usd', expr: 'SUM(spend_usd)', filter: 'campaign_id = :campaign' } },
        { key: 'inc', label: 'Incremental sales', fmt: 'usdK', trace: { table: 'FCT_BASKET_LINES', column: 'net_sales_usd', expr: 'SUM(test.sales) − SUM(control.sales) × (test_n / control_n)', filter: 'is_promoted_sku AND sale_ts BETWEEN flight_start AND flight_end + 14d', def: 'Incrementality v3.2' } },
        { key: 'iroas', label: 'iROAS', fmt: 'x', trace: { table: 'derived', column: 'iroas', expr: '(test_sales − control_sales scaled) / total_cost', def: 'Incrementality v3.2' } },
        { key: 'lift', label: 'Sales lift', fmt: 'pct1', trace: { table: 'FCT_BASKET_LINES', column: 'net_sales_usd', expr: '(test_rate − control_rate) / control_rate', def: 'Incrementality v3.2' } },
        { key: 'ntb', label: 'New to brand', fmt: 'pct1', trace: { table: 'FCT_BASKET_LINES', column: 'loyalty_id', expr: 'buyers with no brand purchase in prior 52 weeks / all buyers', filter: 'test group' } },
      ],
      row: (_i, r) => {
        const spend = B(r, 18000, 420000)
        const iroas = r() < 0.15 ? B(r, 0.8, 1.45, 2) : B(r, 1.55, 4.6, 2)
        const holdout = r() < 0.08 ? B(r, 2, 4.5, 1) : B(r, 5, 10, 1)
        const v = { spend, iroas, inc: round(spend * iroas), lift: B(r, 2, 28, 1), ntb: B(r, 16, 64, 1), holdout }
        if (holdout < 5) return { v, status: 'review', note: `Holdout only ${holdout}%: readout held for the measurement team` }
        if (iroas < 1.5) return { v, status: 'alert', note: `iROAS ${iroas.toFixed(2)}x below 1.50x benchmark: AM alerted before the brand sees it` }
        return { v, status: 'sent', note: 'Readout sent to brand contact' }
      },
      narrative: (e: Entity) => [
        `${e.name} spent [[spend]] and drove [[inc]] in incremental sales: an iROAS of [[iroas]] against a 1.50x benchmark.`,
        `Shoppers who saw the ads bought [[lift]] more of the promoted products than the holdout group, and [[ntb]] of buyers were new to the brand.`,
        e.v.iroas < 1.5 ? 'Most of the gap came from the offsite placements in week 2; onsite sponsored products alone cleared the benchmark. Recommend shifting 30% of offsite budget for the next flight.' : 'Onsite sponsored products carried the result. Recommend keeping the same mix and extending the flight by one week next time.',
      ],
    },
    {
      id: 'qbr',
      name: 'Per-brand quarterly business review',
      kind: 'common',
      summary: 'Ten days before quarter end, every brand gets a QBR deck drafted for its account manager to review.',
      cadence: 'Quarterly, 10 business days before quarter end',
      trigger: 'Calendar',
      onePer: 'brand',
      sendsTo: 'Account manager for review, then brand executive',
      alertIf: 'n/a: calendar deck',
      deliverable: '14-slide QBR deck (Google Slides)',
      approval: true,
      n: 42,
      sources: [
        { name: 'brand_quarter', table: 'LUMEN.ADS.AGG_BRAND_QUARTER', fields: ['brand_id', 'quarter', 'spend_usd', 'attributed_sales_usd', 'ntb_buyers'], rows: '1,344' },
        { name: 'studies', table: 'LUMEN.MEASURE.FCT_STUDIES', fields: ['brand_id', 'study_id', 'iroas', 'lift'], rows: '611' },
        { name: 'share_of_shelf', table: 'LUMEN.SHELF.FCT_SHARE_OF_SEARCH', fields: ['brand_id', 'keyword', 'share_pct'], rows: '4.1M' },
      ],
      checks: [C('Quarter data complete', 'All 13 weeks loaded', 'AGG_BRAND_QUARTER freshness', () => ({ result: 'pass', detail: '13 of 13 weeks' }))],
      cols: [
        { key: 'spend', label: 'Q spend', fmt: 'usdK', trace: { table: 'AGG_BRAND_QUARTER', column: 'spend_usd', expr: 'SUM(spend_usd)', filter: "quarter = '2026-Q4'" } },
        { key: 'sales', label: 'Attributed sales', fmt: 'usdK', trace: { table: 'AGG_BRAND_QUARTER', column: 'attributed_sales_usd', expr: 'SUM(attributed_sales_usd)', filter: "quarter = '2026-Q4'", def: '14-day click + view' } },
        { key: 'roas', label: 'ROAS', fmt: 'x', trace: { table: 'derived', column: 'roas', expr: 'attributed_sales_usd / spend_usd' } },
        { key: 'qoq', label: 'ROAS vs Q3', fmt: 'pct1', trace: { table: 'AGG_BRAND_QUARTER', column: 'roas', expr: '(roas_q4 − roas_q3) / roas_q3' } },
        { key: 'sos', label: 'Share of search', fmt: 'pct1', trace: { table: 'FCT_SHARE_OF_SEARCH', column: 'share_pct', expr: 'AVG(share_pct) weighted by search volume', filter: 'top 25 category keywords' } },
      ],
      row: (_i, r) => {
        const spend = B(r, 60000, 1400000)
        const roas = B(r, 2.1, 7.8, 2)
        const qoq = B(r, -24, 31, 1)
        const v = { spend, roas, sales: round(spend * roas), qoq, sos: B(r, 3, 41, 1) }
        return qoq < -10 ? { v, status: 'review', note: 'ROAS down quarter over quarter: AM to add context before sending' } : { v, status: 'review', note: 'Draft ready for AM review' }
      },
      narrative: () => [
        'This quarter the brand invested [[spend]] and earned [[sales]] in attributed sales, a ROAS of [[roas]] ([[qoq]] vs Q3).',
        'Share of search on the top 25 category keywords averaged [[sos]]. The deck covers results, two incrementality studies, the keyword map and three recommendations for next quarter.',
      ],
    },
    {
      id: 'pacing',
      name: 'In-flight pacing alerts + Monday digest',
      kind: 'common',
      summary: 'Every morning each live campaign is checked against plan; AMs only hear about the ones off track.',
      cadence: 'Daily 8:00, digest Mondays',
      trigger: 'Daily schedule',
      onePer: 'live campaign',
      sendsTo: 'Owning account manager in Slack',
      alertIf: 'Pace outside 90–110% of plan',
      deliverable: 'Slack alert + weekly digest',
      approval: false,
      n: 58,
      names: BRANDS.flatMap((b) => [`${b} · Sponsored Products`, `${b} · Offsite`]).slice(0, 58),
      sources: [
        { name: 'delivery_daily', table: 'LUMEN.ADS.FCT_DELIVERY_DAILY', fields: ['campaign_id', 'day', 'spend_usd'], rows: '2.3M' },
        { name: 'bookings', table: 'LUMEN.ADS.DIM_BOOKINGS', fields: ['campaign_id', 'budget_usd', 'flight_start', 'flight_end'], rows: '3,880' },
      ],
      checks: [C('Pacing band', 'Spend-to-date ÷ expected-to-date within 90–110%', 'Lumen pacing policy', (e) => (e.v.pace < 90 || e.v.pace > 110 ? { result: 'fail', detail: `Pace ${e.v.pace}%` } : { result: 'pass', detail: `Pace ${e.v.pace}%` }))],
      cols: [
        { key: 'budget', label: 'Budget', fmt: 'usdK', trace: { table: 'DIM_BOOKINGS', column: 'budget_usd', expr: 'budget_usd' } },
        { key: 'spent', label: 'Spent to date', fmt: 'usdK', trace: { table: 'FCT_DELIVERY_DAILY', column: 'spend_usd', expr: 'SUM(spend_usd)', filter: 'day BETWEEN flight_start AND yesterday' } },
        { key: 'pace', label: 'Pace', fmt: 'pct1', trace: { table: 'derived', column: 'pace', expr: 'spent_to_date / (budget × elapsed_days / flight_days)' } },
        { key: 'proj', label: 'Projected end', fmt: 'usdK', trace: { table: 'derived', column: 'projected', expr: 'spent_to_date + avg_last_7d × remaining_days' } },
      ],
      row: (_i, r) => {
        const budget = B(r, 15000, 300000)
        const pace = r() < 0.18 ? (r() < 0.5 ? B(r, 58, 89, 1) : B(r, 111, 138, 1)) : B(r, 92, 108, 1)
        const elapsed = between(r, 0.3, 0.85)
        const spent = round(budget * elapsed * (pace / 100))
        const v = { budget, pace, spent, proj: round(budget * (pace / 100)) }
        if (pace < 90) return { v, status: 'alert', note: `Under-pacing at ${pace}%: will miss budget by ${Math.round(100 - pace)}%` }
        if (pace > 110) return { v, status: 'alert', note: `Over-pacing at ${pace}%: budget runs out early` }
        return { v, status: 'quiet', note: 'On pace: no message sent' }
      },
      narrative: () => ['Spent [[spent]] of [[budget]] so far, a pace of [[pace]]. At the last 7 days’ rate the flight ends at [[proj]].'],
    },
    {
      id: 'lift-audit',
      name: 'Lift audit pack',
      kind: 'signature',
      summary: 'A frozen, rerunnable proof of each study: test and control groups, SKU list, match rate and method version, so the brand’s analyst can reproduce the number.',
      cadence: 'At flight end, after sales settle',
      trigger: 'Study closes',
      onePer: 'incrementality study',
      sendsTo: 'Brand analytics lead (with methodology appendix)',
      alertIf: 'Pre-period balance or match-rate check fails',
      deliverable: 'Audit pack: PDF + frozen query bundle',
      approval: true,
      n: 24,
      names: BRANDS.slice(0, 24).map((b, i) => `${b} · Study ${2611 + i}`),
      sources: [
        { name: 'holdout_assignment', table: 'LUMEN.MEASURE.DIM_HOLDOUT', fields: ['loyalty_id', 'study_id', 'group', 'seed', 'assigned_at'], rows: '96M' },
        { name: 'pre_period_sales', table: 'LUMEN.SALES.FCT_BASKET_LINES', fields: ['loyalty_id', 'sku_id', 'net_sales_usd'], rows: '1.2B' },
        { name: 'sku_list', table: 'LUMEN.MEASURE.DIM_STUDY_SKUS', fields: ['study_id', 'sku_id', 'list_version'], rows: '9,420' },
        { name: 'identity_match', table: 'LUMEN.ID.FCT_MATCH', fields: ['study_id', 'exposed_ids', 'matched_ids'], rows: '24' },
      ],
      checks: [
        C('Groups were balanced before the campaign', 'Pre-period sales difference between test and control < 2%', 'Methodology v3.2 §4.3 (randomization check)', (e) => (e.v.balance < 2 ? { result: 'pass', detail: `Difference ${e.v.balance}%` } : { result: 'fail', detail: `Difference ${e.v.balance}%: groups not comparable` })),
        C('Enough exposed shoppers matched to sales', 'Identity match rate ≥ 60%', 'Methodology v3.2 §3.2', (e) => (e.v.match >= 60 ? { result: 'pass', detail: `${e.v.match}% matched` } : { result: 'warn', detail: `${e.v.match}% matched: caveat added` })),
        C('Inputs frozen', 'Query bundle hash recorded; rerun must reproduce the result', 'Audit policy AP-7', () => ({ result: 'pass', detail: 'Rerun reproduced lift to 0.0%' })),
        C('Method disclosed', 'Method version and attribution window printed on every page', 'IAB/MRC Retail Media Measurement Guidelines (2024), incrementality chapter', () => ({ result: 'pass', detail: 'v3.2 · 14-day window · promoted SKUs only' })),
      ],
      cols: [
        { key: 'lift', label: 'Lift', fmt: 'pct1', trace: { table: 'FCT_BASKET_LINES', column: 'net_sales_usd', expr: '(test_rate − control_rate) / control_rate', def: 'Methodology v3.2' } },
        { key: 'lo', label: '95% CI low', fmt: 'pct1', trace: { table: 'derived', column: 'ci_low', expr: 'bootstrap 2,000 resamples, seed fixed', def: 'Methodology v3.2 §6' } },
        { key: 'hi', label: '95% CI high', fmt: 'pct1', trace: { table: 'derived', column: 'ci_high', expr: 'bootstrap 2,000 resamples, seed fixed', def: 'Methodology v3.2 §6' } },
        { key: 'match', label: 'Match rate', fmt: 'pct1', trace: { table: 'FCT_MATCH', column: 'matched_ids', expr: 'matched_ids / exposed_ids' } },
        { key: 'balance', label: 'Pre-period gap', fmt: 'pct1', trace: { table: 'FCT_BASKET_LINES', column: 'net_sales_usd', expr: '|test_pre − control_pre| / control_pre', filter: '8 weeks before flight' } },
      ],
      row: (_i, r) => {
        const lift = B(r, 3, 26, 1)
        const w = B(r, 2, 7, 1)
        const balance = r() < 0.1 ? B(r, 2.2, 4.8, 1) : B(r, 0.1, 1.8, 1)
        const match = r() < 0.15 ? B(r, 48, 59, 1) : B(r, 61, 84, 1)
        const test = B(r, 1200000, 6800000)
        const v = { lift, lo: round(lift - w, 1), hi: round(lift + w, 1), match, balance, test }
        if (balance >= 2) return { v, status: 'flag', note: `Groups differed by ${balance}% before launch: study flagged, no lift published` }
        if (match < 60) return { v, status: 'review', note: `Match rate ${match}%: caveat added, measurement lead to approve` }
        return { v, status: 'sent', note: 'Audit pack sent with frozen query bundle' }
      },
      narrative: (e) => [
        `Measured lift was [[lift]] (95% interval [[lo]] to [[hi]]). The interval ${e.v.lo > 0 ? 'stays above zero, so the effect is real at this confidence' : 'crosses zero, so the effect is not proven'}.`,
        'Before the campaign the two groups’ sales differed by [[balance]], and [[match]] of exposed shoppers were matched to purchases. Every input is frozen: rerunning the bundle reproduces these numbers exactly.',
      ],
      bridgeTitle: 'How test-group sales become incremental sales',
      bridgeUnit: 'usdK',
      bridge: (e) => {
        const t = e.v.test
        const base = round(t / (1 + e.v.lift / 100))
        return bridgeFrom(['Test-group sales (14-day window)', t, 'SUM(net_sales_usd) WHERE group = test AND is_promoted_sku', 412880], [
          ['Expected without ads (control rate × test size)', -base, 'control_rate × test_n', 398112],
          ['Halo SKUs excluded', -round((t - base) * 0.06), 'is_promoted_sku = FALSE removed (v3.2 §2.4)', 18220],
          ['Returns inside the window', -round((t - base) * 0.03), 'FCT_RETURNS joined on basket_id', 2140],
        ], 'Incremental sales', 'Reported in the readout')
      },
    },
    {
      id: 'billed-delivered',
      name: 'Billed vs delivered reconciliation',
      kind: 'signature',
      summary: 'Before invoices go out, each insertion order is tied from booked units to delivered, to third-party verified, to the billable amount.',
      cadence: 'Monthly, 2 business days before invoicing',
      trigger: 'Month close',
      onePer: 'insertion order',
      sendsTo: 'Finance for sign-off, then the brand’s billing contact',
      alertIf: 'Verified delivery differs from first-party count by more than 10%',
      deliverable: 'Reconciliation statement (PDF + CSV)',
      approval: true,
      n: 40,
      names: BRANDS.slice(0, 40).map((b, i) => `${b} · IO-${48120 + i * 7}`),
      sources: [
        { name: 'insertion_orders', table: 'LUMEN.BILLING.DIM_IO_LINES', fields: ['io_id', 'line_id', 'booked_units', 'rate_cpm', 'make_good_terms'], rows: '6,210' },
        { name: 'ad_server', table: 'LUMEN.ADS.FCT_DELIVERY_DAILY', fields: ['line_id', 'day', 'impressions'], rows: '2.3M' },
        { name: 'verification', table: 'LUMEN.VERIFY.FCT_3P_VERIFIED', fields: ['line_id', 'day', 'measured_impr', 'ivt_impr', 'viewable_impr'], rows: '2.1M' },
      ],
      checks: [
        C('First-party vs verified within tolerance', '|1P − 3P| / 1P ≤ 10%', 'IO terms §7.2, following the IAB/4A’s Standard Terms v3.0 10% discrepancy convention', (e) => (e.v.disc <= 10 ? { result: 'pass', detail: `${e.v.disc}% discrepancy` } : { result: 'fail', detail: `${e.v.disc}%: bill on verified count` })),
        C('Invalid traffic removed', 'IVT impressions are never billable', 'IO terms §7.4', () => ({ result: 'pass', detail: 'IVT excluded' })),
        C('Under-delivery make-good', 'Delivered < 95% of booked triggers a make-good offer', 'IO terms §8.1', (e) => (e.v.deliv < 95 ? { result: 'warn', detail: `Delivered ${e.v.deliv}% of booked: make-good proposed` } : { result: 'pass', detail: `Delivered ${e.v.deliv}%` })),
      ],
      cols: [
        { key: 'booked', label: 'Booked value', fmt: 'usd', trace: { table: 'DIM_IO_LINES', column: 'booked_units', expr: 'SUM(booked_units × rate_cpm / 1000)' } },
        { key: 'deliv', label: 'Delivered vs booked', fmt: 'pct1', trace: { table: 'FCT_DELIVERY_DAILY', column: 'impressions', expr: 'SUM(impressions) / SUM(booked_units)' } },
        { key: 'disc', label: '1P vs 3P gap', fmt: 'pct1', trace: { table: 'FCT_3P_VERIFIED', column: 'measured_impr', expr: '|SUM(1P) − SUM(measured_impr)| / SUM(1P)' } },
        { key: 'bill', label: 'Billable', fmt: 'usd', trace: { table: 'derived', column: 'billable_usd', expr: 'booked − under-delivery − IVT − make-good credit', def: 'IO terms §7–8' } },
      ],
      row: (_i, r) => {
        const booked = B(r, 12000, 260000)
        const deliv = r() < 0.2 ? B(r, 84, 94.9, 1) : B(r, 96, 103, 1)
        const disc = r() < 0.12 ? B(r, 10.5, 17, 1) : B(r, 1, 9.5, 1)
        const under = deliv < 100 ? round(booked * (1 - deliv / 100)) : 0
        const ivt = round(booked * between(r, 0.006, 0.025))
        const mg = deliv < 95 ? round(booked * 0.02) : 0
        const v = { booked, deliv, disc, under, ivt, mg, bill: booked - under - ivt - mg }
        if (disc > 10) return { v, status: 'flag', note: `Verified count ${disc}% below ours: billed on verified, finance to confirm` }
        if (deliv < 95) return { v, status: 'review', note: `Under-delivered (${deliv}%): make-good proposed before invoicing` }
        return { v, status: 'sent', note: 'Ties out: statement attached to invoice' }
      },
      narrative: () => ['Booked value was [[booked]]. We delivered [[deliv]] of booked units, and the third-party count differed from ours by [[disc]]. The billable amount is [[bill]].'],
      bridgeTitle: 'From booked value to billable amount',
      bridgeUnit: 'usd',
      bridge: (e) => bridgeFrom(['Booked value (units × CPM)', e.v.booked, 'DIM_IO_LINES', 12], [
        ['Under-delivery', -e.v.under, 'booked − delivered units, at line CPM', 31],
        ['Invalid traffic (3P measured)', -e.v.ivt, 'FCT_3P_VERIFIED.ivt_impr × CPM (IO §7.4)', 2210],
        ['Make-good credit', -e.v.mg, 'IO §8.1: 2% credit when delivery < 95%', 1],
      ], 'Billable amount', 'Matches the invoice line to the cent'),
    },
    {
      id: 'one-roas',
      name: 'One ROAS across every network',
      kind: 'signature',
      summary: 'Restates each network’s self-reported ROAS to the brand’s own definition, one visible adjustment at a time.',
      cadence: 'Monthly',
      trigger: 'Month close',
      onePer: 'brand',
      sendsTo: 'Brand e-commerce lead',
      alertIf: 'A network’s normalized ROAS is more than 25% below its reported ROAS',
      deliverable: 'Normalization sheet + 2-slide summary',
      approval: false,
      n: 30,
      sources: [
        { name: 'network_reports', table: 'LUMEN.PARTNERS.FCT_NETWORK_REPORTED', fields: ['brand_id', 'network', 'spend', 'attributed_sales', 'window_days', 'includes_view', 'includes_halo'], rows: '41,300' },
        { name: 'brand_definition', table: 'LUMEN.ADS.DIM_BRAND_ROAS_DEF', fields: ['brand_id', 'window_days', 'click_only', 'promoted_only'], rows: '42' },
      ],
      checks: [
        C('Definitions documented', 'Each network’s window, view-through and halo settings known', 'DIM network spec sheet 2026-11', () => ({ result: 'pass', detail: '4 of 4 networks documented' })),
        C('Big restatement', 'Normalized vs reported gap ≤ 25%', 'Brand reporting policy', (e) => (e.v.gap <= 25 ? { result: 'pass', detail: `${e.v.gap}% lower after restating` } : { result: 'warn', detail: `${e.v.gap}% lower: flag in summary` })),
      ],
      cols: [
        { key: 'reported', label: 'Reported ROAS (blended)', fmt: 'x', trace: { table: 'FCT_NETWORK_REPORTED', column: 'attributed_sales', expr: 'SUM(attributed_sales) / SUM(spend)', filter: 'as each network reports it' } },
        { key: 'norm', label: 'Normalized ROAS', fmt: 'x', trace: { table: 'derived', column: 'normalized_roas', expr: 'sales restated to brand definition / spend', def: '14-day, click-only, promoted SKUs' } },
        { key: 'gap', label: 'Restatement', fmt: 'pct1', trace: { table: 'derived', column: 'gap', expr: '(reported − normalized) / reported' } },
        { key: 'spend', label: 'Spend (4 networks)', fmt: 'usdK', trace: { table: 'FCT_NETWORK_REPORTED', column: 'spend', expr: 'SUM(spend)' } },
      ],
      row: (_i, r) => {
        const reported = B(r, 3.2, 8.4, 2)
        const view = B(r, 0.2, 1.2, 2)
        const halo = B(r, 0.1, 0.9, 2)
        const win = B(r, 0.05, 0.6, 2)
        const norm = round(reported - view - halo - win, 2)
        const gap = round(((reported - norm) / reported) * 100, 1)
        const v = { reported, view, halo, win, norm, gap, spend: B(r, 40000, 900000) }
        return gap > 25 ? { v, status: 'flag', note: `Restated ROAS ${gap}% lower: mostly view-through on one network` } : { v, status: 'sent', note: 'Normalization sheet sent' }
      },
      narrative: () => ['Across four networks the blended ROAS as reported is [[reported]]. Restated to your definition (14-day, click-only, promoted products), it is [[norm]], a [[gap]] restatement.'],
      bridgeTitle: 'From reported ROAS to your definition',
      bridgeUnit: 'x',
      bridge: (e) => bridgeFrom(['Reported blended ROAS', e.v.reported, 'Each network’s own definition', 4], [
        ['Remove view-through sales', -e.v.view, 'includes_view = TRUE rows removed', 9120],
        ['Remove halo (non-promoted) SKUs', -e.v.halo, 'includes_halo = TRUE share removed', 6044],
        ['Shorten 30-day windows to 14 days', -e.v.win, 'window_days = 30 rescaled with day-level curves', 2210],
      ], 'Normalized ROAS', 'Brand definition: DIM_BRAND_ROAS_DEF'),
    },
  ],
}
