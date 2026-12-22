uniform sampler2D crossings;
uniform sampler2D celestial;
uniform sampler2D galaxy;
uniform sampler2D grain;
uniform float spin;
uniform float elevation;
uniform float time;
uniform vec4 skyRotation;
uniform bool disk;
out vec4 light;

const float tau = 6.28318530718;

// Periodic in azimuth. Explicit LOD avoids streaks at atan's branch cut
// and reduces shimmer across strongly compressed images of the disk.
float turbulence(vec2 p, float lod) {
  return textureLod(grain, p/256., max(0., lod)).r - .5;
}
float peak(float x) { return exp(-x*x); }

float flow(float r, float phi, float omega, float clock, float footprint) {
  float u = log(r);
  float theta = phi - clock*omega*1.92 - .13*sin(time*.19) + .26*cos(time*.067+u*4.);
  vec2 wind = vec2(cos(theta),sin(theta));
  float level = log2(max(.0001,footprint/r));
  float swell = turbulence(2.5*wind + vec2(0.,u*9.),level+3.);
  float warp = .108*swell + .033*turbulence(6.*wind + vec2(0.,u*24.),level+4.);
  u += warp;
  float bands = turbulence(1.9*wind + vec2(0.,u*54.),level+5.);
  float silk = turbulence(3.8*wind + vec2(0.,u*127.),level+6.);
  float eddies = turbulence(12.*wind + vec2(0.,u*240.),level+7.);
  float flakes = turbulence(29.*wind + vec2(0.,u*490.),level+8.);
  float fire = turbulence(80.*wind + vec2(0.,u*831.),level+9.);
  return 1.86*bands + 2.35*silk + 1.84*eddies + 1.45*flakes + .95*fire + .8*swell;
}

float radiance(vec2 hit, float lambda, float footprint) {
  float r = hit.x;
  if (r <= 0.) return 0.;
  float omega = 1./(r*sqrt(r) + spin);
  float g = sqrt(max(0.,1. - 3./r + 2.*spin/(r*sqrt(r)))) /
            ((1. + spin/(r*sqrt(r))) * (1. - omega * lambda));
  // Frequency-integrated intensity transforms with g^4. Compress exposure
  // to retain filaments on the receding side.
  float boost = pow(max(g,.001),4.);
  float shift = pow(boost,.19);
  // Crossfade two epochs so differential rotation never winds the
  // texture down to sub-pixel distances during a long reading session.
  float t = mod(time+8., 20.)-10.;
  float f = flow(r,hit.y,omega,t,footprint);
  float g2 = flow(r,hit.y,omega,t-sign(t)*10.,footprint);
  float filaments = mix(f,g2,smoothstep(0.,10.,abs(t)));
  float striae = exp(filaments);
  float inner = innerRadius(spin);
  float edge = smoothstep(inner,inner+.72,r);
  float peakRadius = spin == 0. ? 7.1 : 5.9;
  float profile = .96*peak((r-peakRadius)/.68) + .21*peak((r-7.1)/1.7)
                + .063*peak((r-9.)/3.2) + .024*peak((r-13.)/5.);
  // A thin scattering layer picks out the near-side stream.
  float nearSide = smoothstep(-.1,.82,cos(hit.y))*(1.-smoothstep(16.,60.,elevation));
  profile += 1.26*nearSide*peak((r-peakRadius)/.54);
  profile *= mix(1., .53+.47*peak((r-peakRadius)/1.0), nearSide);
  return shift * striae * profile * edge * (1.-smoothstep(20.,28.,r));
}

void main() {
  vec4 sky = texture(celestial,uv);
  vec4 hits = texture(crossings,uv);
  vec2 footprint = fwidth(hits.xz) * 1.55;
  // Backward tracing: sample a single rotating celestial sphere at the
  // lensed escape directions. Use the inverse rotation for the lookup.
  vec3 axis = vec3(0., skyRotation.xy);
  vec3 n = sky.xyz * skyRotation.z + cross(sky.xyz, axis) * skyRotation.w
         + axis * dot(axis, sky.xyz) * (1. - skyRotation.z);
  // The galactic plane retains its original tilt at time zero.
  float tilt = .465;
  vec2 plane = mat2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt))*n.xy;
  float longitude = atan(plane.x, n.z + 1.e-9);
  float latitude = asin(clamp(plane.y,-1.,1.));
  vec2 st = vec2(longitude, latitude) * (4./tau) + vec2(.51, .455);
  vec3 stars = texture(galaxy, st, -1.42).rgb * 1.5 * step(.5,dot(n,n));
  float flux = 0.;
  if (disk) {
    float near = radiance(hits.xy,sky.w,footprint.x);
    float far = radiance(hits.zw,sky.w,footprint.y);
    flux = near + .12*far/(1.+near);
    stars *= .22 + .49*exp(-4.*flux);
  }
  light = vec4(stars, min(10.,flux));
}
