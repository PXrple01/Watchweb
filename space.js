// A little geometry in space. The open book and the stamp stand in front of the same eye:
// the browser draws the book, WebGL draws the stamp, and this file knows for both where a
// point is. A matrix is a list of sixteen numbers, column by column. As everywhere on a page
// x points right and y down, and z points towards you.
const {sin,cos,PI} = Math

export const multiply = (a, b) => a.map((_,i) => {
  const row = i%4, column = i-row
  return a[row]*b[column]+a[row+4]*b[column+1]+a[row+8]*b[column+2]+a[row+12]*b[column+3]
})
// The last step in the list happens first, the same way as in the style sheet.
export const steps = (...list) => list.reduce(multiply)
export const shift = (x, y, z = 0) => [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1]
export const size = (x, y = x, z = x) => [x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1]
const angle = (degrees, fn) => fn(sin(degrees*PI/180),cos(degrees*PI/180))
export const pitch = degrees => angle(degrees,(s,c) => [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1])
export const yaw = degrees => angle(degrees,(s,c) => [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1])
export const roll = degrees => angle(degrees,(s,c) => [c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1])
// An eye in front of the origin. What lies in the plane of the screen keeps its size.
export const eye = distance => [1,0,0,0, 0,1,0,0, 0,0,1,-1/distance, 0,0,0,1]
// Where a point ends up on the screen
export function project(matrix, [x,y,z = 0]) {
  const [a,b,,w] = [0,1,2,3].map(i => matrix[i]*x+matrix[i+4]*y+matrix[i+8]*z+matrix[i+12])
  return [a/w,b/w]
}
