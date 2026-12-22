import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { extname, dirname, posix } from 'node:path'

// Follow the imports from app.js, so a new module needs no entry here.
const read = path => readFileSync(path, 'utf8')
const modules = new Set(['app.js'])
for (const path of modules) for (const [, name] of read(path).matchAll(/from '\.\/([^'/]+)'/g)) modules.add(name)

mkdirSync('dist', { recursive: true })
for (const path of ['index.html', 'style.css', ...modules, 'sw.js', 'manifest.webmanifest', 'icons', 'assets', 'props', 'vhs', 'data']) {
  cpSync(path, 'dist/' + path, { recursive: true })
}

// Also build a portable page. Embed the module graph with data URLs so file:
// works without running a server or relaxing browser security.
const types = {
  '.ttf':'font/ttf', '.webp':'image/webp', '.png':'image/png',
  '.svg':'image/svg+xml', '.json':'application/json'
}
const url = path => 'data:' + types[extname(path)] + ';base64,' + readFileSync(path).toString('base64')
const resolve = (path, rel) => posix.join(dirname(path), rel)
const styles = path => read(path).replace(/url\(["']?([^)"']+)["']?\)/g,
  (_, rel) => 'url(' + url(resolve(path, rel)) + ')')

function inlineImports(path) {
  return read(path).replace(/from '([.][^']+)'/g, (_, rel) => {
    const source = inlineImports(resolve(path, rel))
    return "from 'data:text/javascript;base64," + Buffer.from(source).toString('base64') + "'"
  })
}

const files = [
  'data/aniworld.json','data/guides.json','data/stickers.json',
  ...Object.keys(JSON.parse(read('data/aniworld.json'))).map(id=>'data/'+id+'.json'),
  ...['assets','props','vhs'].flatMap(dir=>readdirSync(dir)
    .filter(name=>/\.(png|webp)$|-kana\.svg$/.test(name)).map(name=>dir+'/'+name))
]
const assets = Object.fromEntries(files.map(path => [path, url(path)]))
assets['assets/icons.svg'] = ''
const sprite = read('assets/icons.svg').replace('<svg ', '<svg hidden style="display:none" ')
const notices = ['assets/barlowcondensed-license.txt','assets/manrope-license.txt','assets/lucide-license.txt','data/SOURCES.md']
  .map(read).join('\n')
const portable = read('index.html')
  .replaceAll('assets/tape.svg', url('assets/tape.svg'))
  .replace(/<link rel="(preload|manifest|apple-touch-icon)".*>/g, '')
  .replace(/<link rel="stylesheet" href="(.+?)">/g, (_, path) => '<style>' + styles(path) + '</style>')
  .replace('<body>', '<body>' + sprite)
  .replace('<script defer src="vhs/vhs.js"></script>', () =>
    '<script>window.kassettoAssets=' + JSON.stringify(assets) + ';\n' + read('vhs/vhs.js') + '</script>')
  .replace('<script type="module" src="app.js"></script>', () =>
    '<script type="module">' + inlineImports('app.js') + '</script>')
  .replace('</body>', () => '<script type="text/plain" id="licenses">' + notices + '</script></body>')
writeFileSync('dist/Kassetto.html', portable)
