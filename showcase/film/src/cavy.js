// The cavy: a guinea pig, not a hamster. A chubby ball with no neck and no tail, a blunt face, soft floppy
// ears, a tuft on the forehead, big eyes set wide. It is a plush toy (concept A, picked by Meow on 1 Dec 2026):
// a short velvet pile with a soft sheen, too fine to see single hairs, never spiky. Nose toward +X, standing
// on y = 0. Left side coatA, right side coatB, a cream blaze between them, like the studio mark.
//
// The pile is drawn as shells: the same shape again and again, each a hair's breadth further out, each
// keeping only the dots still inside a fibre. The fibres are a few pixels wide at most, so they blur into fuzz.
import * as THREE from 'three';
import { C, clamp, mat, shadowed, canvasTex } from './kit.js';

const CY = 0.53;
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

// One layer of pile. shell runs 0 (the backing) to 1 (the tips). body: shorter on the face and belly.
function pileMat({ map = null, color = '#ffffff', shell, len, body, dens = 150 }) {
  const m = new THREE.MeshPhysicalMaterial({ map, color, roughness: 1, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color(0.17, 0.17, 0.17) });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uShell = { value: shell }; sh.uniforms.uLen = { value: len }; sh.uniforms.uBody = { value: body ? 1 : 0 }; sh.uniforms.uDens = { value: dens };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uShell; uniform float uLen; uniform float uBody; varying vec3 vBase;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vBase = position;
        float lenK = mix(1.0, mix(1.0, 0.6, smoothstep(0.3, 0.66, position.x)) * mix(0.5, 1.0, smoothstep(0.08, 0.3, position.y)), uBody);
        // straight out, with the faintest lean back and down so it reads as brushed
        transformed += normal * uLen * uShell * lenK + vec3(-0.1, -0.14, 0.0) * uLen * uShell * uShell * lenK;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uShell; uniform float uDens; varying vec3 vBase;
        vec3 fhash(vec3 p) { p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453123); }`)
      .replace('#include <map_fragment>', `
        float pileTone = 1.0;
        {
          vec3 p = vBase * uDens; vec3 ip = floor(p), fp = fract(p); float md = 9.0; float id = 0.0;
          for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
            vec3 g = vec3(float(x), float(y), float(z)); vec3 o = fhash(ip + g); vec3 r = g + o - fp; float d = dot(r, r);
            if (d < md) { md = d; id = o.x; }
          }
          float hh = uShell / (0.6 + 0.4 * id);          // fibres differ a little in length
          if (hh > 1.0 || sqrt(md) > mix(0.82, 0.5, hh)) discard;   // thick, blunt fibres: a dense pile, not spikes
          pileTone = 0.97 + 0.06 * id;
        }
        #include <map_fragment>
        diffuseColor.rgb *= mix(0.9, 1.04, uShell) * pileTone;`);
  };
  m.customProgramCacheKey = () => 'cavy-pile';
  return m;
}
// A shape covered in pile: a backing plus the shells, all sharing one geometry.
function plush(geo, { map = null, color = '#ffffff', shells = 40, len = 0.05, body = false, dens = 150 }) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map, color: new THREE.Color(color).multiplyScalar(0.9), roughness: 1, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color(0.14, 0.14, 0.14) })));
  for (let i = 1; i <= shells; i++) { const s = new THREE.Mesh(geo, pileMat({ map, color, shell: i / shells, len, body, dens })); s.userData.noCast = true; s.frustumCulled = false; g.add(s); }
  return g;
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
      const gr = ctx.createRadialGradient(u * w, v * h, 0, u * w, v * h, 74); gr.addColorStop(0, 'rgba(246,130,154,.95)'); gr.addColorStop(1, 'rgba(246,130,154,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(u * w, v * h, 82, 56, 0, 0, 7); ctx.fill();
    }
  });
  b.add(plush(bodyGeo(), { map: coat, shells: 40, len: 0.05, body: true }));

  const on = (x, y, z, push = 1) => { const l = Math.hypot(x, y, z); const v = shape(x / l, y / l, z / l); return new THREE.Vector3(v[0] * push, CY + (v[1] - CY) * push, v[2] * push); };
  const centre = new THREE.Vector3(0.2, CY, 0);
  // a holder that sits on the body at a point and faces straight out from it, standing proud of the pile
  const holderAt = (p, out = 0.04) => { const h = new THREE.Group(); const dir = p.clone().sub(centre).normalize(); h.position.copy(p).addScaledVector(dir, out); h.lookAt(h.position.clone().add(dir)); b.add(h); return h; };

  const eyes = [], arcs = [];
  for (const s of [1, -1]) {
    // open eye: big, dark and glossy, with a large highlight up top
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.118, 28, 20), new THREE.MeshPhysicalMaterial({ color: '#1a1114', roughness: 0.1, clearcoat: 1 }));
    eye.position.copy(on(0.76, 0.17, 0.62 * s, 1.02)); eye.scale.set(0.8, 1.06, 0.9); b.add(eye); eyes.push(eye);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.043, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffffff' })); hl.position.set(0.08, 0.055, 0.03 * s); eye.add(hl);
    const hl2 = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' })); hl2.position.set(0.1, -0.04, -0.035 * s); eye.add(hl2);
    // happy eye: an arch, shown while it eats, hops or sleeps
    const holder = holderAt(on(0.76, 0.15, 0.62 * s, 1.0), 0.06);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.024, 10, 22, Math.PI), mat('#1a1114', { roughness: 0.4 })); arc.position.y = -0.03; holder.add(arc);
    holder.visible = false; arcs.push(holder); holder.userData.arc = arc;
    // ear: a soft plush flap, held out a little and hanging down the side of the head
    const earG = new THREE.SphereGeometry(1, 40, 24); earG.scale(0.19, 0.06, 0.26); earG.translate(0, 0, 0.19 * s);
    const ear = plush(earG, { color: (s > 0 ? o.earA : o.earB) || C.pink, shells: 22, len: 0.04 });
    ear.position.copy(on(0.42, 0.72, 0.62 * s, 0.98)); ear.rotation.set(1.0 * s, 0.28 * s, 0); b.add(ear);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), mat('#f5b3bf')); paw.scale.set(1, 0.8, 0.9); paw.position.copy(on(0.95, -0.5, 0.36 * s, 1.09)); b.add(paw);
    for (const fx of [0.4, -0.34]) { const foot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), mat('#f5b3bf')); foot.scale.set(1.3, 0.6, 1); foot.position.set(fx + 0.06, 0.05, 0.3 * s); g.add(foot); }
  }
  // nose and mouth: small soft shapes on top of the pile, so they stay crisp
  const face = holderAt(on(1, -0.04, 0, 1.0), 0.03);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 18, 14), mat('#f08fa6', { roughness: 0.55 })); nose.scale.set(1.25, 0.85, 0.6); face.add(nose);
  const lip = mat('#5a3b40', { roughness: 0.6 });
  const phil = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.035, 4, 8), lip); phil.position.y = -0.062; face.add(phil);
  for (const s of [1, -1]) { const u = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.011, 8, 18, Math.PI), lip); u.rotation.z = Math.PI; u.position.set(0.042 * s, -0.084, -0.004); face.add(u); }
  // the tuft on the forehead: a few plush locks
  const lockG = new THREE.SphereGeometry(1, 24, 16); lockG.scale(0.06, 0.125, 0.055);
  [[-0.08, 0, 0.85], [0.06, -0.075, 1.0], [0.06, 0.075, 1.0], [0.2, 0, 0.8]].forEach(([dx, zz, hgt]) => {
    const lock = plush(lockG, { color: C.cream, shells: 14, len: 0.045 }); lock.scale.set(1, hgt, 1);
    lock.position.copy(on(0.3 + dx, 1, zz, 1.0)); lock.position.y += 0.05 * hgt; lock.rotation.set(zz * 4, 0, -0.5 - dx * 1.4); b.add(lock);
  });
  shadowed(g);
  // face: 'open', 'happy' (arches) or 'sleep' (arches turned over)
  const setFace = (mode) => {
    eyes.forEach((e) => { e.visible = mode === 'open'; });
    arcs.forEach((h) => { h.visible = mode !== 'open'; h.userData.arc.rotation.z = mode === 'sleep' ? Math.PI : 0; h.userData.arc.position.y = mode === 'sleep' ? 0.03 : -0.03; });
  };
  g.userData = { b, eyes, setFace, mouth: new THREE.Vector3(0.66, 0.42, 0), coat: { coatA, coatB, earA: o.earA, earB: o.earB } };
  return g;
}

// The cast. One place, so the film and the character check use the same three.
export const makeCavies = () => [
  cavy(C.teal, C.lilac, { earA: '#35c4b8', earB: '#d49fe0' }),
  cavy('#f0a868', '#8a5a48', { earA: '#e79a5e', earB: '#7a4c3c' }),
  cavy('#c9c1ea', '#f3e6c8', { earA: '#b5abe2', earB: '#f0bcc6' }),
];
