// Levels as in League: every defeated enemy brings you closer to the next one, and with every level
// your figure itself gets stronger. So you stay alive without buying Health or Armor.
// How much a level adds is written in heroes.js under up.
export const highest = 18

// Waves that have to be done for a level. The first ones come fast, the last one around wave 87.
const near = 1.1, far = .235
export const need = level => near*(level-1)+far*(level-1)**2
export const levelAt = waves => { let n = 1; while (n<highest && waves>=need(n+1)-1e-9) n++; return n }
// The same without steps, for enemies that grow a little with every wave
export const between = waves => Math.min(highest,1+(Math.sqrt(near*near+4*far*waves)-near)/(2*far))
// How far it is to the next level, from 0 to 1
export const share = waves => { const n = levelAt(waves); return n===highest ? 1 : (waves-need(n))/(need(n+1)-need(n)) }

// League adds a little more with every level than with the one before
export const gained = (each, level) => each*(level-1)*(.7025+.0175*(level-1))
// The ultimate ability comes at level 6 and gets stronger at 11 and 16. A figure whose trial you have
// done has a stronger one for good. might: how hard it hits, haste: how much of the waiting time is left
export const ultAt = [6,11,16], mastery = 20
export const ultRank = level => ultAt.filter(n => level>=n).length
const step = (list, rank) => list[Math.max(0,rank-1)]
export const might = (rank, mastered) => step([1,1.25,1.5],rank)*(mastered ? 1+mastery/100 : 1)
export const haste = rank => step([1,.9,.8],rank)

// The life of a figure without a single item, with what its Armor holds back
export const bare = (s, up, level) => (s.hp+gained(up.hp,level))*(1+((s.ar || 0)+gained(up.ar,level))/100)
