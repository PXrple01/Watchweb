// Takes the pictures of all collectible figures: node artwork/figures.cjs
// Every object of props/ is rendered three times: in colours, printed in black and white and in
// gold. The cabinet only loads these pictures, so run this after changing an object.
// With names behind it, for example "hat football", it only takes these again.
const { chromium } = require('playwright')
const { createServer } = require('node:http')
const { readFile, writeFileSync } = require('node:fs')
const { extname, join, normalize } = require('node:path')

const home = join(__dirname,'..'), side = 384, only = process.argv.slice(2)
const types = {'.js':'text/javascript','.css':'text/css','.json':'application/json','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'}

// The modules need a web server. This one ends together with the script.
const server = createServer((request,response) => {
  const path = normalize(decodeURIComponent(new URL(request.url,'http://localhost').pathname))
  // An empty page with the fonts of the site is enough.
  if (path==='/') return response.writeHead(200,{'content-type':'text/html'}).end('<!doctype html><link rel="stylesheet" href="/style.css">')
  readFile(join(home,path),(error,data) => response.writeHead(error ? 404 : 200,{'content-type':types[extname(path)] ?? 'text/plain'}).end(data))
})

server.listen(0,'127.0.0.1',async () => {
  const browser = await chromium.launch(process.env.CHROMIUM ? {executablePath:process.env.CHROMIUM} : {})
  try {
    const page = await browser.newPage()
    await page.goto(`http://127.0.0.1:${server.address().port}/`)
    const list = await page.evaluate(async () => {
      await document.fonts.load('700 91px "Barlow Condensed"')
      const { figures, editions } = await import('/figures.js')
      const { propChoices } = await import('/props/choices.js')
      return figures.flatMap(({kind,key}) => editions.map((name,edition) => ({kind,key,name,edition,variant:propChoices[kind].findIndex(choice => choice.key===key)})))
    })
    for (const one of list.filter(({key}) => !only.length || only.includes(key))) {
      const picture = await page.evaluate(async ({kind,variant,edition,side}) => {
        const { createProp } = await import('/props/index.js')
        const canvas = document.createElement('canvas')
        canvas.style.cssText = `display:block;width:${side}px;height:${side}px`
        document.body.replaceChildren(canvas)
        const prop = createProp(canvas,kind,variant,{edition})
        // Twice as large as needed: the edges get smoother when it shrinks.
        canvas.width = canvas.height = side*2
        prop.setEpisode(1)
        await new Promise(go => setTimeout(go,60))
        const small = Object.assign(document.createElement('canvas'),{width:side,height:side}), context = small.getContext('2d')
        context.imageSmoothingQuality = 'high'
        context.drawImage(prop.snapshot(),0,0,side,side)
        prop.destroy()
        canvas.getContext('webgl2').getExtension('WEBGL_lose_context')?.loseContext()
        return small.toDataURL('image/webp',.82)
      },{...one,side})
      writeFileSync(join(process.env.OUT ?? join(home,'capsules'),`${one.key}${one.name==='colour' ? '' : '-'+one.name}.webp`),Buffer.from(picture.split(',')[1],'base64'))
    }
  } finally {
    await browser.close()
    server.close()
  }
})
