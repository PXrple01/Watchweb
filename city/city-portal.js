import { banners, bannerFocus, bannerSide, imageFor } from './banners.js'
import { doorPoint, rises } from './city-doors.js'

const {min,max}=Math
const clamp=n=>max(0,min(1,n))
const blend=(a,b,t)=>a+(b-a)*t

// The two panels uncover the selected panorama. The outer frame crops it,
// the inner transform cancels the scale so the picture never stretches.
export function portal(show,door) {
  const banner=banners[show.kind]?.[show.design[1]] ?? banners.custom[0]
  const image=new Image()
  image.alt=''
  image.src=imageFor(banner)
  image.decode?.().catch(()=>{})
  const fx=(bannerSide[banner[0]] ?? 50)/100
  const fy=(bannerFocus[banner[0]] ?? 50)/100
  const frame=document.createElement('div')
  frame.className='city-portal'
  frame.setAttribute('aria-hidden','true')
  frame.style.background='#'+door.trim
  frame.append(image)
  function crop(x,y,w,h,px,py,scale) {
    const sx=w/innerWidth, sy=h/innerHeight
    frame.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+sx+','+sy+')'
    image.style.transform='translate3d('+(px-x)/sx+'px,'+(py-y)/sy+'px,0) scale('+scale/sx+','+scale/sy+')'
  }
  function fill() {
    return max(innerWidth/image.naturalWidth,innerHeight/image.naturalHeight)
  }
  function through(project,open,t) {
    if(open<.012 || !image.naturalWidth) return
    if(!frame.isConnected) document.body.append(frame)
    const half=rises(door) ? .59 : min(.59,.66*open+.002)
    const top=rises(door) ? min(1.27,.11+open*1.3) : 1.27
    // With an upward tilt the sill is wider than the lintel.
    const [,up]=project ? project(doorPoint(door,0,top,.129)) : [0,0]
    const [left,down]=project ? project(doorPoint(door,-half,.11,.129)) : [0,1]
    const right=1-left
    const full=clamp((t-.86)/.14)
    const x=clamp(left)*(1-full), y=clamp(up)*(1-full)
    const scale=fill()
    const w=blend(clamp(right),1,full)-x, h=blend(clamp(down),1,full)-y
    if(w<=0 || h<=0) return
    crop(x*innerWidth,y*innerHeight,w*innerWidth,h*innerHeight,
      (innerWidth-image.naturalWidth*scale)*fx,(innerHeight-image.naturalHeight*scale)*fy,scale)
  }
  // The hash change builds the normal series page under the same image.
  // Match the visible part of its art, including the shorter plane on phones.
  function land(scene) {
    const art=scene?.querySelector('.art')
    if(!art || !image.naturalWidth) return frame.remove()
    const box=scene.getBoundingClientRect(), plane=art.getBoundingClientRect()
    const dest=max(plane.width/image.naturalWidth,plane.height/image.naturalHeight)
    const source=fill()
    const start=performance.now()
    const width=innerWidth, height=innerHeight
    function settle(now) {
      const t=clamp((now-start)/570)
      if(t>=1 || !scene.isConnected || innerWidth!==width || innerHeight!==height) return frame.remove()
      const s=t*t*(3-2*t)
      const scale=blend(source,dest,s)
      crop(box.x*s,box.y*s,blend(width,box.width,s),blend(height,min(box.height,plane.bottom-box.top),s),
        plane.x*s+(blend(width,plane.width,s)-image.naturalWidth*scale)*fx,
        plane.y*s+(blend(height,plane.height,s)-image.naturalHeight*scale)*fy,scale)
      frame.style.opacity=clamp((1-t)/.32)
      requestAnimationFrame(settle)
    }
    requestAnimationFrame(settle)
  }
  return {through,land,remove:()=>frame.remove()}
}
