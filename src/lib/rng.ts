/** Small seeded PRNG (mulberry32) so the practice data is identical on every load. */
export function rng(seed: number) {
  let s = seed | 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** n values that wobble around a base with seeded noise. */
export function wobble(n: number, base: number, amp: number, seed: number) {
  const r = rng(seed)
  return Array.from({ length: n }, (_, i) => base + amp * (Math.sin(i / 2.3) * 0.5 + (r() - 0.5)))
}
