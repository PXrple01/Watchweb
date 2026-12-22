// Kassetto offline. Fresh files win, the saved copy steps in without a connection.
const name = 'kassetto-app-1'
const shell = [
  './','style.css','app.js','ui.js','tracker.js','ratings.js','sync.js','search.js','motion.js','recorder.js','sound.js','stickers.js','colors.js','theme.js',
  'finds.js','secrets.js','particles.js','osd.js','badges.js','card.js','manifest.webmanifest','icons/icon-192.png',
  'assets/barlow.ttf','assets/bleach-logo.png','assets/fmab-logo.png','assets/icons.svg','assets/ippo-logo.png',
  'assets/manrope.ttf','assets/monster-logo.png','assets/naruto-logo.png','assets/onepiece-logo.webp',
  'assets/tape.svg','data/aniworld.json','data/bleach.json','data/fmab.json','data/guides.json','data/ippo.json',
  'data/monster.json','data/naruto.json','data/onepiece.json','data/stickers.json','props/decoration.js','props/geometry.js',
  'props/index.js','props/materials.js','props/models.js','props/motion.js','props/prints.js','props/studies.js',
  'vhs/automail.svg','vhs/belt.svg','vhs/bleach-kana.svg','vhs/boat.svg','vhs/book.svg','vhs/butterfly.svg',
  'vhs/flag.svg','vhs/flamel.svg','vhs/fmab-kana.svg','vhs/fuji.svg','vhs/glove.svg','vhs/headband.svg',
  'vhs/hollow.svg','vhs/ippo-kana.svg','vhs/kunai.svg','vhs/mansion.svg','vhs/mixtape.svg','vhs/monster-kana.svg',
  'vhs/naruto-kana.svg','vhs/neon.svg','vhs/onepiece-kana.svg','vhs/ramen.svg','vhs/ship.svg','vhs/stethoscope.svg',
  'vhs/stock.svg','vhs/straw-hat.svg','vhs/vhs.css','vhs/vhs.js','vhs/watch.svg','vhs/zangetsu.svg'
]
self.addEventListener('install', event => {
  self.skipWaiting()
  event.waitUntil(caches.open(name).then(cache => cache.addAll(shell.map(path=>new Request(path,{cache:'no-cache'})))))
})
self.addEventListener('activate', event => event.waitUntil((async () => {
  // Other projects can share this origin. Only remove our own old copies.
  for (const key of await caches.keys()) if (key.startsWith('kassetto-app-') && key!==name) await caches.delete(key)
  await self.clients.claim()
})()))

self.addEventListener('fetch', event => {
  const {request} = event
  const url = new URL(request.url)
  // GitHub sync, episode images and AniWorld never pass through this cache.
  if (request.method!=='GET' || !url.href.startsWith(self.registration.scope)) return
  url.search = url.hash = ''
  const key = url.href
  const load = fetch(request.url,{cache:'no-cache'}).then(async response => {
    if (response.ok) await (await caches.open(name)).put(key,response.clone())
    return response
  })
  const saved = async () => (await caches.open(name)).match(key)
  event.waitUntil(load.catch(()=>{}))
  event.respondWith((async () => {
    // Artwork rarely changes. Show it at once and refresh it for the next visit.
    if (/\.(webp|png|ttf)$/.test(url.pathname)) return await saved() || load
    const slow = new Promise(done => setTimeout(done,4000))
    const response = await Promise.race([load.catch(()=>{}),slow])
    return response || await saved() || load
  })())
})
