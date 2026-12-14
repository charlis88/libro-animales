// Pez vela en realidad aumentada: uno de los peces más rápidos del mundo nada por el aire de tu cuarto como en el mar.
// Levanta su vela enorme, nada a toda velocidad y caza sardinas: las rodea con la vela alzada y las golpea con su pico.
import {RA, THREE, rnd} from '../ra-comun/core.js?v=1797279531';
import {flyer} from '../ra-comun/vuelo.js?v=1797279531';
import {sea, school} from '../ra-comun/mar.js?v=1797279531';

let fish = null, fishG = null, sardG = null, busy = false, F = null, S = null, ball = null, deep = false, glow = 0, mats = [], sail = 0;
const say = t => ra.msg(t);
const SMALL = .5;
const timers = []; const later = (s, fn) => timers.push({t: s, fn});

const ra = new RA({
  emoji: '🐟', title: 'Pez vela', theName: 'al pez vela',
  intro: 'Convierte tu cuarto o tu patio en el mar: el pez vela, uno de los peces más rápidos del mundo, nada por el aire. Mira cómo levanta su vela, cómo corre y cómo caza sardinas.',
  placeText: '¡Listo! Toca el piso donde quieres que aparezca el pez vela',
  sounds: {mar: '../ra-comun/snd/submarino.mp3', chorro: 'splash.mp3', nado: '../ra-comun/snd/nado.mp3'},
  steps: [{snd: 'nado', who: () => fish, spd: () => F ? F.speedNow() : 0, ws: .8, vol: .5}],
  usdz: 'pez_vela.usdz', qlimg: 'pez_vela-ql.jpg',
  sizes: {'Mediano': SMALL, 'Tamaño real': 1},
  sizeMsg: {'Mediano': '🐟 Mediano, para que quepa en la casa.'},
  realText: '😮 ¡Tamaño real: 3 metros, con todo y pico! Mejor míralo en el patio.',
  viewDist: 2.5, viewH: 1, shadowSpan: 1, groundColor: 0x2c5a6e, zoneR: 2.2,
  buttons: [{id: 'vela', label: '⛵ Vela'}, {id: 'rapido', label: '⚡ Velocidad'}, {id: 'sardinas', label: '🐟 Sardinas'}, {id: 'mar', label: '🌊 Mar profundo'}],
  commands: [
    ['sail', ['vela', 'aleta', 'sail', 'fin']],
    ['run', ['rapido', 'rápido', 'corre', 'velocidad', 'fast', 'speed']],
    ['food', ['sardinas', 'peces', 'caza', 'comida', 'sardines', 'hunt', 'food']],
    ['deep', ['mar', 'profundo', 'sea', 'deep']],
  ],
  help: '<b>Dile al pez vela</b> (español o inglés):<br>🐾 <b>ven</b> / come · 🧍 <b>quieto</b> / stay · 🌿 <b>libre</b> / free<br>⛵ <b>vela</b> / sail · ⚡ <b>rápido</b> / fast · 🐟 <b>sardinas</b> / sardines<br>🌊 <b>mar profundo</b> / deep sea<br><small>Toca 🇪🇸/🇺🇸 para cambiar el idioma que escucha. 📏 cambia el tamaño. Necesita espacio: mejor en una sala grande o en el patio.</small>',
  onPlace, onButton, onFreeTap, command, update,
});
ra.cfg.ready = Promise.all([ra.load('pez_vela.glb').then(g => { fishG = g }), ra.load('pez.glb').then(g => { sardG = g })]);
ra.SND.mar.loop = true;
const H = m => m / ra.k;
const swimClip = () => fish.to(fish.clip || (sail ? 'NadarVela' : (F.speedNow() > 2.5 ? 'Rapido' : 'Nadar')), .4, F.speedNow() > 2.5 ? 1 : Math.max(.6, Math.min(1.5, F.speedNow() / 1.2)));

function onPlace(p, yaw) {
  fish = ra.creature(fishG, {walkSpeed: 1, turn: 1, accel: .5, wander: 0, nose: 1.5, rad: .6});
  fish.pos.copy(p); fish.yaw = yaw; fish.home = p.clone(); ra.world.add(fish.obj); fish.set('swim'); fish.to('Nadar', 0);
  fish.obj.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissive = new THREE.Color(0x2a3cff); o.material.emissiveIntensity = 0; mats.push(o.material) } });
  ra.setScale(SMALL); fish.yOff = H(.55);
  F = flyer(ra, fish, {speed: 1.4, accel: 1.2, turn: 1.6, minY: H(.2), near: .4, bank: .6, pitch: .4});
  fish.custom = dt => { F.update(dt); swimClip() };
  S = sea(ra, {radius: H(2), height: H(2.4), bubbleSize: .014}); S.center(p);
  ra.play('mar', .55); fish.free = true;
  say('🐟 ¡Un pez vela! Su aleta de la espalda es tan grande que parece la vela de un barco. Y su pico largo es como una espada.');
}
const free = () => { busy = ra.busy = false; fish.clip = null };

function raiseSail() {
  if (busy) return; busy = ra.busy = true; fish.clip = 'Vela'; fish.to('Vela', .3); fish.acts.Vela.reset();
  say('⛵ ¡Levanta la vela! La usa para parecer más grande y asustar a otros peces. Para nadar rápido la dobla y la guarda en una ranura de su espalda.');
  later(3, () => free());
}
function sprint() {
  if (busy) return; busy = ra.busy = true; ra.play('chorro', .5);
  const pts = []; for (let i = 0; i < 4; i++) pts.push(F.randomPoint(.4, 1, 2.2));
  say('⚡ ¡A toda velocidad! El pez vela es uno de los peces más rápidos del mundo: ¡puede nadar a más de 100 km por hora en un arranque!');
  const go = i => i >= pts.length ? (free(), say('🐟 ¡Uf! Para ir tan rápido su cuerpo es como un torpedo, y su cola tiene forma de media luna.')) : F.to(pts[i], () => go(i + 1), {speed: 7});
  go(0);
}
// ---------- sardines: a tight bait ball; he circles it with the sail up, then slashes with his bill ----------
function sardines() {
  if (busy) return; busy = ra.busy = true;
  const cp = ra.camFloorPos(); const c = fish.pos.clone().lerp(cp, .35); c.y = H(1); ball = school(ra, sardG, 18, .2);
  ball.list.forEach(g => g.traverse(o => { if (o.isMesh) { const m = o.material.clone(); m.color.setHex(0xb8d2ee); m.metalness = .7; m.roughness = .25; o.material = m } }));   // silvery sardines
  ball.list.forEach(g => { g.userData.r = rnd(.08, .3); g.userData.h = rnd(-.15, .15); g.userData.sp = rnd(1.4, 2) * (Math.random() < .8 ? 1 : -1) }); ball.show(() => c);
  say('🐟 ¡Un cardumen de sardinas! Se juntan en una bola apretada para protegerse.');
  let pass = 0;
  const circle = () => { sail = 1; glow = 1; fish.clip = 'NadarVela'; const pts = []; const a0 = Math.atan2(fish.pos.x - c.x, fish.pos.z - c.z);
    for (let i = 1; i <= 6; i++) { const a = a0 + i * Math.PI / 3; pts.push(new THREE.Vector3(c.x + Math.sin(a) * 2.2, c.y + rnd(-.2, .2), c.z + Math.cos(a) * 2.2)) }
    const go = i => i >= pts.length ? dash() : F.to(pts[i], () => go(i + 1), {speed: 2.2}); go(0) };
  const dash = () => {
    const d = c.clone().sub(F.pos()).normalize(); fish.clip = 'Golpe'; fish.acts.Golpe.reset(); ra.play('chorro', .5);
    F.to(c.clone().addScaledVector(d, 2.5), () => { pass++; fish.clip = 'NadarVela';
      if (pass < 3) later(.3, circle); else { sail = 0; glow = 0; fish.clip = null; later(2, () => { ball.remove(); ball = null; free(); say('😋 ¡Se dio un festín! Los peces vela cazan en grupo: se turnan para atacar el cardumen.') }) } }, {speed: 5});
    later(.5, () => { const n = Math.min(2, ball.list.length - 4); for (let i = 0; i < n; i++) { const g = ball.list.pop(); g.userData.stun = 1 + i * .3; stunned.push(g) } });
    if (pass === 0) say('⚡ ¡Ataca! Mueve su pico de lado a lado como una espada y deja mareadas a algunas sardinas. Mira cómo cambia de color: ¡se pone azul brillante con rayas!');
    if (pass === 1) say('🐟 Luego regresa a comerse las sardinas mareadas.');
  };
  F.to(c.clone().add(new THREE.Vector3(2.2, 0, 0)), circle, {speed: 2.5});
}
const stunned = [];
function stunStep(dt) {
  for (let i = stunned.length - 1; i >= 0; i--) { const g = stunned[i], u = g.userData; u.stun -= dt; g.rotation.z += dt * 6; g.position.y -= dt * .25;
    if (u.stun < 0 && F.pos().distanceTo(g.position) < 1.2) { ra.world.remove(g); stunned.splice(i, 1) } else if (u.stun < -4) { ra.world.remove(g); stunned.splice(i, 1) } }
}
function deepSea() { deep = S.deep(!deep); ra.sun.intensity = deep ? 1.2 : 2.2; say(deep ? '🌊 ¡Mar adentro! Vive en mares cálidos, lejos de la costa.' : '☀️ Cerca de la superficie: a veces salta fuera del agua.') }

function onFreeTap(p) { if (fish && !busy) { const l = fish.obj.worldToLocal(ra.world.localToWorld(p.clone())); if (Math.hypot(l.x, l.z) < 1.5) raiseSail() } }
function update(dt) {
  for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f() }
  if (!fish) return; S.update(dt); if (ball) ball.update(dt); stunStep(dt);
  const gi = glow ? .35 + .25 * Math.sin(performance.now() / 150) : 0; for (const m of mats) m.emissiveIntensity += (gi - m.emissiveIntensity) * Math.min(1, dt * 4);
  if (busy || !fish.free || F.moving()) return;
  F.to(F.randomPoint(.4, 1.1, 2), null, {speed: rnd(1.2, 1.8)});
}
function onButton(id) {
  if (id === 'mar') return deepSea();
  if (busy) { say('🐟 Espera, está ocupado…'); return }
  if (id === 'vela') raiseSail(); else if (id === 'rapido') sprint(); else if (id === 'sardinas') sardines();
}
function command(c) {
  if (c === 'deep') return deepSea();
  if (busy && c !== 'stay') { say('🐟 ¡Está ocupado! Espera un momento.'); return }
  switch (c) {
    case 'come': { busy = ra.busy = true; const cp = ra.camFloorPos(); const d = fish.pos.clone().sub(cp).setY(0).normalize(); const t = cp.clone().addScaledVector(d, H(1.3)); t.y = H(.9);
      F.to(t, () => { free(); fish.free = false }, {speed: 2, face: cp.clone().setY(t.y)}); say('🐾 ¡Viene hacia ti! Mira sus ojos grandes y su pico largo.'); break }
    case 'stay': fish.free = false; F.to(F.pos(), null, {speed: .3}); say('🧍 Se queda nadando en su lugar. ¡Camina a su alrededor!'); break;
    case 'free': fish.free = true; say('🌿 ¡Libre! Nadará por todo el lugar.'); break;
    case 'sail': raiseSail(); break;
    case 'run': case 'jump': sprint(); break;
    case 'food': case 'eat': sardines(); break;
  }
}
