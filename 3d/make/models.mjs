// Collects all bodies of the game and writes them as rows of numbers: figures.bin and the list of what is in there
import { bake, stride } from './kit.mjs'
import { shadows } from './shade.mjs'

// grow: how much thicker everything gets, so that tiny gaps between two parts close
// models: {name: {group: bodies, hold: {group: [x, y, z]}, on: {group: the group it hangs on}}}. Answers with the bytes of one file.
export function pack(models, grow = 0) {
  const list = {}, rows = []
  let at = 0
  for (const [id,{hold = {},on = {},...groups}] of Object.entries(models)) {
    list[id] = []
    const place = name => { const at = hold[name] ?? [0,0,0], up = on[name] ? place(on[name]) : [0,0,0]; return at.map((v, i) => v+up[i]) }
    const baked = Object.entries(groups).map(([name,bodies]) => ({name,all:bake(bodies),at:place(name)})), light = shadows(baked,stride)
    if (grow) for (const {all} of baked) for (let i = 0; i<all.length; i += stride) for (let q = 0; q<3; q++) all[i+q] += all[i+10+q]*grow
    for (const [g,{name,all}] of baked.entries()) {
      const n = all.length/stride, seen = new Map(), order = new Uint32Array(n), kept = []
      // Corners that are the same are only kept once
      for (let i = 0; i<n; i++) {
        const row = [...all.subarray(i*stride,(i+1)*stride)].map((v, k) => { const f = k<3 ? 256 : k<6 || k>9 && k<13 ? 64 : 128; return Math.round(v*f)/f })
        row.push(light[g][i])
        const key = row.join(), old = seen.get(key)
        if (old===undefined) { seen.set(key,kept.length); order[i] = kept.length; kept.push(row) } else order[i] = old
      }
      const pick = (from, k) => { const out = new Float32Array(kept.length*k); kept.forEach((row, i) => { for (let q = 0; q<k; q++) out[i*k+q] = row[from+q] }); return out }
      const parts = [...[[0,3],[3,3],[6,4],[10,4],[14,4],[18,2]].map(([from,k]) => pick(from,k)),order]
      list[id].push([name,at,kept.length,n,...(hold[name] ?? [0,0,0]),...on[name] ? [on[name]] : []])
      for (const p of parts) { rows.push(Buffer.from(p.buffer)); at += p.byteLength }
    }
  }
  const head = Buffer.from(JSON.stringify(list)), size = Buffer.alloc(4)
  size.writeUInt32LE(head.length)
  return Buffer.concat([size,head,...rows])
}
