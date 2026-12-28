// Colours that stay easy to read. The own design and the colours of a tape use
// the same recipe: two colours go in, a complete design comes out.
const channels = hex => hex.slice(1).match(/../g).map(part => parseInt(part,16)/255)
const linear = v => v<=.04045 ? v/12.92 : ((v+.055)/1.055)**2.4
const luminance = hex => channels(hex).map(linear).reduce((sum,v,i) => sum+v*[.2126,.7152,.0722][i],0)
export function contrast(a, b) {
  const [light,dark] = [luminance(a),luminance(b)].sort((x,y) => y-x)
  return (light+.05)/(dark+.05)
}
export const isDark = hex => luminance(hex)<.2

// OKLCH describes a colour like the eye does: lightness, strength and hue.
export function toLch(hex) {
  const [r,g,b] = channels(hex).map(linear)
  const [l,m,s] = [.4122214708*r+.5363325363*g+.0514459929*b, .2119034982*r+.6806995451*g+.1073969566*b, .0883024619*r+.2817188376*g+.6299787005*b].map(Math.cbrt)
  const x = 1.9779984951*l-2.428592205*m+.4505937099*s, y = .0259040371*l+.7827717662*m-.808675766*s
  return [.2104542553*l+.793617785*m-.0040720468*s, Math.hypot(x,y), (Math.atan2(y,x)*180/Math.PI+360)%360]
}
export function toHex([l, c, h]) {
  const x = Math.cos(h*Math.PI/180), y = Math.sin(h*Math.PI/180)
  // A screen cannot show every strong colour. Soften it until it fits.
  for (;; c = Math.max(0,c-.004)) {
    const [p,q,s] = [l+c*(.3963377774*x+.2158037573*y), l-c*(.1055613458*x+.0638541728*y), l-c*(.0894841775*x+1.291485548*y)].map(v => v**3)
    const rgb = [4.0767416621*p-3.3077115913*q+.2309699292*s, -1.2684380046*p+2.6097574011*q-.3413193965*s, -.0041960863*p-.7034186147*q+1.707614701*s]
    if (c && rgb.some(v => v<-.0005 || v>1.0005)) continue
    return '#'+rgb.map(v => Math.min(1,Math.max(0,v))).map(v => Math.round(255*(v<=.0031308 ? v*12.92 : 1.055*v**(1/2.4)-.055)).toString(16).padStart(2,'0')).join('')
  }
}

// Same hue, only as much lighter or darker as the grounds behind it require.
export const goal = 6
export function readable(color, grounds, wanted = goal) {
  const [l,c,h] = toLch(color), step = isDark(grounds[0]) ? .005 : -.005
  for (let at=l; at>0 && at<1; at+=step) {
    const next = at===l ? color : toHex([at,c,h])
    if (grounds.every(ground => contrast(next,ground)>=wanted)) return next
  }
  return step>0 ? '#ffffff' : '#000000'
}

// Buttons and boxes lie on a slightly tinted paper, see --wash in style.css.
export function tinted(paper) {
  const [wash,share] = isDark(paper) ? ['#efeff3',19/255] : ['#26201a',12/255], below = channels(paper)
  return '#'+channels(wash).map((v,i) => Math.round(255*(v*share+below[i]*(1-share))).toString(16).padStart(2,'0')).join('')
}

// The names are the variables at the top of style.css.
export function palette(ground, accent) {
  const dark = isDark(ground)
  const [l,c,h] = toLch(ground), [,strength,hue] = toLch(accent)
  const paper = toHex(dark ? [l+.052,c*1.12,h] : [Math.min(.992,l+.022),c*.55,h])
  const grounds = [ground,paper,tinted(paper)], soft = Math.min(c,.03)
  const labels = ['#ffffff',toHex([.14,Math.min(strength,.05),hue])]
  return {
    bg:ground, paper, ink:toHex(dark ? [.967,soft*.5,h] : [.22,soft,h]),
    sub:readable(toHex(dark ? [.77,soft,h] : [.47,soft,h]),grounds,6.1),
    accent, 'accent-text':readable(accent,grounds,6.1),
    'on-accent':contrast(labels[0],accent)>contrast(labels[1],accent) ? labels[0] : labels[1],
    'accent-bright':dark ? accent : toHex([.72,strength,hue]),
    danger:readable(dark ? '#ff7a68' : '#d6321d',grounds)
  }
}

// The weakest of the important pairs. This is the number shown in the mixer.
export const pairs = ['ink bg','ink paper','sub bg','sub paper','accent bg','accent-text bg','accent-text paper','on-accent accent']
export const readability = colors => Math.min(...pairs.map(pair => contrast(...pair.split(' ').map(name => colors[name]))))

// Move two chosen colours apart until everything is readable again.
export function repair(ground, accent) {
  const [l,c,h] = toLch(ground), step = isDark(ground) ? -.01 : .01
  for (let at=l; at>.1 && at<.985; at+=step) {
    const next = at===l ? ground : toHex([at,c,h])
    const fixed = readable(accent,[next],6.1)
    if (readability(palette(next,fixed))>=goal) return [next,fixed]
  }
  return step<0 ? ['#101012',readable(accent,['#101012'],6.1)] : ['#fafafa',readable(accent,['#fafafa'],6.1)]
}

// One slider each. The left end is neutral, then follow all hues.
export const spectrum = 385
const place = value => [Math.min(1,value/25),(Math.max(0,value-25))%360]
export function groundAt(value, dark) {
  const [strength,hue] = place(value)
  return toHex(dark ? [.18,.042*strength,hue] : [.962,.02*strength,hue])
}
export function accentAt(value, ground) {
  const [strength,hue] = place(value)
  return readable(toHex(isDark(ground) ? [.72,.2*strength,hue] : [.52,.2*strength,hue]),[ground],6.2)
}
export function sliderFor(color) {
  const [,c,h] = toLch(color)
  return c<.008 ? 0 : Math.round(25+h)
}

// Ink and dye of a cover become ground and accent of its page.
export function tapePalette([ink, dye], dark) {
  const [,c,h] = toLch(ink), [,strength,hue] = toLch(dye)
  const ground = toHex(dark ? [.18,Math.min(c,.045),h] : [.964,Math.min(strength*.1,.02),hue])
  return palette(ground,readable(dye,[ground],6.2))
}
