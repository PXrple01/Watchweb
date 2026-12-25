// Programs for the graphics chip. It translates them by itself while the page goes on. Whoever
// asks for the result too early has to wait for it, and the page stands still that long.
// "flush" hands over everything that was asked for so far. Browsers collect the work of a canvas
// that nobody sees yet, and would do all of it when it appears.
export function begin(gl, vertex, fragment) {
  const program = gl.createProgram()
  for (const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(kind)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    gl.attachShader(program,shader)
  }
  gl.linkProgram(program)
  gl.flush()
  return program
}

// Is the chip still busy with it? Not every browser can tell, then the answer is no.
export function busy(gl, program) {
  const known = gl.getExtension('KHR_parallel_shader_compile')
  return !!known && !gl.isContextLost() && !gl.getProgramParameter(program,known.COMPLETION_STATUS_KHR)
}

// Now the program is needed. If something is wrong with it, this says what.
export function finish(gl, program) {
  if (!gl.getProgramParameter(program,gl.LINK_STATUS) && !gl.isContextLost()) {
    const notes = [...gl.getAttachedShaders(program).map(shader => gl.getShaderInfoLog(shader)),gl.getProgramInfoLog(program)]
    throw new Error(notes.filter(Boolean).join('\n') || 'no program')
  }
  return program
}
