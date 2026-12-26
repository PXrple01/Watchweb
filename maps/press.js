// The press: it loads the file of a series and prints its sheet. The map view uses it, and so
// does checks/map.cjs. What a file of a series has to bring along stands in AGENTS.md.
import { t } from '../ui.js'
import { hand, fineness } from './kit.js'
import { way as ways, creases, grain } from './paper.js'
import { cutOut, edge } from './figures.js'

// The portable page brings all files with it. Everywhere else they lie next to this one.
export const part = name => window.kassettoAssets?.['maps/'+name] ?? new URL(name,import.meta.url).href

const loaded = new Set()
async function fonts(list = {}) {
  await Promise.all(Object.entries(list).map(async ([family,file]) => {
    if (loaded.has(family)) return
    const face = new FontFace(family,`url(${file.startsWith('../') ? window.kassettoAssets?.[file.slice(3)] ?? new URL(file,import.meta.url).href : part(file)})`)
    document.fonts.add(await face.load())
    loaded.add(family)
  }))
}

// Everything that is the same for every print: the sheet with its places, the arcs, the places
// of the main story in their order and the way through them.
export async function prepare(show) {
  const {plan, draw, air, colors, look, fonts:faces} = await import(part(show.kind+'.js'))
  await fonts(faces)
  // Fonts of the page only load when something is written with them.
  await document.fonts.load(`${look.style || ''} 20px ${look.face}`).catch(() => {})
  const sheet = plan(show.arcs), arcs = new Map(show.arcs.map(arc => [arc.id,arc])), story = sheet.places.filter(({id}) => !arcs.get(id).extra)
  return {draw,air,colors,look,sheet,arcs,story,way:(sheet.way ?? ways)(story,sheet.via)}
}

// The last place of the main story that you have reached. The way is coloured up to there.
const reached = (story, {tones, here}) => Math.max(story.findIndex(({id}) => id===here),story.findLastIndex(({id}) => tones[id]>0),0)

// One print. "state" says how well you know every place and where you are, see survey() in
// atlas.js. "wanted" is the number of pixels for one unit of the sheet. The page breathes in
// every pause. The answer is the picture, the box that every place fills on the sheet, and the
// figures that stand up on it. "cut" prints one of them.
export async function press({draw, colors, look, sheet, arcs, story, way}, state, wanted, pause = async () => {}) {
  const [w,h] = sheet.size, fine = fineness(wanted,w*h), canvas = document.createElement('canvas'), pen = canvas.getContext('2d')
  canvas.width = Math.round(w*fine)
  canvas.height = Math.round(h*fine)
  pen.scale(fine,fine)
  const k = hand(pen,{fine,colors,seed:3,...look.hand}), seen = Object.values(state.tones).filter(tone => tone===1).length
  k.face = look.face
  k.style = look.style ?? ''
  k.stands = id => state.tones[id]>0 && !arcs.get(id).extra
  await draw(k,{...sheet,t,pause,way,tone:id => state.tones[id] ?? 0,count:reached(story,state)+1,arcs:[...arcs.values()],state,
    words:[t(`${seen} von ${arcs.size} Orten bereist`,`${seen} of ${arcs.size} places visited`)]})
  if (sheet.folds) creases(k,w,h,sheet.folds)
  const speckle = grain(k,w,h,look.grain)
  // The white edge belongs to the place.
  for (const id of new Set(k.figures.map(({id}) => id))) { const box = k.boxes.get(id); if (box) k.boxes.set(id,box.map((n,i) => i<2 ? n-edge : n+edge)) }
  return {canvas,boxes:k.boxes,figures:k.figures,fine,cut:(figure, sharp = fine) => cutOut(k,figure,sharp,speckle)}
}
