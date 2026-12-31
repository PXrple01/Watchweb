// The style sheet of the browser version and the width of every letter. make/bundle.mjs puts both in here as text.
import { readFileSync } from 'node:fs'
export const sheet = readFileSync(new URL('../../phase-shift/style.css',import.meta.url),'utf8')
export const letters = JSON.parse(readFileSync(new URL('./letters.json',import.meta.url),'utf8'))
