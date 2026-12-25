import { faces, motion } from './motion.js'
import { geometry } from './geometry.js'
import { vertex, fragment, makePrint } from './materials.js'
import { names, propChoices } from './choices.js'
import { begin, busy, finish } from './programs.js'
import { later } from '../idle.js'

export { propChoices }

// The graphics chip needs a while to get ready for an object. So everything it has built stays
// with the canvas: the program and the shape of each object that was already shown on it.
const workshops=new WeakMap()
function workshop(canvas) {
  if(workshops.has(canvas))return workshops.get(canvas)
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
  if(!gl)return null
  const shop={gl,models:new Map(),page:null}
  workshops.set(canvas,shop)
  canvas.addEventListener('webglcontextlost',event=>{
    // Without this the browser would not bring it back.
    event.preventDefault()
    shop.models.clear()
    shop.page=null
  })
  return shop
}

// Begins to build an object and does not wait for the chip.
function order({gl,models},key) {
  let model=models.get(key)
  if(!model){
    model={program:begin(gl,vertex(motion[key]),fragment),mesh:geometry(key)}
    models.set(key,model)
  }
  return model
}
// Everything that has to wait until the program is there
function complete({gl},key,model) {
  finish(gl,model.program)
  const {program,mesh}=model, spot=name=>gl.getUniformLocation(program,name)
  gl.useProgram(program)
  gl.uniform1i(spot('item'),Object.keys(names).indexOf(key))
  if(faces[key]){
    gl.uniform4fv(spot('faceA'),faces[key][0])
    gl.uniform4fv(spot('faceB'),faces[key][1])
  }
  model.at=Object.fromEntries(['phase','figure','border','turn','edition','space'].map(name=>[name,spot(name)]))
  model.shape=gl.createVertexArray()
  model.count=mesh.length/8
  gl.bindVertexArray(model.shape)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW)
  for(const [index,offset] of [0,3,6,7].entries()){
    gl.enableVertexAttribArray(index)
    gl.vertexAttribPointer(index,index<2?3:1,gl.FLOAT,false,32,offset*4)
  }
  model.mesh=null
}

// Draws one object. "edition" and "space" are explained at "createProp".
function painter(shop,key,{edition=0,space=1}) {
  const {gl}=shop, {program,at,shape,count}=shop.models.get(key)
  gl.useProgram(program)
  gl.uniform1f(at.edition,edition)
  gl.uniform1f(at.space,space)
  gl.enable(gl.DEPTH_TEST)
  if(!shop.page){
    shop.page=gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D,shop.page)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  }
  return {
    print(page){
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,page)
      gl.generateMipmap(gl.TEXTURE_2D)
    },
    // "unpacked" is a figure out of a capsule. It is solid from the beginning and only gets its
    // colours. "angle" is how far it is turned.
    render(time,progress,risen=1,{unpacked=false,angle=0}={}){
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      if(risen<=0 && !unpacked)return
      gl.useProgram(program)
      gl.bindVertexArray(shape)
      gl.uniform3f(at.phase,time,smooth(progress/.73),smooth((progress-.2)/.8))
      gl.uniform1f(at.turn,angle)
      if(unpacked){
        gl.uniform4f(at.figure,0,0,1,risen)
        gl.uniform1f(at.border,0)
        gl.drawArrays(gl.TRIANGLES,0,count)
        return
      }
      // The paper figure stands up first. Then it takes its colours and its depth, turns
      // out of the page and back again.
      const full=risen<1?smooth((risen-.24)/.76):1
      gl.uniform4f(at.figure,(1-springy(risen/.4))*Math.PI/2,-.75*Math.sin(Math.PI*full*full),.04+.96*smooth(full*1.7),full)
      if(full<.6){
        // The paper it is cut out of. It always lies behind the picture.
        gl.uniform1f(at.border,.05*(1-full/.6))
        gl.depthMask(false)
        gl.drawArrays(gl.TRIANGLES,0,count)
        gl.depthMask(true)
      }
      gl.uniform1f(at.border,0)
      gl.drawArrays(gl.TRIANGLES,0,count)
    }
  }
}

const choice=(id,variant)=>{
  const options=Object.hasOwn(propChoices,id)?propChoices[id]:propChoices.custom
  return options[variant] || options[0]
}

// All series show their object on the same canvas, one after the other. The room of the
// capsules has one as well.
const canvases=new Map()
export function propCanvas(place='page') {
  let canvas=canvases.get(place)
  if(!canvas || workshops.get(canvas)?.gl.isContextLost()){
    canvas=document.createElement('canvas')
    canvas.setAttribute('aria-hidden','true')
    canvases.set(place,canvas)
  }
  canvas.hidden=false
  return canvas
}
// Gets it ready for the objects that you will probably see soon, see idle.js.
export function prepareProps(list) {
  const pieces=list.flatMap(({kind,variant})=>{
    const {key}=choice(kind,variant)
    return [
      ()=>{ const shop=workshop(propCanvas()); if(shop)order(shop,key) },
      ()=>{
        const canvas=propCanvas(), shop=workshop(canvas), model=shop?.models.get(key)
        if(!model || model.at)return
        if(busy(shop.gl,model.program))return false
        complete(shop,key,model)
        // The chip only finishes its work with the first picture. A tiny one is enough.
        if(canvas.isConnected)return
        if(canvas.width!==8)canvas.width=canvas.height=8
        const brush=painter(shop,key,{})
        brush.print(document.createElement('canvas'))
        brush.render(0,0,.5)
        shop.gl.flush()
      }
    ]
  })
  later('props',pieces)
}
// Paper that stands up swings a little too far and comes back.
function springy(p) {
  const x=Math.min(1,p)-1
  return 1+2.1*x**3+1.1*x**2
}
function smooth(p) {
  const x=Math.min(1,Math.max(0,p))
  return x*x*(3-2*x)
}

// Behind a dialog or the recorder nobody sees the idle motion.
const dialogs=document.getElementsByTagName('dialog'), rituals=document.getElementsByClassName('ritual')
const covered=canvas=>rituals.length>0 || [...dialogs].some(dialog=>dialog.open && !dialog.contains(canvas))

// The figures out of the capsules need two more details. "edition" is 0 for the object itself,
// 1 for a print in black and 2 for gold. "space" is how much larger the canvas is than the
// object needs, so nothing is cut off when you turn it. "failed" is called if the graphics chip
// cannot draw the object after all.
export function createProp(canvas,id,variant=0,look={}) {
  const shop=workshop(canvas)
  if(!shop || shop.gl.isContextLost())return null
  const {gl}=shop, {key}=choice(id,variant)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let episode, active=false, frame, rest, last, progress=0, time=0, target=0, riser, drawn, pace=1, coming
  const pose={unpacked:false,angle:0}
  let model
  let print=makePrint(key)
  // The object before this one does not belong here any more.
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)

  function halt() {
    cancelAnimationFrame(frame)
    clearTimeout(rest)
    rest=0
  }
  // How far it has risen from the page. An animation that is over or was taken back counts as 1.
  function risen() {
    const part=riser?.effect.getComputedTiming().progress ?? 1
    if(part===1)riser=null
    return part
  }
  // Behind something else it only looks from time to time whether it can go on.
  function wait() {
    rest=setTimeout(()=>covered(canvas)?wait():refresh(),200)
  }
  function redraw(now) {
    if(!model || !active || document.hidden)return
    const lift=risen()
    if(lift<1){
      if(lift!==drawn || pose.unpacked)model.render(time,progress,drawn=lift,pose)
      last=now
      pace=0
      frame=requestAnimationFrame(redraw)
      return
    }
    drawn=lift
    const dt=Math.max(0,Math.min(.09,(now-last)/1000))
    last=now
    if(reduced.matches) progress=target
    else {
      progress=target?Math.min(1,progress+dt/.74):Math.max(0,progress-dt/.54)
      // After it has risen it starts to move slowly.
      pace=Math.min(1,pace+dt/1.2)
      time+=dt*pace*(1-smooth(progress/.32))
    }
    model.render(time,progress,1,pose)
    if(reduced.matches || target && progress===1)return
    if(target || progress>0) frame=requestAnimationFrame(redraw)
    else if(covered(canvas)) wait()
    // Idle motion only needs 30 Hz. In between the browser has nothing to do.
    else rest=setTimeout(()=>{
      rest=0
      frame=requestAnimationFrame(redraw)
    },21)
  }
  function refresh() {
    halt()
    last=performance.now()
    redraw(last)
  }
  function repaint() {
    // The first number comes right after the model.
    if(!model || episode===undefined)return
    model.print(print(episode))
    refresh()
  }
  // Usually everything is there already. Otherwise the object comes as soon as the chip is done.
  function restore(){
    const built=order(shop,key)
    if(!built.at){
      if(busy(gl,built.program)){
        coming=setTimeout(restore,30)
        return
      }
      try {
        complete(shop,key,built)
      } catch(error) {
        console.warn('3D',error)
        shop.models.delete(key)
        setTimeout(()=>look.failed?.())
        return
      }
    }
    model=painter(shop,key,look)
    repaint()
  }
  function lost(){
    model=null
    clearTimeout(coming)
    halt()
  }
  restore()
  const resize=new ResizeObserver(()=>{
    const size=Math.min(1024,Math.round(canvas.clientWidth*Math.max(2,devicePixelRatio)))
    if(size && (canvas.width!==size || canvas.height!==size)){
      canvas.width=canvas.height=size
      refresh()
    }
  })
  const observer=new IntersectionObserver(([entry])=>{
    active=entry.isIntersecting
    refresh()
  })
  resize.observe(canvas)
  observer.observe(canvas)
  canvas.addEventListener('webglcontextlost',lost)
  canvas.addEventListener('webglcontextrestored',restore)
  document.addEventListener('visibilitychange',refresh)
  const font='700 91px "Barlow Condensed"'
  if(!document.fonts.check(font)){
    document.fonts.load(font).then(()=>{
      if(!model)return
      print=makePrint(key)
      repaint()
    }).catch(()=>{}) // Continue with the system font if the local font is unavailable.
  }
  reduced.addEventListener('change',refresh)
  return {
    setOpen(flag,instant=false) {
      if(!instant && target===Number(flag))return
      target=Number(flag)
      if(instant)progress=target
      refresh()
    },
    // Lets the object stand up from the page of a book while this animation runs, see popup.js.
    rise(animation) {
      riser=animation
      refresh()
    },
    // The same for a figure out of a capsule: it gets its colours while the animation runs.
    unpack(animation) {
      pose.unpacked=true
      riser=animation
      refresh()
    },
    turn(angle) {
      pose.angle=angle
      // At rest it would only draw again in a moment.
      if(!rest && !reduced.matches)return
      halt()
      redraw(performance.now())
    },
    // How it looks right now, as an ordinary picture.
    snapshot() {
      const picture=document.createElement('canvas')
      picture.width=picture.height=canvas.width
      model?.render(time,progress,risen(),pose)
      picture.getContext('2d').drawImage(canvas,0,0)
      return picture
    },
    setEpisode(value){
      if(value===episode)return
      episode=value
      repaint()
    },
    destroy(){
      halt()
      clearTimeout(coming)
      resize.disconnect()
      observer.disconnect()
      canvas.removeEventListener('webglcontextlost',lost)
      canvas.removeEventListener('webglcontextrestored',restore)
      document.removeEventListener('visibilitychange',refresh)
      reduced.removeEventListener('change',refresh)
      model=null
      print=null
    }
  }
}
