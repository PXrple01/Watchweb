// Small ink cutouts in map coordinates. Only these pieces move, never the canvas.
const shapes = {
  star:'M50 0Q53 46 92 50Q53 53 50 100Q46 53 8 50Q46 46 50 0Z',
  bird:'M2 32Q28 21 50 51Q77 22 98 32Q63 43 50 73Q32 43 2 32Z',
  wave:'M0 55Q17 33 32 48T66 48T100 48Q83 68 64 54T31 56T0 55Z',
  cloud:'M1 60Q6 49 19 51Q20 38 38 43C46 24 68 28 72 46Q88 40 89 54Q94 54 99 60Q47 64 1 60Z',
  petal:'M19 11L40 21L39 4Q81 18 73 91Q15 79 19 11Z',
  ember:'M20 78L79 0L64 68L11 99Z',
  smoke:'M41 94Q29 82 40 66T37 38T53 3Q40 23 54 37T50 67T41 94Z',
  ring:'M50 3a47 47 0 1 0 .1 0ZM50 10a40 40 0 1 1-.1 0Z',
  rain:'M67 0L36 100L41 58Z',
  light:'M0 50L50 35L100 50L50 65Z'
}

export function breeze({sheet, air}, state, layer, scroll) {
  const [w,h] = sheet.size
  const here = sheet.places.find(p => p.id===state.here) ?? sheet.places[0]
  let i = 0, timer, frozenUntil = 0
  function drift(shape,x,y,size,ink,seconds,dx,dy,turn = 0,strength = .92) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg')
    const path = document.createElementNS(svg.namespaceURI,'path')
    if (shapes[shape]) svg.dataset.ink = shape
    path.setAttribute('d',shapes[shape] ?? shape)
    path.setAttribute('fill',ink)
    svg.setAttribute('viewBox','0 0 100 100')
    svg.append(path)
    const phase = i++*.381966 % 1
    path.style.animationDelay = -phase*seconds+'s'
    Object.assign(svg.style,{
      left:(x-size/2)/w*100+'%',top:(y-size/2)/h*100+'%',width:size/w*100+'%',height:size/h*100+'%',
      animationDuration:seconds+'s',animationDelay:-phase*seconds+'s'
    })
    for (const [key,value] of Object.entries({dx:dx/size*100+'%',dy:dy/size*100+'%',spin:turn+'deg',strength})) {
      svg.style.setProperty('--air-'+key,value)
    }
    layer.append(svg)
  }
  air({drift,here,w,h,places:sheet.places,tone:id => state.tones[id] ?? 0})

  // Touch scrolling can continue after the fingers lift. Wait until it has stopped.
  function pause(ms = 210) {
    if (!layer.childElementCount) return
    layer.classList.add('still')
    clearTimeout(timer)
    const now = performance.now()
    frozenUntil = Math.max(frozenUntil,now+ms)
    timer = setTimeout(() => layer.classList.remove('still'),frozenUntil-now)
  }
  const moving = () => pause()
  scroll.addEventListener('scroll',moving,{passive:true})
  return {
    pause,
    stop() {
      clearTimeout(timer)
      scroll.removeEventListener('scroll',moving)
      layer.replaceChildren()
    }
  }
}
