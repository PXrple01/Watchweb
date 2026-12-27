// Run with Playwright and a Chromium executable against "npm start".
// The test never navigates to an external site. The navigation target is recorded.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { readdirSync, readFileSync } = require('node:fs')
const { join } = require('node:path')
const url = 'http://127.0.0.1:5173/' + (process.argv[2] || '')
const errors = []
const expected = 'https://aniworld.to/anime/one-piece/staffel-7/episode-5'
const books = JSON.parse(readFileSync(join(__dirname,'../data/manga.json'),'utf8'))
const blankPixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')

async function open(browser, touch, fallback, time) {
  const targets = []
  const page = await browser.newPage({ reducedMotion:'reduce', hasTouch:touch, isMobile:touch,
    viewport: touch ? {width:390,height:844} : {width:1440,height:940} })
  page.targets = targets
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(6000)
  if (time) await page.clock.install({time:new Date(time)})
  await page.context().route(/^https:/, route => {
    const request = route.request()
    if (request.isNavigationRequest()) {
      targets.push(request.url())
      return route.fulfill({ contentType:'text/html', body:'' })
    }
    if (request.resourceType()==='image') {
      // Only exercise the spoiler filter. A passing test does not verify the CDN.
      if (['cmsapi-frontend.naruto-official.com','img1.ak.crunchyroll.com'].includes(new URL(request.url()).hostname)) return route.abort()
      return route.fulfill({ contentType:'image/png', body:blankPixel })
    }
    return route.abort()
  })
  if (fallback) await page.addInitScript(() => {
    const ctx = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(type,...rest) {
      return type === 'webgl2' ? null : ctx.call(this,type,...rest)
    }
  })
  await page.goto(url)
  await page.waitForSelector('.shelf .kt-onepiece')
  assert.equal(await page.locator('.scene').count(),0)
  return page
}

const accent = page => page.evaluate(()=>getComputedStyle(document.body).getPropertyValue('--accent').trim())

async function checkWidths(page) {
  for (const width of [320,375,390,405,406,540,680,681,760,761,820,980,981,1280,1440]) {
    await page.setViewportSize({width,height:900})
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  }
}

// The search of a series waits behind the magnifier, everything else behind the three dots.
const field = '.sieve input', magnifier = async page => { if (await page.isHidden('.sieve')) await page.click('.find') }
async function seek(page, text) {
  await magnifier(page)
  await page.fill(field,text)
}
async function menu(page, what) {
  await page.click('.crumbs .more')
  await page.click(`.menu [data-act=${what}]`)
}
// With a finger the first tap on the object shows a number, the second one goes there.
async function onward(page) {
  await page.tap('.prop')
  await page.tap('.prop')
}

async function design(page, choices) {
  await menu(page,'design')
  assert.equal(await page.locator('.sample button').count(),9)
  for (const [i,n] of choices.entries()) {
    await page.locator('.options').nth(i).locator('button').nth(n).click()
  }
  await page.click('.save')
  assert.ok(await page.isVisible('.prop canvas'))
}

async function swipe(page, selector) {
  const box = await page.locator(selector).boundingBox()
  const x = Math.round(box.x + box.width/2)
  const y = Math.round(box.y + box.height/2)
  const session = await page.context().newCDPSession(page)
  for (const [type,dx] of [['touchStart',0],['touchMove',-20],['touchMove',-45],['touchMove',-77],['touchEnd',null]]) {
    await session.send('Input.dispatchTouchEvent',{type,touchPoints:dx===null?[]:[{x:x+dx,y}]})
  }
  await session.detach()
}

async function score(p, n) {
  await p.locator('#score').fill(String(n))
  await p.click('.submit-score')
}

async function desktop(browser) {
  const p = await open(browser,false,false), {targets} = p
  await checkWidths(p)
  assert.equal(await p.locator('#add').count(),0)
  const tape = p.locator('.kt-onepiece')
  const box = await tape.boundingBox()
  const x = box.x + box.width/2
  const y = box.y + box.height/2
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x+92, y, {steps:6})
  await p.mouse.up()
  assert.equal(await tape.getAttribute('data-flipped'),'true')
  assert.equal(await p.locator('.flip, .average .icon-chart, nav [href="#favoriten"]').count(),0)
  await tape.press('ArrowLeft')
  assert.equal(await tape.getAttribute('data-flipped'),'false')
  await tape.click()
  await p.waitForSelector('.still.loaded')
  await checkWidths(p)
  const first = '.ep[data-n="1"] .rate-ep'
  await p.click(first)
  assert.equal(await p.getAttribute('#score','step'),'0.1')
  await score(p,1.2)
  const low = await p.locator(first).evaluate(el=>getComputedStyle(el).backgroundColor)
  await p.click(first)
  await p.click('.clear-rating')
  assert.equal(await p.innerText(first),'')
  for (const [n,score] of [[1,8],[2,6]]) {
    await p.click('.ep[data-n="'+n+'"] .rate-ep')
    await p.fill('#score',String(score))
    await p.click('.submit-score')
  }
  assert.notEqual(await p.locator(first).evaluate(el=>getComputedStyle(el).backgroundColor),low)
  for(const n of [1,3]) await p.click('.ep[data-n="'+n+'"] .mark')
  const romance = '.arc-rate[data-arc="0"]'
  await p.click('.show-arcs')
  assert.equal(await p.locator('.arc-rate').count(),0)
  assert.match(await p.locator('.arc-row').first().innerText(),/Romance Dawn[\s\S]*2 \/ 3$/)
  await p.click('.show-episodes')
  await p.click('.ep[data-n="2"] .mark')
  assert.equal(await p.innerText('#modal-heading'),'Arc abgeschlossen')
  await p.click('.later')
  assert.ok(await p.isVisible('.show-arcs span'))
  assert.equal(await p.getAttribute('.show-arcs','aria-label'),'Arcs · 1 ohne Bewertung')
  await p.click('.show-arcs')
  await p.click(romance)
  await score(p,10)
  assert.equal(await p.innerText(romance),'10,0')
  await menu(p,'stats')
  assert.deepEqual(await p.locator('.metrics strong').allTextContents(),['8,0','7,0','10,0'])
  assert.match(await p.innerText('.ranking li'),/Romance Dawn/)
  // The best one is a suggestion until you choose one yourself.
  const best = '[data-pick="episodes"]', chosen = () => p.evaluate(() => JSON.parse(localStorage['kassetto-v1']).find(({id}) => id==='onepiece').picks)
  assert.match(await p.innerText(best+' b'),/^1 · /)
  await p.selectOption(best+' select','2')
  assert.match(await p.innerText(best),/^Beste Folge\s+2 · [\s\S]*6,0/)
  assert.equal((await chosen()).episodes,2)
  await p.selectOption(best+' select','')
  assert.match(await p.innerText(best+' b'),/^1 · /)
  assert.deepEqual(await chosen(),{})
  await p.click('.metrics [data-group="arcs"]')
  assert.equal(await p.locator('.ranking li').count(),1)
  await p.click('.close')
  await p.click('.show-episodes')
  await seek(p,'54')
  assert.equal(await p.innerText('.jump-target .episode-tag.filler'),'Filler')
  await p.fill(field,'61')
  assert.equal(await p.innerText('.jump-target .episode-tag.mixed'),'Kanon + Filler')
  await p.fill(field,'200')
  assert.equal(await p.getAttribute('.jump-target','data-n'),'200')
  for (const n of [199,200,201]) assert.ok(await p.locator('.ep[data-n="'+n+'"]').evaluate(el=>el.getBoundingClientRect().bottom>0 && el.getBoundingClientRect().top<innerHeight))
  const card = '.ep[data-n="200"]'
  const link = card+' a'
  const img = card+' img'
  const toggle = card+' .mark'
  await p.waitForSelector(img)
  assert.equal(await p.getAttribute(link,'href'),expected)
  const [detail] = await Promise.all([p.waitForEvent('popup'),p.click(link)])
  await detail.close()
  assert.equal(targets[0],expected)
  assert.equal(await p.getAttribute(toggle,'aria-pressed'),'false')
  assert.match(await p.locator(img).evaluate(el=>getComputedStyle(el).filter),/blur/)
  await p.click(toggle)
  assert.equal(await p.locator(img).evaluate(el=>getComputedStyle(el).filter),'none')
  await p.click(toggle)
  await p.selectOption('.episode-header select','7')
  assert.equal(await p.getAttribute('.ep','data-n'),'196')
  assert.equal(await p.locator('.ep').count(),33)
  assert.ok(await p.isVisible('.ep[data-n="220"]'))
  await p.click('.progress')
  await p.fill('#modal input','199')
  await p.click('#modal .primary')
  for (const selector of [':focus','.next']) assert.equal(await p.getAttribute(selector,'href'),expected)
  await p.hover('.prop')
  assert.equal(await p.getAttribute('.prop','aria-expanded'),'true')
  await p.keyboard.press('Escape')
  assert.equal(await p.getAttribute('.prop','aria-expanded'),'false')
  assert.equal(await p.locator('.like').count(),0)
  // The object leads to the episode in the list, never straight to AniWorld.
  const opened = targets.length
  await p.evaluate(()=>{ document.activeElement.blur(); scrollTo(0,0) })
  await p.click('.show-arcs')
  await p.click('.prop')
  assert.equal(await p.getAttribute(':focus','href'),expected)
  assert.ok(await p.locator('.ep[data-n="200"]').evaluate(el=>el.getBoundingClientRect().top>=0 && el.getBoundingClientRect().bottom<=innerHeight))
  assert.equal(targets.length,opened)
  assert.equal(p.context().pages().length,1)
  assert.equal(await p.isVisible('#settings'),false)
  await p.click('#gear')
  await p.click('button[data-theme="dark"]')
  await p.keyboard.press('Escape')
  assert.equal(await p.isVisible('#settings'),false)
  for (const choices of [[1,2,1],[2,1,2]]) await design(p,choices)
  await p.reload()
  await p.waitForSelector('.scene')
  assert.equal(await p.getAttribute('html','data-theme'),'dark')
  assert.equal(await p.textContent('#design'),'Dunkel')
  assert.equal(await p.getAttribute('.next','href'),expected)
  assert.match(await p.getAttribute('.prop','aria-label'),/Strohhut/)
  await p.click('nav a[href="#watchlist"]')
  await p.waitForSelector('.shelf .kt-tape')
  assert.equal(await p.locator('.shelf .kt-tape').count(),6)
  assert.equal(await p.getAttribute('.kt-tape','data-print'),'2')
  assert.equal(await p.innerText('.score-chip'),'8,0')
  await p.click('.average')
  await p.click('.metrics [data-group="episodes"]')
  assert.equal(await p.locator('.ranking li').count(),2)
  assert.equal(await p.innerText('.histogram div:nth-child(8) small'),'1')
  await p.click('.close')
  // An entry created before the add button was retired still works.
  await p.evaluate(()=>{
    const state = JSON.parse(localStorage.getItem('kassetto-v1'))
    state.push({id:'s123', name:'Attack on Titan', total:37, seen:{}, design:[0,0,0],
      source:{slug:'attack-on-titan',seasons:[25,12]}})
    localStorage.setItem('kassetto-v1',JSON.stringify(state))
  })
  await p.reload()
  await p.waitForSelector('.shelf .kt-tape')
  await p.evaluate(()=>{location.hash='serie/s123'})
  await p.waitForSelector('.scene')
  assert.ok(await p.isHidden('.show-arcs'))
  await seek(p,'26')
  assert.equal(await p.getAttribute('.jump-target a','href'),'https://aniworld.to/anime/attack-on-titan/staffel-2/episode-1')
  await menu(p,'source')
  await p.fill('[name=counts]','20, 17')
  await p.click('#modal .primary')
  await seek(p,'26')
  assert.match(await p.getAttribute('.jump-target a','href'),/staffel-2\/episode-6$/)
  await menu(p,'remove')
  assert.equal(await p.innerText('#modal-heading'),'Attack on Titan entfernen?')
  await p.click('#modal .primary')
  await p.click('.kt-naruto')
  // Both provider requests fail. The fallback is still blurred.
  const firstStill = p.locator('.ep[data-n="1"] .still.loaded img')
  await firstStill.waitFor()
  assert.match(await firstStill.getAttribute('src'), /^https:\/\/artworks\.thetvdb\.com\//)
  assert.match(await firstStill.evaluate(el=>getComputedStyle(el).filter), /blur/)
  await p.click('.progress')
  await p.fill('#modal input','31')
  await p.click('#modal .primary')
  await seek(p,'32')
  await p.click('.jump-target .mark')
  assert.equal(await p.innerText('.rating-title'),'Rettung des Kazekage Gaara')
  assert.ok(await p.isVisible('.new-sticker .sticker'))
  await score(p,4)
  await menu(p,'stats')
  assert.equal(await p.innerText('.metrics [data-group="all"] strong'),'4,0')
  await p.click('.close')
  // The finished arc is on the back of the tape. The switch and the design are remembered.
  await p.click('.crumbs a')
  await p.waitForSelector('.shelf .kt-tape')
  await p.waitForFunction(()=>document.querySelector('.kt-naruto img.kt-stickers')?.naturalWidth>0)
  await p.click('#gear')
  await p.click('#recorder')
  assert.equal(await p.locator('.themes button').count(),8)
  assert.equal(await p.locator('.themes button:visible').count(),7)
  await p.click('.themes [data-theme="neon"]')
  await p.reload()
  await p.waitForSelector('.shelf .kt-tape')
  assert.equal(await p.getAttribute('#recorder','aria-checked'),'false')
  assert.equal(await p.textContent('#design'),'Neon')
  assert.equal(await p.getAttribute('.themes [data-theme="neon"]','aria-pressed'),'true')
  assert.equal(await p.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(23, 15, 32)')
  await p.click('.kt-naruto')
  for (const choices of [[2,2,2],[1,1,1]]) await design(p,choices)
  await seek(p,'500')
  assert.match(await p.getAttribute('.jump-target a','href'),/naruto-shippuden\/staffel-20\/episode-87$/)
  await p.close()
}

async function touch(browser) {
  for (const fallback of [true,false]) {
    const t = await open(browser,true,fallback)
    await swipe(t,'.kt-naruto')
    assert.equal(await t.getAttribute('.kt-naruto','data-flipped'),'true')
    await t.tap('.kt-naruto')
    await t.tap('.ep .rate-ep')
    await score(t,9.3)
    assert.equal(await t.innerText('.ep .rate-ep'),'9,3')
    await t.tap('.prop')
    assert.equal(await t.getAttribute('.prop','aria-expanded'),'true')
    if(fallback) assert.equal(await t.innerText('.flat-number'),'Folge 1')
    await t.tap('.prop')
    assert.equal(await t.getAttribute('.jump-target','data-n'),'1')
    assert.equal(t.context().pages().length,1)
    await t.tap('.ep .mark')
    assert.match(await t.getAttribute('.next','href'),/episode-2$/)
    await menu(t,'design')
    await t.tap('.turn')
    assert.equal(await t.getAttribute('.kt-tape','data-flipped'),'true')
    await t.tap('.close')
    await t.close()
  }
}

// The page of a series shows one button and three dots. The search comes when you want it, and
// nobody loses the place in the list on the way.
async function tidyPage(browser) {
  const p = await open(browser,true,true), listed = () => p.locator('.ep:not([hidden])').count()
  const top = n => p.locator(`.ep[data-n="${n}"]`).evaluate(el => Math.round(el.getBoundingClientRect().top))
  const words = () => p.locator('.menu button:visible').allInnerTexts(), busy = () => p.evaluate(() => document.activeElement.classList[0])
  await p.tap('.kt-onepiece')
  await p.waitForSelector('.scene')
  assert.ok(await p.isHidden('.menu') && await p.isHidden('.sieve'))
  assert.equal(await p.locator('.scene :is(button,a):visible').count(),3)
  // Without a check mark there is no song.
  await p.tap('.crumbs .more')
  assert.deepEqual(await words(),['Stand eintragen','Statistiken','Gestaltung','Panorama ansehen','Entfernen'])
  // A tap on an icon must work even when Safari drops focus on the way.
  await p.evaluate(() => document.activeElement.blur())
  await p.tap('.menu [data-act=design]')
  await p.waitForSelector('dialog.designer[open]')
  await p.tap('.designer .close')
  await p.tap('.crumbs .more')
  await p.keyboard.press('Escape')
  assert.ok(await p.isHidden('.menu'))
  assert.equal(await busy(),'more')
  await p.tap('.ep[data-n="1"] .mark')
  await p.tap('.crumbs .more')
  assert.equal((await words())[2],'Lied')
  await p.tap('.crumbs .more')
  assert.ok(await p.isHidden('.menu'))
  // Words leave only what fits, and the cross brings back the whole list. It comes in portions.
  const whole = () => p.waitForFunction(() => document.querySelectorAll('.ep:not([hidden])').length>=1180)
  await whole()
  await p.tap('.find')
  assert.equal(await p.getAttribute('.find','aria-expanded'),'true')
  assert.ok(await p.locator(field).evaluate(el => el===document.activeElement))
  await p.fill(field,'romance dawn')
  assert.ok(await listed()<20)
  await p.fill(field,'xyzxyz')
  assert.equal(await p.innerText('.no-match'),'Nichts gefunden')
  await p.tap('.find')
  assert.ok(await p.isHidden('.sieve') && await p.isHidden('.no-match'))
  await whole()
  // Whoever looked for a number stays there.
  await seek(p,'250')
  await p.waitForSelector('.jump-target[data-n="250"]')
  const [there,row] = [await top(250),await p.locator('.sieve').evaluate(el => el.offsetHeight)]
  await p.tap('.find')
  assert.ok(await p.isHidden('.sieve'))
  assert.ok(Math.abs(await top(250)-there)<=row+20,`the list moved from ${there} to ${await top(250)}`)
  await whole()
  // So does whoever chose a season. Escape closes the search as well.
  await magnifier(p)
  await p.selectOption('.sieve .choice select >> nth=0','3')
  assert.equal(await p.innerText('.sieve .choice span >> nth=0'),'Staffel 3 · 14')
  assert.equal(await listed(),14)
  const start = await top(78)
  await p.focus(field)
  await p.keyboard.press('Escape')
  assert.ok(await p.isHidden('.sieve'))
  assert.equal(await busy(),'find')
  await whole()
  assert.ok(Math.abs(await top(78)-start)<=row+20,`the list moved from ${start} to ${await top(78)}`)
  await magnifier(p)
  assert.equal(await p.innerText('.sieve .choice span >> nth=0'),'Alle Staffeln')
  // The search belongs to the episodes. The other lists do not show it.
  await p.tap('.show-films')
  assert.ok(await p.isHidden('.find') && await p.isHidden('.sieve'))
  await p.tap('.show-episodes')
  assert.ok(await p.isVisible('.find') && await p.isVisible('.sieve'))
  await checkWidths(p)
  await p.close()
}

// The search knows series, arcs, movies and all episodes.
async function finder(browser) {
  const p = await open(browser,false,true)
  const query = async text => { await p.click('#search'); await p.fill('.finder input',text) }
  await query('die heimkehr')
  assert.match(await p.locator('.finder .results button').first().innerText(),/Naruto Shippuden · Folge 1\s+Die Heimkehr/)
  await p.keyboard.press('Enter')
  await p.waitForSelector('.scene')
  assert.match(p.url(),/#serie\/naruto$/)
  assert.equal(await p.getAttribute('.jump-target','data-n'),'1')
  await query('one piece 312')
  await p.keyboard.press('ArrowDown')
  await p.keyboard.press('Enter')
  await p.waitForSelector('.jump-target[data-n="312"]')
  assert.ok(await p.locator('.jump-target').evaluate(el=>el.getBoundingClientRect().top>0 && el.getBoundingClientRect().bottom<innerHeight))
  await query('romance dawn')
  assert.equal(await p.locator('.finder h3').first().innerText(),'Arcs')
  await p.fill('.finder input','xyzxyz')
  assert.equal(await p.innerText('.finder .results'),'Nichts gefunden.')
  await p.close()
}

// Movies say which arc they retell. Side stories need no rating, and their episodes can leave the list.
async function sideStories(browser) {
  const p = await open(browser,true,true), {targets} = p, film = '.grid [data-film="8"]'
  await p.tap('.kt-onepiece')
  await p.waitForSelector('.scene')
  await p.tap('.progress')
  await p.fill('#modal input','143')
  await p.tap('#modal .primary')
  // Whoever enters where they are is never asked for a rating. The arcs only offer it.
  assert.equal(await p.locator('#modal').evaluate(el=>el.open),false)
  assert.ok(await p.isHidden('.show-arcs span'))
  await p.tap('.show-arcs')
  assert.equal(await p.innerText('.extras h3'),'Extra (Filler-Arcs)')
  assert.equal(await p.locator('.arc-row').count(),59)
  assert.equal(await p.locator('.extras~.arc-row').count(),23)
  assert.equal(await p.locator('.extras~.arc-row button').count(),0)
  const extra = p.locator('.extras~.arc-row').first()
  assert.match(await extra.innerText(),/Warship Island/)
  assert.equal(await extra.locator('.arc-state').getAttribute('aria-label'),'Gesehen')
  assert.ok(await p.locator('.arc-rate').count()>5)
  await p.tap('.show-episodes')
  await seek(p,'312')
  const visited = targets.length
  assert.match(await p.innerText(film+' .film-info'),/Erzählt nach: Alabasta/)
  await p.tap(film+' .film-info')
  assert.match(await p.innerText(film+' .film-details'),/Folgen 92–130[\s\S]*Gekürzte Nacherzählung · kein vollständiger Folgenersatz/)
  await p.tap('[data-view="films"]')
  assert.equal(await p.getAttribute('.film-list [data-film="8"] .film-info','aria-expanded'),'true')
  await p.tap('.film-list [data-film="8"] .film-jump')
  assert.equal(await p.getAttribute('.jump-target','data-n'),'92')
  assert.equal(targets.length,visited)
  const cards = () => p.locator('.ep:not([hidden])').count(), all = await cards()
  await magnifier(p)
  await p.selectOption('.filler-mode select','hide')
  assert.ok(await cards()<all)
  assert.ok(await p.isHidden('.ep[data-n="54"]') && await p.isVisible('.ep[data-n="61"]'))
  await checkWidths(p)
  await p.selectOption('.episode-header select','5')
  assert.equal(await p.innerText('.no-match'),'Nur Filler, gerade ausgeblendet')
  await p.reload()
  await p.waitForSelector('.scene')
  assert.equal(await p.inputValue('.filler-mode select'),'hide')
  // A hidden episode is still there for whoever looks for it.
  await seek(p,'133')
  assert.ok(await p.isVisible('.jump-target[data-n="133"]'))
  await p.selectOption('.filler-mode select','show')
  assert.ok(await p.isVisible('.ep[data-n="54"]'))
  await p.close()
}

// The second shelf has books instead of tapes and chapters instead of episodes.
// A chapter comes out between two visits. It is on the list by itself and is announced once.
async function news(browser) {
  const p = await open(browser,true,true), slip = () => p.locator('.news-row>span:not(.news-cover)').allInnerTexts()
  const heard = () => p.waitForFunction(length => JSON.parse(localStorage['kassetto-news'] || '{}').bluelock===length,p.chapters)
  let list = [{no:372,date:'2026-12-23'}], volumes
  await p.context().route('https://raw.githubusercontent.com/**', route => route.fulfill({
    headers:{'access-control-allow-origin':'*'}, body:JSON.stringify({chapters:{bluelock:list},volumes}) }))
  const visit = async length => {
    await p.evaluate(() => localStorage.removeItem('kassetto-chapters'))
    await p.reload()
    p.chapters = length
    await heard()
  }
  // The very first visit had no answer. A new device is not told what was there before.
  assert.equal(await p.locator('.news').count(),0)
  await visit(380)
  assert.match((await slip()).join(),/^Blue Lock\s+Kapitel 372/)
  await checkWidths(p)
  await p.setViewportSize({width:390,height:844})
  await p.tap('.news-go')
  await p.waitForSelector('.jump-target')
  assert.equal(await p.getAttribute('.jump-target a','href'),'https://mangakatana.com/manga/blue-lock.22750/c372')
  await p.waitForSelector('.news',{state:'detached'})
  await visit(380)
  assert.equal(await p.locator('.news').count(),0)
  // Read elsewhere, and two more that are really new
  list = [...list,{no:373},{no:373.5,title:'Extra <b>'},{no:374}]
  await p.evaluate(() => {
    const shows = JSON.parse(localStorage['kassetto-v1'])
    Object.assign(shows.find(show => show.id==='bluelock'),{seen:{381:1},total:381})
    localStorage['kassetto-v1'] = JSON.stringify(shows)
  })
  await visit(383)
  assert.match((await slip()).join(),/2 neue Kapitel · 373.5–374/)
  await p.tap('.news .close')
  await p.waitForSelector('.news',{state:'detached'})
  await seek(p,'374')
  assert.equal(await p.getAttribute('.jump-target','data-n'),'383')
  await seek(p,'373,5')
  assert.match(await p.innerText('.jump-target'),/^373\.5\s+Extra <b>/)
  // The robot has found two more volumes with their covers. The chapters of the second one are
  // not known, so it only shows itself.
  assert.equal(await p.innerText('.volumes h3 span'),'41')
  volumes = {bluelock:{edition:'JP',chapters:books.bluelock.volumes.chapters+',363-371',covers:','.repeat(41)+'aaaaaaaaaaaa,bbbbbbbbbbbb',next:{no:44,date:'2099-04-01'}}}
  await visit(383)
  assert.equal(await p.innerText('.volumes h3 span'),'43')
  assert.equal(await p.locator('.volume').count(),45)
  assert.equal(await p.getAttribute('.volume[data-book="next"]','aria-label'),'Band 44, erscheint am 1. April 2099')
  assert.deepEqual(await p.locator('.volume').evaluateAll(all => all.slice(-4,-1).map(book => book.getAttribute('aria-label')+' '+book.dataset.cover)),
    ['Band 42, Kapitel 363–371, 0 von 9 gelesen aaaaaaaaaaaa','Band 43, Kapitel noch nicht belegt bbbbbbbbbbbb','Nach Band 42, Kapitel 372–374, 1 von 4 gelesen undefined'])
  await p.locator('.volume[data-book="43"]').click()
  assert.equal(await p.locator('.volume-line').count(),43)
  assert.match(await p.locator('.volume-line').last().innerText(),/^Nach Band 42/i)
  await checkWidths(p)
  await p.context().close()
}

// Between the years: the slip, the recap in its window, the souvenir on the board and the way
// from the best episode back into the series.
async function rewindYear(browser) {
  const p = await open(browser,false,true,'2026-12-24T18:00:00'), slip = p.locator('.news-souvenir'), at = page => page.getAttribute('.bar [aria-current]','aria-label')
  const step = async key => { await p.keyboard.press(key); await p.waitForTimeout(60) }
  const last = async () => { while (await p.isEnabled('.bar .next')) await step('ArrowRight') }
  const watch = page => page.evaluate(() => {
    const shows = JSON.parse(localStorage['kassetto-v1'] || '[]'), piece = shows.find(show => show.id==='onepiece') ?? shows[shows.push({id:'onepiece'})-1]
    const time = new Date(2026,11,22,20).getTime(), all = n => Object.fromEntries(Array.from({length:n},(_,i) => [i+1,time]))
    Object.assign(piece,{seen:all(120),ratings:{episodes:{30:8.1,35:9.7,36:9.1,40:7.4,41:6.2},arcs:{}}})
    localStorage['kassetto-v1'] = JSON.stringify(shows)
  })
  await watch(p)
  await p.goto(url+'#verlauf')
  await p.reload()
  await p.waitForSelector('.year-next')
  assert.match(await p.innerText('.years-row'),/^2026\s+noch 3 Tage$/)
  assert.equal(await slip.count(),0)
  await checkWidths(p)
  await p.setViewportSize({width:1440,height:940})

  await p.clock.setSystemTime(new Date('2026-12-28T18:00:00'))
  await p.goto(url+'#watchlist')
  await p.reload()
  await slip.waitFor()
  assert.match(await p.innerText('.news-row>span:not(.news-cover)'),/^Dein Jahr 2026\s+\d+\sStunden · 120\sFolgen$/)
  await p.click('.news-go')
  await p.waitForSelector('.stage[data-edition=videotape] .scene')
  // The page stays where it is, only the recap turns its pages.
  await p.mouse.move(700,500)
  await p.mouse.wheel(0,120)
  await p.waitForSelector('.bar li:nth-child(2) [aria-current]')
  // The pile of tapes counts up in the unit it ends in.
  await p.emulateMedia({reducedMotion:'no-preference'})
  await step('ArrowRight')
  assert.equal(await p.locator('.stack .pile path').last().isVisible(),false)
  await p.locator('.stack .pile path').last().waitFor()
  assert.match(await p.innerText('.stack .huge'),/^40\scm$/)
  await p.emulateMedia({reducedMotion:'reduce'})
  // A number with four digits ends before the light middle of the reel.
  await step('ArrowLeft')
  assert.ok(await p.locator('.time .huge').evaluate(el => {
    const range = document.createRange()
    el.style.cssText = '--wide:2.090;transform:none'
    el.textContent = '8.888'
    range.selectNodeContents(el)
    // The slant takes another tenth of the size.
    return range.getBoundingClientRect().right+parseFloat(getComputedStyle(el).fontSize)*.1<el.getRootNode().querySelector('.wheel .middle').getBoundingClientRect().left
  }))
  await last()
  const pages = await p.locator('.bar li').count()
  assert.ok(pages>=7)
  assert.equal(await p.locator('.scene').last().getAttribute('class').then(name => /end/.test(name)),true)
  await p.click('.stage [data-end=keep]')
  await p.waitForSelector('.year[data-year="2026"] svg')
  assert.equal(await p.evaluate(() => location.hash),'#verlauf')
  assert.equal(await p.locator('dialog[open]').count(),0)
  assert.match(await p.innerText('.year-next'),/^2027\s+ab 27. Dezember$/)

  // All fifteen can be looked at. The one you keep stands on the board from now on.
  await p.click('.year')
  await p.waitForSelector('.stage[data-edition=videotape] .scene')
  await last()
  await p.click('.stage [data-end=others]')
  assert.equal(await p.locator('.chooser button').count(),15)
  await p.click('.chooser [data-edition=capsules]')
  await p.waitForSelector('.stage[data-edition=capsules] .scene')
  await last()
  await p.click('.stage [data-end=keep]')
  await p.waitForSelector('.year svg [id^="sv-capsules"], .year svg[aria-label*="Kapsel"]',{state:'attached'})
  await p.reload()
  await p.waitForSelector('.year')
  await p.click('.year')
  await p.waitForSelector('.stage[data-edition=capsules] .scene')
  // The back button of the browser and Escape only close the recap.
  await p.goBack()
  await p.waitForSelector('.stage',{state:'detached'})
  assert.equal(await p.evaluate(() => location.hash),'#verlauf')
  await p.click('.year')
  await p.waitForSelector('.stage .scene')
  await step('Escape')
  await p.waitForSelector('.stage',{state:'detached'})
  // From the best episode straight to its place in the series
  await p.click('.year')
  await p.waitForSelector('.stage .scene')
  while (!await p.locator('.scene .key.open').count()) await step('ArrowRight')
  await p.locator('.scene .key.open').last().evaluate(button => button.click())
  await p.waitForSelector('.jump-target[data-n="35"]')
  assert.equal(await p.evaluate(() => location.hash),'#serie/onepiece')
  // Watched once, so the slip does not come back.
  await p.goto(url+'#watchlist')
  await p.reload()
  await p.waitForSelector('.shelf .kt-onepiece')
  await p.waitForTimeout(2500)
  assert.equal(await slip.count(),0)
  await p.context().close()

  // A series you added yourself has no titles and no pictures of its own. It lends the best
  // episode its name, and the picture is looked up.
  const own = await open(browser,false,true,'2026-12-28T18:00:00'), asked = []
  await own.context().route('https://graphql.anilist.co/**',route => {
    asked.push(route.request().postDataJSON().variables.name)
    return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{data:{Media:{title:{romaji:'Dandadan'},streamingEpisodes:[{title:'Episode 5 - Golden Ball',site:'Crunchyroll',thumbnail:'https://pictures.test/5.jpg'}]}}}})
  })
  await own.context().route('https://pictures.test/**',route => route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"/>'}))
  await own.evaluate(() => {
    const time = new Date(2026,11,22,20).getTime(), shows = JSON.parse(localStorage['kassetto-v1'] || '[]')
    shows.push({id:'s1',name:'Dandadan',total:12,source:{slug:'dandadan',seasons:[12]},seen:Object.fromEntries(Array.from({length:12},(_,i) => [i+1,time])),ratings:{episodes:{3:6.1,5:9.9,8:7.2,9:8.3},arcs:{}}})
    localStorage['kassetto-v1'] = JSON.stringify(shows)
  })
  await own.goto(url+'#verlauf')
  await own.reload()
  await own.click('.year')
  await own.waitForSelector('.stage .scene')
  while (!await own.locator('.scene .key.open').count()) { await own.keyboard.press('ArrowRight'); await own.waitForTimeout(60) }
  assert.equal(await own.textContent('.scene h2'),'Dandadan')
  await own.waitForSelector('.scene img[src="https://pictures.test/5.jpg"]',{state:'attached'})
  assert.deepEqual(asked,['Dandadan'])
  // A series that has no drawn cover yet must not stop an edition.
  assert.ok(await own.evaluate(() => window.coverArt('brand-new',1)===window.coverArt('custom',1)))
  await own.context().close()

  // On a tablet a swipe turns the page. A turned tablet stays on it.
  const tablet = await open(browser,true,true,'2026-12-28T18:00:00')
  await tablet.setViewportSize({width:834,height:1194})
  await watch(tablet)
  await tablet.goto(url+'#verlauf')
  await tablet.reload()
  await tablet.tap('.year')
  await tablet.waitForSelector('.stage .scene')
  await tablet.tap('.bar .next')
  await swipe(tablet,'.scene')
  assert.match(await at(tablet),/^3 /)
  await tablet.setViewportSize({width:1194,height:834})
  await tablet.waitForTimeout(400)
  assert.match(await at(tablet),/^3 /)
  assert.equal(await tablet.locator('.scene').count(),1)
  await tablet.context().close()
}

// The page with the song of the year. Every edition has one, right before its last page.
const yearly = '.scene.song', whole = yearly+' .overview'
const plays = (page, state) => page.waitForSelector(`${yearly}[data-state=${state}]`,{timeout:15000})
const position = page => page.getAttribute(whole,'aria-valuenow').then(Number)
async function leafTo(page, name) {
  while (!await page.locator('.scene.'+name).count()) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(60) }
}
async function yearPage(page, width, height) {
  await page.setViewportSize({width,height})
  await page.evaluate(() => {
    const shows = JSON.parse(localStorage['kassetto-v1'] || '[]'), time = new Date(2026,11,22,20).getTime()
    for (const [id,count,more] of [['onepiece',120],['monster',30],['bluelock',45,{media:'manga'}]]) {
      const show = shows.find(show => show.id===id) ?? shows[shows.push({id})-1]
      Object.assign(show,{seen:Object.fromEntries(Array.from({length:count},(_,i) => [i+1,time])),ratings:{episodes:{4:8.1,9:9.4,20:7.2,21:8.8},arcs:{}}},more)
    }
    localStorage['kassetto-v1'] = JSON.stringify(shows)
  })
  await page.goto(url+'#verlauf')
  await page.reload({timeout:20000})
  await page.click('.year')
  await page.waitForSelector('.stage .scene')
  await leafTo(page,'song')
  await plays(page,'start')
  await page.waitForSelector(yearly+' .big')
}

// It plays, you can pull its tape and play along, and the pages of the recap wait for it.
async function yearSong(browser) {
  const p = await open(browser,false,true,'2026-12-28T18:00:00'), loaded = []
  p.on('request',request => { if (/\.mp3$/.test(request.url())) loaded.push(request.url().match(/(\w+)\.mp3$/)[1]) })
  await yearPage(p,1000,660)
  assert.match(await p.innerText(yearly+' header'),/^Dein Jahr als Lied\s/i)
  await p.click(yearly+' .big')
  await plays(p,'play')
  // Only the instruments of your titles are needed. The portable page brings all of them with it.
  assert.deepEqual([...loaded].sort(),process.argv[2] ? [] : ['bluelock','monster','onepiece'])
  for (let i=0; i<80 && await position(p)<1; i++) await p.waitForTimeout(100)
  assert.ok(await position(p)>=1)
  await p.keyboard.press('Space')
  await plays(p,'pause')
  const stopped = await position(p)
  await p.waitForTimeout(700)
  assert.equal(await position(p),stopped)
  // On the overview the arrows go from title to title, your number one comes last.
  await p.focus(whole)
  for (const _ of [1,2,3]) await p.keyboard.press('ArrowRight')
  assert.match(await p.getAttribute(whole,'aria-valuetext'),/^One Piece, /)
  assert.equal(await p.innerText(yearly+' .counter').then(name => name.toLowerCase()),'one piece')
  // The sound of the recap is the sound of the song as well.
  await p.keyboard.press('Space')
  await plays(p,'play')
  await p.click('.bar .sound')
  await plays(p,'pause')
  await p.click(yearly+' .play')
  await plays(p,'play')
  assert.equal(await p.getAttribute('.bar .sound','aria-pressed'),'true')
  // Pulling the tape turns no page.
  const {width,height} = p.viewportSize(), before = await position(p)
  await p.keyboard.press('Space')
  await plays(p,'pause')
  await p.mouse.move(width/2,height*.62)
  await p.mouse.down()
  await p.mouse.move(width/2+140,height*.8,{steps:10})
  await plays(p,'hold')
  await p.mouse.up()
  await plays(p,'pause')
  assert.ok(await position(p)>=before)

  // Nobody loses the page in the middle of a round.
  await p.click(yearly+' .deck .join')
  await plays(p,'choose')
  assert.deepEqual(await p.locator(yearly+' .levels b').allInnerTexts(),['Leicht','Mittel','Schwer'])
  assert.match(await p.innerText(yearly+' .choose .ways'),/^Ab One Piece, /)
  await p.keyboard.press('Enter')
  await plays(p,'game')
  await p.keyboard.press('ArrowRight')
  await p.mouse.wheel(0,300)
  await p.waitForSelector('.bar',{state:'hidden'})
  assert.equal(await p.locator(yearly).count(),1)
  await p.keyboard.press('Escape')
  await plays(p,'rest')
  await p.click(yearly+' .rest .less >> nth=1')
  await plays(p,'choose')
  await p.keyboard.press('Escape')
  await plays(p,'pause')
  // The end of the song leads to the last page, and leaving it ends the sound.
  await p.keyboard.press('Space')
  await plays(p,'play')
  const box = await p.locator(whole).boundingBox(), right = box.x+box.width-2, middle = box.y+box.height/2
  await p.mouse.move(right-200,middle)
  await p.mouse.down()
  await p.mouse.move(right,middle,{steps:4})
  await p.mouse.up()
  await plays(p,'end')
  assert.match(await p.innerText(yearly+' .end'),/^Das war dein 2026\s/i)
  await p.click(yearly+' .next')
  await p.waitForSelector('.scene.end')
  assert.equal(await p.locator(yearly).count(),0)
  await p.context().close()

  // On a tablet you tap the tracks, and a turned tablet goes on playing.
  const tablet = await open(browser,true,true,'2026-12-28T18:00:00')
  await yearPage(tablet,834,1194)
  await tablet.tap(yearly+' .big')
  await plays(tablet,'play')
  await tablet.setViewportSize({width:1194,height:834})
  await tablet.waitForTimeout(400)
  assert.deepEqual([await tablet.locator(yearly).count(),await tablet.getAttribute(yearly,'data-state')],[1,'play'])
  await tablet.tap(yearly+' .deck .join')
  await plays(tablet,'choose')
  assert.match(await tablet.innerText(yearly+' .choose p'),/^Tipp, wenn der Ton im Rahmen liegt\./)
  await tablet.tap(yearly+' .levels [data-level=easy]')
  await plays(tablet,'game')
  await swipe(tablet,yearly+' .stage')
  // Right after a swipe Chromium takes a tap for the end of its momentum.
  await tablet.waitForTimeout(1200)
  assert.equal(await tablet.getAttribute(yearly,'data-state'),'game')
  await tablet.tap(yearly+' .halt')
  await plays(tablet,'rest')
  await tablet.tap(yearly+' .rest .less >> nth=1')
  await plays(tablet,'choose')
  await tablet.tap(yearly+' .choose .back')
  await plays(tablet,'pause')
  await tablet.tap('.bar .next')
  await tablet.waitForSelector('.scene.end')
  await tablet.context().close()
}

// All fifteen tapes. Even a very long name stays in its place and in one piece.
async function yearTapes(browser) {
  const p = await open(browser,false,true,'2026-12-28T18:00:00')
  await yearPage(p,1000,660)
  const names = readdirSync(join(__dirname,'../rewind')).filter(name => name.endsWith('.js') && readFileSync(join(__dirname,'../rewind',name),'utf8').includes('export default'))
  assert.equal(names.length,15)
  for (const edition of names.map(name => name.slice(0,-3))) {
    while (await p.isEnabled('.bar .next')) { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(40) }
    await p.click('.stage [data-end=others]')
    await p.click(`.chooser [data-edition=${edition}]`)
    await p.waitForSelector(`.stage[data-edition=${edition}] .scene`)
    await leafTo(p,'song')
    await p.waitForSelector(yearly+' .big')
    const {wide,room,words} = await p.locator(yearly+' .road').evaluate(host => {
      const {player} = host.parentNode.tape, box = player.counterBox
      box.textContent = 'Rechtschreibreformbefürworter'
      player.fit()
      return {wide:box.scrollWidth,room:box.clientWidth,words:host.parentNode.querySelector('header').innerText}
    })
    assert.ok(wide<=room,`${edition}: ${wide} of ${room}`)
    assert.ok(words.length>40,edition)
  }
  await p.context().close()
}

// The window of a song: its player, how far it is, and how to get there.
const player = 'dialog.soundtrack main', overview = player+' .overview'
const reach = (page, state) => page.waitForSelector(`${player}[data-state=${state}]`,{timeout:15000})
const time = page => page.getAttribute(overview,'aria-valuenow').then(Number)
const place = page => page.getAttribute(overview,'aria-valuetext')
const gone = page => page.waitForSelector('dialog.soundtrack',{state:'detached'})
async function listen(page) {
  await menu(page,'song')
  await reach(page,'start')
}
// Opens a series of which you have seen this many episodes.
async function watched(page, id, count, more = {}) {
  await page.evaluate(([id,count,more]) => {
    const shows = JSON.parse(localStorage['kassetto-v1'] || '[]'), show = shows.find(show => show.id===id) ?? shows[shows.push({id})-1]
    Object.assign(show,{seen:Object.fromEntries(Array.from({length:count},(_,i) => [i+1,1000+i]))},more)
    localStorage['kassetto-v1'] = JSON.stringify(shows)
    location.hash = 'serie/'+id
  },[id,count,more])
  // Without a graphics card the song keeps the computer busy, so everything here gets more time.
  await page.reload({timeout:20000})
  await page.waitForSelector('.series .scene',{timeout:20000})
}

// The song of a series: the way there, the first note, the open end, and the way back to the page.
async function soundtrack(browser) {
  const p = await open(browser,false,false), loaded = []
  // Without a check mark there is no song. The first one brings it.
  p.on('request',request => { if (request.url().includes('/soundtrack/')) loaded.push(request.url()) })
  await watched(p,'monster',0)
  assert.equal(await p.locator('.menu [data-act=song]:not([hidden])').count(),0)
  await p.click('.ep[data-n="1"] .mark')
  assert.equal(await p.locator('.menu [data-act=song]:not([hidden])').count(),1)
  await p.setViewportSize({width:1000,height:660})
  assert.deepEqual(loaded,[])
  await p.focus('.crumbs .more')
  await p.keyboard.press('Enter')
  await p.focus('.menu [data-act=song]')
  await p.keyboard.press('Enter')
  await reach(p,'start')
  assert.equal(await p.innerText('.panel h1'),'Spieluhr')
  assert.equal(await p.innerText('.panel p'),'Monster · 1 Folge')
  assert.equal(await p.locator('.panel .less').count(),0)
  // The space bar plays and pauses, whatever has the focus.
  await p.keyboard.press('Space')
  await reach(p,'play')
  await p.waitForFunction(() => Number(document.querySelector('dialog.soundtrack>div').shadowRoot.querySelector('.overview').ariaValueNow)>=2)
  await p.keyboard.press('Space')
  await reach(p,'pause')
  const stopped = await time(p)
  await p.waitForTimeout(1200)
  assert.equal(await time(p),stopped)
  await p.keyboard.press('Space')
  // It stops in the middle of a sentence, and you can try out how it might go on.
  await reach(p,'end')
  assert.equal(await p.innerText('.panel h2'),'Hier bist du')
  assert.equal(await p.innerText('.panel p'),'Folge 2 klingt so:')
  await p.click('.rate [data-score="10"]')
  await p.waitForSelector('.rate [data-score="10"][aria-pressed=true]')
  assert.equal(await p.locator('.rate [aria-pressed=true]').count(),1)
  await p.keyboard.press('Escape')
  await gone(p)
  assert.equal(await p.evaluate(() => location.hash+' '+document.activeElement.classList[0]),'#serie/monster more')
  // Trying out is no rating.
  assert.equal(await p.innerText('.ep[data-n="2"] .rate-ep'),'')
  // Two episodes later only the new notes are offered.
  for (const n of [2,3]) await p.click(`.ep[data-n="${n}"] .mark`)
  await listen(p)
  assert.equal(await p.innerText('.panel .less'),'Nur die 2 neuen Töne hören')
  await p.click('.panel .less')
  await reach(p,'play')
  await p.click('dialog.soundtrack .close')
  await gone(p)
  await p.context().close()
}

// A long song: from arc to arc with the arrow keys, by hand, with the wheel and on the overview.
async function longSong(browser) {
  const p = await open(browser,false,false)
  await p.setViewportSize({width:1000,height:660})
  await watched(p,'onepiece',300,{ratings:{episodes:{19:9.8,20:6},arcs:{}}})
  await listen(p)
  assert.equal(await p.innerText('.panel .less'),'Nur die letzten Folgen hören')
  await p.keyboard.press('ArrowRight')
  await reach(p,'play')
  await p.keyboard.press('Space')
  await reach(p,'pause')
  const box = await p.locator(overview).boundingBox()
  await p.mouse.click(box.x+2,box.y+box.height/2)
  assert.equal(await time(p)+await place(p),'0Anfang')
  for (const _ of [1,2]) await p.keyboard.press('ArrowRight')
  assert.equal(await place(p),'Orange Town, Folge 4')
  await p.keyboard.press('ArrowLeft')
  assert.equal(await place(p),'Romance Dawn, Folge 1')
  const {width,height} = p.viewportSize(), before = await time(p)
  await p.mouse.move(width/2,height*.6)
  await p.mouse.down()
  await p.mouse.move(width/2,height*.9,{steps:12})
  await reach(p,'hold')
  await p.mouse.up()
  await reach(p,'pause')
  const pulled = await time(p)
  assert.ok(pulled>before)
  // A song that was playing goes on as soon as you let go of the tape.
  await p.keyboard.press('Space')
  await reach(p,'play')
  await p.mouse.move(width/2,height*.6)
  await p.mouse.down()
  await p.mouse.move(width/2,height*.7,{steps:6})
  await reach(p,'hold')
  await p.mouse.up()
  await reach(p,'play')
  await p.keyboard.press('Space')
  await reach(p,'pause')
  await p.mouse.wheel(0,400)
  await p.waitForFunction(then => Number(document.querySelector('dialog.soundtrack>div').shadowRoot.querySelector('.overview').ariaValueNow)>then,pulled)
  // A click on the empty rest of the tape leads to the last note.
  await p.mouse.click(box.x+box.width-3,box.y+box.height/2)
  assert.match(await place(p),/Folge 300$/)
  // The back button of the browser closes the song, not the series.
  await p.goBack()
  await gone(p)
  assert.equal(await p.evaluate(() => location.hash),'#serie/onepiece')

  // A finished series has a last chord. The words follow the language of the page.
  await p.evaluate(() => localStorage.setItem('kassetto-language','en'))
  await watched(p,'fmab',64)
  await listen(p)
  assert.equal(await p.innerText('.panel h1'),'Clockwork')
  // Slide along the overview to its end.
  const strip = await p.locator(overview).boundingBox(), right = strip.x+strip.width-2, middle = strip.y+strip.height/2
  await p.mouse.move(right-300,middle)
  await p.mouse.down()
  await reach(p,'play')
  await p.mouse.move(right,middle,{steps:4})
  await p.mouse.up()
  await reach(p,'end')
  assert.equal(await p.innerText('.panel h2'),'The song is finished')
  assert.match(await p.innerText('.panel p'),/^All 64 episodes are in it\.$/)
  await p.click('.panel .less')
  await reach(p,'play')
  await p.waitForFunction(() => Number(document.querySelector('dialog.soundtrack>div').shadowRoot.querySelector('.overview').ariaValueNow)<9)
  await p.keyboard.press('Escape')
  await gone(p)
  await p.context().close()
}

// Playing along: the levels, a round with the keys and with your fingers, a rest, and the result.
const points = page => page.innerText(player+' .points b').then(text => Number(text.replace(/\D/g,'')))
async function playAlong(browser) {
  const p = await open(browser,false,false)
  await p.setViewportSize({width:1000,height:660})
  await watched(p,'ippo',5)
  await listen(p)
  await p.click('.panel .join')
  await reach(p,'choose')
  assert.equal(await p.innerText('.panel h2'),'Mitspielen')
  assert.match(await p.innerText('.panel p'),/^Drück, wenn der Ton im Rahmen liegt: D F J K/)
  assert.deepEqual(await p.locator('.levels b').allInnerTexts(),['Leicht','Mittel','Schwer'])
  assert.match(await p.innerText('.panel .ways'),/^Das ganze Lied, 0:\d\d/)
  // Escape goes back to the song, and from there back to the page.
  await p.keyboard.press('Escape')
  await reach(p,'start')
  await p.click('.panel .join')
  await p.keyboard.press('Enter')
  await reach(p,'game')
  // During a round there is one button in the corner, and it is not the one that closes everything.
  assert.deepEqual([await p.isVisible('.halt'),await p.isVisible('dialog.soundtrack .close')],[true,false])
  assert.equal(await p.locator('.caps kbd:visible').count(),4)
  // Pressing everything all the time hits the notes, however slow this computer is. Nobody waits
  // for an answer: what counts is when a key was pressed, not when the page finds out.
  const drum = async (page, press) => {
    const session = await page.context().newCDPSession(page), sent = []
    for (const until = Date.now()+15000; Date.now()<until && !await points(page);) for (let i=0; i<8; i++) {
      sent.push(...press((what,event) => session.send('Input.dispatch'+what+'Event',event)))
      await page.waitForTimeout(90)
    }
    await Promise.all(sent)
    assert.ok(await points(page)>0,'no note was hit')
  }
  await drum(p,send => [...'DFJK'].flatMap(key => ['rawKeyDown','keyUp'].map(type => send('Key',{type,code:'Key'+key,key:key.toLowerCase(),windowsVirtualKeyCode:key.charCodeAt(0)}))))
  await p.keyboard.press('Escape')
  await reach(p,'rest')
  const [stopped,earned] = [await time(p),await points(p)]
  await p.waitForSelector('dialog.soundtrack .close')
  await p.waitForTimeout(600)
  assert.equal(await time(p),stopped)
  // It goes on a little earlier, and what you have earned stays.
  await p.keyboard.press('Escape')
  await reach(p,'game')
  assert.ok(await points(p)>=earned)
  await p.click('.halt')
  await reach(p,'rest')
  await p.click('.panel .less >> nth=1')
  await reach(p,'choose')
  // A round without a single press ends as well, but it is nothing to remember.
  await p.click('.levels [data-level=medium]')
  await reach(p,'game')
  await reach(p,'score')
  assert.equal(await p.innerText('.panel h2'),'Das wird noch')
  assert.match(await p.innerText('.panel .sums'),/^0 %/)
  assert.deepEqual(await p.evaluate(() => { const {level,best} = JSON.parse(localStorage['kassetto-soundtrack']); return [level,best] }),['medium',undefined])
  await p.click('.panel .less')
  await reach(p,'start')
  await p.keyboard.press('Escape')
  await gone(p)

  // You may begin with any arc, and come back to the whole song.
  await watched(p,'onepiece',300,{ratings:{episodes:{19:9.8,20:6},arcs:{}}})
  await listen(p)
  await p.click('.panel .join')
  const whole = await p.innerText('.levels [data-level=easy]'), box = await p.locator(overview).boundingBox()
  await p.mouse.click(box.x+box.width*.3,box.y+box.height/2)
  await p.waitForSelector('.panel .whole')
  assert.match(await p.innerText('.panel .ways'),/^Ab /)
  assert.notEqual(await p.innerText('.levels [data-level=easy]'),whole)
  await p.click('.panel .whole')
  assert.equal(await p.innerText('.levels [data-level=easy]'),whole)
  await p.context().close()

  // On a tablet you tap the tracks, with two fingers if you like.
  const tablet = await open(browser,true,false)
  await tablet.setViewportSize({width:500,height:700})
  await watched(tablet,'bluelock',12,{media:'manga'})
  await listen(tablet)
  await tablet.tap('.panel .join')
  assert.match(await tablet.innerText('.panel p'),/^Tipp, wenn der Ton im Rahmen liegt\./)
  await tablet.tap('.levels [data-level=easy]')
  await reach(tablet,'game')
  assert.equal(await tablet.locator('.caps kbd:visible').count(),0)
  await drum(tablet,send => [[108,203],[297,392]].flatMap(pair => [send('Touch',{type:'touchStart',touchPoints:pair.map((x,id) => ({x,y:590,id}))}),send('Touch',{type:'touchEnd',touchPoints:[]})]))
  await tablet.tap('.halt')
  await reach(tablet,'rest')
  await tablet.tap('dialog.soundtrack .close')
  await gone(tablet)
  await tablet.context().close()
}

// Offline before the first time: the page says so. Without WebGL the picture itself stays.
async function songOffline(browser) {
  const plain = await open(browser,false,true)
  await watched(plain,'naruto',30)
  await plain.evaluate(() => {
    const real = window.fetch
    window.fetch = (address,...rest) => window.away?.test(address) ? Promise.reject(new TypeError('offline')) : real(address,...rest)
    window.away = /./
  })
  await menu(plain,'song')
  await plain.waitForSelector('#notice.show')
  assert.equal(await plain.innerText('#notice'),'Dafür brauchst du Internet')
  assert.equal(await plain.locator('dialog.soundtrack').count(),0)
  await plain.evaluate(() => { window.away = /mp3|audio/ })
  await listen(plain)
  await plain.click('.panel .big')
  await plain.waitForFunction(() => /braucht beim ersten Mal Internet/.test(document.querySelector('dialog.soundtrack>div').shadowRoot.querySelector('.panel p').textContent))
  await plain.evaluate(() => { window.away = null })
  await plain.click('.panel .big')
  await reach(plain,'play')
  assert.equal(await plain.locator(player+'.flat').count(),1)
  // Without the tape there is nothing to play along with.
  assert.equal(await plain.locator('.join:visible').count(),0)
  await plain.keyboard.press('Escape')
  await gone(plain)
  await plain.context().close()

  // On a tablet you pull the tape with your finger. A turned tablet stays in the song.
  const tablet = await open(browser,true,false)
  await tablet.setViewportSize({width:834,height:1194})
  await watched(tablet,'bluelock',90,{media:'manga'})
  await listen(tablet)
  assert.equal(await tablet.innerText('.panel p'),'Blue Lock · 90 Kapitel')
  await tablet.tap('.panel .big')
  await reach(tablet,'play')
  await tablet.tap('.deck .play')
  await reach(tablet,'pause')
  const session = await tablet.context().newCDPSession(tablet), start = await time(tablet)
  for (const [type,y] of [['touchStart',700],['touchMove',780],['touchMove',880],['touchMove',1000]]) await session.send('Input.dispatchTouchEvent',{type,touchPoints:[{x:417,y}]})
  await reach(tablet,'hold')
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await reach(tablet,'pause')
  assert.ok(await time(tablet)>start)
  await tablet.setViewportSize({width:1194,height:834})
  await tablet.waitForTimeout(300)
  assert.deepEqual(await tablet.locator(player+' .stage').evaluate(({clientWidth,clientHeight}) => [clientWidth,clientHeight]),[1194,834])
  assert.equal(await tablet.evaluate(() => document.documentElement.scrollWidth),1194)
  await tablet.tap('dialog.soundtrack .close')
  await gone(tablet)
  await tablet.context().close()
}

async function mangaShelf(browser) {
  const p = await open(browser,true,true), page = 'https://mangakatana.com/manga/blue-lock.22750/c'
  const stand = async number => { await menu(p,'progress'); await p.fill('#modal input',String(number)); await p.tap('#modal .primary') }
  assert.equal(await p.locator('.shelf .kt-book').count(),0)
  await p.tap('.shelves a[href="#manga"]')
  await p.waitForSelector('.shelf .kt-book')
  assert.equal(await p.locator('.shelf .kt-tape').count(),3)
  assert.equal(await p.locator('.shelf .kt-tape:not(.kt-book)').count(),0)
  assert.equal(await p.getAttribute('.shelves [aria-current]','href'),'#manga')
  assert.equal(await p.locator('nav [aria-current]').innerText(),'Watchlist')
  await checkWidths(p)
  await p.setViewportSize({width:390,height:844})
  await swipe(p,'.kt-bluelock')
  assert.equal(await p.getAttribute('.kt-bluelock','data-flipped'),'true')
  await p.tap('.kt-bluelock')
  await p.waitForSelector('.pages .ep')
  assert.match(await p.innerText('.next'),/Kapitel 1$/)
  // Far into the story already: enter it once, and nobody asks for a rating.
  await stand(212)
  assert.equal(await p.locator('#modal').evaluate(el=>el.open),false)
  assert.ok(await p.isHidden('.show-arcs span'))
  assert.match(await p.innerText('.next'),/Kapitel 213$/)
  assert.equal(await p.getAttribute('.next','href'),page+'213')
  assert.equal(await p.innerText('.numbers'),'215 / 379 Kapitel')
  assert.match(await p.innerText('#notice'),/^Dein Stand: Kapitel 212/)
  await checkWidths(p)
  await p.setViewportSize({width:390,height:844})
  // Some chapters lie between two numbers.
  await seek(p,'58,5')
  assert.equal(await p.getAttribute('.jump-target','data-n'),'59')
  assert.equal(await p.getAttribute('.jump-target a','href'),page+'58.5')
  await seek(p,'dream')
  const dream = p.locator('.ep:not([hidden])').first()
  assert.equal(await dream.getAttribute('data-n'),'1')
  assert.match(await dream.innerText(),/Dream$/)
  await p.tap('.find')
  await onward(p)
  await p.tap('.ep[data-n="216"] .mark')
  assert.match(await p.innerText('.ep[data-n="216"] .date-stamp'),/GELESEN\s+\d\d\.\d\d\.\d\d/i)
  assert.match(await p.innerText('.next'),/Kapitel 214$/)
  // The printed volumes: the ribbon hangs out of the one you are at, and a tap leaves only its
  // chapters in the list. No picture comes from outside here, so every book wears our own cover.
  assert.equal(await p.locator('.volume.here').getAttribute('aria-label'),'Band 25, Kapitel 213–221, 1 von 9 gelesen')
  assert.equal(await p.locator('.volume .ribbon').count(),1)
  assert.equal(await p.innerText('.volume-line[data-group="25"]').then(text => text.replace(/\s+/g,' ').toLowerCase()),'band 25 kapitel 213–221 1 / 9')
  await p.waitForSelector('.volume.here .tome-figure')
  await p.tap('.volume.here')
  assert.equal(await p.locator('.ep:not([hidden])').count(),9)
  assert.equal(await p.getAttribute('.volume.here','aria-pressed'),'true')
  await p.tap('.volume-line [data-part="all"]')
  assert.equal(await p.locator('.volume-line').count(),42)
  await p.tap('.volumes-all')
  assert.equal(await p.locator('.volumes-row').evaluate(row => row.scrollWidth<=row.clientWidth),true)
  await checkWidths(p)
  await p.setViewportSize({width:390,height:844})
  await p.tap('.volumes-all')
  // A new chapter is out. It joins the list, and you can take it back.
  await magnifier(p)
  await p.selectOption('.episode-header select','rest')
  assert.equal(await p.innerText('.add-chapter'),'Kapitel 372')
  await p.tap('.add-chapter')
  await p.waitForSelector('.jump-target[data-n="380"]')
  assert.equal(await p.getAttribute('.jump-target a','href'),page+'372')
  assert.equal(await p.innerText('.numbers'),'216 / 380 Kapitel')
  await p.tap('#notice button')
  await p.waitForFunction(()=>/379/.test(document.querySelector('.numbers').textContent))
  // Further than the list knows. It is still there after a reload.
  await stand(374)
  assert.equal(await p.innerText('.numbers'),'382 / 382 Kapitel')
  await p.reload()
  await p.waitForSelector('.pages .ep')
  assert.equal(await p.innerText('.numbers'),'382 / 382 Kapitel')
  await p.tap('.crumbs a')
  await p.waitForSelector('.shelf .kt-book')
  assert.match(await p.innerText('.kt-bluelock .kt-front'),/Alles gelesen\s+Kapitel 374/i)
  // The anime shelf did not move.
  await p.tap('.shelves a[href="#watchlist"]')
  await p.waitForSelector('.shelf .kt-onepiece')
  assert.equal(await p.locator('.shelf .kt-tape').count(),6)
  await p.tap('#search')
  await p.fill('.finder input','overgeared 100')
  await p.keyboard.press('Enter')
  await p.waitForSelector('.jump-target')
  assert.equal(await p.getAttribute('.jump-target a','href'),'https://mangakatana.com/manga/overgeared-team-argo.24404/c100')
  await p.close()
}

// Both shelves stand back to back. While they turn nothing may jump, neither at the beginning nor
// at the end, the page keeps its size, and nothing stays behind.
async function turningShelf(browser) {
  const p = await open(browser,true)
  await p.emulateMedia({reducedMotion:'no-preference'})
  const turn = to => p.evaluate(to => new Promise(done => {
    const places = root => [...root.querySelectorAll('.kt-front')].map(el => el.getBoundingClientRect()).filter(({top}) => top<innerHeight).map(({left,top,right,bottom}) => [left,top,right,bottom])
    const size = () => [document.documentElement.scrollWidth,document.documentElement.scrollHeight]
    const before = places(document.querySelector('.shelf'))
    location.hash = to
    const start = async () => {
      const ghosts = [...document.querySelectorAll('.outgoing')]
      if (!ghosts.length) return requestAnimationFrame(start)
      const moving = document.getAnimations()
      for (const animation of moving) animation.pause()
      const go = time => { for (const animation of moving) animation.currentTime = time }
      go(0)
      const first = ghosts.flatMap(places), sizes = [size()]
      go(700)
      sizes.push(size())
      go(1e5)
      const last = places(document.querySelector('.shelf'))
      for (const animation of moving) animation.finish()
      while (document.querySelector('.ritual,.outgoing')) await new Promise(requestAnimationFrame)
      sizes.push(size())
      const now = [...document.querySelectorAll('.shelf .kt-tape')]
      done({before,first,last,after:places(document.querySelector('.shelf')),sizes,left:document.getAnimations().length,above:now.filter(tape => tape.style.zIndex).length,books:now.filter(tape => tape.classList.contains('kt-book')).length})
    }
    start()
  }),to)
  const near = (a,b) => a.length===b.length && a.flat().every((value,i) => Math.abs(value-b.flat()[i])<1)
  for (const [to,books] of [['#manga',3],['#watchlist',0]]) {
    const {before,first,last,after,sizes,left,above,books:found} = await turn(to)
    assert.ok(near(before,first),`${to} begins with a jump: ${JSON.stringify([before,first])}`)
    assert.ok(near(last,after),`${to} ends with a jump: ${JSON.stringify([last,after])}`)
    assert.deepEqual(sizes.slice(0,2),[sizes[2],sizes[2]],'the page changes its size while the shelf turns')
    assert.deepEqual([left,above,found],[0,0,books])
  }
  // A tap ends it. What you hit there does not open, the tab above does work.
  await p.tap('.shelves a[href="#manga"]')
  await p.waitForSelector('.outgoing',{state:'attached'})
  await p.touchscreen.tap(130,420)
  await p.waitForSelector('.outgoing',{state:'detached'})
  assert.equal(new URL(p.url()).hash,'#manga')
  await p.tap('.shelves a[href="#watchlist"]')
  await p.waitForSelector('.outgoing',{state:'attached'})
  await p.tap('.shelves a[href="#manga"]')
  await p.waitForSelector('.shelf .kt-book')
  await p.waitForSelector('.outgoing',{state:'detached'})
  assert.equal(await p.locator('.shelf .kt-tape').count(),3)
  await p.close()
}

// With motion the book opens on the desk. The stamp is a model with a picture of its own: it
// has to hit its place on the card, nothing may cover the header, and nothing stays behind.
async function lendingLibrary(browser) {
  const p = await open(browser,true)
  await p.emulateMedia({reducedMotion:'no-preference'})
  await p.tap('.shelves a[href="#manga"]')
  await p.waitForSelector('.shelf .kt-book')
  for (const [button,mark,far] of [['.kt-overgeared','.fresh'],['.crumbs a','.kt-return'],['.kt-bluelock','.fresh'],['.crumbs a','.kt-return',true]]) {
    // From far down in the list no page turns. The card has to be there all the same.
    if (far) await p.evaluate(()=>scrollTo(0,2600))
    const found = await p.evaluate(([button,mark]) => new Promise(done => {
      document.querySelector(button).click()
      const start = () => {
        const print = document.querySelector('.ritual '+mark), stamp = document.querySelector('.ritual .stamper')
        // Everything stands still until the first picture of the page is there.
        if (!print || !stamp || !stamp.getAnimations().some(({playState}) => playState==='running')) return requestAnimationFrame(start)
        const moving = document.getAnimations(), header = document.querySelector('header').getBoundingClientRect().bottom
        for (const animation of moving) animation.pause()
        const go = time => { for (const animation of moving) animation.currentTime = time }
        // The print waits for the stamp.
        const hit = Math.max(...[print,...print.children].flatMap(el => el.getAnimations()).map(a => a.effect.getComputedTiming().endTime))
        let top = Infinity
        for (let time=0; time<hit; time+=40) {
          go(time)
          for (const page of document.querySelectorAll('.ritual :is(.kt-front,.kt-leaf)')) top = Math.min(top,page.getBoundingClientRect().top)
        }
        go(hit)
        // The page below comes later, all of it.
        const early = mark==='.fresh' ? [...document.querySelectorAll('.crumbs,.chapters>:not(.grid),.grid>*')].filter(el => {
          const {top,height} = el.getBoundingClientRect()
          return height && top<innerHeight && getComputedStyle(el).opacity!=='0'
        }).map(el => el.className) : []
        // The stamp is only drawn from the moment when it comes. Its picture can only be read right
        // after that: later in the same frame.
        setTimeout(() => requestAnimationFrame(() => {
          const paper = document.createElement('canvas').getContext('2d'), {width,height} = stamp
          Object.assign(paper.canvas,{width,height})
          paper.drawImage(stamp,0,0)
          const {data} = paper.getImageData(0,0,width,height), box = stamp.getBoundingClientRect(), aim = print.getBoundingClientRect()
          let left = width, right = 0, low = 0
          for (let i=3; i<data.length; i+=4) if (data[i]===255) {
            const x = (i>>2)%width
            left = Math.min(left,x); right = Math.max(right,x); low = Math.floor(i/4/width)
          }
          const scale = box.width/width, found = {free:top-header, across:box.left+(left+right)/2*scale-(aim.left+aim.right)/2,
            wide:(right-left)*scale, below:box.top+low*scale-(aim.top+aim.bottom)/2, early, late:0}
          // When its time is over the clock of the stamp stands still, and nothing may be drawn any more.
          const gl = stamp.getContext('webgl2'), drawArrays = gl.drawArrays
          for (const animation of moving) animation.currentTime = animation.effect.getComputedTiming().endTime
          gl.drawArrays = (...rest) => { found.late++; return drawArrays.apply(gl,rest) }
          setTimeout(() => {
            delete gl.drawArrays
            for (const animation of moving) animation.play()
            done(found)
          },100)
        }),hit)
      }
      start()
    }),[button,mark])
    assert.ok(found.free>=0,'the book touches the header: '+JSON.stringify(found))
    // Its foot stands around the middle of the print. You see the near edge a little below.
    assert.equal(found.late,0,'the stamp is still drawn after it left')
    assert.deepEqual(found.early,[],'a part of the page does not wait for the book')
    assert.ok(found.wide>60 && Math.abs(found.across/found.wide)<.1 && Math.abs(found.below/found.wide-.22)<.05,'the stamp misses its place: '+JSON.stringify(found))
    await p.waitForFunction(()=>!document.querySelector('.ritual'))
  }
  await p.waitForSelector('.shelf .kt-book')
  await p.close()
}

// Everything on the picture of a manga stands up, one part after the other, and the paper
// picture of the book does not lie above it. A tap ends all of it, but it must not hit a
// button that was not there yet. The numbers never count on another page.
async function popUpBook(browser) {
  const p = await open(browser,true), parts = ['h1','.prop','.meter-text','.next']
  const motion = reducedMotion => p.emulateMedia({reducedMotion})
  const done = async () => {
    await p.waitForFunction(()=>!document.querySelector('.ritual'))
    // The last number is written together with the next picture.
    await p.evaluate(()=>new Promise(go => requestAnimationFrame(()=>requestAnimationFrame(go))))
  }
  const back = async () => {
    await motion('reduce')
    await p.tap('.crumbs a')
    await p.waitForSelector('.shelf .kt-book')
    await motion('no-preference')
  }
  await p.tap('.shelves a[href="#manga"]')
  await p.tap('.kt-pickmeup')
  await p.tap('.progress')
  await p.fill('#modal input','120')
  await p.tap('#modal .primary')
  const numbers = await p.innerText('.numbers')
  assert.match(numbers,/^120 /)
  await back()
  const seen = await p.evaluate(parts => new Promise(done => {
    document.querySelector('.kt-pickmeup').click()
    const start = async () => {
      const paper = document.querySelector('.ritual .flying'), at = name => document.querySelector('.scene '+name)
      if (!paper) return requestAnimationFrame(start)
      const moving = document.getAnimations(), pause = ms => new Promise(go => setTimeout(go,ms))
      for (const animation of moving) animation.pause()
      const go = time => { for (const animation of moving) animation.currentTime = time }
      const hidden = el => getComputedStyle(el).visibility==='hidden'
      const end = Math.max(...moving.map(animation => animation.effect.getComputedTiming().endTime)), first = {}, covered = []
      for (let time=0; time<=end; time+=20) {
        go(time)
        for (const name of parts) if (!hidden(at(name))) {
          first[name] ??= time
          if (time-first[name]>=240 && !hidden(paper) && !covered.includes(name)) covered.push(name)
        }
      }
      // What has once arrived at its end does not begin again.
      go(0)
      // How much of the object has a strong colour. Its picture can only be read in the
      // frame in which it was drawn.
      const colourful = async time => {
        await pause(120)
        go(time)
        await new Promise(requestAnimationFrame)
        const canvas = at('.prop canvas'), copy = document.createElement('canvas').getContext('2d'), {width,height} = canvas
        Object.assign(copy.canvas,{width,height})
        copy.drawImage(canvas,0,0)
        const {data} = copy.getImageData(0,0,width,height)
        let all = 0, strong = 0
        for (let i=0; i<data.length; i+=4) if (data[i+3]===255) {
          all++
          if (Math.max(data[i],data[i+1],data[i+2])-Math.min(data[i],data[i+1],data[i+2])>80) strong++
        }
        return all ? strong/all : -1
      }
      const ink = await colourful(first['.prop']+440), half = parseInt(at('.numbers').textContent), colour = await colourful(end-10)
      for (const animation of moving) animation.finish()
      done({first,covered,ink,colour,half})
    }
    start()
  }),parts)
  const order = parts.map(name => seen.first[name])
  assert.ok(order.every((time,i) => !i || time>order[i-1]),'the parts do not come one after the other: '+JSON.stringify(seen))
  assert.deepEqual(seen.covered,[],'the paper picture covers what stands up')
  assert.ok(seen.ink>=0 && seen.ink<.02 && seen.colour>.3,'the figure of paper does not get its colours: '+JSON.stringify(seen))
  assert.ok(seen.half<120,'the numbers do not count: '+seen.half)
  await done()
  assert.equal(await p.innerText('.numbers'),numbers)
  for (const name of parts) assert.ok(await p.isVisible('.scene '+name))
  await back()
  // A tap on the place where a button is going to be
  const tap = await p.evaluate(() => new Promise(done => {
    document.querySelector('.kt-pickmeup').click()
    const from = performance.now()
    setTimeout(() => {
      const next = document.querySelector('.next'), visible = () => getComputedStyle(next).visibility==='visible', early = visible()
      document.querySelector('.scene').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))
      const opened = next.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))
      done({early,late:visible(),opened,time:performance.now()-from})
    },2600)
  }))
  assert.ok(!tap.early && tap.late,'the tap does not end the ritual: '+JSON.stringify(tap))
  assert.ok(!tap.opened || tap.time>3200,'the tap opens a chapter nobody saw: '+JSON.stringify(tap))
  await done()
  assert.equal(await p.innerText('.numbers'),numbers)
  await back()
  // Straight on to the next manga while the numbers still count
  await p.tap('.kt-pickmeup')
  await p.waitForFunction(()=>document.querySelector('.ritual') && parseInt(document.querySelector('.numbers')?.textContent)>0 && getComputedStyle(document.querySelector('.next')).visibility==='visible')
  await p.evaluate(()=>{ location.hash = '#serie/bluelock' })
  await p.waitForSelector('.scene .logo[alt="Blue Lock"]')
  await done()
  assert.equal(await p.innerText('.numbers'),'0 / 379 Kapitel')
  // On the way back the object lies down as well. It needs an ordinary picture for that:
  // Safari loses the one in 3D as soon as it moves to another place in the page.
  const drawn = await p.evaluate(() => new Promise(done => {
    location.hash = '#manga'
    const look = () => {
      const canvas = document.querySelector('.ritual .prop canvas')
      if (!canvas) return requestAnimationFrame(look)
      const data = canvas.getContext('2d')?.getImageData(0,0,canvas.width,canvas.height).data ?? []
      done(data.some((value,i) => i%4===3 && value===255))
    }
    look()
  }))
  assert.ok(drawn,'the object is gone on the way back')
  await done()
  await p.close()
}

// Five episodes in one go are a marathon, and 45 quiet minutes later its receipt is printed.
// Marking many at once is none, and neither is catching up on a list.
async function marathon(browser) {
  const p = await open(browser,true,true,'2026-12-20T17:00'), minutes = n => p.clock.fastForward(n*60000)
  const read = key => p.evaluate(key => JSON.parse(localStorage.getItem(key)),key)
  const printed = () => p.waitForSelector('.slip',{timeout:20000})
  const watch = async list => { for (const n of list) { await minutes(24); await p.tap(`.ep[data-n="${n}"] .mark`) } }
  await p.tap('.kt-onepiece')
  await p.waitForSelector('.scene')
  await p.tap('.progress')
  await p.fill('#modal input','99')
  await p.tap('#modal .primary')
  if (await p.isVisible('.later')) await p.tap('.later')
  assert.equal(await read('kassetto-marathon'),null)
  await onward(p)
  for (const n of [100,101,102,103,104]) await p.tap(`.ep[data-n="${n}"] .mark`)
  assert.equal(await p.locator('.onair').count(),0)
  await minutes(60)
  assert.equal(await read('kassetto-receipts'),null)
  await watch([105,106,107,108])
  assert.equal(await p.locator('.onair').count(),0)
  await watch([109])
  assert.match(await p.innerText('#notice'),/^Folge 109 · Marathon: 5 Folgen/)
  assert.equal(await p.locator('.onair').count(),1)
  await p.tap('#notice button')
  assert.equal(await p.locator('.onair').count(),0)
  await p.tap('.ep[data-n="109"] .mark')
  assert.equal(await p.locator('.onair').count(),1)
  await p.tap('.progress')
  await p.fill('#modal input','108')
  await p.tap('#modal .primary')
  assert.equal(await p.locator('.onair').count(),0)
  await p.tap('.ep[data-n="109"] .mark')
  assert.equal(await p.locator('.onair').count(),1)
  await minutes(44)
  assert.equal(await read('kassetto-receipts'),null)
  await minutes(2)
  await printed()
  assert.equal(await p.locator('.onair').count(),0)
  assert.match(await p.innerText('.slip .bon'),/One Piece[\s\S]*Folgen\s+5\s+Laufzeit\s+ca\. 2 Std\.[\s\S]*109 \/ 1\.180/i)
  await p.tap('.slip-open')
  assert.equal(await p.innerText('#modal-heading'),'Marathon-Bon')
  await p.tap('.close')
  // The next one ends while the page is closed.
  await minutes(60)
  await watch([110,111,112,113,114,115])
  await p.goto('about:blank')
  await minutes(600)
  await p.goto(url+'#verlauf')
  await printed()
  await checkWidths(p)
  await p.setViewportSize({width:390,height:844})
  await p.tap('.slip-close')
  assert.equal(await p.locator('.slip').count(),0)
  // The reading night is still missing. Its paper is empty and only says what it takes.
  assert.deepEqual(await p.locator('.stub strong').allInnerTexts(),['6 Folgen','5 Folgen','10 Kapitel'])
  assert.equal(await p.innerText('.stub.empty b'),'Lesenacht')
  await p.tap('.stub[data-bon]')
  assert.equal(await p.locator('#modal .bon ul:not(.bon-rest) li').count(),6)
  await p.tap('.toss')
  assert.equal(await p.locator('.stub[data-bon]').count(),1)
  await p.tap('#notice button')
  assert.equal(await p.locator('.stub[data-bon]').count(),2)
  await p.reload()
  await p.waitForSelector('.stub[data-bon]')
  await p.waitForTimeout(1600)
  assert.equal(await p.locator('.slip').count(),0)
  await p.close()
}

// A series page wears the colours of its tape. Your own design warns before it gets unreadable.
async function colours(browser) {
  const p = await open(browser,false,true)
  const plain = await accent(p)
  await p.click('.kt-onepiece')
  await p.waitForSelector('.scene')
  assert.notEqual(await accent(p),plain)
  await p.click('#gear')
  await p.click('#tint')
  assert.equal(await accent(p),plain)
  await p.click('.themes [data-theme="own"]')
  const pick = (i,color) => p.locator('.mixer input[type=color]').nth(i).evaluate((el,color)=>{ el.value = color; el.oninput() },color)
  await pick(0,'#ffffff')
  await pick(1,'#ffee00')
  assert.ok(await p.locator('.readability.low').count())
  const value = async () => Number((await p.innerText('.readability strong')).replace(',','.'))
  assert.ok(await value()<6)
  await p.click('.fix')
  assert.ok(await value()>=6)
  await p.click('.mixer .save')
  const own = await accent(p)
  await p.reload()
  await p.waitForSelector('.scene')
  assert.equal(await p.getAttribute('html','data-theme'),'own')
  assert.equal(await p.textContent('#design'),'Eigenes')
  assert.equal(await accent(p),own)
  await p.close()
}

// The member card, its stickers and one of the hidden surprises
async function memberCard(browser) {
  const p = await open(browser,true,true)
  await p.tap('nav a[href="#verlauf"]')
  await p.tap('.blank .tv')
  await p.waitForSelector('.night')
  await p.keyboard.press('Enter')
  await p.waitForSelector('.night',{state:'detached'})
  assert.equal(await p.locator('#pocket').isVisible(),false)
  // The card is in the pocket of both shelves and goes back to the one it came from.
  await p.tap('nav a[href="#watchlist"]')
  await p.tap('.shelves a[href="#manga"]')
  await p.tap('#pocket')
  await p.waitForSelector('.member .card')
  assert.equal(await p.locator('#pocket').isVisible(),false)
  assert.equal(await p.innerText('.crumbs a'),'Manga-Regal')
  await p.tap('.crumbs a')
  await p.waitForSelector('.shelf .kt-book')
  await p.tap('#pocket')
  await p.waitForSelector('.member .card')
  await checkWidths(p)
  await p.setViewportSize({width:390,height:844})
  const [stickers,eggs] = ['.album h2 span','.eggs h2 span']
  assert.match(await p.innerText(stickers),/^0 /)
  assert.match(await p.innerText(eggs),/^1 /)
  await p.tap('.rename')
  await p.fill('[name=member]','Kim Beispiel')
  await p.tap('#modal .primary')
  assert.equal(await p.textContent('.member .name'),'KIM BEISPIEL')
  await p.tap('.member .card')
  assert.equal(await p.getAttribute('.member .card','data-flipped'),'true')
  // The stickers only say what they are when you ask them.
  await p.tap('.album-page button >> nth=1')
  assert.equal(await p.innerText('#notice'),'Schau 100 Folgen · 0 / 100')
  await p.tap('.album-page button >> nth=6')
  assert.equal(await p.innerText('#notice'),'Perfekt: Vergib eine 10,0')
  await p.tap('[data-egg="betamax"]')
  assert.match(await p.innerText('.egg-note'),/Rivalen/)
  await p.tap('#search')
  await p.fill('.finder input','Beta-Max')
  await p.keyboard.press('Enter')
  await p.waitForFunction(()=>/^2 /.test(document.querySelector('.eggs h2 span').textContent))
  await p.tap('nav a[href="#watchlist"]')
  await p.waitForSelector('.shelf')
  assert.equal(await p.textContent('#pocket .name'),'KIM BEISPIEL')
  await p.tap('.kt-monster')
  await p.tap('.ep[data-n="1"] .mark')
  await p.tap('nav a[href="#watchlist"]')
  await p.tap('#pocket')
  assert.ok(Number.parseInt(await p.innerText(stickers))>0)
  await p.reload()
  await p.waitForSelector('.member .card')
  assert.equal(await p.textContent('.member .name'),'KIM BEISPIEL')
  assert.match(await p.innerText(eggs),/^2 /)
  await p.close()
}

// The figure on a banner moves in front of its background and comes back to rest.
async function bannerDepth(browser) {
  const p = await open(browser,false)
  await p.emulateMedia({reducedMotion:'no-preference'})
  await p.evaluate(()=>{ location.hash = 'serie/ippo' })
  await p.waitForFunction(()=>document.querySelectorAll('.scene .plane.figure').length===2)
  const settled = await p.evaluate(()=>[...document.querySelectorAll('.scene .plane img')].every(picture => picture.complete && picture.naturalWidth>1000))
  assert.ok(settled)
  const box = await p.locator('.scene').boundingBox()
  await p.mouse.move(box.x+30,box.y+box.height/2)
  // Three planes: the background goes one way, both figures the other way, the nearest most.
  const planes = test => p.waitForFunction(test => {
    const [ground,far,near] = [...document.querySelectorAll('.scene .plane')].map(el => parseFloat(el.style.translate) || 0)
    return test==='apart' ? ground*near<-20 && Math.abs(near)>Math.abs(far) && far*near>0 : !ground && !far && !near
  },test)
  await planes('apart')
  await p.mouse.move(box.x+30,Math.max(1,box.y-60))
  await planes('rest')
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.evaluate(()=>{ location.hash = 'serie/monster' })
  await p.waitForSelector('.kt-onepiece,.scene h1')
  assert.equal(await p.locator('.scene .plane').count(),1)
  await p.close()
}

// A new figure stands in the cabinet as soon as you look. It carries a sign until you tap it.
async function cabinet(browser) {
  const p = await open(browser,true), count = () => p.innerText('.cabinet h2 span')
  await p.emulateMedia({reducedMotion:'no-preference'})
  await p.waitForSelector('#pocket.fresh')
  // The card flies to its page. When it has landed, nothing of the small one is left.
  await p.tap('#pocket')
  assert.equal(await count(),'1 / 81')
  await p.waitForSelector('.pocket-flight',{state:'detached'})
  assert.equal(await p.locator('.member .card .card-body>*').count(),2)
  assert.equal(await p.locator('.figurine[data-key]').count(),1)
  assert.equal(await p.innerText('.figurine .new'),'Neu')
  // A tap ends what is moving at the moment, then the object takes the place of the picture.
  await p.tap('.figurine[data-key]')
  await p.waitForSelector('.figure-room')
  await p.tap('.room-stage')
  await p.waitForSelector('.figure-room:not([data-flat])')
  assert.match(await p.innerText('.room-words'),/Figur 1 von 81/)
  await p.tap('.room-home')
  await p.waitForSelector('.figure-room',{state:'detached'})
  assert.equal(await p.locator('.figurine .new').count(),0)
  // A figure comes out again when you tap it. Without movement it is simply there.
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.reload()
  await p.tap('.figurine[data-key]')
  await p.waitForSelector('.figure-room:not([data-flat]) .room-home')
  await p.keyboard.press('Escape')
  await p.waitForSelector('.figure-room',{state:'detached'})
  // The back button of the browser only leaves the room.
  await p.tap('.figurine[data-key]')
  await p.waitForSelector('.figure-room')
  await p.goBack()
  await p.waitForSelector('.figure-room',{state:'detached'})
  assert.equal(await p.locator('.member .card').count(),1)
  // The first check mark of the day brings the next one.
  await p.evaluate(()=>{ location.hash = 'watchlist' })
  await p.waitForSelector('#pocket:not(.fresh)')
  await p.evaluate(()=>{ location.hash = 'serie/monster' })
  await p.tap('.ep[data-n="1"] .mark')
  await p.evaluate(()=>{ location.hash = 'watchlist' })
  await p.waitForSelector('#pocket.fresh')
  await p.close()
}

// The instant photo under the member card. The pictures of the episodes are blank here, so a
// drawing of our own takes their place.
async function quiz(browser) {
  const p = await open(browser,true), photo = readFileSync(join(__dirname,'../assets/bluelock.webp'))
  const site = answer => p.route(/^https:.*(jpe?g|png|webp|tmp)/i,answer)
  const asked = () => p.waitForFunction(() => document.querySelectorAll('.quiz-answer:not([aria-disabled])').length===4)
  // Only the lower edge looks out from under the card.
  const pull = () => p.tap('.card-stand .instant b')
  const back = () => p.waitForFunction(() => !document.querySelector('.quiz-room,.instant.away'))
  const card = async () => {
    await p.evaluate(() => { location.hash = 'ausweis' })
    await p.waitForSelector('.member .card')
  }
  await site(route => route.request().resourceType()==='image' ? route.fulfill({contentType:'image/webp',body:photo}) : route.abort())
  // Before the fourth episode there is nothing under the card.
  await card()
  assert.equal(await p.locator('.instant').count(),0)
  await watched(p,'monster',6)
  await card()
  assert.match(await p.innerText('.instant'),/Welche Folge war das\?/i)
  await checkWidths(p)
  // Everything is visible on every screen, and nothing lies on something else.
  await p.setViewportSize({width:390,height:844})
  await pull()
  await asked()
  await p.locator('.quiz-answer').first().tap()
  const boxes = () => p.evaluate(() => ['.quiz-photo','.quiz-answers','.quiz-then','.quiz-close'].map(name => {
    const {left,top,right,bottom} = document.querySelector(name).getBoundingClientRect()
    return [left,top,right,bottom]
  }))
  for (const [width,height] of [[320,568],[390,844],[844,390],[820,1180],[1024,600],[1440,900]]) {
    await p.setViewportSize({width,height})
    const list = await boxes()
    for (const [i,[left,top,right,bottom]] of list.entries()) {
      assert.ok(left>=0 && top>=0 && right<=width && bottom<=height,`${width}x${height} cuts part ${i}`)
      for (const [x,y,end,low] of list.slice(i+1)) assert.ok(right<=x || end<=left || bottom<=y || low<=top,`${width}x${height} part ${i} is covered`)
    }
  }
  await p.setViewportSize({width:390,height:844})
  // One row is right. The photo says which episode it was, and that is where the button leads.
  const right = p.locator('.quiz-answer[data-result=right]'), number = async () => (await right.locator('small').innerText()).match(/\d+$/)[0]
  assert.equal(await right.count(),1)
  assert.match(await p.innerText('.quiz-room .instant b'),new RegExp(`^(Richtig, |Das war )Folge ${await number()}$`,'i'))
  const seen = [await number()]
  await p.tap('.quiz-next')
  await asked()
  await p.locator('.quiz-answer').nth(2).tap()
  seen.push(await number())
  assert.notEqual(seen[0],seen[1])
  await p.tap('.quiz-visit')
  await p.waitForSelector('.series .scene')
  await p.waitForFunction(n => {
    const {top,bottom} = document.querySelector(`.ep[data-n="${n}"]`).getBoundingClientRect()
    return top>=0 && bottom<=innerHeight
  },seen[1])
  assert.equal(await p.locator('.quiz-room').count(),0)
  // With motion the photo slides out from under the card and back again. Nothing stays behind.
  await p.emulateMedia({reducedMotion:'no-preference'})
  await card()
  await pull()
  await asked()
  await p.tap('.quiz-close')
  await back()
  await pull()
  await p.waitForSelector('.quiz-room')
  await p.keyboard.press('Escape')
  await back()
  assert.equal(await p.evaluate(() => document.activeElement.className),'instant')
  // The back button of the browser only leaves the room. The next time it leads to the page before.
  await pull()
  await asked()
  await p.goBack()
  await back()
  assert.equal(await p.locator('.member .card').count(),1)
  await p.goBack()
  await p.waitForSelector('.series .scene')
  // Without a connection the photo goes back and says why. A reload forgets the pictures so far.
  await site(route => route.abort())
  await p.reload()
  await card()
  await pull()
  await p.waitForSelector('#notice.show')
  assert.match(await p.innerText('#notice'),/kein Bild/)
  await back()
  await p.close()
}

// The map of a series. The back button of the browser only folds it up, and a place leads to its
// episodes.
async function foldedMap(browser) {
  const p = await open(browser,true)
  const unfold = async () => {
    await p.tap('.map-button')
    await p.waitForSelector('.map-view .map-place',{timeout:20000})
  }
  await watched(p,'monster',20)
  await p.tap('.show-arcs')
  await unfold()
  await p.goBack()
  await p.waitForSelector('.map-view',{state:'detached'})
  assert.equal(new URL(p.url()).hash,'#serie/monster')
  await unfold()
  await p.locator('.map-place').first().dispatchEvent('click')
  const first = (await p.innerText('.map-card')).match(/Folgen? (\d+)/)[1]
  await p.tap('.map-go')
  await p.waitForSelector('.map-view',{state:'detached'})
  await p.waitForFunction(first => {
    const {top,bottom} = document.querySelector(`.ep[data-n="${first}"]`)?.getBoundingClientRect() ?? {}
    return top>=0 && bottom<=innerHeight
  },first)
  await p.close()
}

// Stop reading here if you want to be surprised. See AGENTS.md.
async function surprise(browser) {
  const evening = '2027-02-10T21:30:00', begin = new Date(evening).getTime()-9*864e5
  const parts = ['onepiece','naruto','bleach','ippo','monster','fmab','bluelock','pickmeup','overgeared'].map(kind=>'part-'+kind)
  const p = await open(browser,true,false,evening)
  const steps = () => p.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('kassetto-lost'))))
  const reached = step => p.waitForFunction(step=>JSON.parse(localStorage.getItem('kassetto-lost'))[step],step)
  const later = async (...list) => {
    await p.evaluate(([list,begin])=>{
      localStorage.setItem('kassetto-lost',JSON.stringify(Object.fromEntries(['start','name',...list].map((id,i)=>[id,begin+i*6e4]))))
      location.hash = '#watchlist'
    },[list,begin])
    await p.reload()
    await p.waitForSelector('.pocket-file')
  }
  const file = async () => {
    await p.tap('.pocket-file')
    await p.waitForSelector('.lost-room .lost-letter')
  }
  // Nothing on the page tells you about it.
  assert.equal(await p.locator('.pocket-file').count(),0)
  assert.equal(await p.locator('style').filter({hasText:'.lost-room'}).count(),0)
  await p.tap('#search')
  await p.fill('.finder input','RETÄPS RÜF')
  await p.locator('.results button').first().tap()
  await p.waitForFunction(()=>/^für später$/i.test(document.querySelector('.finder input').value))
  await p.locator('.results button').first().tap()
  await p.waitForSelector('.lost-room .lost-letter')
  assert.equal(await p.locator('.lost-part').count(),0)
  await p.goBack()
  await p.waitForSelector('.lost-room',{state:'detached'})
  assert.equal(await p.locator('.pocket-file').count(),1)
  // One of the maps
  await p.evaluate(()=>{ location.hash = '#serie/onepiece' })
  await p.tap('.show-arcs')
  await p.tap('.map-button')
  await p.waitForSelector('.lost-visitor',{timeout:20000})
  await p.tap('.lost-visitor')
  await reached('part-onepiece')
  await p.waitForSelector('.lost-catch',{state:'detached'})
  await p.goBack()
  await p.waitForSelector('.map-view',{state:'detached'})
  await later(...parts)
  await file()
  assert.equal(await p.locator('.lost-part').count(),12)
  assert.equal(await p.evaluate(()=>document.querySelector('.lost-room').scrollWidth),390)
  await p.focus('.lost-letter')
  await p.keyboard.press('ArrowRight')
  await reached('fold')
  await p.tap('.lost-close')
  await p.evaluate(()=>{ location.hash = '#ausweis' })
  await p.waitForSelector('.member .card')
  await p.evaluate(()=>document.querySelector('.member .card').spin(1))
  await p.waitForFunction(()=>document.querySelector('.member .card').dataset.flipped==='true')
  const code = await p.locator('.card .code rect').first().boundingBox()
  await p.touchscreen.tap(code.x+code.width/2,code.y+code.height/2)
  await p.waitForSelector('dialog[open] .lost-bon')
  assert.ok((await steps()).includes('code'))
  // A few days later
  await later(...parts,'fold','code')
  await p.tap('.shelves a[href="#manga"]')
  await p.tap('.lost-lying button')
  await p.waitForSelector('.lost-room .lost-album')
  assert.ok((await steps()).includes('gap'))
  await p.tap('.lost-close')
  await p.waitForSelector('.lost-room',{state:'detached'})
  await p.tap('.shelves a[href="#watchlist"]')
  await p.tap('.shelf .kt-naruto')
  await p.waitForSelector('.lost-recording')
  await reached('tape-naruto')
  await p.waitForSelector('.lost-recording',{state:'detached'})
  await watched(p,'naruto',12)
  await later(...parts,'fold','code','gap',...parts.slice(0,6).map(part=>part.replace('part','tape')))
  await file()
  const sides = await p.$$eval('.lost-frame',list=>list.map(frame=>!!frame.querySelector('.lost-turned')))
  assert.equal(sides.length,6)
  await p.tap('.lost-close')
  await p.waitForSelector('.lost-room',{state:'detached'})
  assert.equal(await p.locator('.lost-hall').count(),0)
  await p.evaluate(sides=>document.querySelectorAll('.shelf .kt-tape').forEach((tape,i)=>{ if (sides[i]) tape.spin(1) }),sides)
  await p.waitForSelector('.lost-hall .lost-stand')
  assert.equal(await p.locator('.kt-lost').count(),1)
  await p.tap('.lost-stand .kt-tape')
  await p.waitForSelector('.lost-receive .found')
  await p.waitForSelector('.lost-hall',{state:'detached'})
  assert.deepEqual((await steps()).slice(-2),['door','end'])
  assert.equal(await p.locator('.shelf .kt-tape').count(),7)
  // It can be seen again, now with all its movements.
  await p.emulateMedia({reducedMotion:'no-preference'})
  await p.tap('.shelf .kt-lost')
  await p.waitForSelector('.lost-when.there',{timeout:20000})
  assert.ok((await p.evaluate(()=>document.querySelector('.lost-hall canvas').width))>0)
  await p.goBack()
  await p.waitForSelector('.lost-hall',{state:'detached'})
  await p.waitForSelector('.lost-door',{state:'detached'})
  assert.equal(await p.locator('.shelf .kt-tape').count(),7)
  await p.close()
}

async function syncDevices(browser) {
  let sha = 0, content
  const connect = async touch => {
    const page = await open(browser,touch,true)
    await page.context().route('https://api.github.com/**', route => {
      const request = route.request()
      const headers = {'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
      const reply = (status,data) => route.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(data)})
      if (request.method()==='OPTIONS') return reply(200,{})
      if (request.headers().authorization!=='Bearer good') return reply(401,{})
      if (!request.url().includes('/contents/')) return reply(200,{private:true})
      if (request.method()==='PUT') {
        const put = request.postDataJSON()
        if ((put.sha || '0')!==String(sha)) return reply(409,{})
        content = put.content; sha++
        return reply(200,{})
      }
      return content ? reply(200,{sha:String(sha),content}) : reply(404,{})
    })
    await page.click('#gear')
    await page.click('#sync')
    await page.fill('[name=token]','bad')
    await page.click('#modal form .primary')
    await page.waitForFunction(()=>document.querySelector('.sync-error').textContent)
    await page.fill('[name=token]','good')
    await page.click('#modal form .primary')
    await page.waitForFunction(()=>/Alles aktuell/.test(document.querySelector('.sync-status')?.textContent))
    await page.click('.close')
    return page
  }
  const now = async page => {
    await page.click('#gear')
    await page.click('#sync')
    await page.click('.sync-now')
    await page.waitForFunction(()=>/Alles aktuell/.test(document.querySelector('.sync-status').textContent))
    await page.click('.close')
  }
  const a = await connect(false)
  await a.click('.kt-monster')
  await a.click('.ep[data-n="1"] .mark')
  const stored = (page,key) => page.evaluate(key => localStorage.getItem(key),key)
  const time = Date.UTC(2026,11,20,18), bon = JSON.stringify({[time]:{start:time-144e4,end:time+576e4,seconds:7200,
    shows:[{id:'monster',name:'Monster',episodes:[1,2,3,4,5],ratings:{2:8.5},arcs:{},count:5,total:74}]}})
  await a.evaluate(bon => localStorage.setItem('kassetto-receipts',bon),bon)
  await now(a)
  const b = await connect(true)
  // Receipts come along, but checkmarks of another device are no marathon on this one.
  assert.equal(await stored(b,'kassetto-receipts'),bon)
  assert.equal(await stored(b,'kassetto-marathon'),null)
  await b.click('.kt-monster')
  assert.match(await b.innerText('.numbers'),/^1 /)
  await b.click('.ep[data-n="2"] .mark')
  await b.click('.ep[data-n="1"] .mark')
  await b.click('a[href="#verlauf"]')
  await b.click('.stub[data-bon]')
  await b.click('.toss')
  await now(b)
  await now(a)
  assert.equal(await stored(a,'kassetto-receipts'),'{}')
  await a.waitForFunction(()=>document.querySelector('.ep[data-n="2"] .mark').getAttribute('aria-pressed')==='true')
  assert.equal(await a.getAttribute('.ep[data-n="1"] .mark','aria-pressed'),'false')
  await a.reload()
  await a.waitForSelector('.scene')
  assert.match(await a.innerText('.numbers'),/^1 /)
  await a.waitForFunction(()=>document.querySelector('#sync').dataset.state==='ok')
  await a.click('#gear')
  await a.click('#sync')
  await a.click('.sync-off')
  assert.equal(await a.evaluate(()=>localStorage.getItem('kassetto-sync')),null)
  await a.close(); await b.close()
}

;(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader']})
  // Every part has pages of its own, so three of them can run at the same time.
  // PART=touch,colours runs only these.
  const wanted = process.env.PART?.split(',')
  const parts = [desktop,mangaShelf,turningShelf,lendingLibrary,popUpBook,news,rewindYear,yearSong,yearTapes,soundtrack,longSong,playAlong,songOffline,syncDevices,marathon,sideStories,tidyPage,memberCard,quiz,cabinet,foldedMap,surprise,bannerDepth,touch,colours,finder]
    .filter(part => !wanted || wanted.includes(part.name))
  // A part that fails says so, and the others go on.
  const failed = [], report = part => error => { console.error('Failed:',part.name,error); failed.push(part.name) }
  const worker = async () => { for (let part; part = parts.shift();) await part(browser).catch(report(part)) }
  try {
    await Promise.all([worker(),worker(),worker()])
    assert.deepEqual([errors,failed],[[],[]])
    console.log('Browser checks passed for',url)
  } finally { await browser.close() }
})().catch(error=>{console.error(error);process.exitCode=1})
