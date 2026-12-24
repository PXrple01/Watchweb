// Takes pictures of the maps, so that you can see what you have drawn.
//
//   node checks/map.cjs onepiece        the sheet as it looks at the start, half way and at the end
//   node checks/map.cjs onepiece 322    the sheet after 322 episodes, and the real view on three devices
//   node checks/map.cjs all             all sheets at the end
//
// Options: --names writes the names on the sheet, --flat leaves out the figures that stand up,
// --en is English, --crop=x,y,width,height and --fine=2 show a part of it larger. The pictures lie
// in dist/karten/. It needs Playwright and Chromium like the other check, but no running server.
const { chromium } = require('playwright')
const { createServer } = require('node:http')
const { existsSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs')
const { extname, join, normalize } = require('node:path')

const root = join(__dirname,'..'), folder = join(root,'dist','karten')
const [kind = 'all',seen] = process.argv.slice(2).filter(word => !word.startsWith('--'))
const option = name => process.argv.find(word => word===`--${name}` || word.startsWith(`--${name}=`))?.split('=')[1] ?? (process.argv.includes('--'+name) || undefined)
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'}
const devices = {handy:[390,844,3],ipad:[1180,820,2],computer:[1440,900,1]}

const server = createServer((request, response) => {
  const path = normalize(decodeURIComponent(new URL(request.url,'http://localhost').pathname)), file = join(root,path==='/' ? 'index.html' : path)
  if (path==='/blatt.html') return response.setHeader('content-type','text/html'), response.end(`<!doctype html><meta charset="utf-8"><style>${readFileSync(join(root,'style.css'),'utf8').match(/@font-face\s*\{[^}]*\}/g).join('')}</style>`)
  if (!file.startsWith(root) || !existsSync(file) || !extname(file)) return response.writeHead(404), response.end()
  response.setHeader('content-type',types[extname(file)] ?? 'application/octet-stream')
  response.end(readFileSync(file))
})

// Runs inside the page. It prints with the same press as the map view.
async function print({kind, seen, fine, crop, names, flat}) {
  const [{prepareRatings},{survey},{prepare,press},{brief},{hand},{extend},{titleOf}] = await Promise.all(['ratings','atlas','maps/press','maps/paper','maps/kit','manga','ui'].map(name => import(`/${name}.js`)))
  const data = async name => (await fetch(`/data/${name}.json`)).json(), [catalog,books,guides] = await Promise.all(['aniworld','manga','guides'].map(data))
  const entry = catalog[kind] ?? books[kind], show = {id:kind,kind,name:entry.name,minutes:entry.minutes,entry,source:entry,seen:{},filmSeen:{},films:[],picks:{}}
  if (catalog[kind]) show.episodes = await data(kind)
  else { show.media = 'manga'; extend(show) }
  prepareRatings(show,guides[entry.slug])
  const count = seen==='all' ? show.episodes.length : seen<1 ? Math.round(show.episodes.length*seen) : Number(seen)
  for (const {n} of show.episodes.slice(0,count)) show.seen[n] = 1
  const ready = await prepare(show), {sheet, look, arcs, colors} = ready, began = performance.now(), {canvas, boxes, figures, cut} = await press(ready,survey(show),fine), pen = canvas.getContext('2d')
  const scale = canvas.width/sheet.size[0], cast = flat ? [] : figures.map(figure => cut(figure))
  // The press has left its pen scaled, the figures are already printed in the right size.
  pen.save()
  pen.resetTransform()
  for (const {canvas:figure, left, top} of cast) pen.drawImage(figure,left*scale,top*scale)
  pen.restore()
  pen.getImageData(0,0,1,1)
  const time = Math.round(performance.now()-began)
  if (names) {
    const k = hand(pen,{fine:scale,colors,...look.hand}), titles = show.arcs.map(titleOf)
    k.face = look.face
    k.style = look.style ?? ''
    for (const {id} of sheet.places) {
      const [left,,right,bottom] = boxes.get(id), size = arcs.get(id).extra ? 22 : 25, lines = ['']
      pen.font = `${k.style} ${size}px ${k.face}`
      for (const word of brief(titleOf(arcs.get(id)),titles).split(' ')) { const next = `${lines.at(-1)} ${word}`.trim(); if (lines.at(-1) && pen.measureText(next).width>210) lines.push(word); else lines[lines.length-1] = next }
      lines.forEach((line,i) => k.write(line,(left+right)/2,bottom+22+i*size,size,{align:'center',edge:'paper'}))
    }
  }
  const [x,y,w,h] = crop ?? [0,0,...sheet.size], part = document.createElement('canvas')
  part.width = Math.round(w*scale)
  part.height = Math.round(h*scale)
  part.getContext('2d').drawImage(canvas,-x*scale,-y*scale)
  // Places whose pictures cover each other by more than a sixth
  const list = [...boxes], close = []
  list.forEach(([a,p],i) => { for (const [b,q] of list.slice(i+1)) { const wide = Math.min(p[2],q[2])-Math.max(p[0],q[0]), high = Math.min(p[3],q[3])-Math.max(p[1],q[1]); if (wide>0 && high>0 && wide*high>Math.min((p[2]-p[0])*(p[3]-p[1]),(q[2]-q[0])*(q[3]-q[1]))/6) close.push(`${a}+${b}`) } })
  return {picture:part.toDataURL('image/png').split(',')[1],report:`${sheet.size.join(' x ')}, ${sheet.places.length} places, ${figures.length} figures, ${time} ms${close.length ? `, close together: ${close.join(' ')}` : ''}`}
}

const watch = page => { page.on('pageerror',error => console.log('ERROR',error.message)); page.on('console',message => { if (message.type()==='error' && !/Failed to load resource/.test(message.text())) console.log('ERROR',message.text()) }) }

async function sheets(browser, port, jobs) {
  await Promise.all(jobs.map(async ({kind,seen,name}) => {
    const context = await browser.newContext({serviceWorkers:'block'}), page = await context.newPage()
    watch(page)
    if (option('en')) await page.addInitScript(() => localStorage.setItem('kassetto-language','en'))
    await page.goto(`http://127.0.0.1:${port}/blatt.html`)
    const {picture,report} = await page.evaluate(print,{kind,seen,fine:Number(option('fine') ?? (option('crop') ? 2 : 1)),crop:option('crop')?.split(',').map(Number),names:Boolean(option('names')),flat:Boolean(option('flat'))})
    writeFileSync(join(folder,name+'.png'),Buffer.from(picture,'base64'))
    console.log(`${name}.png  ${report}`)
    await context.close()
  }))
}

// The real page: it opens the series, the arcs and then the map.
async function view(browser, port, kind, seen) {
  await Promise.all(Object.entries(devices).map(async ([name,[width,height,density]]) => {
    const touch = density>1, context = await browser.newContext({viewport:{width,height},deviceScaleFactor:density,hasTouch:touch,isMobile:touch,reducedMotion:'reduce',serviceWorkers:'block'}), page = await context.newPage()
    watch(page)
    await context.route(/^https:/,route => route.abort())
    await page.addInitScript(([kind,seen,en]) => {
      if (en) localStorage.setItem('kassetto-language','en')
      localStorage.setItem('kassetto-v1',JSON.stringify([{id:kind,seen:Object.fromEntries(Array.from({length:seen},(_,i) => [i+1,1]))}]))
    },[kind,Number(seen),Boolean(option('en'))])
    await page.goto(`http://127.0.0.1:${port}/#serie/${kind}`)
    for (const [button,next] of [['.show-arcs','.map-button svg'],['.map-button','.map-view.map-named']]) {
      await page.waitForSelector(button)
      await page.evaluate(button => document.querySelector(button).click(),button)
      await page.waitForSelector(next)
    }
    await page.waitForTimeout(500)
    await page.screenshot({path:join(folder,`${kind}-${name}.png`)})
    console.log(`${kind}-${name}.png  ${await page.locator('.map-place.mute').count()} names without room`)
    await context.close()
  }))
}

;(async () => {
  mkdirSync(folder,{recursive:true})
  await new Promise(done => server.listen(0,'127.0.0.1',done))
  const {port} = server.address(), browser = await chromium.launch({executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)})
  const all = ['aniworld','manga'].flatMap(name => Object.keys(JSON.parse(readFileSync(join(root,'data',name+'.json'),'utf8'))))
  if (kind==='all') for (let i=0; i<all.length; i+=3) await sheets(browser,port,all.slice(i,i+3).map(kind => ({kind,seen:'all',name:kind})))
  else if (!all.includes(kind)) throw new Error(`Unknown: ${kind}. Known are ${all.join(', ')}.`)
  else if (seen) { await sheets(browser,port,[{kind,seen,name:`${kind}-${seen}`}]); await view(browser,port,kind,seen) }
  else await sheets(browser,port,[['start','0'],['mitte',.45],['ende','all']].map(([name,seen]) => ({kind,seen,name:`${kind}-${name}`})))
  await browser.close()
  server.close()
  console.log('Pictures: '+folder)
})().catch(error => { console.error(error); process.exit(1) })
