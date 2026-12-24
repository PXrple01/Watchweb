import { test } from 'node:test'
import assert from 'node:assert/strict'
import { eye, pitch, project, roll, shift, size, steps, yaw } from './space.js'
import { numberWheels } from './stamp.js'

const near = (matrix, point, expected) => project(matrix,point).forEach((value,i) => assert.ok(Math.abs(value-expected[i])<1e-9,`${value} is not ${expected[i]}`))

test('steps in space happen from the last one to the first one, as in a style sheet', () => {
  near(steps(shift(10,0),size(2)),[1,1],[12,2])
  near(steps(size(2),shift(10,0)),[1,1],[22,2])
  near(roll(90),[1,0],[0,1])
})

test('what comes closer to the eye gets larger, and the plane of the screen keeps its size', () => {
  near(eye(100),[5,5,0],[5,5])
  near(eye(100),[5,5,50],[10,10])
  near(eye(100),[5,5,-100],[2.5,2.5])
  // The upper edge of a book that lies down moves away, the lower one comes closer.
  assert.ok(Math.abs(project(steps(eye(400),pitch(45)),[0,-100])[1])<Math.abs(project(steps(eye(400),pitch(45)),[0,100])[1]))
  // The right edge moves away when it turns to the right.
  assert.ok(project(steps(eye(400),yaw(45)),[100,0])[0]<-project(steps(eye(400),yaw(45)),[-100,0])[0])
})

test('the wheels of the stamp start at the old number and stop at the new one', () => {
  const at = (text, before, p) => numberWheels(text,before).map(wheel => wheel(p))
  const read = wheels => wheels.map(([,,value,kind]) => kind===2 ? '.' : kind===1 ? ' ' : (Math.round(value)%10)).join('')
  assert.equal(read(at('214','213',0)),'213')
  assert.equal(read(at('214','213',1)),'214')
  assert.equal(read(at('100','99',0)),'099')
  assert.equal(read(at('100','99',1)),'100')
  assert.equal(read(at('7','6',1)),'  7')
  assert.equal(read(at('58.5','58',1)),'58.5')
  assert.equal(read(at('23.12','',1)),'23.12')
  // They fill the window from edge to edge, however many there are.
  for (const text of ['0','35','214','1000','58.5']) {
    const wheels = at(text,'',1), wide = wheels.reduce((sum,[,half]) => sum+half*2+.016,0)
    assert.ok(Math.abs(wide-1.25)<1e-9)
    assert.ok(Math.abs(wheels[0][0]-wheels[0][1]+wheels.at(-1)[0]+wheels.at(-1)[1])<1e-9)
  }
})
