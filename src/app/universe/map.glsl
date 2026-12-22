uniform vec2 dimensions;
uniform vec2 origin;
uniform float scale;
uniform float elevation;
uniform float spin;
layout(location=0) out vec4 crossings;
layout(location=1) out vec4 celestial;
void main() {
  vec2 coord = (uv - origin) * dimensions / scale;
  const float roll = .125;
  vec2 screen = mat2(cos(roll), -sin(roll), sin(roll), cos(roll)) * coord;
  Ray ray = traceRay(screen, spin, elevation, observerRadius, stepSize);
  crossings = ray.hits;
  celestial = vec4(ray.sky, ray.lambda);
}
