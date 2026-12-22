// Prints the drawings of this folder as pictures: node artwork/print.cjs
// Phones and tablets struggle with live SVG patterns and noise filters on a turning
// tape. The site only loads the printed files, so run this after changing a drawing.
const { chromium } = require('playwright')
const { readdirSync, readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')

const size = {width:600, height:1050}
const source = name => 'data:image/svg+xml;base64,' + readFileSync(join(__dirname,name)).toString('base64')
const save = (name,url) => writeFileSync(join(__dirname,'../vhs',name),Buffer.from(url.split(',')[1],'base64'))

;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage({deviceScaleFactor:2})
  // The paper grain needs no blend mode when its light and dark parts are already
  // transparent. "ground" is made for a light page, "ground-dark" for a dark one.
  const {paper,grains} = await page.evaluate(async url => {
    const image = new Image()
    image.src = url
    await image.decode()
    const side = 240
    const canvas = () => Object.assign(document.createElement('canvas'),{width:side,height:side})
    const noise = canvas().getContext('2d')
    noise.drawImage(image,0,0,side,side)
    const {data} = noise.getImageData(0,0,side,side)
    const print = rule => {
      const sheet = canvas(), context = sheet.getContext('2d'), picture = context.createImageData(side,side)
      for (let i=0; i<data.length; i+=4) {
        const [tone,alpha] = rule(data[i]/255,data[i+3]/255)
        picture.data.set([tone,tone,tone,Math.round(alpha*255)],i)
      }
      context.putImageData(picture,0,0)
      return sheet.toDataURL('image/webp',1)
    }
    let tones = 0, alphas = 0
    for (let i=0; i<data.length; i+=4) { tones += data[i]/side**2; alphas += data[i+3]/255/side**2 }
    const middle = tones/255
    return {paper:{tone:Math.round(tones),alpha:.64*alphas},grains:{
      'ground.webp':print((tone,alpha) => [0,.25*alpha*(1-tone)]),
      'ground-dark.webp':print((tone,alpha) => [255,.07*alpha*tone]),
      'grain.webp':print((tone,alpha) => [tone>middle ? 255 : 0,.64*alpha*Math.abs(tone-middle)])
    }}
  },source('stock.svg'))
  for (const [name,url] of Object.entries(grains)) save(name,url)

  // The light on the plastic shell, once as a picture for every back.
  await page.setViewportSize({width:300,height:525})
  await page.setContent(`<style>
    html,body { margin:0;height:100%;background:none }
    body { box-shadow:inset .5px 0 1px #fffd,inset -1px -1px 2px #0009,inset 0 1px #fff6;
      background:linear-gradient(90deg,#160f1966,transparent 1.6%,#fff3 2.4%,transparent 4%,transparent 94%,#0001 98%,#fff6),
        radial-gradient(ellipse at 10% 0%,#fff2,transparent 70%),linear-gradient(115deg,transparent 25%,#fff1 36%,transparent 58%) }
  </style>`)
  const gloss = 'data:image/png;base64,' + (await page.screenshot({omitBackground:true})).toString('base64')
  save('gloss.webp',await page.evaluate(async url => {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = Object.assign(document.createElement('canvas'),{width:300,height:525})
    canvas.getContext('2d').drawImage(image,0,0,300,525)
    return canvas.toDataURL('image/webp',.9)
  },gloss))

  for (const file of readdirSync(__dirname).filter(name => name.endsWith('.svg') && name!=='stock.svg')) {
    save(file.replace('.svg','.webp'),await page.evaluate(async ({url,width,height,tone,alpha}) => {
      const image = new Image()
      image.src = url
      await image.decode()
      // Draw it large first. The halftone dots stay clean when it gets smaller.
      let canvas = Object.assign(document.createElement('canvas'),{width:width*2,height:height*2})
      canvas.getContext('2d').drawImage(image,0,0,width*2,height*2)
      const small = Object.assign(document.createElement('canvas'),{width,height}), context = small.getContext('2d')
      context.imageSmoothingQuality = 'high'
      context.drawImage(canvas,0,0,width,height)
      // Matt paper lifts the middle tones a little and leaves black alone.
      context.globalCompositeOperation = 'overlay'
      context.globalAlpha = alpha
      context.fillStyle = `rgb(${tone} ${tone} ${tone})`
      context.fillRect(0,0,width,height)
      return small.toDataURL('image/webp',.82)
    },{url:source(file),...size,...paper}))
  }
  await browser.close()
})()
