// Cocodrilo de agua salada en realidad aumentada: boca abierta al sol, atrapa el pez, lleva una cría en la boca, bramido.
import {RA, THREE, attach, detach, rnd} from '../ra-comun/core-en.js?v=1797275176';

let mom = null, momG = null, babyG = null, fishG = null, busy = false, fish = null, babies = [];
const say = t => ra.msg(t);
const SNOUT = 2.0, JAW_OFF = new THREE.Vector3(0, .035, .42);   // head tip ahead of the root; a point inside the jaws (m)

const ra = new RA({
  emoji: '🐊', title: "Real-size crocodile", theName: "the crocodile",
  intro: "Put the mother crocodile and her babies in your yard or your room. She's 4 meters (13 feet) long! See how she opens her mouth in the sun, how she catches a fish, and how she takes care of her babies.",
  placeText: "Ready! Tap the floor where you want the crocodile to appear",
  sounds: {bram: 'bramido.mp3', crias: 'crias_coco.mp3', crunch: 'mordisco.mp3', splash: 'splash.mp3', reptar: '../ra-comun/snd/reptar.mp3'},
  steps: [{snd: 'reptar', who: () => mom, vol: .5}],
  usdz: 'cocodrilo.usdz', qlimg: 'cocodrilo-ql.jpg',
  sizes: {"Real size": 1, "House size": 0.4},
  realText: "🐊 4 meters (13 feet)! The saltwater crocodile is the biggest reptile in the world.",
  viewDist: 6.5, viewH: .5, shadowSpan: 1.5, groundColor: 0x9a8f66, zoneR: 3,
  buttons: [
    {id: 'sol', label: "☀️ Sun"}, {id: 'pez', label: "🐟 Fish"}, {id: 'crias', label: "🐊 Babies"}, {id: 'bramido', label: "📢 Bellow"},
  ],
  commands: [
    ['sun', ['sol', 'abre la boca', 'boca', 'bostezo', 'sun', 'open your mouth', 'open']],
    ['fish', ['pez', 'pescado', 'fish']],
    ['babies', ['crias', 'crías', 'bebes', 'bebés', 'hijos', 'babies', 'baby']],
    ['bellow', ['bramido', 'ruge', 'rugido', 'bellow', 'roar']],
  ],
  help: "<b>Tell the crocodile</b> (English or Spanish):<br>🐾 <b>come</b> / ven · 🧍 <b>stay</b> / quieta · 🌿 <b>free</b> / libre<br>☀️ <b>open</b> / abre la boca · 🐟 <b>fish</b> / pez · 📢 <b>roar</b> / ruge<br>🐊 <b>babies</b> / crías · 🔊 <b>speak</b> / habla · 💨 <b>run</b> / corre<br><small>Tap 🇺🇸/🇪🇸 to change the language it listens to. With 🐟 you choose where to put the fish: tap the button and then the floor.</small>",
  onPlace, onButton, onTap, command,
});
ra.cfg.ready = Promise.all([ra.load('cocodrilo.glb').then(g => { momG = g }), ra.load('cocodrilo_cria.glb').then(g => { babyG = g }), ra.load('pez.glb').then(g => { fishG = g })]);

const SPOTS = [[.8, 1.25], [-1.05, -.5], [1.0, -1.1]];   // where the babies rest, beside mom (local x, z)
function onPlace(p, yaw) {
  mom = ra.creature(momG, {walkSpeed: .45, run: null, turn: 1.1, accel: .8, wander: 2, nose: 2.0, rad: .5, once: ['Atrapar']});
  mom.pos.copy(p); mom.yaw = yaw; mom.home = p.clone(); ra.world.add(mom.obj); mom.to('Quieta', 0);
  for (let i = 0; i < 3; i++) { const b = ra.creature(ra.clone(babyG), {walkSpeed: .3, turn: 3, accel: 2, wander: .4, nose: .1, rad: .07});
    b.pos.copy(mom.local(SPOTS[i][0], 0, SPOTS[i][1])); b.yaw = yaw + rnd(-.5, .5); b.i = i; ra.world.add(b.obj); b.to('Quieta', 0); babyBeside(b); babies.push(b) }
  ra.play('crias', .7);
  say("🐊 A mother crocodile with her babies! Crocodile moms take great care of their babies. Say \"come!\" or use the buttons.");
}
function babyBeside(b) { b.set('follow', {get: () => mom.local(SPOTS[b.i][0], 0, SPOTS[b.i][1]), near: .25}) }
const rest = c => { c.idle(); c.st.wait = rnd(9, 14) };
const free = () => { busy = ra.busy = false; mom.free = true };

function sun() { if (busy) return; busy = ra.busy = true; mom.free = false; mom.act('Boca', 9, () => { free(); rest(mom) }, [], .8);
  say("☀️ She opens her mouth in the sun! That's how she cools off: crocodiles don't sweat. Look at her teeth… she has about 66!") }
function bellow() { if (busy) return; mom.act('Bramido', 3, () => rest(mom), [[.3, () => ra.play('bram', 1)]]); for (const b of babies) b.act('Quieta', 3, () => babyBeside(b));
  say("📢 A bellow! The crocodile roars so loud that the water next to her shakes and jumps up in little drops.") }
function chirp() { ra.play('crias', 1); say("🔊 The babies call their mom with an \"eek, eek!\" even while they're still inside the egg.") }

function dropFish(p) {
  if (fish) ra.world.remove(fish); fish = ra.prop(fishG); fish.rotation.set(0, rnd(0, 6.28), Math.PI / 2); fish.position.copy(p); fish.position.y = .05; ra.world.add(fish);
  busy = ra.busy = true; mom.free = false; ra.play('splash', .4); say("🐟 A fish! The crocodile creeps up slowly, without a sound…");
  mom.approach(p, SNOUT + .15, () => {
    const f = fish; let fa = null;
    mom.act('Atrapar', 1.3, () => {
      mom.act('Comer', 5, () => { if (fa) detach(ra, fa); if (f) ra.world.remove(f); if (fish === f) fish = null; free(); rest(mom); say("😋 She swallowed it whole! Crocodiles don't chew: they swallow big pieces.") },
        [[.6, () => ra.play('crunch', .8, .6)], [1.5, () => { ra.play('crunch', .8, .6); f.scale.multiplyScalar(.7) }], [2.4, () => { f.scale.multiplyScalar(.6) }], [3.3, () => { if (fa) detach(ra, fa); ra.world.remove(f) }]]);
    }, [[.42, () => { ra.play('crunch', 1, .5); fa = attach(ra, f, mom, 'jaw', JAW_OFF, new THREE.Euler(0, Math.PI / 2, Math.PI / 2)) }]], .15);
    say("💥 SNAP! Her bite is the strongest of all animals.");
  }, {});
}
function carryBaby() {   // babies gather at mom's head chirping, then she guides them to a new spot; they stay BESIDE her
  if (busy) return; busy = ra.busy = true; mom.free = false;
  const HEAD = [[.45, 1.75], [-.45, 1.7], [.55, 1.25]];
  say("🐊 The babies call her with squeaks… mom comes to take care of them!"); ra.play('crias', 1);
  mom.act('Llevar', 99, null, [], .7);
  babies.forEach((b, i) => b.set('follow', {get: () => mom.local(HEAD[i][0], 0, HEAD[i][1]), near: .12}));
  setTimeout(() => {
    const dst = mom.local(rnd(-1.2, 1.2), 0, 2.6); mom.o.walkSpeed = .3;
    say("💗 She guides them and protects them. The babies walk beside her head: nobody comes near with mom there!");
    mom.goto(dst, () => { mom.o.walkSpeed = .45; mom.to('Quieta', .6); ra.play('crias', .8);
      babies.forEach(babyBeside); free(); rest(mom); say("🐊 They made it! The babies stay with their mom for almost two years.") }, {dist: .3});
  }, 4500);
}
// a carried baby only animates (its position comes from the jaw)
const _cr = ra.creature.bind(ra);
ra.creature = (g, o) => { const c = _cr(g, o); const u = c.update.bind(c); c.update = dt => { if (c.carried) { c.mixer.update(dt); return } u(dt) }; return c };

function onButton(id) {
  if (busy && id !== 'bramido') { say("🐊 Wait, she's busy…"); return }
  if (id === 'sol') sun(); else if (id === 'pez') ra.ask('pez', "Tap the floor where you want to put the fish"); else if (id === 'crias') carryBaby(); else if (id === 'bramido') bellow();
}
function onTap(id, p) { if (id === 'pez') dropFish(p) }
function command(c) {
  if (c === 'speak') return chirp();
  if (busy && c !== 'stay') { say("🐊 She's busy! Wait a moment."); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); mom.free = false; mom.approach(cp, SNOUT + 1.0, () => { mom.hold('Quieta'); say("🐊 Here she is! Look at her eyes and her nose: they're on top so she can see and breathe while hiding in the water.") }); say("🐾 She heard you! She's crawling over."); break }
    case 'stay': mom.free = false; mom.hold('Quieta'); say("🧍 She stays still. Walk around her: look at the hard plates on her back!"); break;
    case 'free': mom.free = true; mom.idle(); say("🌿 She wanders around freely."); break;
    case 'sit': case 'lie': mom.free = false; mom.hold('Quieta'); say("😴 She rests in the sun: that's how she warms up her body."); break;
    case 'jump': say("🐊 In the water they do jump! They can push themselves up with their tail to catch food."); break;
    case 'run': { const f = mom.fwd(); mom.goto(mom.pos.clone().addScaledVector(f, 2.5), () => rest(mom)); say("💨 On land she walks slowly… but she can run very fast for short distances!"); break }
    case 'eat': case 'fish': ra.ask('pez', "Tap the floor where you want to put the fish"); break;
    case 'sun': sun(); break;
    case 'babies': carryBaby(); break;
    case 'bellow': bellow(); break;
  }
}
