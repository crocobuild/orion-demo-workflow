/* Workflow canvas + analysis notebook for each company.
   Tenwick's data sources and cell titles are captured from the real Orion trial;
   cell bodies beyond the ones observed are representative. */

export interface Source {
  name: string
  kind: 'BigQuery' | 'Looker'
  sql?: string
  looker?: { model: string; explore: string; fields: string[]; filter: string }
}
export interface Cell {
  code: string
  /** Gravity annotation shown under the cell */
  gravity?: string
}
export interface WorkflowSpec {
  id: string
  name: string
  purpose: string
  lastRun: string | null
  runDuration?: string
  outputDuration?: string
  ranAgo?: string
  analysisName: string
  outputName: string
  connections: { bq: number; looker: number }
  cellCount: number
  sources: Source[]
  cells: Cell[]
}

const P = 'velocity-423323'

const tenwickCells: Cell[] = [
  {
    code: `import numpy as np
import polars as pl
import altair as alt
from datetime import date, timedelta

launch = leads_raw.select(pl.col('launch_date').min()).collect().item()
today = date.today()
yday = today - timedelta(days=1)
print('launch', launch, 'yday', yday)
print(leads_raw.select(pl.col('created_date').min().alias('lo'), pl.col('created_date').max().alias('hi'), pl.len().alias('n')).collect())
print(spend_daily.select(pl.col('day').min().alias('lo'), pl.col('day').max().alias('hi')).collect())
print(pipe_plan_daily.select(pl.col('day').min().alias('lo'), pl.col('day').max().alias('hi'), pl.col('plan_usd').sum()).collect())
print(auction_weekly.group_by('competitor_domain').agg(pl.col('week').min().alias('lo'), pl.col('week').max().alias('hi'), pl.len()).collect())
print(sdrs.collect())`,
    gravity: 'Orion starts every notebook by checking the date range of each source. That is how it derives the launch window on every run instead of hard-coding dates.',
  },
  { code: 'from calendar import monthrange' },
  { code: `aw = auction_weekly.collect()
own = aw.filter(pl.col('competitor_domain') == 'tenwick.com')
pk = aw.filter(pl.col('competitor_domain') == 'peoplekiln.com')
pk0 = pk.filter(pl.col('overlap_rate_pct') > 0)['week'].min()
print('PeopleKiln first seen', pk0)` },
  { code: `def two(since, base):
    """Since-launch value vs. the same number of days before launch."""
    return {'value': since, 'compare': base, 'delta': (since - base) / base if base else None}` },
  { code: "sm = (ls.group_by('sdr_month', 'period').agg(pl.col('mql_n').sum().alias('mqls'), pl.col('first_touch_hours').median().alias('med_h')))" },
  { code: 'yday = date.today() - timedelta(days=1)' },
  { code: 'd_leads = None' },
  { code: "print('ok')" },
  { code: 'sdr_active_daily = act # grouped daily active-SDR frame built from dim_sdrs start/end dates' },
  { code: "d_is = d_is.with_columns(pl.col('share_pct').alias('share_suffix'))" },
  {
    code: `dm = d_mql.group_by('created_date').agg(pl.col('first_touch_hours').median().alias('dmed'),
    pl.len().cast(pl.Float64).alias('n'),
    pl.col('first_touch_hours').mean().alias('dmean'))
s_ = dm.filter(pl.col('created_date') >= launch)
print((s_['dmed'] * s_['n']).sum() / s_['n'].sum(),
      (s_['dmean'] * s_['n']).sum() / s_['n'].sum(),
      d_mql.filter(pl.col('created_date') >= launch)['first_touch_hours'].median())
result = {'kpis': result_kpis}`,
    gravity: 'This cell prints three different "speed to lead" numbers: a volume-weighted average of daily medians, a weighted average of daily means, and the true median. They can differ by hours. It is the most likely reason the dashboard tile (29.4h) and the governed metric (27h) disagree.',
  },
  { code: `def approx(bucket):
    lo, hi = bucket
    return f"{lo} to {hi}" if hi else f"{lo} and over"` },
  { code: "dsp = d_mql.group_by('created_date').agg(pl.col('first_touch_hours').quantile(0.9).alias('p90'))" },
  { code: "FORM_LABELS = {'lgf_linkedin': 'LinkedIn LGF', 'contact_sales': 'Contact sales', 'demo_request': 'Demo request', 'content_download': 'Content download', 'free_tool': 'Free tool', 'webinar_registration': 'Webinar registration'}" },
  { code: `d_sdr_bins = d_sdr_bins.with_columns(
    pl.when(pl.col('mqls_per_sdr') < 120).then(pl.lit('Under 120'))
      .when(pl.col('mqls_per_sdr') < 160).then(pl.lit('120 to 159'))
      .when(pl.col('mqls_per_sdr') < 200).then(pl.lit('160 to 199'))
      .otherwise(pl.lit('200 and over')).alias('load_bin'))` },
  { code: 'from datetime import date, timedelta' },
  { code: 'from datetime import date, timedelta' },
  { code: 'from datetime import date, timedelta' },
  { code: "print(camp['campaign_id'].n_unique(), camp.height)" },
  { code: "f_auction = (aw3.filter((pl.col('week') >= pk0) & (pl.col('week') <= yday)))" },
  { code: "f_attr = f_attr.with_columns(pl.col('w_live').alias('tenwick_live_credit'))" },
  { code: 'import polars as pl' },
  { code: "f_attr = f_attr.collect() if hasattr(f_attr, 'collect') else f_attr" },
  { code: "f_attr = f_attr.collect() if hasattr(f_attr, 'collect') else f_attr" },
  { code: 'fa = f_attr' },
  { code: "f_attr = f_attr.collect() if hasattr(f_attr, 'collect') else f_attr" },
  { code: 'import polars as pl' },
  { code: 'import polars as pl' },
  {
    code: `lk_r = (looker_leads.collect()
    .group_by('leads.form_type')
    .agg(pl.col('leads.lead_count').sum(), pl.col('leads.mql_count').sum()))
print(lk_r)`,
    gravity: 'A cross-check against Looker. If the governed Looker explore and the warehouse disagree, Orion flags it instead of publishing.',
  },
  { code: `def eager(f):
    return f.collect() if hasattr(f, 'collect') else f` },
  { code: 'from datetime import date, timedelta' },
  { code: 'from datetime import date, timedelta' },
  { code: 'import polars as pl' },
  { code: 'import polars as pl' },
  { code: 'import polars as pl' },
  { code: 'import polars as pl' },
]

export const workflows: Record<string, WorkflowSpec> = {
  tenwick: {
    id: 'wf-tenwick',
    name: 'Daily Tenwick Story Dashboard Refresh',
    purpose: 'Re-extracts Tenwick marketing data and republishes the Tenwick story dashboard every day so launch windows re-age correctly.',
    lastRun: 'Nov 24, 2026, 10:18 PM',
    runDuration: '6m 23s',
    outputDuration: '56s',
    ranAgo: '1w ago',
    analysisName: 'Tenwick story dashboard',
    outputName: 'Tenwick Marketing Story',
    connections: { bq: 1, looker: 1 },
    cellCount: 36,
    sources: [
      { name: 'attr_camp', kind: 'BigQuery', sql: `SELECT DATE(created_at) AS day, model, program, campaign_id, SUM(credited_pipeline_usd) AS credited_usd FROM \`${P}.tenwick_marketing.fct_attribution\` WHERE created_at IS NOT NULL GROUP BY 1, 2, 3, 4` },
      { name: 'attr_daily', kind: 'BigQuery', sql: `SELECT DATE(created_at) AS day, model, program, SUM(credited_pipeline_usd) AS credited_usd FROM \`${P}.tenwick_marketing.fct_attribution\` WHERE created_at IS NOT NULL GROUP BY 1, 2, 3` },
      { name: 'auction_weekly', kind: 'BigQuery', sql: `SELECT a.week, a.competitor_domain, AVG(a.impression_share_pct) AS impression_share_pct, AVG(a.overlap_rate_pct) AS overlap_rate_pct, COUNT(*) AS n_rows FROM \`${P}.tenwick_marketing.fct_auction_insights\` a JOIN \`${P}.tenwick_marketing.dim_campaigns\` c ON c.campaign_id = a.campaign_id WHERE LOWER(c.sub_channel) = 'brand search' GROUP BY 1, 2` },
      { name: 'campaign_dim', kind: 'BigQuery', sql: `SELECT campaign_id, name AS campaign_name, COALESCE(channel, 'Unknown') AS channel, COALESCE(sub_channel, 'Unknown') AS sub_channel, COALESCE(platform, 'Unknown') AS platform FROM \`${P}.tenwick_marketing.dim_campaigns\` WHERE campaign_id IS NOT NULL` },
      { name: 'lead_dims', kind: 'BigQuery', sql: `SELECT lead_id, COALESCE(original_source, 'Unknown') AS original_source, COALESCE(company_size_band, 'Unknown') AS company_size_band, campaign_id AS lead_campaign_id FROM \`${P}.tenwick_marketing.dim_leads\` WHERE is_duplicate = FALSE AND created_at IS NOT NULL` },
      { name: 'leads_raw', kind: 'BigQuery', sql: `WITH launch AS (SELECT MIN(launch_date) d FROM \`${P}.tenwick_marketing.dim_campaigns\` WHERE name = '2026 HR Benchmark Report LGF'), inc AS (SELECT DISTINCT date FROM \`${P}.tenwick_marketing.fct_web_sessions_daily\` WHERE incident_id = 'WEB-412'), opp AS (SELECT DISTINCT contact_id FROM \`${P}.tenwick_marketing.fct_opportunities\` WHERE contact_id IS NOT NULL) SELECT l.lead_id, DATE(l.created_at) AS created_date, DATE_TRUNC(DATE(l.created_at), WEEK(MONDAY)) AS created_week, l.form_type, IF(l.form_type = 'lgf_linkedin', 'LGF', 'Other forms') AS form_group, IF(l.is_mql, 1, 0) AS is_mql, DATE(l.mql_at) AS mql_date, DATE_TRUNC(DATE(l.mql_at), MONTH) AS mql_month, IF(l.sql_at IS NOT NULL, 1, 0) AS is_sql, IF(o.contact_id IS NOT NULL, 1, 0) AS has_opp, l.first_touch_hours, IF(l.is_paid_source, 1, 0) AS is_paid, l.sdr_owner, launch.d AS launch_date, IF(inc.date IS NOT NULL, 1, 0) AS in_web412 FROM \`${P}.tenwick_marketing.dim_leads\` l CROSS JOIN launch LEFT JOIN inc ON inc.date = DATE(l.created_at) LEFT JOIN opp o ON o.contact_id = l.contact_id WHERE l.is_duplicate = FALSE AND l.created_at IS NOT NULL` },
      { name: 'looker_leads', kind: 'Looker', looker: { model: 'tenwick', explore: 'leads', fields: ['leads.created_date', 'leads.form_type', 'leads.lead_count', 'leads.mql_count', 'leads.paid_lead_count'], filter: 'leads.created_date = 120 days' } },
      { name: 'pipe_plan_daily', kind: 'BigQuery', sql: `WITH bounds AS (SELECT DATE(MIN(created_at)) AS lo FROM \`${P}.tenwick_marketing.fct_attribution\`), days AS (SELECT d AS day FROM bounds, UNNEST(GENERATE_DATE_ARRAY(DATE_TRUNC(bounds.lo, MONTH), LAST_DAY(CURRENT_DATE(), MONTH))) AS d), act AS (SELECT DATE(created_at) AS day, SUM(credited_pipeline_usd) AS actual_usd FROM \`${P}.tenwick_marketing.fct_attribution\` WHERE model = 'w_shaped' GROUP BY 1), plan AS (SELECT month, SUM(planned_pipeline_usd) AS planned FROM \`${P}.tenwick_marketing.fct_marketing_budget\` GROUP BY 1) SELECT days.day, DATE_TRUNC(days.day, MONTH) AS month, COALESCE(act.actual_usd, 0) AS actual_usd, COALESCE(plan.planned / DATE_DIFF(DATE_ADD(plan.month, INTERVAL 1 MONTH), plan.month, DAY), 0) AS plan_usd FROM days LEFT JOIN act ON act.day = days.day LEFT JOIN plan ON plan.month = DATE_TRUNC(days.day, MONTH) WHERE days.day <= CURRENT_DATE()` },
      { name: 'plan_channel', kind: 'BigQuery', sql: `SELECT month, COALESCE(channel, 'Unknown') AS channel, SUM(planned_pipeline_usd) AS planned_pipeline_usd FROM \`${P}.tenwick_marketing.fct_marketing_budget\` WHERE month IS NOT NULL GROUP BY 1, 2` },
      { name: 'sdrs', kind: 'BigQuery', sql: `SELECT sdr_id, start_date, end_date, monthly_mql_capacity FROM \`${P}.tenwick_marketing.dim_sdrs\` WHERE sdr_id IS NOT NULL` },
      { name: 'spend_camp', kind: 'BigQuery', sql: `SELECT date AS day, campaign_id, is_brand, SUM(spend_usd) AS spend_usd, SUM(clicks) AS clicks, SUM(impressions) AS impressions FROM \`${P}.tenwick_marketing.fct_ad_spend_daily\` WHERE date IS NOT NULL GROUP BY 1, 2, 3` },
      { name: 'spend_daily', kind: 'BigQuery', sql: `SELECT s.date AS day, IF(LOWER(c.sub_channel) = 'brand search', 1, 0) AS is_brand_campaign, SUM(s.spend_usd) AS spend_usd, SUM(s.clicks) AS clicks, SUM(s.impressions) AS impressions FROM \`${P}.tenwick_marketing.fct_ad_spend_daily\` s LEFT JOIN \`${P}.tenwick_marketing.dim_campaigns\` c ON c.campaign_id = s.campaign_id WHERE s.date IS NOT NULL GROUP BY 1, 2` },
    ],
    cells: tenwickCells,
  },

  teamloft: {
    id: 'wf-teamloft',
    name: 'Daily Teamloft story dashboard refresh',
    purpose: 'Re-extracts the Teamloft marts and republishes the Teamloft story dashboard for the self-serve trial every day.',
    lastRun: null,
    analysisName: 'Teamloft story dashboard data',
    outputName: 'Growth: Activation, Pricing, and ARR',
    connections: { bq: 1, looker: 0 },
    cellCount: 35,
    sources: [
      { name: 'cohorts', kind: 'BigQuery', sql: `SELECT workspace_id, signup_week, signup_platform, app_version, plan_tier, activated_7d, activation_window_closed, exclude_from_governed_activation FROM \`${P}.teamloft_product.fct_signup_cohorts\` WHERE is_test = FALSE` },
      { name: 'core_events', kind: 'BigQuery', sql: `SELECT workspace_id, DATE(event_at) AS day, event_name, platform, incident_id FROM \`${P}.teamloft_product.mart_core_events\` WHERE event_name IN ('task_created', 'task_completed', 'comment_added', 'doc_edited', 'project_created')` },
      { name: 'onboarding_steps', kind: 'BigQuery', sql: `SELECT workspace_id, app_version, MAX(step = 'project_created') AS created_project, COUNTIF(step = 'invite_accepted') >= 2 AS got_invites, COUNTIF(step = 'task_completed') >= 5 AS activated FROM \`${P}.teamloft_product.fct_onboarding_events\` WHERE days_since_signup <= 7 GROUP BY 1, 2` },
      { name: 'releases', kind: 'BigQuery', sql: `SELECT version, release_date, platform, notes FROM \`${P}.teamloft_product.dim_releases\`` },
      { name: 'mrr_monthly', kind: 'BigQuery', sql: `SELECT month, plan_tier, SUM(new_mrr) AS new_mrr, SUM(expansion_mrr) AS expansion_mrr, SUM(reactivation_mrr) AS reactivation_mrr, SUM(price_effect) AS price_effect, SUM(contraction_mrr) AS contraction_mrr, SUM(churned_mrr) AS churned_mrr FROM \`${P}.teamloft_product.mart_mrr_monthly\` GROUP BY 1, 2` },
      { name: 'subs', kind: 'BigQuery', sql: `SELECT workspace_id, plan_tier, seats, price, discount_pct, price_version, valid_from, valid_to FROM \`${P}.teamloft_product.fct_subscriptions\`` },
      { name: 'seat_audit', kind: 'BigQuery', sql: `SELECT workspace_id, audit_date, paid_seats, active_seats_28d, SAFE_DIVIDE(active_seats_28d, paid_seats) AS utilization FROM \`${P}.teamloft_product.fct_seat_audit\`` },
      { name: 'integrations', kind: 'BigQuery', sql: `SELECT workspace_id, integration, status, error_code, connected_at FROM \`${P}.teamloft_product.fct_integration_connections\`` },
    ],
    cells: [
      { code: `import polars as pl
from datetime import date, timedelta

v5 = releases.filter(pl.col('version') == '5.0').select('release_date').collect().item()
print('v5.0 shipped', v5)` },
      {
        code: `c = cohorts.filter(pl.col('activation_window_closed') & ~pl.col('exclude_from_governed_activation')).collect()
weekly = c.group_by('signup_week').agg(pl.col('activated_7d').mean().alias('rate')).sort('signup_week')`,
        gravity: 'Two filters do the governance here: only cohorts whose 7 days have passed, and none touched by INC-2291. Drop either and the activation line moves.',
      },
      { code: `post = c.filter(pl.col('signup_week') >= v5)
by_ver = post.filter(pl.col('signup_platform') != 'web').group_by('app_version').agg(pl.col('activated_7d').mean(), pl.len())` },
      {
        code: `def wilson(p, n, z=1.96):
    d = 1 + z**2 / n
    c = (p + z**2 / (2 * n)) / d
    h = z * ((p * (1 - p) / n + z**2 / (4 * n**2)) ** 0.5) / d
    return c - h, c + h`,
        gravity: 'Confidence intervals: the 4.9 group is small (n = 98), so Orion shows how uncertain its rate is before comparing it to 5.0.',
      },
      { code: "funnel = onboarding_steps.collect().group_by('app_version').agg(pl.col('created_project').mean(), pl.col('got_invites').mean(), pl.col('activated').mean())" },
      { code: "mrr = mrr_monthly.collect().filter(pl.col('plan_tier') == 'team').sort('month')" },
      { code: "price_start = subs.filter(pl.col('price_version') == 'list_v2').select(pl.col('valid_from').min()).collect().item()" },
      { code: "util = seat_audit.collect().with_columns(pl.when(pl.col('utilization') < 0.4).then(pl.lit('Under 40%')).otherwise(pl.lit('40% and over')).alias('band'))" },
      { code: "paywall = integrations.filter(pl.col('error_code') == 'plan_not_eligible').select(pl.col('workspace_id').n_unique()).collect().item()" },
      { code: "result = {'kpis': kpis, 'frames': {'activation': weekly, 'funnel': funnel, 'mrr': mrr}}" },
    ],
  },

  stellwood: {
    id: 'wf-stellwood',
    name: 'Stellwood Greenville Story Dashboard Refresh',
    purpose: 'Refreshes the Stellwood story data and republishes the Greenville story dashboard for the self-serve trial.',
    lastRun: null,
    analysisName: 'Stellwood story dashboard data',
    outputName: 'Stellwood Operations: Greenville Story',
    connections: { bq: 1, looker: 1 },
    cellCount: 15,
    sources: [
      { name: 'order_service', kind: 'BigQuery', sql: `SELECT week, dc_id, COUNT(*) AS orders, AVG(IF(on_time AND in_full_first_shipment, 1, 0)) AS governed_otif, AVG(IF(in_full_first_shipment, 1, 0)) AS in_full FROM \`${P}.stellwood_ops.fct_sales_orders\` WHERE promise_date_basis = 'customer_confirmed' GROUP BY 1, 2` },
      { name: 'order_lines', kind: 'BigQuery', sql: `SELECT order_id, line_id, sku_id, dc_id, qty_ordered, qty_first_shipment, unit_price, backorder_ship_date FROM \`${P}.stellwood_ops.fct_order_lines\`` },
      { name: 'purchase_orders', kind: 'BigQuery', sql: `SELECT po_id, supplier_id, ship_from_location, dc_id, ordered_at, promised_at, received_at, DATE_DIFF(DATE(received_at), DATE(ordered_at), DAY) AS lead_days FROM \`${P}.stellwood_ops.fct_purchase_orders\`` },
      { name: 'inventory_daily', kind: 'BigQuery', sql: `SELECT day, sku_id, dc_id, available_units, demand_trailing_30d_units, safety_stock_units FROM \`${P}.stellwood_ops.fct_inventory_daily\` WHERE demand_trailing_30d_units > 0` },
      { name: 'sku_dim', kind: 'BigQuery', sql: `SELECT sku_id, system_abc_class, abc_last_refreshed, revenue_90d FROM \`${P}.stellwood_ops.dim_sku\`` },
      { name: 'freight_weekly', kind: 'BigQuery', sql: `SELECT week, dc_id, inbound_usd, outbound_usd, transfer_usd, expedite_usd, units_shipped FROM \`${P}.stellwood_ops.fct_freight_weekly\`` },
      { name: 'looker_otif', kind: 'Looker', looker: { model: 'stellwood', explore: 'order_service', fields: ['order_service.week', 'order_service.dc_id', 'order_service.governed_otif_pct', 'order_service.line_otif_original_pct'], filter: 'order_service.week = 20 weeks' } },
    ],
    cells: [
      { code: `import polars as pl
greenville_start = purchase_orders.filter(pl.col('ship_from_location') == 'Greenville').select(pl.col('ordered_at').min()).collect().item()` },
      {
        code: `otif = order_service.collect()
lk = looker_otif.collect()
check = otif.join(lk, left_on=['week', 'dc_id'], right_on=['order_service.week', 'order_service.dc_id'])`,
        gravity: 'Orion reconciles its own OTIF against the governed Looker explore. Line-level OTIF comes along for comparison only: it is never the reported number.',
      },
      { code: "lead = purchase_orders.collect().filter(pl.col('supplier_id') == 'KESSLER').group_by('ship_from_location').agg(pl.col('lead_days').quantile(0.25), pl.col('lead_days').median(), pl.col('lead_days').quantile(0.75))" },
      { code: "bo = order_lines.filter(pl.col('backorder_ship_date').is_null() & (pl.col('qty_first_shipment') < pl.col('qty_ordered'))).collect()" },
      {
        code: `vel = sku_dim.collect().sort('revenue_90d', descending=True).with_columns((pl.col('revenue_90d').cum_sum() / pl.col('revenue_90d').sum()).alias('cum'))
vel = vel.with_columns(pl.when(pl.col('cum') <= 0.8).then(pl.lit('A')).when(pl.col('cum') <= 0.95).then(pl.lit('B')).otherwise(pl.lit('C')).alias('actual_class'))`,
        gravity: 'Recomputes ABC classes from the last 90 days of revenue because the nightly reclass job is still paused. Mismatches with system_abc_class are the 2,840 misclassified SKUs.',
      },
      { code: "ctrl = otif.group_by('week').agg(pl.col('governed_otif').mean()).sort('week')" },
      { code: "result = {'kpis': kpis, 'frames': {'backorders': bo_weekly, 'heatmap': heat, 'control': ctrl}}" },
    ],
  },

  halvorsen: {
    id: 'wf-halvorsen',
    name: 'Daily Halvorsen Finance Story Refresh',
    purpose: 'Re-extracts entity-grain finance data and republishes the Halvorsen Finance Story dashboard for project members every day at 08:00 UTC.',
    lastRun: null,
    analysisName: 'Halvorsen Finance Story v2 data (entity grain)',
    outputName: 'Halvorsen Finance Story',
    connections: { bq: 1, looker: 0 },
    cellCount: 10,
    sources: [
      { name: 'ar_monthly', kind: 'BigQuery', sql: `SELECT as_of_date, entity, SUM(open_ar_credit_usd) AS ar_credit, SUM(credit_revenue_90d_usd) AS rev_90d FROM \`${P}.halvorsen_finance.fct_ar_monthly\` GROUP BY 1, 2` },
      { name: 'ar_invoices', kind: 'BigQuery', sql: `SELECT invoice_id, customer_id, entity, invoice_date, due_date, paid_date, amount_usd, payment_terms, dispute_flag FROM \`${P}.halvorsen_finance.fct_ar_invoices\` WHERE credit_sale_flag = TRUE` },
      { name: 'customers', kind: 'BigQuery', sql: `SELECT customer_id, entity, default_terms, credit_hold_flag, valid_from, valid_to FROM \`${P}.halvorsen_finance.dim_customer\`` },
      { name: 'margin_monthly', kind: 'BigQuery', sql: `SELECT month, entity, net_revenue_usd, cogs_product_usd, freight_in_relieved_usd, freight_out_usd, reserve_usd FROM \`${P}.halvorsen_finance.fct_margin_monthly\`` },
      { name: 'carrier_invoices', kind: 'BigQuery', sql: `SELECT lane, mode, rate_card_version, SUM(cost_usd) / SUM(units) AS cost_per_unit FROM \`${P}.halvorsen_finance.fct_carrier_invoices\` GROUP BY 1, 2, 3` },
      { name: 'dept_opex', kind: 'BigQuery', sql: `SELECT month, department, basis, SUM(actual_usd) AS actual_usd, SUM(budget_usd) AS budget_usd FROM \`${P}.halvorsen_finance.fct_department_opex_monthly\` WHERE basis IN ('booked', 'amortized', 'restated') GROUP BY 1, 2, 3` },
    ],
    cells: [
      { code: `import polars as pl
ar = ar_monthly.collect()` },
      {
        code: `tot = ar.group_by('as_of_date').agg(pl.col('ar_credit').sum(), pl.col('rev_90d').sum())
dso = tot.with_columns((pl.col('ar_credit') / pl.col('rev_90d') * 90).alias('dso')).sort('as_of_date')`,
        gravity: 'Sum first, then divide: this is the governed way to combine entities. Averaging the three entity DSOs would give small Canada the same weight as the US.',
      },
      { code: "net60 = ar_invoices.filter(pl.col('payment_terms') == 'net_60').join(customers.filter(pl.col('default_terms') == 'net_60'), on='customer_id').collect()" },
      { code: "gm = margin_monthly.collect().with_columns(((pl.col('net_revenue_usd') - pl.col('cogs_product_usd') - pl.col('freight_in_relieved_usd') - pl.col('freight_out_usd') - pl.col('reserve_usd')) / pl.col('net_revenue_usd')).alias('gm_pct'))" },
      { code: "lanes = carrier_invoices.collect().pivot(on='rate_card_version', index='lane', values='cost_per_unit')" },
      {
        code: "opex = dept_opex.filter(pl.col('basis') == 'restated').collect()",
        gravity: 'Restated basis: FIN-014 moved design tools from G&A to Product Design. Booked numbers would show both departments wildly off budget for an accounting reason.',
      },
      { code: "result = {'kpis': kpis, 'frames': {'dso': dso, 'ccc': ccc, 'margin': gm, 'opex': opex}}" },
    ],
  },
}
