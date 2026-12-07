export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')
export const usd = (n: number, d = 0) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
export const usdK = (n: number) => (Math.abs(n) >= 1e6 ? `$${(n / 1e6).toFixed(n % 1e6 === 0 ? 0 : 1)}M` : `$${Math.round(n / 1000)}K`)
export const pct0 = (n: number) => `${Math.round(n)}%`
export const pct1 = (n: number) => `${n.toFixed(1)}%`
export const int = (n: number) => Math.round(n).toLocaleString('en-US')

export function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

const WEEK0 = new Date(2026, 4, 24) // May 24 2026, a Sunday
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** Weekly labels from May 24 2026: "May 24", "May 31", ... */
export const weekLabel = (i: number) => {
  const d = new Date(WEEK0.getTime() + i * 7 * 86400000)
  return `${M[d.getMonth()]} ${String(d.getDate()).padStart(2, '0')}`
}
export const monthLabel = (y: number, m: number) => `${M[m]} ${String(y).slice(2)}`
