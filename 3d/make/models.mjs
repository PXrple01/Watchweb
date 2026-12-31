// Collects all bodies of the game and writes them as rows of numbers: figures.bin and the list of what is in there
import { bake, stride } from './kit.mjs'

// models: {name: {group: bodies, hold: {group: [x, y, z]}, on: {group: the group it hangs on}}}. Answers with the bytes of one file.
export function pack(models) {
  const list = {}, rows = []
  let at = 0
  for (const [id,{hold = {},on = {},...groups}] of Object.entries(models)) {
    list[id] = []
    for (const [name,bodies] of Object.entries(groups)) {
      const all = bake(bodies), n = all.length/stride, pick = (from, k) => { const out = new Float32Array(n*k); for (let i = 0; i<n; i++) for (let q = 0; q<k; q++) out[i*k+q] = all[i*stride+from+q]; return out }
      const parts = [[0,3],[3,3],[6,4],[10,4],[14,4]].map(([from,k]) => pick(from,k))
      list[id].push([name,at,n,...(hold[name] ?? [0,0,0]),...on[name] ? [on[name]] : []])
      for (const p of parts) { rows.push(Buffer.from(p.buffer)); at += p.byteLength }
    }
  }
  const head = Buffer.from(JSON.stringify(list)), size = Buffer.alloc(4)
  size.writeUInt32LE(head.length)
  return Buffer.concat([size,head,...rows])
}
