// The board of the map: the field of the place you are in, seen from above, with the rooms standing on it.
// One unit is as long as in the 3D version, which puts real plates exactly where this file says.
import { lanes } from './map.js'

const steps = 5, far = 4.06, side = 2.42 // rooms from one boss to the next · between two rows · between two lanes
const fov = 33*Math.PI/180, up = Math.tan(fov/2)

// w, h: the free part of the window · tall: a window that stands upright, there you walk from the bottom to the top
export function board(w, h, tall) {
  const tilt = tall ? 1.02 : .93, sin = Math.sin(tilt), cos = Math.cos(tilt), half = tall ? [7.125,12] : [12,7.125]
  const place = (row, lane) => { const a = (row-steps/2)*far, b = (lane-(lanes-1)/2)*side; return tall ? [b,-a] : [a,b] }
  let d = 20, ox = 0, oy = 0
  // A point of the world in the window: x, y and how many pixels one unit has there
  const spot = (x, y, z) => { const v = y-sin*d, u = z-cos*d, deep = -(v*sin+u*cos), k = h/2/(deep*up); return [w/2+x*k+ox,h/2-(v*cos-u*sin)*k+oy,k] }
  const a = steps/2*far+1.35, b = (lanes-1)/2*side+1.1, ends = (tall ? [b,a] : [a,b])
  const edge = [[-1,0,-1],[1,0,-1],[-1,0,1],[1,0,1],[-1,1.5,-1],[1,1.5,-1]].map(([x,y,z]) => [x*ends[0],y,z*ends[1]])
  const box = () => { const all = edge.map(p => spot(...p)), xs = all.map(p => p[0]), ys = all.map(p => p[1]); return [Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)] }
  for (let least = 8, most = 160, i = 0; i<40; i++) { d = (least+most)/2; const [l,r,o,u] = box(); if (r-l<=w && u-o<=h) most = d; else least = d }
  const [l,r,o,u] = box()
  ox = (w-l-r)/2
  oy = (h-o-u)/2
  return {half,place,spot,
    // Which point of the ground lies under a point of the window
    under(x, y) { const a = (x-ox-w/2)*2/h*up, b = (h/2-(y-oy))*2/h*up, deep = sin*d/(sin-b*cos); return [deep*a,cos*d-deep*(cos+b*sin)] },
    // The same look for a real camera: where it stands, how far it looks down, and which part of the picture the window shows.
    // area: where this board lies in the whole window · shift: how the camera has moved over it, x, y and how large
    lens([ax,ay,W,H], [tx,ty,s]) { const mid = [(W/2-ax-tx)/s-ox-w/2,(H/2-ay-ty)/s-oy-h/2], q = 2/h*up; return {eye:[0,sin*d,cos*d],tilt,size:H/s*q,off:[mid[0]*q,-mid[1]*q]} }}
}
