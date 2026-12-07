import type { Branch, Entity } from './types'

/* Hand-written decision paths for the workflows where the routing is the point:
   three or four ways out of Decide, each with its own steps. */
const B = (id: string, label: string, rule: string, tone: Branch['tone'], test: (e: Entity) => boolean, steps: Branch['steps']): Branch => ({ id, label, rule, tone, test, steps })

export const BRANCHES: Record<string, Branch[]> = {
  'lumen/inc-readout': [
    B('thin', 'Holdout too small', 'Holdout < 5% of audience', 'amber', (e) => e.v.holdout < 5, [{ kind: 'hold', title: 'Hold the readout', sub: 'Measurement team reviews' }, { kind: 'fix', title: 'Propose a bigger holdout', sub: 'For the next flight' }]),
    B('below', 'Below benchmark', 'iROAS < 1.50x', 'red', (e) => e.v.holdout >= 5 && e.v.iroas < 1.5, [{ kind: 'alert', title: 'Brief the AM first', sub: 'Before the brand sees it' }, { kind: 'write', title: 'Readout + what to change', sub: 'Audience and creative suggestions' }, { kind: 'deliver', title: 'Brand contact', sub: 'After AM approves' }]),
    B('win', 'Beat benchmark', 'iROAS ≥ 1.50x', 'ok', (e) => e.v.holdout >= 5 && e.v.iroas >= 1.5, [{ kind: 'write', title: 'Readout with lift and NTB', sub: 'Every number traced' }, { kind: 'deliver', title: 'Brand contact + renewal nudge', sub: 'Sends automatically' }]),
  ],
  'lumen/lift-audit': [
    B('imbalanced', 'Groups not comparable', 'Pre-period gap ≥ 2%', 'red', (e) => e.v.balance >= 2, [{ kind: 'escalate', title: 'Do not publish lift', sub: 'Study flagged to measurement lead' }, { kind: 'fix', title: 'Re-draw holdout with new seed', sub: 'Logged for the next study' }]),
    B('lowmatch', 'Low match rate', 'Match < 60%', 'amber', (e) => e.v.balance < 2 && e.v.match < 60, [{ kind: 'write', title: 'Audit pack with caveat', sub: 'Match rate disclosed' }, { kind: 'approve', title: 'Measurement lead approves', sub: 'Then it sends' }]),
    B('clean', 'Clean study', 'All checks pass', 'ok', (e) => e.v.balance < 2 && e.v.match >= 60, [{ kind: 'write', title: 'Audit pack + frozen query bundle', sub: 'Reproducible by the brand' }, { kind: 'deliver', title: 'Brand insights lead', sub: 'Sends automatically' }]),
  ],
  'lumen/billed-delivered': [
    B('disc', 'Third-party count differs', 'Discrepancy > 10% (IO §7.2)', 'red', (e) => e.v.disc > 10, [{ kind: 'fix', title: 'Bill on the verified count', sub: 'Per IO terms' }, { kind: 'approve', title: 'Finance confirms', sub: 'Before invoicing' }]),
    B('under', 'Under-delivered', 'Delivery < 95% (IO §8.1)', 'amber', (e) => e.v.disc <= 10 && e.v.deliv < 95, [{ kind: 'write', title: 'Propose a make-good', sub: 'Impressions owed, by line' }, { kind: 'approve', title: 'Sales lead approves', sub: 'Then the brand is told' }]),
    B('ties', 'Ties out', 'Within tolerance', 'ok', (e) => e.v.disc <= 10 && e.v.deliv >= 95, [{ kind: 'write', title: 'Delivery statement', sub: 'Booked → billable bridge' }, { kind: 'deliver', title: 'Attach to the invoice', sub: 'Sends automatically' }]),
  ],
  'kestrel/numbers-differ': [
    B('big', 'Big unexplained gap', 'Residual > 2%', 'red', (e) => Math.abs(e.v.resid) > 2, [{ kind: 'escalate', title: 'Analyst reviews the residual', sub: 'Usually untracked wholesale orders' }, { kind: 'fix', title: 'Ask client for the orders file', sub: 'Email drafted for the AM' }]),
    B('small', 'Explained', 'Residual ≤ 2%', 'ok', (e) => Math.abs(e.v.resid) <= 2, [{ kind: 'write', title: '1-page bridge', sub: 'One rule per step' }, { kind: 'approve', title: 'AM approves', sub: 'Optional note added' }, { kind: 'deliver', title: 'Client finance lead', sub: 'PDF + CSV' }]),
  ],
  'kestrel/spend-invoice': [
    B('over', 'Draft over-bills', 'Draft > rebuild by $50+', 'red', (e) => e.v.var > 50, [{ kind: 'hold', title: 'Hold the invoice', sub: 'Never over-bill a client' }, { kind: 'fix', title: 'Apply the missing credit', sub: 'Finance updates NetSuite' }]),
    B('under', 'Draft under-bills', 'Draft < rebuild by $50+', 'amber', (e) => e.v.var < -50, [{ kind: 'hold', title: 'Hold the invoice', sub: 'Revenue left on the table' }, { kind: 'fix', title: 'Add the missing spend line', sub: 'e.g. Amazon DSP' }]),
    B('ties', 'Ties out', '|variance| ≤ $50', 'ok', (e) => Math.abs(e.v.var) <= 50, [{ kind: 'write', title: 'Invoice backup', sub: 'Spend → fee → total' }, { kind: 'deliver', title: 'Client billing contact', sub: 'With the invoice' }]),
  ],
  'kestrel/clawback': [
    B('urgent', 'Locks soon', '> $500 and < 10 days to lock', 'red', (e) => e.v.claw > 500 && e.v.days < 10, [{ kind: 'alert', title: 'Ping the affiliate manager', sub: 'Upload today' }, { kind: 'deliver', title: 'Upload reversal file', sub: 'To the network' }]),
    B('normal', 'Time to review', 'Everything else', 'amber', (e) => !(e.v.claw > 500 && e.v.days < 10), [{ kind: 'write', title: 'Reversal file', sub: 'Order-by-order evidence' }, { kind: 'approve', title: 'Affiliate manager reviews', sub: 'Before upload' }]),
  ],
  'fairlane/lead-credit': [
    B('big', 'Large credit', 'Credit > $1,000', 'amber', (e) => e.v.value > 1000, [{ kind: 'approve', title: 'Billing approves', sub: 'Lead-level evidence attached' }, { kind: 'deliver', title: 'Ruling to dealer', sub: 'Credit on next invoice' }]),
    B('pattern', 'Most leads disputed valid', 'Credit rate < 15%', 'red', (e) => e.v.value <= 1000 && e.v.rate < 15, [{ kind: 'alert', title: 'Tell the AM', sub: 'Dealer may be unhappy with leads' }, { kind: 'deliver', title: 'Ruling with evidence', sub: 'Rule each lead met or missed' }]),
    B('auto', 'Small, clear-cut', 'Everything else', 'ok', (e) => e.v.value <= 1000 && e.v.rate >= 15, [{ kind: 'write', title: 'Dispute ruling', sub: 'Per credit policy §3' }, { kind: 'deliver', title: 'Dealer', sub: 'Credit applied automatically' }]),
  ],
  'fairlane/peer-benchmark': [
    B('small', 'Too few peers', 'Fewer than 5 peers', 'amber', (e) => e.v.k < 5, [{ kind: 'fix', title: 'Widen radius to 75 mi', sub: 'Then re-check' }, { kind: 'deliver', title: 'Statement with new peer group', sub: 'Definition printed' }]),
    B('dominant', 'One peer dominates', 'A peer > 25% of volume', 'gravity', (e) => e.v.k >= 5 && e.v.maxshare > 25, [{ kind: 'fix', title: 'Rebuild the cohort', sub: 'So no dealer can be identified' }, { kind: 'deliver', title: 'Statement', sub: 'After the rebuild' }]),
    B('ok', 'Defensible', 'All rules pass', 'ok', (e) => e.v.k >= 5 && e.v.maxshare <= 25, [{ kind: 'write', title: 'Benchmark statement', sub: 'Peer rules printed' }, { kind: 'deliver', title: 'Dealer principal', sub: 'Sends automatically' }]),
  ],
  'soundpost/payout': [
    B('tie', 'Doesn’t tie to stores', 'Off by more than $0.01', 'red', (e) => e.v.tie !== 0, [{ kind: 'hold', title: 'Hold the statement', sub: 'No label sees a wrong number' }, { kind: 'fix', title: 'Finance reconciles', sub: 'Against the store statement' }]),
    B('rate', 'Unusual rate', 'Store paid outside its band', 'amber', (e) => e.v.tie === 0 && e.v.rateflag === 1, [{ kind: 'approve', title: 'Finance confirms the rate', sub: 'With the store' }, { kind: 'deliver', title: 'Statement to label', sub: 'After confirmation' }]),
    B('ok', 'Tied to the cent', 'All checks pass', 'ok', (e) => e.v.tie === 0 && e.v.rateflag !== 1, [{ kind: 'write', title: 'Payout statement', sub: 'Line-level CSV attached' }, { kind: 'deliver', title: 'Label + payment on the 25th', sub: 'Sends automatically' }]),
  ],
  'meridian/practice-review': [
    B('bp', 'BP below standard', 'Measure 236 < 72%', 'red', (e) => e.v.bp < 72, [{ kind: 'alert', title: 'Advisor call this week', sub: 'Task created' }, { kind: 'write', title: 'Patients with no reading in 6 mo', sub: 'Secure list' }]),
    B('a1c', 'Diabetes control slipping', 'Measure 001 > 20%', 'amber', (e) => e.v.bp >= 72 && e.v.a1c > 20, [{ kind: 'write', title: 'Care-manager outreach list', sub: 'Patients due an A1c' }, { kind: 'deliver', title: 'Practice care coordinator', sub: 'Secure portal' }]),
    B('ok', 'Meets standards', 'All measures pass', 'ok', (e) => e.v.bp >= 72 && e.v.a1c <= 20, [{ kind: 'write', title: '8-slide review', sub: 'Quality, cost, attribution' }, { kind: 'deliver', title: 'Practice manager', sub: 'SharePoint' }]),
  ],
  'meridian/shared-savings': [
    B('none', 'Above benchmark', 'Spend > benchmark', 'red', (e) => e.v.gross <= 0, [{ kind: 'alert', title: 'Tell the medical director', sub: 'No payout at current pace' }, { kind: 'write', title: 'Where the cost is coming from', sub: 'Top admissions and specialists' }]),
    B('swing', 'Big swing', 'Estimate moved > 20%', 'amber', (e) => e.v.gross > 0 && e.v.swing === 1, [{ kind: 'hold', title: 'Hold the statement', sub: 'Late high-cost claims' }, { kind: 'approve', title: 'Finance reviews', sub: 'Then it sends' }]),
    B('ok', 'On track', 'Savings and quality met', 'ok', (e) => e.v.gross > 0 && e.v.swing !== 1, [{ kind: 'write', title: 'Payout statement', sub: 'Benchmark → payout bridge' }, { kind: 'deliver', title: 'Practice owner', sub: 'Calculation appendix' }]),
  ],
  'ledgerly/borrowing-base': [
    B('short', 'Shortfall', 'Borrowing base < outstanding', 'red', (e) => e.v.headroom < 0, [{ kind: 'escalate', title: 'Call treasury now', sub: 'Prepayment due in 2 days' }, { kind: 'deliver', title: 'Notify lender agent', sub: 'Per §2.5' }]),
    B('conc', 'Over a limit', 'CA > 15% of eligible pool', 'gravity', (e) => e.v.headroom >= 0 && e.v.ca > 15, [{ kind: 'fix', title: 'Exclude the excess', sub: 'Concentration schedule attached' }, { kind: 'approve', title: 'Treasury signs', sub: 'Then it sends' }]),
    B('ok', 'Healthy', 'All tests pass', 'ok', (e) => e.v.headroom >= 0 && e.v.ca <= 15, [{ kind: 'write', title: 'Borrowing-base certificate', sub: 'Every exclusion traced' }, { kind: 'approve', title: 'Treasury signs', sub: 'Then to the lender agent' }]),
  ],
  'ledgerly/nacha': [
    B('breach', 'Over a Nacha limit', 'Unauthorized ≥ 0.5%', 'red', (e) => e.v.unauth >= 0.5, [{ kind: 'escalate', title: 'Notify the sponsor bank', sub: 'Same day' }, { kind: 'fix', title: 'Pause new debits', sub: 'For this program' }]),
    B('warn', 'Early warning', 'A rate above 80% of its limit', 'amber', (e) => e.v.unauth < 0.5 && (e.v.unauth >= 0.4 || e.v.admin >= 2.4 || e.v.overall >= 12), [{ kind: 'alert', title: 'Compliance reviews', sub: 'Top R-codes attached' }, { kind: 'write', title: 'Add to the bank pack', sub: 'With the plan' }]),
    B('ok', 'Well inside limits', 'All rates under 80%', 'ok', (e) => e.v.unauth < 0.4 && e.v.admin < 2.4 && e.v.overall < 12, [{ kind: 'log', title: 'Log daily rates', sub: 'Monthly pack to sponsor bank' }]),
  ],
  'ledgerly/failure-cause': [
    B('spike', 'Spiking', 'Failed $ up 25%+ WoW', 'red', (e) => e.v.wow >= 25, [{ kind: 'alert', title: 'Payments on-call', sub: 'Issuer BIN range attached' }, { kind: 'fix', title: 'Switch retry to payday timing', sub: 'Suggested action' }]),
    B('ok', 'Normal', 'Below 25% growth', 'ok', (e) => e.v.wow < 25, [{ kind: 'write', title: 'Weekly action list', sub: 'Ranked by dollars' }]),
  ],
}
