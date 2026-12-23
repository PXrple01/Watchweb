// Kassetto offline and at once. Every file is served from this device as soon as it was
// loaded one time, so opening the page waits for nothing.
//
// "npm run build" fills in this list: every file of the page and a fingerprint of its
// content. A changed list is a new version. It only loads the files that changed.
const files = {
  'app.js':'862320cf1c',
  'assets/barlow.woff2':'11eec8b016',
  'assets/bleach-logo.png':'045069920f',
  'assets/bleach.webp':'42748778af',
  'assets/bleach2.webp':'e3b84cc095',
  'assets/bleach3.webp':'8751dbed3c',
  'assets/city.webp':'ce23d124ef',
  'assets/fmab-logo.png':'06a88206bb',
  'assets/fmab.webp':'c7e584db32',
  'assets/fmab2.webp':'f630efaca8',
  'assets/fmab3.webp':'ff4dd5cce9',
  'assets/icons.svg':'acab3c5bc0',
  'assets/ippo-logo.png':'b2b51a3783',
  'assets/ippo.webp':'dca108a334',
  'assets/ippo2.webp':'f8dafd3707',
  'assets/ippo3.webp':'db255604f2',
  'assets/leaf.webp':'22ed367be6',
  'assets/manrope.woff2':'0513ee16e0',
  'assets/monster-logo.png':'79ff879682',
  'assets/monster.webp':'4b84584c3b',
  'assets/monster2.webp':'7b201f1927',
  'assets/monster3.webp':'b48776e4da',
  'assets/mountain.webp':'16d41b39fe',
  'assets/naruto-logo.png':'d8ae6540e1',
  'assets/naruto.webp':'22ea92e24b',
  'assets/night.webp':'9d2fc777f7',
  'assets/onepiece-logo.webp':'a050e2315f',
  'assets/onepiece.webp':'a708b37672',
  'assets/sea.webp':'f1d98add0a',
  'assets/sword.webp':'6024133ae6',
  'assets/tape.svg':'0b5fa378f9',
  'assets/train.webp':'249fa58f31',
  'badges.js':'4aa2df4e1e',
  'card.js':'6f549cb82d',
  'colors.js':'45797d317c',
  'data/aniworld.json':'466691cfd0',
  'data/bleach.json':'5aad0cc34b',
  'data/fmab.json':'35dee02576',
  'data/guides.json':'a717ad163d',
  'data/ippo.json':'2eba1220f5',
  'data/monster.json':'ea253b6ca1',
  'data/naruto.json':'2e2182ce65',
  'data/onepiece.json':'868e973ad0',
  'data/stickers.json':'322a86a73a',
  'episodes.js':'75d90de034',
  'films.js':'d2902c7743',
  'finds.js':'f80bebc992',
  'icons/apple-180.png':'bca2902e4d',
  'icons/icon-192.png':'8dfa7d7ac8',
  'icons/icon-512.png':'34c410aabc',
  'icons/icon.svg':'b7af5ef813',
  'icons/maskable-512.png':'0fdb4f6e39',
  'index.html':'a85af9ae4a',
  'manifest.webmanifest':'f3b5c8a721',
  'marathon.js':'4005f99dd1',
  'motion.js':'6be5499bf4',
  'osd.js':'a58aeb88b1',
  'particles.js':'23cafb44ae',
  'props/badge.png':'85ba930756',
  'props/bell.png':'cc4442e28f',
  'props/book.png':'c29ab89258',
  'props/casebag.png':'22eecca1a7',
  'props/circle.png':'212ba7342a',
  'props/compass.png':'dce988f773',
  'props/decoration.js':'bf442be347',
  'props/geometry.js':'188fbfd524',
  'props/glove.png':'d849d8d4d5',
  'props/hat.png':'c320e58664',
  'props/headband.png':'f9b5c30cfc',
  'props/index.js':'af4adc0e5a',
  'props/journal.png':'4c89b48daf',
  'props/materials.js':'958f818df1',
  'props/models.js':'f471fea82a',
  'props/motion.js':'ea28b3f761',
  'props/naruto.png':'7663c5eb66',
  'props/onepiece.png':'3d53944480',
  'props/phone.png':'bb73da6a48',
  'props/prints.js':'e6fbb45749',
  'props/ramen.png':'81179bcf42',
  'props/studies.js':'be417d959a',
  'props/tape.png':'8db89986d3',
  'props/timer.png':'2e9799491f',
  'props/watch.png':'2fcdd2e752',
  'props/zangetsu.png':'df5005a63d',
  'ratings.js':'268b69588f',
  'receipt.js':'67dfb55fb5',
  'recorder.js':'178e1de27c',
  'search.js':'d0e9f14550',
  'secrets.js':'0b7dbe1233',
  'sound.js':'690bd22670',
  'stickers.js':'2a215c57f4',
  'style.css':'d4b2038974',
  'sync.js':'00a44c4d48',
  'theme.js':'e06b8ab0fe',
  'tracker.js':'e3a045ce2a',
  'ui.js':'16723ecb29',
  'vhs/automail.webp':'24592953c6',
  'vhs/belt.webp':'1dedd6f3fc',
  'vhs/bleach-kana.svg':'fc3301dad7',
  'vhs/boat.webp':'2e5f3cace3',
  'vhs/book.webp':'7f0d3872a7',
  'vhs/butterfly.webp':'d4733c3171',
  'vhs/flag.webp':'bd44d42c59',
  'vhs/flamel.webp':'dd6d5c29d1',
  'vhs/fmab-kana.svg':'9c772cdb65',
  'vhs/fuji.webp':'76a2815cac',
  'vhs/gloss.webp':'2a83d0d6f3',
  'vhs/glove.webp':'58f1b12f6f',
  'vhs/grain.webp':'0dd88474c1',
  'vhs/ground-dark.webp':'495280a412',
  'vhs/ground.webp':'53a781236a',
  'vhs/headband.webp':'fcab12b90c',
  'vhs/hollow.webp':'f806bf7f0f',
  'vhs/ippo-kana.svg':'c6829ba9f3',
  'vhs/kunai.webp':'a2feb9321e',
  'vhs/mansion.webp':'b24f177d5e',
  'vhs/mixtape.webp':'3f61a4f55a',
  'vhs/monster-kana.svg':'f10f9a737e',
  'vhs/naruto-kana.svg':'7aab3099f2',
  'vhs/neon.webp':'2859b8ea83',
  'vhs/onepiece-kana.svg':'80aa6ef294',
  'vhs/ramen.webp':'6048615e01',
  'vhs/ship.webp':'fdd68a7769',
  'vhs/stethoscope.webp':'cf0d1c08b8',
  'vhs/straw-hat.webp':'f85449473a',
  'vhs/vhs.css':'7acbc625c7',
  'vhs/vhs.js':'cb1c6e92cd',
  'vhs/watch.webp':'b78387cec7',
  'vhs/zangetsu.webp':'f5bac483f6'
}
const name = 'kassetto-app-2'
const print = path => path+'?'+files[path]
// Large pictures wait for their first use.
const later = /^(assets\/(?!.*-logo).+\.webp|props\/.+\.png)$/

const hex = buffer => [...new Uint8Array(buffer)].map(byte=>byte.toString(16).padStart(2,'0')).join('')

// GitHub can deliver an older copy for some minutes after an update. The fingerprint tells
// them apart, and an address with the fingerprint always leads to the new file.
async function load(path) {
  let response, body
  for (const address of [path,print(path)]) {
    response = await fetch(address)
    if (!response.ok) continue
    body = await response.arrayBuffer()
    const right = hex(await crypto.subtle.digest('SHA-256',body)).startsWith(files[path])
    response = new Response(body,{headers:{'content-type':response.headers.get('content-type')}})
    if (right) {
      await (await caches.open(name)).put(print(path),response.clone())
      return {response,right}
    }
  }
  return {response,right:false}
}

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(name)
  await Promise.all(Object.keys(files).filter(path=>!later.test(path)).map(async path => {
    if (await cache.match(print(path))) return
    if (!(await load(path)).right) throw new Error('Not the expected file: '+path)
  }))
  // Everything is here. Take over, so that any reload shows the new version.
  self.skipWaiting()
})()))
self.addEventListener('activate', event => event.waitUntil((async () => {
  // Other projects can share this origin. Only remove our own old copies.
  for (const key of await caches.keys()) if (key.startsWith('kassetto-app-') && key!==name) await caches.delete(key)
  const cache = await caches.open(name), current = new Set(Object.keys(files).map(path=>new URL(print(path),registration.scope).href))
  for (const request of await cache.keys()) if (!current.has(request.url)) await cache.delete(request)
  await self.clients.claim()
})()))

self.addEventListener('fetch', event => {
  const {request} = event, url = new URL(request.url)
  url.search = url.hash = ''
  // GitHub sync, episode images and AniWorld never pass through this cache.
  if (request.method!=='GET' || !url.href.startsWith(registration.scope)) return
  const path = url.href.slice(registration.scope.length) || 'index.html'
  if (!Object.hasOwn(files,path)) return
  event.respondWith((async () => await (await caches.open(name)).match(print(path)) || (await load(path)).response)())
})
