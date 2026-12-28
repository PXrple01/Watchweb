import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'

globalThis.window = {}
globalThis.document = {documentElement:{lang:'de'},querySelector:()=>null,addEventListener() {}}
await import('./vhs/vhs.js')
const { prints } = await import('./sleeves.js')

test('each cassette print has matching artwork and movement, including custom tapes',()=>{
  const motifs = new Set()
  for (const [kind,choices] of Object.entries(window.coverChoices)) {
    for (const variant of choices.keys()) {
      const [,motif] = /src="vhs\/(.+?)\.webp"/.exec(window.coverArt(kind,variant))
      motifs.add(motif)
      assert.ok(existsSync('vhs/'+motif+'-layers.webp'),motif)
      const parts = prints[motif]
      assert.equal(parts?.length,4,motif)
      const moving = parts.slice(0,3).filter(Boolean)
      assert.ok(moving.length>=2,motif)
      for (const {frames} of moving) {
        assert.ok(new Set(frames.map(f=>f.transform+f.opacity)).size>1,motif)
        assert.doesNotMatch(JSON.stringify(frames),/NaN|undefined|Infinity/)
      }
    }
  }
  assert.deepEqual(motifs,new Set(Object.keys(prints)))
})
