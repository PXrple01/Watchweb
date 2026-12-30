// Small helpers for points and angles. A point is anything with x and y.
export const TAU = Math.PI*2
export const clamp = (x, a, b) => Math.max(a,Math.min(x,b))
export const dist = (a, b) => Math.hypot(a.x-b.x,a.y-b.y)
export const angle = (a, b) => Math.atan2(b.y-a.y,b.x-a.x)
export const wrap = a => Math.atan2(Math.sin(a),Math.cos(a))
export const ahead = (p, a, d) => ({x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d})
// Is the point c closer than r to the line from a to b?
export function near(a, b, c, r) {
  const x = b.x-a.x, y = b.y-a.y, t = clamp(((c.x-a.x)*x+(c.y-a.y)*y)/(x*x+y*y || 1),0,1)
  return Math.hypot(c.x-a.x-t*x,c.y-a.y-t*y)<r
}
export function shuffle(list, random = Math.random) {
  const all = [...list]
  for (let i = all.length-1; i>0; i--) {
    const j = Math.floor(random()*(i+1))
    ;[all[i],all[j]] = [all[j],all[i]]
  }
  return all
}

// Cooldown points add up like ability haste in League. This is how much time they save, in percent.
export const cooldown = n => Math.round(100*n/(100+n))
