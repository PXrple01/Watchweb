// The style sheet of the browser version and the width of every letter. make/bundle.mjs puts both in here as text.
import { readFileSync } from 'node:fs'
const read = path => readFileSync(new URL(path,import.meta.url),'utf8')
export const sheet = read('../../phase-shift/style.css'), extra = read('./extra.css')
export const letters = JSON.parse(read('./letters.json'))
