// Ballena azul y su cría en realidad aumentada: el animal más grande que ha existido nada por el aire como en el mar.
// La cría nada siempre a su lado y mama junto a su barriga; la mamá canta, sopla agua y come kril.
import {RA, THREE, rnd} from '../ra-comun/core.js?v=1797282721';
import {flyer, rings, passOver} from '../ra-comun/vuelo.js?v=1797282721';
import {sea} from '../ra-comun/mar.js?v=1797282721';
import {snoutOf} from '../ra-comun/leche.js?v=5';

let mom = null, momG = null, calf = null, calfG = null, busy = false, F = null, FC = null, S = null, R = null, deep = false, nursing = false, chub = 1, spray = null, krill = null;
const say = t => ra.msg(t);
const SMALL = .08;
const timers = []; const later = (s, fn) => timers.push({t: s, fn});

const ra = new RA({
  emoji: '🐋', title: 'Ballena azul', theName: 'a la ballena azul',
  intro: 'La ballena azul es el animal más grande que ha existido. Ponla con su cría a nadar por el aire de tu cuarto o tu patio: la cría toma leche, la mamá canta, sopla agua y come kril.',
  placeText: '¡Listo! Toca el piso donde quieres que aparezcan las ballenas',
  sounds: {mar: '../ra-comun/snd/submarino.mp3', canto: 'song.mp3', cria: 'calf.mp3', soplido: 'soplido.mp3', nado: '../ra-comun/snd/nado.mp3', mamar: '../ra-comun/snd/mamar.mp3'},
  steps: [{snd: 'nado', who: () => mom, spd: () => F ? F.speedNow() : 0, ws: 1.2, vol: .5}],
  usdz: 'ballena.usdz', qlimg: 'ballena-ql.jpg',
  findNear: 20,
  sizes: {'Pequeña': SMALL, 'Mediana': .2, 'Tamaño real': 1},
  sizeMsg: {'Pequeña': '🐋 Pequeña, para que quepa en la casa.', 'Mediana': '🐋 Mediana: 5 metros. ¡Y aún es pequeña!'},
  realText: '😮 ¡Tamaño real: 25 metros, más larga que 2 autobuses! Mírala en un parque o en un campo grande.',
  viewDist: 3, viewH: 1, shadowSpan: 3, groundColor: 0x2c5a6e, zoneR: 2.5,
  buttons: [{id: 'encima', label: '⬆️ Por encima'}, {id: 'mamar', label: '🍼 Mamar'}, {id: 'canto', label: '🎵 Canto'}, {id: 'soplar', label: '💨 Respira'}, {id: 'kril', label: '🦐 Kril'}, {id: 'mar', label: '🌊 Mar profundo'}],
  commands: [
    ['milk', ['mamar', 'leche', 'mama', 'bebe', 'milk', 'nurse']],
    ['sing', ['canta', 'canto', 'sing', 'song']],
    ['blow', ['sopla', 'soplar', 'respira', 'agua', 'blow', 'spout', 'breathe']],
    ['over', ['encima', 'por encima', 'arriba', 'over', 'overhead']],
    ['food', ['kril', 'krill', 'comida', 'food']],
    ['deep', ['mar', 'profundo', 'sea', 'deep']],
  ],
  help: '<b>Dile a la ballena</b> (español o inglés):<br>🐾 <b>ven</b> / come · 🧍 <b>quieta</b> / stay · 🌿 <b>libre</b> / free<br>🍼 <b>leche</b> / milk · 🎵 <b>canta</b> / sing · 💨 <b>respira</b> / breathe<br>🦐 <b>kril</b> / krill · 🌊 <b>mar profundo</b> / deep sea · ⬆️ <b>encima</b> / over<br><small>Toca 🇪🇸/🇺🇸 para cambiar el idioma que escucha. 📏 cambia el tamaño: ¡prueba el tamaño real en un parque!</small>',
  onPlace, onButton, onFreeTap, command, update,
});
ra.cfg.ready = Promise.all([ra.load('ballena.glb').then(g => { momG = g }), ra.load('ballena_cria.glb').then(g => { calfG = g })]);
ra.SND.mar.loop = true;
const H = m => m / ra.k;
// where the calf swims: beside mom (never on top). Nursing: under her side, near the back of the belly
const SIDE = new THREE.Vector3(7, -.6, -2), NURSE = new THREE.Vector3(2.6, -2.4, -6.5);

function onPlace(p, yaw) {
  mom = ra.creature(momG, {walkSpeed: 1, turn: .4, accel: .3, wander: 0, nose: 12, rad: 4});
  mom.pos.copy(p); mom.yaw = yaw; mom.home = p.clone(); ra.world.add(mom.obj); mom.set('swim'); mom.to('Nadar', 0);
  ra.setScale(SMALL); mom.yOff = H(.5);
  calf = ra.creature(calfG, {walkSpeed: 1, turn: .8, accel: .5, wander: 0, nose: 3, rad: 1.5});
  const c0 = mom.local(SIDE.x, 0, SIDE.z); calf.pos.copy(c0); calf.yaw = yaw; ra.world.add(calf.obj); calf.set('swim'); calf.to('Nadar', 0); calf.yOff = mom.yOff + 2;
  F = flyer(ra, mom, {speed: 2.2, accel: .4, turn: .45, minY: H(.2), near: 2, bank: .4, pitch: .3});
  FC = flyer(ra, calf, {speed: 3, accel: 1.2, turn: 1.2, minY: H(.15), near: .3, bank: .4});
  mom.custom = dt => { F.update(dt); if (!mom.eating) mom.to('Nadar', .8, Math.max(.5, Math.min(1.5, F.speedNow() / 2))) };
  calf.custom = dt => { const o = nursing ? NURSE : SIDE; const t = mom.local(o.x, 0, o.z); t.y = mom.yOff + 1.5 + o.y;
    FC.to(t, null, {speed: Math.max(1.5, F.speedNow() * 1.3), near: .2, face: nursing ? mom.local(o.x, 0, o.z + 10).setY(t.y) : null}); FC.update(dt);
    if (FC.speedNow() < .3 && !nursing) calf.yaw += (((mom.yaw - calf.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) * Math.min(1, dt);
    calf.to(nursing ? 'Mamar' : 'Nadar', .6) };
  S = sea(ra, {radius: H(2.4), height: H(2.6), bubbleSize: .014}); S.center(p); R = rings(ra, 0x9fe8ff);
  ra.play('mar', .55); mom.free = true;
  say('🐋 ¡La ballena azul y su cría! Es el animal más grande que ha existido, ¡más grande que los dinosaurios! Su cría nada siempre a su lado.');
}
const free = () => { busy = ra.busy = false };

// ---------- nursing: mom slows down, the calf goes beside her belly and drinks; it gets a bit chubbier ----------
function nurse() {
  if (busy) return; busy = ra.busy = true; F.to(F.pos().add(mom.fwd().multiplyScalar(6)), null, {speed: .6}); nursing = true;
  say('🍼 ¡Hora de la leche! La cría se pone junto a la barriga de su mamá…');
  later(5, () => { ra.play('cria', .8); ra.playLoop('mamar', .5); milk(); say('🍼 ¡Toma leche! La leche de ballena es espesa como la pasta de dientes, para que no se pierda en el agua.') });
  later(10, () => { milk(); say('😋 La cría toma cientos de litros de leche al día ¡y engorda unos 90 kilos por día!') });
  later(15, () => { ra.stop('mamar'); nursing = false; chub = Math.min(1.18, chub + .06); calf.obj.scale.set(chub, chub, 1 + (chub - 1) * .4); free(); ra.play('cria', .6); say('🐳 ¡Qué llenita quedó! Mira: está un poquito más gordita.') });
}
function milk() {
  let p = mom.local(NURSE.x - 1, mom.yOff + 1, NURSE.z + 1.5); try { p = ra.world.worldToLocal(snoutOf(calf, {head: 'h2', r: 4}).at()) } catch (e) {}   // the milk cloud comes out at the calf's mouth const N = 60, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) pos.set([p.x + rnd(-.5, .5), p.y + rnd(-.5, .5), p.z + rnd(-.5, .5)], i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({color: 0xffffff, size: .35 * ra.k, transparent: true, opacity: .8, depthWrite: false})); m.userData.t = 0; ra.world.add(m);
  (spray ||= []).push(m);
}
// ---------- song: low moans, sound rings spread out ----------
function sing() {
  ra.play('canto', 1); let n = 0; const ring = () => { R.emit(mom.local(0, mom.yOff + 2, 9), mom.fwd(), 1, 6, 2.5); if (++n < 5) later(.7, ring) }; ring();
  say('🎵 ¡Escucha su canto! Es el animal más ruidoso del mundo: otras ballenas lo oyen a cientos de kilómetros.');
}
// ---------- spout: blows a tall column of mist from the blowhole on top of the head ----------
let DOT = null;
function dotTex() {   // soft round droplet, so the spout looks like mist and not squares
  if (DOT) return DOT; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return DOT = new THREE.CanvasTexture(c);
}
function blow() {
  ra.play('soplido', 1); const b = mom.local(0, mom.yOff + 3.6, 6.5); const N = 420, pos = new Float32Array(N * 3), v = [];
  for (let i = 0; i < N; i++) { pos.set([b.x, b.y, b.z], i * 3); v.push(new THREE.Vector3(rnd(-.6, .6), rnd(7, 11), rnd(-.6, .6))) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({color: 0xf2f8ff, map: dotTex(), size: 1.1 * ra.k, transparent: true, opacity: .8, depthWrite: false})); m.frustumCulled = false; m.userData = {t: 0, v, b, blow: true}; ra.world.add(m); (spray ||= []).push(m);
  say('💨 ¡Fsssh! Sale a respirar por el orificio de su cabeza y sopla un chorro de 9 metros. ¡Es su "nariz"!');
}
function sprayStep(dt) {
  if (!spray) return;
  for (let i = spray.length - 1; i >= 0; i--) { const m = spray[i], u = m.userData; u.t += dt; const a = m.geometry.attributes.position.array;
    if (u.blow) { for (let j = 0; j < u.v.length; j++) { const k = Math.min(u.t * rnd(.6, 1.2), 1.3); const vv = u.v[j]; a[j * 3] = u.b.x + vv.x * k * (1 + u.t); a[j * 3 + 1] = u.b.y + vv.y * k - 3 * k * k; a[j * 3 + 2] = u.b.z + vv.z * k * (1 + u.t) } m.material.opacity = .75 * Math.max(0, 1 - u.t / 2.6) }
    else { for (let j = 0; j < a.length; j += 3) { a[j] += rnd(-.3, .3) * dt; a[j + 1] += .4 * dt } m.material.opacity = .8 * Math.max(0, 1 - u.t / 3) }
    m.geometry.attributes.position.needsUpdate = true; if (u.t > 3) { ra.world.remove(m); spray.splice(i, 1) } }
}
// ---------- krill: lunge through a pink cloud with the mouth wide open ----------
function eatKrill() {
  if (busy) return; busy = ra.busy = true;
  const c = mom.local(0, mom.yOff + 2, 32); const N = 900, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const v = new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(Math.cbrt(Math.random()) * 6); pos.set([c.x + v.x, c.y + v.y * .6, c.z + v.z], i * 3) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  krill = new THREE.Points(g, new THREE.PointsMaterial({color: 0xff8a7a, size: .25 * ra.k, transparent: true, opacity: .9, depthWrite: false})); krill.frustumCulled = false; ra.world.add(krill);
  say('🦐 ¡Kril! Son camaroncitos de 5 cm. La ballena azul come ¡unas 4 toneladas al día!');
  F.to(c.clone().addScaledVector(mom.fwd(), -14).setY(mom.yOff), () => { mom.eating = true; mom.to('Comer', .5);
    say('😮 ¡Traga muchísima agua con kril! Su garganta se infla como un globo de agua, luego cuela el agua por sus barbas y se queda con el kril.');
    F.to(c.clone().addScaledVector(mom.fwd(), 14).setY(mom.yOff), () => { mom.eating = false; if (krill) { ra.world.remove(krill); krill = null } free(); say('😋 ¡Ñam! No tiene dientes: tiene barbas, como un cepillo gigante.') }, {speed: 2.5}) }, {speed: 2.5});
}
function krillStep(dt) {
  if (!krill || !mom.eating) return; const a = krill.geometry.attributes.position.array, m = mom.local(0, mom.yOff + 2, 11);
  for (let i = 0; i < a.length; i += 3) { const dx = m.x - a[i], dy = m.y - a[i + 1], dz = m.z - a[i + 2], d = Math.hypot(dx, dy, dz); if (d < 8) { const k = Math.min(1, dt * 3); a[i] += dx * k; a[i + 1] += dy * k; a[i + 2] += dz * k; if (d < 1.5) a[i + 1] = -999 } }
  krill.geometry.attributes.position.needsUpdate = true;
}
function deepSea() { deep = S.deep(!deep); ra.sun.intensity = deep ? 1.2 : 2.2; say(deep ? '🌊 ¡Al mar profundo! Bajan a comer kril a más de 100 metros.' : '☀️ Cerca de la superficie, donde sale a respirar.') }

function onFreeTap(p) { if (mom && !busy) { const l = mom.obj.worldToLocal(ra.world.localToWorld(p.clone())); if (Math.hypot(l.x, l.z) < 12) say('🐋 Su corazón es del tamaño de un carrito chocón… ¡y su lengua pesa como un elefante!') } }
function update(dt) {
  for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f() }
  if (!mom) return; S.update(dt); R.update(dt); sprayStep(dt); krillStep(dt);
  if (busy || !mom.free || F.moving()) return;
  F.to(F.randomPoint(.4, .9, 2.2), null, {speed: rnd(1.8, 2.4)});   // keeps cruising around with the calf at her side
}
// ---------- real size, swimming right over the child's head ----------
function overhead() {
  if (busy) { say('🐋 Espera, está ocupada…'); return }
  busy = ra.busy = true; if (ra.k < .99) ra.setScale(1);
  say('⬆️ ¡Mira hacia arriba! La ballena azul de tamaño real va a pasar por encima de ti: 25 metros, ¡más larga que 2 autobuses!');
  passOver(ra, mom, F, {h: 4, far: 40, speed: 2.6, done: () => { free(); F.to(F.pos(), null, {speed: .5}) } });
      if (calf) { const c0 = mom.local(SIDE.x, 0, SIDE.z); calf.pos.copy(c0); calf.yOff = mom.yOff + 1.5 + SIDE.y; calf.yaw = mom.yaw }
}
function onButton(id) {
  if (id === 'encima') return overhead();
  if (id === 'mar') return deepSea(); if (id === 'canto') return sing(); if (id === 'soplar') return blow();
  if (busy) { say('🐋 Espera, está ocupada…'); return }
  if (id === 'mamar') nurse(); else if (id === 'kril') eatKrill();
}
function command(c) {
  if (c === 'deep') return deepSea(); if (c === 'sing' || c === 'speak') return sing(); if (c === 'blow') return blow(); if (c === 'over') return overhead();
  if (busy && c !== 'stay') { say('🐋 ¡Está ocupada! Espera un momento.'); return }
  switch (c) {
    case 'come': { busy = ra.busy = true; const cp = ra.camFloorPos(); const d = mom.pos.clone().sub(cp).setY(0).normalize(); const t = cp.clone().addScaledVector(d, H(2.2)); t.y = mom.yOff;
      F.to(t, () => free(), {speed: 2.4}); say('🐾 ¡Vienen nadando hacia ti, mamá y cría juntas!'); break }
    case 'stay': mom.free = false; F.to(F.pos(), null, {speed: .5}); say('🧍 Se quedan nadando despacito. ¡Camina a su alrededor!'); break;
    case 'free': mom.free = true; say('🌿 ¡Libres! Nadarán por todo el lugar.'); break;
    case 'milk': nurse(); break;
    case 'food': case 'eat': eatKrill(); break;
  }
}
