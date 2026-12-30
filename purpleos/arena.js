// Responsive world coordinates. Rendering, input and frame rate are independent.
const white = '#ffffff',
  mint = '#5af4e1'
const ink = {
  ash: '#cad5ef',
  jump: '#ff6174',
  beam: '#cf86ff',
  fan: '#54ccff',
  dash: '#ffc15e',
  mine: '#74f299',
  nova: '#ff88bc',
  crown: '#ffd68a'
}
export const tiers = [
  [0, 'Iron'],
  [3000, 'Bronze'],
  [7000, 'Silver'],
  [12000, 'Gold'],
  [18000, 'Platinum'],
  [25000, 'Emerald'],
  [33000, 'Diamond'],
  [42000, 'Master'],
  [53000, 'Grandmaster'],
  [65000, 'Challenger']
]
export const rank = (score) => tiers.filter(([min]) => score >= min).at(-1)[1]
const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x)
function move(a, b, s) {
  const f = Math.min(1, s / Math.max(0.001, dist(a, b)))
  a.x += (b.x - a.x) * f
  a.y += (b.y - a.y) * f
}
function lineHit(a, b, c, r) {
  const x = b.x - a.x,
    y = b.y - a.y
  const t = clamp(((c.x - a.x) * x + (c.y - a.y) * y) / (x * x + y * y || 1), 0, 1)
  return Math.hypot(c.x - a.x - t * x, c.y - a.y - t * y) < r
}
const formations = [
  ['ash', 'jump', 'beam'],
  ['dash', 'ash', 'fan', 'jump'],
  ['mine', 'beam', 'fan', 'dash', 'ash']
]
const patterns = { nova: ['jump', 'fan', 'beam', 'fan'], crown: ['mine', 'dash', 'beam', 'fan'] }
export function arena(width = 960, height = 570) {
  const point = (x, y, r = 12) => ({ x: clamp(x, r, g.width - r), y: clamp(y, r, g.height - r) })
  const hero = { x: width / 2, y: height / 2, hp: 6, shield: 0, q: 0, d: 0, aa: 0 }
  const g = {
    hero,
    width,
    height,
    foes: [],
    missiles: [],
    fx: [],
    warnings: [],
    wave: 0,
    score: 0,
    wait: 0,
    elapsed: 0,
    focus: null,
    goal: null
  }
  // Keep the run and its telegraphs in place when the window changes shape.
  g.resize = (w, h) => {
    const sx = w / g.width,
      sy = h / g.height
    g.width = w
    g.height = h
    function fit(p, r = 0) {
      const x = p.x * sx,
        y = p.y * sy
      Object.assign(p, r ? point(x, y, r) : { x, y })
    }
    fit(hero, 12)
    if (g.goal) fit(g.goal, 12)
    for (const o of g.foes) fit(o, o.r)
    for (const p of [...g.missiles, ...g.fx, ...g.warnings]) {
      fit(p)
      if (p.target) {
        fit(p.target, p.skill === 'beam' ? 0 : p.source.r)
        if (p.skill === 'fan') p.a = angle(p, p.target)
      }
    }
  }
  function spark(x, y, color, r = 34, end = 0.28, kind = 'ring') {
    g.fx.push({ x, y, color, r, end, left: end, kind })
  }
  function spawn() {
    g.wave++
    const boss = g.wave % 4 === 0
    const level = Math.floor((g.wave - 1) / 4)
    const roster = boss ? [g.wave % 8 ? 'nova' : 'crown'] : [...formations[(g.wave - 1) % 4]]
    if (!boss) for (let i = 0; i < Math.min(3, level); i++) roster.push(Object.keys(ink)[(i + g.wave) % 6])
    const cx = g.width / 2,
      cy = g.height / 2
    roster.forEach((type, i) => {
      const a = (i / roster.length) * Math.PI * 2 + 0.42 * g.wave
      let b = point(cx + (cx - 75) * Math.cos(a), cy + (cy - 65) * Math.sin(a), 40)
      if (dist(hero, b) < 190)
        b = point(cx - ((cx * 2) / 3) * Math.cos(a + 0.48), cy - (cy - 81) * Math.sin(a + 0.48), 40)
      const max = boss ? 3 + level : ['mine', 'dash'].includes(type) ? 2 : 1
      g.foes.push({ ...b, type, r: boss ? 34 : 17, max, hp: max, cd: 0.64 + 0.43 * i, sequence: 0, hit: 0, boss })
      spark(b.x, b.y, ink[type], 57, 0.54)
    })
  }
  function select(pos, pad = 8) {
    return g.foes
      .filter((o) => o.hp > 0 && Math.max(Math.abs(pos.x - o.x), Math.abs(pos.y - o.y)) <= o.r + pad)
      .sort((a, b) => dist(pos, a) - dist(pos, b))[0]
  }
  g.order = (target, pad) => {
    g.focus = select(target, pad)
    g.goal = g.focus ? null : point(target.x, target.y)
    if (g.goal) spark(g.goal.x, g.goal.y, mint, 15, 0.34, 'mark')
  }
  function shoot(from, a, speed, color, r, kind) {
    const b = {
      x: from.x,
      y: from.y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      color,
      r,
      kind,
      left: kind === 'q' ? 0.82 : 5
    }
    if (kind === 'q') b.passed = new Set()
    if (kind === 'aa') b.lock = g.focus
    g.missiles.push(b)
  }
  g.cast = (key, pos) => {
    if (hero[key] > 0 || hero.hp <= 0) return
    const a = angle(hero, pos)
    if (key === 'd') {
      spark(hero.x, hero.y, '#ffe897', 48)
      const k = Math.min(192, dist(pos, hero))
      Object.assign(hero, point(hero.x + Math.cos(a) * k, hero.y + Math.sin(a) * k), {
        d: 6,
        shield: Math.max(hero.shield, 0.16)
      })
      g.goal = null
      spark(hero.x, hero.y, '#ffe897', 64)
    } else if (key === 'q') {
      hero.q = 1.65
      shoot(hero, a, 1030, mint, 10, 'q')
    }
  }
  function hit() {
    if (hero.shield > 0) return
    hero.hp--
    hero.shield = 0.82
    spark(hero.x, hero.y, ink.jump, 75, 0.38)
  }
  function wound(o, n) {
    if (o.hp <= 0) return
    o.hp -= n
    o.hit = 0.09
    if (o.hp > 0) return
    const reward = o.boss ? 750 : 100
    g.score += reward
    spark(o.x, o.y, ink[o.type], o.r * 2.7, 0.32)
    spark(o.x, o.y - 18, white, 0, 0.68, '+' + reward)
    if (g.focus === o) g.focus = null
  }
  function windup(o) {
    const skill = o.boss ? patterns[o.type][o.sequence++ % 4] : o.type
    const a = angle(o, hero)
    const end = { ash: 0.53, jump: 1.04, beam: 1.12, fan: 0.76, dash: 0.76, mine: 1.03 }[skill]
    const width = { ash: 31, jump: 88, beam: 35, fan: 200, dash: 25, mine: 57 }[skill] + (o.boss ? 12 : 0)
    const target =
      skill === 'dash'
        ? point(o.x + Math.cos(a) * 430, o.y + Math.sin(a) * 430, o.r)
        : skill === 'beam'
          ? { x: o.x + Math.cos(a) * 1200, y: o.y + Math.sin(a) * 1200 }
          : skill === 'ash'
            ? { x: o.x, y: o.y }
            : point(hero.x, hero.y, o.r)
    const w = { x: o.x, y: o.y, target, source: o, skill, a, width, end, left: end }
    g.warnings.push(w)
    if (skill === 'mine')
      for (const s of [-1, 1])
        g.warnings.push({ ...w, target: point(target.x + s * 112 * Math.sin(a), target.y - s * 112 * Math.cos(a)) })
    o.busy = end
    o.cd = end + (o.boss ? 0.48 : skill === 'ash' ? 0.58 : 1.8) * Math.max(0.62, 1 - g.wave * 0.025)
  }
  function resolve(w) {
    const { source: o, skill, target: b, width: r } = w
    if (skill === 'fan') {
      const n = o.boss ? 12 : 5
      for (let i = 0; i < n; i++)
        shoot(
          o,
          w.a + (o.boss ? (i * Math.PI) / 6 : (i - 2) * 0.24),
          220 + Math.min(105, g.wave * 8),
          ink.fan,
          7,
          'foe'
        )
    } else if (skill === 'beam' || skill === 'dash') {
      if (lineHit(o, b, hero, r + 9)) hit()
      if (skill === 'dash') Object.assign(o, b)
    } else {
      if (dist(hero, b) < r + 10) hit()
      if (skill === 'jump') Object.assign(o, b)
    }
    if (skill !== 'fan') g.fx.push({ ...w, end: 0.23, left: 0.23, kind: 'strike', color: ink[skill] })
  }
  g.tick = (dt) => {
    if (hero.hp <= 0) return
    g.elapsed += dt
    for (const k of ['aa', 'd', 'q', 'shield']) hero[k] = Math.max(0, hero[k] - dt)
    if (g.focus) {
      if (dist(g.focus, hero) > 275 + g.focus.r) move(hero, g.focus, 155 * dt)
      else if (!hero.aa) {
        hero.aa = 0.42
        shoot(hero, angle(hero, g.focus), 825, '#f8f6ff', 4, 'aa')
      }
    } else if (g.goal) {
      move(hero, g.goal, 155 * dt)
      if (dist(hero, g.goal) < 1) g.goal = null
    }
    for (const o of g.foes) {
      o.hit = Math.max(0, o.hit - dt)
      o.cd -= dt
      o.busy = Math.max(0, (o.busy || 0) - dt)
      if (o.busy > 0) {
        const leap = g.warnings.find((w) => w.source === o && w.skill === 'jump')
        if (leap) {
          const t = clamp((1 - leap.left / leap.end - 0.14) / 0.86, 0, 1)
          const k = t * t * (3 - 2 * t)
          o.x = leap.x + (leap.target.x - leap.x) * k
          o.y = leap.y + (leap.target.y - leap.y) * k
        }
        continue
      }
      const range = { ash: 32, jump: 260, beam: 975, fan: 500, dash: 385, mine: 480 }[o.type] || 330
      if (dist(o, hero) > range) move(o, hero, dt * ((o.type === 'ash' ? 109 : 67) + Math.min(32, g.wave * 5)))
      else if (o.cd <= 0) windup(o)
      for (const other of g.foes) {
        const d = dist(o, other)
        if (other !== o && d < o.r + other.r + 6 && d > 0) move(o, other, -65 * dt)
      }
      Object.assign(o, point(o.x, o.y, o.r))
    }
    for (const b of g.missiles) {
      const prev = { x: b.x, y: b.y }
      b.left -= dt
      if (b.lock) {
        if (b.lock.hp <= 0) {
          b.left = 0
          continue
        }
        move(b, b.lock, dt * 825)
        if (dist(b, b.lock) <= b.lock.r + 4) {
          wound(b.lock, 1)
          b.left = 0
        }
      } else {
        b.x += b.vx * dt
        b.y += b.vy * dt
        if (b.kind === 'foe') {
          if (lineHit(prev, b, hero, b.r + 10)) {
            hit()
            b.left = 0
          }
        } else
          for (const o of g.foes)
            if (!b.passed.has(o) && lineHit(prev, b, o, b.r + o.r)) {
              b.passed.add(o)
              wound(o, 1)
            }
      }
    }
    g.missiles = g.missiles.filter(
      (b) => b.left > 0 && b.x > -12 && b.x < g.width + 12 && b.y > -12 && b.y < g.height + 12
    )
    g.foes = g.foes.filter((o) => o.hp > 0)
    g.warnings = g.warnings.filter((w) => {
      if (w.source.hp <= 0) return false
      w.left -= dt
      if (w.left > 0) return true
      resolve(w)
      return false
    })
    g.fx = g.fx.filter((f) => (f.left -= dt) > 0)
    if (!g.foes.length && hero.hp > 0) {
      if (!g.wait) {
        g.score += 50
        g.wait = 1.48
        g.missiles = []
        g.focus = null
        if (g.wave % 2 === 0 && hero.hp < 6) {
          hero.hp++
          spark(hero.x, hero.y - 18, mint, 0, 0.92, '+1 HP')
        }
      } else if ((g.wait -= dt) <= 0) {
        g.wait = 0
        spawn()
      }
    }
  }
  spawn()
  return g
}

function render(ctx, g, aim) {
  const c = ctx,
    p = g.hero,
    TAU = Math.PI * 2
  c.clearRect(0, 0, g.width, g.height)
  function box(x, y, r, fill, border, weight = 2) {
    if (fill) {
      c.fillStyle = fill
      c.fillRect(x - r, y - r, r * 2, r * 2)
    }
    if (border) {
      c.strokeStyle = border
      c.lineWidth = weight
      c.strokeRect(x - r, y - r, r * 2, r * 2)
    }
  }
  function arc(x, y, r, col, len = 1, w = 2) {
    c.beginPath()
    c.arc(x, y, r, -1.571, len * TAU - 1.571)
    c.strokeStyle = col
    c.lineWidth = w
    c.stroke()
  }
  function segment(x, y, end, color, size) {
    c.strokeStyle = color
    c.lineWidth = size
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(end.x, end.y)
    c.stroke()
  }
  function zone(w, hit = false) {
    const b = w.target,
      col = ink[w.skill],
      r = w.width,
      t = 1 - w.left / w.end
    if (w.skill === 'dash' || w.skill === 'beam') {
      segment(w.x, w.y, b, hit ? col : col + '30', 2 * r)
      segment(w.x, w.y, b, hit ? white : col, hit ? 14 : 2)
      for (const i of [-1, 1]) {
        const x = Math.sin(w.a) * i * r * (1 - t),
          y = -Math.cos(w.a) * i * r * (1 - t)
        segment(w.x + x, w.y + y, { x: b.x + x, y: b.y + y }, col + 'dd', 2)
      }
    } else if (w.skill === 'fan') {
      const n = w.source.boss ? 12 : 5
      for (let i = 0; i < n; i++) {
        const a = w.a + (n === 5 ? (i - 2) * 0.24 : (i * TAU) / 12)
        segment(w.x, w.y, { x: w.x + r * Math.cos(a), y: w.y + r * Math.sin(a) }, col + '70', 2)
      }
    } else {
      c.fillStyle = hit ? col + 'a2' : col + '2a'
      c.beginPath()
      c.arc(b.x, b.y, r, 0, TAU)
      c.fill()
      arc(b.x, b.y, r, col + 'a9')
      arc(b.x, b.y, r, hit ? white : col, hit ? 1 : t, 4)
      arc(b.x, b.y, r * (hit ? t : 1 - t), col + 'bf', 1, 1)
      if (!hit) {
        segment(b.x - 6, b.y, { x: b.x + 6, y: b.y }, col, 2)
        segment(b.x, b.y - 6, { x: b.x, y: b.y + 6 }, col, 2)
      }
    }
  }
  for (const w of g.warnings) zone(w)
  for (const f of g.fx) {
    const t = f.left / f.end
    c.globalAlpha = t
    if (f.kind === 'strike') zone(f, true)
    else if (f.kind[0] === '+') {
      c.fillStyle = white
      c.textAlign = 'center'
      c.font = 'bold 17px Manrope,sans-serif'
      c.fillText(f.kind, f.x, f.y - (1 - t) * 34)
    } else arc(f.x, f.y, f.r * (f.kind === 'mark' ? t : 1 - t), f.color, 1, 3)
    c.globalAlpha = 1
  }
  if (g.goal) arc(g.goal.x, g.goal.y, 4, mint, 1, 2)
  const glyph = { ash: '×', jump: '⌃', beam: '✦', fan: '⋔', mine: '+', dash: '»', nova: '✧', crown: '♛' }
  for (const o of g.foes) {
    const { x, r, type } = o,
      col = ink[type]
    const leap = g.warnings.find((w) => w.source === o && w.skill === 'jump')
    const h = leap ? Math.sin((leap.left / leap.end) * Math.PI) * 50 : 0,
      y = Math.max(o.r + 9, o.y - h)
    box(x, o.y + 5, r + 1, '#00000080')
    if (g.focus === o) box(x, y, r + 6, null, white, 1.7)
    box(x, y, r + 2, col + '44')
    box(x, y, r, o.hit ? '#6c647b' : '#191927', col, 2)
    box(x, y, r - 4, '#272738', '#393847', 1)
    c.fillStyle = col
    c.font = 'bold ' + Math.round(r * 1.35) + 'px sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(glyph[type], x, y)
    const by = y - r - 10 < 0 ? y + r + 5 : y - r - 10
    c.fillStyle = '#484254'
    c.fillRect(x - r, by, r * 2, 4)
    c.fillStyle = col
    c.fillRect(x - r, by, (r * 2 * o.hp) / o.max, 4)
    if (o.max > 1 && o.max <= 12) {
      c.fillStyle = '#101226'
      for (let i = 1; i < o.max; i++) c.fillRect(x - r + (2 * r * i) / o.max - 1, by, 2, 4)
    }
  }
  for (const b of g.missiles) {
    if (b.kind === 'q') segment(b.x, b.y, { x: b.x - 0.05 * b.vx, y: b.y - 0.05 * b.vy }, mint + '98', 10)
    box(b.x, b.y, b.r + 3, b.color + '45')
    box(b.x, b.y, b.r, b.color)
  }
  box(p.x, p.y + 5, 12, '#00000090')
  box(p.x, p.y, 16, '#c4faff34')
  box(p.x, p.y, 11, white, '#cfeaff')
  segment(p.x - 9, p.y - 9, { x: p.x + 9, y: p.y - 9 }, '#eeffff', 2)
  if (p.shield) arc(p.x, p.y, 22, ink.jump, Math.min(1, p.shield / 0.82), 3)
  if (aim) {
    segment(p.x, p.y, { x: aim.x, y: aim.y }, '#ffffff42', 1)
    arc(aim.x, aim.y, 8, mint)
  }
}
// Only two numbers, shared by the standalone game and PurpleOS on this origin.
export function scoreBook(storage = () => window.localStorage) {
  const name = 'phase-shift.scores.v1'
  const valid = (n) => Number.isSafeInteger(n) && n >= 0
  let last = null, best = 0
  function read() {
    try {
      const row = JSON.parse(storage().getItem(name))
      if (valid(row?.last) && valid(row.best)) {
        last = row.last
        best = Math.max(best, row.best, last)
      }
    } catch {
      // Private browsing or a damaged record must not block a round.
    }
    return { last, best }
  }
  function save(points) {
    if (!valid(points)) return
    read()
    last = points
    best = Math.max(best, points)
    try {
      storage().setItem(name, JSON.stringify({ last, best }))
    } catch {
      // Keep session scores in memory when the browser refuses writes.
    }
  }
  return { read, save }
}

export function openArena(lang) {
  const t = (de, en) => (lang === 'en' ? en : de),
    desktop = document.querySelector('#desktop')
  const root = document.createElement('section')
  root.id = 'phase'
  root.tabIndex = -1
  const touch = matchMedia('(pointer:coarse)').matches
  root.innerHTML = `
 <div class="phase-wrap">
   <div class="phase-head"><b>PHASE <em>SHIFT</em></b><span data-hud="wave"></span><span data-hud="boss" hidden></span><strong data-hud="score"></strong><button data-act="pause" aria-label="Pause">Ⅱ</button></div>
   <div class="phase-field"><canvas aria-label="Phase Shift"></canvas><div class="phase-note"></div></div>
   <div class="phase-foot"><div class="phase-hp" aria-label="HP">${'<i></i>'.repeat(6)}</div><span class="phase-rank"></span><button data-skill="q">Q <span></span></button><button data-skill="d">D <span></span></button></div>
 </div>
 <svg class="phase-pointer" hidden aria-hidden="true" viewBox="0 0 24 24" width="24" height="24">
   <path d="M2 2 21 15 13 16 8 22Z" fill="#eafffb" stroke="#13122b" stroke-width="2" stroke-linejoin="round"/>
   <path d="m6 8 9 6-5 .5-1.6 3Z" fill="#26bca8"/>
 </svg>
 <div class="phase-cover"><div class="phase-card"></div></div>`
  if (desktop) desktop.inert = true
  document.body.append(root)
  const find = (s) => root.querySelector(s)
  const canvas = find('canvas'),
    ctx = canvas.getContext('2d')
  const veil = find('.phase-cover'),
    card = find('.phase-card'),
    note = find('.phase-note')
  const hp = [...root.querySelectorAll('.phase-hp i')],
    score = find('[data-hud=score]'),
    wave = find('[data-hud=wave]'),
    bossHp = find('[data-hud=boss]'),
    grade = find('.phase-rank')
  const skills = { q: find('[data-skill=q] span'), d: find('[data-skill=d] span') }
  let game = arena(),
    mode = 'start',
    frame,
    last,
    acc = 0,
    aim = { x: 650, y: 285 },
    hold,
    heldAt = 0
  const scores = scoreBook()
  let saved = 0
  const events = new AbortController()
  const on = (obj, name, fn, capture = false) => obj.addEventListener(name, fn, { capture, signal: events.signal })
  // Use CSS pixels for relative mouse deltas. Keep the HUD clickable at the
  // edges while commands in that area still reach the edge of the arena.
  const cursor = find('.phase-pointer')
  const canLock = !touch && !!root.requestPointerLock
  const locked = () => document.pointerLockElement === root
  let lockWanted = canLock, hadLock = false, denied = false
  let localX, localY, field, viewHeight, pendingCursor = false
  function moveCursor(x, y) {
    localX = clamp(x, 0, field.width - 1)
    localY = clamp(y, 0, viewHeight - 1)
    aim = pos({ clientX: localX, clientY: localY }, field)
    pendingCursor = true
  }
  function releaseMouse() {
    cursor.setAttribute('hidden', '')
    hadLock = false
    if (locked()) document.exitPointerLock()
  }
  function lockError() {
    if (mode !== 'play' || locked()) return
    denied = true
    pause()
  }
  function captureMouse() {
    if (!lockWanted) return
    field = canvas.getBoundingClientRect()
    viewHeight = root.clientHeight
    moveCursor(aim.x / game.width * field.width, field.top + aim.y / game.height * field.height)
    try {
      // Firefox and older Chromium releases can return void.
      root.requestPointerLock()?.catch(lockError)
    } catch {
      lockError()
    }
  }
  on(document, 'pointerlockerror', lockError)
  on(document, 'pointerlockchange', () => {
    if (locked()) {
      if (mode !== 'play') return releaseMouse()
      hadLock = true
      denied = false
      cursor.removeAttribute('hidden')
    } else if (hadLock) pause()
  })
  on(document, 'mousemove', (e) => {
    if (mode === 'play' && locked()) moveCursor(localX + e.movementX, localY + e.movementY)
  })
  function paint() {
    render(ctx, game, hold?.skill ? aim : null)
    if (pendingCursor && locked()) {
      cursor.style.transform = 'translate3d(' + (localX - 2) + 'px,' + (localY - 2) + 'px,0)'
      pendingCursor = false
    }
    const p = game.hero
    const put = (el, text) => {
      if (el.textContent !== text) el.textContent = text
    }
    put(score, String(game.score).padStart(5, '0'))
    put(wave, (game.wave % 4 ? t('Welle ', 'Wave ') : 'Boss ') + game.wave)
    const boss = game.foes[0]?.boss ? game.foes[0] : null
    if (bossHp.hidden === !!boss) bossHp.hidden = !boss
    if (boss) put(bossHp, boss.hp + ' / ' + boss.max + ' HP')
    put(grade, rank(game.score))
    hp.forEach((v, i) => {
      if (v.classList.contains('spent') !== i >= p.hp) v.classList.toggle('spent', i >= p.hp)
    })
    put(skills.q, p.q ? p.q.toFixed(1) : 'Shot')
    put(skills.d, p.d ? p.d.toFixed(1) : 'Flash')
    put(
      note,
      game.wait
        ? game.wave % 4 === 3
          ? t('Boss im Anflug', 'Boss incoming')
          : t('Welle geschafft', 'Wave clear')
        : ''
    )
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    // Equal physical scale on both axes keeps blocks square and circles round.
    const scale = Math.min(Math.sqrt((w * h) / (960 * 570)), Math.min(w, h) / 460)
    const density = Math.min(devicePixelRatio || 1, 2, Math.sqrt(8300000 / (w * h)))
    aim = { x: (aim.x * w) / scale / game.width, y: (aim.y * h) / scale / game.height }
    game.resize(w / scale, h / scale)
    canvas.width = Math.round(w * density)
    canvas.height = Math.round(h * density)
    if (locked()) {
      field = canvas.getBoundingClientRect()
      viewHeight = root.clientHeight
      moveCursor(localX, localY)
    }
    ctx.setTransform(canvas.width / game.width, 0, 0, canvas.height / game.height, 0, 0)
    canvas.parentElement.style.setProperty('--cell', scale * 30 + 'px')
    paint()
  }
  function run(now) {
    acc += Math.max(0, Math.min(0.2, (now - last) / 1000))
    last = now
    if (hold?.move && now - heldAt > 82) {
      game.order(aim)
      if (game.focus) hold = null
      heldAt = now
    }
    while (acc >= 1 / 120) {
      game.tick(1 / 120)
      acc -= 1 / 120
    }
    // Checkpoint only when the score changes, never on every animation frame.
    if (saved !== game.score) {
      saved = game.score
      scores.save(saved)
    }
    paint()
    if (game.hero.hp <= 0) return menu('end')
    frame = requestAnimationFrame(run)
  }
  function menu(state) {
    mode = state
    releaseMouse()
    hold = null
    cancelAnimationFrame(frame)
    veil.hidden = false
    find('.phase-wrap').inert = true
    const first = state === 'start',
      end = state === 'end'
    const legend = touch
      ? t(
          'Tippe auf Boden oder Gegner. Ziehe Q oder D zum Zielen und lass los.',
          'Tap ground or enemies. Drag Q or D to aim and release.'
        )
      : t(
          'Rechtsklick zum Laufen. Rechtsklick auf einen Gegner für automatische Angriffe.',
          'Right-click to move. Right-click an enemy to auto-attack.'
        )
    if (end && !saved) scores.save(0)
    const record = scores.read()
    const next = tiers.find(([n]) => n > game.score)
    card.innerHTML = `<div class="phase-logo"><i></i><i></i><i></i></div><small>${first ? 'MOBA TRAINER' : end ? t('DEIN ARENA-RANG', 'YOUR ARENA RANK') : 'PHASE SHIFT'}</small>
   <h1>${first ? 'PHASE <em>SHIFT</em>' : end ? rank(game.score) : 'Pause'}</h1>
   ${
     end
       ? `<p>${game.score} ${t('Punkte', 'points')} · ${next ? next[0] - game.score + ' ' + t('bis ', 'to ') + next[1] : t('Höchster Rang', 'Top tier')}</p>`
       : `<p>${legend}</p>
   <div class="phase-keys"><b>Q</b> Skillshot <b>D</b> Flash</div>`
   }
   ${record.last === null ? '' : `<div class="phase-scores">
     <span>${t('Letzter Score', 'Last score')} <b>${record.last}</b></span>
     <span>${t('Bestwert', 'Best score')} <b>${record.best}</b></span>
   </div>`}
   ${canLock ? `<label class="phase-lock"><input type="checkbox" ${lockWanted ? 'checked' : ''}>
     ${t('Maus im Spiel halten · Esc pausiert', 'Lock cursor to game · Esc pauses')}</label>` : ''}
   ${denied ? `<p role="status">${t('Der Browser hat die Maussperre blockiert. Versuche es erneut oder entferne das Häkchen.', 'Mouse lock was blocked. Try again or uncheck the option.')}</p>` : ''}
   <button class="phase-start" data-act="play">${first ? t('Runde starten', 'Play') : end ? t('Neue Runde', 'Play again') : t('Weiter', 'Resume')} →</button>
   <button data-act="fullscreen" hidden></button>
   <details><summary>${t('Ränge & Regeln', 'Ranks & rules')}</summary><div>${tiers.map(([n, s]) => '<span>' + s + ' <b>' + n + '</b></span>').join('')}</div>
   <p>${t('100 pro Gegner, 750 pro Boss, 50 pro Welle. Ein Balken pro Treffer. Gold und Grün brauchen zwei Treffer. Nach jeder zweiten Welle erhältst du ein Leben zurück (max. 6). Alle vier Wellen kommt ein Boss. Der erste hat drei Leben, jeder weitere eins mehr. Nur eine Einschätzung in Phase Shift.', '100 per enemy, 750 per boss, 50 per wave. One bar per hit. Gold and green take two hits. Recover one life every two waves (max. 6). Bosses appear every fourth wave, starting at three lives and gaining one each time. Ranks apply only to Phase Shift.')}</p></details>
   <button data-act="back">← PurpleOS</button>`
    if (!desktop) find('.phase-card [data-act=back]').hidden = true
    fullscreenLabel()
    veil.scrollTop = 0
    find('.phase-start').focus({ preventScroll: true })
  }
  function fullscreenLabel() {
    const button = find('[data-act=fullscreen]')
    if (!button || !document.fullscreenEnabled || !root.requestFullscreen) return
    button.hidden = false
    button.textContent =
      document.fullscreenElement === root ? t('Vollbild verlassen', 'Exit fullscreen') : t('Vollbild', 'Fullscreen')
  }
  on(document, 'fullscreenchange', fullscreenLabel)
  function resume() {
    if (mode === 'end' || mode === 'start') {
      saved = 0
      game = arena(game.width, game.height)
      aim = { x: game.width / 2 + 170, y: game.height / 2 }
    }
    lockWanted = !!find('.phase-lock input')?.checked
    denied = false
    mode = 'play'
    veil.hidden = true
    find('.phase-wrap').inert = false
    root.focus({ preventScroll: true })
    last = performance.now()
    acc = 0
    captureMouse()
    if (mode === 'play') frame = requestAnimationFrame(run)
  }
  function exit() {
    releaseMouse()
    if (!desktop) {
      game = arena(game.width, game.height)
      paint()
      return menu('start')
    }
    events.abort()
    cancelAnimationFrame(frame)
    root.remove()
    desktop.inert = false
    desktop.querySelector('[data-cmd=arena]')?.focus()
  }
  function pause() {
    if (mode === 'play') menu('pause')
  }
  function pos(e, b = canvas.getBoundingClientRect()) {
    return {
      x: clamp((e.clientX - b.left) / b.width, 0, 1) * game.width,
      y: clamp((e.clientY - b.top) / b.height, 0, 1) * game.height
    }
  }
  on(root, 'click', (e) => {
    const a = e.target.closest('button')?.dataset.act
    if (a === 'fullscreen') {
      const change = document.fullscreenElement === root ? document.exitFullscreen() : root.requestFullscreen()
      change.catch(() => {
        find('[data-act=fullscreen]').hidden = true
      })
    }
    if (a === 'back' && mode !== 'play') exit()
    if (a === 'play' && mode !== 'play') resume()
    if (a === 'pause') pause()
  })
  on(root, 'contextmenu', (e) => e.preventDefault())
  on(root, 'pointerdown', (e) => {
    if (mode !== 'play') return
    const button = (locked() ? document.elementFromPoint(localX, localY) : e.target)?.closest('button')
    const skill = button?.dataset.skill
    if (locked() && e.button === 0 && button) {
      if (button.dataset.act === 'pause') pause()
      else if (skill) game.cast(skill, aim)
      return
    }
    if (skill && e.button === 0) {
      hold = { skill, id: e.pointerId, x: e.clientX, y: e.clientY }
      root.setPointerCapture(e.pointerId)
    } else if (e.button === 2 || !button) {
      if (!locked()) aim = pos(e)
      if (e.button === 2 || e.pointerType !== 'mouse') {
        e.preventDefault()
        game.order(aim, e.pointerType !== 'mouse' ? 18 : 8)
        if (!game.focus) {
          heldAt = performance.now()
          hold = { move: true, id: e.pointerId }
          if (!locked()) root.setPointerCapture(e.pointerId)
        }
      }
    }
  })
  on(root, 'pointermove', (e) => {
    if (mode !== 'play' || locked()) return
    if (hold?.skill) {
      const x = e.clientX - hold.x,
        y = e.clientY - hold.y,
        h = Math.hypot(x, y)
      if (h > 6) aim = { x: game.hero.x + (200 * x) / h, y: game.hero.y + (200 * y) / h }
    } else aim = pos(e)
  })
  on(root, 'pointerup', (e) => {
    if (!hold || e.pointerId !== hold.id) return
    if (hold.skill && mode === 'play') game.cast(hold.skill, aim)
    if (
      !locked() && hold.move &&
      mode === 'play' &&
      (e.clientX < 0 || e.clientY < 0 || e.clientX >= innerWidth || e.clientY >= innerHeight)
    )
      game.order(pos(e))
    hold = null
  })
  on(root, 'pointercancel', () => (hold = null))
  on(
    window,
    'keydown',
    (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
      const k = e.key.toLowerCase()
      if (k === 'escape' || k === 'q' || k === 'd') {
        e.preventDefault()
        e.stopImmediatePropagation()
        if (k === 'escape') return mode === 'play' ? pause() : mode === 'pause' ? resume() : exit()
        if (mode === 'play') game.cast(k, aim)
      }
    },
    true
  )
  on(window, 'resize', resize)
  on(window, 'blur', pause)
  on(document, 'visibilitychange', () => {
    if (document.hidden) pause()
  })
  if (desktop) on(window, 'pagehide', exit)
  resize()
  menu('start')
}
