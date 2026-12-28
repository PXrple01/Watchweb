// Run against npm start. WEBKIT can point to a WebKit launcher instead of Chromium.
const { chromium, webkit } = require('playwright')
const assert = require('node:assert/strict')
const url = 'http://127.0.0.1:5173/'+(process.argv[2] || '')+'#watchlist'

async function shelf(browser,touch) {
  const page = await browser.newPage({
    hasTouch:touch,isMobile:touch,serviceWorkers:'block',reducedMotion:'no-preference',
    viewport:touch ? {width:390,height:844} : {width:1280,height:840}
  })
  const errors = []
  page.on('pageerror',error=>errors.push(error.message))
  page.setDefaultTimeout(7500)
  await page.route('https://**',route=>route.abort())
  await page.addInitScript(()=>{
    localStorage.setItem('kassetto-sound','off')
    localStorage.setItem('kassetto-v1',JSON.stringify(['onepiece','naruto','bleach'].map((id,i)=>({
      id,design:[i,0,0],seen:{1:1,2:1,3:1}
    }))))
  })
  await page.goto(url,{waitUntil:'domcontentloaded'})
  const first = page.locator('.shelf .kt-onepiece')
  const second = page.locator('.shelf .kt-naruto')
  const films = page.locator('.shelf .kt-film')
  await first.waitFor()
  assert.equal(await films.count(),0)
  const progress = await first.getAttribute('aria-description')
  await first.locator('.kt-film').waitFor()
  assert.equal(await first.getAttribute('data-motif'),'straw-hat')
  const hat = first.locator('.kt-film > span').nth(2)
  const position = () => hat.evaluate(el=>getComputedStyle(el).transform)
  const start = await position()
  await page.waitForTimeout(330)
  assert.notEqual(await position(),start)
  if (touch) {
    // At rest the next visible sleeve takes over.
    await second.locator('.kt-film').waitFor()
  } else {
    await second.hover()
    await second.locator('.kt-film').waitFor({timeout:1800})
  }
  assert.equal(await films.count(),1)
  assert.equal(await second.getAttribute('data-motif'),'ramen')
  if (touch) await first.press('ArrowRight')
  else {
    const {x,y,width,height} = await first.boundingBox()
    await page.mouse.move(x+width*.3,y+height/2)
    await page.mouse.down()
    await page.mouse.move(x+width*.9,y+height/2,{steps:10})
    await page.mouse.up()
  }
  await page.waitForFunction(()=>[...document.querySelectorAll('.kt-onepiece .kt-reel i')]
    .filter(hub=>getComputedStyle(hub).rotate!=='none').length===2)
  assert.equal(await first.getAttribute('data-flipped'),'true')
  assert.equal(await first.getAttribute('aria-description'),progress)
  assert.equal(await films.count(),0)
  await first.press('ArrowLeft')
  await first.locator('.kt-film').waitFor()
  await page.emulateMedia({reducedMotion:'reduce'})
  await films.waitFor({state:'detached'})
  await first.press('ArrowLeft')
  await page.waitForTimeout(700)
  assert.equal(await first.locator('.kt-reel i').evaluateAll(hubs=>hubs.flatMap(h=>h.getAnimations()).length),0)
  await first.press('ArrowRight')
  await page.emulateMedia({reducedMotion:'no-preference'})
  const active = page.locator('.shelf-item:has(.kt-film)')
  await active.waitFor()
  const show = await active.getAttribute('data-show')
  const tape = active.locator('.kt-tape')
  if (touch) await tape.tap()
  else await tape.click()
  await page.waitForURL(url=>url.hash==='#serie/'+show)
  await page.waitForSelector('article.'+show)
  assert.equal(await films.count(),0)
  assert.deepEqual(errors,[])
  await page.close()
}

async function run() {
  const browser = process.env.WEBKIT ? await webkit.launch({executablePath:process.env.WEBKIT}) :
    await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
  try {
    await shelf(browser,false)
    await shelf(browser,true)
    console.log('Shelf, turn, reduced motion and opening OK')
  } finally { await browser.close() }
}
run()
