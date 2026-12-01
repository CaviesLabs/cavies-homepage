// The cavy: a guinea pig, not a hamster. A chubby loaf with no neck and no tail, a blunt face, petal ears low
// on the sides, big eyes set wide, and real fur (shells: the body drawn again and again, each a little
// further out, each keeping only the dots that are still inside a strand). Nose toward +X, standing on y = 0.
// Left side coatA, right side coatB, a cream blaze between them, like the studio mark.
import * as THREE from 'three';
import { C, clamp, mat, shadowed, canvasTex } from './kit.js';

const CY = 0.53;
const SHELLS = 24, FUR = 0.07;
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// Takes a point on the unit sphere and returns the point on the cavy's body.
function shape(x, y, z) {
  const n = 2.5, k = Math.pow(Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n, -1 / n);
  x *= k; y *= k; z *= k;
  let X = x * 0.7, Y = y * 0.56, Z = z * 0.61;
  if (y > 0) Y += 0.07 * Math.exp(-((x - 0.3) ** 2) / 0.14) * y;        // forehead
  Z *= 1 + 0.05 * Math.exp(-((x + 0.4) ** 2) / 0.2);                     // fuller rump
  Z *= 1 - 0.07 * ss(0.6, 1, x);                                         // blunt muzzle
  Z *= 1 + 0.1 * Math.exp(-((x - 0.5) ** 2) / 0.06) * clamp(0.3 - y);    // cheeks
  X -= 0.05 * ss(0.5, 1, x) * clamp(y + 0.2);                            // a flat face, not a snout
  if (Y < -0.47) Y = -0.47 + (Y + 0.47) * 0.2;                           // sits flat
  return [X, Y + CY, Z];
}
function bodyGeo() {
  const g = new THREE.SphereGeometry(1, 128, 80); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = shape(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, v[0], v[1], v[2]); }
  g.computeVertexNormals(); return g;
}
// Where a direction lands on the coat texture, as fractions of its width and height.
const uvOf = (x, y, z) => { const l = Math.hypot(x, y, z); let u = Math.atan2(z / l, -x / l) / (Math.PI * 2); if (u < 0) u += 1; return [u, Math.acos(y / l) / Math.PI]; };

// One layer of fur. shell runs 0 (skin) to 1 (tips).
function furMat(map, shell) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 1 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uShell = { value: shell }; sh.uniforms.uLen = { value: FUR };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uShell; uniform float uLen; varying vec3 vBase;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vBase = position;
        // short fur on the face and the belly, long on the back and rump; combed back and a little down
        float lenK = mix(1.0, 0.42, smoothstep(0.3, 0.64, position.x)) * mix(0.4, 1.0, smoothstep(0.08, 0.3, position.y));
        float crest = exp(-pow(position.x - 0.3, 2.0) / 0.02 - position.z * position.z / 0.016) * step(0.8, position.y);
        lenK += crest * 2.4;
        transformed += normal * uLen * uShell * lenK + vec3(-0.2, -0.22, 0.0) * uLen * uShell * uShell * lenK * (1.0 - crest) + vec3(0.25, 0.1, 0.0) * uLen * uShell * uShell * crest * 2.0;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uShell; varying vec3 vBase;
        vec3 fhash(vec3 p) { p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453123); }`)
      .replace('#include <map_fragment>', `
        float furTone = 1.0;
        {
          vec3 p = vBase * 62.0; vec3 ip = floor(p), fp = fract(p); float md = 9.0; float id = 0.0;
          for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
            vec3 g = vec3(float(x), float(y), float(z)); vec3 o = fhash(ip + g); vec3 r = g + o - fp; float d = dot(r, r);
            if (d < md) { md = d; id = o.x; }
          }
          float hh = uShell / (0.62 + 0.38 * id);         // each strand has its own length
          if (hh > 1.0 || sqrt(md) > mix(0.74, 0.34, hh)) discard;
          furTone = 0.95 + 0.1 * id;
        }
        #include <map_fragment>
        diffuseColor.rgb *= mix(0.84, 1.06, uShell) * furTone;`);
  };
  m.customProgramCacheKey = () => 'cavy-fur';
  return m;
}

export function cavy(coatA, coatB, o = {}) {
  const g = new THREE.Group(); const b = new THREE.Group(); g.add(b);
  const coat = canvasTex(2048, 1024, (ctx, w, h) => {
    ctx.fillStyle = coatA; ctx.fillRect(0, 0, w / 2, h); ctx.fillStyle = coatB; ctx.fillRect(w / 2, 0, w / 2, h);
    const cx = w / 2;
    // cream blaze: thin on the forehead, wide round the muzzle and chin, cream belly
    ctx.fillStyle = C.cream; ctx.beginPath();
    ctx.moveTo(cx - w * 0.012, 0); ctx.bezierCurveTo(cx - w * 0.03, h * 0.3, cx - w * 0.028, h * 0.4, cx - w * 0.07, h * 0.5);
    ctx.bezierCurveTo(cx - w * 0.1, h * 0.62, cx - w * 0.07, h * 0.78, cx - w * 0.2, h * 0.9); ctx.lineTo(0, h); ctx.lineTo(w, h); ctx.lineTo(cx + w * 0.2, h * 0.9);
    ctx.bezierCurveTo(cx + w * 0.07, h * 0.78, cx + w * 0.1, h * 0.62, cx + w * 0.07, h * 0.5);
    ctx.bezierCurveTo(cx + w * 0.028, h * 0.4, cx + w * 0.03, h * 0.3, cx + w * 0.012, 0); ctx.closePath(); ctx.fill();
    // blush
    for (const s of [1, -1]) {
      const [u, v] = uvOf(0.74, -0.26, 0.62 * s);
      const gr = ctx.createRadialGradient(u * w, v * h, 0, u * w, v * h, 70); gr.addColorStop(0, 'rgba(246,130,154,.95)'); gr.addColorStop(1, 'rgba(246,130,154,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(u * w, v * h, 78, 54, 0, 0, 7); ctx.fill();
    }
    // nose, and a small mouth that turns up at the ends
    const ny = uvOf(1, -0.06, 0)[1] * h;
    ctx.fillStyle = '#ee8fa4'; ctx.beginPath(); ctx.moveTo(cx - 28, ny - 12); ctx.quadraticCurveTo(cx, ny - 24, cx + 28, ny - 12); ctx.quadraticCurveTo(cx + 22, ny + 16, cx, ny + 22); ctx.quadraticCurveTo(cx - 22, ny + 16, cx - 28, ny - 12); ctx.fill();
    ctx.strokeStyle = '#5a3b40'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath();
    ctx.moveTo(cx, ny + 22); ctx.lineTo(cx, ny + 44);
    ctx.moveTo(cx, ny + 44); ctx.quadraticCurveTo(cx - 20, ny + 82, cx - 58, ny + 50);
    ctx.moveTo(cx, ny + 44); ctx.quadraticCurveTo(cx + 20, ny + 82, cx + 58, ny + 50); ctx.stroke();
  });
  const geo = bodyGeo();
  const skin = new THREE.Mesh(geo, mat('#dcdcdc', { map: coat, roughness: 1 })); b.add(skin);
  for (let i = 1; i <= SHELLS; i++) { const sh = new THREE.Mesh(geo, furMat(coat, i / SHELLS)); sh.userData.noCast = true; sh.frustumCulled = false; b.add(sh); }

  const on = (x, y, z, push = 1) => { const l = Math.hypot(x, y, z); const v = shape(x / l, y / l, z / l); return new THREE.Vector3(v[0] * push, CY + (v[1] - CY) * push, v[2] * push); };
  const centre = new THREE.Vector3(0.2, CY, 0);
  const eyes = [], arcs = [];
  for (const s of [1, -1]) {
    // open eye: big, dark and glossy, with a large highlight up top
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.115, 28, 20), new THREE.MeshPhysicalMaterial({ color: '#1a1114', roughness: 0.1, clearcoat: 1 }));
    eye.position.copy(on(0.76, 0.17, 0.62 * s, 1.0)); eye.scale.set(0.8, 1.06, 0.9); b.add(eye); eyes.push(eye);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffffff' })); hl.position.set(0.078, 0.055, 0.03 * s); eye.add(hl);
    const hl2 = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' })); hl2.position.set(0.098, -0.04, -0.035 * s); eye.add(hl2);
    // happy eye: an arch, shown while it eats, hops or sleeps
    const holder = new THREE.Group(); holder.position.copy(on(0.76, 0.15, 0.62 * s, 1.07));
    holder.lookAt(holder.position.clone().add(holder.position.clone().sub(centre).setY(0.05).normalize()));
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.024, 10, 22, Math.PI), mat('#1a1114', { roughness: 0.4 })); arc.position.y = -0.03; holder.add(arc);
    holder.visible = false; b.add(holder); arcs.push(holder); holder.userData.arc = arc;
    // ear: a soft petal, low on the side of the head, held out rather than drooping
    const earG = new THREE.SphereGeometry(1, 28, 18); earG.scale(0.2, 0.075, 0.27); earG.translate(0, 0, 0.2 * s);
    const ear = new THREE.Mesh(earG, mat((s > 0 ? o.earA : o.earB) || C.pink, { roughness: 0.9 }));
    ear.position.copy(on(0.42, 0.72, 0.62 * s, 1.0)); ear.rotation.set(1.0 * s, 0.28 * s, 0); b.add(ear);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), mat('#f5b3bf')); paw.scale.set(1, 0.8, 0.9); paw.position.copy(on(0.95, -0.5, 0.36 * s, 1.07)); b.add(paw);
    for (const fx of [0.4, -0.34]) { const foot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), mat('#f5b3bf')); foot.scale.set(1.3, 0.6, 1); foot.position.set(fx + 0.06, 0.05, 0.3 * s); g.add(foot); }
  }
  // the tuft on the forehead
  const tuftM = mat(C.cream, { roughness: 1 });
  [[-0.1, 0, 0.8], [0.04, -0.08, 1.0], [0.04, 0.08, 1.0], [0.17, 0, 0.85], [0.28, -0.06, 0.6], [0.28, 0.06, 0.6]].forEach(([dx, zz, hgt]) => {
    const lock = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), tuftM); lock.scale.set(1, 1.7 * hgt, 0.9);
    lock.position.copy(on(0.3 + dx, 1, zz, 1.0)); lock.position.y += 0.06 * hgt; lock.rotation.set(zz * 4, 0, -0.55 - dx * 1.4); b.add(lock);
  });
  shadowed(g);
  // face: 'open', 'happy' (arches) or 'sleep' (arches turned over)
  const setFace = (mode) => {
    eyes.forEach((e) => { e.visible = mode === 'open'; });
    arcs.forEach((h) => { h.visible = mode !== 'open'; h.userData.arc.rotation.z = mode === 'sleep' ? Math.PI : 0; h.userData.arc.position.y = mode === 'sleep' ? 0.03 : -0.03; });
  };
  g.userData = { b, eyes, setFace, mouth: new THREE.Vector3(0.66, 0.42, 0) };
  return g;
}

// The cast. One place, so the film and the character check use the same three.
export const makeCavies = () => [
  cavy(C.teal, C.lilac, { earA: '#2fb9ad', earB: '#c98fd6' }),
  cavy('#f0a868', '#8a5a48', { earA: '#e0905a', earB: '#6f4538' }),
  cavy('#c9c1ea', '#f3e6c8', { earA: '#aba0dc', earB: '#eab8c0' }),
];
