import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { geometry } from './props/geometry.js'
import { faces, motion } from './props/motion.js'
import { propChoices } from './props/choices.js'
import { looks } from './soundtrack/looks.js'

// The book and banner lists need the same few browser objects as the picker.
globalThis.window = {coverChoices:{}}
globalThis.document = {documentElement:{lang:'de'},querySelector:() => null,addEventListener() {}}
await import('./books/books.js')
const { banners } = await import('./banners.js')

const manga = ['bluelock','pickmeup','overgeared']
test('each manga has six distinct covers, panoramas and objects, with names in both languages',() => {
  for (const kind of manga) {
    for (const lang of ['de','en']) {
      document.documentElement.lang = lang
      const covers = window.coverChoices[kind]
      const pictures = banners[kind].map(([,de,en]) => lang==='en' ? en ?? de : de)
      const objects = propChoices[kind].map(({name,english}) => lang==='en' ? english : name)
      for (const list of [covers,pictures,objects]) {
        assert.equal(list.length,6)
        assert.equal(new Set(list).size,6)
        assert.ok(list.every(name => name?.trim()))
      }
    }
    const files = window.coverChoices[kind].map((_,i) => /src="([^"]+)"/.exec(window.coverArt(kind,i))[1])
    assert.equal(new Set(files).size,6)
    for (const file of files) assert.ok(existsSync(file),file)
    for (const [name] of banners[kind]) assert.ok(looks[name],name)
  }
})

test('manga objects have a printable chapter face, motion, complete triangles and a fallback',() => {
  for (const kind of manga) for (const {key,image} of propChoices[kind]) {
    assert.ok(existsSync(image),image)
    assert.ok(motion[key] && faces[key][1].slice(2).every(Boolean),key)
    const mesh = geometry(key)
    assert.equal(mesh.length%24,0,key)
    assert.ok(mesh.every(Number.isFinite),key)
    // Each vertex has XYZ, a normal, a material and a moving part. Material 9 carries the number.
    assert.ok(mesh.some((value,i) => i%8===6 && value===9),key)
  }
})
