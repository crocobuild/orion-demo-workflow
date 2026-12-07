import type { Persona, Role } from './store'

/* Recipe gallery for the first-workflow journey.
   Each recipe is a finished workflow a new user can run on sample data before
   connecting anything. Copy follows the Orion GTM brief: fan-out per client,
   finished deliverables, alerts only when a rule fires. */

export interface Recipe {
  id: string
  role: Role
  title: string
  outcome: string
  when: string
  data: string[]
  per: string
  perPlural: string
  units: number
  primary: string
  alert: string
  rule: string
  output: 'Slide deck' | 'Dashboard' | 'Document' | 'Alert digest'
  saved: string
  minutesPerUnit: number
  fields: string[]
  /** project in this replica whose data best matches */
  co: string
  sample: string[]
  kpi: string
  alertLine: (name: string) => string
}

const agencyClients = ['Northpeak Outdoor', 'Lumen Skincare', 'Harbor & Pine', 'Brightside Pets', 'Copperline Coffee', 'Vela Travel', 'Oakmont Furniture', 'Kitebird Toys', 'Saltwater Swim', 'Meridian Bikes', 'Juniper Home', 'Foxglove Tea', 'Atlas Footwear', 'Pebble Baby', 'Redwood Supply', 'Cinder Candles', 'Tidal Audio', 'Maple & Moss', 'Summit Nutrition', 'Bluebell Bakery']
const brands = ['Crisp & Co', 'Golden Grain', 'Fizzwell', 'Nordic Dairy', 'Sunny Orchard', 'PureLeaf Snacks', 'Bramble Juice', 'Hearth Bread', 'Coastline Water', 'Sprout Kids', 'Ember Coffee', 'Velvet Cocoa', 'Peak Protein', 'Willow Soap', 'Tango Sauces', 'Honeycomb Cereal', 'Glacier Ice', 'Ripple Oat', 'Cobalt Energy', 'Meadow Eggs']
const partners = ['Arcadia Capital', 'Bluestone Credit', 'Cedar Lending Fund', 'Delta Forward Flow', 'Eastgate Bank', 'Fairway Partners', 'Granite Debt', 'Hollow Creek', 'Ironbridge', 'Juno Capital', 'Keystone Credit', 'Lakeshore Bank', 'Monarch Fund', 'Northwind Credit', 'Orchard Lending', 'Pinecrest', 'Quarry Capital', 'Ridgeline', 'Sterling Flow', 'Trailhead Bank']
const accounts = ['Acme Robotics', 'Brightwave', 'Cloudnine Health', 'Driftwood Labs', 'Elmstreet Legal', 'Fernway Logistics', 'Gridline Energy', 'Hopscotch Learning', 'Inkwell Media', 'Jetstream Air', 'Kestrel Security', 'Lattice Bio', 'Mosaic Retail', 'Nimbus Finance', 'Orbit Foods', 'Pioneer Build', 'Quill Insurance', 'Rally Sports', 'Signal Telecom', 'Trellis Farms']

export const RECIPES: Recipe[] = [
  /* Agencies */
  { id: 'weekly-brief', role: 'agency', title: 'Weekly brief for every client', outcome: 'Every client gets a finished 6-slide brief each Monday. Account managers hear only about the ones that need them.', when: 'Every Monday, 06:00', data: ['Spend', 'Conversions', 'Revenue / ROAS', 'Targets'], per: 'client', perPlural: 'clients', units: 214, primary: 'Client stakeholder · email', alert: 'Account manager · Slack DM', rule: 'ROAS down more than 15% week over week', output: 'Slide deck', saved: 'About 1 hour per client per week', minutesPerUnit: 60, fields: ['client_id', 'date', 'spend', 'revenue', 'target'], co: 'tenwick', sample: agencyClients, kpi: 'ROAS', alertLine: (n) => `${n}: ROAS fell 22% week over week. Paid social drove most of the drop.` },
  { id: 'pacing', role: 'agency', title: 'Budget pacing alerts', outcome: 'Catch every client that will over- or under-spend this month while there is still time to fix it.', when: 'Every day, 08:00', data: ['Daily spend', 'Monthly budget', 'Flight dates'], per: 'client', perPlural: 'clients', units: 214, primary: '#ops-pacing · Slack digest', alert: 'Owning account manager · Slack DM', rule: 'Pacing off plan by more than 10%', output: 'Alert digest', saved: 'About 15 minutes per client per week', minutesPerUnit: 15, fields: ['client_id', 'date', 'spend', 'budget'], co: 'tenwick', sample: agencyClients, kpi: 'Pacing', alertLine: (n) => `${n} is pacing 18% over budget with 9 days left.` },
  { id: 'qbr', role: 'agency', title: 'Quarterly review deck', outcome: 'A branded QBR deck per client, with the quarter’s wins, misses and next steps written for you.', when: 'First Monday of the quarter', data: ['Quarterly performance', 'Targets', 'Channel mix'], per: 'client', perPlural: 'clients', units: 214, primary: 'Account manager · email for review', alert: 'VP Client Services · weekly roll-up', rule: 'Quarter below target by 10% or more', output: 'Slide deck', saved: 'About 4 hours per client per quarter', minutesPerUnit: 20, fields: ['client_id', 'quarter', 'spend', 'revenue', 'target'], co: 'tenwick', sample: agencyClients, kpi: 'vs target', alertLine: (n) => `${n} finished the quarter 14% under target.` },
  { id: 'anomaly', role: 'agency', title: 'Overnight anomaly watch', outcome: 'Wake up to a short list of clients whose numbers moved in a way nobody planned.', when: 'Every day, 06:30', data: ['Daily KPIs by channel'], per: 'client', perPlural: 'clients', units: 214, primary: 'Analytics team · Slack', alert: 'Account manager · Slack DM', rule: 'Any KPI outside its 4-week normal range', output: 'Alert digest', saved: 'About 10 minutes per client per week', minutesPerUnit: 10, fields: ['client_id', 'date', 'channel', 'kpi', 'value'], co: 'tenwick', sample: agencyClients, kpi: 'Anomalies', alertLine: (n) => `${n}: cost per click doubled overnight on brand search.` },
  /* Platforms */
  { id: 'brand-pack', role: 'platform', title: 'Monthly pack for every brand', outcome: 'Every brand partner gets its own monthly results pack, not just your top 10%.', when: 'First business day of the month', data: ['Brand performance', 'Category benchmarks', 'Offers and redemptions'], per: 'brand', perPlural: 'brands', units: 3000, primary: 'Brand contact · email + shared room', alert: 'Partner manager · Slack DM', rule: 'Brand below category benchmark two months running', output: 'Slide deck', saved: 'About 2 hours per brand per month', minutesPerUnit: 30, fields: ['brand_id', 'month', 'sales', 'redemptions', 'benchmark'], co: 'teamloft', sample: brands, kpi: 'vs category', alertLine: (n) => `${n} has trailed its category for two months.` },
  { id: 'at-risk', role: 'platform', title: 'At-risk brand alerts', outcome: 'Tell partner managers which brands are quietly reducing spend before renewal.', when: 'Every Monday, 07:00', data: ['Spend trend', 'Logins', 'Renewal dates'], per: 'brand', perPlural: 'brands', units: 3000, primary: 'Partnerships team · Slack', alert: 'Partner manager · Slack DM', rule: 'Spend down 25% and renewal within 90 days', output: 'Alert digest', saved: 'About 5 minutes per brand per week', minutesPerUnit: 5, fields: ['brand_id', 'week', 'spend', 'renewal_date'], co: 'teamloft', sample: brands, kpi: 'Spend trend', alertLine: (n) => `${n}: spend down 31% and renewal in 54 days.` },
  /* Fintech */
  { id: 'payment-fail', role: 'fintech', title: 'Daily payment-failure monitor', outcome: 'Know by 7am which payment rails, banks or merchants started failing overnight.', when: 'Every day, 07:00', data: ['Transactions', 'Decline codes', 'Processor'], per: 'merchant segment', perPlural: 'merchant segments', units: 40, primary: 'Payments ops · Slack', alert: 'On-call payments lead · Slack DM', rule: 'Failure rate up 1.5 points vs 7-day average', output: 'Alert digest', saved: 'About 30 minutes per day', minutesPerUnit: 1, fields: ['segment_id', 'date', 'attempts', 'failures', 'decline_code'], co: 'halvorsen', sample: partners.map((p) => p.split(' ')[0] + ' merchants'), kpi: 'Failure rate', alertLine: (n) => `${n}: card failures up 2.1 points since midnight.` },
  { id: 'capital-pack', role: 'fintech', title: 'Monthly capital-partner pack', outcome: 'Each credit facility gets its covenant and performance pack on day 3, already checked.', when: 'Third business day of the month', data: ['Loan tape', 'Delinquency', 'Covenants'], per: 'capital partner', perPlural: 'capital partners', units: 12, primary: 'Partner contact · email after approval', alert: 'Head of Capital Markets · Slack', rule: 'Any covenant within 10% of its limit', output: 'Document', saved: 'About 1 day per partner per month', minutesPerUnit: 480, fields: ['facility_id', 'month', 'balance', 'dpd_30', 'covenant_limit'], co: 'halvorsen', sample: partners, kpi: 'Covenant headroom', alertLine: (n) => `${n}: 30+ day delinquency is 8% away from its covenant limit.` },
  /* SaaS */
  { id: 'health-qbr', role: 'saas', title: 'Customer health review per account', outcome: 'Every customer success manager gets a ready QBR for each account, with risks flagged.', when: 'First Monday of the quarter', data: ['Product usage', 'Seats', 'Support tickets', 'ARR'], per: 'account', perPlural: 'accounts', units: 380, primary: 'Customer success manager · email', alert: 'Head of CS · Slack', rule: 'Seat use below 40% or usage down 30%', output: 'Slide deck', saved: 'About 2 hours per account per quarter', minutesPerUnit: 20, fields: ['account_id', 'date', 'active_seats', 'paid_seats', 'arr'], co: 'teamloft', sample: accounts, kpi: 'Seat use', alertLine: (n) => `${n}: only 34% of paid seats active this month.` },
  { id: 'pipeline', role: 'saas', title: 'Weekly pipeline review', outcome: 'A one-page pipeline summary for each sales team before Monday’s meeting.', when: 'Every Monday, 07:00', data: ['Opportunities', 'Stages', 'Quota'], per: 'sales team', perPlural: 'sales teams', units: 8, primary: 'Sales manager · email', alert: 'VP Sales · Slack', rule: 'Coverage below 3x quota', output: 'Document', saved: 'About 1 hour per team per week', minutesPerUnit: 60, fields: ['team_id', 'week', 'pipeline', 'quota'], co: 'teamloft', sample: accounts.map((a) => a.split(' ')[0] + ' team'), kpi: 'Coverage', alertLine: (n) => `${n}: pipeline coverage fell to 2.4x quota.` },
]

export const ROLES: { id: Role; label: string; sub: string; co: string }[] = [
  { id: 'agency', label: 'Agency', sub: 'We report to many clients', co: 'tenwick' },
  { id: 'platform', label: 'Platform', sub: 'Our product reports to many brands', co: 'teamloft' },
  { id: 'fintech', label: 'Fintech', sub: 'Lending, payments or banking', co: 'halvorsen' },
  { id: 'saas', label: 'SaaS company', sub: 'Internal teams and customers', co: 'teamloft' },
]

export const PERSONAS: { id: Persona; label: string; sub: string }[] = [
  { id: 'builder', label: 'I build reports', sub: 'Analyst, data lead, ops' },
  { id: 'reader', label: 'I read reports', sub: 'Leader, account manager' },
  { id: 'admin', label: 'I set up tools', sub: 'Admin, IT, data engineering' },
]

export const recipesFor = (role: Role | null) => (role ? RECIPES.filter((r) => r.role === role) : RECIPES)
export const recipeById = (id?: string) => RECIPES.find((r) => r.id === id)
export const roleCo = (role: Role | null) => ROLES.find((r) => r.id === role)?.co ?? 'tenwick'
