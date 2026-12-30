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
    html[data-room01] { background:#7631b6!important;overflow:hidden!important }
    html[data-room01]>body { visibility:hidden!important }
    #room01-lobby { position:fixed;inset:0;width:100%;height:100%;border:0;display:block;z-index:2147483645;background:#7631b6 }
    #room01-curtain {position:fixed;inset:0;pointer-events:auto;z-index:2147483646;overflow:hidden;display:grid;place-items:center}
    #room01-curtain>i {position:absolute;inset:0;background:#110b28}
    #room01-curtain[data-shot=chess]>b {
      position:relative;display:block;aspect-ratio:1;
      width:calc(.8 * min(96vw,100dvh - 14px - env(safe-area-inset-bottom) - env(safe-area-inset-top)));
      background:center / auto 125% no-repeat;image-rendering:pixelated;
    }
    #room01-curtain[data-shot=kassetto]>i {background:radial-gradient(ellipse at center,#622572 0 16%,#441858 16% 32%,#2a103f 32% 51%,#170c2a 51%)}
    #room01-curtain[data-shot=kassetto]>b {display:block;position:relative;width:min(78vw,65vh,490px);aspect-ratio:2}
    #room01-curtain[data-shot=kassetto] svg {display:block;width:100%;height:auto;overflow:visible;stroke:none;shape-rendering:crispEdges}
    #room01-curtain .spool {transform-origin:center;transform-box:fill-box;animation:room-wind .88s linear infinite}
    @keyframes room-wind {to{transform:rotate(360deg)}}
    #room01-curtain[data-shot=drive]>i {background:#23113e}
    #room01-curtain[data-shot=drive] svg {display:block;width:100%;height:100%;stroke:none;fill:none;shape-rendering:crispEdges}
    #room01-curtain[data-shot=drive]>b {position:absolute;inset:0 auto 0 -14.1vw;width:14vw;background:#ffedc5;clip-path:polygon(25% 0,68% 0,63% 30%,100% 32%,69% 35%,60% 83%,90% 85%,58% 87%,46% 100%,0 100%)}
  `
  document.head.append(style)
  let curtain
  const shared = new URL('.', document.currentScript.src || location.href)
  const overhead = window.roomBoard || new URL('overhead.webp?pixel=1', shared).href
  // Bring the roofs on the play mat up to the skyline of the Fuldrive
  // title screen. Twin spires and road share its 1200 by 760 perspective.
  function town() {
    const tower = (x) => `<g transform="translate(${x} 0)">
      <path d="M-26 544V279H26V544Z" fill="#ffe2b7"/><path d="M12 279H26V544H12Z" fill="#b57582"/>
      <path d="M-30 279v-16h10v-10h10v-8h6v-29h8v29h6v8h10v10h10v16Z" fill="#441858"/>
      <path d="M0 217V191M-7 201H7M-31 319H31" fill="none" stroke="#ffe0a2" stroke-width="5"/>
      <path d="M-6 290h12v18H-6Z M-6 346h12v27H-6Z M-6 395h12v35H-6Z" fill="#472d58"/>
    </g>`
    const houses = [267,366,441,512,862,934,1012,1087].map((x,i) => {
      const h = [67,54,42,59,48,38,61,52][i]
      return `<g transform="translate(${x} ${540-h})"><path d="M-33 0H33V${h}H-33Z" fill="${i%2?'#ffcd9d':'#fff1c8'}"/>
        <path d="M-39 1L0 -33L39 1Z" fill="#df6864"/><path d="M-22 12h10v16h-10zM9 12h10v16H9z" fill="#391963"/></g>`
    }).join('')
    return `<svg viewBox="0 0 1200 760" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <pattern id="room-dusk" width="1200" height="760" patternUnits="userSpaceOnUse">
        <path fill="#391963" d="M0 0h1200v105H0z"/><path fill="#6534ad" d="M0 105h1200v81H0z"/>
        <path fill="#a049aa" d="M0 186h1200v84H0z"/><path fill="#d5627b" d="M0 270h1200v72H0z"/>
        <path fill="#ffab97" d="M0 342h1200v96H0z"/><path fill="#ffdcaf" d="M0 438h1200v322H0z"/>
      </pattern>
    </defs>
    <rect width="1200" height="760" fill="url(#room-dusk)"/>
    <path fill="#fff8cf" d="M738 200h76v10h24v12h17v18h18v26h12v24h6v58H661v-58h6v-24h12v-26h18v-18h17v-12h24Z"/>
    <path d="M646 282h105m87 24h78m-240 18h84" stroke="#f18687" stroke-width="6"/>
    <path d="M406 232h4v12h12v4h-12v12h-4v-12h-12v-4h12zM896 169h6v16h16v6h-16v16h-6v-16h-16v-6h16zM628 121h4v8h8v4h-8v8h-4v-8h-8v-4h8z" fill="#fff4cc"/>
    <g fill="none" stroke="#ffe0bf" stroke-linecap="round" stroke-width="3"><path d="M20 281H283M188 291H350M906 348H1148M861 356H965M323 141H510M855 96h97"/></g>
    <path d="M0 404h72v-16h54v-12h150v12h140v-16h88v-24h100v-12h112v18h90v24h94v12h54v-14h102v-23h65v-24h79v271H0Z" fill="#b24870"/>
    <path d="M0 460h88v-18h74v-15h141v10h60v20h162v-15h147v-25h130v-12h108v8h132v19h89v10h69v172H0Z" fill="#80358c"/>
    <g stroke="#170c2a" stroke-linejoin="round" stroke-width="3">
      ${houses}
      <path d="M699 394v-40h9v-21h13v-13h12v-8h32v8h12v13h14v21h8v117H699Z" fill="#6b4c77"/>
      <path d="M583 542V389L659 345 733 389V542Z" fill="#ffe6bf"/>
      <circle cx="659" cy="405" r="14" fill="#a16b83"/>
      <path d="M627 439v34M687 439v34" stroke-width="14"/><path d="M646 540V491Q658 463 671 491V540Z" fill="#563457"/>
      ${tower(584)}${tower(734)}
    </g>
    <path d="M0 540Q295 508 620 532T1200 520V670H0Z" fill="#622572"/>
    <path d="M0 586L1200 555V652H0Z" fill="#441858"/>
    <path d="M0 649H1200V760H0Z" fill="#302139"/>
    <path d="M0 648H1200" stroke="#e8a694" stroke-width="8"/>
    <path d="M60 690H1200" stroke="#ffe9c3" stroke-width="10" stroke-dasharray="56 26"/>
    </svg>`
  }
  function closeup(key) {
    const cover = document.createElement('div')
    cover.id = 'room01-curtain'
    cover.dataset.shot = key
    cover.setAttribute('aria-hidden', 'true')
    cover.append(document.createElement('i'))
    if (key === 'drive') cover.firstChild.innerHTML = town()
    const shot = document.createElement('b')
    if (key === 'chess') shot.style.backgroundImage = 'url("' + overhead + '")'
    if (key === 'kassetto') {
      const spool = (x) =>
        `<g transform="translate(${x} 77)"><circle r="49" fill="#12121c"/><circle r="37" fill="#3c3542" stroke="#181722" stroke-width="5"/><g class="spool"><circle r="22" fill="#fff3cc"/><circle r="13" fill="#171526" stroke="#a39888" stroke-width="6" stroke-dasharray="6 7.61"/></g><path d="M-45 0v-14h6v-12h8v-8h9v-6h14" fill="none" stroke="#e9ddff" stroke-opacity=".28" stroke-width="3"/></g>`
      shot.innerHTML = `<svg viewBox="0 0 500 250" xmlns="http://www.w3.org/2000/svg"><defs>
      <linearGradient id="tapeBody" x2="0" y2="100%"><stop stop-color="#6534ad"/><stop offset="1" stop-color="#23113e"/></linearGradient>
      <pattern id="rib" width="5" height="4" patternUnits="userSpaceOnUse"><path d="M0 0h3v4H0" fill="#15151f"/></pattern></defs>
      <rect x="3" y="12" width="494" height="246" rx="9" fill="#0b0912"/><rect x="3" y="3" width="494" height="244" rx="9" fill="url(#tapeBody)" stroke="#f6d2b6" stroke-width="3"/>
      <rect x="10" y="9" width="480" height="231" fill="url(#rib)"/><rect x="52" y="17" width="396" height="219" rx="10" fill="#391963" stroke="#0c0b10" stroke-width="3"/>
      ${spool(124)}${spool(376)}
      <path d="M190 61h120v29H190z" fill="#141420"/><path d="M200 65h100" stroke="#ead6c8" stroke-width="8" stroke-dasharray="2 7"/>
      <rect x="76" y="137" width="348" height="86" fill="#fff0d4" rx="3"/><path fill="#e95241" d="M76 137h348v8H76z"/><path fill="#ffb46f" d="M76 145h348v6H76z"/>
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
    // The light edge travels with the passing scenery. Only translation is
    // animated over the playing video, including on low power devices.
    const pass = [{ transform: 'translateX(114.1vw)' }, { transform: 'translateX(0)' }]
    animate(object, pass, 590, 0, 'cubic-bezier(.58,.03,.19,1)')
    return animate(back, pass, 590, 0, 'cubic-bezier(.58,.03,.19,1)')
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
      return animate(curtain, fade, 610, 30)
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
    const hints = new Set()
    window.roomPrepare = (key) => {
      if (hints.has(key) || !routes[key] || navigator.connection?.saveData) return
      hints.add(key)
      if (key === 'chess' && !reduced.matches) {
        const board = new Image()
        board.src = overhead
        board.decode().catch(() => {})
      }
      if (location.protocol === 'file:' || /(^|-)2g|3g/.test(navigator.connection?.effectiveType)) return
      const hint = document.createElement('link')
      hint.rel = 'prefetch'
      hint.href = '/' + routes[key] + '/?from=room01'
      document.head.append(hint)
    }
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
    if (document.querySelector(ready)) {
      watch.disconnect()
      reveal()
    }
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
