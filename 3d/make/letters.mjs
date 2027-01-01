// Measures how wide every letter of Jost is, so that rules/place.js can break lines like a browser. What Jost does not
// have comes from Manrope.
// Only needed again when the font or its letters change: node make/letters.mjs (needs Playwright with Chromium)
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const {chromium} = createRequire(import.meta.url)('playwright')
const font = name => readFileSync(fileURLToPath(new URL(`../../phase-shift/${name}.woff2`,import.meta.url))).toString('base64')
const browser = await chromium.launch(), page = await browser.newPage()
await page.setContent(`<style>@font-face{font-family:J;src:url(data:font/woff2;base64,${font('jost')});font-weight:100 700}@font-face{font-family:M;src:url(data:font/woff2;base64,${font('manrope')});font-weight:200 800}</style><p style="font:700 20px J,M">a→</p>`)
const out = await page.evaluate(async () => {
  await document.fonts.ready
  const chars = [...Array.from({length:95},(_, i) => String.fromCharCode(32+i)),...'\u00a0ÄÖÜäöüßéèáàóíçñ„“”‚‘’–—…·•×→←↑↓✓★♥°€«»−±≥≤⁄½¼¾‰\u2011\u00ad'].filter(c => c!=='\u00ad'), span = document.createElement('span')
  span.style.cssText = 'position:absolute;white-space:pre;font-variant-numeric:tabular-nums;font-feature-settings:normal;letter-spacing:0'
  document.body.append(span)
  const result = {}
  for (const weight of [400,500,600,700]) {
    span.style.font = `${weight} 1000px J,M`
    span.style.fontVariantNumeric = 'tabular-nums'
    const wide = t => { span.textContent = t; return span.getBoundingClientRect().width }
    const one = {}, pairs = {}
    for (const c of chars) one[c] = Math.round(wide(c)*10)/10
    const letters = chars.filter(c => /[A-Za-zÄÖÜäöüß0-9.,:;+\-–%()„“’'"/ ]/.test(c))
    for (const a of letters) { // a whole row at once, because there are many pairs
      const box = document.createDocumentFragment(), list = letters.map(b => { const s = span.cloneNode(); s.textContent = a+b; box.append(s); return s })
      document.body.append(box)
      list.forEach((s, i) => { const k = Math.round((s.getBoundingClientRect().width-one[a]-one[letters[i]])*10)/10; if (Math.abs(k)>=1) pairs[a+letters[i]] = k; s.remove() })
    }
    result[weight] = {one,pairs}
  }
  const c = document.createElement('canvas').getContext('2d'); c.font = '700 1000px J'
  const m = c.measureText('x')
  return {up:m.fontBoundingBoxAscent,down:m.fontBoundingBoxDescent,...result}
})
await browser.close()
writeFileSync(fileURLToPath(new URL('../rules/letters.json',import.meta.url)),JSON.stringify(out))
console.log(out.up,out.down,Object.keys(out[700].one).length,Object.keys(out[700].pairs).length,out[700].one.A,out[500].one.A)
