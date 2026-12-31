// The comic look: a thick black line around everything that stands on the field and in the menus.
export const ink = '#05050c'

// The drawing s (parts of an SVG) all in black and wider by w on every side. It belongs below the drawing itself.
export const outline = (s, w) => `<g fill="${ink}" stroke="${ink}" stroke-width="${+(2*w).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round">${s
  .replace(/stroke-width="([\d.]+)"/g,(_, n) => `stroke-width="${+(+n+2*w).toFixed(2)}"`)
  .replace(/ stroke="(?!none)[^"]*"/g,` stroke="${ink}"`).replace(/ fill="(?!none)[^"]*"/g,'')}</g>`
// Thin lines around every part of it that ends with its colour
export const lines = (s, w) => s.replace(/(fill="(?!none)[^"]*")\/>/g,`$1 stroke="${ink}" stroke-width="${+w.toFixed(2)}" stroke-linejoin="round" paint-order="stroke"/>`)
