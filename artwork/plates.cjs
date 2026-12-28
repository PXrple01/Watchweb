// Print the same cover on four transparent sheets for the shelf. Run with Node and Playwright.
// Numbers refer to the drawing order after defs. The first sheet holds everything not listed.
// A dot selects a part inside a group, for example the wings or the hands of the watch.
const { chromium } = require('playwright')
const { readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const drawings = {
  'straw-hat':['7-9','17','18-33'],           // gulls, hat, breaking wave
  flag:['7-11','12-14','15-21'],
  ship:['5-6','9','10-19'],
  kunai:['20','21-24','25-36'],
  ramen:['6','7','8-13'],
  headband:['14','15-18','19-29'],
  hollow:['7','8-12','13-15'],
  zangetsu:['11','12-14','15-20'],
  butterfly:['11.0-1','11.2-4','12-19'],
  glove:['10','11-14','15-19'],
  belt:['7','8','9-14'],
  boat:['10-12','13','14-20'],
  book:['9.0-10','9.11-14','9.15-17 10-11'],
  stethoscope:['6-7','8-10','11-17'],
  mansion:['5','6-11','12'],
  watch:['7.0-81','7.82','7.83-86'],          // watch, second hand, hub and small dial
  automail:['7','8-9','10-11'],
  flamel:['3','4-7','8-11'],
  twinfang:['6-8','9','10-17'],
  visor:['5','6-8','9-12'],
  rabbit:['5','6-9','10-13'],
  goal:['8','9-13','14-16'],
  cleat:['5','6-7','8-10'],
  pitch:['5','6','7-11'],
  ebony:['8','9','10-16'],
  piano:['10-31','32-39','40-46'],
  relic:['6-33','36-50','51-57'],
  mixtape:['1-2','3','4'],
  fuji:['2-6','7','8-9'],
  neon:['1-3','4','5-8']
}

async function print({source,parts}) {
  const svg = new DOMParser().parseFromString(source,'image/svg+xml').documentElement
  const get = root => [...root.children].filter(e=>!['defs','title','desc'].includes(e.localName))
  const top = get(svg)
  // The newer drawings share one stroke style under the sky.
  const shapes = top.length===2 ? get(top[1]) : top
  const layers = new Map()
  parts.forEach((list,i)=>{
    for (const range of list.split(' ')) {
      const pair = range.split('.')
      const nodes = pair.length===1 ? shapes : get(shapes[Number(pair[0])])
      const [start,end=start] = pair.at(-1).split('-').map(Number)
      if (!nodes[end]) throw Error('Missing drawing '+range)
      for (const node of nodes.slice(start,end+1)) layers.set(node,i+1)
    }
  })
  // Each subpath retains its own ancestors, gradients, patterns and original transform.
  function copy(node,plane) {
    if (node.localName==='defs') return node.cloneNode(true)
    if (layers.has(node)) return layers.get(node)===plane ? node.cloneNode(true) : null
    if (!node.children.length) return !plane ? node.cloneNode(true) : null
    const group = node.cloneNode()
    for (const child of node.children) {
      const part = copy(child,plane)
      if (part) group.append(part)
    }
    return group.children.length ? group : null
  }
  const w = 480, h = 840
  const canvas = (width,height)=>Object.assign(document.createElement('canvas'),{width,height})
  const sheet = canvas(w*4,h), ctx = sheet.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  const large = canvas(w*2,h*2), brush = large.getContext('2d')
  for (let i=0;i<4;i++) {
    const layer = copy(svg,i)
    layer.setAttribute('width',w*2)
    layer.setAttribute('height',h*2)
    const img = new Image()
    img.src = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(layer))
    await img.decode()
    brush.clearRect(0,0,w*2,h*2)
    brush.drawImage(img,0,0)
    ctx.drawImage(large,w*i,0,w,h)
  }
  return sheet.toDataURL('image/webp',.89).split(',')[1]
}

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM})
  try {
    const page = await browser.newPage()
    for (const [name,parts] of Object.entries(drawings)) {
      const source = readFileSync(join(__dirname,name+'.svg'),'utf8')
      const data = await page.evaluate(print,{source,parts})
      writeFileSync(join(__dirname,'../vhs/'+name+'-layers.webp'),Buffer.from(data,'base64'))
    }
  } finally { await browser.close() }
}
run()
