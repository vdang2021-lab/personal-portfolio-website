import camera from './camera.glsl?raw';
import geodesic from './geodesic.glsl?raw';
import map from './map.glsl?raw';
import sky from './sky.glsl?raw';
import light from './light.glsl?raw';
import finish from './finish.glsl?raw';

export const defaults = { spin: .95, disk: true, elevation: 12, zoom: 1 };
export type View = typeof defaults;

const radians = Math.PI / 180;
const skyRate = .075 * radians; // apparent azimuth per second

const vertex = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv * 2. - 1., 0., 1.);
}`;
const fragment = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
`;

export function createRenderer(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false });
  if (!context || !(context.getExtension('EXT_color_buffer_float') || context.getExtension('EXT_color_buffer_half_float'))) {
    throw new Error('Floating-point WebGL 2 unavailable');
  }

  const gl = context;
  const cleanups: (() => void)[] = [];
  function dispose() {
    for (const release of cleanups.splice(0)) release();
  }

  function pass(source: string, samplers: Record<string, number>) {
    const program = gl.createProgram()!;
    cleanups.push(() => gl.deleteProgram(program));
    function attach(type: number, src: string) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER, vertex);
    attach(gl.FRAGMENT_SHADER, fragment + source);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const log = gl.getAttachedShaders(program)?.map(s => gl.getShaderInfoLog(s)).join('\n');
      throw new Error(log || gl.getProgramInfoLog(program) || 'Cannot link universe shader');
    }
    gl.useProgram(program);
    const uniforms: Record<string, WebGLUniformLocation> = {};
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const name = gl.getActiveUniform(program, i)!.name;
      uniforms[name] = gl.getUniformLocation(program, name)!;
      if (name in samplers) gl.uniform1i(uniforms[name], samplers[name]);
    }
    return () => {
      gl.useProgram(program);
      return uniforms;
    };
  }

  function texture(unit: number, mip: boolean, repeat: boolean) {
    const tex = gl.createTexture()!;
    cleanups.push(() => gl.deleteTexture(tex));
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    const filter = mip ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mip ? gl.LINEAR : gl.NEAREST);
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
      gl.texParameteri(gl.TEXTURE_2D, axis, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    }
    return tex;
  }

  function target(textures: WebGLTexture[]) {
    const buffer = gl.createFramebuffer()!;
    cleanups.push(() => gl.deleteFramebuffer(buffer));
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.drawBuffers(textures.map((tex, i) => {
      const attachment = gl.COLOR_ATTACHMENT0 + i;
      gl.framebufferTexture2D(gl.FRAMEBUFFER, attachment, gl.TEXTURE_2D, tex, 0);
      return attachment;
    }));
    return buffer;
  }

  function checkBuffer(buffer: WebGLFramebuffer) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error('Cannot render to universe textures');
    }
  }

  try {
    const bakeSky = pass(sky, { grain: 0 });
    const solve = pass([camera, geodesic, map].join('\n'), {});
    const illuminate = pass(camera + '\n' + light, { grain: 0, galaxy: 1, crossings: 2, celestial: 3 });
    const composite = pass(finish, { scene: 4 });
    texture(0, true, true);
    let seed = 1967;
    const data = new Uint8Array(256 * 256 * 4);
    for (let i = 0; i < data.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      data[i] = seed >>> 24;
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.generateMipmap(gl.TEXTURE_2D);
    const galaxy = texture(1, true, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 2048, 2048, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    checkBuffer(target([galaxy]));
    gl.viewport(0, 0, 2048, 2048);
    bakeSky();
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.generateMipmap(gl.TEXTURE_2D);

    const paths = target([texture(2, false, false), texture(3, false, false)]);
    const image = target([texture(4, true, false)]);
    let previous = '';
    function resize(width: number, height: number) {
      if (canvas.width === width && canvas.height === height && previous) return;
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
      for (let unit = 2; unit <= 4; unit++) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
      }
      checkBuffer(paths);
      checkBuffer(image);
      previous = '';
    }

    function draw(view: View, layout: Layout, time: number) {
      const { width, height, cx, cy, scale, intensity, portrait, veil } = layout;
      const { elevation, spin, disk, zoom } = view;
      resize(width, height);
      // Sky, disk and zoom controls share one camera. Only a change in the
      // actual ray directions requires another integration.
      const key = [cx, cy, scale, zoom, elevation, spin].join('/');
      if (previous !== key) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, paths);
        const u = solve();
        gl.uniform2f(u.dimensions, width, height);
        gl.uniform2f(u.origin, cx, cy);
        gl.uniform1f(u.scale, scale * zoom);
        gl.uniform1f(u.spin, spin);
        gl.uniform1f(u.elevation, elevation * radians);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        previous = key;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, image);
      const l = illuminate();
      // Axial symmetry leaves the local ray map unchanged. Pass the spin
      // axis in camera coordinates and the azimuth as two unit pairs.
      const tilt = elevation * radians;
      const azimuth = time * skyRate;
      gl.uniform4f(l.skyRotation, Math.cos(tilt), -Math.sin(tilt), Math.cos(azimuth), Math.sin(azimuth));
      gl.uniform1f(l.time, time);
      gl.uniform1f(l.spin, spin);
      gl.uniform1f(l.elevation, elevation);
      gl.uniform1i(l.disk, +disk);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.generateMipmap(gl.TEXTURE_2D);
      const f = composite();
      gl.uniform2f(f.origin, cx, cy);
      gl.uniform1f(f.drift, 1.008 - .008 * Math.cos(time*.059));
      gl.uniform1f(f.intensity, intensity);
      gl.uniform1i(f.portrait, +portrait);
      gl.uniform1i(f.compact, +layout.compact);
      gl.uniform1i(f.disk, +disk);
      gl.uniform2f(f.veil, veil[0], veil[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    return { draw, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}

export interface Layout {
  width: number;
  height: number;
  cx: number;
  cy: number;
  scale: number;
  intensity: number;
  portrait: boolean;
  compact: boolean;
  veil: [number, number];
}
