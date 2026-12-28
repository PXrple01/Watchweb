// Colours and small pictures for everything that is drawn while it moves, see road.js. Whatever
// takes time is only done once and remembered.
const hex = color => {
  const long = color.length<6 ? [...color.slice(1)].map(sign => sign+sign).join('') : color.slice(1)
  return [0,2,4].map(i => parseInt(long.slice(i,i+2),16))
}
const mixed = new Map()
// A colour between two others. "share" says how much of the second one is in it.
export function blend(a, b, share) {
  const step = Math.round(Math.max(0,Math.min(1,share))*24), key = a+b+step
  if (!mixed.has(key)) {
    const [from,to] = [hex(a),hex(b)]
    mixed.set(key,'#'+from.map((value,i) => Math.round(value+(to[i]-value)*step/24).toString(16).padStart(2,'0')).join(''))
  }
  return mixed.get(key)
}

export function paper(wide, tall) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1,Math.round(wide))
  canvas.height = Math.max(1,Math.round(tall))
  return [canvas,canvas.getContext('2d')]
}

// Words as a picture, for example to lay them on the tape. Long ones get two lines. "rank" stands
// in front of them, as in every countdown.
export function letters(text, {font, fill = '#fff', rank, rankFill = fill, line, lineWidth = 0, slant = 0, lead = .92, upper = false, most = 13}) {
  const [,probe] = paper(1,1), words = (upper ? text.toUpperCase() : text).split(' '), size = parseFloat(/(\d+)px/.exec(font)[1])
  probe.font = font
  const wide = text => probe.measureText(text).width
  let rows = [words.join(' ')]
  if (text.length>most && words.length>1) {
    const cuts = words.slice(1).map((_,i) => [words.slice(0,i+1).join(' '),words.slice(i+1).join(' ')])
    rows = cuts.sort((a,b) => Math.max(...a.map(wide))-Math.max(...b.map(wide)))[0]
  }
  const pad = size*.16+lineWidth, tall = rows.length*size*lead, mark = rank ? tall/size*1.02 : 0
  probe.font = font.replace(/\d+px/,Math.round(size*Math.max(1,mark))+'px')
  const ahead = rank ? wide(rank)+size*.28 : 0
  probe.font = font
  const [canvas,pen] = paper(Math.max(...rows.map(wide))+ahead+pad*2+Math.abs(slant)*tall,tall+pad*2+size*.12)
  const put = (text, x, y, font, fill) => {
    Object.assign(pen,{font,fillStyle:fill,textBaseline:'alphabetic',lineJoin:'round'})
    if (line) {
      Object.assign(pen,{strokeStyle:line,lineWidth:lineWidth*2})
      pen.strokeText(text,x,y)
    }
    pen.fillText(text,x,y)
  }
  pen.transform(1,0,-slant,1,slant*tall,0)
  if (rank) put(rank,pad,pad+tall*.86,font.replace(/\d+px/,Math.round(size*Math.max(1,mark))+'px'),rankFill)
  rows.forEach((row,i) => put(row,pad+ahead,pad+(i+.86)*size*lead,font,fill))
  return canvas
}

// A picture without the empty space around the thing in it, so that it stands on the ground.
export function trim(image, most = 340) {
  const side = 96, [,pen] = paper(side,side), {naturalWidth:w = image.width,naturalHeight:h = image.height} = image
  pen.drawImage(image,0,0,side,side)
  const {data} = pen.getImageData(0,0,side,side)
  let [left,top,right,bottom] = [side,side,0,0]
  for (let y=0; y<side; y++) for (let x=0; x<side; x++) if (data[(y*side+x)*4+3]>40) {
    left = Math.min(left,x)
    right = Math.max(right,x+1)
    top = Math.min(top,y)
    bottom = Math.max(bottom,y+1)
  }
  if (right<=left) [left,top,right,bottom] = [0,0,side,side]
  const wide = (right-left)/side*w, tall = (bottom-top)/side*h, scale = Math.min(1,most/Math.max(wide,tall)), [canvas,ink] = paper(wide*scale,tall*scale)
  ink.imageSmoothingQuality = 'high'
  ink.drawImage(image,left/side*w,top/side*h,wide,tall,0,0,canvas.width,canvas.height)
  return canvas
}
// The middle of a picture in the shape that is needed. "focus" is the height of what matters.
export function crop(image, wide, tall, focus = .5) {
  const [canvas,pen] = paper(wide,tall), {naturalWidth:w = image.width,naturalHeight:h = image.height} = image, scale = Math.max(wide/w,tall/h)
  pen.imageSmoothingQuality = 'high'
  pen.drawImage(image,(wide-w*scale)/2,(tall-h*scale)*focus,w*scale,h*scale)
  return canvas
}
// The same picture with a border along its edge, as if somebody had cut it out with scissors.
export function edge(image, border, color = '#fff') {
  const [flat,ink] = paper(image.width,image.height), [canvas,pen] = paper(image.width+border*2,image.height+border*2)
  ink.drawImage(image,0,0)
  ink.globalCompositeOperation = 'source-in'
  ink.fillStyle = color
  ink.fillRect(0,0,flat.width,flat.height)
  for (let i=0; i<24; i++) pen.drawImage(flat,border+Math.cos(i*Math.PI/12)*border,border+Math.sin(i*Math.PI/12)*border)
  pen.drawImage(image,border,border)
  return canvas
}
