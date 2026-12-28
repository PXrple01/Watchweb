// The figures of paper. Every place of the story that you have been to stands up on the open map
// like in a pop-up book. A figure is printed on a sheet of its own, just as sharp as the map. It
// is cut out with a white edge and throws a small printed shadow.

// The white edge, and where the dark side of the paper looks out
export const edge = 3
const side = [1.3,1.7]
// The shadow lies close to the foot. The higher a figure is, the further away it falls.
const near = [3,3.5], lean = .08
// The silhouettes of all figures are cut on the same sheet, one after the other.
let mask

// "k" is the hand that has drawn the map, "fine" the number of pixels for one unit of it. The
// answer is the picture and its place on the map. It turns around its foot, the "hinge". All
// layers of a figure have the same one, and they are as "tall" as the figure itself.
export function cutOut(k, figure, fine, speckle) {
  const [l,t,r,b] = figure.box, foot = b+edge, far = (foot-t)*lean
  const left = Math.floor((l-edge-1)*fine), top = Math.floor((t-edge-1)*fine), w = Math.ceil((r+edge+near[0]+far+1)*fine)-left, h = Math.ceil((foot+near[1]+1)*fine)-top
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d')
  mask ??= document.createElement('canvas')
  for (const sheet of [canvas,mask]) { sheet.width = w; sheet.height = h }
  const cut = mask.getContext('2d')
  // From here on both use the units of the map, so that the dots of all prints fit together.
  const onMap = (to, draw) => { to.save(); to.setTransform(fine,0,0,fine,-left,-top); draw(); to.restore() }
  const dye = (to, how, paint) => onMap(to,() => { to.globalCompositeOperation = how; to.fillStyle = paint; to.fillRect(left/fine,top/fine,w/fine,h/fine) })
  onMap(cut,() => k.again(figure,cut,fine,edge))
  const line = foot*fine-top
  pen.setTransform(1,0,-lean,1-lean,line*lean+near[0]*fine,line*lean+near[1]*fine)
  pen.drawImage(mask,0,0)
  pen.setTransform(1,0,0,1,0,0)
  const own = k.tone
  k.tone = 1
  dye(pen,'source-in',k.screen(.45,'ink',fine))
  dye(cut,'source-in',k.color('ink'))
  k.tone = own
  pen.drawImage(mask,side[0]*fine,side[1]*fine)
  dye(cut,'source-in','#fffaf0')
  pen.drawImage(mask,0,0)
  onMap(pen,() => k.again(figure,pen,fine))
  dye(pen,'source-atop',speckle)
  const {id, order, tone, late, on} = figure, body = (on ?? figure).box
  return {id,order,tone,late,canvas,left:left/fine,top:top/fine,width:w/fine,height:h/fine,hinge:[(body[0]+body[2])/2,body[3]+edge],tall:body[3]-body[1]}
}
