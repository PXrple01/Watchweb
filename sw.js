// Kassetto offline and at once. Every file is served from this device as soon as it was
// loaded one time, so opening the page waits for nothing.
//
// "npm run build" fills in this list: every file of the page and a fingerprint of its
// content. A changed list is a new version. It only loads the files that changed.
const files = {
  'app.js':'24a1ced591',
  'assets/barlow.woff2':'11eec8b016',
  'assets/bleach-logo.png':'045069920f',
  'assets/bleach.webp':'42748778af',
  'assets/bleach2.webp':'e3b84cc095',
  'assets/bleach3.webp':'8751dbed3c',
  'assets/bluelock-logo.svg':'186779af02',
  'assets/bluelock.webp':'626ddb3258',
  'assets/bluelock2.webp':'8d8b63cb14',
  'assets/bluelock3.webp':'47dce4c52a',
  'assets/city.webp':'ce23d124ef',
  'assets/fmab-logo.png':'06a88206bb',
  'assets/fmab.webp':'c7e584db32',
  'assets/fmab2.webp':'f630efaca8',
  'assets/fmab3.webp':'ff4dd5cce9',
  'assets/icons.svg':'915880e62b',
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
  'assets/overgeared-logo.svg':'4d4e365bc0',
  'assets/overgeared.webp':'e4f5b8f346',
  'assets/overgeared2.webp':'8b2a7661c0',
  'assets/overgeared3.webp':'1587a018d8',
  'assets/pickmeup-logo.svg':'0829fc4ca8',
  'assets/pickmeup.webp':'64c150a408',
  'assets/pickmeup2.webp':'d1f999f560',
  'assets/pickmeup3.webp':'892a7a66bb',
  'assets/sea.webp':'f1d98add0a',
  'assets/sword.webp':'6024133ae6',
  'assets/tape.svg':'0b5fa378f9',
  'assets/train.webp':'249fa58f31',
  'badges.js':'325b90e3a0',
  'banners.js':'a9ed8e9e11',
  'books/ball.webp':'728dd01a35',
  'books/bluelock-kana.svg':'e6a48d6558',
  'books/books.css':'e45abe0d68',
  'books/books.js':'db546a00ad',
  'books/boots.webp':'de6d651c50',
  'books/campfire.webp':'36fd443623',
  'books/capsule.webp':'ce42cee348',
  'books/forge.webp':'1fde031c53',
  'books/headset.webp':'511aa2504e',
  'books/helmet.webp':'a68a2db639',
  'books/overgeared-kana.svg':'4499c4114a',
  'books/padlock.webp':'910b3f17f4',
  'books/page.svg':'35836a4239',
  'books/pickmeup-kana.svg':'f3024f0abd',
  'books/tower.webp':'213a17028e',
  'card.js':'a95905d4be',
  'chapters.js':'a61e8c1219',
  'colors.js':'45797d317c',
  'data/aniworld.json':'466691cfd0',
  'data/bleach.json':'5aad0cc34b',
  'data/fmab.json':'35dee02576',
  'data/guides.json':'259a33d2c0',
  'data/ippo.json':'2eba1220f5',
  'data/manga.json':'6b72fd9ac4',
  'data/monster.json':'ea253b6ca1',
  'data/naruto.json':'2e2182ce65',
  'data/onepiece.json':'868e973ad0',
  'data/stickers.json':'d2a7ebcfe3',
  'episodes.js':'75d90de034',
  'films.js':'d2902c7743',
  'finds.js':'7daaf00bd2',
  'icons/apple-180.png':'bca2902e4d',
  'icons/icon-192.png':'8dfa7d7ac8',
  'icons/icon-512.png':'34c410aabc',
  'icons/icon.svg':'b7af5ef813',
  'icons/maskable-512.png':'0fdb4f6e39',
  'index.html':'89999c6e58',
  'manga.js':'76c87ebbde',
  'manifest.webmanifest':'f3b5c8a721',
  'marathon.js':'4005f99dd1',
  'motion.js':'57e162f062',
  'news.js':'b297c2f619',
  'osd.js':'54004dbf88',
  'particles.js':'23cafb44ae',
  'popup.js':'7e27d6eb61',
  'props/anvil.png':'c7c13dc59a',
  'props/badge.png':'85ba930756',
  'props/bell.png':'cc4442e28f',
  'props/board.png':'8dc920dd37',
  'props/book.png':'c29ab89258',
  'props/capsule.png':'85b7b3bffa',
  'props/casebag.png':'22eecca1a7',
  'props/circle.png':'212ba7342a',
  'props/compass.png':'dce988f773',
  'props/decoration.js':'bf442be347',
  'props/football.png':'6d6e3a33c2',
  'props/geometry.js':'368c9c288a',
  'props/glove.png':'d849d8d4d5',
  'props/hat.png':'c320e58664',
  'props/headband.png':'f9b5c30cfc',
  'props/headset.png':'ab68c0345b',
  'props/helmet.png':'f0851d36d9',
  'props/herocard.png':'8929e46ec3',
  'props/index.js':'8e729df865',
  'props/journal.png':'4c89b48daf',
  'props/library.js':'d4aab8de1c',
  'props/materials.js':'7f3815ad0a',
  'props/models.js':'f471fea82a',
  'props/motion.js':'a798846a8e',
  'props/naruto.png':'7663c5eb66',
  'props/onepiece.png':'3d53944480',
  'props/padlock.png':'11e485ca9f',
  'props/pages.js':'18831bce62',
  'props/phone.png':'bb73da6a48',
  'props/prints.js':'fd58c2d248',
  'props/ramen.png':'81179bcf42',
  'props/studies.js':'be417d959a',
  'props/tape.png':'8db89986d3',
  'props/timer.png':'2e9799491f',
  'props/tower.png':'7080f965c9',
  'props/watch.png':'2fcdd2e752',
  'props/zangetsu.png':'df5005a63d',
  'ratings.js':'e5461fffbf',
  'reading.js':'5227433492',
  'recap.js':'5bfed32855',
  'receipt.js':'c2186edb76',
  'recorder.js':'178e1de27c',
  'rewind/abril-fatface.woff2':'edf7a1f3bc',
  'rewind/arcade.css':'46af1b670e',
  'rewind/arcade.js':'0df881b19c',
  'rewind/calendar.css':'4b3e876794',
  'rewind/calendar.js':'afc797d5af',
  'rewind/capsules.css':'5e57c4e958',
  'rewind/capsules.js':'a48e319cb9',
  'rewind/cinema.css':'fa223c1f9a',
  'rewind/cinema.js':'3e27fdcb40',
  'rewind/dela-gothic-one-119.woff2':'3e80311360',
  'rewind/dela-gothic-one.woff2':'00ffa61fea',
  'rewind/departures.css':'b06d577127',
  'rewind/departures.js':'97b989598c',
  'rewind/editions.js':'5458cedff8',
  'rewind/elevator.css':'f5b9e9129c',
  'rewind/elevator.js':'f0d45b4d10',
  'rewind/facts.js':'5bc4c82f2d',
  'rewind/federo.woff2':'18bd9648ff',
  'rewind/fireworks.css':'e0143f8d64',
  'rewind/fireworks.js':'305d9aa9cc',
  'rewind/gochi-hand.woff2':'8851738d81',
  'rewind/index.js':'c818b48192',
  'rewind/jersey-10.woff2':'a606eb9b44',
  'rewind/josefin-sans-300.woff2':'c42b4374e0',
  'rewind/josefin-sans-600.woff2':'56c4c27838',
  'rewind/jost-400.woff2':'f94cffda16',
  'rewind/jost-600.woff2':'d0487d6845',
  'rewind/kaisei-decol-500.woff2':'2f00d1bb96',
  'rewind/kaisei-decol-700.woff2':'baec89d94a',
  'rewind/kit.js':'6bd5e0f1ff',
  'rewind/league-gothic.woff2':'44dceee4d9',
  'rewind/limelight.woff2':'ba3e86ecc0',
  'rewind/londrina-solid-300.woff2':'4f62331667',
  'rewind/londrina-solid-400.woff2':'7ad0db37df',
  'rewind/londrina-solid-900.woff2':'ed455d5fb4',
  'rewind/manga.css':'04645d1281',
  'rewind/manga.js':'02ad4411c5',
  'rewind/mixtape.css':'efe3dbd6a8',
  'rewind/mixtape.js':'8b93345dd2',
  'rewind/mochiy-pop-one.woff2':'5b66adb405',
  'rewind/newspaper.css':'c60e0018fa',
  'rewind/newspaper.js':'155a6d5855',
  'rewind/old-standard-tt-400.woff2':'52d24e5960',
  'rewind/old-standard-tt-700.woff2':'c2f2e80290',
  'rewind/overpass-700.woff2':'6a855eb539',
  'rewind/paper.css':'954971fb21',
  'rewind/paper.js':'b9ffc3bb66',
  'rewind/press-start-2p.woff2':'afec86997f',
  'rewind/record.css':'9e11b55413',
  'rewind/record.js':'24503c0ba0',
  'rewind/rewind.css':'6264da3246',
  'rewind/rocknroll-one.woff2':'87c6df082d',
  'rewind/shrikhand.woff2':'ae958e0da5',
  'rewind/souvenirs.js':'928e1163b1',
  'rewind/stars.css':'006f2856be',
  'rewind/stars.js':'17434eeac2',
  'rewind/teletext.css':'bfa4b36be9',
  'rewind/teletext.js':'e0b3b60780',
  'rewind/unifrakturcook-700.woff2':'3304757748',
  'rewind/videotape.css':'48b05439ec',
  'rewind/videotape.js':'f6a8435bed',
  'rewind/words.js':'e62da8647c',
  'search.js':'49650262cd',
  'secrets.js':'b154d40e8f',
  'sound.js':'2037619a9e',
  'space.js':'138401e62e',
  'stamp.js':'cc763739be',
  'stickers.js':'5abb2b7e44',
  'style.css':'b1db573a6b',
  'sync.js':'00a44c4d48',
  'theme.js':'9d14075e91',
  'tracker.js':'1f9106a2e5',
  'ui.js':'5a6e26ebd6',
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
  'vhs/vhs.css':'2909876adf',
  'vhs/vhs.js':'ae9442b878',
  'vhs/watch.webp':'b78387cec7',
  'vhs/zangetsu.webp':'f5bac483f6'
}
const name = 'kassetto-app-2'
const print = path => path+'?'+files[path]
// Large pictures and the recap of the year wait for their first use.
const later = /^(assets\/(?!.*-logo).+\.webp|props\/.+\.png|rewind\/.+)$/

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
