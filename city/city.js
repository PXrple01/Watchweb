import { cityAudio } from './city-audio.js'
import { venues } from './city-venues.js'
import { portal } from './city-portal.js'
import { doorPoint } from './city-doors.js'
import { cityModel, districts } from './city-worlds.js'
import { turntable } from './city-view.js'
import { isManga } from './tracker.js'
import { $, icon, t } from './ui.js'

const marks = {
  onepiece:'M12 8v13M8 11h8M3 14q1 6 9 7 8-1 9-7M3 18v-4h4m10 0h4v4M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  naruto:'M3 4q9 3 18 0M5 10h14m-11-4L6 21m10-15 2 15M12 6v4',
  bleach:'M4 20 18 3l3-.2-.3 3L4 20M4 13l7 7M3 3l6 6m6 6 6 6m-7-2 5-5',
  ippo:'M7 16 4 12V8Q4 3 9 3h7q4 0 4 4v4l-3 5v5H7ZM7 16h10M4 10l5 2V8',
  monster:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
  fmab:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6v6l4 2',
  shangrila:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z',
  aoashi:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7l5 4-2 5H9l-2-5ZM12 7V3M7 11 3 9m18 0-4 2m-2 5 2 3m-8-3-2 3',
  shadow:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11ZM17 3v6m-3-3h6',
  bluelock:'M12 2l9 5v10l-9 5-9-5V7ZM12 7l4 3v4l-4 3-4-3v-4Z',
  pickmeup:'M3 8l9-5 9 5-9 5ZM3 12l9 5 9-5M3 16l9 5 9-5',
  overgeared:'M2 5h20l-5 6h-2v5l4 3H5l4-3v-5H5Z'
}
let selected = '', override, pins = true

export function cities(root,shows,open) {
  const events = new AbortController()
  const hour = new Date().getHours()
  let night = override ?? (hour<6 || hour>=20)
  const button = (key,drawing,text)=>`<button class="city-${key}" aria-label="${text}" title="${text}">${icon(drawing)}</button>`
  const hint = t('Zum Drehen ziehen','Drag to rotate')
  const overview = t('Ganze Stadt','City overview')
  const choose = t('Viertel wählen','Choose district')
  root.innerHTML = `<section class="city">
    <div class="city-view">
      <div class="city-window">
        <canvas tabindex="0" role="img"></canvas>
        <div class="city-pins"></div>
        <button class="city-admit" hidden><span>${icon('ticket')}${t('Eintreten','Enter')}</span></button>
        <div class="city-switch">
          <button class="city-points">${icon('pin')}${t('Orte','Places')}</button>
        </div>
        <small>${icon('orbit')}${hint}</small>
        <div class="city-tools">
          ${button('less','minus',t('Verkleinern','Zoom out'))}
          ${button('more','plus',t('Vergrößern','Zoom in'))}
          ${button('reset','rotate-ccw',t('Ansicht zurücksetzen','Reset view'))}
        </div>
      </div>
    </div>
    <div class="city-desk">
      <h1>Kassetto City</h1>
      <div class="city-name">
        <small></small>
        <label><strong></strong>${icon('chevron-down')}<select aria-label="${choose}"></select></label>
      </div>
    </div>
  </section>`
  const get = selector=>$(selector,root)
  const select = get('select'), canvas = get('canvas')
  const points = get('.city-points'), layer = get('.city-pins')
  const home=$('nav a[href="#city"]')
  const original=home.innerHTML
  const light=document.createElement('button')
  light.className='row'
  light.setAttribute('role','switch')
  light.innerHTML=icon('moon')+'<span>'+t('Stadt bei Nacht','City at night')+'</span><b class="switch"></b>'
  $('#tint').after(light)
  events.signal.addEventListener('abort',()=>{
    light.remove()
    home.innerHTML=original
    home.classList.remove('city-return')
  })
  const listen=cityAudio($('#sound'),events.signal)
  const list = [...shows].sort((a,b)=>Number(isManga(a))-Number(isManga(b)))
  const plan=venues(list,districts)
  const cinema={id:'@cinema',kind:'custom',design:[0,2,0],name:'Kassetto Cinema',cinema:true}
  plan.sites.set(cinema.id,plan.theatre)
  list.push(cinema)
  const markers = []
  const admit = get('.city-admit'), city = get('.city')
  let passage
  let pending, hovering, current, tapping, travelling=false, checking=false
  const stopHover = ()=>{
    clearTimeout(pending)
    hovering=null
  }
  function hover(position,event) {
    if (event.pointerType!=='mouse' || event.buttons || travelling || selected) return
    if (hovering===position) return
    stopHover()
    hovering=position
    if (position) pending=setTimeout(()=>navigate(position),440)
  }
  function hit(event) {
    if (selected || travelling) return
    let best, score=1
    for (const {spot,pos} of markers) {
      if (!spot) continue
      const d=Math.hypot((event.clientX-spot.x)/spot.w,(event.clientY-spot.y)/spot.h)
      if (d<score) { score=d; best=pos }
    }
    return best
  }
  canvas.onpointermove=event=>{
    const over=hit(event)
    canvas.classList.toggle('over-place',!!over && !event.buttons)
    if(event.buttons) stopHover()
    else hover(over,event)
  }
  canvas.onpointerleave=stopHover
  canvas.onpointerdown=e=>{
    stopHover()
    tapping=e.isPrimary && [e.clientX,e.clientY]
  }
  canvas.onpointerup=e=>{
    if(!tapping || Math.hypot(e.clientX-tapping[0],e.clientY-tapping[1])>7) return
    const pos=hit(e)
    if (pos) navigate(pos)
    tapping=null
  }
  events.signal.addEventListener('abort',()=>{ stopHover(); passage?.remove() })
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && selected && !document.querySelector('dialog[open],#settings:not([inert])')) navigate(0)
  },{signal:events.signal})
  select.add(new Option(overview,''))
  list.forEach((show,i)=>{
    select.add(new Option(show.name,show.id))
    const district = plan.sites.get(show.id)
    if (!district) return
    const {x,y,z} = district
    const pin = document.createElement('button')
    pin.setAttribute('aria-label',show.name)
    if(show.cinema) pin.className='cinema-pin'
    pin.innerHTML = show.cinema ? icon('film') : Object.hasOwn(marks,show.kind) ? `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${marks[show.kind]}"/></svg>` : icon(isManga(show) ? 'book' : 'pin')
    pin.append(document.createElement('span'))
    pin.lastChild.textContent = show.name
    pin.onpointermove = event=>hover(i+1,event)
    pin.onpointerleave = stopHover
    pin.onclick = ()=>navigate(i+1)
    layer.append(pin)
    markers.push({pin,point:[x,y*1.52,z],district,pos:i+1})
  })
  // Keep the map readable at shallow angles, even if roofs overlap.
  let previous
  const view = turntable(canvas,events.signal,(project,near,arrived,flying)=>{
    travelling=flying
    city.classList.toggle('travelling',flying)
    city.classList.toggle('arrived',arrived)
    admit.hidden=!arrived || !current
    if (arrived && current) {
      const [x,y]=project(doorPoint(current,0,.68,.16))
      const [sx,sy]=project(doorPoint(current,.843,.77,.24))
      admit.style.left=100*x+'%'
      admit.style.top=100*y+'%'
      admit.style.setProperty('--dx',(sx-x)*canvas.clientWidth+'px')
      admit.style.setProperty('--dy',(sy-y)*canvas.clientHeight+'px')
    }
    layer.hidden = !pins || !!selected || flying
    if (selected || flying) return
    const width=canvas.clientWidth, height=canvas.clientHeight
    const positions = markers.map(({point})=>{
      const [x,y] = project(point)
      return [x*width,y*height]
    })
    if (previous && positions.every(([x,y],i)=>previous[i][0]===x && previous[i][1]===y)) return
    previous = positions.map(p=>p.slice())
    for(const marker of markers) {
      const {x,y,z}=marker.district
      const [cx,cy]=project([x,y*.68,z])
      const [rx,ry]=project([x+2.6,y*.68,z])
      const [sx,sy]=project([x,y*.68,z+2.6])
      const radius = Math.max(19,Math.hypot((cx-rx)*width,(cy-ry)*height),Math.hypot((cx-sx)*width,(cy-sy)*height))
      marker.spot={x:cx*width,y:cy*height,w:radius,h:radius*.89}
    }
    const gap = width>760 ? 42 : 36
    const bar=get('.city-switch').getBoundingClientRect()
    const bottom=get('.city-tools').getBoundingClientRect().top || height-63
    const floor=height<=590 && width>height ? bar.top+gap : bar.bottom+gap
    for(let n=0;n<6;n++) for(let i=0;i<positions.length;i++) {
      const a=positions[i]
      if (a[1]>-gap && a[1]<height+gap) a[1]=Math.min(bottom-5,Math.max(floor,a[1]))
      for(let j=0;j<i;j++) {
        const b=positions[j]
        const dx=a[0]-b[0], dy=a[1]-b[1] || .01, d=Math.hypot(dx,dy)
        if (d>=gap) continue
        const push=(gap-d)*.5/d
        a[0]+=dx*push
        a[1]+=dy*push
        b[0]-=dx*push
        b[1]-=dy*push
      }
    }
    markers.forEach(({pin},i)=>{
      const [x,y]=positions[i]
      pin.hidden=x<0 || x>width || y<0 || y>height
      pin.style.translate=Math.round(x)+'px '+Math.round(y)+'px'
      pin.classList.toggle('west',x<width*.28)
      pin.classList.toggle('east',x>width*.72)
    })
  },{labels:plan.labels,listen,annexCount:plan.annex.length})
  function lighting() {
    light.setAttribute('aria-checked',String(night))
    view.light(night)
  }
  function navigate(index,initial=false) {
    if (checking) return
    stopHover()
    admit.hidden=true
    canvas.classList.remove('over-place')
    const pos = (index+list.length+1)%(list.length+1)
    const show = list[pos-1]
    selected = select.value = show?.id ?? ''
    const district = show && plan.sites.get(show.id)
    current=district?.door
    passage?.remove()
    passage=current && portal(show,current)
    if (current) city.style.setProperty('--ticket','#'+current.light)
    layer.hidden=true
    if (initial) view.show(cityModel(plan),district,night)
    else view.focus(district)
    canvas.setAttribute('aria-label',(show?.name ?? 'Kassetto City')+' · '+hint+' · '+t('Pfeiltasten zum Drehen, + und − zum Zoomen','Arrow keys to rotate, + and − to zoom'))
    home.classList.toggle('city-return',!!show)
    home.innerHTML = show ? icon('arrow-left')+'<span>'+overview+'</span>' : original
    city.classList.toggle('visiting',!!show)
    points.hidden = !!show
    get('.city-desk').classList.toggle('overview',!show)
    get('h1').hidden = !!show
    get('strong').textContent = show?.name ?? choose
    const note = get('.city-name small')
    note.hidden=!!show
    if (!show) {
      const manga = shows.filter(isManga).length
      note.textContent = (shows.length-manga)+' Anime · '+manga+' Manga'
      return
    }
    if (!current) {
      selected = ''
      return open(show)
    }
    admit.querySelector('span').innerHTML=icon('ticket')+(show.cinema ? t('Kinoprogramm','Showtimes') : t('Eintreten','Enter'))
    admit.setAttribute('aria-label',show.name+' · '+t('Eintreten','Enter'))
    admit.onclick = ()=>{
      if (checking) return
      checking=true
      city.classList.add('checking')
      view.enter(animate=>{
        const landing=passage
        passage=null
        open(show,animate ? landing : null)
      },passage.through)
    }
  }
  select.onchange = ()=>navigate(select.selectedIndex)
  points.setAttribute('aria-pressed',String(pins))
  points.onclick = ()=>{
    pins = !pins
    points.setAttribute('aria-pressed',String(pins))
    layer.hidden = !pins || travelling
  }
  for(const link of document.querySelectorAll('header a[href="#city"]')) {
    link.addEventListener('click',e=>{
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      if (selected) navigate(0)
      else view.reset()
    },{signal:events.signal})
  }
  light.onclick = ()=>{ override = night = !night; lighting() }
  get('.city-reset').onclick = view.reset
  get('.city-less').onclick = ()=>view.magnify(1/1.2)
  get('.city-more').onclick = ()=>view.magnify(1.2)
  lighting()
  navigate(1+list.findIndex(show=>show.id===selected),true)
  return ()=>events.abort()
}
