import { faces, motion } from './motion.js'
import { geometry } from './geometry.js'
import { vertex, fragment, makePrint } from './materials.js'
import { names, propChoices } from './choices.js'

export { propChoices }

function build(gl,key,{edition=0,space=1}) {
  const program=gl.createProgram()
  const buffer=gl.createBuffer()
  const texture=gl.createTexture()

  function dispose() {
    gl.deleteBuffer(buffer)
    gl.deleteTexture(texture)
    gl.useProgram(null)
    gl.deleteProgram(program)
  }

  function compile(kind,source) {
    const shader=gl.createShader(kind)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
      throw new Error(gl.getShaderInfoLog(shader))
    }
  }

  try {
    compile(gl.VERTEX_SHADER,vertex(motion[key]))
    compile(gl.FRAGMENT_SHADER,fragment)
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
      throw new Error(gl.getProgramInfoLog(program))
    }
  } catch(error) {
    dispose()
    throw error
  }

  const mesh=geometry(key)
  const count=mesh.length/8
  gl.useProgram(program)
  gl.uniform1i(gl.getUniformLocation(program,'item'),Object.keys(names).indexOf(key))
  if(faces[key]){
    gl.uniform4fv(gl.getUniformLocation(program,'faceA'),faces[key][0])
    gl.uniform4fv(gl.getUniformLocation(program,'faceB'),faces[key][1])
  }
  const [phase,figure,border,turn]=['phase','figure','border','turn'].map(name=>gl.getUniformLocation(program,name))
  gl.uniform1f(gl.getUniformLocation(program,'edition'),edition)
  gl.uniform1f(gl.getUniformLocation(program,'space'),space)
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW)
  for(const [index,offset] of [0,3,6,7].entries()){
    gl.enableVertexAttribArray(index)
    gl.vertexAttribPointer(index,index<2?3:1,gl.FLOAT,false,32,offset*4)
  }
  gl.enable(gl.DEPTH_TEST)
  gl.bindTexture(gl.TEXTURE_2D,texture)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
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
      gl.uniform3f(phase,time,smooth(progress/.73),smooth((progress-.2)/.8))
      gl.uniform1f(turn,angle)
      if(unpacked){
        gl.uniform4f(figure,0,0,1,risen)
        gl.uniform1f(border,0)
        gl.drawArrays(gl.TRIANGLES,0,count)
        return
      }
      // The paper figure stands up first. Then it takes its colours and its depth, turns
      // out of the page and back again.
      const full=risen<1?smooth((risen-.24)/.76):1
      gl.uniform4f(figure,(1-springy(risen/.4))*Math.PI/2,-.75*Math.sin(Math.PI*full*full),.04+.96*smooth(full*1.7),full)
      if(full<.6){
        // The paper it is cut out of. It always lies behind the picture.
        gl.uniform1f(border,.05*(1-full/.6))
        gl.depthMask(false)
        gl.drawArrays(gl.TRIANGLES,0,count)
        gl.depthMask(true)
      }
      gl.uniform1f(border,0)
      gl.drawArrays(gl.TRIANGLES,0,count)
    },
    dispose
  }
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
// object needs, so nothing is cut off when you turn it.
export function createProp(canvas,id,variant=0,look={}) {
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
  if(!gl)return null
  const options=Object.hasOwn(propChoices,id)?propChoices[id]:propChoices.custom
  const key=(options[variant] || options[0]).key
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let episode, active=false, frame, rest, last, progress=0, time=0, target=0, riser, drawn, pace=1
  const pose={unpacked:false,angle:0,fresh:false}
  let model
  let print=makePrint(key)

  function halt() {
    cancelAnimationFrame(frame)
    clearTimeout(rest)
  }
  // How far it has risen from the page. An animation that is over or was taken back counts as 1.
  function risen() {
    const part=riser?.effect.getComputedTiming().progress ?? 1
    if(part===1)riser=null
    return part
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
    // Idle motion only needs 30 Hz. Respond at full frame rate during interaction.
    const dt=Math.max(0,Math.min(.09,(now-last)/1000))
    if(dt>0 && dt<.032 && !target && progress===0 && !reduced.matches && !pose.fresh){
      frame=requestAnimationFrame(redraw)
      return
    }
    last=now
    if(reduced.matches) progress=target
    else {
      progress=target?Math.min(1,progress+dt/.74):Math.max(0,progress-dt/.54)
      // After it has risen it starts to move slowly.
      pace=Math.min(1,pace+dt/1.2)
      time+=dt*pace*(1-smooth(progress/.32))
    }
    model.render(time,progress,1,pose)
    pose.fresh=false
    if(reduced.matches || target && progress===1)return
    if(!target && progress===0 && covered(canvas)) rest=setTimeout(refresh,200)
    else frame=requestAnimationFrame(redraw)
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
  function restore(){
    model=build(gl,key,look)
    repaint()
  }
  function lost(e){
    e.preventDefault()
    model=null
    halt()
  }

  try {
    restore()
  } catch(error) {
    console.warn('3D',error)
    model?.dispose()
    return null
  }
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
      pose.fresh=true
      if(reduced.matches)refresh()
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
      resize.disconnect()
      observer.disconnect()
      canvas.removeEventListener('webglcontextlost',lost)
      canvas.removeEventListener('webglcontextrestored',restore)
      document.removeEventListener('visibilitychange',refresh)
      reduced.removeEventListener('change',refresh)
      model?.dispose()
      model=null
      print=null
    }
  }
}
