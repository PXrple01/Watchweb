import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'

// The words come from ui.js, which expects a page while it loads. This one is empty.
globalThis.window = {}
globalThis.document = {querySelector:() => null, addEventListener() {}}
globalThis.matchMedia = () => ({matches:true})
const { feet, filesOf, planes } = await import('./depth.js')
const { banners } = await import('./banners.js')

const own = Object.entries(banners).filter(([kind]) => kind!=='custom'), manga = ['bluelock','pickmeup','overgeared']
const names = list => list.flatMap(([,pictures]) => pictures.map(([name]) => name)).sort()

// The size stands at the beginning of every WebP file.
function sizeOf(path) {
  const file = readFileSync(path), type = file.toString('latin1',12,16)
  if (type==='VP8X') return [file.readUIntLE(24,3)+1,file.readUIntLE(27,3)+1]
  if (type==='VP8L') { const bits = file.readUInt32LE(21); return [(bits&0x3fff)+1,(bits>>14&0x3fff)+1] }
  return [file.readUInt16LE(26)&0x3fff,file.readUInt16LE(28)&0x3fff]
}

test('every banner of the built-in series has a depth, and nothing else lies in the folder',() => {
  assert.deepEqual(Object.keys(planes).sort(),names(own))
  const needed = Object.keys(planes).flatMap(filesOf)
  assert.deepEqual(readdirSync('depth').map(name => 'depth/'+name).sort(),needed.sort())
})

test('all planes of a banner fit exactly on top of each other',() => {
  for (const name of Object.keys(planes)) {
    const size = sizeOf(`assets/${name}.webp`)
    assert.ok(size[0]>1000 && size[1]>300,name)
    for (const file of filesOf(name)) assert.deepEqual(sizeOf(file),size,file)
  }
})

test('the nearest plane moves the most',() => {
  for (const [name,shares] of Object.entries(planes)) {
    assert.equal(shares.at(-1),1,name)
    assert.ok(shares.every((share,i) => share>0 && (!i || share>shares[i-1])),name)
  }
})

test('the figures of every manga know where they stand on the page',() => {
  assert.deepEqual(Object.keys(feet).sort(),names(own.filter(([kind]) => manga.includes(kind))))
  for (const [name,list] of Object.entries(feet)) {
    assert.equal(list.length,planes[name].length,name)
    assert.ok(list.some(Boolean) && list.every(foot => foot>=0 && foot<=100),name)
  }
})
