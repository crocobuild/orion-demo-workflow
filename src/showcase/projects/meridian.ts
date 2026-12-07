import { between, bridgeFrom, round } from '../engine'
import type { Check, Project } from '../types'

const B = (r: () => number, lo: number, hi: number, d = 0) => round(between(r, lo, hi), d)
const C = (name: string, rule: string, cite: string, test: Check['test']): Check => ({ name, rule, cite, test })
const PRACTICES = ['Riverside Family Medicine', 'Oak Hill Primary Care', 'Lakeview Internal Medicine', 'Cedar Grove Pediatrics & Family', 'Northside Health Partners', 'Sunrise Medical Group', 'Westbrook Clinic', 'Maple Street Physicians', 'Harbor Point Primary Care', 'Pine Valley Family Practice', 'Summit Internal Medicine', 'Brookside Medical', 'Willow Creek Health', 'Hillcrest Family Care', 'Elm Street Clinic', 'Meadowbrook Physicians', 'Stonebridge Primary Care', 'Clearwater Family Medicine', 'Ashford Medical Associates', 'Fairview Health Center', 'Granite State Primary', 'Bayview Family Physicians', 'Canyon Ridge Medical', 'Prairie Health Clinic', 'Silver Lake Internal Medicine', 'Woodland Family Practice', 'Highland Park Physicians', 'Kingsley Medical Group', 'Valley Crest Primary Care', 'Rosewood Clinic', 'Ironwood Family Health', 'Juniper Medical', 'Laurel Heights Primary', 'Mill Creek Physicians', 'Newport Family Care', 'Orchard Park Medical', 'Parkside Internal Medicine', 'Quail Run Health', 'Redwood Family Practice', 'Seaside Medical Group', 'Timberline Primary Care', 'Union Square Clinic', 'Vista Family Medicine', 'Wexford Physicians', 'Yorktown Health Partners', 'Alder Medical', 'Birchwood Primary Care', 'Copper Hills Clinic', 'Dogwood Family Health', 'Eastgate Physicians', 'Foxrun Medical', 'Greenleaf Primary Care', 'Hawthorne Family Practice', 'Ivy Lane Clinic', 'Jasper Medical Group', 'Kensington Primary', 'Linden Family Care', 'Magnolia Physicians', 'Northgate Clinic', 'Oakmont Primary Care', 'Pinecrest Family Medicine', 'Quarry Hill Health', 'Ridgeview Medical', 'Sycamore Family Practice']

export const meridian: Project = {
  id: 'meridian',
  name: 'Meridian Care Network',
  segment: 'Test · Healthcare provider network',
  icp: 'A value-based care network (Medicare Shared Savings, BASIC Level E) supporting 64 independent primary-care practices and 38,000 attributed patients.',
  color: '#0891b2',
  warehouse: 'Snowflake',
  description: 'Medicare Shared Savings ACO: monthly CCLF claims files, quality measures and shared-savings estimates for 64 practices.',
  entityNoun: 'practices',
  names: PRACTICES,
  owners: ['Dr. Patel (Medical dir.)', 'Erin M. (Practice adv.)', 'Josh K. (Practice adv.)', 'Lena S. (Practice adv.)'],
  workflows: [
    {
      id: 'practice-review',
      name: 'Monthly per-practice performance review',
      kind: 'common',
      distinct: true,
      summary: 'Five days after the monthly claims file lands, every practice gets its quality, cost and attribution review.',
      cadence: 'Monthly, 5 days after the CCLF load',
      trigger: 'Monthly CCLF claims file loaded',
      onePer: 'practice',
      sendsTo: 'Practice manager, cc network practice advisor',
      alertIf: 'A quality measure falls below the 40th-percentile standard, or attributed patients drop 5%+',
      deliverable: '8-slide review (SharePoint)',
      approval: false,
      n: 64,
      sources: [
        { name: 'cclf_partb', table: 'MERIDIAN.CCLF.CCLF5_PARTB_LINES', fields: ['CUR_CLM_UNIQ_ID', 'BENE_MBI_ID', 'CLM_LINE_HCPCS_CD', 'RNDRG_PRVDR_NPI_NUM', 'CLM_LINE_CVRD_PD_AMT'], rows: '61M' },
        { name: 'cclf_benes', table: 'MERIDIAN.CCLF.CCLF8_BENE_DEMO', fields: ['BENE_MBI_ID', 'BENE_DOB', 'BENE_SEX_CD'], rows: '38K' },
        { name: 'quality', table: 'MERIDIAN.QUALITY.FCT_MEASURE_MEMBERS', fields: ['practice_id', 'measure_id', 'BENE_MBI_ID', 'in_denominator', 'in_numerator', 'excluded'], rows: '412K' },
        { name: 'attribution', table: 'MERIDIAN.ATTR.FCT_ASSIGNMENT', fields: ['practice_id', 'BENE_MBI_ID', 'assignment_month'], rows: '460K' },
      ],
      checks: [
        C('Blood pressure control', 'Measure 236 ≥ 40th-percentile standard (72%)', 'MSSP 2026 quality standard (40th percentile)', (e) => (e.v.bp >= 72 ? { result: 'pass', detail: `${e.v.bp}%` } : { result: 'fail', detail: `${e.v.bp}% < 72%` })),
        C('Diabetes A1c > 9% (lower is better)', 'Measure 001 ≤ 20%', 'MSSP 2026 quality set, measure 001 (inverse)', (e) => (e.v.a1c <= 20 ? { result: 'pass', detail: `${e.v.a1c}%` } : { result: 'fail', detail: `${e.v.a1c}% > 20%` })),
        C('Claims run-out', 'Months with < 90% completion flagged as preliminary', 'CCLF run-out files', () => ({ result: 'pass', detail: 'Last 2 months marked preliminary' })),
      ],
      cols: [
        { key: 'bp', label: 'BP controlled (236)', fmt: 'pct1', trace: { table: 'FCT_MEASURE_MEMBERS', column: 'in_numerator', expr: 'SUM(in_numerator) / SUM(in_denominator − excluded)', filter: "measure_id = '236'", def: 'MSSP 2026 measure 236' } },
        { key: 'a1c', label: 'A1c > 9% (001)', fmt: 'pct1', trace: { table: 'FCT_MEASURE_MEMBERS', column: 'in_numerator', expr: 'SUM(in_numerator) / SUM(in_denominator − excluded)', filter: "measure_id = '001'", def: 'MSSP 2026 measure 001 (inverse)' } },
        { key: 'crc', label: 'Colorectal screening (113)', fmt: 'pct1', trace: { table: 'FCT_MEASURE_MEMBERS', column: 'in_numerator', expr: 'numerator / (denominator − exclusions)', filter: "measure_id = '113'" } },
        { key: 'attr', label: 'Attributed patients', fmt: 'int', trace: { table: 'FCT_ASSIGNMENT', column: 'BENE_MBI_ID', expr: 'COUNT(DISTINCT BENE_MBI_ID)', filter: 'assignment_month = latest' } },
        { key: 'pmpm', label: 'Spend PMPM', fmt: 'usd', trace: { table: 'CCLF5_PARTB_LINES', column: 'CLM_LINE_CVRD_PD_AMT', expr: 'SUM(paid, Parts A+B) / member_months', def: 'Adjusted claims (CLM_ADJSMT_TYPE_CD)' } },
      ],
      row: (_i, r) => {
        const bp = r() < 0.1 ? B(r, 58, 71.9, 1) : B(r, 72, 86, 1)
        const a1c = r() < 0.08 ? B(r, 20.5, 31, 1) : B(r, 9, 19.5, 1)
        const attr = B(r, 180, 1400)
        const drop = r() < 0.05
        const v = { bp, a1c, crc: B(r, 58, 81, 1), attr, pmpm: B(r, 890, 1380), drop: drop ? 1 : 0 }
        if (bp < 72 || a1c > 20) return { v, status: 'alert', note: bp < 72 ? `BP control ${bp}%, below the 72% standard: advisor to call` : `A1c poor control ${a1c}%: above 20%` }
        if (drop) return { v, status: 'alert', note: 'Attributed patients down 6%: possible leakage to a new urgent care' }
        return { v, status: 'sent', note: 'Review published to the practice' }
      },
      narrative: (e) => [
        'This month [[bp]] of your hypertensive patients had controlled blood pressure, [[a1c]] of diabetic patients had A1c above 9%, and [[crc]] were up to date on colorectal screening.',
        `You have [[attr]] attributed patients at [[pmpm]] per member per month. ${e.v.bp < 72 ? 'Blood pressure control is below the network standard; 41 patients have no reading in the last 6 months.' : 'All measures meet the network standard.'}`,
      ],
    },
    {
      id: 'shared-savings',
      name: 'Shared-savings estimate statement',
      kind: 'signature',
      summary: 'Each practice’s estimated payout, traced to benchmark, actual spend, the minimum savings rate, quality score and sharing rate.',
      cadence: 'Monthly estimate, annual true-up',
      trigger: 'Monthly CCLF load',
      onePer: 'practice',
      sendsTo: 'Practice owner, cc network finance',
      alertIf: 'Estimate swings more than 20% month over month',
      deliverable: 'Statement (PDF) with calculation appendix',
      approval: true,
      n: 64,
      sources: [
        { name: 'benchmark', table: 'MERIDIAN.FIN.DIM_BENCHMARK', fields: ['performance_year', 'benchmark_pmpy', 'msr_pct', 'track'], rows: '3' },
        { name: 'claims', table: 'MERIDIAN.CCLF.CCLF1_PARTA_HEADER', fields: ['CUR_CLM_UNIQ_ID', 'BENE_MBI_ID', 'CLM_PMT_AMT', 'CLM_ADJSMT_TYPE_CD'], rows: '9.2M' },
        { name: 'quality_score', table: 'MERIDIAN.QUALITY.FCT_ACO_SCORE', fields: ['performance_year', 'meets_standard'], rows: '3' },
        { name: 'distribution', table: 'MERIDIAN.FIN.DIM_PRACTICE_SHARE', fields: ['practice_id', 'method', 'weight'], rows: '64' },
      ],
      checks: [
        C('Minimum savings rate met', 'Savings ≥ MSR (2.4% for this ACO)', 'MSSP: sliding-scale MSR for one-sided ACOs', () => ({ result: 'pass', detail: 'Network savings 4.1% ≥ 2.4%' })),
        C('Quality standard met', 'Quality at or above the 40th percentile', 'MSSP 2026 quality performance standard', () => ({ result: 'pass', detail: 'Meets standard' })),
        C('Sharing rate', 'BASIC Level E: 50% (rising to 60% in 2027)', 'MSSP sharing rates by track', () => ({ result: 'pass', detail: '50% applied' })),
      ],
      cols: [
        { key: 'bench', label: 'Benchmark spend', fmt: 'usd', trace: { table: 'DIM_BENCHMARK', column: 'benchmark_pmpy', expr: 'benchmark_pmpy × attributed_person_years', def: 'CMS benchmark report' } },
        { key: 'actual', label: 'Actual spend (YTD, annualized)', fmt: 'usd', trace: { table: 'CCLF1_PARTA_HEADER', column: 'CLM_PMT_AMT', expr: 'SUM(CLM_PMT_AMT) net of adjustments (CLM_ADJSMT_TYPE_CD 1 = cancel)', def: 'Completion factor applied' } },
        { key: 'gross', label: 'Gross savings', fmt: 'usd', trace: { table: 'derived', column: 'gross_savings', expr: 'benchmark − actual' } },
        { key: 'payout', label: 'Estimated payout', fmt: 'usd', trace: { table: 'derived', column: 'payout', expr: 'gross × sharing_rate × practice_weight', def: 'Network distribution policy v2' } },
      ],
      row: (_i, r) => {
        const bench = B(r, 1800000, 15000000)
        const actual = round(bench * between(r, 0.9, 1.03))
        const gross = bench - actual
        const share = gross > 0 ? round(gross * 0.5) : 0
        const netw = round(share * 0.25)
        const payout = share - netw
        const swing = r() < 0.1
        const v = { bench, actual, gross, share, netw, payout, swing: swing ? 1 : 0 }
        if (gross <= 0) return { v, status: 'review', note: 'Spending above benchmark: no payout this year at current pace' }
        if (swing) return { v, status: 'flag', note: 'Estimate moved 24% since last month: two high-cost admissions posted late' }
        return { v, status: 'sent', note: 'Statement sent with calculation appendix' }
      },
      narrative: () => ['Your patients’ benchmark spend is [[bench]]; actual spend is tracking at [[actual]], gross savings of [[gross]]. After the 50% sharing rate and the network’s share, your estimated payout is [[payout]].'],
      bridgeTitle: 'From benchmark to your estimated payout',
      bridgeUnit: 'usd',
      bridge: (e) => bridgeFrom(['Benchmark spend', e.v.bench, 'DIM_BENCHMARK × attributed person-years', 1], [
        ['Actual spend (claims, completion-adjusted)', -e.v.actual, 'CCLF1 + CCLF5 paid amounts, cancels removed', 184220],
        ['Medicare keeps 50% (BASIC Level E)', -round(Math.max(e.v.gross, 0) * 0.5), 'MSSP sharing rate', 1],
        ['Network operating share (25%)', -e.v.netw, 'Participation agreement §8', 1],
      ], 'Estimated practice payout', 'Final after CMS reconciliation'),
    },
    {
      id: 'care-gaps',
      name: 'Care-gap list with evidence',
      kind: 'signature',
      summary: 'Each practice’s open gaps, each one citing the measure rule and the missing code, and closing itself when the claim arrives.',
      cadence: 'Weekly, Monday',
      trigger: 'Weekly schedule (after claims and lab feeds)',
      onePer: 'practice',
      sendsTo: 'Practice care coordinator (secure portal)',
      alertIf: 'A gap for a high-risk patient stays open 60+ days',
      deliverable: 'Secure worklist (PHI, BAA in place)',
      approval: false,
      n: 64,
      sources: [
        { name: 'gaps', table: 'MERIDIAN.QUALITY.FCT_OPEN_GAPS', fields: ['practice_id', 'BENE_MBI_ID', 'measure_id', 'opened_on', 'risk_tier'], rows: '58K' },
        { name: 'closing_codes', table: 'MERIDIAN.QUALITY.DIM_CLOSING_CODES', fields: ['measure_id', 'code_system', 'code', 'lookback_months'], rows: '1,240' },
        { name: 'claims_lines', table: 'MERIDIAN.CCLF.CCLF5_PARTB_LINES', fields: ['BENE_MBI_ID', 'CLM_LINE_HCPCS_CD', 'CLM_LINE_FROM_DT'], rows: '61M' },
      ],
      checks: [
        C('Closing codes current', 'Value sets match the measurement year spec', 'Measure specs MY2026 (verify against NCQA value sets)', () => ({ result: 'pass', detail: 'e.g. BP 3074F/3075F + 3078F/3079F; FIT 82274 (1-yr lookback)' })),
        C('Exclusions applied', 'Hospice and palliative care removed', 'Measure exclusion criteria', () => ({ result: 'pass', detail: 'Applied' })),
        C('Aging high-risk gaps', 'No high-risk gap open > 60 days', 'Network care policy', (e) => (e.v.aged === 0 ? { result: 'pass', detail: 'None' } : { result: 'warn', detail: `${e.v.aged} high-risk gaps > 60 days` })),
      ],
      cols: [
        { key: 'open', label: 'Open gaps', fmt: 'int', trace: { table: 'FCT_OPEN_GAPS', column: 'measure_id', expr: 'COUNT(*)', filter: 'closed_on IS NULL' } },
        { key: 'closed', label: 'Closed this month', fmt: 'int', trace: { table: 'FCT_OPEN_GAPS', column: 'closed_on', expr: 'COUNT(*) WHERE closed_on ≥ month start', def: 'Closed by matching code in DIM_CLOSING_CODES' } },
        { key: 'aged', label: 'High-risk > 60 days', fmt: 'int', trace: { table: 'FCT_OPEN_GAPS', column: 'opened_on', expr: "COUNT(*) WHERE risk_tier = 'high' AND today − opened_on > 60" } },
        { key: 'rate', label: 'Closure rate', fmt: 'pct1', trace: { table: 'derived', column: 'closure_rate', expr: 'closed / (open + closed)' } },
      ],
      row: (_i, r) => {
        const open = B(r, 24, 260), closed = B(r, 8, 90)
        const aged = r() < 0.15 ? 1 + Math.floor(r() * 9) : 0
        const v = { open, closed, aged, rate: round((closed / (open + closed)) * 100, 1) }
        return aged ? { v, status: 'alert', note: `${aged} high-risk patient gaps open over 60 days` } : { v, status: 'sent', note: 'Worklist refreshed in the secure portal' }
      },
      narrative: () => ['You have [[open]] open care gaps and closed [[closed]] this month, a [[rate]] closure rate. [[aged]] high-risk gaps have been open more than 60 days. Each gap lists the code that will close it.'],
    },
    {
      id: 'attribution',
      name: 'Attribution change alert',
      kind: 'common',
      summary: 'When patients move in or out of a practice’s attributed panel, the practice advisor hears why.',
      cadence: 'Quarterly assignment + monthly check',
      trigger: 'New assignment list',
      onePer: 'practice',
      sendsTo: 'Practice advisor',
      alertIf: 'Net attribution change worse than −5%',
      deliverable: 'Email with patient-level list',
      approval: false,
      n: 64,
      sources: [{ name: 'attribution', table: 'MERIDIAN.ATTR.FCT_ASSIGNMENT', fields: ['practice_id', 'BENE_MBI_ID', 'assignment_month', 'reason'], rows: '460K' }],
      checks: [C('Attribution drop', 'Net change ≥ −5%', 'Network policy', (e) => (e.v.chg >= -5 ? { result: 'pass', detail: `${e.v.chg}%` } : { result: 'fail', detail: `${e.v.chg}%` }))],
      cols: [
        { key: 'now', label: 'Attributed now', fmt: 'int', trace: { table: 'FCT_ASSIGNMENT', column: 'BENE_MBI_ID', expr: 'COUNT(DISTINCT) latest month' } },
        { key: 'chg', label: 'Net change', fmt: 'pct1', trace: { table: 'FCT_ASSIGNMENT', column: 'BENE_MBI_ID', expr: '(latest − prior) / prior' } },
        { key: 'leak', label: 'Visits outside network', fmt: 'pct1', trace: { table: 'CCLF5_PARTB_LINES', column: 'RNDRG_PRVDR_NPI_NUM', expr: 'primary-care visits to non-network NPIs / all' } },
      ],
      row: (_i, r) => {
        const chg = r() < 0.15 ? B(r, -14, -5.1, 1) : B(r, -4, 6, 1)
        const v = { now: B(r, 180, 1400), chg, leak: B(r, 6, 31, 1) }
        return chg < -5 ? { v, status: 'alert', note: `Lost ${Math.abs(chg)}% of patients: most now see a new retail clinic` } : { v, status: 'quiet', note: 'Stable' }
      },
      narrative: () => ['You have [[now]] attributed patients, a [[chg]] change since the last list. [[leak]] of primary-care visits went to clinicians outside the network.'],
    },
  ],
}
