// Zunzuncito (colibrí abeja) en realidad aumentada: el pájaro más pequeño del mundo.
// Vuela quieto en el aire, toma néctar de la flor que pones, vuela hacia atrás y se posa en su nido diminuto.
import {RA, THREE, rnd} from '../ra-comun/core-en.js?v=1797281695';
import {palmMode} from '../ra-comun/palma.js';
import {flyer} from '../ra-comun/vuelo.js?v=1797281695';

let bird = null, birdG = null, florG = null, nestG = null, flower = null, nest = null, busy = false, F = null, nextHop = 3, sips = 0;
const say = t => ra.msg(t);
const BIG = 4, BEAK = new THREE.Vector3(0, .033, .0225);

const ra = new RA({
  emoji: '🐦', title: "Bee hummingbird", theName: "the bee hummingbird",
  intro: "Put the smallest bird in the world in your room: the bee hummingbird from Cuba. Give it a flower to drink nectar, watch it fly backwards and make it a nest.",
  placeText: "Ready! Tap the floor or the table where you want the hummingbird to appear",
  sounds: {hum: 'zumbido.mp3', chip: 'chip.mp3'},
  usdz: 'colibri.usdz', qlimg: 'colibri-ql.jpg',
  sizes: {"Big": BIG, "Real size": 1, "Giant": 12},
  sizeMsg: {"Big": "🔍 Big, so you can see it well.", "Giant": "😮 Giant! Look at its shiny red throat."},
  realText: "🐦 This is its real size: it's 5 or 6 cm (2 inches) long and weighs less than a coin!",
  viewDist: .45, viewH: .3, shadowSpan: .1, groundColor: 0x6e7f55, zoneR: .5,
  buttons: [{id: 'mano', label: "🖐️ On your hand"}, {id: 'flor', label: "🌺 Flower"}, {id: 'atras', label: "⏪ Backwards"}, {id: 'nido', label: "🪺 Nest"}, {id: 'sonido', label: "🔊 Sound"}],
  commands: [
    ['food', ['flor', 'nectar', 'néctar', 'comida', 'flower', 'food', 'drink']],
    ['back', ['atras', 'atrás', 'reversa', 'back', 'backwards']],
    ['nest', ['nido', 'huevos', 'nest', 'eggs']],
  ],
  help: "<b>Tell the hummingbird</b> (English or Spanish):<br>🐾 <b>come</b> / ven · 🧍 <b>stay</b> / quieto · 🌿 <b>free</b> / libre<br>🌺 <b>flower</b> / flor · ⏪ <b>back</b> / atrás · 🪺 <b>nest</b> / nido<br>🔊 <b>speak</b> / habla<br><small>Tap 🇺🇸/🇪🇸 to change the language it listens to. With 🌺 and 🪺 you choose the spot: tap the button and then the floor or the table. 📏 changes the size: try the real size!</small>",
  onPlace, onButton, onTap, onFreeTap, command, update,
});
const P = palmMode(ra, {who: () => bird, K: 1.2, fly: true, reach: 3, onClip: 'Posado', jumpClip: 'Volar', jumpTs: 3, onJump: () => ra.play('hum', .3), onLand: () => ra.stop('hum'), onOff: () => { bird.set('fly'); F.vel.set(0, 0, 0); F.tgt = null; ra.play('hum', .25) }, onStop: () => { bird.set('fly'); F.vel.set(0, 0, 0); F.tgt = null },
  txt: {start: "🖐️ Put your open hand out, palm up. When you see little lights on your fingers, hold still… the hummingbird will fly to you!", seen: "✨ I can see your hand! Keep it open and still for a moment…", jump: "🐦 It’s flying to your hand!", on: "🐦 It landed on your hand! It weighs less than a coin. If you move your hand away, it flies off.", off: "👋 You moved your hand away and it climbed down. Put your open hand out again whenever you want.", fail: "😕 Your phone could not turn on the camera to see your hand.", stop: "🖐️ Done, the hand game is over.", far: "🖐️ Bring your hand a little closer."}});   // 🖐️ the animal jumps onto the child's open hand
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
  say("🐦 A bee hummingbird! It's the smallest bird in the world. Its wings beat 80 times per second! That's why they buzz like a bee.");
}
const free = () => { busy = ra.busy = false; nextHop = rnd(2, 4) };
const camLook = () => { const c = ra.camFloorPos(); c.y = bird.yOff; return c };

// ---------- flower: hovers in front of the blossom, beak inside, drinks; backs out and comes again ----------
function blossom() { const q = new THREE.Vector3(0, .145, .035).applyAxisAngle(new THREE.Vector3(0, 1, 0), flower.rotation.y); return flower.position.clone().add(q) }
function flowerAt(p) {
  if (busy) return; if (flower) ra.world.remove(flower);
  flower = ra.prop(florG); flower.position.copy(p); const c = ra.camFloorPos(); flower.rotation.y = Math.atan2(c.x - p.x, c.z - p.z) + rnd(-1.4, -.9) * (Math.random() < .5 ? 1 : -1);
  ra.world.add(flower); busy = ra.busy = true; sips = 0;
  say("🌺 A flower! The hummingbird saw it right away: it loves red flowers."); visit();
}
function visit() {
  const b = blossom(), out = new THREE.Vector3(Math.sin(flower.rotation.y), 0, Math.cos(flower.rotation.y));
  const yaw = flower.rotation.y + Math.PI, f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const at = b.clone().addScaledVector(f, -BEAK.z - .002); at.y = b.y - BEAK.y;
  const front = at.clone().addScaledVector(out, .05);
  F.to(front, () => { F.to(at, () => {
    bird.set('drink'); bird.to('Beber', .2, 2.5); bird.yaw = yaw;
    say(sips === 0 ? "👅 It puts its beak into the flower and licks the nectar with its super-long tongue, like a straw!" : "😋 Another sip! It eats every 10 or 15 minutes: it uses up a lot of energy.");
    later(3.5, () => { bird.set('fly'); sips++;
      F.to(front, () => {
        if (sips < 3) { later(.6, visit) } else { ra.play('chip', .6); free(); say("⏪ Did you see? It left the flower flying backwards. Hummingbirds are the only birds that can do that!") }
      }, {speed: .08, face: b});
    });
  }, {speed: .06, face: b, near: .002}) }, {speed: .3, face: b});
}
// ---------- backwards flight show ----------
function backwards() {
  if (busy) return; busy = ra.busy = true; const c = camLook(); const away = bird.pos.clone().sub(ra.camFloorPos()).setY(0).normalize();
  const p0 = F.pos(); say("⏪ Look! It flies backwards, up, down… and stays still in the air like a helicopter.");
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
  say("🪺 Its nest! It's like a little cup the size of a coin, made of moss and spider web. The eggs are like coffee beans.");
  const above = p.clone(); above.y = .085; F.to(above, () => F.to(p.clone().add(new THREE.Vector3(.003, .031, 0)), () => {
    bird.set('sit'); bird.to('Posado', .4); ra.stop('hum'); ra.play('chip', .5);
    say("🐣 Mom sits down to keep her 2 little eggs warm. The chicks hatch in about 21 days.");
    later(7, () => { ra.play('hum', .25); bird.set('fly'); F.to(above, () => { free(); say("🐦 And off it flies again! It has to eat a lot to keep buzzing.") }, {speed: .1}) });
  }, {speed: .05, near: .003}), {speed: .3});
}
function call() { ra.play('chip', 1); say("🔊 Chip-chip! That's how the bee hummingbird sings. The buzz isn't its voice: it's its wings!") }

function onFreeTap(p) {
  if (!bird || busy) return; const l = bird.obj.worldToLocal(ra.world.localToWorld(p.clone()));
  if (Math.hypot(l.x, l.z) < .04) { ra.play('chip', .7); F.to(F.randomPoint(.6, 1.3, .8), null, {speed: .6}); say("💨 Zoom! It's super fast: it was gone in a flash.") }
}
function update(dt) {
  for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f() }
  if (!bird || busy || !bird.free || bird.state !== 'fly' || F.moving()) return;
  if ((nextHop -= dt) < 0) { nextHop = rnd(2.5, 5); F.to(F.randomPoint(.5, 1.4, .9), null, {speed: rnd(.2, .45)}) }   // darts from spot to spot, then hovers
}
function onButton(id) {
  if (id === 'mano') return P.toggle(); if (P.active) P.stop();
  if (id === 'sonido') return call();
  if (busy) { say("🐦 Wait, it's busy…"); return }
  if (id === 'flor') ra.ask('flor', "Tap the floor or the table where you want to put the flower");
  else if (id === 'atras') backwards(); else if (id === 'nido') ra.ask('nido', "Tap the floor or the table where you want to put the nest");
}
function onTap(id, p) { if (id === 'flor') flowerAt(p); else if (id === 'nido') nestAt(p) }
function command(c) {
  if (c === 'speak') return call();
  if (busy && c !== 'stay') { say("🐦 It's busy! Wait a moment."); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); const d = bird.pos.clone().sub(cp).setY(0).normalize(); const t = cp.clone().addScaledVector(d, H(.35)); t.y = H(1.1);
      busy = ra.busy = true; F.to(t, () => { free(); bird.free = false }, {speed: .5, face: cp.clone().setY(H(1.2))}); say("🐾 It's coming toward you! Look at its throat: it shines red when the light hits it."); break }
    case 'stay': bird.free = false; F.stop(); say("🧍 It hovers in the air, very still. Walk around it to see it!"); break;
    case 'free': bird.free = true; nextHop = 1; say("🌿 Free! It will fly from one side to the other."); break;
    case 'food': case 'eat': ra.ask('flor', "Tap the floor or the table where you want to put the flower"); break;
    case 'back': backwards(); break;
    case 'nest': ra.ask('nido', "Tap the floor or the table where you want to put the nest"); break;
  }
}
