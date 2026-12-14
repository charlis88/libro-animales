// PRUEBA: piedritas en el piso; el niño las agarra con la mano (cierra el puño encima) y las lanza (abre la mano al mover el brazo).
// También con el dedo: toca una piedrita y desliza hacia el castor. Si le da, el castor se asusta y golpea el piso con la cola.
import {RA, THREE, rnd} from '../ra-comun/core.js?v=1797267872';
import {Hands} from '../ra-comun/mano.js?v=1797267872';
const VER = 'piedras v1';

let mom = null, momG = null, hands = null, stones = [], held = null, hist = [], hits = 0, busy = false, swipe = null;
const say = t => ra.msg(t);
const R = .028, GRAV = 9.8;

const ra = new RA({
  emoji: '🪨', title: 'Lanza piedritas al castor', theName: 'al castor',
  intro: '🧪 PRUEBA: pon un castor en el piso. Frente a ti aparecen piedritas: agárralas con tu mano (cierra el puño encima) y lánzalas, o tócalas y desliza el dedo hacia el castor.',
  placeText: '¡Listo! Toca el piso donde quieres que aparezca el castor (un poco lejos de ti)',
  sounds: {slap: '../castor-ra/slap.mp3', call: '../castor-ra/beaver.mp3', fall: '../castor-ra/fall.mp3'},
  usdz: '../castor-ra/castor.usdz', qlimg: '../castor-ra/castor-ql.jpg',
  viewDist: 2.6, viewH: .7, shadowSpan: .7, groundColor: 0x8a9a62, zoneR: 1.2,
  cameraAccess: true, occlusion: false,
  buttons: [{id: 'mas', label: '🪨 Más piedritas'}, {id: 'mano', label: '✋ ¿Cómo?'}, {id: 'voltear', label: '🔃 Mano al revés'}],
  help: '<b>Cómo jugar</b><br>✊ <b>Con la mano:</b> pon tu mano encima de una piedrita en la pantalla y <b>cierra el puño</b> para agarrarla. Mueve el brazo hacia el castor y <b>abre la mano</b> para lanzarla.<br>👆 <b>Con el dedo:</b> toca una piedrita y desliza el dedo hacia el castor, rápido.<br><small>Es solo un juego: ¡a los animales de verdad nunca se les tiran piedras!</small>',
  onPlace, onButton, command: () => {}, update,
  afterXRFrame: (frame, r) => { if (hands) hands.xrFrame(frame, r) },
  onCameraPixels: c => { if (hands) hands.pixels8(c) },
});
ra.cfg.ready = Promise.all([ra.load('../castor-ra/castor.glb').then(g => { momG = g })]);

function onPlace(p, yaw) {
  mom = ra.creature(momG, {walkSpeed: .35, turn: 1.8, accel: 1.2, wander: .8, nose: .55, rad: .25, once: ['Sentarse', 'Pararse']});
  mom.pos.copy(p); mom.yaw = yaw; mom.home = p.clone(); ra.world.add(mom.obj); mom.to('Quieta', 0);
  hands = new Hands(ra, {style: 'sparkle'}); window.__hands = hands; startLabel();
  spawnStones(); ra.play('call', .6);
  addEventListener('pointerdown', touchDown, true); addEventListener('pointermove', touchMove, true); addEventListener('pointerup', touchUp, true);
  say('🦫 ¡Un castor! Frente a ti hay piedritas. Agárralas con la mano o tócalas y desliza el dedo hacia él.');
  const fl = ra.btn('voltear'); if (fl && !ra.eight) fl.style.display = 'none';
}
function startLabel() {
  const d = document.createElement('div'); Object.assign(d.style, {position: 'fixed', left: '6px', bottom: '4px', font: '11px sans-serif', color: '#fff', background: 'rgba(0,0,0,.45)', padding: '2px 6px', borderRadius: '6px', zIndex: 20, pointerEvents: 'none'});
  (document.getElementById('ui') || document.body).appendChild(d);
  setInterval(() => { if (!hands) return; d.textContent = `${VER} · mano ${hands.state} ${hands.ms ?? '-'}ms${hands.visible ? ' ✋' : ''}${hands.noCam ? ' sin cámara' : ''}${held ? ' · ✊ piedra' : ''} · aciertos ${hits}` }, 300);
}

// ---------- stones ----------
function stoneMesh() {
  const g = new THREE.DodecahedronGeometry(R, 1); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); v.multiply(new THREE.Vector3(1.15, .75, 1)).multiplyScalar(1 + rnd(-.08, .08)); p.setXYZ(i, v.x, v.y, v.z) }
  g.computeVertexNormals(); const c = 95 + rnd(-15, 25) | 0;
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: new THREE.Color(`rgb(${c},${c - 4},${c - 10})`), roughness: .9, flatShading: true}));
  m.castShadow = true; const hit = new THREE.Mesh(new THREE.SphereGeometry(R * 3, 8, 6), new THREE.MeshBasicMaterial({visible: false})); m.add(hit); m.userData.hit = hit; return m;
}
function spawnStones() {
  for (const s of stones) ra.world.remove(s); stones = [];
  const cam = ra.camFloorPos(), to = mom.pos.clone().sub(cam).setY(0); const L = to.length(); to.normalize(); const side = new THREE.Vector3(-to.z, 0, to.x);
  const near = Math.min(Math.max(.9, L * .45), Math.max(.3, L - .6));   // on the floor between you and the beaver, visible on screen
  for (let i = 0; i < 5; i++) { const s = stoneMesh(); s.position.copy(cam).addScaledVector(to, near + rnd(-.08, .12)).addScaledVector(side, (i - 2) * .16 + rnd(-.03, .03)); s.position.y = R * .7;
    s.rotation.y = rnd(0, 6.28); s.userData.v = null; s.userData.hitDone = false; ra.world.add(s); stones.push(s) }
}
function aim(s, v) {   // friendly aim: a throw roughly towards the beaver flies in a nice arc right to him
  if (!mom) return v; const tgt = mom.local(0, .25, .05), to = tgt.clone().sub(s.position);
  const a = Math.atan2(v.x, v.z) - Math.atan2(to.x, to.z), da = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
  if (da > .5) return v; const T = .55 + Math.hypot(to.x, to.z) * .12;
  return new THREE.Vector3(to.x / T, (to.y + .5 * GRAV * T * T) / T, to.z / T);
}
function throwStone(s, v) {
  v = aim(s, v);
  s.userData.v = v; s.userData.hitDone = false; s.userData.spin = new THREE.Vector3(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8)); held = null;
}
function physics(dt) {
  for (const s of stones) { const u = s.userData; if (!u.v || s === held) continue;
    u.v.y -= GRAV * dt; s.position.addScaledVector(u.v, dt); s.rotation.x += u.spin.x * dt; s.rotation.y += u.spin.y * dt;
    if (s.position.y < R * .7) { s.position.y = R * .7; if (u.v.y < -1) ra.play('fall', .25, 2.5); u.v.y = -u.v.y * .3; u.v.x *= .6; u.v.z *= .6; u.spin.multiplyScalar(.5); if (Math.hypot(u.v.x, u.v.y, u.v.z) < .15) u.v = null }
    if (u.v && !u.hitDone && mom) {   // the beaver's body ~ two spheres (body, head)
      for (const [x, y, z, r] of [[0, .22, -.05, .3], [0, .25, .42, .17]]) { const c = mom.local(x, y, z); if (s.position.distanceTo(c) < r + R) { u.hitDone = true; hit(s, c); break } }
    }
  }
}
const LINES = ['🦫 ¡Le diste! Se asustó y golpeó el piso con la cola: así avisa a su familia que hay peligro.', '🦫 ¡Otra vez! El golpe de cola del castor se oye muy lejos en el agua.', '🦫 ¡Buen tiro! Pero ojo: es solo un juego. A los animales de verdad nunca se les tiran piedras.'];
function hit(s, c) {
  const u = s.userData; const n = s.position.clone().sub(c).setY(.3).normalize(); u.v.reflect(n).multiplyScalar(.35); hits++;
  ra.play('fall', .6, 1.6); say(LINES[Math.min(hits - 1, LINES.length - 1)]);
  if (busy) return; busy = ra.busy = true; mom.free = false;
  mom.act('Cola', 1.6, () => { const away = mom.pos.clone().sub(ra.camFloorPos()).setY(0).normalize().multiplyScalar(.6).add(mom.pos);
    mom.goto(away, () => mom.turnTo(ra.camFloorPos(), () => { busy = ra.busy = false; mom.free = true; mom.hold('Quieta'); setTimeout(() => { if (!busy) mom.idle() }, 3000) }), {dist: .15}) },
    [[.66, () => ra.play('slap', 1)]], .2);
}

// ---------- hand: fist over a stone = grab, open hand while moving = throw ----------
const proj = p => { const v = ra.world.localToWorld(p.clone()).project(ra.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight] };
function handStep(dt, info) {
  const now = performance.now();
  if (info) { const p = ra.world.worldToLocal(info.point.clone()); hist.push({t: now, p}); while (hist.length && now - hist[0].t > 180) hist.shift() }
  if (!held && info && info.open < 1.25) {
    let best = null, bd = Math.max(60, innerWidth * .09);
    for (const s of stones) { if (s.userData.v) continue; const q = proj(s.position); const d = Math.hypot(q[0] - info.screen[0], q[1] - info.screen[1]); if (d < bd) { bd = d; best = s } }
    if (best) { held = best; held.userData.hand = true; hands.glow = 1; ra.play('fall', .3, 3); say('✊ ¡Agarraste una piedrita! Mueve el brazo hacia el castor y abre la mano para lanzarla.') }
  }
  if (held && held.userData.hand) {
    if (info) { hands.glow = 1; const p = hist.length ? hist[hist.length - 1].p : held.position; held.position.lerp(p, Math.min(1, dt * 20)) }
    const release = info ? info.open > 1.55 : (now - hands.seen > 250);
    if (release) {
      const a = hist[0], b = hist[hist.length - 1]; let v = new THREE.Vector3();
      if (a && b && b.t > a.t) v.copy(b.p).sub(a.p).divideScalar((b.t - a.t) / 1000);
      // add a throw towards where the camera looks, scaled by how fast the hand moved
      const fwd = new THREE.Vector3(); ra.camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
      const sp = Math.min(6.5, 2.2 + v.length() * 2.5); const dir = fwd.multiplyScalar(sp).add(v.multiplyScalar(.8)); dir.y = Math.max(dir.y, 1.6);
      held.userData.hand = false; throwStone(held, dir); say('🪨 ¡Allá va!');
    }
  }
}
// ---------- finger: touch a stone and swipe ----------
function touchDown(e) {
  if (!ra.placed || held || (e.target.closest && e.target.closest('button'))) return;
  const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), ra.camera);
  const h = rc.intersectObjects(stones.filter(s => !s.userData.v).map(s => s.userData.hit), false)[0]; if (!h) return;
  held = h.object.parent; swipe = {x0: e.clientX, y0: e.clientY, t0: performance.now(), pts: [[e.clientX, e.clientY, performance.now()]], base: held.position.clone()};
  e.stopPropagation(); e.preventDefault();
}
function touchMove(e) { if (!swipe) return; swipe.pts.push([e.clientX, e.clientY, performance.now()]); if (swipe.pts.length > 8) swipe.pts.shift();
  held.position.copy(swipe.base); held.position.y = R * .7 + Math.min(.25, Math.max(0, (swipe.y0 - e.clientY) / innerHeight)) }
function touchUp(e) {
  if (!swipe) return; const a = swipe.pts[0], b = [e.clientX, e.clientY, performance.now()]; const dt = Math.max(.03, (b[2] - a[2]) / 1000);
  const dx = (b[0] - a[0]) / innerHeight, dy = (a[1] - b[1]) / innerHeight; swipe = null; e.stopPropagation();
  if (dy < .05) { held.position.copy(held.position).setY(R * .7); held = null; return }
  const fwd = new THREE.Vector3(); ra.camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); const side = new THREE.Vector3(-fwd.z, 0, fwd.x);
  const sp = Math.min(7, 1.5 + (Math.hypot(dx, dy) / dt) * 2.2); const dir = fwd.clone().multiplyScalar(dy).addScaledVector(side, -dx).normalize();
  const v = ra.world.worldToLocal(ra.world.localToWorld(new THREE.Vector3()).add(dir.multiplyScalar(sp)));   // world -> local (no scale here)
  v.y = sp * .45; throwStone(held, v); say('🪨 ¡Allá va!');
}
function update(dt) {
  if (!hands) return; const info = hands.update(dt); hands.glow = Math.max(0, hands.glow - dt * 2);
  handStep(dt, info && hands.visible ? info : null); physics(dt);
  if (stones.every(s => s.userData.v === null && s.position.distanceTo(ra.camFloorPos()) > 2.5) && !update.t) { update.t = 1; say('🪨 ¡Se acabaron las piedritas! Toca "Más piedritas".') }
}
function onButton(id) {
  if (id === 'mas') { spawnStones(); update.t = 0; say('🪨 ¡Aquí tienes más piedritas!') }
  else if (id === 'mano') document.getElementById('help')?.classList.remove('hide');
  else if (id === 'voltear' && hands) { hands.flip8 = !hands.flip8; say('🔃 Listo, volteé la imagen de la cámara.') }
}
