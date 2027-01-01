// Takes the outlines of the letters for the large name of the game out of Manrope: node make/title.mjs
// (needs Playwright with Chromium, and only again when the name or the font changes)
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const {chromium} = createRequire(import.meta.url)('playwright')
const font = readFileSync(fileURLToPath(new URL('../../phase-shift/manrope.woff2',import.meta.url))).toString('base64')
const browser = await chromium.launch(), page = await browser.newPage()
await page.setContent(`<style>@font-face{font-family:M;src:url(data:font/woff2;base64,${font});font-weight:200 800}</style><p style="font:800 20px M">a</p>`)
const out = await page.evaluate(async () => {
  await document.fonts.ready
  const size = 400, pad = 40, c = document.createElement('canvas'), w = c.width = 520, h = c.height = 480, pen = c.getContext('2d',{willReadFrequently:true}), result = {}
  pen.font = `800 ${size}px M`
  for (const letter of 'PHASEIFT') {
    pen.clearRect(0,0,w,h)
    pen.fillText(letter,pad,pad+size)
    const data = pen.getImageData(0,0,w,h).data, at = (x, y) => data[(y*w+x)*4+3]/255-.5, next = new Map()
    // Walk around the edge: every cell of the picture gives a short piece of the outline
    const cut = (x, y, u, v) => { const a = at(x,y), b = at(u,v), t = a/(a-b); return [x+(u-x)*t,y+(v-y)*t] }
    for (let y = 0; y+1<h; y++) for (let x = 0; x+1<w; x++) {
      const p = [[x,y],[x+1,y],[x+1,y+1],[x,y+1]], on = p.map(q => at(...q)>0), ends = []
      for (let i = 0; i<4; i++) if (on[i]!==on[(i+1)%4]) ends.push([on[i],cut(...p[i],...p[(i+1)%4])])
      for (let i = 0; i+1<ends.length; i += 2) { const [a,b] = ends[i][0] ? [ends[i][1],ends[i+1][1]] : [ends[i+1][1],ends[i][1]]; next.set(a.map(n => n.toFixed(3)).join(),b) }
    }
    const rows = []
    while (next.size) {
      let [key] = next.keys(), row = []
      while (next.has(key)) { const p = next.get(key); next.delete(key); row.push(p); key = p.map(n => n.toFixed(3)).join() }
      // Only the points that matter
      const thin = (list, far) => { if (list.length<3) return list; const [a,b] = [list[0],list.at(-1)], l = Math.hypot(b[0]-a[0],b[1]-a[1]) || 1; let most = 0, k = 0; list.forEach((p, i) => { const d = l<2 ? Math.hypot(p[0]-a[0],p[1]-a[1]) : Math.abs((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))/l; if (d>most && i && i<list.length-1) { most = d; k = i } }); return most<far ? [a,b] : [...thin(list.slice(0,k+1),far).slice(0,-1),...thin(list.slice(k),far)] }
      const half = row.length>>1, all = [...thin(row.slice(0,half+1),1.1).slice(0,-1),...thin([...row.slice(half),row[0]],1.1).slice(0,-1)]
      if (all.length>2) rows.push(all.map(([x,y]) => [Math.round((x-pad)/size*1000)/10,Math.round((pad+size-y)/size*1000)/10]))
    }
    result[letter] = {wide:Math.round(pen.measureText(letter).width/size*1000)/10,rows}
  }
  return result
})
await browser.close()
writeFileSync(fileURLToPath(new URL('./title.json',import.meta.url)),JSON.stringify(out))
for (const [k,v] of Object.entries(out)) console.log(k,v.wide,v.rows.map(r => r.length).join())
