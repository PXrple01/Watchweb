import { ambienceBus, soundOn, noise } from './sound.js'
import { icon, t } from './ui.js'

const {sin,cos,hypot,min}=Math
const preference='kassetto-city-audio'

// A source on the right moves to the left when we look back over our shoulder.
export function position([x,y,z],yaw,u,v,height,reach) {
  const dx=u-x, dz=v-z
  const distance=hypot(dx,dz,height-y)
  return [1/(1+(distance/reach)**2),(dx*cos(yaw)-dz*sin(yaw))/(1+distance)]
}

// The water, roof wind, passing carriages and stadium have separate envelopes.
// StereoPanner also folds down to mono on a single phone speaker.
function soundscape(out) {
  const ctx=out.context
  const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
  const data=buffer.getChannelData(0)
  for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
  const tracks=[]
  function bed(f,q) {
    const source=ctx.createBufferSource(), gain=ctx.createGain(), filter=ctx.createBiquadFilter()
    source.buffer=buffer
    source.loop=true
    filter.type='bandpass'
    filter.frequency.value=f
    filter.Q.value=q
    const pan=ctx.createStereoPanner()
    gain.gain.value=0
    source.connect(filter).connect(gain).connect(pan).connect(out)
    source.start(0,Math.random()*2)
    tracks.push(source)
    return {gain,pan,filter}
  }
  const swell=bed(495,.43), foam=bed(2050,.79), wind=bed(192,.92)
  const train=bed(145,1.3), crowd=bed(553,2.1), air=bed(1150,3.8)
  let beat=0
  return {
    listen(eye,yaw,rush,seconds) {
      const now=ctx.currentTime
      function mix(track,place,loud) {
        track.gain.gain.setTargetAtTime(place[0]*loud,now,.095)
        track.pan.pan.setTargetAtTime(place[1],now,.076)
      }
      const at=(x,z,h,r)=>position(eye,yaw,x,z,h,r)
      const water=eye[0]<-24 ? at(-29,13,0,11) : at(-3,12,0,7)
      const wave=(1+sin(now*1.6+.47*sin(.89*now)))*.5
      mix(swell,water,.14+.144*wave)
      mix(foam,water,.075*wave**2)
      mix(wind,[1,.27*sin(now*.83)],.044+.069*min(1,eye[1]/11)+.21*rush)
      wind.filter.frequency.setTargetAtTime(181+344*rush,now,.11)
      const rail=at(19.86*sin(.19*seconds+.48),.3,1.67,7)
      mix(train,rail,.38)
      if(now>beat && rail[0]>.03) {
        beat=now+.46
        noise(train.gain,now,.108,810,120,.32,{q:1.75})
        noise(train.gain,now+.103,.078,660,130,.18)
      }
      const people=eye[0]<-14 ? at(-20,12,.54,6) : eye[0]>13 ? at(20,-4,1.7,6) : at(3,6,.83,6)
      const murmur=.64+.18*sin(2.1*now)+.18*sin(3.38*now)
      mix(crowd,people,.23*murmur)
      mix(air,people,.078*murmur)
      crowd.filter.frequency.setTargetAtTime(448+118*murmur,now,.24)
    },
    stop(){
      for(const src of tracks) src.stop()
      out.disconnect()
    }
  }
}

export function cityAudio(after,signal) {
  let on=false, mix, last, timer
  try { on=localStorage.getItem(preference)==='on' } catch {}
  const row=document.createElement('button')
  row.className='row'
  row.id='city-audio'
  row.setAttribute('role','switch')
  row.innerHTML=icon('sound')+'<span>'+t('3D-Stadtklänge','3D city sounds')+'</span><b class="switch"></b>'
  after.after(row)
  function stop(){
    clearInterval(timer)
    mix?.stop()
    mix=null
  }
  const listen=(...args)=>{
    last=args
    mix?.listen(...last)
  }
  function update() {
    row.disabled=!soundOn() || !(window.AudioContext || window.webkitAudioContext)
    row.setAttribute('aria-checked',on && !row.disabled)
    if(!on || document.hidden || row.disabled) return stop()
    if(mix) return
    const bus=ambienceBus()
    if(!bus) return
    mix=soundscape(bus)
    if(last) mix.listen(...last)
    timer=setInterval(()=>{ if(last) mix?.listen(...last) },135)
  }
  row.onclick=()=>{
    on=!on
    try { localStorage.setItem(preference,on?'on':'off') } catch {}
    update()
  }
  document.addEventListener('visibilitychange',update,{signal})
  document.addEventListener('kassetto-sound',update,{signal})
  for(const name of ['pointerdown','keydown']) document.addEventListener(name,update,{signal,once:true})
  signal.addEventListener('abort',()=>{stop();row.remove()})
  update()
  return listen
}
