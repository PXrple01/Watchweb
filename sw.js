// Kassetto offline and at once. Every file is served from this device as soon as it was
// loaded one time, so opening the page waits for nothing.
//
// "npm run build" fills in this list: every file of the page and a fingerprint of its
// content. A changed list is a new version. It only loads the files that changed.
const files = {
  'app.js':'5b7d109d86',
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
  'index.html':'8e88aed138',
  'manga.js':'76c87ebbde',
  'manifest.webmanifest':'f3b5c8a721',
  'marathon.js':'4005f99dd1',
  'motion.js':'444ca81c3e',
  'news.js':'b297c2f619',
  'osd.js':'118ff0fc6d',
  'particles.js':'23cafb44ae',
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
  'props/index.js':'980ef0b83c',
  'props/journal.png':'4c89b48daf',
  'props/library.js':'d4aab8de1c',
  'props/materials.js':'a91a8d545a',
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
  'reading.js':'a8cc50d25f',
  'recap.js':'b73eca563a',
  'receipt.js':'c2186edb76',
  'recorder.js':'178e1de27c',
  'rewind/abril-fatface.woff2':'edf7a1f3bc',
  'rewind/arcade.css':'40cc91b6c3',
  'rewind/arcade.js':'a2dd9b9bad',
  'rewind/calendar.css':'e994cffde7',
  'rewind/calendar.js':'6306f7ec1a',
  'rewind/capsules.css':'e075a0f402',
  'rewind/capsules.js':'cba67e646d',
  'rewind/cinema.css':'b98fc561c1',
  'rewind/cinema.js':'9b80dc63f6',
  'rewind/dela-gothic-one-119.woff2':'3e80311360',
  'rewind/dela-gothic-one.woff2':'00ffa61fea',
  'rewind/departures.css':'e578cfd43e',
  'rewind/departures.js':'dca8475f4d',
  'rewind/editions.js':'5458cedff8',
  'rewind/elevator.css':'03b2bd00cc',
  'rewind/elevator.js':'2aaf2b14ba',
  'rewind/facts.js':'57f7df683a',
  'rewind/federo.woff2':'18bd9648ff',
  'rewind/fireworks.css':'8b36eb1f96',
  'rewind/fireworks.js':'d3e2b9ff49',
  'rewind/gochi-hand.woff2':'8851738d81',
  'rewind/index.js':'8bc2667f32',
  'rewind/jersey-10.woff2':'a606eb9b44',
  'rewind/josefin-sans-300.woff2':'c42b4374e0',
  'rewind/josefin-sans-600.woff2':'56c4c27838',
  'rewind/jost-400.woff2':'f94cffda16',
  'rewind/jost-600.woff2':'d0487d6845',
  'rewind/kaisei-decol-500.woff2':'2f00d1bb96',
  'rewind/kaisei-decol-700.woff2':'baec89d94a',
  'rewind/kit.js':'12d4db09c9',
  'rewind/league-gothic.woff2':'44dceee4d9',
  'rewind/limelight.woff2':'ba3e86ecc0',
  'rewind/londrina-solid-300.woff2':'4f62331667',
  'rewind/londrina-solid-400.woff2':'7ad0db37df',
  'rewind/londrina-solid-900.woff2':'ed455d5fb4',
  'rewind/manga.css':'266a229310',
  'rewind/manga.js':'1c263f68e9',
  'rewind/mixtape.css':'05bffa2372',
  'rewind/mixtape.js':'f0ff42ce51',
  'rewind/mochiy-pop-one.woff2':'5b66adb405',
  'rewind/newspaper.css':'4f2e6103ee',
  'rewind/newspaper.js':'e688843d67',
  'rewind/old-standard-tt-400.woff2':'52d24e5960',
  'rewind/old-standard-tt-700.woff2':'c2f2e80290',
  'rewind/overpass-700.woff2':'6a855eb539',
  'rewind/paper.css':'8e562ccf16',
  'rewind/paper.js':'b1d1c2a3ca',
  'rewind/press-start-2p.woff2':'afec86997f',
  'rewind/record.css':'d36dbd6b1a',
  'rewind/record.js':'d8dc24e13e',
  'rewind/rewind.css':'5d8a808277',
  'rewind/rocknroll-one.woff2':'87c6df082d',
  'rewind/shrikhand.woff2':'ae958e0da5',
  'rewind/sounds.js':'29f4d8e0bd',
  'rewind/souvenirs.js':'928e1163b1',
  'rewind/stars.css':'28bcb65911',
  'rewind/stars.js':'3e03835a13',
  'rewind/teletext.css':'749ec321c4',
  'rewind/teletext.js':'9c05a9cf4a',
  'rewind/unifrakturcook-700.woff2':'3304757748',
  'rewind/videotape.css':'6fcf22458b',
  'rewind/videotape.js':'95f3039400',
  'rewind/words.js':'199fea7bf1',
  'search.js':'49650262cd',
  'secrets.js':'b154d40e8f',
  'sound.js':'ecce03004b',
  'space.js':'138401e62e',
  'stamp.js':'cc763739be',
  'stickers.js':'5abb2b7e44',
  'style.css':'54370837e9',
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
  'vhs/vhs.js':'cb1c6e92cd',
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
