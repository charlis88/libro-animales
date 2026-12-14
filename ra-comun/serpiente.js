// Cuerpo de serpiente realista hecho como un tubo que sigue el camino de la cabeza (como una serpiente real:
// cada parte del cuerpo pasa por donde pasó la cabeza). Se enrosca en espiral, ataca y muestra el bulto de la presa.
// snakeBody(ra, creature, {len, rMax, skin (texture), head (Object3D, neck at origin, snout +z), headLen})
import * as THREE from 'three';

const N = 110, M = 20;   // spine samples, verts per ring
export function snakeBody(ra, c, o) {
  const L = o.len, R = o.rMax;
  const radius = u => {   // u: 0 neck .. 1 tail tip
    const neck = .5 + .5 * Math.min(1, u / .12), tail = u > .62 ? Math.pow(Math.max(0, 1 - (u - .62) / .38), .85) : 1;
    return R * (.55 + .45 * Math.sin(Math.min(1, u / .45) * Math.PI / 2)) * neck * (.06 + .94 * tail) };
  const B = {trail: [], phase: 0, coil: 0, coilTo: 0, lift: 0, liftTo: 0, coilPts: null, strike: 0, strikeOn: false, bulge: -1, breath: 0, spine: [], tan: []};
  for (let i = 0; i < N; i++) { B.spine.push(new THREE.Vector3()); B.tan.push(new THREE.Vector3()) }
  // ---- geometry ----
  const pos = new Float32Array(N * M * 3), uv = new Float32Array(N * M * 2), idx = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { uv[(i * M + j) * 2] = i / (N - 1) * L / (o.tile || .9); uv[(i * M + j) * 2 + 1] = j / (M - 1) }
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < M - 1; j++) { const a = i * M + j, b = a + M; idx.push(a, b, a + 1, a + 1, b, b + 1) }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const mat = new THREE.MeshStandardMaterial({map: o.skin, bumpMap: o.skin, bumpScale: .6, roughness: .5, metalness: 0});
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  ra.world.add(mesh); B.mesh = mesh;
  const head = o.head; ra.world.add(head);
  // ---- trail (path the head has crawled) ----
  B.layS = (from, dir) => {   // lay the body in a natural S behind the head
    B.trail = []; const side = new THREE.Vector3(dir.z, 0, -dir.x);
    for (let s = 0; s <= L + .6; s += .04) B.trail.push(from.clone().addScaledVector(dir, -s * .9).addScaledVector(side, .38 * Math.sin(s / 2.3 * Math.PI * 2) * Math.min(1, s / .8)));
  };
  const sample = (s, out) => {   // point at arc length s along the trail
    let acc = 0; const T = B.trail;
    for (let i = 1; i < T.length; i++) { const d = T[i].distanceTo(T[i - 1]); if (acc + d >= s) return out.copy(T[i - 1]).lerp(T[i], (s - acc) / (d || 1)); acc += d }
    return out.copy(T[T.length - 1]).addScaledVector(T.length > 1 ? T[T.length - 1].clone().sub(T[T.length - 2]).normalize() : new THREE.Vector3(0, 0, -1), s - acc);
  };
  // ---- coil: spiral with the tail outside and the head resting on top in the middle ----
  B.makeCoil = () => {
    const mid = B.spine[N >> 1].clone(); const pts = []; const turns = [];
    let th = 0, r0 = .78, k = (R * 2.15) / (Math.PI * 2); const dense = [];
    for (let i = 0; i < 4000; i++) { const r = r0 - k * th; if (r < .16) break; dense.push(new THREE.Vector3(Math.cos(th) * r, 0, Math.sin(th) * r)); th += .01 }
    let acc = [0]; for (let i = 1; i < dense.length; i++) acc.push(acc[i - 1] + dense[i].distanceTo(dense[i - 1])); const tot = acc[acc.length - 1];
    for (let i = 0; i < N; i++) { const s = i / (N - 1) * L;   // s=0 head (inner end), s=L tail (outer end)
      const want = Math.max(0, tot - s * Math.min(1, tot / L)); let j = 1; while (j < acc.length - 1 && acc[j] < want) j++;
      const p = dense[j - 1].clone().lerp(dense[j], (want - acc[j - 1]) / ((acc[j] - acc[j - 1]) || 1)).add(mid);
      if (s < .9) p.y += (1 - s / .9) * R * 1.6; pts.push(p) }
    B.coilPts = pts;
  };
  B.setLift = on => { B.liftTo = on ? 1 : 0 };   // raise the head and neck to look around
  B.setCoil = on => { if (on) B.makeCoil(); B.coilTo = on ? 1 : 0 };
  // ---- strike / swallow ----
  B.doStrike = () => { B.strike = 0; B.strikeOn = true };
  B.swallow = () => { B.bulge = .15 };
  const tmp = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), nrm = new THREE.Vector3();
  B.headPose = {p: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, 1)};
  B.update = dt => {
    // head point: the creature's position plus a side-to-side wave while it moves (the body follows the same S)
    const sp = Math.abs(c.speed); B.phase += sp * dt / 1.7 * Math.PI * 2;
    const f = new THREE.Vector3(Math.sin(c.yaw), 0, Math.cos(c.yaw)), sd = new THREE.Vector3(f.z, 0, -f.x);
    const amp = Math.min(1, sp / (c.o.walkSpeed * .6)) * .32;
    const hp = c.pos.clone().setY(0).addScaledVector(sd, amp * Math.sin(B.phase));
    if (!B.trail.length) B.layS(hp, f);
    if (hp.distanceTo(B.trail[0]) > .015) { B.trail.unshift(hp); let acc = 0; for (let i = 1; i < B.trail.length; i++) { acc += B.trail[i].distanceTo(B.trail[i - 1]); if (acc > L + 1) { B.trail.length = i + 1; break } } }
    else B.trail[0].copy(hp);
    B.coil += (B.coilTo - B.coil) * Math.min(1, dt * 1.2); const w = B.coil * B.coil * (3 - 2 * B.coil);
    for (let i = 0; i < N; i++) { const s = i / (N - 1) * L; sample(s, B.spine[i]); if (w > .001 && B.coilPts) B.spine[i].lerp(B.coilPts[i], w) }
    // smooth sharp corners (a fast turn of the head leaves a kink in the path); real bodies bend in soft curves
    for (let pass = 0; pass < 14; pass++) for (let i = 1; i < N - 1; i++) B.spine[i].lerp(tmp.copy(B.spine[i - 1]).add(B.spine[i + 1]).multiplyScalar(.5), .5);
    // head up: the front of the body rises in a smooth curve (like a snake looking around), the head stays level
    B.lift += (B.liftTo - B.lift) * Math.min(1, dt * 1.6);
    if (B.lift > .001) { const e = B.lift * B.lift * (3 - 2 * B.lift), Lf = 1.25;
      for (let i = 0; i < N; i++) { const s = i / (N - 1) * L; if (s > Lf) break; const k = 1 - s / Lf; B.spine[i].y += .5 * e * k * k * (3 - 2 * k) } }
    // strike: the front third shoots forward and up, then pulls back
    if (B.strikeOn) { B.strike += dt; const t = B.strike, e = t < .35 ? Math.sin(t / .35 * Math.PI / 2) : Math.max(0, 1 - (t - .35) / 1.1);
      const fd = B.spine[0].clone().sub(B.spine[6]).setY(0).normalize();
      for (let i = 0; i < N; i++) { const s = i / (N - 1) * L; if (s > 1.4) break; const k = Math.pow(1 - s / 1.4, 2); B.spine[i].addScaledVector(fd, o.strike * e * k); B.spine[i].y += .12 * e * k * (1 - k * .5) }
      if (t > 1.5) B.strikeOn = false }
    if (B.bulge >= 0) { B.bulge += dt * .45; if (B.bulge > 2.6) B.bulge = -1 }
    B.breath += dt;
    // tangents + rings
    for (let i = 0; i < N; i++) { const a = B.spine[Math.max(0, i - 1)], b = B.spine[Math.min(N - 1, i + 1)]; B.tan[i].copy(a).sub(b).normalize() }
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), s = u * L; let r = radius(u) * (1 + .015 * Math.sin(B.breath * 1.3) * (u < .6 ? 1 : 0));
      if (B.bulge >= 0) r += R * .55 * Math.exp(-Math.pow((s - B.bulge) / .18, 2));
      const t = B.tan[i]; side.crossVectors(up, t).normalize(); nrm.crossVectors(t, side).normalize();
      const flat = .82, cy = B.spine[i].y + r * flat;   // rests on its flat belly
      for (let j = 0; j < M; j++) { const th = j / (M - 1) * Math.PI * 2;   // j=0 belly, mid = back
        const x = Math.sin(th) * r, y = -Math.cos(th) * r * flat;
        tmp.copy(B.spine[i]).addScaledVector(side, x).addScaledVector(nrm, y); tmp.y = cy + (tmp.y - B.spine[i].y);
        pos.set([tmp.x, tmp.y, tmp.z], (i * M + j) * 3) } }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
    // head on the front end, looking along the body
    const d = B.tan[0].clone(); if (B.lift > .001) { d.y *= 1 - .8 * B.lift; d.normalize()   // keep the head nearly level when raised
      if (B.look) { const hp0 = B.spine[0].clone(); hp0.y += radius(0) * .82; const to = B.look().sub(hp0).normalize(); d.lerp(to, B.lift * .9).normalize() } }   // ...and turn it to look at you
    const hpnt = B.spine[0].clone(); hpnt.y += radius(0) * .82;
    head.position.copy(hpnt); head.lookAt(hpnt.clone().add(d)); B.headPose.p.copy(hpnt); B.headPose.dir.copy(d);
  };
  ra.tickers.push(dt => B.update(dt));
  return B;
}
