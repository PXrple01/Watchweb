// Metres and seconds in a Z-up room. Knots include the focus point so the
// operator can anticipate a bend independently of the position of the lens.
const { sin, cos, min, max, PI } = Math
const mix = (a, b, t) => a + (b - a) * t
export function soft(t, begin = 0, end = 1) {
  const x = max(0, min(1, (t - begin) / (end - begin)))
  return x * x * (3 - 2 * x)
}

// Time-weighted tangents, bounded to keep the camera inside the clearances.
function curve(frames, time) {
  const last = frames.length - 1
  const i = frames.findIndex((f) => f[0] >= time)
  if (i < 1) return frames[i < 0 ? last : 0].slice(1)
  const [a, b] = [frames[i - 1], frames[i]]
  const dt = b[0] - a[0],
    t = (time - a[0]) / dt
  return b.slice(1).map((_, k) => {
    const j = k + 1
    function speed(index) {
      if (!index || index === last) return 0
      const x = frames[index - 1],
        y = frames[index],
        z = frames[index + 1]
      const prev = (y[j] - x[j]) / (y[0] - x[0]),
        next = (z[j] - y[j]) / (z[0] - y[0])
      return prev * next <= 0 ? 0 : (2 * prev * next) / (prev + next)
    }
    return mix(a[j], b[j], soft(t)) + dt * t * (1 - t) * ((1 - t) * speed(i - 1) - t * speed(i))
  })
}
const home = [0, 10, -12, 10.6, 0, 0, 1.255, 3.8, 0]
const tv = (x, y, z) => [-2.155 + (x - y) * Math.SQRT1_2, 1.576 + (x + y) * Math.SQRT1_2, z]
const board = (x, y, z) => [-1.208 + x * cos(0.135) - y * sin(0.135), -1.47 + x * sin(0.135) + y * cos(0.135), z]
// Bank into each turn, anticipating the next opening before passing it.
const approaches = {
  pc: [
    home,
    [0.21, 4.84, -5.7, 4.18, -0.34, -0.53, 1.05, 2.4, -0.115],
    [0.394, 1.85, -2.523, 1.451, -0.668, 0.055, 0.816, 1.62, -0.272],
    [0.536, 0.29, -1.233, 0.941, -0.792, 0.911, 1.283, 1.419, -0.046],
    [0.667, -0.697, -0.162, 1.134, -0.569, 1.873, 1.542, 1.41, 0.231],
    [0.804, -0.678, 1.08, 1.451, -0.484, 2.441, 1.542, 1.585, 0.1],
    [0.906, -0.49, 1.647, 1.517, -0.481, 2.455, 1.516, 1.779, -0.02],
    [1, -0.481, 1.971, 1.514, -0.481, 2.455, 1.514, 1.933, 0]
  ],
  kassetto: [
    home,
    [0.21, 5.08, -5.57, 4.14, 0.36, -0.68, 1.15, 2.38, -0.144],
    [0.38, 2.62, -2.14, 1.09, 0.24, -0.58, 0.43, 1.56, -0.3],
    [0.494, 1.496, -0.971, 0.559, -0.45, -0.268, 0.767, 1.416, -0.086],
    [0.624, 0.651, -0.6, 0.623, -1.341, 0.152, 1.12, 1.51, 0.262],
    [0.77, -0.064, -0.302, 1.055, -1.89, 1.024, 1.172, 1.84, 0.113],
    [0.89, ...tv(-0.27, -2.94, 1.24), ...tv(-0.17, -0.55, 0.986), 2.055, -0.042],
    [1, ...tv(-0.17, -2.69, 1.174), ...tv(-0.17, -0.493, 0.921), 2.134, 0]
  ],
  chess: [
    home,
    [0.225, 4.37, -5.86, 4.287, -0.63, -1.16, 0.83, 2.39, 0.163],
    [0.395, 1.37, -3.958, 1.536, -0.55, -1.88, 0.714, 1.562, 0.298],
    [0.534, 0.117, -3.035, 0.787, -0.874, -1.85, 0.848, 1.394, -0.076],
    [0.655, ...board(0.442, -1.197, 0.923), ...board(-0.157, -0.052, 0.875), 1.499, -0.263],
    [0.799, ...board(0.109, -0.88, 1.217), ...board(-0.065, -0.082, 0.785), 1.753, -0.086],
    [0.908, ...board(0.04, -0.725, 1.14), ...board(0.051, -0.151, 0.799), 1.837, 0.037],
    [1, ...board(0.073, -0.66, 1.081), ...board(0.073, -0.2, 0.777), 1.818, 0]
  ],
  drive: [
    home,
    [0.19, 7.36, -8.84, 7.14, -0.22, -0.63, 0.78, 3.04, -0.09],
    [0.36, 3.65, -5.61, 3.28, -0.31, -1.45, 0.48, 2.14, -0.235],
    [0.51, 0.78, -3.93, 1.04, 0.1, -1.53, 0.3, 1.58, -0.045],
    [0.63, 0.18, -2.98, 0.4, 0.91, -1.51, 0.157, 1.33, 0.215],
    [0.75, 0.705, -2.36, 0.205, 1.138, -1.334, 0.127, 1.29, 0.225],
    [0.875, 1.509, -2.337, 0.225, 1.14, -1.314, 0.133, 1.535, 0.066],
    [1, 1.95, -2.21, 0.354, 1.134, -1.313, 0.156, 1.813, 0]
  ]
}
const arrivals = {
  kassetto: [
    [0, ...approaches.kassetto.at(-1).slice(1)],
    [0.306, ...tv(-0.241, -1.809, 0.852), ...tv(-0.17, -0.41, 0.481), 2.507, 0.052],
    [0.534, ...tv(-0.206, -1.315, 0.575), ...tv(-0.17, -0.348, 0.464), 2.433, 0.013],
    [0.612, ...tv(-0.16, -1.39, 0.658), ...tv(-0.146, -0.409, 0.61), 2.108, -0.023],
    [0.792, ...tv(-0.069, -1.716, 1.214), ...tv(-0.069, -0.444, 1.214), 1.996, 0],
    [1, ...tv(-0.069, -1.052, 1.214), ...tv(-0.069, -0.548, 1.214), 1.99, 0]
  ],
  chess: [
    [0, ...approaches.chess.at(-1).slice(1)],
    [0.204, ...board(0.073, -0.48, 0.997), ...board(0.073, -0.184, 0.791), 1.58, 0],
    [0.354, ...board(0.073, -0.366, 0.903), ...board(0.073, 0.39, 0.777), 1.295, 0],
    [0.625, ...board(0.073, -0.074, 0.903), ...board(0.073, 0.41, 0.822), 1.76, 0.04],
    [0.744, ...board(0.054, -0.146, 1.126), ...board(0.054, 0.142, 0.745), 1.49, -0.04],
    [0.902, ...board(0.011, -0.102, 1.853), ...board(0.011, 0.012, 0.728), 1.527, 0.015],
    [1, ...board(0, -0.003, 2.25), ...board(0, 0, 0.718), 1.88, 0]
  ],
  drive: [
    [0, ...approaches.drive.at(-1).slice(1)],
    [0.248, 1.839, -2.2, 0.271, 1.083, -1.314, 0.159, 1.875, -0.044],
    [0.49, 1.824, -2.182, 0.203, 1.427, -1.28, 0.145, 1.578, -0.108],
    [0.75, 1.887, -2.078, 0.172, 1.947, -1.25, 0.134, 1.482, 0.032],
    [1, 1.97, -1.89, 0.161, 2.289, -1.244, 0.142, 1.328, 0.101]
  ]
}
// Smooth curvature changes across the knots, keeping the endpoints exact.
function glide(path, t, approach) {
  // A wider symmetric time filter keeps the drone's acceleration continuous.
  // Taper it at both ends so the camera comes to rest on the exact object.
  if (approach && path.length > 1 && t > 0 && t < 1) {
    const radius = 0.024 * soft(t, 0, 0.14) * (1 - soft(t, 0.86, 1))
    const result = curve(path, t).map((v) => v * 20)
    for (const [i, weight] of [15, 6, 1].entries()) {
      const dt = radius * (i + 1)
      const l = curve(path, t - dt),
        r = curve(path, t + dt)
      for (let j = 0; j < result.length; j++) result[j] += weight * (l[j] + r[j])
    }
    return result.map((v) => v / 64)
  }

  const d = 0.026 * soft(t, 0, 0.115) * (1 - soft(t, 0.885, 1))
  const center = curve(path, t)
  if (d <= 0) return center
  const left = curve(path, t - d),
    right = curve(path, t + d)
  return center.map((v, i) => 0.5 * v + 0.25 * (left[i] + right[i]))
}
export const pcDuration = 2417
export const durations = { kassetto: [2783, 1867], chess: [2667, 1567], drive: [3300, 1533] }
export function pose(key, t, u, aspect, time = 0) {
  const path = key ? (u ? arrivals[key] : approaches[key]) : [home]
  const [x, y, z, a, b, c, f, roll] = glide(path, u || t, !u)
  const fit = min(1, aspect / 1.056)
  const nearFit = min(1, aspect / (key === 'drive' ? 1.46 : key === 'chess' ? 1.27 : 1.04))
  const zoom = mix(mix(fit, nearFit, soft(t, 0.23, 1)), 1, soft(u, 0.44, 0.966))
  const blink = max(0, 1 - Math.abs((time % 5.1) - 3.68) * 10)
  const frame = { eye: [x, y, z], look: [a, b, c], span: f * zoom, roll, time, blink }
  if (key === 'chess') {
    frame.stepPawn = soft(u, 0.354, 0.625)
    if (u >= 0.354 && u <= 0.625) {
      const travel = board(0.073, mix(-0.366, -0.074, frame.stepPawn), 0.903 + 0.045 * sin(frame.stepPawn * PI))
      const weight = soft(u, 0.354, 0.402) * (1 - soft(u, 0.577, 0.625))
      frame.eye = frame.eye.map((v, i) => mix(v, travel[i], weight))
    }
  }
  if (key === 'drive') frame.drive = 1.199 * soft(u, 0.278, 1)
  if (key === 'kassetto' && t > 0.748 && u < 0.565) {
    const lift = soft(t, 0.748, 0.979),
      align = soft(u, 0, 0.307),
      insert = soft(u, 0.259, 0.556)
    frame.grip = [
      -0.17 + 0.153 * (1 - lift),
      -1.65 + 0.966 * align + 0.475 * insert,
      -0.299 + 1.207 * lift - 0.448 * align,
      0.8 * lift * (1 - align)
    ]
  }
  if (key === 'kassetto') frame.power = soft(u, 0.855, 0.99)
  return frame
}
