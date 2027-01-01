// What the bundle of the rules needs: which files of the browser version get another one in their place
import { fileURLToPath } from 'node:url'

const here = path => fileURLToPath(new URL('../'+path,import.meta.url))
export const rule = name => here("rules/"+name), game = name => here('../phase-shift/'+name)
// The style sheet and the letters are part of the file, because the rules cannot read files
const {extra,sheet,letters} = await import('../rules/texts.js')
const short = css => JSON.stringify(css.replace(/\/\*[^]*?\*\//g,'').replace(/\n\s*/g,'\n'))
const texts = {[rule('texts.js')]:`export const sheet = ${short(sheet)}, extra = ${short(extra)}\nexport const letters = JSON.parse(${JSON.stringify(JSON.stringify(letters))})`}
export const setup = {page:rule('page.js'),own:texts,instead:{[game('draw.js')]:rule('picture.js'),[game('sounds.js')]:rule('noise.js'),[game('fresh.js')]:rule('still.js')}}
