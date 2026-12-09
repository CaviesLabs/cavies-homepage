// The light in the /in-action scenes: the drawing whose lines catch the light, the panes and pages
// that glow, the threads that tie a pane to its place on the drawing, soft glows (lamps, ripples,
// haze), the sheet of light that checks, the column where the pages form, and dust in the air.
// Every material keeps its own fog, so far things sink into the dark.
import * as THREE from "three";

export const FOG = {
  color: { value: new THREE.Color("#0a0809") },
  density: { value: 0.045 },
};
const FOG_GLSL = /* glsl */ `
uniform vec3 fogColor;
uniform float fogDensity;
float fogF(float d) { return 1.0 - exp(-fogDensity * fogDensity * d * d); }`;
const fogU = () => ({ fogColor: FOG.color, fogDensity: FOG.density });

const VS_UV = /* glsl */ `
varying vec2 vUv;
varying float vDist;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vec4 mv = viewMatrix * w;
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

/** The drawing lying in the dark: its lines in light, brighter in a pool round what the camera looks at.
 * pool is in world coordinates. */
export function sheetMaterial(lines: THREE.Texture) {
  return new THREE.ShaderMaterial({
    vertexShader: VS_UV,
    fragmentShader: /* glsl */ `
      precision highp float;
      ${FOG_GLSL}
      uniform sampler2D lines;
      uniform vec3 pool;
      uniform float poolR;
      uniform float gain;
      uniform float time;
      varying vec2 vUv;
      varying float vDist;
      varying vec3 vWorld;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      void main() {
        vec4 l = texture2D(lines, vUv);
        vec2 dp = vWorld.xz - pool.xz;
        float near = exp(-dot(dp, dp) / (poolR * poolR));
        // a slow sheen that runs across the sheet
        float band = dot(vWorld.xz, vec2(0.8, 0.6)) - mod(time * 1.1, 40.0) + 20.0;
        float sheen = exp(-band * band * 0.18) * 0.45;
        float lit = 0.06 + 0.95 * near + sheen * (0.3 + near);
        vec3 base = vec3(0.010, 0.0075, 0.007) * (0.85 + 0.3 * hash(floor(vUv * 900.0)));
        base += vec3(0.05, 0.032, 0.018) * near;
        vec3 c = base + l.rgb * l.a * lit * gain;
        c = mix(c, fogColor, fogF(vDist));
        gl_FragColor = vec4(c, 1.0);
      }`,
    uniforms: {
      lines: { value: lines },
      pool: { value: new THREE.Vector3() },
      poolR: { value: 3 },
      gain: { value: 1 },
      time: { value: 0 },
      ...fogU(),
    },
  });
}

/** A pane or page of light: its face glows; a rim, a tint and a wipe that forms it from the bottom up. */
export function glowPaperMaterial(map: THREE.Texture, w: number, h: number) {
  return new THREE.ShaderMaterial({
    vertexShader: VS_UV,
    fragmentShader: /* glsl */ `
      precision highp float;
      ${FOG_GLSL}
      uniform sampler2D map;
      uniform float gain;
      uniform vec3 tint;
      uniform vec3 rim;
      uniform float rimK;
      uniform float reveal;
      uniform float opacity;
      uniform vec2 size;
      varying vec2 vUv;
      varying float vDist;
      void main() {
        if (vUv.y > reveal) discard;
        // a paper is read at a slant and small: a sharper mip keeps its ink dark
        vec3 c = texture2D(map, vUv, -1.0).rgb * gain * tint;
        vec2 e = min(vUv, 1.0 - vUv) * size;
        float ed = min(e.x, e.y);
        c += rim * rimK * (exp(-ed / 0.014) + 0.18 * exp(-ed / 0.1));
        // the forming edge
        if (reveal < 0.999) c += vec3(1.6, 1.25, 0.85) * exp(-abs(vUv.y - reveal) * size.y / 0.035) * 3.0;
        // a paper is there to be read: the haze takes a third of it, not all, so its ink stays dark
        c = mix(c, fogColor * opacity, fogF(vDist) * 0.35);
        gl_FragColor = vec4(c, opacity);
      }`,
    uniforms: {
      map: { value: map },
      gain: { value: 1.0 },
      tint: { value: new THREE.Color(1, 1, 1) },
      rim: { value: new THREE.Color(1.0, 0.75, 0.45) },
      rimK: { value: 0.6 },
      reveal: { value: 1 },
      opacity: { value: 1 },
      size: { value: new THREE.Vector2(w, h) },
      ...fogU(),
    },
  });
}

/** A pane of dark glass: faintly see-through, what is drawn on it (black canvas, light lines) glows,
 * a thin bright rim and a second line inside it for the glass's thickness, and a glint of light that
 * runs along the edge as the camera moves. */
export function glassMaterial(map: THREE.Texture, w: number, h: number) {
  return new THREE.ShaderMaterial({
    vertexShader: VS_UV,
    fragmentShader: /* glsl */ `
      precision highp float;
      ${FOG_GLSL}
      uniform sampler2D map;
      uniform float gain;
      uniform vec3 glass;
      uniform vec3 rim;
      uniform float rimK;
      uniform float glint;
      uniform float opacity;
      uniform vec2 size;
      varying vec2 vUv;
      varying float vDist;
      void main() {
        // a little sharper than the mip chain alone, so small words keep their contrast
        vec3 e = texture2D(map, vUv, -0.4).rgb * gain;
        float lum = max(e.r, max(e.g, e.b));
        vec2 e2 = min(vUv, 1.0 - vUv) * size;
        float ed = min(e2.x, e2.y);
        // the slab: dark, a little lighter toward the top where the light falls
        vec3 c = glass * (0.55 + 0.9 * vUv.y) + e;
        // where the glint is along the diagonal, top left to bottom right
        float s = (vUv.x * size.x + (1.0 - vUv.y) * size.y) / (size.x + size.y);
        float g = exp(-pow((s - glint) * 7.0, 2.0));
        float edge = exp(-ed / 0.006) + 0.22 * exp(-ed / 0.05) + 0.3 * exp(-abs(ed - 0.028) / 0.0035);
        c += rim * rimK * edge * (0.75 + 3.0 * g);
        // a faint sheen across the face with the glint
        c += rim * 0.018 * exp(-pow((s - glint) * 2.5, 2.0));
        float a = clamp(0.985 + lum * 1.2 + edge * rimK, 0.0, 1.0) * opacity;
        c = mix(c, fogColor, fogF(vDist));
        gl_FragColor = vec4(c, a);
      }`,
    uniforms: {
      map: { value: map },
      gain: { value: 1.0 },
      glass: { value: new THREE.Color(0.011, 0.009, 0.012) },
      rim: { value: new THREE.Color(1.0, 0.75, 0.45) },
      rimK: { value: 0.6 },
      glint: { value: 0.5 },
      opacity: { value: 1 },
      size: { value: new THREE.Vector2(w, h) },
      ...fogU(),
    },
    transparent: true,
  });
}

/** A thread of light along a cubic curve, drawn as a ribbon that faces the camera. */
export function threadMesh(segments = 64) {
  const n = segments + 1;
  const t = new Float32Array(n * 2);
  const side = new Float32Array(n * 2);
  const pos = new Float32Array(n * 2 * 3);
  const index: number[] = [];
  for (let i = 0; i < n; i++) {
    t[i * 2] = t[i * 2 + 1] = i / segments;
    side[i * 2] = -1;
    side[i * 2 + 1] = 1;
    if (i < segments) {
      const a = i * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aT", new THREE.BufferAttribute(t, 1));
  g.setAttribute("aSide", new THREE.BufferAttribute(side, 1));
  g.setIndex(index);
  const m = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      uniform vec3 p0;
      uniform vec3 p1;
      uniform vec3 p2;
      uniform vec3 p3;
      uniform float from;
      uniform float to;
      uniform float width;
      attribute float aT;
      attribute float aSide;
      varying float vT;
      varying float vSide;
      varying float vDist;
      vec3 bez(float t) {
        float u = 1.0 - t;
        return u * u * u * p0 + 3.0 * u * u * t * p1 + 3.0 * u * t * t * p2 + t * t * t * p3;
      }
      void main() {
        float t = mix(from, to, aT);
        // the points are in the coordinates of the scene's own group (each scene sits at its own place)
        mat4 mv = viewMatrix * modelMatrix;
        vec4 a = mv * vec4(bez(t), 1.0);
        vec4 b = mv * vec4(bez(min(1.0, t + 0.01)), 1.0);
        vec4 c = mv * vec4(bez(max(0.0, t - 0.01)), 1.0);
        vec2 dir = normalize(b.xy - c.xy + 1e-5);
        vec2 n = vec2(-dir.y, dir.x);
        // at least about a pixel and a half wide however far it is
        float w = width + -a.z * 0.0035;
        a.xy += n * aSide * w;
        vT = t;
        vSide = aSide;
        vDist = -a.z;
        gl_Position = projectionMatrix * a;
      }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      ${FOG_GLSL}
      uniform vec3 color;
      uniform float intensity;
      uniform float time;
      uniform float pulse;
      varying float vT;
      varying float vSide;
      varying float vDist;
      void main() {
        float core = exp(-vSide * vSide * 5.0);
        float run = fract(time * 0.45);
        float dot1 = exp(-pow((vT - run) * 14.0, 2.0)) * pulse;
        float k = core * (0.55 + 2.5 * dot1) * intensity * (1.0 - fogF(vDist));
        gl_FragColor = vec4(color * k, 1.0);
      }`,
    uniforms: {
      p0: { value: new THREE.Vector3() },
      p1: { value: new THREE.Vector3() },
      p2: { value: new THREE.Vector3() },
      p3: { value: new THREE.Vector3() },
      from: { value: 0 },
      to: { value: 1 },
      width: { value: 0.012 },
      color: { value: new THREE.Color(1.0, 0.72, 0.4) },
      intensity: { value: 1 },
      time: { value: 0 },
      pulse: { value: 1 },
      ...fogU(),
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  return { mesh, u: m.uniforms };
}

/** A soft glow on a square: a blob, or a ring when ring > 0. Additive. */
export function glowMaterial(color: THREE.ColorRepresentation, ring = 0) {
  return new THREE.ShaderMaterial({
    vertexShader: VS_UV,
    fragmentShader: /* glsl */ `
      precision highp float;
      ${FOG_GLSL}
      uniform vec3 color;
      uniform float intensity;
      uniform float ring;
      uniform float ringW;
      varying vec2 vUv;
      varying float vDist;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float k = ring > 0.0 ? exp(-pow((d - ring) / ringW, 2.0)) : exp(-d * d * 4.5) * (1.0 - smoothstep(0.8, 1.0, d));
        gl_FragColor = vec4(color * k * intensity * (1.0 - fogF(vDist)), 1.0);
      }`,
    uniforms: {
      color: { value: new THREE.Color(color) },
      intensity: { value: 1 },
      ring: { value: ring },
      ringW: { value: 0.06 },
      ...fogU(),
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/** The sheet of light that runs the checks: a band with a bright edge and a soft trail. */
export function sweepMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: VS_UV,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform vec3 color;
      uniform float intensity;
      varying vec2 vUv;
      void main() {
        // the edge leads at vUv.x = 0.85; the trail falls off behind it
        float x = vUv.x - 0.85;
        float edge = exp(-x * x * 9000.0);
        float trail = x < 0.0 ? exp(x * 9.0) * 0.22 : exp(-x * 60.0) * 0.2;
        float y = abs(vUv.y - 0.5) * 2.0;
        float fade = 1.0 - smoothstep(0.55, 1.0, y);
        gl_FragColor = vec4(color * (edge * 3.0 + trail) * fade * intensity, 1.0);
      }`,
    uniforms: {
      color: { value: new THREE.Color(1.0, 0.86, 0.62) },
      intensity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/** The column of light: brightest through its middle, fading up into the dark. */
export function columnMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec3 vN;
      varying vec3 vV;
      varying float vY;
      varying float vDist;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vec4 mv = viewMatrix * w;
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        vY = uv.y;
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      ${FOG_GLSL}
      uniform vec3 color;
      uniform float intensity;
      uniform float rise;
      uniform float time;
      varying vec3 vN;
      varying vec3 vV;
      varying float vY;
      varying float vDist;
      void main() {
        float through = pow(abs(dot(vN, vV)), 2.5);
        float up = smoothstep(0.0, 0.04, vY) * (1.0 - smoothstep(0.25, 1.0, vY));
        float grow = smoothstep(rise, rise - 0.15, vY);
        float shimmer = 0.85 + 0.15 * sin(vY * 40.0 - time * 2.0);
        float k = through * up * grow * shimmer * intensity * (1.0 - fogF(vDist) * 0.7);
        gl_FragColor = vec4(color * k, 1.0);
      }`,
    uniforms: {
      color: { value: new THREE.Color(1.0, 0.78, 0.5) },
      intensity: { value: 0 },
      rise: { value: 0 },
      time: { value: 0 },
      ...fogU(),
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/** Dust in the air: soft points that grow and fade the further they are from the focus. */
export function dust(count: number) {
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (rnd() - 0.5) * 22;
    pos[i * 3 + 1] = rnd() * 8 + 0.1;
    pos[i * 3 + 2] = (rnd() - 0.5) * 18 - 1;
    seed[i] = rnd();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  const m = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      uniform float time;
      uniform float focus;
      uniform float aperture;
      uniform float pxScale;
      uniform float clearFront;
      attribute float aSeed;
      varying float vA;
      void main() {
        vec3 p = position;
        p.x += sin(time * 0.07 + aSeed * 31.0) * 0.6;
        p.y += sin(time * 0.05 + aSeed * 17.0) * 0.4 + time * 0.02 * (aSeed - 0.3);
        p.y = mod(p.y, 8.0) + 0.1;
        p.z += cos(time * 0.06 + aSeed * 23.0) * 0.6;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float z = -mv.z;
        float coc = abs(z - focus) / z * aperture * pxScale;
        float size = (0.022 / z) * pxScale * (0.6 + aSeed);
        gl_PointSize = max(1.5, size + coc);
        float spread = max(1.0, (size + coc) / max(size, 1.5));
        vA = (0.35 + 0.65 * aSeed) / (spread * spread) * smoothstep(0.4, 1.5, z) * (1.0 - smoothstep(14.0, 24.0, z));
        // with a pane in focus, no mote passes in front of it: only those behind the focus plane show
        vA *= mix(1.0, smoothstep(focus + 0.1, focus + 0.8, z), clearFront);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform vec3 color;
      uniform float intensity;
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float k = (1.0 - smoothstep(0.55, 1.0, d));
        gl_FragColor = vec4(color * k * vA * intensity, 1.0);
      }`,
    uniforms: {
      time: { value: 0 },
      focus: { value: 5 },
      aperture: { value: 0.03 },
      pxScale: { value: 800 },
      clearFront: { value: 0 },
      color: { value: new THREE.Color(1.0, 0.8, 0.6) },
      intensity: { value: 1.4 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(g, m);
  points.frustumCulled = false;
  points.renderOrder = 6;
  return { points, u: m.uniforms };
}
