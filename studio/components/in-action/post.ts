// The lens for the /in-action scenes: the frame is drawn into a float target with its depth, then
// 1. shallow focus (a gather blur sized by each pixel's distance from the focus plane) and motion blur
//    (each pixel's own movement since the last frame, found by reprojecting its depth),
// 2. bloom (a chain of half-size targets, down then up),
// 3. the finish: colour fringing toward the edges (only where the lens blurs), a vignette, the dim for the cards, tone mapping,
//    a grade (cool shadows, warm light) and grain.
import * as THREE from "three";

const VS = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const LENS_FS = /* glsl */ `
precision highp float;
#include <packing>
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform vec2 resolution;
uniform float cameraNear;
uniform float cameraFar;
uniform float focus;
uniform float aperture;
uniform float maxBlur;
uniform mat4 invViewProj;
uniform mat4 prevViewProj;
uniform float shutter;
varying vec2 vUv;
float depthAt(vec2 uv) { return texture2D(tDepth, uv).x; }
float viewZ(float d) { return -perspectiveDepthToViewZ(d, cameraNear, cameraFar); }
float cocAt(float z) { return clamp(abs(z - focus) / z * aperture, 0.0, maxBlur); }
void main() {
  float d = depthAt(vUv);
  float coc = cocAt(viewZ(d));
  vec3 col = texture2D(tColor, vUv).rgb;
  if (coc * resolution.y > 0.75) {
    vec2 aspect = vec2(resolution.y / resolution.x, 1.0);
    vec3 acc = col;
    float wsum = 1.0;
    for (int i = 0; i < 16; i++) {
      float fi = float(i);
      float r = sqrt((fi + 0.5) / 16.0);
      float a = fi * 2.39996;
      vec2 uv = vUv + vec2(cos(a), sin(a)) * r * coc * aspect;
      float sc = cocAt(viewZ(depthAt(uv)));
      // a sharp neighbour does not bleed into the blur behind it
      float w = smoothstep(0.0, coc, sc + coc * 0.15);
      acc += texture2D(tColor, uv).rgb * w;
      wsum += w;
    }
    col = acc / wsum;
  }
  // motion blur: where was this pixel last frame?
  vec4 world = invViewProj * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  world /= world.w;
  vec4 prev = prevViewProj * world;
  vec2 prevUv = prev.xy / prev.w * 0.5 + 0.5;
  vec2 vel = (vUv - prevUv) * shutter;
  float len = length(vel);
  if (len > 0.08) vel *= 0.08 / len;
  if (len * resolution.y > 1.5) {
    vec3 acc = col;
    for (int i = 0; i < 10; i++) {
      float t = (float(i) + 0.5) / 10.0 - 0.5;
      acc += texture2D(tColor, vUv - vel * t).rgb;
    }
    col = acc / 11.0;
  }
  gl_FragColor = vec4(col, 1.0);
}`;

const PREFILTER_FS = /* glsl */ `
precision highp float;
uniform sampler2D tSrc;
uniform vec2 texel;
uniform float threshold;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv + texel * vec2(-1.0, -1.0)).rgb;
  c += texture2D(tSrc, vUv + texel * vec2(1.0, -1.0)).rgb;
  c += texture2D(tSrc, vUv + texel * vec2(-1.0, 1.0)).rgb;
  c += texture2D(tSrc, vUv + texel * vec2(1.0, 1.0)).rgb;
  c *= 0.25;
  float b = max(c.r, max(c.g, c.b));
  float knee = threshold * 0.6;
  float soft = clamp(b - threshold + knee, 0.0, 2.0 * knee);
  soft = soft * soft / (4.0 * knee + 1e-4);
  float k = max(soft, b - threshold) / max(b, 1e-4);
  gl_FragColor = vec4(min(c * k, vec3(40.0)), 1.0);
}`;

const DOWN_FS = /* glsl */ `
precision highp float;
uniform sampler2D tSrc;
uniform vec2 texel;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv + texel * vec2(-1.0, -1.0)).rgb;
  c += texture2D(tSrc, vUv + texel * vec2(1.0, -1.0)).rgb;
  c += texture2D(tSrc, vUv + texel * vec2(-1.0, 1.0)).rgb;
  c += texture2D(tSrc, vUv + texel * vec2(1.0, 1.0)).rgb;
  gl_FragColor = vec4(c * 0.25, 1.0);
}`;

const UP_FS = /* glsl */ `
precision highp float;
uniform sampler2D tSrc;
uniform vec2 texel;
uniform float weight;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb * 4.0;
  c += texture2D(tSrc, vUv + texel * vec2(-1.0, 0.0)).rgb * 2.0;
  c += texture2D(tSrc, vUv + texel * vec2(1.0, 0.0)).rgb * 2.0;
  c += texture2D(tSrc, vUv + texel * vec2(0.0, -1.0)).rgb * 2.0;
  c += texture2D(tSrc, vUv + texel * vec2(0.0, 1.0)).rgb * 2.0;
  c += texture2D(tSrc, vUv + texel * vec2(-1.0, -1.0)).rgb;
  c += texture2D(tSrc, vUv + texel * vec2(1.0, -1.0)).rgb;
  c += texture2D(tSrc, vUv + texel * vec2(-1.0, 1.0)).rgb;
  c += texture2D(tSrc, vUv + texel * vec2(1.0, 1.0)).rgb;
  gl_FragColor = vec4(c / 16.0 * weight, 1.0);
}`;

const FINISH_FS = /* glsl */ `
precision highp float;
#include <packing>
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform float cameraNear;
uniform float cameraFar;
uniform float focus;
uniform float aperture;
uniform sampler2D tBloom;
uniform vec2 resolution;
uniform float bloom;
uniform float fringe;
uniform float dim;
uniform float exposure;
uniform float time;
uniform float grain;
varying vec2 vUv;
vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
// how far from sharp a pixel is, in pixels of blur
float cocPx(vec2 uv) {
  float z = -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, cameraNear, cameraFar);
  return abs(z - focus) / z * aperture * resolution.y;
}
void main() {
  vec2 d = vUv - 0.5;
  vec2 off = d * dot(d, d) * fringe;
  // colour fringing only where the lens blurs: what is in focus (the subject's words) stays clean
  off *= smoothstep(1.0, 3.0, min(cocPx(vUv), min(cocPx(vUv - off), cocPx(vUv + off))));
  vec3 col;
  col.r = texture2D(tColor, vUv - off).r;
  col.g = texture2D(tColor, vUv).g;
  col.b = texture2D(tColor, vUv + off).b;
  vec3 b;
  b.r = texture2D(tBloom, vUv - off * 1.6).r;
  b.g = texture2D(tBloom, vUv).g;
  b.b = texture2D(tBloom, vUv + off * 1.6).b;
  col += b * bloom;
  vec2 q = d;
  q.x *= resolution.x / resolution.y;
  col *= mix(1.0, 0.35, smoothstep(0.3, 1.05, length(q)));
  col *= dim * exposure;
  col = aces(col);
  // the grade: shadows lean to a cool ink, the light stays warm
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col += vec3(-0.004, 0.0, 0.012) * (1.0 - smoothstep(0.0, 0.25, l));
  col = max(col, 0.0);
  vec4 outC = linearToOutputTexel(vec4(col, 1.0));
  vec2 g = gl_FragCoord.xy + fract(time * 7.13) * vec2(193.7, 71.3);
  float n = fract(sin(dot(g, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  outC.rgb += n * grain * (1.2 - l);
  gl_FragColor = vec4(outC.rgb, 1.0);
}`;

export type Lens = {
  /** Where the scene is drawn: colour and depth. */
  target: THREE.WebGLRenderTarget;
  setSize: (w: number, h: number) => void;
  /** Focus and blur, set each frame. */
  set: (o: { focus: number; aperture: number; dim: number; near: number; far: number; time: number; motion?: number }) => void;
  render: (renderer: THREE.WebGLRenderer, camera: THREE.Camera, dt: number) => void;
  dispose: () => void;
};

export function createLens(renderer: THREE.WebGLRenderer, samples: number): Lens {
  const float =
    renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float");
  const type = float ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const target = new THREE.WebGLRenderTarget(1, 1, { type, samples, depthTexture: new THREE.DepthTexture(1, 1) });
  const lensed = new THREE.WebGLRenderTarget(1, 1, { type, depthBuffer: false });
  const LEVELS = 5;
  const chain = Array.from(
    { length: LEVELS },
    () => new THREE.WebGLRenderTarget(1, 1, { type, depthBuffer: false }),
  );

  const pass = (fs: string, uniforms: Record<string, THREE.IUniform>, blending: THREE.Blending = THREE.NoBlending) =>
    new THREE.ShaderMaterial({
      vertexShader: VS,
      fragmentShader: fs,
      uniforms,
      depthTest: false,
      depthWrite: false,
      blending,
    });
  const lens = pass(LENS_FS, {
    tColor: { value: target.texture },
    tDepth: { value: target.depthTexture },
    resolution: { value: new THREE.Vector2(1, 1) },
    cameraNear: { value: 0.1 },
    cameraFar: { value: 100 },
    focus: { value: 10 },
    aperture: { value: 0.03 },
    maxBlur: { value: 0.022 },
    invViewProj: { value: new THREE.Matrix4() },
    prevViewProj: { value: new THREE.Matrix4() },
    shutter: { value: 0 },
  });
  const prefilter = pass(PREFILTER_FS, {
    tSrc: { value: lensed.texture },
    texel: { value: new THREE.Vector2() },
    threshold: { value: 1.05 },
  });
  const down = pass(DOWN_FS, { tSrc: { value: null }, texel: { value: new THREE.Vector2() } });
  const up = pass(UP_FS, { tSrc: { value: null }, texel: { value: new THREE.Vector2() }, weight: { value: 1 } }, THREE.AdditiveBlending);
  const finish = pass(FINISH_FS, {
    tColor: { value: lensed.texture },
    tBloom: { value: chain[0].texture },
    resolution: { value: new THREE.Vector2(1, 1) },
    bloom: { value: 0.34 },
    fringe: { value: 0.016 },
    tDepth: { value: target.depthTexture },
    cameraNear: { value: 0.1 },
    cameraFar: { value: 100 },
    focus: { value: 10 },
    aperture: { value: 0.03 },
    dim: { value: 1 },
    exposure: { value: 1 },
    time: { value: 0 },
    grain: { value: 0.05 },
  });

  const scene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lens);
  quad.frustumCulled = false;
  scene.add(quad);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const draw = (renderer: THREE.WebGLRenderer, m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null, clear = true) => {
    quad.material = m;
    renderer.setRenderTarget(to);
    if (clear) renderer.clear(true, false, false);
    renderer.render(scene, cam);
  };

  const viewProj = new THREE.Matrix4();
  const prev = new THREE.Matrix4();
  let first = true;
  let motion = 1;

  return {
    target,
    setSize: (w, h) => {
      target.setSize(w, h);
      lensed.setSize(w, h);
      lens.uniforms.resolution.value.set(w, h);
      finish.uniforms.resolution.value.set(w, h);
      chain.forEach((t, i) => t.setSize(Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1))));
      first = true;
    },
    set: (o) => {
      lens.uniforms.focus.value = o.focus;
      lens.uniforms.aperture.value = o.aperture;
      lens.uniforms.cameraNear.value = o.near;
      lens.uniforms.cameraFar.value = o.far;
      finish.uniforms.focus.value = o.focus;
      finish.uniforms.aperture.value = o.aperture;
      finish.uniforms.cameraNear.value = o.near;
      finish.uniforms.cameraFar.value = o.far;
      finish.uniforms.dim.value = o.dim;
      finish.uniforms.time.value = o.time;
      motion = o.motion ?? 1;
    },
    render: (renderer, camera, dt) => {
      const autoClear = renderer.autoClear;
      renderer.autoClear = false;
      viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      if (first) prev.copy(viewProj);
      first = false;
      lens.uniforms.invViewProj.value.copy(viewProj).invert();
      lens.uniforms.prevViewProj.value.copy(prev);
      // blur as if the shutter were open for about a 60th of a second, whatever the frame rate
      // (none for what rides on the camera, such as a paper brought close: motion = 0)
      lens.uniforms.shutter.value = clampShutter(dt) * motion;
      prev.copy(viewProj);
      draw(renderer, lens, lensed);
      // bloom
      const t0 = chain[0];
      prefilter.uniforms.texel.value.set(1 / lensed.width, 1 / lensed.height);
      draw(renderer, prefilter, t0);
      for (let i = 1; i < LEVELS; i++) {
        down.uniforms.tSrc.value = chain[i - 1].texture;
        down.uniforms.texel.value.set(1 / chain[i - 1].width, 1 / chain[i - 1].height);
        draw(renderer, down, chain[i]);
      }
      for (let i = LEVELS - 1; i > 0; i--) {
        up.uniforms.tSrc.value = chain[i].texture;
        up.uniforms.texel.value.set(1 / chain[i].width, 1 / chain[i].height);
        draw(renderer, up, chain[i - 1], false);
      }
      draw(renderer, finish, null);
      renderer.autoClear = autoClear;
    },
    dispose: () => {
      [target, lensed, ...chain].forEach((t) => t.dispose());
      target.depthTexture?.dispose();
      [lens, prefilter, down, up, finish].forEach((m) => m.dispose());
      quad.geometry.dispose();
    },
  };
}

function clampShutter(dt: number) {
  const k = 1 / 60 / Math.max(dt, 1 / 240);
  return Math.min(1.6, 1.25 * k);
}
