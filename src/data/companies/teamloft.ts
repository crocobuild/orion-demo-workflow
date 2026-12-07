import type { Company, Row } from '../types'

const C = { blue: '#3557f0', lblue: '#9fb0ff', yellow: '#f5b81c', gray: '#8a8aa0', red: '#e5484d', dark: '#16162a', slate: '#5b5b70' }

const WEEKS = ['Aug 23', 'Aug 30', 'Sep 06', 'Sep 13', 'Sep 20', 'Sep 27', 'Oct 04', 'Oct 11', 'Oct 18', 'Oct 25', 'Nov 01', 'Nov 08']
const ACT = [44.9, 45.1, 45.1, 44.2, 45.3, 45.0, 38.3, 37.8, 38.0, 37.8, 37.7, 37.7]
const activation: Row[] = WEEKS.map((w, i) => ({ w, rate: ACT[i] }))
// Trap view: INC-2291 lost ~85% of mobile events for three days, so the cohorts it overlapped look un-activated
const activationIncident: Row[] = WEEKS.map((w, i) => ({ w, rate: i === 3 ? 33.1 : i === 4 ? 36.4 : ACT[i] }))

const MONTHS = ['Nov 2025', 'Dec 2025', 'Jan 2026', 'Feb 2026', 'Mar 2026', 'Apr 2026', 'May 2026', 'Jun 2026', 'Jul 2026', 'Aug 2026', 'Sep 2026', 'Oct 2026']
const mrr: Row[] = MONTHS.map((m, i) => {
  const neu = [65, 80, 58, 58, 60, 68, 88, 62, 68, 65, 82, 76][i] * 1000
  const exp = [46, 40, 47, 46, 46, 50, 52, 54, 64, 75, 72, 76][i] * 1000
  const react = [4, 2, 4, 3, 2, 3, 2, 2, 2, 2, 2, 3][i] * 1000
  const price = [0, 0, 0, 0, 0, 0, 0, 0, 22, 103, 8, 8][i] * 1000
  const contr = -[2, 2, 2, 2, 2, 3, 2, 2, 3, 2, 5, 4][i] * 1000
  const churn = -[42, 36, 40, 32, 35, 46, 38, 56, 47, 48, 50, 56][i] * 1000
  return { m, neu, exp, react, price, contr, churn, net: neu + exp + react + price + contr + churn }
})

const retention = (legacy = 1): Row[] =>
  [0, 1, 2, 3, 4, 5].map((wk, i) => ({
    wk: String(wk),
    web: Math.min(100, [89, 76, 47, 44, 41, 45][i] * legacy),
    m50: Math.min(100, [84, 70, 45, 43, 39, 28][i] * legacy),
    m49: Math.min(100, [85, 85, 61, 56, 57, 67][i] * legacy),
  }))

export const teamloft: Company = {
  id: 'teamloft',
  name: 'Teamloft',
  project: 'Teamloft Product',
  domain: 'Product',
  description:
    'Teamloft is a fictional project collaboration SaaS company. Explore signups, activation, retention, MRR and pricing to see why mobile activation dropped after the onboarding v3 release, and what the Team tier price change did to revenue and churn.',
  theme: { accent: C.blue, accent2: C.yellow, ink: C.dark, tint: '#f1f4ff', display: 'Plus Jakarta Sans', header: 'circles', tabStyle: 'segment' },
  rooms: [],
  dashboard: {
    title: 'Teamloft Product: Mobile Activation and Team Pricing',
    viewerTitle: 'Teamloft Product: Mobile Activation and Team Pricing',
    kicker: 'Product and revenue',
    subtitle: 'Activation, retention and revenue since the onboarding v3 release and the Team price change',
    filters: [
      { label: 'Date range', options: ['All dates', 'Last 12 weeks', 'Last 8 weeks'] },
      { label: 'Current plan tier', options: ['All', 'Free', 'Team', 'Business', 'Enterprise'] },
    ],
    footer: 'Teamloft Product data. Activation rate is activated over new workspaces for mature cohorts; incident days are excluded from baselines. Changes are described as coinciding with releases unless a comparison group supports it. All data is fictional.',
    tabs: [
      {
        id: 'overview',
        label: 'Overview',
        heading: 'Overview',
        intro: 'Activation and revenue at a glance. Mature cohorts only.',
        kpis: [
          {
            label: 'Activation Rate (7-day)',
            value: '37.7%',
            sub: 'of new workspaces, latest mature cohort week',
            tone: 'warn',
            why: {
              meaning: 'Share of new workspaces that reach real team usage in their first week.',
              formula: 'Workspaces that create a project, get 2+ accepted invites and complete 5+ tasks within 7 days ÷ workspaces created.',
              source: 'dbt: activation_rate_7d (fct_signup_cohorts, mature cohorts only)',
              misread: 'Target is 45%. Do not use the old "logged in twice" definition from the 2023 board deck. Cohorts whose 7 days have not passed are excluded.',
            },
          },
          {
            label: 'Mobile vs. Web Activation Gap',
            value: '-13.4',
            sub: 'pts, mobile minus web',
            tone: 'warn',
            why: {
              meaning: 'How far mobile signups lag web signups on activation, same weeks and plan tiers.',
              formula: 'Mobile activation rate − web activation rate, in percentage points.',
              source: 'fct_signup_cohorts by signup_platform',
              misread: 'A gap alone does not prove the release caused it. The 4.9 comparison group (mobile users who did not update) is what makes the case.',
            },
          },
          {
            label: 'ARR',
            value: '$54.9m',
            sub: 'annual recurring revenue, as of yesterday',
            why: {
              meaning: 'What Teamloft would bill in a year at today’s subscriptions.',
              formula: 'MRR × 12, where MRR = Σ seats × price × (1 − discount).',
              source: 'dbt: mrr, arr (fct_subscriptions)',
              misread: 'Excludes one-time fees and tax. The current month is as of yesterday.',
            },
          },
          {
            label: 'ARR at Risk',
            value: '$1.84m',
            sub: 'latest renewal snapshot, upcoming quarter',
            tone: 'bad',
            why: {
              meaning: 'ARR renewing next quarter on accounts showing churn signals.',
              formula: 'Σ ARR of renewals next quarter where seat utilization < 40%.',
              source: 'seat_utilization (billing seat audit) joined to renewals',
              misread: 'Seat utilization comes from the billing audit, not fct_events, so it will not match an event count account by account.',
            },
          },
        ],
        charts: [
          {
            id: 'act',
            title: '7-day Activation Rate by Signup Week (Onboarding v3 Marked)',
            span: 2,
            hotspot: 'onboarding-v3',
            chart: { kind: 'line', data: activation, x: 'w', yFmt: 'pct', yDomain: [37, 46], yLabel: '7-day activation rate', xLabel: 'Signup week', marker: { x: 'Oct 04', label: 'Onboarding v3', hotspot: 'onboarding-v3' }, lines: [{ key: 'rate', label: 'Activation rate', color: C.blue }] },
            views: [
              { id: 'gov', label: 'Governed', chart: { kind: 'line', data: activation, x: 'w', yFmt: 'pct', yDomain: [37, 46], yLabel: '7-day activation rate', xLabel: 'Signup week', marker: { x: 'Oct 04', label: 'Onboarding v3' }, lines: [{ key: 'rate', label: 'Activation rate', color: C.blue }] } },
              { id: 'inc', label: 'Include INC-2291 cohorts', trap: 'inc-2291', chart: { kind: 'line', data: activationIncident, x: 'w', yFmt: 'pct', yDomain: [30, 46], yLabel: '7-day activation rate', xLabel: 'Signup week', marker: { x: 'Oct 04', label: 'Onboarding v3' }, lines: [{ key: 'rate', label: 'Activation rate (incl. incident)', color: C.red }] } },
            ],
          },
          {
            id: 'mrr',
            title: 'MRR Movements by Month (Team Price Change Marked)',
            span: 2,
            hotspot: 'price-change',
            chart: {
              kind: 'stackedBarLine',
              data: mrr,
              x: 'm',
              yFmt: 'usdK',
              yLabel: 'MRR change',
              marker: { x: 'Jul 2026', label: 'Team price change', hotspot: 'price-change' },
              bars: [
                { key: 'neu', label: 'New', color: C.blue },
                { key: 'exp', label: 'Expansion', color: C.lblue },
                { key: 'react', label: 'Reactivation', color: C.slate },
                { key: 'price', label: 'Price effect', color: C.yellow },
                { key: 'contr', label: 'Contraction', color: C.gray },
                { key: 'churn', label: 'Churn', color: C.red },
              ],
              line: { key: 'net', label: 'Net new MRR', color: C.dark },
            },
          },
        ],
      },
      {
        id: 'activation',
        label: 'Activation',
        heading: 'Activation',
        intro: 'Mobile vs. web since onboarding v3. Mobile users still on app 4.9 see the old onboarding, which makes them a natural comparison group.',
        kpis: [
          { label: 'Mobile Activation Rate', value: '32.1%', sub: 'iOS and Android signups, same weeks and plan tiers as web', tone: 'warn', why: { meaning: 'Activation for workspaces created on the mobile apps.', formula: '7-day activation rule, signup_platform in (ios, android).', source: 'fct_signup_cohorts', misread: 'Workspaces created in INC-2291 and the 6 days before it are excluded: the SDK bug lost their events.' } },
          { label: 'Web Activation Rate', value: '45.4%', sub: 'web signups, same weeks and plan tiers as mobile', why: { meaning: 'Activation for workspaces created on the web app.', formula: '7-day activation rule, signup_platform = web.', source: 'fct_signup_cohorts', misread: 'Web onboarding also changed in v3 but kept the invite step, and web activation held at target.' } },
          { label: 'Mobile on 4.9 (Comparison Group)', value: '41.8%', sub: 'post-release mobile signups on the prior app version', why: { meaning: 'Mobile signups after the release who were still on the old app, so still saw v2 onboarding.', formula: '7-day activation, app_version = 4.9, signups after the 5.0 release_date.', source: 'fct_signup_cohorts × dim_releases', misread: 'Small group (n = 98), so the confidence interval is wide. It still sits far above 5.0, which points at the release.' } },
        ],
        charts: [
          {
            id: 'ret',
            title: 'Weekly Retention After Signup, Web vs. Mobile 5.0 vs. 4.9',
            span: 2,
            chart: { kind: 'line', data: retention(), x: 'wk', yFmt: 'pct', yDomain: [0, 100], yLabel: 'Workspaces with a core event', xLabel: 'Weeks since signup', lines: [{ key: 'web', label: 'Web', color: C.dark }, { key: 'm50', label: 'Mobile 5.0', color: C.blue }, { key: 'm49', label: 'Mobile 4.9', color: C.gray }] },
            views: [
              { id: 'core', label: 'Core events', chart: { kind: 'line', data: retention(), x: 'wk', yFmt: 'pct', yDomain: [0, 100], yLabel: 'Workspaces with a core event', xLabel: 'Weeks since signup', lines: [{ key: 'web', label: 'Web', color: C.dark }, { key: 'm50', label: 'Mobile 5.0', color: C.blue }, { key: 'm49', label: 'Mobile 4.9', color: C.gray }] } },
              { id: 'any', label: 'Any event (legacy)', trap: 'legacy-active', chart: { kind: 'line', data: retention(1.18), x: 'wk', yFmt: 'pct', yDomain: [0, 100], yLabel: 'Workspaces with any event', xLabel: 'Weeks since signup', lines: [{ key: 'web', label: 'Web', color: C.dark }, { key: 'm50', label: 'Mobile 5.0', color: C.blue }, { key: 'm49', label: 'Mobile 4.9', color: C.gray }] } },
            ],
          },
          {
            id: 'funnel',
            title: 'Onboarding Funnel, Mobile 5.0 vs. 4.9',
            span: 2,
            hotspot: 'onboarding-v3',
            chart: {
              kind: 'hbarGroup',
              y: 'step',
              xFmt: 'pct',
              xMax: 110,
              xLabel: 'Share of signups',
              data: [
                { step: 'Signed up', a: 100, b: 100 },
                { step: 'Created a project', a: 85, b: 84 },
                { step: 'Got 2+ accepted invites', a: 51, b: 23 },
                { step: 'Activated (5+ tasks)', a: 42, b: 21 },
              ],
              bars: [
                { key: 'a', label: 'Mobile 4.9 (n = 98)', color: C.gray },
                { key: 'b', label: 'Mobile 5.0 (n = 983)', color: C.blue },
              ],
            },
            insight: 'The 28-point gap opens at the invite step: v3 moved the team invite into a modal after project creation, with "Invite later" as the primary button.',
          },
          {
            id: 'ci',
            title: 'Mobile Activation by App Version, with 95% Confidence Intervals',
            span: 2,
            chart: {
              kind: 'ciBar',
              yMax: 55,
              bars: [
                { label: 'App 4.9, before v3', value: 42.6, lo: 39.6, hi: 45.6, n: 1000, color: C.gray },
                { label: 'App 4.9, after v3', value: 41.8, lo: 32.5, hi: 51.6, n: 98, color: C.gray },
                { label: 'App 5.0, after v3', value: 21.2, lo: 18.7, hi: 23.8, n: 983, color: C.blue },
              ],
            },
          },
        ],
      },
      {
        id: 'expansion',
        label: 'Expansion & Pricing',
        heading: 'Expansion & Pricing',
        intro: 'What the Team price change did to revenue and churn, and where expansion comes from.',
        kpis: [
          { label: 'Team Paywall Hits', value: '267', sub: 'distinct workspaces, last complete week', why: { meaning: 'Team workspaces that tried to connect an integration only Business includes.', formula: "Distinct workspaces with fct_integration_connections.error_code = 'plan_not_eligible'.", source: 'fct_integration_connections', misread: 'These are upgrade signals, but paywall hits are not wired to Sales-assist routing yet, so nobody follows up.' } },
          { label: 'Team ARR Added by the Price Change', value: '$1.30m', sub: 'repriced Team since the price change', tone: 'warn', why: { meaning: 'Extra ARR from moving Team list price from $10 to $12 a seat.', formula: 'Σ price_effect MRR on Team since the first list_v2 version × 12.', source: 'mart_mrr_monthly.price_effect', misread: 'Annual plans are grandfathered to renewal, so more price effect is still to come. Memo expected +18 to 22% Team MRR.' } },
          { label: 'Churn Multiple, Low-Usage Team Accounts', value: '5.3', sub: 'times the churn rate of Team accounts at 40% and over', tone: 'warn', why: { meaning: 'How much more likely Team accounts using under 40% of their seats are to churn.', formula: 'Monthly logo churn (utilization < 40%) ÷ monthly logo churn (≥ 40%).', source: 'logo_churn_rate × seat_utilization', misread: 'Leadership tolerated up to +0.5 pt monthly Team churn. Low-usage accounts carry most of the increase: Team tier has no named CSM.' } },
        ],
        charts: [
          {
            id: 'seat',
            title: 'Seat Growth Before vs. After Connecting, by Integration',
            hotspot: 'integrations',
            chart: {
              kind: 'dumbbell',
              xMax: 3.5,
              xLabel: 'Seat growth per connection',
              rows: [
                { label: 'Salesforce', before: 1.05, after: 3.32 },
                { label: 'Google Drive', before: 1.14, after: 1.51 },
                { label: 'Jira', before: 1.31, after: 1.62 },
                { label: 'HubSpot', before: 1.35, after: 1.5 },
                { label: 'Slack', before: 1.46, after: 1.44 },
                { label: 'GitHub', before: 0.47, after: 0.42 },
              ],
            },
          },
          {
            id: 'churn',
            title: 'Team Logo Churn by Seat Utilization, Monthly',
            hotspot: 'price-change',
            chart: {
              kind: 'line',
              x: 'm',
              yFmt: 'pct1',
              yDomain: [0, 12],
              yLabel: 'Monthly logo churn',
              data: [
                { m: 'Jul 2026', lo: 9.4, hi: 1.6 },
                { m: 'Aug 2026', lo: 8.7, hi: 2.1 },
                { m: 'Sep 2026', lo: 9.8, hi: 1.4 },
                { m: 'Oct 2026', lo: 10.7, hi: 2.0 },
                { m: 'Nov 2026', lo: 6.4, hi: 1.5 },
              ],
              lines: [
                { key: 'lo', label: 'Under 40% utilization', color: C.red },
                { key: 'hi', label: '40% and over', color: C.dark },
              ],
            },
            insight: 'November is month to date, so its churn will rise as the month closes.',
          },
        ],
      },
    ],
  },
  report: {
    title: 'Teamloft Mobile Onboarding and Team Pricing',
    slides: [
      { kind: 'title', tag: 'Product review', title: 'Mobile Onboarding and Team Pricing: What to Change', subtitle: 'Onboarding v3 (5.0) and the Team tier price change', snapshot: 'Point-in-time snapshot: data through Nov 15, 2026. The dashboard refreshes daily.', body: 'Mobile activation fell after v3 moved team invites behind "Invite later", and the Team price change added ARR while low-usage accounts churn faster. We will restore the mobile invite step, route paywall hits to Sales-assist and save low-usage Team accounts.' },
      {
        kind: 'chart',
        tag: 'Where mobile drops',
        title: 'Mobile 5.0 loses 28 points at the invite step, the only step that changed',
        chartTitle: 'Onboarding funnel, mobile 5.0 vs. 4.9',
        chart: { kind: 'hbarGroup', y: 'step', xFmt: 'pct', xMax: 110, data: [{ step: 'Signed up', a: 100, b: 100 }, { step: 'Created a project', a: 85, b: 84 }, { step: 'Got 2+ accepted invites', a: 51, b: 23 }, { step: 'Activated (5+ tasks)', a: 42, b: 21 }], bars: [{ key: 'a', label: 'Mobile 4.9 (n = 98)', color: C.gray }, { key: 'b', label: 'Mobile 5.0 (n = 983)', color: C.blue }] },
        means: 'Project creation is unchanged. Invites fall from 51% to 23%, and activation follows because 2+ accepted invites is part of the definition.',
        next: 'Check that the comparison group rules out seasonality.',
      },
      {
        kind: 'chart',
        tag: 'Is it the release?',
        title: 'Users still on app 4.9 activate at 41.8%, almost unchanged; 5.0 users activate at 21.2%',
        chartTitle: 'Mobile activation by app version, 95% confidence intervals',
        chart: { kind: 'ciBar', yMax: 55, bars: [{ label: 'App 4.9, before v3', value: 42.6, lo: 39.6, hi: 45.6, n: 1000, color: C.gray }, { label: 'App 4.9, after v3', value: 41.8, lo: 32.5, hi: 51.6, n: 98, color: C.gray }, { label: 'App 5.0, after v3', value: 21.2, lo: 18.7, hi: 23.8, n: 983, color: C.blue }] },
        note: 'Workspaces created during INC-2291 and the 6 days before it are excluded.',
        means: 'Same weeks, same mobile platforms, different onboarding: the intervals do not overlap, which supports the release as the cause.',
        next: 'Restore the invite step on mobile.',
      },
      {
        kind: 'chart',
        tag: 'What the price change did',
        title: 'The Team price change added $1.30M ARR; low-usage accounts churn 5.3 times faster',
        chartTitle: 'Team ARR effect since the price change',
        chart: { kind: 'bars', horizontal: true, fmt: 'usdM', max: 1.5, data: [{ label: 'ARR added by price', value: 1.3, color: C.yellow }, { label: 'ARR lost, low-usage churn', value: 0.41, color: C.red }, { label: 'ARR lost, other churn', value: 0.12, color: C.gray }] },
        means: 'Net the change is positive, but churn above leadership’s +0.5 pt tolerance is concentrated in Team accounts under 40% seat utilization, which have no named CSM.',
        next: 'Put a save play on low-usage Team accounts before their next bill.',
      },
      {
        kind: 'table',
        tag: 'Recommendations',
        title: 'Three changes recover activation and protect the price gain',
        cols: ['Action', 'Owner', 'KPI today', 'Target'],
        rows: [
          { action: 'Restore invite step on mobile', why: 'Why: 28-point invite gap, slides 2 and 3.', cells: ['Priya Raman', 'Mobile activation: 32.1%', '45%'] },
          { action: 'Route paywall hits to Sales-assist', why: 'Why: 267 Team workspaces hit the paywall weekly; Salesforce users grow 3.3 seats.', cells: ['Jordan Kim', 'Paywall hits routed: 0', 'All Team 15+ seats'] },
          { action: 'Save low-usage Team accounts', why: 'Why: 5.3x churn under 40% utilization, slide 4.', cells: ['Elena Brooks', 'Churn multiple: 5.3', 'Under 3.0'] },
        ],
        footer: 'Revisit the price change at 90 days, as the pricing memo requires.',
      },
    ],
  },
  chips: [
    { label: 'Two team reports are live', chatId: 'reports' },
    { label: 'Analyze mobile onboarding v3 drop', chatId: 'v3' },
    { label: 'Evaluate Team tier price change', chatId: 'pricing' },
  ],
  chats: [
    {
      id: 'v3',
      title: 'Mobile Onboarding v3 Drop',
      prompt: 'Analyze the mobile onboarding v3 drop',
      seconds: 16,
      steps: [
        { label: 'Loading fct_signup_cohorts with activation_window_closed = true; excluding is_test and exclude_from_governed_activation' },
        { label: 'Splitting post-release mobile signups by app_version (dim_releases, 5.0 release_date)', code: 'activated: ratio by app_version, signup_platform where signup_week >= release_week | table' },
        { label: 'Computing step conversion through the v3 onboarding funnel' },
      ],
      answer: [
        'Weekly 7-day activation fell from about **45%** to **37.7%** in the first cohort after onboarding v3 shipped, and it has stayed there. Web held at **45.4%**, so the drop is a mobile problem: mobile now activates at **32.1%**.',
        'The cleanest evidence is the comparison group. Mobile users who had not updated are still on app 4.9 and still see the v2 onboarding. They activate at **41.8%**, almost unchanged, while app 5.0 users activate at **21.2%**. The confidence intervals do not overlap.',
        'The funnel shows where: project creation is unchanged (85% vs 84%), but **2+ accepted invites falls from 51% to 23%**. v3 moved the team invite into a modal after project creation, with "Invite later" as the primary button.',
        'Two cautions. INC-2291 lost about 85% of mobile client events for three days, so those cohorts are excluded. And the Reddit paid test is bringing lower-intent signups, but it affects web and mobile alike, so it does not explain a mobile-only drop.',
      ],
      chart: { title: 'Mobile activation by app version', chart: { kind: 'ciBar', yMax: 55, bars: [{ label: 'App 4.9, before v3', value: 42.6, lo: 39.6, hi: 45.6, n: 1000, color: C.gray }, { label: 'App 4.9, after v3', value: 41.8, lo: 32.5, hi: 51.6, n: 98, color: C.gray }, { label: 'App 5.0, after v3', value: 21.2, lo: 18.7, hi: 23.8, n: 983, color: C.blue }] } },
      metricId: 'act',
    },
    {
      id: 'pricing',
      title: 'Team Tier Price Change',
      prompt: 'Evaluate the Team tier price change',
      seconds: 12,
      steps: [
        { label: "Finding the effective date: first Team subscription version with price_version = 'list_v2'" },
        { label: 'Reading mart_mrr_monthly movements; separating price_effect from seat changes' },
        { label: 'Joining monthly logo churn to seat_utilization bands' },
      ],
      answer: [
        'Team list moved from **$10 to $12** a seat. Since then the price effect has added **$1.30M ARR**, most of it in August when monthly plans repriced on their next bill. Annual plans are grandfathered to renewal, so more is still to come. The memo expected +18 to 22% Team MRR, and we are on track.',
        'Churn is the cost. Team accounts under **40% seat utilization** churn at 9 to 11% a month, about **5.3 times** the rate of accounts at 40% and over. That concentration pushes Team churn past leadership’s +0.5 pt tolerance.',
        'Support saw it too: tickets tagged billing_pricing / price_increase rose after the change.',
        'Recommendation: keep the price, and put a save play on low-usage Team accounts. Team has pooled CSMs and no named owner, so this needs a playbook rather than a person.',
      ],
      chart: { title: 'Team logo churn by seat utilization', chart: { kind: 'line', x: 'm', yFmt: 'pct1', yDomain: [0, 12], data: [{ m: 'Jul', lo: 9.4, hi: 1.6 }, { m: 'Aug', lo: 8.7, hi: 2.1 }, { m: 'Sep', lo: 9.8, hi: 1.4 }, { m: 'Oct', lo: 10.7, hi: 2.0 }, { m: 'Nov', lo: 6.4, hi: 1.5 }], lines: [{ key: 'lo', label: 'Under 40% utilization', color: C.red }, { key: 'hi', label: '40% and over', color: C.dark }] } },
      metricId: 'arr',
    },
    {
      id: 'reports',
      title: 'Team Reports Overview',
      prompt: 'What are the two team reports that are live?',
      seconds: 3,
      steps: [{ label: 'Listing shared content in Teamloft Product' }],
      answer: [
        '**Teamloft story** (dashboard): Overview, Activation, and Expansion & Pricing tabs. It follows activation since onboarding v3 and MRR since the Team price change, refreshed by the "Daily Teamloft story dashboard refresh" workflow.',
        '**Teamloft Mobile Onboarding and Team Pricing** (5-slide report): recommends restoring the mobile invite step, routing paywall hits to Sales-assist, and saving low-usage Team accounts.',
      ],
    },
  ],
  metrics: [
    { id: 'act', name: 'Activation Rate (7-day)', value: '37.7%', fresh: '14h ago', kind: 'catalog', definition: '% of workspaces created in the period that complete create_project, 2+ accepted invites and 5+ completed tasks within 7 days of creation. Excludes is_test workspaces and workspaces whose first 7 days overlap INC-2291. Mature cohorts only.' },
    { id: 'arr', name: 'ARR', value: '$54.9M', fresh: '14h ago', kind: 'catalog', definition: 'MRR × 12. MRR = sum of active subscription seats × price × (1 − discount). Excludes one-time fees and tax. A subscription version applies from valid_from up to, not including, valid_to.' },
    { id: 'nrr', name: 'NRR (trailing 12 months)', value: '108%', fresh: '1d ago', kind: 'catalog', definition: 'MRR today from accounts paying 12 months ago ÷ their MRR then. Segmented by the tier the account had 12 months ago.' },
    { id: 'churn', name: 'Logo Churn Rate (Team, monthly)', value: '2.9%', fresh: '1d ago', kind: 'catalog', definition: 'Paying Team workspaces that churned in the month ÷ paying Team workspaces at the start of the month. Monthly plans only; annual plans churn only at renewal.' },
    { id: 'util', name: 'Seat Utilization', value: '61%', fresh: '1d ago', kind: 'custom', definition: 'active_seats_28d ÷ paid_seats from the billing seat audit. Under 40% is the CS at-risk threshold.' },
  ],
  context: {
    title: 'Teamloft product and revenue definitions and operating notes',
    intro: 'Governed product and revenue definitions, plus release, pricing, incident and go-to-market notes. Where an exact date matters, the note names the table and column that hold it.',
    metrics: [
      ['Active user', 'Distinct users with 1+ core event (task_created, task_completed, comment_added, doc_edited, project_created) in the window.', 'Login and page_view do not count. The old marketing definition counts any event and reads about 18% higher; it is not governed.'],
      ['DAU / WAU / MAU, stickiness', 'Active users per day, 7 days, 28 days. Stickiness = DAU / MAU.', 'Exclude is_test workspaces and the INC-2291 days from trend baselines.'],
      ['Activation rate (7-day)', '% of workspaces that complete create_project, 2+ accepted invites and 5+ completed tasks within 7 days.', 'Target 45%. Report only cohorts whose 7 days have passed.'],
      ['Free-to-paid conversion (30-day)', '% of new workspaces with a paid subscription within 30 days of creation.', 'Cohort-based; mature cohorts only.'],
      ['MRR / ARR', 'Sum of active subscription seats x price x (1 - discount). ARR = MRR x 12.', 'Excludes one-time fees and tax.'],
      ['MRR movements', 'New, expansion, contraction, churned, reactivation MRR by workspace and month.', 'price_effect separates list-price changes from seat changes.'],
      ['NRR / GRR', 'MRR today from accounts paying 12 months ago / their MRR then.', 'GRR caps each account at its starting MRR.'],
      ['Seat utilization', 'active_seats_28d / paid_seats.', 'Under 40% is the CS at-risk threshold. From the billing seat audit, not fct_events.'],
      ['PQL', 'Free workspace with 10+ active users in 14 days and 1+ integration connected.', 'Active users as governed above.'],
    ],
    sections: [
      {
        heading: 'Policies and standards',
        paras: [
          'Metric glossary (Data, Sam Whitaker). Activation = workspace creates a project, gets 2+ accepted invites and completes 5+ tasks within 7 days. Target 45% for FY. Use this, not the old "logged in twice" definition from the 2023 board deck.',
          'CS playbook. Seat utilization under 40% = at-risk. Team tier covered by pooled CSMs (no named owner). Owner Elena Brooks, VP CS.',
          'Packaging matrix. Free: Slack. Team: Slack, Google Drive, GitHub, Jira. Business: all Team + Salesforce, HubSpot, SSO. Enterprise: all + audit log, SCIM. Team to Business is $12 to $24 per seat per month.',
          "Sales-assist routing rule. Route Team workspaces with 15+ seats and an upgrade signal to Sales-assist, lead Jordan Kim. Open item: paywall hits are not wired to routing yet (error_code = 'plan_not_eligible').",
        ],
      },
      {
        heading: 'Release, pricing and incident notes',
        paras: [
          'Onboarding v3 (5.0) release notes. Shipped across web, iOS, Android. Mobile only: team invite moved into a modal after project creation, primary CTA "Invite later". Rollout 100%, no flag. Mobile users who have not updated are still on 4.9 and the v2 onboarding. Owner Priya Raman.',
          "Slack #growth. Reddit paid social test, ~$18K/mo for 8 weeks (utm_campaign = 'reddit_test'). Expect lower intent.",
          "Pricing memo, \"Team tier price change\". Team list $10 to $12/seat/mo (price_version = 'list_v2'). Annual plans grandfathered to renewal. Expected +18 to 22% Team MRR. Leadership tolerance: up to +0.5 pt monthly Team churn.",
          'Data incident INC-2291. Mobile SDK 3.2 batching bug. Three days, ~85% of iOS/Android client events lost, ~10% recovered via backfill. Exclude window from DAU/WAU trends and affected workspaces from activation.',
        ],
      },
    ],
    owners: 'Priya Raman (Growth PM), Tomás Ortega (Mobile Engineering Lead), Jordan Kim (Sales-assist Lead), Elena Brooks (VP Customer Success), Sam Whitaker (Data Lead).',
  },
  lineage: {
    queries: ['signup_cohorts', 'core_events', 'mrr_monthly', 'subscriptions', 'integration_conn', 'releases'],
    tables: [
      { name: 'fct_events', rows: '38,412,906 rows' },
      { name: 'fct_signup_cohorts', rows: '61,240 rows' },
      { name: 'fct_subscriptions', rows: '22,918 rows' },
      { name: 'mart_mrr_monthly', rows: '96,310 rows' },
      { name: 'fct_integration_connections', rows: '14,207 rows' },
      { name: 'dim_releases', rows: '41 rows' },
    ],
    steps: ['Exclude test workspaces', 'Drop INC-2291 cohorts', 'Mature cohorts only', 'Activation rule', 'MRR movements', 'Utilization bands'],
    outputs: ['t_act_week', 't_gap', 't_arr', 't_risk', 't_ret', 't_funnel', 't_ci', 't_paywall', 't_price', 't_churn_util', 't_seat_growth'],
  },
  workflow: { name: 'Daily Teamloft story dashboard refresh', status: 'Not run yet', ran: '', trigger: 'Daily · 06:00 UTC' },
  hotspots: [
    { id: 'onboarding-v3', title: 'Onboarding v3 ships', when: 'Release 5.0, week of Oct 04', body: 'v3 added a progress bar and a templates gallery everywhere. On mobile only, the team invite moved into a modal after project creation, with "Invite later" as the primary button. Invites are part of the activation definition, so activation fell with them.', evidence: ['Activation 45% → 37.7%', 'Invites 51% → 23% on mobile 5.0', '4.9 users still at 41.8%'], chatId: 'v3' },
    { id: 'price-change', title: 'Team price goes from $10 to $12', when: 'First list_v2 subscription, Jul 2026', body: 'Monthly plans repriced on their next bill, annual plans at renewal. Revenue rose as planned, but low-usage Team accounts started leaving faster.', evidence: ['+$1.30M ARR', 'Low-usage churn 5.3x', 'Tolerance: +0.5 pt'], chatId: 'pricing' },
    { id: 'integrations', title: 'Salesforce is the expansion engine', when: 'Business tier only', body: 'Workspaces that connect Salesforce grow 3.3 seats per connection, three times any other integration. Team workspaces that try to connect it hit a paywall, and nobody follows up yet.', evidence: ['Salesforce 1.05 → 3.32 seats', '267 paywall hits a week', 'Not wired to Sales-assist'], chatId: 'pricing' },
  ],
  traps: [
    { id: 'inc-2291', title: 'These cohorts lost their events', body: 'INC-2291, a mobile SDK bug, dropped about 85% of iOS and Android events for three days. Workspaces created then look un-activated even if they were fine, so the dip here is data loss, not behaviour.', fix: 'Exclude INC-2291 cohorts, as the governed metric does.' },
    { id: 'legacy-active', title: 'This is the legacy "any event" definition', body: 'Counting logins and page views as activity reads about 18% higher than the governed core-event definition. It flatters retention and hides the mobile 5.0 decline.', fix: 'Use core events only.' },
  ],
}
