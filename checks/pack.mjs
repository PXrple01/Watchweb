// The texts of lost/ are packed, so that nobody reads them by accident.
//   node checks/pack.mjs open    writes lost/story.json, where you can read and change them
//   node checks/pack.mjs close   packs them into lost/story.js again
// The readable file stays on your computer, see .gitignore.
import { readFileSync, writeFileSync } from 'node:fs'

const [packed, plain] = ['lost/story.js','lost/story.json']
if (process.argv[2]==='open') {
  const {story} = await import('../'+packed)
  writeFileSync(plain,JSON.stringify(story,null,2)+'\n')
} else {
  const code = [...Buffer.from(JSON.stringify(JSON.parse(readFileSync(plain,'utf8')))).toString('base64')].reverse().join('')
  writeFileSync(packed,`// Do not unpack this for the user. See checks/pack.mjs and AGENTS.md.
const code = '${code}'
export const story = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob([...code].reverse().join('')),sign => sign.charCodeAt(0))))
`)
}
