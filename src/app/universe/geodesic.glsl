// Boyer–Lindquist coordinates, G = M = c = E_infinity = 1.
// Backwards Mino time scaled by b. State = (b/r, n), where n is a unit
// direction on the sphere in a frame with radial frame dragging removed.
// This avoids divisions by sin(theta) and sign switches at turning points.
struct Ray {
  vec4 hits; // first two emitting equator crossings (radius, azimuth)
  vec3 sky;  // escaping direction in camera axes, zero on capture
  float lambda;
#ifdef CHECK_RAYS
  vec2 drift;
  float fate;
#endif
};

vec4 force(vec4 x, vec3 radial, float l2, float a2) {
  float u = x.x;
  vec3 angular = -(l2 + 2.0 * a2 * x.w * x.w) * x.yzw;
  angular.z += a2 * x.w;
  return vec4(u * (radial.x + u * (radial.y + u * radial.z)), angular);
}

float drag(float u, float a, float lambda, float b) {
  float w = u / b;
  return -(a / b) * w * (2.0 - a * lambda * w)
       / max(0.0001, 1.0 - 2.0 * w + a * a * w * w);
}

vec4 interpolateRay(vec4 x, vec4 v, vec4 y, vec4 w, float t) {
  return mix(x, y, t) + t * (1.0 - t) * mix(v - (y - x), (y - x) - w, t);
}

Ray traceRay(vec2 screen, float a, float elevation, float radius, float h) {
  Ray ray;
  ray.sky = vec3(0);
  ray.hits = vec4(0);
#ifdef CHECK_RAYS
  ray.drift = vec2(0);
  ray.fate = 0.0;
#endif
  // Locally non-rotating (ZAMO) observer. Normalize the conserved photon
  // energy at infinity after transforming the pinhole ray out of the tetrad.
  float s = sin(elevation), c = cos(elevation);
  float r2 = radius * radius, aa = a * a;
  float sigma = r2 + aa * s * s;
  float delta = r2 - 2.0 * radius + aa;
  float A = (r2 + aa) * (r2 + aa) - aa * delta * c * c;
  float focal = radius / sqrt(1.0 - 2.0 / radius);
  vec3 d = normalize(vec3(screen, focal));
  float L = -d.x * c * sqrt(A / sigma);
  float energy = sqrt(sigma * delta / A) + 2.0 * a * radius / A * L;
  float lambda = L / energy;
  float polar = d.y * sqrt(sigma) / energy;
  float q = polar * polar + s * s * (lambda * lambda / (c * c) - aa);
  ray.lambda = lambda;
  float b2 = max(4.0, q + lambda * lambda);
  float b = sqrt(b2);
  float l2 = (q + lambda * lambda) / b2;
  float a2 = aa / b2;
  vec3 radial = vec3(a2 - l2, 3.0 * (q + (lambda-a)*(lambda-a)) / (b2*b), -2.0*a2*q/b2);
  vec3 axis = vec3(c, 0, s), up = vec3(-s, 0, c);
  vec4 x = vec4(b / radius, axis);
  vec4 v = vec4(d.z * sqrt(sigma * delta) / (r2 * energy),
                (polar * up + vec3(0, -lambda / c, 0)) / b);
  float horizon = b / (1.0 + sqrt(1.0-aa));
  float angle = 0.0;
  float h2 = h * h;
  float f1 = drag(x.x, a, lambda, b);
  vec4 k1 = force(x, radial, l2, a2);
  // The bound only affects exponentially thin, near-critical images.
  for (int i = 0; i < 224; i++) {
    vec4 mid = x + (0.5*h) * v;
    vec4 k2 = force(mid, radial, l2, a2);
    vec4 mid2 = mid + (0.25*h2) * k1;
    vec4 k3 = force(mid2, radial, l2, a2);
    vec4 end = x + h*v + (0.5*h2) * k2;
    vec4 k4 = force(end, radial, l2, a2);
    vec4 y = x + h*v + (h2/6.0)*(k1+k2+k3);
    vec4 w = v + (h/6.0)*(k1+2.0*(k2+k3)+k4);
    float f2 = drag(mid.x, a, lambda, b);
    float f3 = drag(mid2.x, a, lambda, b);
    float f4 = drag(end.x, a, lambda, b);
    float turn = (h/6.0) * (f1 + 2.0*(f2+f3) + f4);
#ifdef CHECK_RAYS
    float u = y.x;
    float U = 1.0 + u*u*(radial.x + u*(2.0/3.0*radial.y + 0.5*u*radial.z));
    float Z = q/b2 + y.w*y.w*(a2-l2-a2*y.w*y.w);
    ray.drift = max(ray.drift, abs(vec2(w.x*w.x - U, w.w*w.w - Z)));
#endif
    if (x.w * y.w <= 0.0 && ray.hits.z == 0.0) {
      float t = x.w / (x.w - y.w);
      t += interpolateRay(x, h*v, y, h*w, t).w / (x.w - y.w);
      vec4 hit = interpolateRay(x, h*v, y, h*w, t);
      if (hit.x > b/29.0 && hit.x < b/innerRadius(a)) {
        float phi = atan(hit.z, hit.y) + angle + t * (turn + (1.0-t) * (h*f1-turn));
        vec2 point = vec2(b / hit.x, phi);
        if (ray.hits.x == 0.0) ray.hits.xy = point;
        else ray.hits.zw = point;
      }
    }
    if (y.x >= horizon) {
#ifdef CHECK_RAYS
      ray.fate = -1.0;
#endif
      break;
    }
    if (y.x <= 0.0) {
      float t = x.x / (x.x - y.x);
      t += interpolateRay(x, h*v, y, h*w, t).x / (x.x - y.x);
      vec3 n = interpolateRay(x, h*v, y, h*w, t).yzw;
      float phi = angle + t * (turn + (1.0-t) * (h*f1-turn));
      n.xy = mat2(cos(phi), sin(phi), -sin(phi), cos(phi)) * n.xy;
      ray.sky = normalize(vec3(n.y, dot(n, up), -dot(n, axis)));
#ifdef CHECK_RAYS
      ray.fate = 1.0;
#endif
      break;
    }
    x = y;
    v = w;
    k1 = force(x, radial, l2, a2);
    f1 = drag(x.x, a, lambda, b);
    angle += turn;
  }
  return ray;
}
