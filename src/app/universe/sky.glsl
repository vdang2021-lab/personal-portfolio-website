// Bake a seamless patch of the celestial sphere once. The light-path pass
// supplies the direction to look up here, including secondary sky images.
uniform sampler2D grain;
out vec4 sky;

float noiseAt(vec2 p) {
  vec2 f = fract(p);
  return textureLod(grain, (floor(p) + f*f*(3.-2.*f) + .5)/256., 0.).r;
}
float clouds(vec2 p) {
  return .44*noiseAt(p) + .26*noiseAt(p*2.+37.) + .15*noiseAt(p*4.-26.)
       + .09*noiseAt(p*8.) + .06*noiseAt(p*16.+16.);
}
float peak(float x) { return exp(-x*x); }

vec3 stars(float freq, float size, float power, float seed) {
  vec2 p = uv*freq;
  vec4 hash = textureLod(grain,(mod(floor(p),freq)+seed+.5)/256.,0.);
  float d = length(fract(p) - mix(vec2(.16),vec2(.84),hash.xy))*2048./freq;
  float energy = pow(hash.z, 4.);
  float core = peak(d / (size * (.60 + .72*energy)));
  float light = core + .14*energy*peak(d/(size*2.5)) + .035*energy*peak(d/(size*5.5));
  return mix(vec3(.65,.78,1.),vec3(1.,.83,.68),hash.w) * light * power * (.05 + energy);
}

void main() {
  vec2 p = uv*vec2(256., 256.);
  float grainy = noiseAt(p*8.);
  float slow = mix(clouds(p*.0625), clouds((p-vec2(256.,0.))*.0625), smoothstep(.83,1.,uv.x));
  float dust = mix(clouds(p*.5 + 43.), clouds((p-vec2(256.,0.))*.5 + 43.), smoothstep(.83,1.,uv.x));
  float filaments = clouds(p*2. + 61.);
  float y = uv.y-.5 + .044*(slow-.5) + .018*(dust-.5);
  float ridge = peak((y-.022)*35.) + .77*peak((y+.029)*45.);
  float lane = smoothstep(.001,.022,abs(y+.014*(filaments-.5)));
  float depth = max(.0, .48 + 2.6*(dust-.5) + 1.45*(filaments-.5) + .65*(grainy-.5));
  float haze = (.12*peak(y*10.) + ridge*(.12+.72*lane)) * depth * (.5+slow);
  vec3 tint = mix(vec3(.42,.54,.85),vec3(1.,.78,.68),smoothstep(.34,.89,slow+.22*(filaments-.5)));
  vec3 color = vec3(.012,.021,.04) + vec3(.011,.018,.031)*slow;
  color += tint * (.25*haze + .018*peak(y*8.)*dust);
  color += stars(386., .62, .42, 3.) * (.42 + 2.3*haze);
  color += stars(151., .76, .73, 91.) * (.7 + .75*haze);
  color += stars(55., 1.02, .99, 153.);
  sky = vec4(color,1.);
}
