// Tiburón ballena en realidad aumentada: el pez más grande del mundo nada por el aire de tu cuarto
// como si fuera el mar (burbujas, rayos de luz). Come plancton con la boca abierta, lo acompañan pececitos
// y nada a tu lado sin peligro: es un gigante tranquilo.
import {RA, THREE, rnd} from '../ra-comun/core.js?v=1797282721';
import {flyer, passOver} from '../ra-comun/vuelo.js?v=1797282721';
import {sea, school} from '../ra-comun/mar.js?v=1797282721';

let shark = null, sharkG = null, fishG = null, busy = false, F = null, S = null, fish = null, plank = null, deep = false;
const say = t => ra.msg(t);
const SMALL = .15;
const timers = []; const later = (s, fn) => timers.push({t: s, fn});

const ra = new RA({
  emoji: '🦈', title: 'Tiburón ballena', theName: 'al tiburón ballena',
  intro: 'Convierte tu cuarto o tu patio en el mar: el tiburón ballena, el pez más grande del mundo, nada por el aire entre burbujas. Dale plancton, mira a los pececitos que lo acompañan y déjalo nadar a tu lado.',
  placeText: '¡Listo! Toca el piso donde quieres que aparezca el tiburón ballena',
  sounds: {mar: '../ra-comun/snd/submarino.mp3', nado: '../ra-comun/snd/nado.mp3'},
  steps: [{snd: 'nado', who: () => shark, spd: () => F ? F.speedNow() : 0, ws: .8, vol: .45}],
  usdz: 'tiburon.usdz', qlimg: 'tiburon-ql.jpg',
  findNear: 10,
  sizes: {'Pequeño': SMALL, 'Mediano': .4, 'Tamaño real': 1},
  sizeMsg: {'Pequeño': '🦈 Pequeño, para que quepa en la casa.', 'Mediano': '🦈 Mediano: casi 5 metros.'},
  realText: '😮 ¡Tamaño real: 12 metros, como un autobús! Mejor míralo en el patio o en un parque.',
  viewDist: 3, viewH: 1, shadowSpan: 2, groundColor: 0x2c5a6e, zoneR: 2.5,
  buttons: [{id: 'encima', label: '⬆️ Por encima'}, {id: 'plancton', label: '🦐 Plancton'}, {id: 'peces', label: '🐟 Pececitos'}, {id: 'contigo', label: '🤿 A tu lado'}, {id: 'mar', label: '🌊 Mar profundo'}],
  commands: [
    ['over', ['encima', 'por encima', 'arriba', 'over', 'overhead']],
    ['food', ['plancton', 'comida', 'come', 'plankton', 'food']],
    ['fish', ['peces', 'pececitos', 'remoras', 'rémoras', 'fish']],
    ['beside', ['lado', 'conmigo', 'contigo', 'beside', 'with me']],
    ['deep', ['mar', 'profundo', 'sea', 'deep']],
  ],
  help: '<b>Dile al tiburón ballena</b> (español o inglés):<br>🐾 <b>ven</b> / come · 🧍 <b>quieto</b> / stay · 🌿 <b>libre</b> / free<br>🦐 <b>plancton</b> / plankton · 🐟 <b>peces</b> / fish · 🤿 <b>a mi lado</b> / beside<br>🌊 <b>mar profundo</b> / deep sea · ⬆️ <b>encima</b> / over<br><small>Toca 🇪🇸/🇺🇸 para cambiar el idioma que escucha. 📏 cambia el tamaño: ¡prueba el tamaño real en el patio!</small>',
  onPlace, onButton, onFreeTap, command, update,
});
ra.cfg.ready = Promise.all([ra.load('tiburon.glb').then(g => { sharkG = g }), ra.load('pez.glb').then(g => { fishG = g })]);
ra.SND.mar.loop = true;
const H = m => m / ra.k;

function onPlace(p, yaw) {
  shark = ra.creature(sharkG, {walkSpeed: .5, turn: .6, accel: .3, wander: 0, nose: 6, rad: 2});
  shark.pos.copy(p); shark.yaw = yaw; shark.home = p.clone(); ra.world.add(shark.obj); shark.set('swim'); shark.to('Nadar', 0);
  ra.setScale(SMALL); shark.yOff = H(.45);
  F = flyer(ra, shark, {speed: 1.4, accel: .5, turn: .7, minY: H(.15), near: 1, bank: .5, pitch: .4});
  shark.custom = dt => { F.update(dt); if (!shark.eating) shark.to('Nadar', .6, Math.max(.6, Math.min(1.6, F.speedNow() / 1.2))) };
  S = sea(ra, {radius: H(2.2), height: H(2.4), bubbleSize: .014}); S.center(p);
  fish = school(ra, fishG, 6, 1.2);
  ra.play('mar', .55); shark.free = true;
  say('🦈 ¡Un tiburón ballena! Es el pez más grande del mundo, pero es tranquilo y no ataca a las personas. Come cosas diminutas: ¡plancton!');
}
const free = () => { busy = ra.busy = false };
const mouth = () => shark.local(0, shark.yOff + 1.6, 5.8);

// ---------- plankton: a cloud of tiny shrimp-like specks; he swims through it with the mouth wide open ----------
function makePlankton(c) {
  const N = 700, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const v = new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(Math.cbrt(Math.random()) * 2.6); pos.set([c.x + v.x, c.y + v.y * .7, c.z + v.z], i * 3) }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({color: 0xcfe9b0, size: .12 * ra.k, transparent: true, opacity: .85, depthWrite: false})); pts.frustumCulled = false;
  pts.userData = {alive: new Uint8Array(N).fill(1), left: N}; return pts;
}
function plankton() {
  if (busy) return; busy = ra.busy = true;
  const cp = ra.camFloorPos(); const side = new THREE.Vector3(-(cp.z - shark.pos.z), 0, cp.x - shark.pos.x).normalize();
  const c = shark.pos.clone().lerp(cp, .45).addScaledVector(side, 4); c.y = shark.yOff + 1.6; plank = makePlankton(c); ra.world.add(plank);
  say('🦐 ¡Una nube de plancton! Son animalitos y plantitas tan pequeños que casi no se ven.');
  const away = c.clone().sub(shark.pos).setY(0).normalize();
  F.to(c.clone().addScaledVector(away, -9).setY(shark.yOff), () => {
    shark.eating = true; shark.to('Comer', .5); say('😮 ¡Abre su bocota de más de un metro y traga agua con plancton! Luego la cuela por sus agallas, como un colador.');
    F.to(c.clone().addScaledVector(away, 7).setY(shark.yOff), () => { shark.eating = false; free(); say('😋 ¡Ñam! Un tiburón ballena puede filtrar el agua de una piscina en una hora. ¡No tiene dientes para morder!') }, {speed: 1});
  }, {speed: 1.6});
}
function plankStep(dt) {
  if (!plank) return; const u = plank.userData, a = plank.geometry.attributes.position.array, m = mouth();
  for (let i = 0; i < a.length / 3; i++) { if (!u.alive[i]) continue; const o = i * 3; a[o] += Math.sin(i + performance.now() / 900) * .002;
    if (shark.eating) { const dx = m.x - a[o], dy = m.y - a[o + 1], dz = m.z - a[o + 2], d = Math.hypot(dx, dy, dz);
      if (d < 3.5) { const k = Math.min(1, dt * 4); a[o] += dx * k; a[o + 1] += dy * k; a[o + 2] += dz * k; if (d < .5) { u.alive[i] = 0; a[o + 1] = -999; u.left-- } } } }
  plank.geometry.attributes.position.needsUpdate = true;
  if (u.left < 40 && !shark.eating) { ra.world.remove(plank); plank = null }
}
// ---------- little fish (remoras / pilot fish) swimming along under him ----------
function fishBtn() {
  if (fish.on) { fish.remove(); fish = school(ra, fishG, 6, 1.2); say('🐟 Los pececitos se fueron a buscar comida.'); return }
  fish.show(() => shark.local(0, shark.yOff - .4, 1.5)); fish.hide(() => shark.local(0, shark.yOff - .3, 2.5));
  say('🐟 ¡Pececitos acompañantes! Nadan pegaditos debajo de él: así están protegidos y se comen las sobras. ¡Al tiburón no le molesta!');
}
// ---------- swims slowly past you, at your side ----------
function beside() {
  if (busy) return; busy = ra.busy = true; const cp = ra.camFloorPos(); const dir = shark.pos.clone().sub(cp).setY(0).normalize(); const side = new THREE.Vector3(-dir.z, 0, dir.x);
  const a = cp.clone().addScaledVector(side, -H(4)).addScaledVector(dir, H(1.4)), b = cp.clone().addScaledVector(side, H(4)).addScaledVector(dir, H(1.4)); a.y = b.y = H(.35);
  say('🤿 ¡Viene a nadar a tu lado! Los buzos pueden nadar junto a él. Mira sus manchas blancas: cada tiburón ballena tiene un dibujo diferente, ¡como tus huellas!');
  F.to(a, () => F.to(b, () => free(), {speed: .9}), {speed: 1.6});
}
function deepSea() { deep = S.deep(!deep); ra.sun.intensity = deep ? 1.2 : 2.2; say(deep ? '🌊 ¡Al mar profundo! Puede bajar a más de 1,000 metros, donde todo es oscuro y frío.' : '☀️ De vuelta cerca de la superficie: allí hay más plancton.') }

function onFreeTap(p) { if (shark && !busy) { const l = shark.obj.worldToLocal(ra.world.localToWorld(p.clone())); if (Math.hypot(l.x, l.z) < 6) say('🦈 Su piel es durísima: ¡tiene 10 centímetros de grueso! Es la piel más gruesa de todos los animales.') } }
function update(dt) {
  for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f() }
  if (!shark) return; S.update(dt); fish.update(dt); plankStep(dt);
  if (busy || !shark.free || F.moving()) return;
  F.to(F.randomPoint(.35, .9, 2.2), null, {speed: rnd(1, 1.5)});   // sharks never stop: he keeps cruising around the play zone
}
// ---------- real size, swimming right over the child's head ----------
function overhead() {
  if (busy) { say('🐋 Espera, está ocupada…'); return }
  busy = ra.busy = true; if (ra.k < .99) ra.setScale(1);
  say('⬆️ ¡Mira hacia arriba! El tiburón ballena de tamaño real va a pasar por encima de ti: ¡12 metros, como un autobús!');
  passOver(ra, shark, F, {h: 3, far: 25, speed: 2.0, done: () => { free(); F.to(F.pos(), null, {speed: .5}) } });
}
function onButton(id) {
  if (id === 'encima') return overhead();
  if (id === 'mar') return deepSea(); if (id === 'peces') return fishBtn();
  if (busy) { say('🦈 Espera, está ocupado…'); return }
  if (id === 'plancton') plankton(); else if (id === 'contigo') beside();
}
function command(c) {
  if (c === 'over') return overhead();
  if (c === 'deep') return deepSea(); if (c === 'fish') return fishBtn();
  if (busy && c !== 'stay') { say('🦈 ¡Está ocupado! Espera un momento.'); return }
  switch (c) {
    case 'come': case 'beside': beside(); break;
    case 'stay': shark.free = false; F.to(F.pos(), null, {speed: .3}); say('🧍 Se queda nadando despacito en su lugar. ¡Camina a su alrededor!'); break;
    case 'free': shark.free = true; say('🌿 ¡Libre! Nadará por todo el lugar.'); break;
    case 'food': case 'eat': plankton(); break;
  }
}
