// Which files the bodies come from, and a short number for each group of them. When that is another one, they have to be made again.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const parts = {figures:['heroes.mjs','foes.mjs','bits.mjs'],worlds:['worlds.mjs'],menus:['menus.mjs','title.json']}
export const made = Object.fromEntries(Object.entries(parts).map(([file,names]) => {
  const from = [], follow = path => { if (from.includes(path)) return; from.push(path); for (const [,next] of readFileSync(path,'utf8').matchAll(/^import .*? from '(\.[^']+)'/gm)) follow(fileURLToPath(new URL(next,pathToFileURL(path)))) }
  for (const name of ['models.mjs',...names]) follow(fileURLToPath(new URL(name,import.meta.url)))
  const hash = createHash('sha256')
  for (const path of from.sort()) hash.update(readFileSync(path))
  return [file,hash.digest('hex').slice(0,16)]
}))
made.floors = createHash('sha256').update(readFileSync(new URL('floors.mjs',import.meta.url))).update(readFileSync(new URL('slabs.mjs',import.meta.url))).digest('hex').slice(0,16)
