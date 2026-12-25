import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bookOn, chaptersIn, country, due, findVolumes, mainTable, partsOf, releaseOn, renew, sizeOf, slugOf, tablesOn, volumesAt } from './robot/volumes.js'

// A small page like the ones at Wikipedia, with a manga that does not exist
const volume = (no, isbn, day, list, mark = 'id') => `<tr><th scope="row" ${mark}="vol${no}" style="color:red">${no}</th><td>${day}<sup>[<a href="#x">${no}</a>]</sup></td>
  <td><a href="./Special:BookSources/${isbn}"><bdi>${isbn}</bdi></a></td></tr>${list ? `<tr><td colspan="3"><table data-mw='{"a":"1 > 0"}'><tbody><tr><td>${list}</td></tr></tbody></table></td></tr>` : ''}`
const table = (...rows) => `<table class="wikitable"><style>.a>b{}</style><tbody><tr><th>No.</th></tr>${rows.join('')}</tbody></table>`
const page = `<h2>The Lamp</h2><h3>Novel</h3>${table(volume(1,'978-4-00-000010-0','May 1, 2019',''),volume(2,'978-4-00-000011-7','May 1, 2020',''))}
  <h3><i>Manga</i></h3>${table(
    volume(1,'978-4-00-000001-8','June 4, 2021','<ol><li>"Rain"</li><li>"A Lamp, 40 Steps Away"</li></ol><ul><li>Bonus: "Tea"</li></ul>','data-x-id'),
    volume(2,'978-4-00-000002-5','4 October 2021','<ol start="3"><li>"Snow"</li></ol></td><td><ol start="4"><li>"Wind"</li></ol>','data-x-id'))}
  <ul><li>5. "Not in a volume yet"</li></ul>`

test('a table tells number, day, books and chapters of every volume', () => {
  const tables = tablesOn(page), volumes = mainTable(tables)
  assert.deepEqual(tables.map(({path,volumes}) => [path,volumes.length]),[['The Lamp / Novel',2],['The Lamp / Manga',2]])
  assert.deepEqual(volumes.map(({no,isbn,date}) => [no,...isbn,date]),[[1,'9784000000018','2021-06-04'],[2,'9784000000025','2021-10-04']])
  assert.deepEqual(chaptersIn(volumes,1,9),['1-2','3-4'])
})

test('chapters are counted in many ways', () => {
  const read = (...lists) => chaptersIn(tablesOn('<h2>Manga</h2>'+table(...lists.map((list,i) => volume(i+1,'','',list))))[0].volumes,1,99)
  assert.deepEqual(read('<ul><li>1. "Rain"</li><li>2. "Snow"</li></ul>','<ul><li>3. "Wind"</li></ul>'),['1-2','3-3'])
  assert.deepEqual(read('<ul><li>Chapter 001: Rain</li><li>Chapter 002: Snow</li><li>Extra 1: Tea</li></ul>','<ul><li>Chapter 003: Wind</li><li>Extra 2: Milk</li></ul>'),['1-2','3-3'])
  assert.deepEqual(read('<ul><li>Mission: 1–5</li></ul>','<ul><li>Mission: 6–11</li><li>Short Mission: 1</li></ul>'),['1-5','6-11'])
  assert.deepEqual(read('<ol><li value="1">Rain</li><li value="2">Snow</li></ol>','<ul><li>3. "Wind"</li><li>3.5. "Tea"</li></ul>'),['1-2','3-3'])
  // Without numbers nobody knows, and a number in a title is none.
  assert.deepEqual(read('<ul><li>"Rain"</li><li>"100 Lamps"</li></ul>','<ul><li>"Wind"</li></ul>'),[])
})

test('the chapters of a volume are never guessed', () => {
  const volumes = (...sets) => sets.map((list,i) => ({no:i+1,isbn:[],numbers:list.map(no => ({label:'',from:no,to:no}))}))
  assert.deepEqual(chaptersIn(volumes([1,2],[],[5,6]),1,9),['1-2','3-4','5-6'])
  assert.deepEqual(chaptersIn(volumes([1,2],[],[],[7]),1,9),['1-2'])
  assert.deepEqual(chaptersIn(volumes([1,2],[3,4],[9]),1,9),['1-2','3-4'])
  assert.deepEqual(chaptersIn(volumes([5,6]),1,9),[])
  assert.deepEqual(chaptersIn(volumes([]),1,9),[])
  // One list begins with 0, the other with 1. A list that is longer than the manga counts in another way.
  assert.deepEqual(chaptersIn(volumes([1,2],[3]),0,9),['0-2','3-3'])
  assert.deepEqual(chaptersIn(volumes([0,1,2],[3]),1,9),['1-2','3-3'])
  assert.deepEqual(chaptersIn(volumes([0,1,2],[3],[0,60]),0,9),['0-2','3-3'])
  assert.deepEqual(chaptersIn(volumes([1,2],[3,4]),1,3),[])
})

test('long lists are spread over several pages', () => {
  const link = name => `<a href="https://en.wikipedia.org/wiki/${encodeURIComponent(name.replaceAll(' ','_'))}#top">x</a>`
  assert.deepEqual(partsOf(link('List of Lamp chapters (1–40)')+link('List of Lamp chapters (1–40)')+link('List of Lamp chapters')+link('List of Tea chapters (1–9)'),'List of Lamp chapters'),['List of Lamp chapters (1–40)'])
  assert.deepEqual(partsOf(link('The Lamp (film)'),'The Lamp'),[])
})

test('the publisher lists all volumes of a series', () => {
  const link = (isbn, name) => `<a href="/titles/${isbn}-${name}">x</a>`
  const html = link('9798400000027','the-lamp-vol-2')+link('9798400000010','the-lamp-vol-1-comic')+link('9798400000034','the-lamp-vol-3-light-novel')+link('9798400000041','the-lamp-vol-4')+link('9798400000058','another-lamp-vol-3')
  assert.deepEqual(volumesAt(html,'the-lamp'),[{no:1,isbn:['9798400000010'],page:'https://yenpress.com/titles/9798400000010-the-lamp-vol-1-comic',numbers:[]},
    {no:2,isbn:['9798400000027'],page:'https://yenpress.com/titles/9798400000027-the-lamp-vol-2',numbers:[]}])
  assert.equal(slugOf('The Lämp’s Tale: Part 2!'),'the-lamp-s-tale-part-2')
  assert.equal(releaseOn('<span class="type">Release Date</span>\n <p class="info">Mar 09, 2027</p>'),'2027-03-09')
  assert.equal(releaseOn('<p>Release Date</p> soon'),undefined)
})

// It has announced more than it has printed.
test('the publisher tells the day of the next volume', async () => {
  const entry = {name:'The Lamp',origin:'KR',chapters:'1-9'}, asked = []
  const days = {2:'Nov 24, 2026',3:'Mar 09, 2027',4:'Jun 01, 2027'}, page = no => `https://yenpress.com/titles/979840000000${no}-the-lamp-vol-${no}`
  const site = {'https://yenpress.com/series/the-lamp':[1,2,3,4].map(no => `<a href="${page(no).slice(20)}">x</a>`).join('')}
  for (const [no,text] of Object.entries(days)) site[page(no)] = `<span>Release Date</span><p>${text}</p>`
  const find = (one, today) => findVolumes(one,today,async url => { asked.push(url); return site[url] ?? '' },async () => {}), looked = []
  const next = await renew(entry,undefined,9,'2026-12-25',{left:9},{find,cover:async isbn => { looked.push(isbn); return {id:isbn.slice(-12),width:.7} }})
  // The first volume is older than the second one, so nobody asks for its day.
  assert.deepEqual(asked.slice(-3),[page(4),page(3),page(2)])
  assert.deepEqual([looked,next.next,next.edition],[['9798400000001','9798400000002'],{no:3,date:'2027-03-09'},'EN'])
})

test('the first digits of a book tell its country', () => {
  assert.deepEqual(['9784000000018','4000000019','9791100000000','9788900000000','9798400000010','9780000000002','1000000000','9782000000001'].map(country),['JP','JP','KR','KR','EN','EN','EN',''])
})

test('a page about a book has its number, its day and says whether there is a cover', () => {
  const html = (src, name) => `<link rel="canonical" href="https://books.google.com/books/about/The_Lamp.html?id=AbCd-_123AJz"/><img src="${src}" id=${name}><span>A Publisher , Feb 9, 2027 - 200 pages</span>`
  assert.deepEqual(bookOn(html('https://books.google.com/books/content?id=AbCd-_123AJz&amp;printsec=frontcover','summary-frontcover')),{id:'AbCd-_123AJz',cover:true,date:'2027-02-09'})
  assert.equal(bookOn(html('https://books.google.com/googlebooks/images/no_cover_thumb.gif','summary-frontcover')).cover,false)
  assert.equal(bookOn('<html>Not found</html>'),null)
  assert.deepEqual(sizeOf(new Uint8Array([255,216,255,224,0,4,0,0,255,192,0,17,8,1,144,1,0,3])),{width:256,height:400})
  assert.deepEqual(sizeOf(new Uint8Array([71,73,70,56])),{width:0,height:1})
})

test('a new manga gets its volumes and covers by itself', async () => {
  const entry = {name:'The Lamp',origin:'JP',chapters:'1-9'}, asked = []
  const find = () => findVolumes(entry,'2026-01-01',async url => { asked.push(url); return url.endsWith('/The_Lamp') ? page : '' },async () => {})
  const covers = {'9784000000018':{id:'aaaaaaaaaaaa',width:.64}}, cover = async isbn => covers[isbn], purse = {left:9}
  const first = await renew(entry,undefined,9,'2026-01-01',purse,{find,cover})
  assert.deepEqual(asked,['https://en.wikipedia.org/wiki/List_of_The_Lamp_chapters','https://en.wikipedia.org/wiki/The_Lamp'])
  assert.deepEqual(first,{edition:'JP',width:.64,chapters:'1-2,3-4',covers:'aaaaaaaaaaaa',next:null,source:asked[1],tally:{JP:{width:.64,covers:1}},asked:{2:'2026-01-01'},name:'The Lamp',day:'2026-01-01'})
  assert.deepEqual(['2026-01-01','2026-01-02','2026-01-03'].map(today => due(entry,first,today)),[false,false,true])
  // Somebody corrected the name, so it is looked for at once.
  assert.deepEqual([due({...entry,wiki:'The Lamp (manga)'},first,'2026-01-01'),due(entry,undefined,'2026-01-01'),due(entry,{...first,next:undefined},'2026-01-01')],[true,true,true])
  // Too early to ask again. Later the second cover is there, and the first is not looked up a second time.
  covers['9784000000025'] = {id:'bbbbbbbbbbbb',width:.7}
  assert.equal((await renew(entry,first,9,'2026-01-05',purse,{find,cover})).covers,'aaaaaaaaaaaa')
  const later = await renew(entry,first,9,'2026-01-12',purse,{find,cover})
  assert.deepEqual([later.covers,later.width,later.asked,purse.left],['aaaaaaaaaaaa,bbbbbbbbbbbb',.64,{},6])
  // The page is broken today. What is known stays.
  assert.deepEqual((await renew(entry,later,9,'2026-02-01',purse,{find:async () => null,cover})).covers,later.covers)
  assert.equal((await renew(entry,later,9,'2026-02-01',purse,{find:async () => ({volumes:[{no:1,isbn:[],numbers:[]}]}),cover})).chapters,later.chapters)
})

test('the edition with the most covers gives its name and its shape', async () => {
  const entry = {name:'The Lamp',origin:'JP',chapters:'1-99'}
  const find = async () => ({source:'x',volumes:[1,2,3].map(no => ({no,isbn:['978400000000'+no,'978000000000'+no],numbers:[]}))})
  // Only the English edition has a cover for the first volume.
  const cover = async isbn => isbn==='9784000000001' ? null : {id:isbn.slice(-12),width:isbn.startsWith('9784') ? .63 : .67}
  const books = await renew(entry,undefined,99,'2026-01-01',{left:9},{find,cover})
  assert.deepEqual([books.edition,books.width,books.covers],['JP',.63,'780000000001,784000000002,784000000003'])
})

test('the robot does not ask for too much at once, and not for books that are not out yet', async () => {
  const entry = {name:'The Lamp',origin:'KR',chapters:'1-99',volumes:{edition:'KR',chapters:'1-20',covers:''}}, looked = []
  const find = async () => ({source:'x',volumes:[1,2,3,4].map(no => ({no,isbn:['979110000000'+no,'979840000000'+no],numbers:[],date:no===4 ? '2026-03-01' : '2025-03-01'}))})
  const cover = async isbn => { looked.push(isbn); return isbn==='9798400000001' ? null : {id:isbn.slice(-12),width:.7} }
  const first = await renew(entry,{},99,'2026-01-01',{left:3},{find,cover})
  // English books first, then those of its own country. The third volume has to wait, so there is no "day".
  assert.deepEqual(looked,['9798400000001','9791100000001','9798400000002'])
  assert.deepEqual([first.edition,first.chapters,first.covers,first.day],['KR','1-20','791100000001,798400000002',undefined])
  assert.equal((await renew(entry,first,99,'2026-01-02',{left:3},{find,cover})).covers,'791100000001,798400000002,798400000003')
  assert.deepEqual(first.next,{no:4,date:'2026-03-01'})
  // This page shows the English edition, but the day belongs to the Korean one.
  assert.equal((await renew({...entry,volumes:undefined},{},99,'2026-01-01',{left:9},{find,cover})).next,null)
})

test('another work with the same name does not count', async () => {
  const entry = {name:'The Lamp',origin:'KR',chapters:'1-9'}
  assert.equal(await findVolumes(entry,'2026-01-01',async url => url.endsWith('/The_Lamp') ? page : '',async () => {}),null)
})

test('the publisher adds the English books that are missing in the table', async () => {
  const entry = {name:'The Lamp',origin:'KR',chapters:'1-9'}, korean = '<h2>Webtoon</h2>'+table(volume(1,'979-11-000-0001-1','May 1, 2024',''),volume(2,'979-11-000-0002-2','May 1, 2025',''))
  const site = {'https://en.wikipedia.org/wiki/The_Lamp':korean,'https://yenpress.com/series/the-lamp':'<a href="/titles/9798400000010-the-lamp-vol-1">x</a>'}
  const {source,volumes} = await findVolumes(entry,'2026-01-01',async url => site[url] ?? '',async () => {})
  assert.deepEqual([source,...volumes.map(({isbn}) => isbn)],['https://en.wikipedia.org/wiki/The_Lamp',['9791100000011','9798400000010'],['9791100000022']])
})
