uniform sampler2D scene;
uniform vec2 origin;
uniform float drift;
uniform float intensity;
uniform vec2 veil;
uniform bool portrait;
uniform bool compact;
uniform bool disk;
out vec4 color;

void main() {
  vec2 p = origin + (uv-origin) / drift;
  vec4 image = textureLod(scene,p,0.);
  float clearance = portrait && !compact ? 1.-uv.y : uv.x;
  float mask = smoothstep(veil.x,veil.y,clearance);
  if (compact) mask *= 1.-smoothstep(.20,.255,1.-uv.y);
  vec3 rgb = image.rgb * mix(.38,1.,mask) * mix(.7,1.,intensity);
  if (disk) {
    float glow = textureLod(scene,p,2.1).a * .24 + textureLod(scene,p,3.6).a * .17
               + textureLod(scene,p,5.0).a * .15 + textureLod(scene,p,6.3).a * .18;
    float luminosity = image.a * 1.63 + 1.21*glow;
    vec3 plasma = 1.-exp(-luminosity * vec3(1.27,.66,.295));
    rgb += plasma * mask * intensity;
  }
  color = vec4(rgb,1.);
}
