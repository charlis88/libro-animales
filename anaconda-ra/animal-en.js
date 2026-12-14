// Anaconda verde en realidad aumentada: se enrosca, saca la lengua para "oler", ataca y se traga un pez entero, repta.
import {RA, THREE, rnd, attach, detach} from '../ra-comun/core-en.js?v=1797270198';

let snake = null, snakeG = null, fishG = null, busy = false, fish = null, tongue = null, coiled = false, flickT = 3;
const say = t => ra.msg(t);
const STRIKE = 2.6;   // head tip ahead of the root at the end of the strike (m)

const ra = new RA({
  emoji: '🐍', title: "Real-size anaconda", theName: "the anaconda",
  intro: "Put a 5-meter (16-foot) green anaconda in your room or yard: the heaviest snake in the world! Watch her coil up, flick her tongue and swallow a fish whole.",
  placeText: "Ready! Tap the floor where you want the anaconda to appear",
  sounds: {hiss: 'hiss_ana.mp3', splash: 'splash.mp3', crunch: 'mordisco.mp3', reptar: '../ra-comun/snd/reptar.mp3'},
  steps: [{snd: 'reptar', who: () => snake, vol: .5}],
  usdz: 'anaconda.usdz', qlimg: 'anaconda-ql.jpg',
  sizes: {"Real size": 1, "House size": 0.45},
  realText: "🐍 She's 5 meters (16 feet) long! As long as a car, and she weighs as much as two big people.",
  viewDist: 5.5, viewH: .6, shadowSpan: 1.2, groundColor: 0x7e8a5c, zoneR: 3,
  buttons: [
    {id: 'enroscar', label: "🌀 Coil"}, {id: 'pez', label: "🐟 Fish"}, {id: 'lengua', label: "👅 Tongue"}, {id: 'reptar', label: "🐍 Slither"},
  ],
  commands: [
    ['coil', ['enróscate', 'enroscate', 'enrosca', 'enroscar', 'rosca', 'coil', 'curl up']],
    ['fish', ['pez', 'pescado', 'comida', 'fish', 'food']],
    ['tongue', ['lengua', 'huele', 'tongue', 'smell']],
    ['crawl', ['repta', 'reptar', 'camina', 'crawl', 'slither', 'go']],
  ],
  help: "<b>Tell the anaconda</b> (English or Spanish):<br>🐾 <b>come</b> / ven · 🧍 <b>stay</b> / quieta · 🌿 <b>free</b> / libre<br>🌀 <b>coil</b> / enróscate · 🐟 <b>fish</b> / pez · 👅 <b>tongue</b> / lengua<br>🐍 <b>crawl</b> / repta · 🔊 <b>speak</b> / habla<br><small>Tap 🇺🇸/🇪🇸 to change the language it listens to. With 🐟 you choose where to put the fish: tap the button and then the floor.</small>",
  onPlace, onButton, onTap, command, update,
});
ra.cfg.ready = Promise.all([ra.load('anaconda.glb').then(g => { snakeG = g }), ra.load('pez.glb').then(g => { fishG = g })]);

function makeTongue() {   // forked tongue, flicked by scaling it in and out
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({color: 0x2a1418, roughness: .5});
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.006, .009, .09, 8).rotateX(Math.PI / 2).translate(0, 0, .045), m); g.add(base);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(.002, .005, .07, 6).rotateX(Math.PI / 2).translate(0, 0, .035), m); f.position.z = .088; f.rotation.y = s * .32; g.add(f) }
  g.scale.set(1, 1, .001); return g;
}
function onPlace(p, yaw) {
  snake = ra.creature(snakeG, {walkSpeed: .32, run: null, turn: .8, accel: .5, wander: 2.5, nose: 2.6, rad: .35});
  snake.pos.copy(p); snake.yaw = yaw; snake.home = p.clone(); ra.world.add(snake.obj); snake.to('Quieta', 0);
  tongue = makeTongue(); ra.world.add(tongue); tongue.userData.att = attach(ra, tongue, snake, 'head', new THREE.Vector3(0, .0, .40)); tongue.userData.t = 9;
  say("🐍 A green anaconda! Watch her flick her tongue: that's how she \"smells\" the air. Tap 🌀 so she coils up.");
}
const rest = c => { c.idle(); c.st.wait = rnd(8, 12) };
const free = () => { busy = ra.busy = false; snake.free = true };
function flick(n = 3) { if (tongue) { tongue.userData.t = 0; tongue.userData.n = n } }

function coil() {
  if (busy && !coiled) return;
  if (coiled) { coiled = false; snake.act('Desenroscarse', 2.0, () => { snake.to('Quieta', .5); free(); rest(snake) }, [], .4); say("🐍 She uncoils slowly…"); return }
  busy = ra.busy = true; snake.free = false; coiled = true; ra.play('hiss', .5);
  snake.act('Enroscarse', 2.5, () => { snake.hold('Enroscada'); flick(4); say("🌀 Coiled up! That's how she rests and protects herself. Tap 🌀 again so she stretches out.") }, [], .5);
  say("🌀 She coils into a spiral with her head in the middle… like a giant garden hose!");
}
function dropFish(p) {
  if (fish) ra.world.remove(fish); fish = ra.prop(fishG); fish.rotation.set(0, rnd(0, 6.28), Math.PI / 2); fish.position.copy(p); fish.position.y = .05; ra.world.add(fish);
  busy = ra.busy = true; snake.free = false; flick(4);
  say("🐟 A fish! She flicks her tongue to smell it… and creeps closer without a sound.");
  snake.approach(p, STRIKE, () => {
    flick(2); const f = fish; let att = null;
    snake.act('Atacar', 1.4, () => {
      say("😮 She swallows it WHOLE! Her jaw stretches really wide. She doesn't chew: she has no molars!");
      snake.act('Tragar', 5, () => { if (att) detach(ra, att); if (f) ra.world.remove(f); if (fish === f) fish = null; free(); rest(snake);
        say("🐍 After a big meal, an anaconda can go weeks without eating.") },
        [[1.2, () => { if (f) f.userData.off.z = .48 }], [2.4, () => { if (f) { f.userData.off.z = .40; f.scale.multiplyScalar(.8) } }], [3.5, () => { if (f) { f.userData.off.z = .32; f.scale.multiplyScalar(.6) } }], [4.4, () => { if (att) detach(ra, att); att = null; if (f) ra.world.remove(f) }]], .3);
    }, [[.72, () => { ra.play('splash', .6, 1.3); ra.play('crunch', .7, .8); f.userData.off = new THREE.Vector3(0, -.01, .58); att = attach(ra, f, snake, 'head', f.userData.off, new THREE.Euler(0, 0, Math.PI / 2)) }]], .2);
    say("💥 SNAP! She strikes in one second. Anacondas aren't venomous: they grab with their mouth and squeeze.");
  }, {});
}
function crawl() {
  if (busy) return; busy = ra.busy = true; snake.free = false;
  const tgt = ra.randomInZone ? ra.randomInZone() : snake.local(0, 0, 3);
  snake.goto(tgt, () => { free(); rest(snake); say("🐍 See? She has no legs: she pushes with the scales on her belly and with her muscles.") }, {dist: .5});
  say("🐍 Let's slither! She moves in S-shaped curves. In the water she's even faster: she spends almost all her life there.");
}
function tongueBtn() { flick(5); ra.play('hiss', .8); if (!busy) snake.act('Quieta', 2, () => rest(snake));
  say("👅 Her forked tongue catches smells from the air and carries them to an organ in her mouth. That's how she \"smells\" with her tongue!") }

function update(dt) {
  if (tongue) { const u = tongue.userData; u.t += dt;
    const ph = u.t / .32; const k = u.n && ph < u.n ? Math.sin(Math.PI * (ph % 1)) : 0; tongue.scale.z = Math.max(.001, k);
    if (u.n && ph >= u.n) u.n = 0;
    if (!busy && (flickT -= dt) < 0) { flickT = rnd(3, 7); flick(rnd(2, 4) | 0) } }
}

function onButton(id) {
  if (id === 'lengua') return tongueBtn();
  if (id === 'enroscar') return coil();
  if (busy) { say("🐍 Wait, she's busy…"); return }
  if (id === 'pez') ra.ask('pez', "Tap the floor where you want to put the fish");
  else if (id === 'reptar') crawl();
}
function onTap(id, p) { if (id === 'pez') { if (coiled) { coiled = false; busy = false } dropFish(p) } }
function command(c) {
  if (c === 'speak' || c === 'tongue') return tongueBtn();
  if (c === 'coil') return coil();
  if (busy && c !== 'stay') { say("🐍 She's busy! Wait a moment."); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); snake.free = false; snake.approach(cp, 3.2, () => { snake.hold('Quieta'); flick(3); say("🐍 Here she is! Look at her eyes and her nose: they're on top so she can breathe and see while she swims hidden.") }); say("🐾 She heard you! She's slithering over."); break }
    case 'stay': snake.free = false; snake.hold('Quieta'); say("🧍 She stays still. Walk beside her: she's as long as 3 kids lying down one after another!"); break;
    case 'free': snake.free = true; snake.idle(); say("🌿 She wanders around freely."); break;
    case 'sit': case 'lie': coil(); break;
    case 'run': case 'crawl': case 'jump': crawl(); break;
    case 'eat': case 'fish': ra.ask('pez', "Tap the floor where you want to put the fish"); break;
  }
}
