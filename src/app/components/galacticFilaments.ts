// Only the translucent dust layer is displaced. The photographic detail and
// stars underneath stay sharp, even on displays with a high pixel density.
export function createGalacticFilaments(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', {
    alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power',
  });
  if (!gl) return;

  const vertex = `
    attribute vec2 position;
    varying vec2 screen;
    void main() {
      screen = vec2(position.x * .5 + .5, .5 - position.y * .5);
      gl_Position = vec4(position, 0., 1.);
    }`;
  const fragment = `
    precision mediump float;
    varying vec2 screen;
    uniform sampler2D galaxy;
    uniform vec2 crop;
    uniform vec2 alignment;
    uniform float phase;

    void main() {
      vec2 uv = screen * crop + (1. - crop) * alignment;
      // Cross-currents have different spatial scales, so cores and filaments
      // brighten locally instead of pulsing across the entire field.
      float broad = sin(uv.x * 8. + uv.y * 5. + phase);
      float fine = sin(uv.x * 24. - uv.y * 16. - phase * 1.43 + broad);
      vec2 flow = vec2(broad + fine * .35,
                       cos(uv.x * 12. + uv.y * 9. - phase * .74));
      vec3 dust = texture2D(galaxy, uv + flow * vec2(.009, .005)).rgb;
      float density = smoothstep(.08, .46, dot(dust, vec3(.30, .55, .15)));
      vec3 light = mix(vec3(.87, .99, 1.10), vec3(1.18, .99, .91), fine * .5 + .5);
      gl_FragColor = vec4(dust * mix(vec3(1.), light * (1.22 + .25 * broad), density), 1.);
    }`;
  function compile(type: number, source: string) {
    const shader = gl!.createShader(type);
    if (!shader) return null;
    gl!.shaderSource(shader, source);
    gl!.compileShader(shader);
    if (gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) return shader;
    gl!.deleteShader(shader);
    return null;
  }
  const program = gl.createProgram();
  const vs = compile(gl.VERTEX_SHADER, vertex), fs = compile(gl.FRAGMENT_SHADER, fragment);
  if (program && vs && fs) {
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!program || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
  for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
  const crop = gl.getUniformLocation(program, 'crop');
  const alignment = gl.getUniformLocation(program, 'alignment');
  const phase = gl.getUniformLocation(program, 'phase');
  let ready = false, lastTime = -1;
  const image = new Image();
  image.onload = () => {
    if (gl.isContextLost()) return;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    ready = true;
  };
  image.src = '/galactic-dust.jpg';
  const hide = () => { canvas.style.visibility = 'hidden'; ready = false; };
  canvas.addEventListener('webglcontextlost', hide);
  return {
    draw(time: number) {
      if (!ready || time - lastTime < .09) return;
      lastTime = time;
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (!width || !height) return;
      const scale = Math.min(.58, 800 / Math.max(width, height));
      const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      const aspect = width / height / (image.naturalWidth / image.naturalHeight);
      gl.uniform2f(crop, Math.min(1, aspect), Math.min(1, 1/aspect));
      const mobile = window.innerWidth <= 650;
      gl.uniform2f(alignment, mobile ? .62 : .56, mobile ? .55 : .56);
      gl.uniform1f(phase, time * .13);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.style.visibility = 'visible';
    },
    dispose() {
      image.onload = null;
      canvas.removeEventListener('webglcontextlost', hide);
      gl.deleteBuffer(buffer); gl.deleteTexture(texture); gl.deleteProgram(program);
      canvas.style.visibility = 'hidden';
    }
  };
}
