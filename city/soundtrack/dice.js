// The same series always gets the same little deviations, so a song never changes by itself.
export function dice(seed) {
  let s = 2166136261
  for (const sign of String(seed)) s = Math.imul(s^sign.charCodeAt(0),16777619)
  return () => {
    s = Math.imul(s^s>>>15,2246822507)^Math.imul(s^s>>>13,3266489909)
    return ((s ^= s>>>16)>>>0)/4294967296
  }
}
