// PRUEBA: un animalito se sube a la palma de tu mano. La cámara sigue tu mano (MediaPipe) y el animal se queda encima.
// Mano abierta = camina en tu palma; mano cerrada = se esconde (caracol) o se agarra (escarabajo); si quitas la mano, se baja.
import {RA, THREE, rnd} from '../ra-comun/core.js?v=1797279531';
import {Hands} from '../ra-comun/mano.js?v=1797279531';
const VER = 'mano v1';

let A = null, G = {}, hands = null, kind = 'caracol', onHand = false, climb = null, lost = 0, floorSpot = null, leaf = null, leafG = null, eatT = 0, told = {}, hintT = 0;
const say = t => ra.msg(t);
const K = {caracol: 1.3, escarabajo: 2.2};   // shown a bit bigger than real so they read well on the palm

const ra = new RA({
  emoji: '🐌', title: 'Un animalito en tu mano', theName: 'al caracol',
  intro: '🧪 PRUEBA: pon un caracol (o un escarabajo) en la mesa o en la cama. Luego pon tu mano abierta, con la palma hacia arriba, al lado… ¡y se sube a tu mano!',
  placeText: '¡Listo! Toca la mesa, la cama o el piso donde quieres que aparezca',
  sounds: {crunch: '../caracol-ra/mordisco.mp3', buzz: '../escarabajo-ra/zumbido.mp3'},
  usdz: '../caracol-ra/caracol.usdz', qlimg: '../caracol-ra/caracol-ql.jpg',
  viewDist: .35, viewH: .05, shadowSpan: .12, groundColor: 0x8a7a64, zoneR: .12,
  cameraAccess: true, occlusion: false,
  buttons: [{id: 'subir', label: '🖐️ ¡Súbete!'}, {id: 'lechuga', label: '🥬 Comida'}, {id: 'cambiar', label: '🪲 Escarabajo'}, {id: 'voltear', label: '🔃 Mano al revés'}],
  commands: [['up', ['subete', 'súbete', 'sube', 'mano', 'up', 'hand']], ['food', ['lechuga', 'comida', 'food']]],
  help: '<b>Cómo jugar</b><br>🖐️ Pon tu mano <b>abierta</b>, con la palma hacia arriba, cerca del animalito. Cuando la cámara la vea, verás lucecitas en tus dedos.<br>⬆️ Toca "¡Súbete!" (o acerca tu mano) y se sube a tu palma.<br>✊ Si cierras la mano, el caracol se esconde en su concha.<br>👋 Si quitas la mano, se baja.<br><small>Funciona mejor con buena luz y la mano a unos 30-50 cm del teléfono.</small>',
  onPlace, onButton, command, update,
  afterXRFrame: (frame, r) => { if (hands) hands.xrFrame(frame, r) },
  onCameraPixels: c => { if (hands) hands.pixels8(c) },
});
ra.cfg.ready = Promise.all([ra.load('../caracol-ra/caracol.glb').then(g => { G.caracol = g }), ra.load('../escarabajo-ra/escarabajo.glb').then(g => { G.escarabajo = g }), ra.load('../caracol-ra/lechuga.glb').then(g => { leafG = g })]);

function spawn(p, yaw) {
  if (A) ra.world.remove(A.obj); ra.creatures.length = 0;
  A = ra.creature(ra.clone(G[kind]), {walkSpeed: kind === 'caracol' ? .006 : .02, turn: 2, accel: .05, wander: .05, nose: .02, rad: .015, ds: .05});
  A.pos.copy(p); A.yaw = yaw; A.home = p.clone(); A.obj.scale.setScalar(K[kind]); ra.world.add(A.obj); A.to('Quieta', 0); A.obj.rotation.order = 'YXZ';
  onHand = false; climb = null; floorSpot = p.clone();
}
function onPlace(p, yaw) {
  spawn(p, yaw);
  hands = new Hands(ra, {style: 'sparkle'}); window.__hands = hands; startLabel();
  hands.ready.then(ok => say(ok ? '🖐️ Pon tu mano abierta, con la palma hacia arriba, al lado del caracol… ¡y toca "Súbete"!' : '😕 Tu teléfono no pudo activar la cámara para ver tu mano.'));
  say('🐌 ¡Hola! Espera un momento mientras preparo la cámara para ver tu mano…');
  const fl = ra.btn('voltear'); if (fl && !ra.eight) fl.style.display = 'none';
}
function startLabel() {
  const d = document.createElement('div'); Object.assign(d.style, {position: 'fixed', left: '6px', bottom: '4px', font: '11px sans-serif', color: '#fff', background: 'rgba(0,0,0,.45)', padding: '2px 6px', borderRadius: '6px', zIndex: 20, pointerEvents: 'none'});
  (document.getElementById('ui') || document.body).appendChild(d);
  setInterval(() => { if (!hands) return; d.textContent = `${VER} · mano ${hands.state} ${hands.ms ?? '-'}ms${hands.visible ? ' ✋' : ''}${hands.noCam ? ' sin cámara' : ''}${hands.lost ? ' ⚠ seguimiento perdido' : ''}${onHand ? ' · en la mano' : ''}` }, 300);
}

// ---------- where the palm is in the room ----------
const tmp = new THREE.Vector3();
function palmPose(info) {   // world-local point on the palm + facing (towards the fingers) + openness
  const P = hands.pts, at = i => hands.ray(P[i]).origin.clone().addScaledVector(hands.ray(P[i]).direction, info.dist);
  const c = info.point.clone(), wrist = at(0), mid = at(9);
  const lc = ra.world.worldToLocal(c.clone()), lw = ra.world.worldToLocal(wrist), lm = ra.world.worldToLocal(mid);
  const cam = ra.camFloorPos(); const yaw = Math.atan2(cam.x - lc.x, cam.z - lc.z) + .5;   // looks at you (a little to the side so you see its profile)
  return {p: lc, yaw, open: info.open};
}
function climbOn(pose) {
  if (onHand || climb) return; climb = {t: 0, from: A.pos.clone(), fromY: A.yOff}; A.free = false; A.set('riding'); A.to('Paso', .3);
  say(kind === 'caracol' ? '🐌 ¡Se está subiendo a tu mano! Quédate quieto… ¿sientes cosquillas?' : '🪲 ¡Se sube a tu mano con sus patitas con ganchos!');
  if (kind === 'escarabajo') ra.play('buzz', .5);
}
function getOff(why) {
  onHand = false; climb = null; A.yOff = 0; A.obj.rotation.x = 0; A.pos.copy(floorSpot); A.free = true; A.idle();
  if (why) say(why);
}
function update(dt) {
  if (!hands || !A) return;
  const info = hands.update(dt);
  const pose = info && hands.visible ? palmPose(info) : null;
  if (pose) { lost = 0; if (!told.seen) { told.seen = 1; say('✨ ¡Ya veo tu mano! Mira las lucecitas en tus dedos. Ahora toca "¡Súbete!" o acércala más.') } } else lost += dt;
  // climbing: glide from the table up onto the palm
  if (climb && pose) {
    climb.t += dt; const u = Math.min(1, climb.t / 1.6), e = u * u * (3 - 2 * u);
    tmp.copy(climb.from).setY(0).lerp(new THREE.Vector3(pose.p.x, 0, pose.p.z), e); A.pos.copy(tmp); A.yOff = climb.fromY + (pose.p.y - climb.fromY) * e;
    A.yaw = pose.yaw; if (u >= 1) { climb = null; onHand = true; A.to(kind === 'caracol' ? 'Paso' : 'Quieta', .3);
      say(kind === 'caracol' ? '🐌 ¡Está en tu mano! Su pie es un solo músculo que se mueve en ondas. Si cierras la mano, se esconde.' : '🪲 ¡Está en tu mano! Pesa menos que una hoja de papel… y puede empujar 1000 veces su peso.') }
  } else if (climb && lost > .6) { climb = null; getOff() }
  // riding the palm
  if (onHand) {
    if (pose) {
      A.pos.lerp(new THREE.Vector3(pose.p.x, 0, pose.p.z), Math.min(1, dt * 12)); A.yOff += (pose.p.y - A.yOff) * Math.min(1, dt * 12);
      let dy = pose.yaw + (kind === 'caracol' ? .0 : Math.sin(performance.now() / 2000) * .8) - A.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); A.yaw += dy * Math.min(1, dt * 3);
      const closed = pose.open < 1.25;
      if (kind === 'caracol') {
        if (closed && A.curName !== 'Escondido') { A.to('Escondido', .25); say('✊ ¡Cerraste la mano y se escondió en su concha! Ábrela despacito…') }
        else if (!closed && A.curName === 'Escondido') { A.to('Paso', .8); say('🐌 Ya salió… primero los cuernitos con los ojos, para ver si hay peligro.') }
        else if (!closed && !leaf && A.curName !== 'Paso' && A.curName !== 'Comer') A.to('Paso', .4);
      } else A.to(closed ? 'Quieta' : (Math.sin(performance.now() / 1500) > .3 ? 'Paso' : 'Quieta'), .3);
      if (leaf) eatStep(dt, pose);
    } else if (lost > 1.0) getOff('👋 Quitaste la mano y se bajó. ¡Pon tu mano abierta otra vez y toca "Súbete"!');
  } else if (!climb && pose && (hintT -= dt) < 0) {
    // hand near the animal on the table: it climbs on by itself
    const d = Math.hypot(pose.p.x - A.pos.x, pose.p.z - A.pos.z); if (d < .12 && Math.abs(pose.p.y - A.yOff) < .2 && pose.open > 1.4) climbOn(pose); hintT = .5;
  }
}
// ---------- a bit of lettuce on the palm ----------
function giveLeaf() {
  if (kind !== 'caracol') { say('🪲 El escarabajo pelotero no come lechuga… ¡come el jugo de la caca de otros animales! 😅'); return }
  if (!onHand) { say('🖐️ Primero súbelo a tu mano.'); return }
  if (leaf) return; leaf = ra.prop(leafG); leaf.scale.multiplyScalar(.12); leaf.rotation.x = -Math.PI / 2 + .1; ra.world.add(leaf); eatT = 0;
  say('🥬 ¡Un pedacito de lechuga en tu mano! Mira cómo lo raspa con su lengua de miles de dientecitos.');
}
function eatStep(dt, pose) {
  const f = new THREE.Vector3(Math.sin(A.yaw), 0, Math.cos(A.yaw)); leaf.position.set(A.pos.x + f.x * .045, A.yOff + .002, A.pos.z + f.z * .045); leaf.rotation.y = A.yaw;
  if (A.curName !== 'Comer') A.to('Comer', .3);
  eatT += dt; if (Math.floor(eatT / .9) !== Math.floor((eatT - dt) / .9)) { ra.play('crunch', .3, 2.3); leaf.scale.multiplyScalar(.88) }
  if (eatT > 7) { ra.world.remove(leaf); leaf = null; A.to('Paso', .4); say('😋 ¡Se lo comió todo! Los caracoles comen de noche, cuando hay humedad.') }
}
function onButton(id) {
  if (id === 'subir') { if (!hands || !hands.visible) { say('🖐️ No veo tu mano todavía. Ponla abierta frente a la cámara, con buena luz.'); return } if (!onHand) climbOn(palmPose(hands.info())) }
  else if (id === 'lechuga') giveLeaf();
  else if (id === 'cambiar') { const p = floorSpot || A.pos.clone(); if (leaf) { ra.world.remove(leaf); leaf = null }
    kind = kind === 'caracol' ? 'escarabajo' : 'caracol'; spawn(p, A.yaw); ra.btn('cambiar').textContent = kind === 'caracol' ? '🪲 Escarabajo' : '🐌 Caracol';
    say(kind === 'caracol' ? '🐌 ¡Volvió el caracol!' : '🪲 ¡Ahora un escarabajo pelotero! Pon tu mano abierta y toca "Súbete".') }
  else if (id === 'voltear' && hands) { hands.flip8 = !hands.flip8; say('🔃 Listo, volteé la imagen de la cámara. ¿Ahora las lucecitas siguen tus dedos?') }
}
function command(c) { if (c === 'up' || c === 'come') onButton('subir'); else if (c === 'food' || c === 'eat') giveLeaf() }
// test hook (no camera): run the hand detector on a picture
window.__handImg = async url => { const im = new Image(); im.src = url; await im.decode(); const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * im.height / im.width);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const id = c.getContext('2d').getImageData(0, 0, c.width, c.height); await hands.ready;
  const s = Math.max(innerWidth / c.width, innerHeight / c.height), ox = (c.width * s - innerWidth) / 2, oy = (c.height * s - innerHeight) / 2;
  hands.detect(id, (x, y) => [x * c.width * s - ox, y * c.height * s - oy]); };
