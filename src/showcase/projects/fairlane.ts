import { between, bridgeFrom, round } from '../engine'
import type { Check, Project } from '../types'

const B = (r: () => number, lo: number, hi: number, d = 0) => round(between(r, lo, hi), d)
const C = (name: string, rule: string, cite: string, test: Check['test']): Check => ({ name, rule, cite, test })
const CITIES = ['Austin', 'Denver', 'Tampa', 'Columbus', 'Raleigh', 'Phoenix', 'Nashville', 'Boise', 'Omaha', 'Richmond', 'Tucson', 'Madison']
const DEALERS = ['Cedar Park Honda', 'Front Range Toyota', 'Bayshore Hyundai', 'Short North Subaru', 'Triangle Ford', 'Desert Sky Kia', 'Music City Mazda', 'Treasure Valley Chevrolet', 'Heartland Nissan', 'River City VW', 'Saguaro Jeep', 'Capitol Square Auto', 'Hill Country Motors', 'Mile High Pre-Owned', 'Gulfside Auto Group', 'Buckeye Imports', 'Oak City Volvo', 'Camelback Lexus', 'Cumberland GMC', 'Bogus Basin Trucks', 'Plains Auto Mall', 'James River Motors', 'Old Pueblo Autos', 'Isthmus Honda', 'Lakeway Toyota', 'Cherry Creek BMW', 'Harbor Island Cars', 'German Village Audi', 'Raleigh Auto Outlet', 'Scottsdale Motor Co', 'East Nashville Autos', 'Meridian Ram', 'Platte River Ford', 'Short Pump Subaru', 'Catalina Hyundai', 'Monona Bay Motors', 'Round Rock Kia', 'Golden Mazda', 'Brandon Nissan', 'Dublin Chevrolet', 'Cary Toyota', 'Tempe Honda', 'Franklin Ford', 'Nampa Auto Plaza', 'Papillion Chevy', 'Midlothian Motors', 'Oro Valley Toyota', 'Middleton Kia', 'Pflugerville Pre-Owned', 'Littleton Subaru', 'Clearwater Ford', 'Westerville Honda', 'Apex Hyundai', 'Chandler Kia', 'Brentwood Lexus', 'Eagle Auto Group', 'Bellevue Motors', 'Mechanicsville Ford', 'Marana Motors', 'Verona Volkswagen']

export const fairlane: Project = {
  id: 'fairlane',
  name: 'Fairlane Auto Marketplace',
  segment: '2 · Partner marketplace',
  icp: 'A used-car marketplace with 4,200 paying dealers; 38 account managers each own about 110 dealers and spend a third of their week on reporting.',
  color: '#1d4ed8',
  warehouse: 'Databricks',
  description: 'Car-shopping marketplace reporting to dealers: connections, listing views, price position against the local market, and lead billing.',
  entityNoun: 'dealers',
  names: DEALERS.map((d, i) => `${d} · ${CITIES[i % CITIES.length]}`),
  owners: ['Nora H. (AM)', 'Luis V. (AM)', 'Grace B. (AM)', 'Omar F. (AM)', 'Kelly J. (AM)'],
  workflows: [
    {
      id: 'dealer-brief',
      name: 'Monthly dealer performance brief + QBR',
      kind: 'common',
      summary: 'Every dealer gets a monthly brief; top dealers get a quarterly deck drafted for their AM.',
      cadence: 'Monthly, 2nd business day (QBR quarterly)',
      trigger: 'Month close',
      onePer: 'dealer',
      sendsTo: 'AM for review (top 20%), long tail direct to dealer',
      alertIf: 'n/a: calendar report',
      deliverable: 'Email brief + 8-slide deck for top dealers',
      approval: true,
      n: 60,
      sources: [
        { name: 'connections', table: 'fairlane.gold.fct_connections', fields: ['dealer_id', 'connection_type', 'connection_ts', 'listing_id'], rows: '41M' },
        { name: 'listing_views', table: 'fairlane.gold.fct_vdp_views', fields: ['dealer_id', 'listing_id', 'view_date', 'views'], rows: '1.6B' },
        { name: 'inventory', table: 'fairlane.gold.fct_inventory_daily', fields: ['dealer_id', 'listing_id', 'price', 'market_value', 'days_on_site'], rows: '410M' },
      ],
      checks: [C('Data complete', 'All connection types loaded for the month', 'Data contract DC-12', () => ({ result: 'pass', detail: 'Calls, texts, chats, map and website clicks' }))],
      cols: [
        { key: 'conn', label: 'Connections', fmt: 'int', trace: { table: 'fct_connections', column: 'connection_type', expr: 'COUNT(*)', filter: 'calls, texts/chats, map clicks, website clicks', def: 'Connection definition (SEC-reported)' } },
        { key: 'vdp', label: 'Listing views', fmt: 'int', trace: { table: 'fct_vdp_views', column: 'views', expr: 'SUM(views)' } },
        { key: 'cpl', label: 'Connections per 100 listings', fmt: 'num1', trace: { table: 'derived', column: 'conn_per_100', expr: 'connections / avg_active_listings × 100' } },
        { key: 'dts', label: 'Days to sale', fmt: 'days', trace: { table: 'fct_inventory_daily', column: 'days_on_site', expr: 'MEDIAN(days_on_site) for listings removed as sold' } },
        { key: 'mom', label: 'Connections MoM', fmt: 'pct1', trace: { table: 'derived', column: 'mom', expr: '(this month − last month) / last month' } },
      ],
      row: (i, r) => {
        const conn = B(r, 90, 1400)
        const v = { conn, vdp: round(conn * between(r, 18, 42)), cpl: B(r, 3, 19, 1), dts: B(r, 21, 64), mom: B(r, -22, 26, 1) }
        return i % 5 === 0 ? { v, status: 'review', note: 'Top dealer: QBR deck drafted for the AM' } : { v, status: 'sent', note: 'Monthly brief emailed to the dealer' }
      },
      narrative: (e) => [
        'Shoppers viewed your listings [[vdp]] times and contacted you [[conn]] times ([[mom]] vs last month), or [[cpl]] connections per 100 listings. Cars sold in a median [[dts]].',
        e.v.mom < 0 ? 'Fewer listings carried a “Great Deal” badge this month after price increases on 14 SUVs; repricing 5 of them would return them to the badge.' : 'More photos on new listings lifted views per car by 12%. Keep adding 20+ photos to every listing.',
      ],
    },
    {
      id: 'benchmark',
      name: 'Dealer market benchmark',
      kind: 'common',
      distinct: true,
      summary: 'Every Friday each dealer sees how it compares with dealers nearby: price position, conversion and speed of sale.',
      cadence: 'Weekly, Friday 8:00',
      trigger: 'Weekly schedule',
      onePer: 'dealer',
      sendsTo: 'Dealer principal, cc AM',
      alertIf: 'Dealer falls below the peer median on connections or price position',
      deliverable: 'Email benchmark card',
      approval: false,
      n: 60,
      sources: [
        { name: 'dealer_week', table: 'fairlane.gold.agg_dealer_week', fields: ['dealer_id', 'week', 'connections', 'active_listings', 'avg_price_to_market'], rows: '1.1M' },
        { name: 'peer_cohorts', table: 'fairlane.gold.dim_peer_cohort', fields: ['dealer_id', 'cohort_id', 'radius_mi', 'size_band', 'franchise_flag'], rows: '4,200' },
      ],
      checks: [C('Below peers', 'Not in the bottom quarter of nearby peers', 'Benchmark spec v2', (e) => (e.v.pct >= 25 ? { result: 'pass', detail: `${Math.round(e.v.pct)}th percentile` } : { result: 'warn', detail: `${Math.round(e.v.pct)}th percentile: AM alerted` }))],
      cols: [
        { key: 'mine', label: 'Your conn. / 100 listings', fmt: 'num1', trace: { table: 'agg_dealer_week', column: 'connections', expr: 'connections / active_listings × 100' } },
        { key: 'peer', label: 'Peer median', fmt: 'num1', trace: { table: 'agg_dealer_week', column: 'connections', expr: 'MEDIAN over cohort (excludes this dealer)', filter: 'dim_peer_cohort.cohort_id = :cohort' } },
        { key: 'pct', label: 'Percentile', fmt: 'int', trace: { table: 'derived', column: 'percentile', expr: 'PERCENT_RANK() within cohort × 100' } },
        { key: 'price', label: 'Price vs market', fmt: 'pct1', trace: { table: 'agg_dealer_week', column: 'avg_price_to_market', expr: 'AVG(price / market_value − 1)' } },
      ],
      row: (_i, r) => {
        const peer = B(r, 6, 11, 1)
        const mine = B(r, 3, 15, 1)
        const pct = Math.max(3, Math.min(97, Math.round(50 + (mine - peer) * 9)))
        const v = { peer, mine, pct, price: B(r, -6, 7, 1) }
        return pct < 25 ? { v, status: 'alert', note: `Bottom quarter (${pct}th percentile) among nearby dealers: AM asked to call` } : { v, status: 'sent', note: 'Benchmark card sent' }
      },
      narrative: () => ['You earned [[mine]] connections per 100 listings this week; similar dealers nearby earned [[peer]], which puts you at the [[pct]]th percentile. Your cars are priced [[price]] against market value.'],
    },
    {
      id: 'health',
      name: 'Dealer health call list',
      kind: 'common',
      distinct: true,
      summary: 'Every Monday each AM gets the short list of dealers to call: falling leads, fewer logins, or a renewal coming with weak results.',
      cadence: 'Weekly, Monday 7:00',
      trigger: 'Weekly schedule',
      onePer: 'dealer, rolled up per AM',
      sendsTo: 'Owning AM in Slack',
      alertIf: 'Health score < 60, or renewal in 45 days with below-peer results',
      deliverable: 'Slack call list',
      approval: false,
      n: 60,
      sources: [
        { name: 'dealer_week', table: 'fairlane.gold.agg_dealer_week', fields: ['dealer_id', 'connections', 'logins'], rows: '1.1M' },
        { name: 'contracts', table: 'fairlane.crm.dealer_contracts', fields: ['dealer_id', 'renewal_date', 'mrr'], rows: '4,200' },
      ],
      checks: [C('Health threshold', 'Score ≥ 60', 'CS health model v4', (e) => (e.v.score >= 60 ? { result: 'pass', detail: `Score ${e.v.score}` } : { result: 'fail', detail: `Score ${e.v.score}` }))],
      cols: [
        { key: 'score', label: 'Health score', fmt: 'int', trace: { table: 'derived', column: 'health_score', expr: '0.4×lead_trend + 0.3×login_trend + 0.3×peer_position', def: 'Health model v4' } },
        { key: 'leads', label: 'Leads, 4 wk trend', fmt: 'pct1', trace: { table: 'agg_dealer_week', column: 'connections', expr: 'last 4 wks vs prior 4 wks' } },
        { key: 'logins', label: 'Logins, 4 wk trend', fmt: 'pct1', trace: { table: 'agg_dealer_week', column: 'logins', expr: 'last 4 wks vs prior 4 wks' } },
        { key: 'renew', label: 'Days to renewal', fmt: 'days', trace: { table: 'dealer_contracts', column: 'renewal_date', expr: 'renewal_date − today' } },
        { key: 'mrr', label: 'MRR', fmt: 'usd', trace: { table: 'dealer_contracts', column: 'mrr', expr: 'mrr' } },
      ],
      row: (_i, r) => {
        const leads = B(r, -35, 25, 1), logins = B(r, -60, 30, 1)
        const score = Math.max(12, Math.min(98, Math.round(80 + leads * 0.8 + logins * 0.3 + between(r, -10, 10))))
        const v = { score, leads, logins, renew: B(r, 5, 330), mrr: B(r, 900, 6400) }
        if (score < 60 || (v.renew < 45 && leads < 0)) return { v, status: 'alert', note: score < 60 ? `Health ${score}: leads ${leads}% and logins ${logins}%` : `Renews in ${v.renew} days with falling leads` }
        return { v, status: 'quiet', note: 'Healthy: not on this week’s list' }
      },
      narrative: () => ['Health score [[score]]: leads [[leads]] and logins [[logins]] over four weeks, renewal in [[renew]], worth [[mrr]] a month.'],
    },
    {
      id: 'lead-credit',
      name: 'Lead-credit dispute pack',
      kind: 'signature',
      summary: 'When a dealer disputes leads, every lead is checked against the published credit policy, with the evidence row by row.',
      cadence: 'When a dispute is filed (batched daily)',
      trigger: 'Dispute submitted in the dealer portal',
      onePer: 'dealer dispute',
      sendsTo: 'Billing team for approval, then the dealer',
      alertIf: 'Credit requested exceeds $1,000 or the dealer disputes 3 months running',
      deliverable: 'Dispute ruling (PDF) with lead-level evidence',
      approval: true,
      n: 26,
      sources: [
        { name: 'leads', table: 'fairlane.gold.fct_billable_leads', fields: ['lead_id', 'dealer_id', 'lead_ts', 'channel', 'shopper_hash', 'zip', 'price_usd'], rows: '9.8M' },
        { name: 'disputes', table: 'fairlane.billing.lead_disputes', fields: ['dispute_id', 'dealer_id', 'lead_id', 'reason_code'], rows: '61K' },
        { name: 'validation', table: 'fairlane.gold.fct_contact_validation', fields: ['lead_id', 'phone_valid', 'email_bounced'], rows: '9.8M' },
      ],
      checks: [
        C('Duplicate shopper', 'Same shopper and vehicle within 30 days is credited', 'Lead credit policy §3.1', () => ({ result: 'pass', detail: 'Applied per lead' })),
        C('Invalid contact', 'Phone invalid AND email bounced is credited', 'Lead credit policy §3.2', () => ({ result: 'pass', detail: 'Applied per lead' })),
        C('Out of market', 'Shopper ZIP outside the dealer’s 150-mile radius is credited', 'Lead credit policy §3.3', () => ({ result: 'pass', detail: 'Applied per lead' })),
        C('Filed in time', 'Disputes within 45 days of the charge', 'Lead credit policy §2', (e) => (e.v.late === 0 ? { result: 'pass', detail: 'All within 45 days' } : { result: 'warn', detail: `${e.v.late} leads filed late: denied` })),
      ],
      cols: [
        { key: 'disp', label: 'Leads disputed', fmt: 'int', trace: { table: 'lead_disputes', column: 'lead_id', expr: 'COUNT(DISTINCT lead_id)' } },
        { key: 'cred', label: 'Credited', fmt: 'int', trace: { table: 'derived', column: 'credited', expr: 'leads meeting §3.1–3.3', def: 'Lead credit policy v5' } },
        { key: 'value', label: 'Credit value', fmt: 'usd', trace: { table: 'fct_billable_leads', column: 'price_usd', expr: 'SUM(price_usd) for credited leads' } },
        { key: 'rate', label: 'Credit rate', fmt: 'pct1', trace: { table: 'derived', column: 'credit_rate', expr: 'credited / disputed' } },
      ],
      row: (_i, r) => {
        const disp = B(r, 8, 140)
        const dup = Math.round(disp * between(r, 0.05, 0.25)), inval = Math.round(disp * between(r, 0.03, 0.15)), oom = Math.round(disp * between(r, 0, 0.1)), late = r() < 0.2 ? Math.round(disp * 0.1) : 0
        const cred = dup + inval + oom
        const price = B(r, 18, 42)
        const v = { disp, dup, inval, oom, late, cred, value: cred * price, rate: round((cred / disp) * 100, 1) }
        if (v.value > 1000) return { v, status: 'review', note: `$${Math.round(v.value).toLocaleString()} credit: billing approval required` }
        return { v, status: 'sent', note: 'Ruling sent with lead-level evidence' }
      },
      narrative: () => ['You disputed [[disp]] leads. [[cred]] meet the credit policy, worth [[value]] ([[rate]] of the dispute). Each lead below shows the rule it met or missed.'],
      bridgeTitle: 'From disputed leads to credited leads',
      bridgeUnit: 'int',
      bridge: (e) => bridgeFrom(['Leads disputed', e.v.disp, 'billing.lead_disputes', e.v.disp], [
        ['Valid leads: no credit', -(e.v.disp - e.v.cred), 'Met none of §3.1–3.3 (or filed after 45 days)', e.v.disp - e.v.cred],
      ], 'Leads credited', `${e.v.dup} duplicates · ${e.v.inval} invalid contact · ${e.v.oom} out of market`),
    },
    {
      id: 'peer-benchmark',
      name: 'Defensible peer benchmark',
      kind: 'signature',
      summary: 'The benchmark with its peer group printed: fixed rules, frozen for the month, and large enough that no single competitor can be identified.',
      cadence: 'Monthly, frozen per period',
      trigger: 'Month close',
      onePer: 'dealer',
      sendsTo: 'Dealer principal',
      alertIf: 'Peer group too small or dominated by one dealer: radius widened automatically',
      deliverable: 'Benchmark statement with peer-group definition',
      approval: false,
      n: 40,
      sources: [
        { name: 'peer_cohorts', table: 'fairlane.gold.dim_peer_cohort', fields: ['dealer_id', 'cohort_id', 'radius_mi', 'size_band', 'franchise_flag', 'frozen_at'], rows: '4,200' },
        { name: 'dealer_month', table: 'fairlane.gold.agg_dealer_month', fields: ['dealer_id', 'month', 'connections', 'active_listings', 'units_sold'], rows: '201K' },
      ],
      checks: [
        C('Peer group large enough', 'At least 5 dealers in the peer group', 'Benchmark convention (k ≥ 5); not a legal requirement', (e) => (e.v.k >= 5 ? { result: 'pass', detail: `${e.v.k} peers` } : { result: 'warn', detail: `${e.v.k} peers: radius widened to 75 mi` })),
        C('No dominant peer', 'No single peer > 25% of cohort volume', 'Benchmark convention (≤ 25%)', (e) => (e.v.maxshare <= 25 ? { result: 'pass', detail: `Largest peer ${e.v.maxshare}%` } : { result: 'warn', detail: `Largest peer ${e.v.maxshare}%: cohort rebuilt` })),
        C('Peers frozen', 'Cohort membership fixed at month start', 'Benchmark spec v2 §1', () => ({ result: 'pass', detail: 'Frozen Dec 1, 00:00 UTC' })),
      ],
      cols: [
        { key: 'k', label: 'Peers', fmt: 'int', trace: { table: 'dim_peer_cohort', column: 'cohort_id', expr: 'COUNT(dealer_id) − 1', filter: 'same radius, size band and franchise flag' } },
        { key: 'mine', label: 'Your units sold', fmt: 'int', trace: { table: 'agg_dealer_month', column: 'units_sold', expr: 'SUM(units_sold)' } },
        { key: 'peer', label: 'Peer median units', fmt: 'int', trace: { table: 'agg_dealer_month', column: 'units_sold', expr: 'MEDIAN(units_sold) over peers' } },
        { key: 'maxshare', label: 'Largest peer share', fmt: 'pct1', trace: { table: 'agg_dealer_month', column: 'units_sold', expr: 'MAX(peer units) / SUM(peer units)' } },
      ],
      row: (_i, r) => {
        const k = r() < 0.15 ? 3 + Math.floor(r() * 2) : 6 + Math.floor(r() * 18)
        const maxshare = r() < 0.12 ? B(r, 26, 41, 1) : B(r, 8, 24, 1)
        const v = { k, maxshare, mine: B(r, 22, 260), peer: B(r, 40, 180) }
        if (k < 5 || maxshare > 25) return { v, status: 'flag', note: k < 5 ? `Only ${k} peers: radius widened before sending` : `One peer is ${maxshare}% of volume: cohort rebuilt` }
        return { v, status: 'sent', note: 'Statement sent with peer definition' }
      },
      narrative: () => ['You sold [[mine]] units; the median of your [[k]] peers was [[peer]]. Peers are franchise dealers of your size within 40 miles, fixed on Dec 1. No peer is more than [[maxshare]] of the group.'],
    },
  ],
}
