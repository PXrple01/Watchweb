// Records every sound of phase-shift/sounds.js as a file for Godot. Only needed after a change to that file:
// node 3d/make/sounds.mjs   It needs Playwright with Chromium, the game itself does not.
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
const { chromium } = createRequire(import.meta.url)('playwright')
const rate = 32000, at = path => new URL(path,import.meta.url)
const text = readFileSync(at('../../phase-shift/sounds.js'),'utf8').replace(/^import .*$/m,'const hear = () => {}, level = () => 1, strength = () => 1').replace(/^export /gm,'')
const browser = await chromium.launch(), page = await browser.newPage()
const files = await page.evaluate(async ([text,rate]) => {
  const out = {}, chance = () => { let n = 7; return () => (n = n*16807%2147483647)/2147483647 } // the same noise every time
  Math.random = chance()
  const names = new Function(text+';return Object.keys(sounds)')()
  for (const name of names) {
    Math.random = chance()
    const ac = new OfflineAudioContext(1,rate*2.5,rate)
    ac.resume = () => {}
    window.AudioContext = function() { return ac }
    new Function('name',text+';wake();sounds[name]()')(name)
    const data = (await ac.startRendering()).getChannelData(0)
    let end = data.length
    while (end && Math.abs(data[end-1])<.0006) end--
    out[name] = Array.from(data.subarray(0,end),v => Math.round(Math.max(-1,Math.min(1,v))*32767))
  }
  return out
},[text,rate])
await browser.close()
for (const [name,data] of Object.entries(files)) {
  const b = Buffer.alloc(44+data.length*2)
  b.write('RIFF',0); b.writeUInt32LE(36+data.length*2,4); b.write('WAVEfmt ',8); b.writeUInt32LE(16,16); b.writeUInt16LE(1,20); b.writeUInt16LE(1,22)
  b.writeUInt32LE(rate,24); b.writeUInt32LE(rate*2,28); b.writeUInt16LE(2,32); b.writeUInt16LE(16,34); b.write('data',36); b.writeUInt32LE(data.length*2,40)
  data.forEach((v, i) => b.writeInt16LE(v,44+i*2))
  writeFileSync(at(`../sounds/${name}.wav`),b)
  console.log(name.padEnd(10),(data.length/rate).toFixed(2)+' s','loudest',(Math.max(...data.map(Math.abs))/32767).toFixed(2))
}
