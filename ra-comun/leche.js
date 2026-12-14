// Realistic nursing helpers: the mother's udder / teats, the baby's mouth locked on a teat, and little milk drops.
import * as THREE from 'three';

// Most forward point of a creature's head (its snout tip), stored in the head bone's own space so it follows any pose.
export function snoutOf(c, o = {}) {
  const head = c.obj.getObjectByName(o.head || 'head'); c.obj.updateMatrixWorld(true);
  const hp = head.getWorldPosition(new THREE.Vector3()), f = c.fwd ? c.fwd() : new THREE.Vector3(0, 0, 1);
  const fw = new THREE.Vector3(f.x, 0, f.z).normalize(), R = (o.r || .45) * c.obj.getWorldScale(new THREE.Vector3()).x;
  let best = null, bs = -1e9; const v = new THREE.Vector3();
  c.obj.traverse(q => { if (!q.isSkinnedMesh || !q.visible) return; const P = q.geometry.attributes.position, SI = q.geometry.attributes.skinIndex, SW = q.geometry.attributes.skinWeight;
    for (let i = 0; i < P.count; i += 2) { v.fromBufferAttribute(P, i); q.applyBoneTransform(i, v); v.applyMatrix4(q.matrixWorld);
      if (v.distanceTo(hp) > R) continue;
      if (o.skip) { let bi = 0, bw = -1; for (let j = 0; j < 4; j++) { const w = SW.getComponent(i, j); if (w > bw) { bw = w; bi = SI.getComponent(i, j) } } if (o.skip.test(q.skeleton.bones[bi].name)) continue } const s = v.clone().sub(hp).dot(fw) - Math.abs(v.y - hp.y) * (o.flat || 0); if (s > bs) { bs = s; best = v.clone() } } });
  return {head, off: best ? head.worldToLocal(best) : new THREE.Vector3(), at() { return head.localToWorld(this.off.clone()) }};
}

// An udder with teats, parented to the mother so it moves with her. pos/size in the mother's own (unscaled) frame.
export function udder(mom, o = {}) {
  const g = new THREE.Group(); const [x, y, z] = o.pos, [sx, sy, sz] = o.size || [.12, .07, .12];
  let skin = new THREE.MeshStandardMaterial({color: o.color || 0xd8c3a8, roughness: .75});
  if (o.skin) mom.obj.traverse(q => { if (q.isMesh && q.material && q.material.map && skin.map == null) { skin = q.material.clone(); skin.color = new THREE.Color(o.color || 0xffffff) } });   // mother's own skin texture
  const teatM = o.skin && o.teatSkin !== false ? skin.clone() : new THREE.MeshStandardMaterial({color: o.teatColor || 0xb08a80, roughness: .6}); if (o.skin && o.teatSkin !== false) teatM.color = new THREE.Color(o.teatColor || 0xd8b8a8);
  const bag = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), skin); bag.scale.set(sx, sy, sz); bag.castShadow = true; g.add(bag);
  const n = o.teats || 4, tl = o.teatLen || sy * .55, tr = o.teatR || sy * .16; g.userData.teats = [];
  for (let i = 0; i < n; i++) {
    const a = n === 2 ? (i ? 1 : -1) * Math.PI / 2 : Math.PI / 4 + i * Math.PI / 2, px = Math.sin(a) * sx * .5, pz = Math.cos(a) * sz * .5;
    const pts = []; for (let j = 0; j <= 8; j++) { const u = j / 8; pts.push(new THREE.Vector2(tr * (1.5 - .6 * u) * (u > .85 ? Math.sqrt(Math.max(0, 1 - ((u - .85) / .15) ** 2)) : 1), tl / 2 - u * (tl + tr))) }
    const t = new THREE.Mesh(o.teatShape === 'capsule' ? new THREE.CapsuleGeometry(tr, tl, 4, 10) : new THREE.LatheGeometry(pts, 12), teatM); t.position.set(px, -sy * .82 - tl * .3, pz); t.castShadow = true; g.add(t);
    const tip = new THREE.Object3D(); tip.position.set(px, -sy * .82 - tl * .85 - tr, pz); g.add(tip); g.userData.teats.push(tip);
  }
  g.position.set(x, y, z); (o.parent ? mom.obj.getObjectByName(o.parent) || mom.obj : mom.obj).add(g);
  return g;
}

// Keep the baby's mouth on the teat: slide the baby (and nudge its height) a little each frame.
export function latch(ra, baby, mouth, target, o = {}) {
  const k = o.k || 5, maxY = o.maxY ?? .12; baby.yOff = baby.yOff || 0; let T = 0;   // o.inside: metres the teat goes into the mouth; o.suck: suckling pump amplitude
  const bend = (o.bend || []).map(b => ({bone: baby.obj.getObjectByName(b[0]), ax: b[1], max: b[2]})); let a = 0;
  const f = dt => {
    for (const b of bend) {   // stretch the neck up toward the teat, on top of the clip (undo our last change if the clip didn't reset the bone)
      if (b.q && b.bone.quaternion.equals(b.q)) b.bone.rotation[b.ax] -= b.add || 0;
      b.add = b.max * a; b.bone.rotation[b.ax] += b.add; b.q = b.bone.quaternion.clone() }
    baby.obj.updateMatrixWorld(true);
    T += dt; const tw = target().add(new THREE.Vector3(0, (o.inside || 0) + (o.suck || 0) * Math.sin(T * 11), 0));
    const m = ra.world.worldToLocal(mouth.at()), t = ra.world.worldToLocal(tw); const d = t.sub(m), s = Math.min(1, dt * k);
    baby.pos.x += d.x * s; baby.pos.z += d.z * s;
    if (bend.length) a = THREE.MathUtils.clamp(a + d.y * s * (o.bendGain || 8), 0, 1);
    if (o.lift !== false) baby.yOff = THREE.MathUtils.clamp(baby.yOff + d.y * s, -maxY, maxY) };
  ra.tickers.push(f);
  return {stop() { const i = ra.tickers.indexOf(f); if (i >= 0) ra.tickers.splice(i, 1); if (o.lift !== false) baby.yOff = 0 }};
}

// Little milk drops: a white bead at the mouth and drops that fall, splat and fade.
export function milk(ra, from, o = {}) {
  const mat = new THREE.MeshStandardMaterial({color: 0xfffdf6, roughness: .15, transparent: true, emissive: 0x333333});
  const geo = new THREE.SphereGeometry(1, 12, 8), drops = [], R = o.r || .009; let t = 0, next = .3;
  const bead = new THREE.Mesh(geo, mat); bead.scale.setScalar(0); ra.world.add(bead);
  const toW = p => ra.world.worldToLocal(p);
  const f = dt => {
    t += dt; const p = toW(from()); bead.position.copy(p).add(new THREE.Vector3(0, -R * .6, 0)); bead.scale.setScalar(R * (1 + .3 * Math.sin(t * 9)));
    if ((next -= dt) < 0) { next = (o.every || .7) * (.6 + Math.random() * .8);
      const d = new THREE.Mesh(geo, mat.clone()); d.position.copy(p).add(new THREE.Vector3((Math.random() - .5) * .02, -R, (Math.random() - .5) * .02)); d.scale.setScalar(R * (.7 + Math.random() * .5));
      d.userData = {vy: 0, vx: (Math.random() - .5) * .08, vz: (Math.random() - .5) * .08, life: 0, floor: o.floor ?? 0}; ra.world.add(d); drops.push(d) }
    for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i], u = d.userData; u.life += dt;
      if (!u.splat) { u.vy -= (o.g ?? 9.8) * dt; d.position.y += u.vy * dt; d.position.x += u.vx * dt; d.position.z += u.vz * dt; d.scale.y = d.scale.x * 1.3;
        if (d.position.y <= u.floor + .002) { d.position.y = u.floor + .002; u.splat = 1; u.life = 0; d.scale.set(d.scale.x * 2.2, d.scale.x * .25, d.scale.x * 2.2) } }
      else { d.material.opacity = Math.max(0, 1 - u.life / 1.6); if (u.life > 1.6) { ra.world.remove(d); drops.splice(i, 1) } } }
  };
  ra.tickers.push(f);
  return {stop() { const i = ra.tickers.indexOf(f); if (i >= 0) ra.tickers.splice(i, 1); ra.world.remove(bead); for (const d of drops) ra.world.remove(d); drops.length = 0 }};
}

// Small teats placed on the mother's real body surface (found with a ray from the baby's side), riding a bone so they follow her pose.
export function teatsOnBody(ra, mom, from, to, o = {}) {
  const W = p => ra.world.localToWorld(p.clone()); mom.obj.updateMatrixWorld(true);
  const a = W(from), dir = W(to).sub(a).normalize(), rc = new THREE.Raycaster(a, dir);
  const meshes = []; mom.obj.traverse(q => { if (q.isMesh && q.visible) meshes.push(q) });
  const h = rc.intersectObjects(meshes, false)[0]; if (!h) return [];
  const bone = mom.obj.getObjectByName(o.parent || 'chest') || mom.obj, mat = new THREE.MeshStandardMaterial({color: o.color || 0x9c5f63, roughness: .5});
  const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize(), tips = [], n = o.n || 2, s = ra.world.scale.x;
  for (let i = 0; i < n; i++) {
    const p = h.point.clone().addScaledVector(side, (i - (n - 1) / 2) * (o.gap || .09) * s).addScaledVector(dir, -.004 * s);
    const t = new THREE.Mesh(new THREE.SphereGeometry(o.r || .013, 10, 8), mat); bone.add(t); t.position.copy(bone.worldToLocal(p.clone()));
    t.scale.setScalar(s / bone.getWorldScale(new THREE.Vector3()).x);
    tips.push(t);
  }
  return tips;
}
