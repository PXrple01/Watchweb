// The picture of a manga is a page of a pop-up book. As soon as it is open everything on it
// stands up, one after the other: the figures of the picture, the title, the object as a figure
// of paper that turns into the real thing, the line with your progress and the buttons. Before
// the book closes all of it lies down again. reading.js opens and closes the book around it.
import { $ } from './ui.js'
import { glide, until } from './motion.js'
import { standing } from './depth.js'

const names = {
  title:'h1', object:'.prop', words:'.meter-text', rail:'.rail', done:'.rail span', reel:'.rail i',
  next:'.next', list:'.episodes', song:'.song', more:'.more'
}
const partsOf = scene => Object.fromEntries(Object.entries(names).map(([name,selector]) => [name,$(selector,scene)]))

// Strips of paper, and the edge that holds them: 50 is the lower one, -50 the upper one.
const strips = {title:50, words:50, next:-50, list:-50}
const hinge = (edge, degrees) => `perspective(560px) translateY(${edge}%) rotateX(${degrees}deg) translateY(${-edge}%)`
const coin = degrees => `perspective(260px) rotateY(${degrees}deg)`
// Paper swings a little too far before it comes to rest.
const unfold = (edge, before = '') => [
  {transform:before+hinge(edge,90),easing:'cubic-bezier(.3,.55,.35,1)'},
  {transform:before+hinge(edge,-6),easing:'ease-in-out',offset:.66},
  {transform:before+hinge(edge,0)}
]
// The place of the object in the picture, see .prop in style.css
const middle = 'translateY(-50%) '

// When each part begins, in milliseconds after the picture is open, and how long it takes.
// The button for the next chapter comes early. The object takes its time and is the last one.
const plan = {
  title:[40,680], object:[160,1600], line:[320,480], words:[380,460], reel:[380,260], roll:[500,900],
  next:[500,500], list:[590,500], song:[660,460], more:[700,460]
}
// The figures of the picture go first, those at the back before those at the front. Everything
// else waits a moment for them. A picture without figures does not need the time.
const figure = {duration:900, next:140, wait:300}
const waits = scene => standing(scene).length ? figure.wait : 0
// They turn around the line on which they stand, see "feet" in depth.js.
const upright = degrees => `perspective(1400px) rotateX(${degrees}deg)`
const away = [{visibility:'hidden'},{visibility:'hidden'}]
// From here on you can see all the buttons.
export const touchable = scene => plan.more[0]+160+waits(scene)

export function standUp(animate, scene, start) {
  const part = partsOf(scene), meter = $('.progress',scene)
  standing(scene).forEach((el,i) => {
    const delay = start+i*figure.next
    animate(el,away,until(delay))
    animate(el,[
      {transform:upright(90),easing:'cubic-bezier(.3,.55,.35,1)'},
      {transform:upright(-4),easing:'ease-in-out',offset:.7},
      {transform:upright(0)}
    ],{delay,duration:figure.duration,easing:'linear',fill:'backwards'})
  })
  start += waits(scene)
  // As soon as a part has come to rest it belongs to the page again. Nothing twitches later.
  const timing = (name, easing = glide) => ({delay:start+plan[name][0],duration:plan[name][1],easing,fill:'backwards'})
  // Until its turn a part is not there yet, also not for a finger.
  const appear = (name, frames, easing) => {
    animate(part[name],away,until(start+plan[name][0]))
    return animate(part[name],frames,timing(name,easing))
  }
  for (const [name,edge] of Object.entries(strips)) appear(name,unfold(edge),'linear')
  for (const name of ['song','more']) appear(name,[{transform:coin(90)},{transform:coin(0)}])
  // The object does it by itself, see props/index.js. Without WebGL it is a flat picture.
  const clock = appear('object',[{opacity:1},{opacity:1}],'linear')
  if (!part.object.rise(clock)) animate(part.object,unfold(50,middle),{...timing('object','linear'),duration:plan.title[1]})
  // A line is drawn, and a reel rolls along to your place. The numbers count with it.
  animate(part.rail,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{...timing('line'),pseudoElement:'::before'})
  animate(part.done,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],timing('roll'))
  appear('reel',[{scale:0},{scale:1}])
  const {left,rotate} = part.reel.style, way = parseFloat(left)/100*part.rail.clientWidth
  const roll = animate(part.reel,[{translate:-way+'px 0',rotate:'0deg'},{translate:'0 0',rotate}],timing('roll'))
  const count = () => {
    const done = roll.playState==='finished' ? 1 : roll.effect.getComputedTiming().progress ?? 1
    meter.count(done)
    if (done<1) requestAnimationFrame(count)
  }
  // They start when the reel does. Until then there is nothing to count.
  meter.count(0)
  animate(part.reel,[{opacity:1},{opacity:1}],{duration:1,delay:start+plan.roll[0],fill:'none'}).finished.then(count,() => {})
}

// The same way back, but quickly and all together.
export function lieDown(animate, scene, duration) {
  const part = partsOf(scene), timing = {duration,easing:'cubic-bezier(.5,0,.8,.5)'}
  const fold = (name, frame) => animate(part[name],[{transform:frame(0)},{transform:frame(90)}],timing)
  for (const [name,edge] of Object.entries(strips)) fold(name,degrees => hinge(edge,degrees))
  for (const el of standing(scene)) animate(el,[{transform:upright(0)},{transform:upright(90)}],timing)
  fold('object',degrees => middle+hinge(50,degrees))
  for (const name of ['song','more']) fold(name,coin)
  animate(part.rail,[{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{...timing,pseudoElement:'::before'})
  animate(part.done,[{transform:'scaleX(1)'},{transform:'scaleX(0)'}],timing)
  animate(part.reel,[{scale:1},{scale:0}],timing)
}
