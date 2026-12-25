import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { extname, dirname, posix } from 'node:path'

// Follow the imports from app.js, so a new module needs no entry here.
const read = path => readFileSync(path, 'utf8')
const modules = new Set(['app.js'])
for (const path of modules) for (const [, name] of read(path).matchAll(/from '\.\/([^'/]+)'/g)) modules.add(name)

// The service worker compares the fingerprints and only loads what changed. GitHub Pages
// publishes the files as they are, so the list belongs into the source as well.
const pages = ['index.html', 'style.css', ...modules, 'manifest.webmanifest']
const folders = ['icons', 'assets', 'depth', 'props', 'vhs', 'books', 'cabinet', 'quiz', 'data', 'rewind', 'maps', 'soundtrack']
const shipped = [...pages, ...folders.flatMap(dir => readdirSync(dir).filter(name => !/\.(txt|md)$/.test(name)).map(name => dir + '/' + name))].sort()
const print = path => createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 10)
writeFileSync('sw.js', read('sw.js').replace(/const files = \{[^]*?\n\}/,
  () => 'const files = {\n' + shipped.map(path => `  '${path}':'${print(path)}'`).join(',\n') + '\n}'))

mkdirSync('dist', { recursive: true })
for (const path of [...pages, 'sw.js', ...folders]) {
  cpSync(path, 'dist/' + path, { recursive: true })
}

// Also build a portable page. Embed the module graph with data URLs so file:
// works without running a server or relaxing browser security.
const types = {
  '.woff2':'font/woff2', '.webp':'image/webp', '.png':'image/png',
  '.svg':'image/svg+xml', '.json':'application/json', '.mp3':'audio/mpeg'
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
  'data/aniworld.json','data/manga.json','data/guides.json','data/stickers.json',
  ...Object.keys(JSON.parse(read('data/aniworld.json'))).map(id=>'data/'+id+'.json'),
  ...['assets','depth','props','vhs','books','cabinet'].flatMap(dir=>readdirSync(dir)
    .filter(name=>/\.(png|webp)$|-(kana|logo)\.svg$/.test(name)).map(name=>dir+'/'+name))
]
const assets = Object.fromEntries(files.map(path => [path, url(path)]))
// The recap loads its editions when they are opened. Here they come along as addresses, too.
const text = (type, source) => `data:text/${type};base64,` + Buffer.from(source).toString('base64')
for (const name of readdirSync('rewind')) {
  const path = 'rewind/' + name
  if (name.endsWith('.woff2')) assets[path] = url(path)
  if (name.endsWith('.css')) {
    assets[path] = text('css', styles(path))
    const edition = path.replace('.css', '.js')
    if (name !== 'rewind.css') assets[edition] = text('javascript', inlineImports(edition))
  }
}
for (const name of ['index', 'facts', 'souvenirs', 'editions']) assets[`rewind/${name}.js`] = text('javascript', inlineImports(`rewind/${name}.js`))
// So do the maps.
for (const name of readdirSync('maps')) {
  const path = 'maps/' + name
  if (name.endsWith('.woff2')) assets[path] = url(path)
  if (name.endsWith('.css')) assets[path] = text('css', styles(path))
  if (name.endsWith('.js') && !['kit.js', 'motifs.js', 'paper.js', 'press.js', 'figures.js'].includes(name)) assets[path] = text('javascript', inlineImports(path))
}
// And the room for the figures.
assets['cabinet/index.js'] = text('javascript', inlineImports('cabinet/index.js'))
assets['cabinet/room.css'] = text('css', styles('cabinet/room.css'))
// The room of the quiz.
assets['quiz/index.js'] = text('javascript', inlineImports('quiz/index.js'))
assets['quiz/quiz.css'] = text('css', styles('quiz/quiz.css'))
// The same for the songs: their window, and the instruments of every band.
assets['soundtrack/index.js'] = text('javascript', inlineImports('soundtrack/index.js'))
assets['soundtrack/soundtrack.css'] = text('css', read('soundtrack/soundtrack.css'))
for (const name of readdirSync('soundtrack')) if (/\.(mp3|json)$/.test(name)) assets['soundtrack/' + name] = url('soundtrack/' + name)
const notices = ['assets/barlowcondensed-license.txt','assets/manrope-license.txt','assets/lucide-license.txt','rewind/licenses.txt','maps/licenses.txt','soundtrack/licenses.txt','data/SOURCES.md']
  .map(read).join('\n')
const portable = read('index.html')
  .replaceAll('assets/tape.svg', url('assets/tape.svg'))
  .replace(/<link rel="(preload|modulepreload|manifest|apple-touch-icon)".*>/g, '')
  .replace(/<link rel="stylesheet" href="(.+?)"(.*?)>/g, (_, path, more) => `<style${more}>${styles(path)}</style>`)
  .replace('<script defer src="vhs/vhs.js"></script>', () =>
    '<script>window.kassettoAssets=' + JSON.stringify(assets) + ';\n' + read('vhs/vhs.js') + '</script>')
  .replace('<script defer src="books/books.js"></script>', () => '<script>' + read('books/books.js') + '</script>')
  .replace('<script type="module" src="app.js"></script>', () =>
    '<script type="module">' + inlineImports('app.js') + '</script>')
  .replace('</body>', () => '<script type="text/plain" id="licenses">' + notices + '</script></body>')
writeFileSync('dist/Kassetto.html', portable)
