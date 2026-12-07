import { between, bridgeFrom, round } from '../engine'
import type { Check, Project } from '../types'

const B = (r: () => number, lo: number, hi: number, d = 0) => round(between(r, lo, hi), d)
const C = (name: string, rule: string, cite: string, test: Check['test']): Check => ({ name, rule, cite, test })
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const FACILITIES = ['Harbor Credit Fund I', 'Pinecrest Capital SPV', 'Atlas Forward Flow', 'Northgate Credit Trust', 'Bluewater Warehouse Line', 'Cedar Ridge Bank (sponsor)', 'Westvale Bank (sponsor)', 'Summit Mezzanine Facility']
const PROGRAMS = ['Payday Advance · Westvale', 'Payday Advance · Cedar Ridge', 'Rent Split · Westvale', 'Rent Split · Cedar Ridge', 'Card Repay · Westvale', 'Card Repay · Cedar Ridge', 'Savings Sweep · Westvale', 'Savings Sweep · Cedar Ridge', 'Bill Pay · Westvale', 'Bill Pay · Cedar Ridge', 'Instant Transfer · Westvale', 'Instant Transfer · Cedar Ridge', 'Subscription Fee · Westvale', 'Subscription Fee · Cedar Ridge']
const DECLINES = ['insufficient_funds · debit', 'insufficient_funds · prepaid', 'do_not_honor · debit', 'generic_decline · debit', 'expired_card', 'card_velocity_exceeded', 'incorrect_cvc', 'lost_card', 'try_again_later', 'processing_error', 'R01 insufficient funds (ACH)', 'R02 account closed (ACH)', 'R03 no account (ACH)', 'R10 not authorized (ACH)']

export const ledgerly: Project = {
  id: 'ledgerly',
  name: 'Ledgerly',
  segment: 'Fintech · Consumer lending (expand)',
  icp: 'A consumer cash-advance and rent-split app with 2.1M members, funded by four credit facilities and banked by two sponsor banks.',
  color: '#4f46e5',
  warehouse: 'BigQuery',
  description: 'Cash advances and rent split for 2.1M members: daily credit watch, payment failures, and the monthly packs lenders and sponsor banks require.',
  entityNoun: 'cohorts, facilities and programs',
  names: FACILITIES,
  owners: ['Credit risk', 'Payments ops', 'Treasury', 'Compliance'],
  workflows: [
    {
      id: 'credit-watch',
      name: 'Daily credit and payment-health watch',
      kind: 'common',
      summary: 'Every morning each origination cohort is compared with its expected loss curve; risk only hears about the ones off curve.',
      cadence: 'Daily 7:00, brief Mondays',
      trigger: 'Daily schedule after the ledger load',
      onePer: 'origination cohort',
      sendsTo: '#credit-risk and #payments-ops in Slack',
      alertIf: '28+ days-past-due rate or payment-failure rate above its expected curve by 15%',
      deliverable: 'Slack alert + Monday brief',
      approval: false,
      n: 18,
      names: Array.from({ length: 18 }, (_, i) => `${MONTHS[(i + 6) % 12]} ${i < 6 ? 2025 : 2026} cohort · ${i % 2 ? 'Rent Split' : 'Cash Advance'}`),
      sources: [
        { name: 'advances', table: 'ledgerly-dw.lending.fct_advances', fields: ['advance_id', 'member_id', 'cohort_month', 'product', 'amount', 'due_date', 'repaid_at'], rows: '61M' },
        { name: 'repayments', table: 'ledgerly-dw.payments.fct_repayment_attempts', fields: ['advance_id', 'attempt_ts', 'rail', 'status', 'decline_code'], rows: '240M' },
        { name: 'expected', table: 'ledgerly-dw.risk.dim_expected_curves', fields: ['product', 'months_on_book', 'expected_dpd28'], rows: '480' },
      ],
      checks: [C('Above expected curve', 'Actual 28+ DPD ≤ expected × 1.15', 'Credit policy CP-3', (e) => (e.v.dpd <= e.v.exp * 1.15 ? { result: 'pass', detail: `${e.v.dpd}% vs ${e.v.exp}% expected` } : { result: 'fail', detail: `${e.v.dpd}% vs ${e.v.exp}% expected` }))],
      cols: [
        { key: 'orig', label: 'Originated', fmt: 'usdK', trace: { table: 'fct_advances', column: 'amount', expr: 'SUM(amount)', filter: 'cohort_month = :cohort' } },
        { key: 'dpd', label: '28+ DPD', fmt: 'pct2', trace: { table: 'fct_advances', column: 'repaid_at', expr: 'unpaid 28+ days after due_date / originated $', def: 'Credit policy CP-3' } },
        { key: 'exp', label: 'Expected', fmt: 'pct2', trace: { table: 'dim_expected_curves', column: 'expected_dpd28', expr: 'expected_dpd28 at months_on_book' } },
        { key: 'fail', label: 'Payment failure rate', fmt: 'pct1', trace: { table: 'fct_repayment_attempts', column: 'status', expr: "failed attempts / all attempts, last 7 days" } },
      ],
      row: (_i, r) => {
        const exp = B(r, 1.6, 2.6, 2)
        const dpd = r() < 0.2 ? round(exp * between(r, 1.18, 1.5), 2) : round(exp * between(r, 0.8, 1.12), 2)
        const v = { exp, dpd, orig: B(r, 9000000, 74000000), fail: B(r, 6, 19, 1) }
        return dpd > exp * 1.15 ? { v, status: 'alert', note: `28+ DPD ${dpd}% vs ${exp}% expected: driven by one payroll provider’s pay-date change` } : { v, status: 'quiet', note: 'On curve' }
      },
      narrative: () => ['This cohort originated [[orig]]. Its 28+ days-past-due rate is [[dpd]] against [[exp]] expected; repayment attempts are failing at [[fail]].'],
    },
    {
      id: 'capital-pack',
      name: 'Monthly capital-partner and sponsor-bank pack',
      kind: 'common',
      distinct: true,
      summary: 'On the 5th business day each lender and sponsor bank gets its monthly pack: loan tape, performance, and covenant status.',
      cadence: 'Monthly, 5th business day',
      trigger: 'Month close',
      onePer: 'facility or sponsor bank',
      sendsTo: 'Treasury for sign-off, then the lender or bank',
      alertIf: 'A concentration limit, eligibility test or covenant is within 10% of breach',
      deliverable: 'Loan tape (CSV) + servicer report (PDF)',
      approval: true,
      n: 8,
      sources: [
        { name: 'loan_tape', table: 'ledgerly-dw.capital.fct_loan_tape_month', fields: ['loan_id', 'facility_id', 'state', 'balance', 'dpd', 'fico', 'charge_off_flag'], rows: '4.4M' },
        { name: 'facility_terms', table: 'ledgerly-dw.capital.dim_facility_terms', fields: ['facility_id', 'advance_rate', 'max_dpd', 'state_conc_limit', 'cnl_trigger'], rows: '8' },
      ],
      checks: [C('Covenant headroom', 'Every covenant > 10% from its trigger', 'Facility agreements (credit agreement §7)', (e) => (e.v.head >= 10 ? { result: 'pass', detail: `Closest covenant ${e.v.head}% from trigger` } : { result: 'warn', detail: `Only ${e.v.head}% from trigger` }))],
      cols: [
        { key: 'bal', label: 'Pool balance', fmt: 'usd', trace: { table: 'fct_loan_tape_month', column: 'balance', expr: 'SUM(balance)', filter: 'facility_id = :facility' } },
        { key: 'cnl', label: 'Cumulative net loss', fmt: 'pct2', trace: { table: 'fct_loan_tape_month', column: 'charge_off_flag', expr: '(charge-offs − recoveries) / original balance' } },
        { key: 'head', label: 'Closest covenant headroom', fmt: 'pct1', trace: { table: 'derived', column: 'min_headroom', expr: 'MIN((trigger − actual) / trigger) across covenants' } },
      ],
      row: (_i, r) => {
        const head = r() < 0.25 ? B(r, 3, 9.5, 1) : B(r, 12, 48, 1)
        const v = { bal: B(r, 40000000, 260000000), cnl: B(r, 2.1, 6.4, 2), head }
        return head < 10 ? { v, status: 'review', note: `Excess spread within ${head}% of its trigger: treasury to add commentary` } : { v, status: 'review', note: 'Pack ready for treasury sign-off' }
      },
      narrative: () => ['The pool balance is [[bal]] with cumulative net losses of [[cnl]]. The closest covenant is [[head]] from its trigger.'],
    },
    {
      id: 'borrowing-base',
      name: 'Borrowing-base and covenant certificate',
      kind: 'signature',
      summary: 'Every excluded loan traced to the facility clause it failed; totals tied to the loan tape and cash; alerts before a breach, not after.',
      cadence: 'Weekly certificate, daily pre-check',
      trigger: 'Weekly (and before any draw request)',
      onePer: 'credit facility',
      sendsTo: 'Treasury sign-off, then the lender’s agent',
      alertIf: 'Borrowing base below outstanding (a shortfall) or concentration above its limit',
      deliverable: 'Borrowing-base certificate (PDF) + ineligibility file',
      approval: true,
      n: 5,
      names: FACILITIES.slice(0, 5),
      sources: [
        { name: 'loan_tape', table: 'ledgerly-dw.capital.fct_loan_tape_daily', fields: ['loan_id', 'facility_id', 'state', 'balance', 'dpd', 'fico', 'term_days', 'modified_flag'], rows: '38M' },
        { name: 'facility_terms', table: 'ledgerly-dw.capital.dim_facility_terms', fields: ['facility_id', 'advance_rate', 'max_dpd', 'min_fico', 'state_conc_limit', 'max_balance'], rows: '8' },
        { name: 'drawn', table: 'ledgerly-dw.capital.fct_facility_draws', fields: ['facility_id', 'outstanding'], rows: '1,912' },
      ],
      checks: [
        C('Delinquent loans excluded', 'Loans > 30 DPD are ineligible', 'Credit agreement, eligibility criteria (k)', () => ({ result: 'pass', detail: 'Excluded loan by loan' })),
        C('State concentration', 'California ≤ 15% of eligible pool; excess is ineligible', 'Credit agreement §2.1 concentration limits', (e) => (e.v.ca <= 15 ? { result: 'pass', detail: `CA ${e.v.ca}%` } : { result: 'warn', detail: `CA ${e.v.ca}%: excess removed` })),
        C('No shortfall', 'Borrowing base ≥ outstanding', 'Credit agreement §2.5 (mandatory prepayment)', (e) => (e.v.headroom >= 0 ? { result: 'pass', detail: 'Headroom positive' } : { result: 'fail', detail: 'Shortfall: prepayment due in 2 business days' })),
      ],
      cols: [
        { key: 'pool', label: 'Total pool', fmt: 'usd', trace: { table: 'fct_loan_tape_daily', column: 'balance', expr: 'SUM(balance)', filter: 'facility_id = :facility AND as_of = today' } },
        { key: 'elig', label: 'Eligible pool', fmt: 'usd', trace: { table: 'derived', column: 'eligible', expr: 'pool − ineligible (criteria a–m)', def: 'Credit agreement, eligibility criteria' } },
        { key: 'bb', label: 'Borrowing base', fmt: 'usd', trace: { table: 'dim_facility_terms', column: 'advance_rate', expr: 'eligible × advance_rate (85%)' } },
        { key: 'headroom', label: 'Headroom', fmt: 'usd', trace: { table: 'fct_facility_draws', column: 'outstanding', expr: 'borrowing_base − outstanding' } },
        { key: 'ca', label: 'CA concentration', fmt: 'pct1', trace: { table: 'fct_loan_tape_daily', column: 'state', expr: "SUM(balance WHERE state = 'CA') / eligible" } },
      ],
      row: (i, r) => {
        const pool = B(r, 60000000, 240000000)
        const dpd = round(pool * between(r, 0.02, 0.05))
        const ca = i === 2 ? 17.4 : B(r, 9, 14.8, 1)
        const conc = ca > 15 ? round(pool * (ca - 15) / 100) : 0
        const fico = round(pool * between(r, 0.005, 0.02))
        const elig = pool - dpd - conc - fico
        const bb = round(elig * 0.85)
        const out = round(bb * (i === 3 ? 1.012 : between(r, 0.78, 0.95)))
        const v = { pool, dpd, conc, fico, elig, bb, out, headroom: bb - out, ca }
        if (bb < out) return { v, status: 'alert', note: `Shortfall of $${Math.round(out - bb).toLocaleString()}: prepayment due in 2 business days` }
        if (ca > 15) return { v, status: 'flag', note: `California at ${ca}%: $${Math.round(conc).toLocaleString()} excess excluded` }
        return { v, status: 'review', note: 'Certificate ready for treasury signature' }
      },
      narrative: () => ['The pool holds [[pool]]; [[elig]] is eligible after loan-by-loan exclusions. At an 85% advance rate the borrowing base is [[bb]], leaving [[headroom]] of headroom. California is [[ca]] of the eligible pool.'],
      bridgeTitle: 'From total pool to borrowing base',
      bridgeUnit: 'usd',
      bridge: (e) => bridgeFrom(['Total pool balance', e.v.pool, 'fct_loan_tape_daily', 1840221], [
        ['Ineligible: more than 30 days past due', -e.v.dpd, 'Eligibility criterion (k): dpd > 30', 61240],
        ['Ineligible: CA above 15% limit', -e.v.conc, '§2.1 concentration excess', 18822],
        ['Ineligible: below FICO floor or modified', -e.v.fico, 'Criteria (d) and (h)', 9102],
        ['Advance rate haircut (15%)', -round(e.v.elig * 0.15), 'dim_facility_terms.advance_rate = 0.85', 1],
      ], 'Borrowing base', 'Compared with outstanding draws'),
    },
    {
      id: 'nacha',
      name: 'Nacha return-rate monitor',
      kind: 'signature',
      summary: 'Return rates per program against Nacha’s limits, each rate traced to the return entries by R-code, with an early warning well before the limit.',
      cadence: 'Daily, plus a monthly pack for each sponsor bank',
      trigger: 'Daily after the ACH return file',
      onePer: 'ACH program',
      sendsTo: 'Payments compliance; monthly pack to the sponsor bank',
      alertIf: 'Any rate reaches 80% of its Nacha limit',
      deliverable: 'Daily alert + monthly oversight pack',
      approval: true,
      n: 14,
      names: PROGRAMS,
      sources: [
        { name: 'ach_entries', table: 'ledgerly-dw.payments.fct_ach_debits', fields: ['entry_id', 'program', 'odfi', 'settle_date', 'amount'], rows: '96M' },
        { name: 'ach_returns', table: 'ledgerly-dw.payments.fct_ach_returns', fields: ['entry_id', 'return_code', 'return_date'], rows: '6.1M' },
      ],
      checks: [
        C('Unauthorized returns', 'R05, R07, R10, R11, R29, R51 < 0.5% (60-day lookback)', 'Nacha Operating Rules: unauthorized return rate threshold', (e) => (e.v.unauth < 0.4 ? { result: 'pass', detail: `${e.v.unauth}%` } : e.v.unauth < 0.5 ? { result: 'warn', detail: `${e.v.unauth}%: over 80% of the limit` } : { result: 'fail', detail: `${e.v.unauth}% ≥ 0.5%` })),
        C('Administrative returns', 'R02, R03, R04 < 3%', 'Nacha Operating Rules: administrative return rate', (e) => (e.v.admin < 2.4 ? { result: 'pass', detail: `${e.v.admin}%` } : { result: 'warn', detail: `${e.v.admin}%: near 3%` })),
        C('Overall returns', 'All return codes < 15%', 'Nacha Operating Rules: overall return rate', (e) => (e.v.overall < 12 ? { result: 'pass', detail: `${e.v.overall}%` } : { result: 'warn', detail: `${e.v.overall}%: near 15%` })),
      ],
      cols: [
        { key: 'entries', label: 'Debit entries (60d)', fmt: 'int', trace: { table: 'fct_ach_debits', column: 'entry_id', expr: 'COUNT(*)', filter: 'settle_date ≥ today − 60' } },
        { key: 'unauth', label: 'Unauthorized', fmt: 'pct2', trace: { table: 'fct_ach_returns', column: 'return_code', expr: "COUNT(return_code IN ('R05','R07','R10','R11','R29','R51')) / entries", def: 'Nacha unauthorized return rate' } },
        { key: 'admin', label: 'Administrative', fmt: 'pct2', trace: { table: 'fct_ach_returns', column: 'return_code', expr: "COUNT(return_code IN ('R02','R03','R04')) / entries" } },
        { key: 'overall', label: 'Overall', fmt: 'pct2', trace: { table: 'fct_ach_returns', column: 'return_code', expr: 'COUNT(*) / entries' } },
      ],
      row: (_i, r) => {
        const unauth = r() < 0.2 ? B(r, 0.41, 0.58, 2) : B(r, 0.05, 0.38, 2)
        const admin = B(r, 0.4, 2.7, 2)
        const v = { entries: B(r, 40000, 2400000), unauth, admin, overall: round(unauth + admin + between(r, 3, 11), 2) }
        if (unauth >= 0.5) return { v, status: 'alert', note: `Unauthorized returns ${unauth}%: over Nacha’s 0.5% limit, bank notified` }
        if (unauth >= 0.4 || admin >= 2.4 || v.overall >= 12) return { v, status: 'alert', note: 'Early warning: a rate is above 80% of its limit' }
        return { v, status: 'quiet', note: 'All rates well inside limits' }
      },
      narrative: () => ['Over the last 60 days this program sent [[entries]] debit entries. Unauthorized returns ran at [[unauth]] (limit 0.5%), administrative at [[admin]] (limit 3%) and overall at [[overall]] (limit 15%).'],
    },
    {
      id: 'failure-cause',
      name: 'Payment-failure root cause',
      kind: 'signature',
      summary: 'Failed repayments grouped by decline code, rail and issuer, each group linking to the payment events behind it, with recovery actions ranked by dollars.',
      cadence: 'Weekly, Monday',
      trigger: 'Weekly schedule',
      onePer: 'failure group',
      sendsTo: 'Payments ops',
      alertIf: 'A group’s failed dollars grow 25%+ week over week',
      deliverable: 'Ranked action list',
      approval: false,
      n: 14,
      names: DECLINES,
      sources: [
        { name: 'attempts', table: 'ledgerly-dw.payments.fct_repayment_attempts', fields: ['attempt_id', 'advance_id', 'rail', 'status', 'decline_code', 'issuer_bin', 'amount'], rows: '240M' },
        { name: 'recoveries', table: 'ledgerly-dw.payments.fct_recoveries', fields: ['advance_id', 'method', 'recovered_amount'], rows: '18M' },
      ],
      checks: [C('Week-over-week growth', 'Failed dollars growth < 25%', 'Payments ops runbook', (e) => (e.v.wow < 25 ? { result: 'pass', detail: `${e.v.wow}% WoW` } : { result: 'warn', detail: `${e.v.wow}% WoW` }))],
      cols: [
        { key: 'failed', label: 'Failed $', fmt: 'usd', trace: { table: 'fct_repayment_attempts', column: 'amount', expr: "SUM(amount) WHERE status = 'failed'", filter: 'decline_code = :group, last 7 days' } },
        { key: 'rec', label: 'Recovered', fmt: 'pct1', trace: { table: 'fct_recoveries', column: 'recovered_amount', expr: 'recovered / failed' } },
        { key: 'wow', label: 'Failed $ WoW', fmt: 'pct1', trace: { table: 'derived', column: 'wow', expr: '(this week − last week) / last week' } },
      ],
      row: (_i, r) => {
        const failed = B(r, 40000, 2900000)
        const retry = round(failed * between(r, 0.15, 0.45)), update = round(failed * between(r, 0.02, 0.1)), coll = round(failed * between(r, 0.1, 0.25))
        const wow = r() < 0.2 ? B(r, 26, 70, 1) : B(r, -15, 22, 1)
        const v = { failed, retry, update, coll, wow, rec: round(((retry + update) / failed) * 100, 1) }
        return wow >= 25 ? { v, status: 'alert', note: `Up ${wow}% WoW: concentrated in one issuer BIN range` } : { v, status: 'sent', note: 'In the weekly action list' }
      },
      narrative: () => ['[[failed]] of repayments failed in this group last week ([[wow]] vs the week before); [[rec]] has been recovered so far.'],
      bridgeTitle: 'Where the failed dollars went',
      bridgeUnit: 'usd',
      bridge: (e) => bridgeFrom(['Failed repayments', e.v.failed, 'fct_repayment_attempts status = failed', 48211], [
        ['Recovered by smart retry on payday', -e.v.retry, "fct_recoveries method = 'retry'", 21022],
        ['Recovered after card update', -e.v.update, "method = 'card_update'", 3120],
        ['Moved to collections', -e.v.coll, "method = 'collections_queue'", 8811],
      ], 'Still unrecovered', 'Open balance'),
    },
  ],
}
