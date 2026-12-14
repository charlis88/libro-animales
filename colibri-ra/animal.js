// Zunzuncito (colibrí abeja) en realidad aumentada: el pájaro más pequeño del mundo.
// Vuela quieto en el aire, toma néctar de la flor que pones, vuela hacia atrás y se posa en su nido diminuto.
import {RA, THREE, rnd} from '../ra-comun/core.js?v=1797282721';
import {palmMode} from '../ra-comun/palma.js';
import {flyer} from '../ra-comun/vuelo.js?v=1797282721';

let bird = null, birdG = null, florG = null, nestG = null, flower = null, nest = null, busy = false, F = null, nextHop = 3, sips = 0;
const say = t => ra.msg(t);
const BIG = 4, BEAK = new THREE.Vector3(0, .033, .0225);

const ra = new RA({
  emoji: '🐦', title: 'Zunzuncito', theName: 'al zunzuncito',
  intro: 'Pon en tu cuarto al pájaro más pequeño del mundo: el zunzuncito o colibrí abeja de Cuba. Dale una flor para que tome néctar, míralo volar hacia atrás y hazle un nido.',
  placeText: '¡Listo! Toca el piso o la mesa donde quieres que aparezca el colibrí',
  sounds: {hum: 'zumbido.mp3', chip: 'chip.mp3'},
  usdz: 'colibri.usdz', qlimg: 'colibri-ql.jpg',
  sizes: {'Grande': BIG, 'Tamaño real': 1, 'Gigante': 12},
  sizeMsg: {'Grande': '🔍 Grande, para verlo bien.', 'Gigante': '😮 ¡Gigante! Mira su cuello rojo brillante.'},
  realText: '🐦 Este es su tamaño real: ¡mide 5 o 6 cm y pesa menos que una moneda!',
  viewDist: .45, viewH: .3, shadowSpan: .1, groundColor: 0x6e7f55, zoneR: .5,
  buttons: [{id: 'mano', label: '🖐️ A tu mano'}, {id: 'flor', label: '🌺 Flor'}, {id: 'atras', label: '⏪ Hacia atrás'}, {id: 'nido', label: '🪺 Nido'}, {id: 'sonido', label: '🔊 Sonido'}],
  commands: [
    ['food', ['flor', 'nectar', 'néctar', 'comida', 'flower', 'food', 'drink']],
    ['back', ['atras', 'atrás', 'reversa', 'back', 'backwards']],
    ['nest', ['nido', 'huevos', 'nest', 'eggs']],
  ],
  help: '<b>Dile al colibrí</b> (español o inglés):<br>🐾 <b>ven</b> / come · 🧍 <b>quieto</b> / stay · 🌿 <b>libre</b> / free<br>🌺 <b>flor</b> / flower · ⏪ <b>atrás</b> / back · 🪺 <b>nido</b> / nest<br>🔊 <b>habla</b> / speak<br><small>Toca 🇪🇸/🇺🇸 para cambiar el idioma que escucha. Con 🌺 y 🪺 eliges el lugar: toca el botón y luego el piso o la mesa. 📏 cambia el tamaño: ¡prueba el tamaño real!</small>',
  onPlace, onButton, onTap, onFreeTap, command, update,
});
const P = palmMode(ra, {who: () => bird, K: 1.2, fly: true, reach: 3, onClip: 'Posado', jumpClip: 'Volar', jumpTs: 3, onJump: () => ra.play('hum', .3), onLand: () => ra.stop('hum'), onOff: () => { bird.set('fly'); F.vel.set(0, 0, 0); F.tgt = null; ra.play('hum', .25) }, onStop: () => { bird.set('fly'); F.vel.set(0, 0, 0); F.tgt = null },
  txt: {start: '🖐️ Pon tu mano abierta, con la palma hacia arriba. Cuando veas lucecitas en tus dedos, quédate quieto… ¡el colibrí viene volando!', seen: '✨ ¡Ya veo tu mano! Déjala abierta y quieta un momento…', jump: '🐦 ¡Viene volando a tu mano!', on: '🐦 ¡Se posó en tu mano! Pesa menos que una moneda. Si quitas la mano, se va volando.', off: '👋 Quitaste la mano y se bajó. Pon tu mano abierta otra vez cuando quieras.', fail: '😕 Tu teléfono no pudo activar la cámara para ver tu mano.', stop: '🖐️ Listo, se terminó el juego de la mano.', far: '🖐️ Acerca tu mano un poco más.'}});   // 🖐️ the animal jumps onto the child's open hand
ra.cfg.ready = Promise.all([ra.load('colibri.glb').then(g => { birdG = g }), ra.load('flor.glb').then(g => { florG = g }), ra.load('nido.glb').then(g => { nestG = g })]);
ra.SND.hum.loop = true;

const H = m => m / ra.k;
const timers = []; const later = (s, fn) => timers.push({t: s, fn});   // room metres -> local height; timers run on the animation clock
function onPlace(p, yaw) {
  bird = ra.creature(birdG, {walkSpeed: .1, walk: 'Quieta', turn: 3, accel: 1, wander: 0, nose: .02, rad: .03, ds: .1});
  bird.pos.copy(p); bird.yaw = yaw; bird.home = p.clone(); ra.world.add(bird.obj); bird.set('fly'); bird.to('Quieta', 0, 3);
  ra.setScale(BIG); bird.yOff = H(.9); bird.free = true;
  F = flyer(ra, bird, {speed: .35, accel: 4, turn: 6, minY: .005, near: .004});
  bird.custom = dt => { if (bird.riding) return; F.update(dt); if (bird.state === 'fly') { const s = F.speedNow(); bird.to(s > .12 ? 'Volar' : 'Quieta', .25, 3) } };
  ra.play('hum', .25);
  say('🐦 ¡Un zunzuncito! Es el pájaro más pequeño del mundo. Sus alas baten ¡80 veces por segundo! Por eso suenan como una abeja.');
}
const free = () => { busy = ra.busy = false; nextHop = rnd(2, 4) };
const camLook = () => { const c = ra.camFloorPos(); c.y = bird.yOff; return c };

// ---------- flower: hovers in front of the blossom, beak inside, drinks; backs out and comes again ----------
function blossom() { const q = new THREE.Vector3(0, .145, .035).applyAxisAngle(new THREE.Vector3(0, 1, 0), flower.rotation.y); return flower.position.clone().add(q) }
function flowerAt(p) {
  if (busy) return; if (flower) ra.world.remove(flower);
  flower = ra.prop(florG); flower.position.copy(p); const c = ra.camFloorPos(); flower.rotation.y = Math.atan2(c.x - p.x, c.z - p.z) + rnd(-1.4, -.9) * (Math.random() < .5 ? 1 : -1);
  ra.world.add(flower); busy = ra.busy = true; sips = 0;
  say('🌺 ¡Una flor! El colibrí la vio enseguida: le encantan las flores rojas.'); visit();
}
function visit() {
  const b = blossom(), out = new THREE.Vector3(Math.sin(flower.rotation.y), 0, Math.cos(flower.rotation.y));
  const yaw = flower.rotation.y + Math.PI, f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const at = b.clone().addScaledVector(f, -BEAK.z - .002); at.y = b.y - BEAK.y;
  const front = at.clone().addScaledVector(out, .05);
  F.to(front, () => { F.to(at, () => {
    bird.set('drink'); bird.to('Beber', .2, 2.5); bird.yaw = yaw;
    say(sips === 0 ? '👅 Mete el pico en la flor y lame el néctar con su lengua larguísima, ¡como un popote!' : '😋 ¡Otro sorbito! Come cada 10 o 15 minutos: gasta muchísima energía.');
    later(3.5, () => { bird.set('fly'); sips++;
      F.to(front, () => {
        if (sips < 3) { later(.6, visit) } else { ra.play('chip', .6); free(); say('⏪ ¿Viste? Salió de la flor volando hacia atrás. ¡Los colibríes son los únicos pájaros que pueden hacerlo!') }
      }, {speed: .08, face: b});
    });
  }, {speed: .06, face: b, near: .002}) }, {speed: .3, face: b});
}
// ---------- backwards flight show ----------
function backwards() {
  if (busy) return; busy = ra.busy = true; const c = camLook(); const away = bird.pos.clone().sub(ra.camFloorPos()).setY(0).normalize();
  const p0 = F.pos(); say('⏪ ¡Mira! Vuela hacia atrás, hacia arriba, hacia abajo… y se queda quieto en el aire como un helicóptero.');
  F.to(p0.clone().addScaledVector(away, .08), () => F.to(p0.clone().add(new THREE.Vector3(0, .05, 0)), () => F.to(p0.clone().addScaledVector(away, -.06), () => F.to(p0, () => { ra.play('chip', .5); free() }, {speed: .1, face: c}), {speed: .12, face: c}), {speed: .1, face: c}), {speed: .1, face: c});
}
// ---------- nest: a tiny cup of moss and spider silk with two eggs the size of coffee beans ----------
function makeNest() {   // real 3D nest of plant down, moss, lichen and spider silk on a twig, with two eggs the size of coffee beans
  const g = new THREE.Group(); g.add(ra.prop(nestG));
  const egg = new THREE.MeshStandardMaterial({color: 0xfbf8ef, roughness: .45});
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.0034, 14, 10), egg); e.scale.set(1, 1, 1.35); e.position.set(.003 + s * .0035, .031, s * .001); e.rotation.y = s * .4; e.castShadow = true; g.add(e) }
  return g;
}
function nestAt(p) {
  if (busy) return; if (nest) ra.world.remove(nest); nest = makeNest(); nest.position.copy(p); ra.world.add(nest); busy = ra.busy = true;
  say('🪺 ¡Su nido! Es como una tacita del tamaño de una moneda, hecho de musgo y telaraña. Los huevos son como granos de café.');
  const above = p.clone(); above.y = .085; F.to(above, () => F.to(p.clone().add(new THREE.Vector3(.003, .031, 0)), () => {
    bird.set('sit'); bird.to('Posado', .4); ra.stop('hum'); ra.play('chip', .5);
    say('🐣 La mamá se sienta a calentar sus 2 huevitos. Los pichones nacen en unos 21 días.');
    later(7, () => { ra.play('hum', .25); bird.set('fly'); F.to(above, () => { free(); say('🐦 ¡Y otra vez a volar! Tiene que comer mucho para seguir zumbando.') }, {speed: .1}) });
  }, {speed: .05, near: .003}), {speed: .3});
}
function call() { ra.play('chip', 1); say('🔊 ¡Chip-chip! Así canta el zunzuncito. El zumbido no es su voz: ¡son sus alas!') }

function onFreeTap(p) {
  if (!bird || busy) return; const l = bird.obj.worldToLocal(ra.world.localToWorld(p.clone()));
  if (Math.hypot(l.x, l.z) < .04) { ra.play('chip', .7); F.to(F.randomPoint(.6, 1.3, .8), null, {speed: .6}); say('💨 ¡Zum! Es rapidísimo: se fue en un instante.') }
}
function update(dt) {
  for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f() }
  if (!bird || busy || !bird.free || bird.state !== 'fly' || F.moving()) return;
  if ((nextHop -= dt) < 0) { nextHop = rnd(2.5, 5); F.to(F.randomPoint(.5, 1.4, .9), null, {speed: rnd(.2, .45)}) }   // darts from spot to spot, then hovers
}
function onButton(id) {
  if (id === 'mano') return P.toggle(); if (P.active) P.stop();
  if (id === 'sonido') return call();
  if (busy) { say('🐦 Espera, está ocupado…'); return }
  if (id === 'flor') ra.ask('flor', 'Toca el piso o la mesa donde quieres poner la flor');
  else if (id === 'atras') backwards(); else if (id === 'nido') ra.ask('nido', 'Toca el piso o la mesa donde quieres poner el nido');
}
function onTap(id, p) { if (id === 'flor') flowerAt(p); else if (id === 'nido') nestAt(p) }
function command(c) {
  if (c === 'speak') return call();
  if (busy && c !== 'stay') { say('🐦 ¡Está ocupado! Espera un momento.'); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); const d = bird.pos.clone().sub(cp).setY(0).normalize(); const t = cp.clone().addScaledVector(d, H(.35)); t.y = H(1.1);
      busy = ra.busy = true; F.to(t, () => { free(); bird.free = false }, {speed: .5, face: cp.clone().setY(H(1.2))}); say('🐾 ¡Viene hacia ti! Mira su garganta: brilla roja cuando le da la luz.'); break }
    case 'stay': bird.free = false; F.stop(); say('🧍 Se queda flotando en el aire, quietecito. ¡Dale la vuelta para verlo!'); break;
    case 'free': bird.free = true; nextHop = 1; say('🌿 ¡Libre! Volará de un lado a otro.'); break;
    case 'food': case 'eat': ra.ask('flor', 'Toca el piso o la mesa donde quieres poner la flor'); break;
    case 'back': backwards(); break;
    case 'nest': ra.ask('nido', 'Toca el piso o la mesa donde quieres poner el nido'); break;
  }
}
