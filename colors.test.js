import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { accentAt, contrast, goal, groundAt, isDark, palette, readability, repair, sliderFor, spectrum, tapePalette, tinted, toHex, toLch } from './colors.js'

test('contrast and colour space are calculated correctly', () => {
  assert.equal(contrast('#000000','#ffffff'),21)
  assert.equal(contrast('#e93924','#e93924'),1)
  for (const color of ['#e93924','#0665cd','#0a12a0','#f6f3eb','#17151c']) assert.equal(toHex(toLch(color)),color)
  assert.equal(sliderFor('#808080'),0)
})

test('every cover gives its page colours that are easy to read', () => {
  const styles = ['vhs/vhs.css','books/books.css'].map(file => readFileSync(file,'utf8')).join('\n')
  const covers = [...styles.matchAll(/--kt-ink:(#\w{6});\s*--kt-dye:(#\w{6})/g)]
  assert.ok(covers.length>=39)
  for (const [,ink,dye] of covers) for (const dark of [true,false]) {
    const colors = tapePalette([ink,dye],dark)
    assert.equal(isDark(colors.bg),dark)
    assert.ok(readability(colors)>=goal,ink+' '+dye+' '+readability(colors).toFixed(2))
    for (const name of ['sub','accent-text','danger']) assert.ok(contrast(colors[name],tinted(colors.paper))>=goal,ink+' '+name)
  }
})

test('the sliders of the mixer cannot make an unreadable design', () => {
  for (const dark of [true,false]) for (let i=0; i<=spectrum; i+=11) for (let j=0; j<=spectrum; j+=11) {
    const ground = groundAt(i,dark), colors = palette(ground,accentAt(j,ground))
    assert.ok(readability(colors)>=goal,[dark,i,j,readability(colors).toFixed(2)].join(' '))
  }
})

test('two colours that clash are moved apart, good ones stay as they are', () => {
  for (const pair of [['#ffffff','#ffff00'],['#808080','#7f7f7f'],['#0000ff','#ff0000'],['#000000','#000001'],['#e93924','#e93924']]) {
    assert.ok(readability(palette(...pair))<goal,pair.join())
    assert.ok(readability(palette(...repair(...pair)))>=goal,pair.join())
  }
  assert.deepEqual(repair('#101012','#ffb43a'),['#101012','#ffb43a'])
})
