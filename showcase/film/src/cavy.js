// The cavy: a guinea pig, not a hamster. A chubby loaf with no neck and no tail, a blunt face, petal ears low
// on the sides and big eyes set wide. Nose toward +X, standing on y = 0. Left side coatA, right side coatB,
// a cream blaze between them, like the studio mark.
import * as THREE from 'three';
import { C, clamp, mat, shadowed, canvasTex } from './kit.js';

const CY = 0.5;
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// Takes a point on the unit sphere and returns the point on the cavy's body.
function shape(x, y, z) {
  const n = 2.5, k = Math.pow(Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n, -1 / n);
  x *= k; y *= k; z *= k;
  let X = x * 0.8, Y = y * 0.54, Z = z * 0.6;
  if (y > 0) Y += 0.07 * Math.exp(-((x - 0.3) ** 2) / 0.14) * y;        // forehead
  Z *= 1 + 0.05 * Math.exp(-((x + 0.4) ** 2) / 0.2);                     // fuller rump
  Z *= 1 - 0.07 * ss(0.6, 1, x);                                         // blunt muzzle
  Z *= 1 + 0.1 * Math.exp(-((x - 0.5) ** 2) / 0.06) * clamp(0.3 - y);    // cheeks
  X -= 0.05 * ss(0.5, 1, x) * clamp(y + 0.2);                            // a flat face, not a snout
  if (Y < -0.46) Y = -0.46 + (Y + 0.46) * 0.2;                           // sits flat
  return [X, Y + CY, Z];
}
function bodyGeo() {
  const g = new THREE.SphereGeometry(1, 128, 80); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = shape(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, v[0], v[1], v[2]); }
  g.computeVertexNormals(); return g;
}
// Where a direction lands on the coat texture, as fractions of its width and height.
const uvOf = (x, y, z) => { const l = Math.hypot(x, y, z); let u = Math.atan2(z / l, -x / l) / (Math.PI * 2); if (u < 0) u += 1; return [u, Math.acos(y / l) / Math.PI]; };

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
      const [u, v] = uvOf(0.74, -0.3, 0.6 * s);
      const gr = ctx.createRadialGradient(u * w, v * h, 0, u * w, v * h, 66); gr.addColorStop(0, 'rgba(244,140,160,.9)'); gr.addColorStop(1, 'rgba(244,140,160,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(u * w, v * h, 72, 52, 0, 0, 7); ctx.fill();
    }
    // nose and mouth
    const ny = uvOf(1, -0.08, 0)[1] * h;
    ctx.fillStyle = '#ee8fa4'; ctx.beginPath(); ctx.moveTo(cx - 26, ny - 12); ctx.quadraticCurveTo(cx, ny - 22, cx + 26, ny - 12); ctx.quadraticCurveTo(cx + 22, ny + 14, cx, ny + 20); ctx.quadraticCurveTo(cx - 22, ny + 14, cx - 26, ny - 12); ctx.fill();
    ctx.strokeStyle = '#5a3b40'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath();
    ctx.moveTo(cx, ny + 20); ctx.lineTo(cx, ny + 46);
    ctx.moveTo(cx, ny + 46); ctx.quadraticCurveTo(cx - 18, ny + 78, cx - 52, ny + 60);
    ctx.moveTo(cx, ny + 46); ctx.quadraticCurveTo(cx + 18, ny + 78, cx + 52, ny + 60); ctx.stroke();
  });
  const body = new THREE.Mesh(bodyGeo(), mat('#ffffff', { map: coat, roughness: 0.92 })); b.add(body);
  const on = (x, y, z, push = 1) => { const l = Math.hypot(x, y, z); const v = shape(x / l, y / l, z / l); return new THREE.Vector3(v[0] * push, CY + (v[1] - CY) * push, v[2] * push); };
  const eyes = [];
  for (const s of [1, -1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 28, 20), new THREE.MeshPhysicalMaterial({ color: '#1a1114', roughness: 0.12, clearcoat: 1 }));
    eye.position.copy(on(0.76, 0.14, 0.62 * s, 0.965)); eye.scale.set(0.8, 1.08, 0.9); b.add(eye); eyes.push(eye);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffffff' })); hl.position.set(0.068, 0.05, 0.03 * s); eye.add(hl);
    const hl2 = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' })); hl2.position.set(0.082, -0.035, -0.03 * s); eye.add(hl2);
    // ear: a soft petal, low on the side of the head, drooping outward
    const earG = new THREE.SphereGeometry(1, 28, 18); earG.scale(0.16, 0.05, 0.2); earG.translate(0, 0, 0.15 * s);
    const ear = new THREE.Mesh(earG, mat((s > 0 ? o.earA : o.earB) || C.pink, { roughness: 0.9 }));
    ear.position.copy(on(0.56, 0.66, 0.62 * s, 0.93)); ear.rotation.set(0.7 * s, 0.35 * s, 0); b.add(ear);
    for (const fx of [0.44, -0.4]) { const foot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), mat(C.cream)); foot.scale.set(1.3, 0.55, 1); foot.position.set(fx, 0.045, 0.3 * s); g.add(foot); }
  }
  shadowed(g);
  g.userData = { b, eyes };
  return g;
}

// The cast. One place, so the film and the character check use the same three.
export const makeCavies = () => [
  cavy(C.teal, C.lilac, { earA: '#2fb9ad', earB: '#c98fd6' }),
  cavy('#f0a868', '#8a5a48', { earA: '#e0905a', earB: '#6f4538' }),
  cavy('#c9c1ea', '#f3e6c8', { earA: '#aba0dc', earB: '#eab8c0' }),
];
