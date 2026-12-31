// The small picture of every ultimate ability. second: the other one of the same figure
export const ultPicture = (id, second) => new URL(`ults/${id}${second ? '-2' : ''}.webp`,import.meta.url).href
export const ultIcon = (id, second) => `<img class="phase-ult" src="${ultPicture(id,second)}" width="224" height="224" alt="" decoding="sync" draggable="false">`
