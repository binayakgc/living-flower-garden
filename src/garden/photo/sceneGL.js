/**
 * Draws the living garden photograph with WebGL, one full-screen pass per frame:
 *  - the wind sways the meadow and the cherry blossoms (a gentle, travelling
 *    displacement, weighted by the mask's green channel),
 *  - the sky (mask red) is painted live: its colours, the sun and its glow,
 *    drifting clouds, the moon and twinkling stars follow the sky clock,
 *  - the land is relit for the hour: neutral at midday, golden near sunrise and
 *    sunset, violet at dusk, moonlit blue at night, with distance haze (mask blue).
 * WebGL 1 / GLSL ES 1.0 so it runs on practically every device.
 */
const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uPhoto;
uniform sampler2D uMask;
uniform float uTime, uWind, uMotion, uAspect, uRidge;
uniform float uDay, uWarm, uDawn, uSunVis, uPhotoSky, uMoonA;
uniform vec2 uSun, uMoon;
uniform vec3 uSunCol;
uniform float uCloud, uRain, uSnow, uFog, uFlash;
uniform vec3 uTint;
uniform vec3 uFw;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return v;
}

// cumulus field: 0 = clear sky, 1 = thick cloud. Smaller and flatter towards the horizon.
float cloudField(vec2 uv, float h, float t) {
  float far = mix(1.8, 1.0, smoothstep(0.0, 0.7, h));
  vec2 p = vec2(uv.x * uAspect * 2.0 * far + t * 0.012, uv.y * 2.5 * far * mix(1.6, 1.0, smoothstep(0.0, 0.6, h)));
  vec2 q = vec2(noise(p * 0.8 + vec2(t * 0.004, 0.0)), noise(p * 0.8 + vec2(5.2, 1.3)));
  float n = fbm(p + q * 0.9);
  return n + (noise(p * 0.45 + 2.0) - 0.5) * 0.18; // big lumps, so clouds gather into heaps
}
float cloudCover(float n) {
  float th = mix(0.7, 0.36, clamp(uCloud, 0.0, 1.0));
  return smoothstep(th, th + 0.06, n) * smoothstep(0.0, 0.15, uCloud); // a clear sky stays clear
}

// sky colour at height h (0 at the horizon, 1 at the top of the picture)
vec3 skyColour(float h) {
  vec3 dayTop = vec3(0.24, 0.47, 0.88), dayMid = vec3(0.47, 0.67, 0.93), dayHor = vec3(0.76, 0.86, 0.96);
  vec3 golTop = vec3(0.40, 0.38, 0.78), golMid = vec3(0.93, 0.55, 0.70), golHor = vec3(1.00, 0.70, 0.38);
  vec3 dawTop = vec3(0.38, 0.50, 0.84), dawMid = vec3(0.96, 0.72, 0.78), dawHor = vec3(1.00, 0.84, 0.64);
  vec3 wTop = mix(golTop, dawTop, uDawn), wMid = mix(golMid, dawMid, uDawn), wHor = mix(golHor, dawHor, uDawn);
  vec3 top = mix(dayTop, wTop, uWarm), mid = mix(dayMid, wMid, uWarm), hor = mix(dayHor, wHor, uWarm);
  vec3 c = h < 0.45 ? mix(hor, mid, smoothstep(0.0, 0.45, h)) : mix(mid, top, smoothstep(0.45, 1.0, h));
  vec3 tw = mix(mix(vec3(0.78, 0.44, 0.46), vec3(0.86, 0.60, 0.62), uDawn), vec3(0.11, 0.11, 0.32), pow(h, 0.7));
  vec3 nt = mix(vec3(0.07, 0.08, 0.20), vec3(0.015, 0.025, 0.085), pow(h, 0.6));
  c = mix(c, tw, 1.0 - smoothstep(0.3, 0.78, uDay));
  c = mix(c, nt, 1.0 - smoothstep(0.0, 0.36, uDay));
  return c;
}

void main() {
  vec2 uv = vUv;
  // the photograph's own golden sky only belongs to a clear evening
  float photoSky = uPhotoSky * (1.0 - clamp(uCloud * 1.3 + uFog, 0.0, 1.0));
  // overcast greys the whole sky; below that the clouds are separate, with clear sky between them
  float overcast = smoothstep(0.5, 0.95, uCloud);
  float scattered = clamp(uCloud * 2.2, 0.0, 1.0) * (1.0 - overcast);
  float sunH = clamp((uRidge - uSun.y) / uRidge, 0.0, 1.0);
  float sunCov = uCloud > 0.01 ? cloudCover(cloudField(uSun, sunH, uTime)) * (1.0 - photoSky) : 0.0;
  float sunVis = uSunVis * (1.0 - overcast * 0.97) * (1.0 - sunCov * 0.85);
  vec4 m = texture2D(uMask, uv);
  float t = uTime;

  // wind: a sway plus gust bands that roll across the meadow
  vec2 d = vec2(0.0);
  float sw = m.g * uMotion;
  if (sw > 0.002) {
    float band = 0.5 + 0.5 * sin(uv.x * 7.0 - t * 1.15 + sin(t * 0.31) * 2.5);
    float n = noise(uv * vec2(18.0, 10.0) + vec2(t * 0.35, 0.0));
    float s = sin(t * 1.8 + uv.x * 34.0 + n * 6.2832) * 0.55 + sin(t * 3.1 + uv.y * 60.0 + uv.x * 15.0) * 0.2;
    float depth = smoothstep(0.42, 1.0, uv.y);
    float amp = mix(0.0017, 0.0036, depth);
    d.x = (s * 0.6 + band * 1.1 - 0.4) * uWind * amp * sw;
    d.y = -abs(d.x) * 0.35;
  }
  vec3 c = texture2D(uPhoto, uv + d).rgb;

  float h = clamp((uRidge - uv.y) / uRidge, 0.0, 1.0);
  vec3 horizon = skyColour(0.0);
  vec2 toSun = vec2((uv.x - uSun.x) * uAspect, uv.y - uSun.y);
  float sunDist = length(toSun);

  // ---- land, relit for the hour ----
  // the photograph has the sunset baked in: a bright, orange glow around its sun
  // and long rays across the valley. Away from the golden hour, calm that down.
  vec2 toBaked = vec2((uv.x - 0.706) * uAspect, (uv.y - 0.37) * 1.6);
  float baked = exp(-length(toBaked) * 3.2) * (1.0 - m.r) * (1.0 - photoSky);
  float bl = dot(c, vec3(0.3, 0.59, 0.11));
  vec3 calm = mix(vec3(bl), c, 0.7) * vec3(0.86, 0.9, 1.0);
  c = mix(c, calm * (1.0 - 0.28 * baked), clamp(baked * (1.6 + uCloud * 1.2), 0.0, 0.92));
  float lum = dot(c, vec3(0.3, 0.59, 0.11));
  vec3 noon = pow(c, vec3(0.94)) * vec3(0.93, 1.0, 1.12) * 1.05;
  noon = mix(vec3(dot(noon, vec3(0.3, 0.59, 0.11))), noon, 0.92);
  vec3 dayL = mix(noon, c, uWarm);
  dayL = mix(dayL, dayL * vec3(1.02, 0.97, 1.06), uDawn * uWarm * 0.6);
  vec3 twL = c * mix(vec3(0.56, 0.45, 0.72), vec3(0.62, 0.52, 0.74), uDawn);
  // moonlight: blue-silver, brighter on the pale petals, and a little of each flower's own colour kept
  vec3 nightL = pow(vec3(lum), vec3(1.15)) * vec3(0.42, 0.5, 0.95) * 0.85 + c * vec3(0.16, 0.15, 0.26);
  nightL += vec3(0.05, 0.07, 0.16) * m.b * (1.0 - uDay);                          // mist in the valley
  nightL += vec3(0.5, 0.55, 0.9) * exp(-length(vec2((uv.x - uMoon.x) * uAspect, uv.y - uMoon.y)) * 3.5) * 0.12 * uMoonA * (m.b + 0.3);
  vec3 land = mix(nightL, twL, smoothstep(0.0, 0.55, uDay));
  land = mix(land, dayL, smoothstep(0.45, 1.0, uDay));
  land = mix(land, horizon, m.b * 0.42);
  land += uSunCol * exp(-sunDist * 5.0) * 0.22 * uWarm * sunVis * (m.b + 0.25);
  // weather on the land: soft grey light under cloud, darker and cooler in rain, pale in snow
  float ll = dot(land, vec3(0.3, 0.59, 0.11));
  land = mix(land, vec3(ll) * vec3(0.93, 0.96, 1.02), overcast * 0.4 + uCloud * 0.08 + uRain * 0.15);
  land *= 1.0 - overcast * 0.2 - uCloud * 0.04 - uRain * 0.14 - sunCov * scattered * 0.1;
  // shadows of passing clouds sliding over the hills and the meadow
  if (scattered > 0.01 && m.r < 0.99) {
    vec2 sp = vec2(uv.x * uAspect * 1.1 + uTime * 0.012, uv.y * 2.2);
    float shade = smoothstep(0.52, 0.66, fbm(sp + vec2(3.7, 8.1)) + (uCloud - 0.45) * 0.25);
    land *= 1.0 - shade * scattered * 0.2 * smoothstep(0.3, 0.8, uDay);
  }
  land = mix(land, land * vec3(0.9, 0.95, 1.05), uRain * 0.6);
  land = mix(land, land * 0.7 + vec3(0.5, 0.54, 0.62) * mix(0.25, 1.0, uDay), uSnow * 0.35);
  land *= uTint;

  // ---- sky, painted live ----
  vec3 sky = land;
  if (m.r > 0.002) {
    sky = skyColour(h);
    // the sun: soft glow, a band along the horizon when it is low, then the disc
    // overcast: the sky greys over
    vec3 grey = mix(vec3(0.55, 0.58, 0.63), vec3(0.74, 0.76, 0.79), uSnow) * mix(0.12, 1.0, smoothstep(0.0, 0.8, uDay)) * (1.0 - uRain * 0.3);
    sky = mix(sky, grey, overcast * 0.88 + scattered * 0.06);
    sky += uSunCol * (exp(-sunDist * 8.0) * 0.5 + exp(-sunDist * 28.0) * 0.55) * sunVis;
    sky += uSunCol * exp(-abs(uv.y - uRidge) * 12.0) * exp(-abs(toSun.x) * 2.0) * 0.4 * uWarm * sunVis;
    sky = mix(sky, vec3(1.0, 0.97, 0.9), smoothstep(0.03, 0.024, sunDist) * sunVis);
    // drifting clouds, lit by the sun or the moon
    float cl = cloudField(uv, h, t);
    float cov = cloudCover(cl) * smoothstep(0.02, 0.12, h) * (1.0 - photoSky);
    // thick middles sit in their own shadow; thin edges and the side facing the sun glow
    float thick = smoothstep(0.0, 0.3, cl - mix(0.7, 0.36, clamp(uCloud, 0.0, 1.0)));
    float toward = cloudField(uv + normalize(vec2(uSun.x - uv.x, uSun.y - uv.y) + 1e-4) * 0.02, h, t);
    float rim = clamp((cl - toward) * 9.0, 0.0, 1.0);
    vec3 lit = mix(vec3(1.0), uSunCol * 1.05 + vec3(0.1, 0.05, 0.12), uWarm * (1.0 - overcast * 0.7)) * mix(0.3, 1.0, uDay) * (1.0 - uRain * 0.4 - overcast * 0.15);
    vec3 shadowCol = lit * mix(vec3(0.62, 0.66, 0.76), vec3(0.72, 0.74, 0.8), overcast);
    vec3 cloudCol = mix(lit, shadowCol, thick * (0.55 + 0.45 * rim));
    cloudCol += uSunCol * exp(-sunDist * 6.0) * (1.0 - thick) * 0.35 * sunVis * uDay;  // silver lining near the sun
    cloudCol = mix(vec3(0.14, 0.16, 0.27) * (0.8 + 0.4 * (1.0 - thick)), cloudCol, smoothstep(0.0, 0.5, uDay));
    sky = mix(sky, cloudCol, cov * mix(0.92, 0.7, overcast));
    // stars
    float dark = (1.0 - smoothstep(0.0, 0.4, uDay));
    vec2 g = uv * vec2(uAspect * 110.0, 110.0);
    vec2 id = floor(g);
    float r = hash(id);
    if (r > 0.972 && dark > 0.0) {
      vec2 off = vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5;
      float sz = 0.1 + (r - 0.972) * 5.0;
      float st = smoothstep(sz, 0.0, length(fract(g) - 0.5 - off * 0.6));
      float tw = 0.55 + 0.45 * sin(t * (1.5 + r * 3.0) + r * 60.0);
      sky += vec3(0.95, 0.96, 1.0) * st * tw * dark * dark * (1.0 - cov) * (1.0 - uCloud) * (1.0 - uFog) * smoothstep(0.03, 0.2, h) * 1.6;
    }
    // the moon
    vec2 toMoon = vec2((uv.x - uMoon.x) * uAspect, uv.y - uMoon.y);
    float md = length(toMoon);
    float moonA = uMoonA * (1.0 - uCloud * 0.8) * (1.0 - uFog * 0.7);
    sky += vec3(0.55, 0.62, 0.95) * exp(-md * 11.0) * 0.4 * moonA;
    vec3 moonCol = vec3(0.97, 0.96, 0.9) * (0.82 + 0.18 * noise(toMoon * 90.0 + 4.0));
    sky = mix(sky, moonCol, smoothstep(0.027, 0.023, md) * moonA * (1.0 - cov * 0.6));
    // around the golden moment the photograph's own sky shows through
    sky = mix(sky, texture2D(uPhoto, uv).rgb, photoSky);
  }

  vec3 col = mix(land, sky, m.r);
  // fog: thicker with distance
  vec3 fogCol = mix(vec3(0.1, 0.11, 0.18), mix(vec3(0.8, 0.82, 0.85), vec3(0.92, 0.8, 0.74), uWarm * 0.5), smoothstep(0.0, 0.8, uDay));
  col = mix(col, fogCol, uFog * clamp(0.22 + m.b * 0.6 + m.r * 0.5, 0.0, 0.85));
  // lightning
  col += vec3(0.8, 0.85, 1.0) * uFlash * (0.18 + m.r * 0.55);
  // fireworks light the sky, the hills and the flowers in their colour
  col += uFw * (0.08 + m.r * 0.22 + m.b * 0.12 + smoothstep(0.55, 1.0, uv.y) * 0.08);
  gl_FragColor = vec4(col, 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader compile failed');
  return s;
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`could not load ${url}`));
    img.src = url;
  });
}

export class SceneGL {
  /** Throws if WebGL is unavailable, so the caller can fall back to the plain photograph. */
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false, powerPreference: 'default' });
    if (!gl) throw new Error('WebGL unavailable');
    this.gl = gl;
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link failed');
    gl.useProgram(prog);
    this.prog = prog;
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = {};
    ['uPhoto', 'uMask', 'uTime', 'uWind', 'uMotion', 'uAspect', 'uRidge', 'uDay', 'uWarm', 'uDawn', 'uSunVis', 'uPhotoSky', 'uMoonA', 'uSun', 'uMoon', 'uSunCol',
      'uCloud', 'uRain', 'uSnow', 'uFog', 'uFlash', 'uTint', 'uFw']
      .forEach((n) => { this.u[n] = gl.getUniformLocation(prog, n); });
    this.ready = false;
  }

  async load(photoUrl, maskUrl) {
    const [photo, mask] = await Promise.all([loadImage(photoUrl), loadImage(maskUrl)]);
    const gl = this.gl;
    gl.useProgram(this.prog);
    this.tex = [];
    const tex = (img, unit) => {
      const t = gl.createTexture();
      this.tex[unit] = t;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };
    tex(photo, 0);
    tex(mask, 1);
    gl.uniform1i(this.u.uPhoto, 0);
    gl.uniform1i(this.u.uMask, 1);
    this.aspect = photo.width / photo.height;
    this.ready = true;
  }

  resize(cssW, cssH, dpr) {
    const w = Math.max(1, Math.round(cssW * dpr));
    const h = Math.max(1, Math.round(cssH * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.gl.viewport(0, 0, w, h);
  }

  /** w: weather look { cloud, rain, snow, fog, flash, tint: [r, g, b] } */
  render(time, wind, motion, s, ridge, w = {}) {
    if (!this.ready) return;
    const { gl, u } = this;
    gl.useProgram(this.prog);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex[0]);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tex[1]);
    gl.uniform1f(u.uTime, time);
    gl.uniform1f(u.uWind, wind);
    gl.uniform1f(u.uMotion, motion);
    gl.uniform1f(u.uAspect, this.aspect);
    gl.uniform1f(u.uRidge, ridge);
    gl.uniform1f(u.uDay, s.day);
    gl.uniform1f(u.uWarm, s.warm);
    gl.uniform1f(u.uDawn, s.dawn);
    gl.uniform1f(u.uSunVis, s.sunVis);
    gl.uniform1f(u.uPhotoSky, s.photoSky);
    gl.uniform1f(u.uMoonA, s.moonA);
    gl.uniform2f(u.uSun, s.sunX, s.sunY);
    gl.uniform2f(u.uMoon, s.moonX, s.moonY);
    gl.uniform3f(u.uSunCol, s.sunCol[0], s.sunCol[1], s.sunCol[2]);
    gl.uniform1f(u.uCloud, w.cloud || 0);
    gl.uniform1f(u.uRain, w.rain || 0);
    gl.uniform1f(u.uSnow, w.snow || 0);
    gl.uniform1f(u.uFog, w.fog || 0);
    gl.uniform1f(u.uFlash, w.flash || 0);
    const t3 = w.tint || [1, 1, 1];
    gl.uniform3f(u.uTint, t3[0], t3[1], t3[2]);
    const fw = w.fw || [0, 0, 0];
    gl.uniform3f(u.uFw, fw[0], fw[1], fw[2]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
