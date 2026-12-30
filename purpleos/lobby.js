import { studio } from './studio.js'
import { createDesktop } from './purple.js'
import { pose, durations as flights, pcDuration } from './flight.js'

const $ = (s) => document.querySelector(s)
const body = document.body,
  canvas = $('canvas'),
  screen = $('#screen'),
  still = $('#still'),
  detail = $('#detail')
const video = $('video'),
  subject = $('.subject'),
  back = $('#back')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const durations = { ...flights, pc: [pcDuration] }
const buttons = [...document.querySelectorAll('[data-go]')]
const names = { pc: 'PurpleOS', chess: 'LucidChess', drive: 'Fuldrive', kassetto: 'Kassetto' }
const lang = (() => {
  try {
    return localStorage.getItem('kassetto-language') || 'de'
  } catch {
    return 'de'
  }
})()
document.documentElement.lang = lang
const words =
  lang === 'en'
    ? {
        chess: 'Play e4',
        kassetto: 'Insert tape',
        drive: 'Start engine',
        back: 'Back to room'
      }
    : {
        chess: 'Bauer auf e4',
        kassetto: 'Kassette einlegen',
        drive: 'Motor starten',
        back: 'Zurück ins Zimmer'
      }
back.ariaLabel = words.back
let key,
  paint,
  mediaStop,
  frame,
  lastDraw = 0,
  stopped = false,
  phase = 'home'
const ratio = 10 / 7
let pixelZoom = 1
const hubScript = document.querySelector('script[data-room="hub"]')
const revision = hubScript?.src ? new URL(hubScript.src).search : ''
const asset = (name) => window.roomFiles?.[name] || name
// The exact same camera samples are exported at two 60 Hz sizes. Use
// 30 Hz only for limited decoding, data saving or a slow connection.
const portableRoom = !!window.roomFiles
const hub = !!hubScript
const link = navigator.connection
const compact = portableRoom || link?.saveData || /(^|-)2g|3g/.test(link?.effectiveType) ||
  navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2
const medium = navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4 ||
  matchMedia('(pointer:coarse)').matches
let profile = compact ? 2 : medium ? 1 : 0
const editions = ['', '-fluid', '-lite']
const movie = (choice, leg) => choice + leg + editions[profile] + '.mp4' + revision
let quality = profile ? 0.86 : 1
// A media capability query is just a hint. Never replace a file already
// warming under the pointer or switch sources during a shot.
async function checkDecoder() {
  if (compact || !navigator.mediaCapabilities?.decodingInfo) return
  for (const [level, width, height, bitrate, codec] of [
    [0, 1680, 1176, 27000000, 'avc1.64002A'],
    [1, 1200, 840, 15000000, 'avc1.640028']
  ]) {
    if (profile !== level) continue
    const info = await navigator.mediaCapabilities.decodingInfo({
      type: 'file',
      video: { contentType: 'video/mp4; codecs="' + codec + '"', width, height, bitrate, framerate: 60 }
    })
    if (key || clip || video.hasAttribute('src') || (info.supported && info.smooth)) return
    profile = level + 1
  }
}
function adapt() {
  const stats = video.getVideoPlaybackQuality?.()
  if (!stats || stats.totalVideoFrames < 25 || document.hidden) return
  const loss = stats.droppedVideoFrames / stats.totalVideoFrames
  if (loss > 0.06 && profile < 2) {
    profile = Math.min(2, profile + (loss > 0.18 ? 2 : 1))
    // Remember slow decoding across a trip to a project in this tab only.
    try {
      sessionStorage.setItem('room01-playback', String(profile))
    } catch {}
  }
}

function size() {
  const { clientWidth: w, clientHeight: h } = $('#set')
  // Allocate at the flight size before the first click. Changing the backing
  // store on take-off used to make the opening frame miss its deadline.
  pixelZoom = Math.min(1.63, Math.max(1.05, innerHeight / h, innerWidth / w))
  screen.style.setProperty('--zoom', key === 'drive' ? Math.min(1.24, pixelZoom) : pixelZoom)
}
size()
addEventListener('resize', size)

// Warm glows sit over the bulbs, leaving the room and the controls sharp.
for (const [x, y, w, color] of [
  [24.4, 36.6, 14, '#ff5303a0'],
  [46.2, 38.4, 14, '#575aff56'],
  [76.7, 33.2, 15, '#ffab3a97'],
  [30.4, 15, 24, '#ff966a38'],
  [36.3, 12.1, 14, '#ac39ff82']
]) {
  const lamp = document.createElement('i')
  lamp.style.cssText = 'left:' + x + '%;top:' + y + '%;width:' + w + '%;--glow:' + color
  $('.lights').append(lamp)
}
for (const spot of ['shelf', 'screen', 'board-edge', 'headlight']) {
  $('.ambient').insertAdjacentHTML('beforeend',
    '<svg class="ink-star ' + spot + '" viewBox="0 0 24 30"><path d="M12 1C13 13 14 13 23 15C14 17 13 17 12 29C11 17 10 17 1 15C10 13 11 13 12 1Z"/></svg>')
}
// The cabinet and computer stay interactive in the lightweight video edition, too.

const pet = $('.pet')
const deck = $('.platter')
pet.ariaLabel = lang === 'en' ? 'Pet the cat' : 'Katze streicheln'
deck.ariaLabel = lang === 'en' ? 'Turntable' : 'Plattenspieler'
for (const [prop, de, en] of [
  ['reading', 'Leselicht', 'Reading light'],
  ['lantern', 'Papierlaterne', 'Paper lantern'],
  ['clock', 'Nachtmodus', 'Night mode'],
  ['drapes', 'Sternbild', 'Constellation']
]) {
  const object = $('.' + prop)
  object.ariaLabel = lang === 'en' ? en : de
  object.onclick = () => object.setAttribute('aria-pressed', String(body.toggleAttribute('data-' + prop)))
}
const handheld = $('.handheld')
handheld.ariaLabel = lang === 'en' ? 'Handheld console' : 'Spielkonsole'
let bonusTimer
handheld.onclick = () => {
  const bonus = $('.bonus')
  clearTimeout(bonusTimer)
  bonus.hidden = false
  for (const a of bonus.getAnimations()) a.currentTime = 0
  bonusTimer = setTimeout(() => {
    bonus.hidden = true
  }, 1100)
}
let heartTimer
pet.onclick = () => {
  clearTimeout(heartTimer)
  const heart = $('.heart')
  heart.removeAttribute('hidden')
  if (!reduced.matches) {
    heart.getAnimations().forEach((animation) => animation.cancel())
    heart.animate(
      [
        { transform: 'translateY(25%) scale(.6)', opacity: 0 },
        { transform: 'translateY(-15%) scale(1.13)', opacity: 1, offset: 0.21 },
        { transform: 'translateY(-36%) scale(1)', opacity: 1, offset: 0.68 },
        { transform: 'translateY(-90%) scale(.85)', opacity: 0 }
      ],
      { duration: 1260, fill: 'both' }
    )
  }
  heartTimer = setTimeout(() => {
    heart.setAttribute('hidden', '')
  }, 1260)
}
deck.onclick = () => {
  const active = body.toggleAttribute('data-arcade')
  deck.setAttribute('aria-pressed', String(active))
  $('.night').hidden = !active
}
for (let i = 0; i < 30; i++) {
  const star = document.createElement('i')
  star.style.cssText =
    'left:' +
    (20 + ((i * 23) % 60)) +
    '%;top:' +
    (18 + ((i * 41) % 54)) +
    '%;--delay:-' +
    i * 0.41 +
    's;--h:' +
    (170 + ((i * 37) % 175))
  $('.night').append(star)
}
// Phase Shift has its own folder. It loads when the browser is idle, so the room opens as fast as before.
const game = () => import('../phase-shift/index.js')
const desktop = createDesktop($('#desktop'), {
  lang,
  back: () => home(true),
  play: async () => (await game()).openArena(lang),
  project: (choice) => {
    home()
    lastButton = $('[data-go=' + choice + ']')
    start(choice)
  },
  record: deck
})
// Only highlights at the edge of the image move at speed. The centre stays sharp.
function launch(leg) {
  body.setAttribute('data-moving', '')
  body.toggleAttribute('data-rise', key === 'chess' && leg === 1)
  if (reduced.matches || !paint) return
  const trail = $('.speed')
  const length = durations[key][leg]
  trail.getAnimations({ subtree: true }).forEach((a) => a.cancel())
  trail.animate(
    [{ opacity: 0 }, { opacity: leg ? 0.48 : 0.76, offset: 0.32 }, { opacity: 0.24, offset: 0.67 }, { opacity: 0 }],
    { duration: length }
  )
  const flare = trail.firstElementChild
  flare.animate(
    [
      { transform: 'translate(-80%,30%) rotate(-12deg)', opacity: 0 },
      { transform: 'translate(24%,7%) rotate(-10deg)', opacity: 0.84, offset: 0.43 },
      { transform: 'translate(130%,-34%) rotate(-6deg)', opacity: 0 }
    ],
    { duration: length * 0.78, easing: 'ease-in-out' }
  )
}

function state(next) {
  if (next === 'home') {
    body.removeAttribute('data-moving')
    body.removeAttribute('data-rise')
  }
  if (next !== 'leaving') lead = 0
  cancelDrag()
  phase = body.dataset.phase = next
  if (key) body.dataset.key = key
  else delete body.dataset.key
  for (const b of buttons) b.disabled = next !== 'home'
  back.hidden = !['approach', 'confirm'].includes(next)
  subject.hidden = next !== 'confirm'
  document.title = key ? names[key] + ' · ROOM 01' : 'ROOM 01'
}
function select(label) {
  for (const b of buttons) {
    b.classList.toggle('lit', b.dataset.go === label)
  }
}
function stop(keepFrame = false) {
  cancelAnimationFrame(frame)
  mediaStop?.()
  mediaStop = null
  video.pause()
  if (!keepFrame) {
    body.removeAttribute('data-film')
    video.hidden = true
  }
}
function draw(t = 0, u = 0, scale = pixelZoom) {
  if (!paint) return
  // Pull the camera along the real route. A completed swipe resumes at this frame.
  if (phase === 'confirm' && !reduced.matches) {
    const target = drag ? 0.12 * drag.travel : 0
    lead += (target - lead) * 0.52
    u = lead
  }
  try {
    paint(pose(key, t, u, ratio, performance.now() / 1000), scale * quality)
  } catch {
    fallback()
    return
  }
  if (!body.hasAttribute('data-live')) body.setAttribute('data-live', '')
}
// Measure the next repaint after a few real room draws, without reading pixels
// back from the GPU. Decide between real-time and film before the flight.
let samples = 0,
  slowFrames = 0
function samplePace(now) {
  if (samples >= 12 || phase !== 'home' || !video.canPlayType('video/mp4')) return
  requestAnimationFrame((next) => {
    if (phase !== 'home' || document.hidden) return
    samples++
    if (next - now > 23) slowFrames++
    if (slowFrames === 3 && quality > 0.74) {
      quality = 0.74
      slowFrames = 0
    }
    if (slowFrames >= 4) {
      // The room's HTML lights and particles keep moving on a slow GPU.
      profile = Math.max(1, profile)
      paint = null
      body.removeAttribute('data-live')
    }
  })
}
function idle(now) {
  if (!paint || document.hidden || !['home', 'confirm'].includes(phase)) return
  if (now - lastDraw > (drag ? 0 : 64)) {
    draw(key ? 1 : 0)
    lastDraw = now
    samplePace(now)
  }
  if (!reduced.matches) frame = requestAnimationFrame(idle)
}
function rest() {
  draw(key ? 1 : 0)
  if (paint && !reduced.matches) frame = requestAnimationFrame(idle)
}
// Keep a single network request warm. Browsers with byte-range playback can
// begin on the first buffered samples. WebKit also supports complete blobs on
// file: and servers that don't implement byte ranges.
let clip,
  interest,
  inlineVideo =
    !!window.roomFiles &&
    location.protocol === 'file:' &&
    /AppleWebKit/.test(navigator.userAgent) &&
    !/Chrom/.test(navigator.userAgent)
// A few WebKit decoders reject object URLs. Remember the working transport
// for the rest of the session, including the second half of a flight.
function asVideoURL(blob) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => resolve(null)
    reader.readAsDataURL(blob)
  })
}
const portable = new Map()
const idleWork = window.requestIdleCallback || ((fn) => setTimeout(fn, 110))
async function unpack(name) {
  const data = asset(name)
  if (!data.startsWith('data:')) return null
  const chunks = []
  const size = 256 * 1024
  for (let i = data.indexOf(',') + 1; i < data.length; i += size) {
    const block = data.slice(i, i + size)
    if (Uint8Array.fromBase64) chunks.push(Uint8Array.fromBase64(block))
    else {
      const bytes = atob(block),
        chunk = new Uint8Array(bytes.length)
      for (let j = 0; j < bytes.length; j++) chunk[j] = bytes.charCodeAt(j)
      chunks.push(chunk)
    }
    if (i % (size * 4) < size) await new Promise((resolve) => setTimeout(resolve, 0))
  }
  return new Blob(chunks, { type: 'video/mp4' })
}
function embedded(name) {
  if (!portable.has(name)) {
    if (portable.size >= 4) portable.delete(portable.keys().next().value)
    portable.set(
      name,
      unpack(name).catch(() => null)
    )
  }
  return portable.get(name)
}
async function stageLocal() {
  if (!window.roomFiles || inlineVideo || reduced.matches) return
  for (const key of ['chess', 'drive', 'kassetto', 'pc']) {
    if (phase !== 'home') return
    await embedded(movie(key, 0))
    await new Promise((resolve) => idleWork(resolve))
  }
}
function releaseClip() {
  clearTimeout(interest)
  if (!clip) return
  clip.controller.abort()
  if (clip.url?.startsWith('blob:')) URL.revokeObjectURL(clip.url)
  clip = null
}
function bufferClip(leg, choice = key) {
  const name = movie(choice, leg)
  if (clip?.name === name) return clip.ready
  releaseClip()
  const controller = new AbortController()
  const current = (clip = { name, controller })
  if (inlineVideo && window.roomFiles) {
    current.url = asset(name)
    return (current.ready = Promise.resolve(current.url))
  }
  const file = window.roomFiles
    ? embedded(name)
    : fetch(asset(name), { signal: controller.signal }).then((r) => (r.ok ? r.blob() : null))
  current.ready = file
    .then(async (blob) => {
      if (!blob || controller.signal.aborted) return null
      current.file = blob
      current.url = inlineVideo
        ? window.roomFiles
          ? asset(name)
          : await asVideoURL(blob)
        : URL.createObjectURL(blob)
      if (controller.signal.aborted) return null
      return current.url
    })
    .catch(() => null)
  return current.ready
}
const streamable = !window.roomFiles && location.protocol !== 'file:' && /Chrome|Chromium|Firefox/.test(navigator.userAgent)
function warm(choice, delay) {
  clearTimeout(interest)
  if (paint || reduced.matches || navigator.connection?.saveData) return
  interest = setTimeout(async () => {
    if (phase !== 'home' || paint || document.hidden) return
    // Keep the native decoder and its partial download when the pointer
    // becomes a click. A warm-up must never require the entire file first.
    const src = streamable ? movie(choice, 0) : await bufferClip(0, choice)
    if (
      !src ||
      phase !== 'home' ||
      paint ||
      (!streamable && clip?.url !== src) ||
      video.getAttribute('src') === src
    )
      return
    video.muted = true
    video.preload = 'auto'
    video.src = src
  }, delay)
}
function home(focus = false) {
  const prev = key
  desktop.hide()
  stop()
  releaseClip()
  if (video.hasAttribute('src')) {
    video.removeAttribute('src')
    video.load()
  }
  key = null
  size()
  state('home')
  detail.hidden = true
  rest()
  if (focus && prev) lastButton?.focus({ preventScroll: true })
}
function confirm() {
  if (key === 'pc') {
    stop(true)
    state('desktop')
    desktop.show()
    if (!paint) releaseClip()
    return
  }
  stop()
  body.setAttribute('data-moving', '')
  state('confirm')
  detail.hidden = false
  subject.setAttribute('aria-label', names[key] + ' · ' + words[key])
  rest()
  // Keep the focus stop for keyboard users, without a focus ring on touch.
  if (keyboard) subject.focus({ preventScroll: true })
  // Only warm the second half of a selected flight.
  releaseClip()
  if (!paint && !reduced.matches && !link?.saveData) {
    if (streamable) {
      video.preload = 'auto'
      video.src = movie(key, 1)
    } else bufferClip(1)
  }
}
function dispatch(action) {
  if (window.roomNavigate) {
    if (action === 'prepare') window.roomPrepare?.(key)
    if (action === 'open') window.roomNavigate(key)
    return
  }
  if (window.roomPreview) {
    if (action === 'open') window.roomPreview(key, () => home(true))
    return
  }
  if (parent !== window) parent.postMessage({ room01: action, key }, '*')
  else if (action === 'open') {
    const folder = { kassetto: 'Watchweb', chess: 'lucidchess', drive: 'Fuldrive' }[key]
    location.assign(
      'https://pxrple01.github.io/' +
        folder +
        '/?from=room01' +
        (key === 'chess' ? '#/training?tab=sandbox' : key === 'kassetto' ? '#watchlist' : '')
    )
  }
}
function arrive() {
  dispatch('open')
}

function play(leg, done) {
  stop()
  if (reduced.matches) return done()
  if (!paint) {
    // Identical frames rendered from the mesh for software WebGL and old phones.
    let ended = false,
      timeout,
      decoderTimer,
      warmup
    const name = movie(key, leg)
    mediaStop = () => {
      ended = true
      clearTimeout(timeout)
      clearTimeout(decoderTimer)
      clearTimeout(warmup)
      video.onprogress = video.onended = video.onerror = video.onplaying = video.oncanplaythrough = video.ontimeupdate = null
    }
    const finish = () => {
      if (ended) return
      if (video.ended) adapt()
      mediaStop()
      if (!leg && key !== 'pc') video.hidden = true
      done()
    }
    // Slow first visits may still be receiving the opening key frame.
    // The watchdog runs only when both playback and downloads go quiet.
    const received = () => {
      clearTimeout(timeout)
      timeout = setTimeout(finish, durations[key][leg] + 5800)
    }
    received()
    video.onprogress = received
    // On a cold mobile visit a complete download can take longer than the
    // flight. Stream fast-start MP4 where the native player supports it.
    const stream = streamable && clip?.name !== name
    if (stream) releaseClip()
    const source = stream ? Promise.resolve(asset(name)) : bufferClip(leg)
    source.then((src) => {
      if (ended) return
      if (!src) return finish()
      video.muted = true
      video.preload = 'auto'
      video.onplaying = () => {
        clearTimeout(decoderTimer)
        video.onplaying = null
        video.hidden = false
        body.setAttribute('data-film', '')
        if (!leg && window.roomFiles && !inlineVideo)
          idleWork(() => {
            if (key && key !== 'pc') embedded(movie(key, 1))
          })
        launch(leg)
        // A slow decoder may still be advancing past the expected end time.
        // Fall back only if playback has actually stopped making progress.
        let previousTime = -1
        const progress = () => {
          if (ended || video.currentTime <= previousTime) return
          previousTime = video.currentTime
          clearTimeout(timeout)
          timeout = setTimeout(finish, 5200)
        }
        video.ontimeupdate = progress
        progress()
      }
      video.onended = finish
      // A rejected play() and the media error event can describe the
      // same failure. Retry once without letting the old promise stop it.
      function load(url, local) {
        let failed = false
        const failure = () => {
          if (ended || failed) return
          failed = true
          clearTimeout(decoderTimer)
          clearTimeout(warmup)
          if (stream && url === name) {
            bufferClip(leg).then((src) => {
              if (!ended && src) load(src, src.startsWith('blob:'))
              else finish()
            })
            return
          }
          if (!local) return finish()
          // Reuse the downloaded bytes on engines that reject blob video.
          // Switching to a network URL here would reload the whole shot.
          inlineVideo = true
          if (window.roomFiles) return load(asset(name), false)
          asVideoURL(clip.file).then((src) => {
            if (!ended && src) load(src, false)
            else finish()
          })
        }
        const begin = () => {
          video.oncanplaythrough = null
          clearTimeout(warmup)
          if (!ended && !failed) video.play().catch(failure)
        }
        video.onerror = failure
        video.oncanplaythrough = begin
        if (video.getAttribute('src') !== url || video.error) video.src = url
        if (video.readyState >= 3) return begin()
        // Some players never report an error if the first frame fails to decode.
        if (local) decoderTimer = setTimeout(failure, 1450)
        warmup = setTimeout(begin, 180)
      }
      load(src, src.startsWith('blob:'))
    })
    return
  }
  launch(leg)
  const length = durations[key][leg]
  let startTime
  const offset = leg ? length * lead : 0
  function fly(now) {
    // Always use wall time. A 12 fps GPU used to stretch a four second
    // path into eight seconds because each update advanced at most 40 ms.
    startTime ??= now
    const t = Math.min(1, (offset + now - startTime) / length)
    draw(leg ? 1 : t, leg ? t : 0)
    if (!paint) return
    if (t < 1) frame = requestAnimationFrame(fly)
    else done()
  }
  frame = requestAnimationFrame(fly)
}
let lastButton
function start(choice) {
  if (key) return
  clearTimeout(interest)
  key = choice
  size()
  select()
  state('approach')
  if (key !== 'pc') {
    dispatch('prepare')
    detail.src = asset(key + '.webp' + revision)
    detail.decode().catch(() => {})
  } else desktop.prepare()
  play(0, confirm)
}
let keyboard = false
for (const button of buttons) {
  const choice = button.dataset.go
  button.onpointerenter = (e) => {
    if (e.pointerType === 'mouse') {
      if (choice === 'pc') idleWork(desktop.prepare)
      select(choice)
      warm(choice, 110)
    }
  }
  button.onpointerdown = (e) => {
    select(choice)
    if (e.pointerType === 'mouse') warm(choice, 0)
  }
  button.onfocus = () => {
    if (button.matches(':focus-visible')) {
      select(choice)
      warm(choice, 100)
    }
  }
  button.onpointerleave =
    button.onpointercancel =
    button.onblur =
      () => {
        clearTimeout(interest)
        select()
      }
  button.onclick = (event) => {
    lastButton = button
    keyboard = event.detail === 0
    start(choice)
  }
}
let drag,
  lead = 0
function cancelDrag() {
  drag = null
  subject.classList.remove('armed')
}
function enter() {
  if (phase !== 'confirm') return
  state('leaving')
  play(1, arrive)
}
subject.onpointerdown = (e) => {
  if (e.button !== 0 || !e.isPrimary) return
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, travel: 0 }
  subject.setPointerCapture(e.pointerId)
}
subject.onpointermove = (e) => {
  if (drag?.id !== e.pointerId) return
  const distance = key === 'drive' ? e.clientX - drag.x : drag.y - e.clientY
  drag.travel = Math.min(1, Math.max(0, distance / 58))
  subject.classList.toggle('armed', drag.travel === 1)
}
subject.onpointerup = (e) => {
  if (drag?.id !== e.pointerId) return
  const tap = Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 14
  const release = tap || drag.travel === 1
  cancelDrag()
  if (release) enter()
}
subject.onpointercancel = subject.onlostpointercapture = cancelDrag
subject.onclick = (event) => {
  if (!event.detail) enter()
}
screen.addEventListener('click', (event) => {
  if (phase === 'approach' && event.target === screen) confirm()
})
back.onclick = () => home(true)
addEventListener('keydown', (e) => {
  if (e.defaultPrevented) return
  if (e.key === 'Escape' && key && phase !== 'leaving') home(true)
  else if (phase === 'approach' && e.key === ' ' && e.target !== back) {
    e.preventDefault()
    confirm()
  }
})
addEventListener('pageshow', (e) => {
  if (e.persisted) home()
})
addEventListener('message', (e) => {
  if (e.source === parent && e.data === 'room-reset') home()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) cancelAnimationFrame(phase === 'home' || phase === 'confirm' ? frame : 0)
  else if (phase === 'home' || phase === 'confirm') rest()
})
reduced.onchange = () => {
  if (phase === 'leaving') {
    stop()
    arrive()
  } else if (phase === 'approach') confirm()
  else if (phase === 'home') home()
}
function fallback() {
  if (stopped) return
  profile = Math.max(1, profile)
  stopped = true
  paint = null
  body.removeAttribute('data-live')
  if (phase === 'approach') confirm()
  else if (phase === 'leaving') arrive()
  else stop()
}
canvas.addEventListener('webglcontextlost', fallback)
async function init() {
  if (window.roomFiles || reduced.matches || link?.saveData) return
  // On Pages use the native player for predictable frame pacing. It never
  // has to download the mesh or compile shaders on the first click.
  if ((hub || profile) && video.canPlayType('video/mp4')) return
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
    powerPreference: 'high-performance'
  })
  if (!gl) return
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  if (
    info &&
    /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) &&
    video.canPlayType('video/mp4')
  ) {
    profile = Math.max(1, profile)
    return
  }
  const gpu = await studio(canvas)
  if (!stopped && phase === 'home') {
    paint = gpu
    releaseClip()
    rest()
  }
}
if (window.roomFiles) still.src = asset('room.webp')
home()
idleWork(stageLocal)
idleWork(() => game().catch(() => {}))
try {
  const hint = sessionStorage.getItem('room01-playback')
  if (hint === '1' || hint === '2') profile = Math.max(profile, Number(hint))
} catch {}
checkDecoder().catch(() => {})
init().catch(fallback)
