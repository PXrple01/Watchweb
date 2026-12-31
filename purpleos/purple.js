// PurpleOS lives in the same document as the room. Keep one audio element
// alive when the desktop closes and never send local tracks to a server.
import { hear, horn, level, loud, sample, slider, strength, wire } from '../phase-shift/volume.js'

const glyphs = {
  files: 'M3 19V5q0-1 1-1h6l2 3h8q1 0 1 1v11q0 1-1 1H4q-1 0-1-1zM4 10h16',
  games: 'M3 10Q4 6 8 7l4 1 4-1q4-1 5 3l1 7q-1 4-5 0l-2-2H9l-2 2q-4 4-5 0zM6 11.5h4M8 9.5v4M15 12h.2M18 10h.2',
  music: 'M9 17V6l11-2v11M9 9l11-2M9 17a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0M20 15a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0',
  web: 'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M16 8l-2 6-6 2 2-6zM12 12h.1',
  lights:
    'M4 6h3m4 0h9M4 12h10m4 0h2M4 18h3m4 0h9M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M11 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  bin: 'M4 6h16M9 6V3h6v3m3 0-1 14H7L6 6M10 10v6m4-6v6',
  power: 'M12 3v9M7 6a8 8 0 1 0 10 0',
  close: 'M6 6l12 12M18 6 6 18',
  down: 'M5 15h14',
  expand: 'M5 5h14v14H5z',
  wifi: 'M2 9a16 16 0 0 1 20 0M5 13a11 11 0 0 1 14 0M9 17q3-3 6 0M12 20h.1',
  plus: 'M4 12h16M12 4v16',
  out: 'M6 18 18 6M6 6h12v12',
  back: 'M19 12H5m7-7-7 7 7 7',
  play: 'M7 4v16l12-8z',
  pause: 'M8 5v14m8-14V5',
  skip: 'M5 5v14l11-7zM19 5v14',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3'
}
const icon = (name) => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + glyphs[name] + '"/></svg>'
// One static pixel-art panorama per palette/size. No background render loop.
function bay(canvas, mode) {
  const h = 468,
    w = Math.min(1600, Math.max(300, Math.round((h * innerWidth) / innerHeight)))
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d', { alpha: false })
  let seed = 873
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const rect = (x, y, a, b, color) => {
    c.fillStyle = color
    c.fillRect(Math.floor(x), Math.floor(y), Math.ceil(a), Math.ceil(b))
  }
  const grad = c.createLinearGradient(0, 0, 0, h)
  const palettes = [
    ['#17143e', '#492478', '#9654be', '#e997c1', '#ffb3ac', '#9d64c5', '#462d87', '#181538'],
    ['#080e30', '#182351', '#405ebe', '#769fe9', '#e9c2ff', '#455da2', '#1b315e', '#0f1030'],
    ['#231444', '#672667', '#d75994', '#ff8a86', '#ffd9a1', '#c46192', '#6e2d71', '#21153d']
  ]
  const colors = palettes[mode]
  ;[0, 0.21, 0.42, 0.55, 0.64, 0.65, 0.82, 1].forEach((a, i) => grad.addColorStop(a, colors[i]))
  rect(0, 0, w, h, grad)
  const mx = Math.round(w * (w > 500 ? 0.719 : 0.702)),
    my = 174
  const glow = c.createRadialGradient(mx, my, 35, mx, my, 182)
  glow.addColorStop(0, '#ffd7afaa')
  glow.addColorStop(0.38, '#ffb1b94c')
  glow.addColorStop(1, '#ffa5f500')
  rect(0, 0, w, h, glow)
  for (let i = 0; i < w * 0.78; i++) {
    const x = r() * w,
      y = r() * 250
    rect(x, y, 1, 1, r() < 0.25 ? '#fff5cd' : '#ffcffc84')
    if (r() < 0.045) {
      rect(x - 2, y, 5, 1, '#ffeec998')
      rect(x, y - 2, 1, 5, '#fff5cb98')
    }
  }
  for (let dy = -50; dy < 50; dy++) {
    const half = Math.floor(Math.sqrt(2500 - dy * dy))
    rect(
      mx - half,
      my + dy,
      half * 2,
      1,
      mode === 1 ? '#e7e2ff' : dy < 18 ? '#fff0c7' : dy < 33 ? '#ffddac' : '#ffcfaa'
    )
  }
  for (let i = 0; i < 38; i++) {
    const x = r() * w,
      y = 100 + r() * 166
    const color = r() < 0.5 ? '#ffb0dd57' : '#b371c650'
    for (let j = 0; j < 14; j++) {
      const l = 4 + r() * 66
      rect(x + 10 * j - l / 2, y - j * 1.6, l, 1 + r() * 3, color)
    }
  }
  // Receding headlands and a ribbon of light across the bay.
  for (let j = 0; j < 3; j++) {
    let height = 0
    for (let x = 0; x < w; x += 2) {
      height = height * 0.88 + r() * 3 - 1.6
      const y = 242 + 21 * j + height + 15 * Math.sin(0.024 * x + 1.93 * j) + 6 * Math.cos(0.07 * x + j)
      rect(x, y, 2, 306 - y, ['#a05bae', '#7d499e', '#62428d'][j])
    }
  }
  for (let i = 0; i < w * 3; i++) {
    const x = w * r(),
      y = 306 + r() * 160
    const reflection = Math.abs(x - mx) < r() * (y - 225) * 0.52
    rect(x, y, 2 + r() * 13, 1, reflection ? '#ffd3cba6' : r() < 0.5 ? '#be98ff49' : '#160f492e')
  }
  for (let j = 0; j < 3; j++) {
    const color = ['#674990', '#452f77', '#30235c'][j]
    for (let x = -15; x < w;) {
      const length = 4 + Math.floor(r() * 14),
        tall = r() * r() * 62
      const top = 292 - tall * (0.26 + Math.min(1, Math.abs(x - mx) / 108)) - r() * 24
      if (Math.abs(x - mx) > 22 + 40 * j || j === 0) {
        rect(x, top, length, 308 - top, color)
        rect(x + 2, top - 4, length * 0.42, 4, color)
        if (r() < 0.32) rect(x + 3, top - 13, 1, 13, color)
        for (let v = top + 4; v < 302; v += 5)
          for (let u = 2; u < length - 1; u += 4) {
            if (r() < 0.4) rect(x + u, v, 2, 2, r() < 0.6 ? '#ffaa9b' : '#da98f6')
          }
        if (j > 0) for (let i = 0; i < 7; i++) rect(x + r() * length, 307 + r() * 40, 1 + r() * 7, 1, '#f8a5ba59')
      }
      x += length + r() * 7
    }
  }
  // Railway bridge, overhead wires and a lit commuter train.
  const ink = '#170f35'
  for (let i = 0; i < w; i++) {
    const v = 337 + Math.sin(i * 0.004) * 8
    rect(i, v, 1, 6, '#281849')
    if (i % 53 < 5) rect(i, v, 1, 44, '#241849')
    if (i % 45 === 0) {
      rect(i, v - 29, 1, 30, '#2c1a55')
      rect(i - 4, v - 26, 9, 1, ink)
    }
    rect(i, v - 25 + (i % 45) * (45 - (i % 45)) * 0.006, 1, 1, '#37245f')
    if (i > w * 0.2 && i < w * 0.2 + 184) {
      rect(i, v - 10, 1, 10, i % 37 === 1 ? '#20113b' : '#52326c')
      if (i % 7 < 5 && i % 37 > 4) rect(i, v - 8, 1, 5, '#ffe2a6')
      rect(i, v - 2, 1, 1, '#ff787e')
    }
  }
  for (let x = -10; x < w;) {
    const y = 348 + r() * 52,
      sw = 25 + r() * 49
    rect(x, y, sw, 160, ink)
    rect(x + 3, y - 3, sw - 6, 3, '#211443')
    for (let i = 3; i < sw - 8; i += 8) if (r() < 0.58) rect(x + i, y + 9, 5, 7, r() < 0.4 ? '#ec998f' : '#9e619a')
    x += sw - 1
  }
  for (let x = 0; x < w; x++) {
    const span = w * 0.88,
      t = (x - w * 0.079) / span
    for (let i = 0; i < 3; i++) rect(x, 120 + 26 * i + 190 * t * (1 - t) + 45 * t, 1, 1.3, ink)
  }
  for (const x of [w * 0.078, w * 0.96]) {
    const y = x < w / 2 ? 108 : 154
    rect(x - 3, y - 17, 7, 390, ink)
    for (let j = 0; j < 3; j++) {
      rect(x - 16, y + 11 + j * 26, 35, 3, ink)
      for (const i of [-13, -7, 7, 14]) rect(x + i, y + 6 + j * 26, 3, 7, ink)
    }
    rect(x + 4, y + 82, 13, 23, ink)
  }
}
// Spotify Connect remote control. Tokens stay in this tab, no client secret.
function spotify(t, notify) {
  const callback = location.origin + location.pathname,
    tokenKey = 'purple.connect'
  const load = (k) => {
    try {
      return JSON.parse(sessionStorage.getItem(k))
    } catch {
      return null
    }
  }
  let session = load(tokenKey),
    pending = load('purple.auth'),
    refreshing
  const fail = t(
    'Spotify Premium benötigt ein aktives Gerät. Öffne Spotify und starte dort einen Titel.',
    'Open Spotify Premium and play a track on your device.'
  )
  const encode = (bytes) =>
    btoa(String.fromCharCode(...bytes))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replace(/=+$/, '')
  const random = () => encode(crypto.getRandomValues(new Uint8Array(48)))
  async function login(client) {
    if (!isSecureContext || location.protocol === 'file:')
      throw Error(t('Bitte über die HTTPS-Seite verbinden.', 'Connect on the HTTPS site.'))
    const verifier = random(),
      state = random()
    const challenge = encode(
      new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)))
    )
    sessionStorage.setItem('purple.auth', JSON.stringify({ client, state, verifier }))
    location.assign(
      'https://accounts.spotify.com/authorize?' +
        new URLSearchParams({
          response_type: 'code',
          client_id: client,
          redirect_uri: callback,
          scope: 'user-read-playback-state user-modify-playback-state',
          code_challenge_method: 'S256',
          code_challenge: challenge,
          state
        })
    )
  }
  async function exchange(client, params) {
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      body: new URLSearchParams({ client_id: client, ...params })
    })
    if (!response.ok) {
      disconnect()
      throw Error(t('Bitte Spotify erneut verbinden.', 'Reconnect Spotify.'))
    }
    const data = await response.json()
    session = {
      client,
      access: data.access_token,
      refresh: data.refresh_token || session?.refresh,
      expires: Date.now() + data.expires_in * 1000
    }
    sessionStorage.setItem(tokenKey, JSON.stringify(session))
  }
  function disconnect() {
    session = null
    sessionStorage.removeItem(tokenKey)
  }
  const args = new URLSearchParams(location.search)
  const returning = !!pending && pending.state === args.get('state')
  async function init() {
    if (!returning) return
    history.replaceState(null, '', location.pathname)
    sessionStorage.removeItem('purple.auth')
    if (!args.get('code')) throw Error(t('Anmeldung abgebrochen', 'Login cancelled'))
    await exchange(pending.client, {
      grant_type: 'authorization_code',
      code: args.get('code'),
      redirect_uri: callback,
      code_verifier: pending.verifier
    })
  }
  async function command(action = '') {
    if (!session) return
    if (session.expires < Date.now() + 30000) {
      refreshing ??= exchange(session.client, {
        grant_type: 'refresh_token',
        refresh_token: session.refresh
      }).finally(() => (refreshing = null))
      await refreshing
    }
    const response = await fetch('https://api.spotify.com/v1/me/player' + (action ? '/' + action : ''), {
      method: action === 'next' ? 'POST' : action ? 'PUT' : 'GET',
      headers: { Authorization: 'Bearer ' + session.access }
    })
    if (response.status === 401) {
      disconnect()
      throw Error(t('Spotify erneut verbinden', 'Reconnect Spotify'))
    }
    if (!response.ok || (!action && response.status === 204)) throw Error(fail)
    if (!action) notify(await response.json())
  }
  function panel(node, refresh) {
    node.innerHTML = session
      ? '<button data-cmd="unlink">Spotify · ' + t('Trennen', 'Disconnect') + '</button>'
      : '<details><summary>Spotify Connect</summary><p>' +
        t(
          'Spotify Premium · Diese Redirect URI im Spotify Developer Dashboard eintragen und die öffentliche Client-ID einfügen.',
          'Spotify Premium · Register this redirect URI in your Spotify Developer Dashboard and enter the public client ID.'
        ) +
        '</p><code></code><form><input required pattern="[a-fA-F0-9]{32}" placeholder="Spotify Client ID"><button>' +
        t('Verbinden', 'Connect') +
        '</button></form></details>'
    if (session) {
      node.querySelector('button').onclick = () => {
        disconnect()
        refresh()
      }
      return
    }
    node.querySelector('code').textContent = callback
    node.querySelector('form').onsubmit = (e) => {
      e.preventDefault()
      login(node.querySelector('input').value).catch((err) => refresh(err.message))
    }
  }
  return {
    get linked() {
      return !!session
    },
    returning,
    command,
    init,
    panel,
    disconnect
  }
}

export function createDesktop(root, { lang, back, project, record, play }) {
  const en = lang === 'en',
    t = (de, english) => (en ? english : de)
  const labels = {
    files: t('Projekte', 'Projects'),
    games: 'Gaming',
    music: t('Plattenspieler', 'Turntable'),
    web: t('Lesezeichen', 'Bookmarks'),
    lights: t('Einstellungen', 'Settings'),
    bin: t('Papierkorb', 'Trash')
  }
  const names = { chess: 'LucidChess', drive: 'Fuldrive', kassetto: 'Kassetto' }
  const query = (s) => root.querySelector(s)
  const read = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem('purpleos.' + key)) ?? fallback
    } catch {
      return fallback
    }
  }
  const save = (k, v) => {
    try {
      localStorage.setItem('purpleos.' + k, JSON.stringify(v))
    } catch {}
  }
  const bookmarks =
    read('links', []).filter?.((v) => typeof v?.title === 'string' && /^https?:\/\//i.test(v.url)) || []
  let palette = Number(read('sky', 0)) || 0,
    prepared = false,
    opened = null,
    selected = null,
    timer,
    drag = null,
    items = [],
    index = -1,
    objectURL
  const audio = new Audio()
  // iPhone and iPad ignore the volume of an audio element. There the music goes through a gain, but
  // only once you want it quieter. Until the browser allows that, it stays loud instead of silent.
  audio.volume = 0.5
  const deaf = audio.volume !== 0.5
  let mixer, gain
  async function tune() {
    audio.volume = strength('music')
    audio.muted = !level('music')
    if (!deaf || (!mixer && (level('music') === 100 || audio.paused))) return
    try {
      mixer ??= new (window.AudioContext || window.webkitAudioContext)()
      await mixer.resume()
      if (!gain) {
        gain = mixer.createGain()
        mixer.createMediaElementSource(audio).connect(gain).connect(mixer.destination)
      }
      gain.gain.value = strength('music')
    } catch {}
  }
  tune()
  let track = '',
    syncing = false
  function rotate(on) {
    syncing = true
    if (document.body.hasAttribute('data-arcade') !== on) record.click()
    syncing = false
  }
  const remote = spotify(t, (state) => {
    track = [state.item?.name, state.item?.artists?.[0]?.name].filter(Boolean).join(' · ')
    rotate(state.is_playing)
    if (prepared) update()
  })
  function error(message) {
    track = message || ''
    rotate(false)
    if (opened === 'music') {
      remote.panel(query('.connect'), error)
      update()
    }
  }
  let refreshTimer
  async function send(action) {
    if (!remote.linked) return
    clearTimeout(refreshTimer)
    try {
      await remote.command(action)
      if (action) refreshTimer = setTimeout(() => send(), 650)
    } catch (err) {
      error(err.message)
    }
  }
  if (remote.returning)
    queueMicrotask(async () => {
      document.querySelector('.computer').click()
      document.querySelector('#screen').click()
      open('music')
      try {
        await remote.init()
        remote.panel(query('.connect'), error)
        await send()
      } catch (err) {
        error(err.message)
      }
    })
  const ctl = (action, label, glyph) =>
    '<button data-cmd="' +
    action +
    '" aria-label="' +
    label +
    '" title="' +
    label +
    '">' +
    icon(glyph) +
    '</button>'
  const dock = Object.entries(labels)
    .map(
      ([k, label]) =>
        '<button data-app="' +
        k +
        '" title="' +
        label +
        '" aria-label="' +
        label +
        '"><i>' +
        icon(k) +
        '</i></button>'
    )
    .join('')
  const line = (id, glyph, label) =>
    '<button class="os-row" data-cmd="' + id + '">' + icon(glyph) + label + icon('out') + '</button>'
  function clock() {
    const date = new Date(),
      fmt = (options) => date.toLocaleString(en ? 'en-GB' : 'de-DE', options)
    query('time').textContent = fmt({ hour: '2-digit', minute: '2-digit' })
    query('.os-date').textContent = fmt({ weekday: 'long', day: 'numeric', month: 'long' })
  }
  const draw = () => bay(query('.os-wall'), palettesafe())
  const palettesafe = () => ([0, 1, 2].includes(palette) ? palette : 0)
  function prepare() {
    if (prepared) return
    prepared = true
    const shortcuts = Object.entries(labels)
      .map(([k, name]) => '<button data-app="' + k + '"><i>' + icon(k) + '</i>' + name + '</button>')
      .join('')
    root.innerHTML = `<canvas class="os-wall" aria-hidden="true"></canvas>
     <div class="sky-fx" aria-hidden="true">${Array.from({ length: 45 }, (_, i) => '<i style="left:' + (Math.abs(Math.sin(i * 35.17) * 3771) % 99) + '%;top:' + (Math.abs(Math.cos(i * 5.13) * 933) % 40) + '%;animation-delay:-' + i * 0.39 + 's"></i>').join('')}<b></b><u></u></div>
     <div class="shortcuts">${shortcuts}</div>
     <div class="os-start" hidden><input type="search" placeholder="${t('Apps suchen', 'Search apps')}"><h3>${t('Angeheftet', 'Pinned')}</h3><div>${shortcuts}</div><footer>Purple <button data-cmd="exit">${icon('power')} ${t('Zum Zimmer', 'Back to room')}</button></footer></div>
     <header>${ctl('exit', t('Zurück ins Zimmer', 'Back to the room'), 'back')}<strong>PurpleOS</strong><span class="os-date"></span><span class="os-tray">${icon('wifi')}<button data-cmd="volume" aria-expanded="false" title="${t('Lautstärke', 'Volume')}" aria-label="${t('Lautstärke', 'Volume')}">${horn}</button><time></time></span></header>
     <div class="os-volume" hidden>${slider('music', lang, true)}${slider('game', lang, true)}</div>
     <button hidden class="os-cat" aria-label="Miso" data-cmd="meow">ฅ^•ﻌ•^ฅ</button>
     <section class="os-window" hidden tabindex="-1" aria-labelledby="os-title"><div class="os-bar"><strong id="os-title"></strong>${ctl('min', t('Minimieren', 'Minimize'), 'down')}${ctl('max', t('Größe ändern', 'Resize'), 'expand')}${ctl('close', t('Schließen', 'Close'), 'close')}</div><div class="os-body"></div></section>
     <nav aria-label="Taskbar"><button data-cmd="start" aria-label="Start"><span class="win-icon"></span></button><button data-cmd="search">${icon('web')}${t('Suche', 'Search')}</button>${dock}</nav>`
    root.append(query('header'))
    draw()
    const speaker = query('[data-cmd=volume]')
    const show = () => (speaker.dataset.loud = loud(Math.max(level('music'), level('game'))))
    show()
    hear(show)
    hear(tune)
    wire(root, {
      done(which) {
        if (which === 'game') sample()
        // Spotify plays somewhere else. Not every device lets others change its volume.
        else if (remote.linked) remote.command('volume?volume_percent=' + level('music')).catch(() => {})
      }
    })
    query('.os-cat').hidden = !read('miso', false)
    const bar = query('.os-bar'),
      win = query('.os-window')
    bar.onpointerdown = (e) => {
      if (e.target.closest('button') || e.button !== 0 || win.classList.contains('large')) return
      const r = win.getBoundingClientRect()
      drag = [e.clientX - r.left, e.clientY - r.top]
      bar.setPointerCapture(e.pointerId)
    }
    bar.onpointermove = (e) => {
      if (!drag) return
      win.style.left = Math.max(0, Math.min(innerWidth - win.offsetWidth, e.clientX - drag[0])) + 'px'
      win.style.top = Math.max(47, Math.min(innerHeight - 130, e.clientY - drag[1])) + 'px'
      win.style.transform = 'none'
    }
    bar.onlostpointercapture = () => (drag = null)
    window.addEventListener('resize', () => {
      if (!root.hidden) {
        draw()
        win.removeAttribute('style')
      }
    })
    root.onkeydown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        if (!query('.os-start').hidden) query('.os-start').hidden = true
        else if (!query('.os-volume').hidden) {
          mixing(false)
          query('[data-cmd=volume]').focus({ preventScroll: true })
        }
        else if (!win.hidden) close()
        else back()
      }
    }
    const start = query('.os-start'),
      search = start.querySelector('input')
    search.oninput = () => {
      for (const btn of start.querySelectorAll('[data-app]'))
        btn.hidden = !btn.textContent.toLowerCase().includes(search.value.trim().toLowerCase())
    }
    search.onkeydown = (e) => {
      if (e.key === 'Enter') start.querySelector('[data-app]:not([hidden])')?.click()
    }
    root.onclick = click
  }
  function mixing(on) {
    query('.os-volume').hidden = !on
    query('[data-cmd=volume]').setAttribute('aria-expanded', String(on))
    if (on) query('.os-volume input').focus({ preventScroll: true })
  }
  function close(min = false) {
    query('.os-window').hidden = true
    if (!min) {
      selected = null
      query('.os-window').classList.remove('large')
    }
    const focus = opened
    opened = null
    update()
    if (focus) query('[data-app="' + focus + '"]').focus({ preventScroll: true })
  }
  function update() {
    for (const node of root.querySelectorAll('[data-app]')) {
      node.classList.toggle(
        'running',
        node.dataset.app === selected || (node.dataset.app === 'music' && !audio.paused)
      )
      node.setAttribute('aria-pressed', String(node.dataset.app === opened))
    }
    if (opened === 'music') {
      const spin = record.getAttribute('aria-pressed') === 'true'
      query('.os-vinyl').classList.toggle('spinning', spin)
      query('.os-song').textContent = track || items[index]?.name || t('Lichtspiel im Zimmer', 'Room lights')
      const button = query('[data-cmd=toggle]')
      button.innerHTML = icon(spin ? 'pause' : 'play')
      button.ariaLabel = spin ? 'Pause' : t('Abspielen', 'Play')
      query('[data-cmd=next]').disabled = !remote.linked && items.length < 2
    }
  }
  function playlist(i) {
    if (!items.length) return
    if (remote.linked) {
      remote.disconnect()
      track = ''
      if (opened === 'music') remote.panel(query('.connect'), error)
    }
    if (objectURL) URL.revokeObjectURL(objectURL)
    index = i % items.length
    objectURL = URL.createObjectURL(items[index])
    audio.src = objectURL
    audio.play().catch(() => {
      if (opened === 'music') query('.os-song').textContent = t('Datei nicht abspielbar', 'Unsupported audio file')
    })
  }
  audio.onended = () => playlist(index + 1)
  audio.onplay = () => {
    tune()
    if (!document.body.hasAttribute('data-arcade')) record.click()
    update()
  }
  record.addEventListener('click', () => {
    if (syncing) return
    if (remote.linked) {
      send(document.body.hasAttribute('data-arcade') ? 'play' : 'pause')
      if (prepared) update()
      return
    }
    if (!document.body.hasAttribute('data-arcade')) audio.pause()
    else if (items.length && audio.paused) audio.play().catch(() => {})
    if (prepared) update()
  })
  function open(name) {
    const win = query('.os-window'),
      panel = query('.os-body')
    query('#os-title').textContent = labels[name]
    const resume = selected === name
    opened = selected = name
    win.hidden = false
    if (!resume) {
      win.classList.remove('large')
      win.removeAttribute('style')
      panel.replaceChildren()
      if (name === 'files') {
        panel.innerHTML =
          Object.entries(names)
            .map(([k, title]) => line('go-' + k, k === 'drive' ? 'games' : k === 'chess' ? 'web' : 'files', title))
            .join('') + line('web', 'plus', t('Eigene Seite speichern', 'Save a website'))
      } else if (name === 'games') {
        panel.innerHTML =
          line('arena', 'play', 'Phase Shift · MOBA Trainer') +
          line('steam', 'games', 'Steam') +
          '<a class="os-row" href="https://discord.com/app" target="_blank" rel="noopener noreferrer">' +
          icon('games') +
          'Discord' +
          icon('out') +
          '</a>'
      } else if (name === 'web') {
        panel.innerHTML = `<form><input name="name" maxlength="52" placeholder="${t('Name', 'Title')}" aria-label="${t('Name', 'Title')}" required><input name="url" type="url" placeholder="https://" aria-label="URL" required pattern="https?://.+">${ctl('add', t('Speichern', 'Save'), 'plus')}</form><div class="os-links"></div>`
        const display = () => {
          const list = query('.os-links')
          list.replaceChildren()
          for (const [i, b] of bookmarks.entries()) {
            const li = document.createElement('div')
            li.innerHTML =
              '<a target="_blank" rel="noopener noreferrer"></a>' +
              ctl('delete-' + i, t('Löschen', 'Delete'), 'bin')
            li.firstChild.textContent = b.title
            li.firstChild.href = b.url
            list.append(li)
          }
        }
        display()
        panel.querySelector('form').onsubmit = (e) => {
          e.preventDefault()
          const f = e.target,
            u = new URL(f.elements.url.value)
          if (!['https:', 'http:'].includes(u.protocol)) return
          bookmarks.push({ title: f.elements.name.value.trim() || u.hostname, url: u.href })
          save('links', bookmarks)
          f.reset()
          display()
        }
      } else if (name === 'lights') {
        panel.innerHTML =
          '<div class="os-palette">' +
          [t('Violett', 'Violet'), t('Mondlicht', 'Moonlight'), t('Abendrot', 'Dusk')]
            .map(
              (l, i) => '<button data-cmd="sky-' + i + '" aria-pressed="' + (palette === i) + '">' + l + '</button>'
            )
            .join('') +
          '</div>' +
          slider('music', lang, true) +
          slider('game', lang, true)
        for (const which of ['reading', 'lantern', 'drapes', 'clock']) {
          const target = document.querySelector('#objects .' + which)
          panel.insertAdjacentHTML(
            'beforeend',
            '<button class="os-switch" data-cmd="room-' +
              which +
              '" aria-pressed="' +
              target.getAttribute('aria-pressed') +
              '">' +
              target.ariaLabel +
              '<i></i></button>'
          )
        }
      } else if (name === 'bin') {
        panel.innerHTML = query('.os-cat').hidden
          ? line('restore', 'plus', t('Miso.png wiederherstellen', 'Restore Miso.png'))
          : '<p>' + t('Der Papierkorb ist leer.', 'Trash is empty.') + '</p>'
      } else {
        panel.innerHTML = `<div class="os-player"><i class="os-vinyl"></i><strong class="os-song"></strong><div>${ctl('toggle', 'Play', 'play')}${ctl('next', t('Weiter', 'Next'), 'skip')}</div><label>${t('Eigene Musik öffnen', 'Open local music')}<input type="file" accept="audio/*" multiple></label><small>${t('Musik bleibt auf diesem Gerät.', 'Music stays on this device.')}</small></div><div class="connect"></div>`
        remote.panel(query('.connect'), error)
        send()
        panel.querySelector('input').onchange = (e) => {
          if (e.target.files.length) {
            items = [...e.target.files]
            playlist(0)
          }
        }
      }
      panel.scrollTop = 0
    }
    update()
    win.focus({ preventScroll: true })
  }
  function click(e) {
    const button = e.target.closest('button')
    if (deaf) tune()
    if (!e.target.closest('.os-volume')) mixing(button?.dataset.cmd === 'volume' && query('.os-volume').hidden)
    const start = query('.os-start')
    if (button?.dataset.cmd === 'start' || button?.dataset.cmd === 'search') {
      start.hidden = button.dataset.cmd === 'start' && !start.hidden
      if (!start.hidden) {
        const search = start.querySelector('input')
        search.value = ''
        search.oninput()
        search.focus()
      }
      return
    }
    if (!e.target.closest('.os-start') || button) start.hidden = true
    if (!button) return
    const a = button.dataset.cmd,
      k = button.dataset.app
    if (k) return opened === k && button.closest('nav') ? close(true) : open(k)
    if (a === 'arena') return play()
    if (a === 'exit') return back()
    if (a === 'max') query('.os-window').classList.toggle('large')
    if (a === 'min' || a === 'close') close(a === 'min')
    if (a === 'web') open('web')
    if (a === 'restore') {
      query('.os-cat').hidden = false
      save('miso', true)
      close()
    }
    if (a === 'meow') {
      button.textContent = button.textContent.includes('♥') ? 'ฅ^•ﻌ•^ฅ' : 'ฅ^♥ﻌ♥^ฅ'
      button.classList.toggle('jump')
    }
    if (a === 'toggle') record.click()
    if (a === 'next') remote.linked ? send('next') : playlist(index + 1)
    if (a === 'steam') {
      const url = 'https://store.steampowered.com/'
      if (!matchMedia('(hover:hover) and (pointer:fine)').matches)
        return window.open(url, '_blank', 'noopener,noreferrer')
      const cancel = () => {
        clearTimeout(wait)
        window.removeEventListener('blur', cancel)
        document.removeEventListener('visibilitychange', cancel)
      }
      const wait = setTimeout(() => {
        cancel()
        if (!document.hidden && document.hasFocus()) window.top.location.href = url
      }, 1800)
      window.addEventListener('blur', cancel)
      document.addEventListener('visibilitychange', cancel)
      try {
        window.top.location.href = 'steam://open/main'
      } catch {
        cancel()
        window.top.location.href = url
      }
    }
    if (a?.startsWith('go-')) project(a.slice(3))
    if (a?.startsWith('room-')) {
      const object = document.querySelector('#objects .' + a.slice(5))
      object.click()
      button.setAttribute('aria-pressed', object.getAttribute('aria-pressed'))
    }
    if (a?.startsWith('sky-')) {
      palette = Number(a.slice(4))
      save('sky', palette)
      draw()
      for (const b of root.querySelectorAll('[data-cmd^="sky-"]'))
        b.setAttribute('aria-pressed', String(b === button))
    }
    if (a?.startsWith('delete-')) {
      bookmarks.splice(Number(a.slice(7)), 1)
      save('links', bookmarks)
      selected = null
      open('web')
    }
  }
  return {
    prepare,
    show() {
      prepare()
      document.querySelector('main').inert = true
      root.hidden = false
      clock()
      clearInterval(timer)
      timer = setInterval(() => {
        clock()
        if (opened === 'music') send()
      }, 10000)
      query('[data-app="files"]').focus({ preventScroll: true })
    },
    hide() {
      root.hidden = true
      if (prepared) {
        query('.os-start').hidden = true
        mixing(false)
      }
      document.querySelector('main').inert = false
      clearInterval(timer)
      if (prepared && opened) close()
    }
  }
}
