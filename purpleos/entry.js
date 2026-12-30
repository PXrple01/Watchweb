// Runs before the site's own entry point. Deep links, game positions, shared
// files and watchlist links go directly to their original destinations.
;(() => {
  const app = document.currentScript.dataset.room
  const routes = { chess: 'lucidchess', drive: 'Fuldrive', kassetto: 'Watchweb' }
  const arriving = new URLSearchParams(location.search).get('from') === 'room01'
  if (app !== 'hub' && app !== 'preview' && !arriving && (location.hash || location.search)) return
  const reduced = matchMedia('(prefers-reduced-motion:reduce)')
  const page = document.documentElement
  const style = document.createElement('style')
  style.textContent = `
    html[data-room01] { background:#09080c!important;overflow:hidden!important }
    html[data-room01]>body { visibility:hidden!important }
    #room01-lobby { position:fixed;inset:0;width:100%;height:100%;border:0;display:block;z-index:2147483645;background:#09080c }
    #room01-curtain {position:fixed;inset:0;pointer-events:auto;z-index:2147483646;overflow:hidden;display:grid;place-items:center}
    #room01-curtain>i {position:absolute;inset:0;background:#09080c}
    #room01-curtain[data-shot=chess]>b {
      position:relative;display:block;aspect-ratio:1;
      width:calc(.8 * min(96vw,100dvh - 14px - env(safe-area-inset-bottom) - env(safe-area-inset-top)));
      background:center / auto 125% no-repeat;
    }
    #room01-curtain[data-shot=kassetto]>i {background:radial-gradient(ellipse at center,#302132,#0b0a16 70%)}
    #room01-curtain[data-shot=kassetto]>b {display:block;position:relative;width:min(78vw,65vh,490px);aspect-ratio:2}
    #room01-curtain[data-shot=kassetto] svg {display:block;width:100%;height:auto;overflow:visible;stroke:none}
    #room01-curtain .spool {transform-origin:center;transform-box:fill-box;animation:room-wind .88s linear infinite}
    @keyframes room-wind {to{transform:rotate(360deg)}}
    #room01-curtain[data-shot=drive]>i {background:radial-gradient(ellipse at 68% 58%,#fffef1 0%,#ffe8b5 16%,#c16f50 42%,#321832 72%,#0a0a17 100%)}
    #room01-curtain[data-shot=drive]>b {position:absolute;width:135vw;height:2px;top:58%;transform:rotate(-5deg);background:#fff;box-shadow:0 0 16px 5px #fff3bd,0 0 75px 22px #ffc16f}
  `
  document.head.append(style)
  let curtain
  const overhead = window.roomBoard || '/Watchweb/purpleos/overhead.webp'
  function closeup(key) {
    const cover = document.createElement('div')
    cover.id = 'room01-curtain'
    cover.dataset.shot = key
    cover.setAttribute('aria-hidden', 'true')
    cover.append(document.createElement('i'))
    const shot = document.createElement('b')
    if (key === 'chess') shot.style.backgroundImage = 'url("' + overhead + '")'
    if (key === 'kassetto') {
      const spool = (x) =>
        `<g transform="translate(${x} 77)"><circle r="49" fill="#12121c"/><circle r="37" fill="#3c3542" stroke="#181722" stroke-width="5"/><g class="spool"><circle r="22" fill="#fff3cc"/><circle r="13" fill="#171526" stroke="#a39888" stroke-width="6" stroke-dasharray="6 7.61"/></g><path d="M-45 0a45 45 0 0 1 36-44" fill="none" stroke="#e9ddff" stroke-opacity=".28" stroke-width="3"/></g>`
      shot.innerHTML = `<svg viewBox="0 0 500 250" xmlns="http://www.w3.org/2000/svg"><defs>
      <linearGradient id="tapeBody" x2="0" y2="100%"><stop stop-color="#484555"/><stop offset="1" stop-color="#15131c"/></linearGradient>
      <pattern id="rib" width="5" height="4" patternUnits="userSpaceOnUse"><path d="M0 0h3v4H0" fill="#15151f"/></pattern></defs>
      <rect x="3" y="12" width="494" height="246" rx="9" fill="#0b0912"/><rect x="3" y="3" width="494" height="244" rx="9" fill="url(#tapeBody)" stroke="#696271" stroke-width="3"/>
      <rect x="10" y="9" width="480" height="231" fill="url(#rib)"/><rect x="52" y="17" width="396" height="219" rx="10" fill="#252532" stroke="#0c0b10" stroke-width="3"/>
      ${spool(124)}${spool(376)}
      <path d="M190 61h120v29H190z" fill="#141420"/><path d="M200 65h100" stroke="#ead6c8" stroke-width="8" stroke-dasharray="2 7"/>
      <rect x="76" y="137" width="348" height="86" fill="#fff0d4" rx="3"/><path fill="#ed442b" d="M76 137h348v8H76z"/><path fill="#ffb448" d="M76 145h348v6H76z"/>
      <g text-anchor="middle" fill="#191828"><text x="250" y="194" style="font:italic 1000 43px sans-serif;letter-spacing:-2px">KASSETTO</text><text x="250" y="215" style="font:bold 12px monospace;letter-spacing:4px">SP  /  ROOM 01  /  VHS</text></g></svg>`
    }
    cover.append(shot)
    page.append(cover)
    return cover
  }
  const ease = 'cubic-bezier(.22,.68,.18,1)'
  const fade = [{ opacity: 1 }, { opacity: 0 }]
  function animate(element, frames, duration, delay = 0, easing = ease) {
    if (!element?.animate) return Promise.resolve()
    return element.animate(frames, { duration, delay, easing, fill: 'both' }).finished.catch(() => {})
  }
  // Match the eight playable squares inside the wooden rim with the DOM board.
  // A new game is oriented white-upwards, but measure both corners to handle rotation.
  async function matchBoard(background, shot) {
    const find = (sq) => document.querySelector('.trainer-layout.sb [data-sq=' + sq + ']')
    const a = find('a8')?.getBoundingClientRect(),
      h = find('h1')?.getBoundingClientRect()
    const src = shot.getBoundingClientRect()
    if (!a?.width || !h?.width || !src.width) return animate(curtain, fade, 280)
    const x = (a.left + a.right + h.left + h.right) / 4 - src.left - src.width / 2
    const y = (a.top + a.bottom + h.top + h.bottom) / 4 - src.top - src.height / 2
    const scale = (Math.abs(a.x - h.x) + a.width) / (0.9 * src.width)
    const move = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')'
    animate(background, fade, 430, 90)
    await animate(
      shot,
      [
        { transform: 'none', clipPath: 'inset(0%)', opacity: 1 },
        { transform: move, clipPath: 'inset(5%)', opacity: 1, offset: 0.71 },
        { transform: move, clipPath: 'inset(5%)', opacity: 0 }
      ],
      790
    )
    const pawn = find('e4')
    if (pawn)
      pawn.animate?.([{ boxShadow: 'inset 0 0 0 3px #ffd787' }, { boxShadow: 'inset 0 0 0 0 transparent' }], {
        duration: 480
      })
  }
  async function depart(key) {
    curtain = closeup(key)
    const [back, object] = curtain.children
    if (key === 'chess') return animate(curtain, [{ opacity: 0 }, { opacity: 1 }], 220)
    if (key === 'kassetto') {
      animate(back, [{ opacity: 0 }, { opacity: 1 }], 270)
      return animate(
        object,
        [
          { transform: 'perspective(700px) translateY(28vh) rotateX(62deg) scale(.63)', opacity: 0 },
          { transform: 'none', opacity: 1 }
        ],
        460
      )
    }
    animate(
      object,
      [
        { opacity: 0, scale: '.05 1' },
        { opacity: 1, scale: '1 4' }
      ],
      405
    )
    return animate(
      back,
      [
        { clipPath: 'circle(0% at 68% 58%)', opacity: 0 },
        { opacity: 1, offset: 0.36 },
        { clipPath: 'circle(110% at 68% 58%)', opacity: 1 }
      ],
      410
    )
  }
  async function revealShot(key = app) {
    const [background, shot] = curtain.children
    if (key === 'chess') return matchBoard(background, shot)
    if (key === 'drive') {
      const sign = document.querySelector('#titel .tafel')
      sign?.animate?.([{ transform: 'translateX(-120%) rotate(-6deg)' }, { transform: 'none' }], {
        duration: 540,
        delay: 260,
        fill: 'backwards',
        easing: ease
      })
      animate(
        shot,
        [
          { opacity: 1, scale: '1 4' },
          { opacity: 0, scale: '1.4 24' }
        ],
        400
      )
      return animate(
        background,
        [
          { opacity: 1, scale: 1 },
          { opacity: 0, scale: 2.4 }
        ],
        660
      )
    }
    const tapes = [...document.querySelectorAll('.shelf .shelf-item')]
    const dest = tapes[0]?.querySelector('.kt-tape')?.getBoundingClientRect()
    if (!dest?.width) return animate(curtain, fade, 380)
    const src = shot.getBoundingClientRect()
    const dx = dest.x - src.x + (dest.width - src.width) / 2
    const dy = dest.y - src.y + (dest.height - src.height) / 2
    const move = 'translate(' + dx + 'px,' + dy + 'px) rotate(-90deg) scale(' + dest.height / src.width + ')'
    animate(background, fade, 470, 40)
    for (const [i, tape] of tapes.slice(0, 10).entries()) {
      tape.animate?.(
        [
          { opacity: 0, translate: i ? '0 32px' : '0 0' },
          { opacity: 1, translate: '0 0' }
        ],
        { duration: i ? 440 : 185, delay: i ? 140 + i * 46 : 494, fill: 'backwards', easing: ease }
      )
    }
    await animate(
      shot,
      [
        { transform: 'none', opacity: 1 },
        { transform: move, opacity: 1, offset: 0.78 },
        { transform: move, opacity: 0 }
      ],
      715,
      0,
      'cubic-bezier(.43,.02,.22,1)'
    )
  }
  if (app === 'hub') {
    window.roomNavigate = async (key) => {
      const url = new URL('/' + routes[key] + '/', location.protocol === 'file:' ? 'https://pxrple01.github.io' : location.origin)
      url.search = '?from=room01'
      url.hash = key === 'chess' ? '/training?tab=sandbox' : key === 'kassetto' ? 'watchlist' : ''
      if (!reduced.matches) await depart(key)
      location.assign(url)
    }
    addEventListener('pageshow', (e) => {
      if (e.persisted) curtain?.remove()
    })
    return
  }
  if (app === 'preview') {
    window.roomArrival = async (key, show) => {
      if (reduced.matches) return show()
      await depart(key)
      try {
        show()
        await new Promise((resolve) => requestAnimationFrame(resolve))
        await revealShot(key)
      } finally {
        curtain.remove()
      }
    }
    return
  }
  if (arriving) {
    const board = app === 'chess' && location.hash === '#/training?tab=sandbox'
    if ((app === 'chess' && !board) || (app === 'kassetto' && location.hash !== '#watchlist')) return
    if (!reduced.matches) curtain = closeup(app)
    else if (!board) return
    // Never leave a site masked when restoring from the back/forward cache or after a failed load.
    if (curtain) {
      setTimeout(() => curtain.remove(), 4200)
      addEventListener('pageshow', (event) => {
        if (event.persisted) curtain.remove()
      })
    }
    let opened = false
    const reveal = () => {
      if (opened) return
      opened = true
      if (board) {
        // Continue e2-e4 with the free board's tools. Leave custom positions alone.
        const panel = document.querySelector('.trainer-layout.sb')
        if (panel && location.hash === '#/training?tab=sandbox') {
          const find = (s) => panel.querySelector(s)
          if (
            find('[data-fen]')?.value.startsWith('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w ') &&
            find('[data-tool=wP]') &&
            find('[data-sq=e2]') &&
            find('[data-sq=e4]') &&
            find('[data-seg=sbturn] [data-value=b]')
          ) {
            find('[data-tool=wP]').click()
            find('[data-sq=e2]').click()
            find('[data-sq=e4]').click()
            find('[data-seg=sbturn] [data-value=b]').click()
          }
          find('.trainer-main')?.scrollIntoView({ block: 'center', behavior: 'instant' })
        }
      }
      if (!curtain?.isConnected) return
      requestAnimationFrame(() => requestAnimationFrame(() => revealShot().finally(() => curtain.remove())))
    }
    const ready = board
      ? '.trainer-layout.sb [data-fen]'
      : app === 'drive'
        ? '#titel .tafel'
        : '#library .shelf .kt-tape, #library .blank'
    const watch = new MutationObserver(() => {
      if (!document.querySelector(ready)) return
      watch.disconnect()
      reveal()
    })
    watch.observe(page, { subtree: true, childList: true })
    if(document.querySelector(ready)){watch.disconnect();reveal()}
    // When the connection is slow, let the app's own loading state through.
    // Keep observing the chessboard so the pawn still arrives on e4.
    setTimeout(() => {
      if (!board) watch.disconnect()
      if (!opened && curtain?.isConnected) animate(curtain, fade, 240).then(() => curtain.remove())
    }, 2950)
    if (board) setTimeout(() => watch.disconnect(), 20000)
    return
  }
})()
