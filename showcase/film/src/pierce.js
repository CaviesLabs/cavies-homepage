// Things through things (fur r6, Meow's note on r5: "there's a paper piercing the box here on the ground"). For the
// frame posed, every pair of visible solid things that pass into each other: prop and prop, body and prop, body and
// body, feet and paws against the floor, the desk, the chairs, the table and the case. check-pierce.mjs drives it.
//
// Real geometry, in world space: every visible mesh's own triangles (a small BVH each). For a pair of things whose
// boxes meet, the surface of each is sampled (its vertices and points about 0.02 apart over every triangle near the
// other) and each point is tested against the other thing's meshes:
//   - a closed mesh (every edge shared by two triangles once points are welded): the point is inside when two of three
//     rays from it cross the mesh an odd number of times; its depth is its distance to that mesh's surface;
//   - an open mesh (a plane, a label, the lamp's shade, the bin's wall, the floor): the point's side is the sign along
//     the nearest triangle's normal; a thing passes through it when it has points on both sides over the sheet, and
//     its depth is the lesser of the two sides' furthest reach (the floor: how far below it).
// The pair's depth is the deepest point either way. It is the bare browser bodies (the clay stand-ins the Blender
// bodies are posed from, the mask pass's outlines): the fur (about 0.15) and the feet's felt (0.04) may brush past.
//
// Visible to the camera: points where the two surfaces cross (a point of one thing at most 0.03 inside the other) are
// projected; one counts when it is in the frame (in the split, in its half's strip) and the camera's ray reaches it
// before anything else, to within 0.05.
//
// What is meant and left out (EXCLUDE below; keep it short):
//   1. parts of one model (one object under a set: a box and its label and lid, the bin and its balls, the open box and
//      its folders, a figure and its scarf, glasses or bow, the case's walls);
//   2. a thing held and its holder (userData.heldBy: the bowls and mugs, the child's drawing, the case on the rep's
//      paw, the phone in the owner's paw);
//   3. a helper and the case it waits in or rises out of (handover);
//   4. the pressing paw and the button or card it presses (paw: the press paw and the card paw);
//   5. a card on its way into a helper's mouth and that helper (userData.eaten, main.js feed);
//   6. a set's own pieces and the ground under them;
//   7. two figures' paws in each other (the handshake): a pair of figures whose every crossing point is within 0.5 of a
//      paw of each.
// A pair counts when it is deeper than the tolerance, 0.03 (about 4 px at the office's framings): a sheet of paper
// under a box's rounded edge, a thing set flush on the floor or into the wall meet by 0.01 to 0.03 and are not
// through anything.
import * as THREE from 'three';

const SAMPLE = 0.02, NEAR = 0.03, MAXPTS = 9000;
const RAYS = [new THREE.Vector3(0.5773, 0.5774, 0.5774).normalize(), new THREE.Vector3(-0.71, 0.31, 0.63).normalize(), new THREE.Vector3(0.21, -0.83, -0.51).normalize()];

// ---------- a mesh's triangles in world space, with a BVH ----------
function worldTris(m) {
  const P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count, e = m.matrixWorld.elements;
  const out = new Float32Array(Math.floor(n / 3) * 9);
  for (let k = 0, t = 0; k + 2 < n; k += 3, t++) {
    for (let j = 0; j < 3; j++) {
      const i = I ? I.getX(k + j) : k + j, x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      out[t * 9 + j * 3] = e[0] * x + e[4] * y + e[8] * z + e[12];
      out[t * 9 + j * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      out[t * 9 + j * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
  }
  return out;
}
function buildBVH(T) {
  const n = T.length / 9, idx = new Uint32Array(n).map((_, i) => i), cen = new Float32Array(n * 3), tb = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    for (let a = 0; a < 3; a++) {
      const v0 = T[i * 9 + a], v1 = T[i * 9 + 3 + a], v2 = T[i * 9 + 6 + a];
      tb[i * 6 + a] = Math.min(v0, v1, v2); tb[i * 6 + 3 + a] = Math.max(v0, v1, v2); cen[i * 3 + a] = (v0 + v1 + v2) / 3;
    }
  }
  const nodes = [];   // {b: [6], l, r, s, e}
  const make = (s, e) => {
    const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (let k = s; k < e; k++) { const i = idx[k]; for (let a = 0; a < 3; a++) { b[a] = Math.min(b[a], tb[i * 6 + a]); b[3 + a] = Math.max(b[3 + a], tb[i * 6 + 3 + a]); } }
    const node = { b, l: null, r: null, s, e }; nodes.push(node);
    if (e - s <= 8) return node;
    const ax = [0, 1, 2].reduce((m, a) => (b[3 + a] - b[a] > b[3 + m] - b[m] ? a : m), 0);
    const sub = Array.from(idx.subarray(s, e)).sort((p, q) => cen[p * 3 + ax] - cen[q * 3 + ax]);
    idx.set(sub, s); const mid = (s + e) >> 1;
    node.l = make(s, mid); node.r = make(mid, e); return node;
  };
  const root = n ? make(0, n) : null;
  return { T, idx, root, tb };
}
const boxDist2 = (b, p) => { let d = 0; for (let a = 0; a < 3; a++) { const v = p[a] < b[a] ? b[a] - p[a] : p[a] > b[3 + a] ? p[a] - b[3 + a] : 0; d += v * v; } return d; };
// the closest point on triangle (a, b, c) to p (Ericson, Real-Time Collision Detection 5.1.5)
function closestTri(T, i, p, out) {
  const o = i * 9, ax = T[o], ay = T[o + 1], az = T[o + 2], bx = T[o + 3], by = T[o + 4], bz = T[o + 5], cx = T[o + 6], cy = T[o + 7], cz = T[o + 8];
  const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = p[0] - ax, apy = p[1] - ay, apz = p[2] - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
  const set = (x, y, z) => { out[0] = x; out[1] = y; out[2] = z; };
  if (d1 <= 0 && d2 <= 0) return set(ax, ay, az);
  const bpx = p[0] - bx, bpy = p[1] - by, bpz = p[2] - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) return set(bx, by, bz);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return set(ax + v * abx, ay + v * aby, az + v * abz); }
  const cpx = p[0] - cx, cpy = p[1] - cy, cpz = p[2] - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) return set(cx, cy, cz);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return set(ax + w * acx, ay + w * acy, az + w * acz); }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6)); return set(bx + w * (cx - bx), by + w * (cy - by), bz + w * (cz - bz)); }
  const den = 1 / (va + vb + vc), v = vb * den, w = vc * den;
  return set(ax + abx * v + acx * w, ay + aby * v + acy * w, az + abz * v + acz * w);
}
function closest(bvh, p, maxD = Infinity) {
  let best = maxD * maxD, bi = -1; const q = [0, 0, 0], bq = [0, 0, 0];
  const stack = bvh.root ? [bvh.root] : [];
  while (stack.length) {
    const nd = stack.pop(); if (boxDist2(nd.b, p) >= best) continue;
    if (!nd.l) {
      for (let k = nd.s; k < nd.e; k++) { const i = bvh.idx[k]; closestTri(bvh.T, i, p, q); const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2; if (d < best) { best = d; bi = i; bq[0] = q[0]; bq[1] = q[1]; bq[2] = q[2]; } }
    } else { const dl = boxDist2(nd.l.b, p), dr = boxDist2(nd.r.b, p); if (dl < dr) { stack.push(nd.r, nd.l); } else { stack.push(nd.l, nd.r); } }
  }
  return bi < 0 ? null : { d: Math.sqrt(best), q: bq, tri: bi };
}
function triNormal(T, i) {
  const o = i * 9, ux = T[o + 3] - T[o], uy = T[o + 4] - T[o + 1], uz = T[o + 5] - T[o + 2], vx = T[o + 6] - T[o], vy = T[o + 7] - T[o + 1], vz = T[o + 8] - T[o + 2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1; return [nx / l, ny / l, nz / l];
}
const rayBox = (b, p, inv) => { let t0 = 0, t1 = Infinity; for (let a = 0; a < 3; a++) { let ta = (b[a] - p[a]) * inv[a], tb2 = (b[3 + a] - p[a]) * inv[a]; if (ta > tb2) [ta, tb2] = [tb2, ta]; t0 = Math.max(t0, ta); t1 = Math.min(t1, tb2); if (t0 > t1) return false; } return true; };
function crossings(bvh, p, d) {
  const inv = [1 / d.x, 1 / d.y, 1 / d.z], T = bvh.T; let n = 0;
  const stack = bvh.root ? [bvh.root] : [];
  while (stack.length) {
    const nd = stack.pop(); if (!rayBox(nd.b, p, inv)) continue;
    if (nd.l) { stack.push(nd.l, nd.r); continue; }
    for (let k = nd.s; k < nd.e; k++) {   // Moller-Trumbore
      const o = bvh.idx[k] * 9, e1x = T[o + 3] - T[o], e1y = T[o + 4] - T[o + 1], e1z = T[o + 5] - T[o + 2], e2x = T[o + 6] - T[o], e2y = T[o + 7] - T[o + 1], e2z = T[o + 8] - T[o + 2];
      const px = d.y * e2z - d.z * e2y, py = d.z * e2x - d.x * e2z, pz = d.x * e2y - d.y * e2x, det = e1x * px + e1y * py + e1z * pz;
      if (Math.abs(det) < 1e-12) continue;
      const id = 1 / det, tx = p[0] - T[o], ty = p[1] - T[o + 1], tz = p[2] - T[o + 2], u = (tx * px + ty * py + tz * pz) * id; if (u < 0 || u > 1) continue;
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (d.x * qx + d.y * qy + d.z * qz) * id; if (v < 0 || u + v > 1) continue;
      if ((e2x * qx + e2y * qy + e2z * qz) * id > 1e-7) n++;
    }
  }
  return n;
}
const inside = (bvh, p) => RAYS.reduce((s, d) => s + (crossings(bvh, p, d) & 1), 0) >= 2;

// closed: every edge (welded by position) shared by exactly two triangles, allowing 1 in 200 for seams and poles;
// flat: every vertex within 1e-4 of one plane. Cached per geometry (the geometry's own frame: both are kept by a transform)
const geoInfo = new WeakMap();
function infoOf(g) {
  let r = geoInfo.get(g); if (r) return r;
  const P = g.attributes.position, I = g.index, n = I ? I.count : P.count, key = (i) => `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`;
  const id = new Map(), vid = (i) => { const k = key(i); if (!id.has(k)) id.set(k, id.size); return id.get(k); };
  const edges = new Map();
  for (let k = 0; k + 2 < n; k += 3) {
    const v = [0, 1, 2].map((j) => vid(I ? I.getX(k + j) : k + j));
    if (v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) continue;
    for (const [a, b] of [[v[0], v[1]], [v[1], v[2]], [v[2], v[0]]]) { const e = a < b ? `${a}_${b}` : `${b}_${a}`; edges.set(e, (edges.get(e) || 0) + 1); }
  }
  let bad = 0; for (const c of edges.values()) if (c !== 2) bad++;
  g.computeBoundingBox(); const bb = g.boundingBox, size = bb.getSize(new THREE.Vector3());
  r = { closed: edges.size > 0 && bad / edges.size < 0.005, flat: Math.min(size.x, size.y, size.z) < 1e-4 };
  geoInfo.set(g, r); return r;
}

export function makePierce({ scene, camera, pose, cavies, family, SPLIT }) {
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const matsOf = (m) => (Array.isArray(m.material) ? m.material : [m.material]);
  // solid: drawn with depth (a glow, the sky's moon and sun discs and the stamps draw none: they are not things)
  const solid = (m) => m.isMesh && !m.isSprite && m.geometry?.attributes?.position && matsOf(m).every((mt) => mt.visible !== false && mt.colorWrite !== false && mt.depthWrite !== false && !(mt.transparent && mt.opacity < 0.05))
    && !(m.userData.noCast && m.material?.customProgramCacheKey && m.material.customProgramCacheKey() === 'cavy-pile');   // the browser's fur shells
  const bodyOf = new Map();
  cavies.forEach((c, i) => bodyOf.set(c, `helper${i}`));
  for (const [role, list] of Object.entries(family)) for (const o of list) bodyOf.set(o, role);
  const isContainer = (o) => o === scene || o.parent === scene || o.name === 'story' || o.name === 'pileup';
  // the thing a mesh belongs to: a body, or the object just under its set (a set's own loose meshes are one thing, "room")
  function thingOf(m) {
    for (let p = m; p; p = p.parent) if (bodyOf.has(p)) return { key: bodyOf.get(p), body: true, root: p };
    let c = m; while (c.parent && !isContainer(c.parent)) c = c.parent;
    if (c.isMesh && c.parent && c.parent !== scene && c.parent.name !== 'pileup' && c.parent.name !== 'story') return { key: `room:${c.parent.id}`, room: true, root: c.parent };
    return { key: `${c.name || c.type}#${c.id}`, root: c };
  }
  const label = (th) => {
    if (th.body) return th.key;
    if (th.room) return `room(${th.root.name || th.root.id})`;
    // a named object by its name; another by its set, its first mesh's shape and its id (the same from frame to frame)
    const r = th.root; let geo = ''; r.traverse((m) => { if (!geo && m.isMesh) geo = m.geometry.type.replace('Geometry', ''); });
    return r.name || `${r.parent && r.parent.name ? `${r.parent.name}/` : ''}${geo}#${r.id}`;
  };
  const heldBy = (th) => { for (let p = th.root; p; p = p.parent) if (p.userData.heldBy) return p.userData.heldBy; return null; };
  const named = (th, n) => { for (let p = th.root; p; p = p.parent) if (p.name === n) return true; return false; };
  // EXCLUDE (the header's list, 2 to 6; 1 is the grouping into things)
  const EXCLUDE = [
    (a, b) => b.body && heldBy(a) === b.key,                                        // 2. held and holder
    (a, b) => b.body && b.key.startsWith('helper') && named(a, 'case'),             // 3. helper and the case
    (a, b) => b.key === 'paw' && (named(a, 'button') || a.root.userData.pressed),    // 4. the paw and what it presses
    (a, b) => b.body && b.key.startsWith('helper') && a.root.userData.eaten === b.key,   // 5. a card being eaten
    (a, b) => b.room && a.key.startsWith('Mesh#') && a.root.parent === scene,       // 6. a set and the ground
  ];
  const excluded = (a, b) => EXCLUDE.some((f) => f(a, b) || f(b, a));

  function measure(t, half = null, opts = {}) {
    const tol = opts.tol ?? 0.03;
    pose(t, half); scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    // the visible solid meshes, grouped into things
    const things = new Map(); const all = [];
    scene.traverse((m) => {
      if (!m.isMesh || !shown(m) || !solid(m)) return;
      const th = thingOf(m); let T = things.get(th.key); if (!T) { T = { ...th, meshes: [], box: new THREE.Box3() }; things.set(th.key, T); }
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const b = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld);
      const rec = { m, box: b, info: infoOf(m.geometry), T }; T.meshes.push(rec); T.box.union(b); all.push(rec);
    });
    const list = [...things.values()];
    const cache = new Map(); const bvhOf = (r) => { let v = cache.get(r.m); if (!v) { v = buildBVH(worldTris(r.m)); cache.set(r.m, v); } return v; };
    const pairs = [];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const A = list[i], B = list[j];
      if (!A.box.intersectsBox(B.box) || excluded(A, B)) continue;
      const res = { a: label(A), b: label(B), depth: 0, at: null, cross: [] };
      for (const ra of A.meshes) for (const rb of B.meshes) {
        if (!ra.box.intersectsBox(rb.box)) continue;
        const region = ra.box.clone().intersect(rb.box).expandByScalar(0.02);
        for (const [src, dst] of [[ra, rb], [rb, ra]]) probe(src, dst, region, bvhOf, res);
      }
      if (res.depth <= tol) continue;
      const paws = (th) => th.root.userData.arms, nearPaw = (th, p) => paws(th).some((a) => a.world.distanceTo(new THREE.Vector3(...p)) < 0.5);
      if (paws(A) && paws(B) && [res.at, ...res.cross].every((p) => nearPaw(A, p) && nearPaw(B, p))) continue;   // 7. paws in paws
      pairs.push(res);
    }
    // visibility: the crossing points, in the frame and first on the camera's ray
    const meshes = all.map((r) => r.m), ray = new THREE.Raycaster(), cam = camera.getWorldPosition(new THREE.Vector3()), v = new THREE.Vector3();
    const strip = SPLIT && half ? SPLIT.w / 2 : null;
    const gone = SPLIT && half === 'right' && opts.shotA !== undefined && SPLIT.layout(t - opts.shotA).right.alpha < 0.05;   // the right half not in yet
    for (const p of pairs) {
      let vis = 0, px = null;
      for (const c of p.cross) {
        v.set(c[0], c[1], c[2]); const d = v.distanceTo(cam), s = v.clone().project(camera);
        const x = (s.x + 1) / 2 * 1920, y = (1 - s.y) / 2 * 1080;
        if (gone || s.z > 1 || x < 0 || x > 1920 || y < 0 || y > 1080 || (strip && Math.abs(x - 960) > strip)) continue;
        ray.set(cam, v.clone().sub(cam).normalize()); ray.near = 0; ray.far = d + 0.1;
        const hit = ray.intersectObjects(meshes, false).find((h) => solid(h.object));
        if (!hit || hit.distance >= d - 0.05) { vis++; if (!px) px = [Math.round(x), Math.round(y)]; }
      }
      p.visible = vis; p.px = px; p.crossN = p.cross.length; delete p.cross;
      p.depth = +p.depth.toFixed(3); p.at = p.at && p.at.map((x) => +x.toFixed(2));
    }
    return { t, half, things: list.length, pairs };
  }

  // the points of src's surface inside region tested against dst; deepest and crossing points into res
  function probe(src, dst, region, bvhOf, res) {
    const S = bvhOf(src), D = bvhOf(dst), T = S.T, n = T.length / 9, pts = [];
    const rb = [region.min.x, region.min.y, region.min.z, region.max.x, region.max.y, region.max.z];
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      const o = i * 9;
      if (boxDist2(rb, [T[o], T[o + 1], T[o + 2]]) > 0 && boxDist2(rb, [T[o + 3], T[o + 4], T[o + 5]]) > 0 && boxDist2(rb, [T[o + 6], T[o + 7], T[o + 8]]) > 0) {
        // a big triangle can cross the region with all three corners outside it
        const tb = [Math.min(T[o], T[o + 3], T[o + 6]), Math.min(T[o + 1], T[o + 4], T[o + 7]), Math.min(T[o + 2], T[o + 5], T[o + 8]), Math.max(T[o], T[o + 3], T[o + 6]), Math.max(T[o + 1], T[o + 4], T[o + 7]), Math.max(T[o + 2], T[o + 5], T[o + 8])];
        if (tb[3] < rb[0] || tb[0] > rb[3] || tb[4] < rb[1] || tb[1] > rb[4] || tb[5] < rb[2] || tb[2] > rb[5]) continue;
      }
      const ux = T[o + 3] - T[o], uy = T[o + 4] - T[o + 1], uz = T[o + 5] - T[o + 2], vx = T[o + 6] - T[o], vy = T[o + 7] - T[o + 1], vz = T[o + 8] - T[o + 2];
      const area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
      const k = Math.min(400, Math.ceil(area / (SAMPLE * SAMPLE)));
      pts.push([T[o], T[o + 1], T[o + 2]]);
      for (let s = 0; s < k; s++) { let a = rnd(), b = rnd(); if (a + b > 1) { a = 1 - a; b = 1 - b; } pts.push([T[o] + a * ux + b * vx, T[o + 1] + a * uy + b * vy, T[o + 2] + a * uz + b * vz]); }
    }
    const step = Math.max(1, Math.ceil(pts.length / MAXPTS));
    const db = [dst.box.min.x, dst.box.min.y, dst.box.min.z, dst.box.max.x, dst.box.max.y, dst.box.max.z];
    if (dst.info.closed) {
      for (let k = 0; k < pts.length; k += step) {
        const p = pts[k]; if (boxDist2(rb, p) > 0 || boxDist2(db, p) > 0 || !inside(D, p)) continue;
        const c = closest(D, p); if (!c) continue;
        if (c.d > res.depth) { res.depth = c.d; res.at = p; }
        if (c.d < NEAR && res.cross.length < 48) res.cross.push(p);
      }
    } else {
      // an open sheet: points on both sides of it, over it (the nearest point not on its rim)
      let pos = 0, neg = 0, pp = null, pn = null; const near = [];
      for (let k = 0; k < pts.length; k += step) {
        const p = pts[k]; if (boxDist2(rb, p) > 0) continue;
        const c = closest(D, p, 0.6); if (!c) continue;
        const nrm = triNormal(D.T, c.tri), s = (p[0] - c.q[0]) * nrm[0] + (p[1] - c.q[1]) * nrm[1] + (p[2] - c.q[2]) * nrm[2];
        if (c.d > Math.abs(s) * 1.02 + 1e-4) continue;   // off its rim
        if (s > pos) { pos = s; pp = p; } if (-s > neg) { neg = -s; pn = p; }
        if (c.d < NEAR && near.length < 48) near.push(p);
      }
      const d = Math.min(pos, neg);
      if (d > res.depth) { res.depth = d; res.at = pos < neg ? pp : pn; }
      if (d > 0.005) for (const p of near) if (res.cross.length < 48) res.cross.push(p);
    }
  }

  // the frame's outline of every visible object with this name, as the convex hull's points of its vertices on screen
  // (pixels, y down), after pose(t): for checking a moving thing against a fixed block (the run screen's title)
  function outline(t, name) {
    pose(t); scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    const out = [], v = new THREE.Vector3();
    scene.traverse((o) => {
      if (o.name !== name || !shown(o)) return; const pts = [];
      o.traverse((m) => { if (!m.isMesh || !shown(m)) return; const P = m.geometry.attributes.position;
        for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).project(camera); pts.push([(v.x + 1) / 2 * 1920, (1 - v.y) / 2 * 1080]); } });
      out.push(pts);
    });
    return out;
  }
  return { measure, outline };
}
