// Elefante africano en realidad aumentada: maní, balde de agua, ducha con la trompa, bebé que mama.
import {RA, THREE, attach, detach, rnd} from '../ra-comun/core-en.js?v=1797279531';
import {snoutOf, udder, latch, milk} from '../ra-comun/leche.js?v=5';

let mom = null, baby = null, momG = null, babyG = null, maniG = null, baldeG = null;
let pile = null, bucket = null, water = 1, busy = false;
const say = t => ra.msg(t);

const ra = new RA({
  emoji: '🐘', title: "Real-size elephant", theName: "the elephant",
  intro: "Put the mother elephant and her baby in your yard or your room. Give her peanuts, set down a bucket of water so she can drink or take a shower, and let the baby drink milk.",
  placeText: "Ready! Tap the floor where you want the elephant to appear",
  sounds: {barrito: 'barrito.mp3', splash: 'splash.mp3', crunch: 'mordisco.mp3', pasos: '../ra-comun/snd/pasos.mp3', pasos2: '../ra-comun/snd/pasos2.mp3', beber: '../ra-comun/snd/beber.mp3', ducha: '../ra-comun/snd/ducha.mp3', mamar: '../ra-comun/snd/mamar.mp3'},
  steps: [{snd: 'pasos', who: () => mom, vol: .7}, {snd: 'pasos2', who: () => baby, vol: .35}],
  usdz: 'elefante.usdz', qlimg: 'elefante-ql.jpg',
  sizes: {"Real size": 1, "House size": 0.45},
  realText: "🐘 She's almost 3 meters (10 feet) tall! It's the biggest land animal in the world.",
  viewDist: 9, viewH: 2.7, shadowSpan: 1.6, groundColor: 0xc8b27a,
  buttons: [
    {id: 'mani', label: "🥜 Peanuts"}, {id: 'agua', label: "🪣 Water"}, {id: 'ducha', label: "💦 Shower"},
    {id: 'mamar', label: "🍼 Nurse"}, {id: 'barrito', label: "📢 Trumpet"},
  ],
  commands: [
    ['peanut', ['mani', 'maní', 'cacahuate', 'cacahuete', 'peanut', 'peanuts', 'nuts']],
    ['drink', ['bebe', 'toma agua', 'agua', 'tienes sed', 'drink', 'water']],
    ['shower', ['ducha', 'duchate', 'dúchate', 'bañate', 'báñate', 'baño', 'shower', 'bath', 'splash']],
    ['nurse', ['mamar', 'mama', 'leche', 'tetero', 'milk', 'nurse', 'feed the baby']],
    ['trunk', ['trompa', 'saludo', 'saluda con la trompa', 'trunk', 'trunk up', 'salute']],
    ['stomp', ['pisoton', 'pisotón', 'pisa', 'stomp']],
    ['baby', ['bebe ven', 'bebé ven', 'bebe', 'bebé', 'hijo', 'baby', 'calf']],
    ['speak', ['barrito', 'barrita', 'trompeta', 'trumpet']],
  ],
  help: "<b>Tell the elephant</b> (English or Spanish):<br>🐾 <b>come</b> / ven · 🧍 <b>stay</b> / quieto · 🌿 <b>free</b> / libre<br>📢 <b>speak</b> / habla (trumpet) · 🐘 <b>trunk</b> / trompa (wave)<br>🥜 <b>peanut</b> / maní · 🪣 <b>drink</b> / bebe · 💦 <b>shower</b> / dúchate<br>🍼 <b>milk</b> / mamar (the baby drinks milk) · 🦶 <b>stomp</b> / pisotón<br>🦘 <b>jump</b> / salta · 💨 <b>run</b> / corre · 🪑 <b>sit</b> / siéntate<br><small>Tap 🇺🇸/🇪🇸 to change the language it listens to. With the buttons below you choose where to put the peanuts or the bucket: tap the button and then the floor.</small>",
  onPlace, onButton, onTap, command, update,
});
ra.cfg.ready = Promise.all([
  ra.load('elefante.glb').then(g => { momG = g }),
  ra.load('elefante_bebe.glb').then(g => { babyG = g }),
  ra.load('mani.glb').then(g => { maniG = g }),
  ra.load('balde.glb').then(g => { baldeG = g }),
]);

// ---------- props: real 3D models (Meshy) ----------
function makePile() { const g = new THREE.Group(); const m = ra.prop(maniG); g.add(m); g.userData.m = m; g.userData.left = 3; return g }   // 3 trunkfuls
function makeBucket() { return ra.prop(baldeG) }   // galvanized bucket, water inside the model
function setWater(v) { water = Math.max(0, v) }

// water spray particles
const N = 360; const sprayPos = new Float32Array(N * 3), sprayVel = new Float32Array(N * 3), sprayLife = new Float32Array(N);
const sprayGeo = new THREE.BufferGeometry(); sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
const spray = new THREE.Points(sprayGeo, new THREE.PointsMaterial({color: 0xd6f0ff, size: .05, transparent: true, opacity: .85, depthWrite: false}));
spray.frustumCulled = false; let emitting = 0, emitIdx = 0;
function sprayTick(dt) {
  if (emitting > 0 && mom) { emitting -= dt;
    const tip = ra.boneWorld(mom, 'tr5'), t4 = ra.boneWorld(mom, 'tr4'); const dir = tip.clone().sub(t4).normalize();
    const back = mom.fwd().multiplyScalar(-1);
    for (let k = 0; k < 14; k++) { const i = emitIdx = (emitIdx + 1) % N;
      sprayPos.set([tip.x, tip.y, tip.z], i * 3);
      const v = dir.clone().multiplyScalar(2.2).addScaledVector(back, 1.6).add(new THREE.Vector3(rnd(-.5, .5), rnd(0, .6), rnd(-.5, .5)));
      sprayVel.set([v.x, v.y, v.z], i * 3); sprayLife[i] = 1.4 } }
  for (let i = 0; i < N; i++) { if (sprayLife[i] <= 0) { sprayPos[i * 3 + 1] = -99; continue } sprayLife[i] -= dt;
    sprayVel[i * 3 + 1] -= 9.8 * dt; for (let a = 0; a < 3; a++) sprayPos[i * 3 + a] += sprayVel[i * 3 + a] * dt;
    if (sprayPos[i * 3 + 1] < 0) sprayLife[i] = 0 }
  sprayGeo.attributes.position.needsUpdate = true;
}

// ---------- placement ----------
function onPlace(p, yaw) {
  mom = ra.creature(momG, {walkSpeed: .5, turn: .9, accel: .6, wander: 3, once: ['Pisoton', 'Barrito']});
  mom.pos.copy(p); mom.yaw = yaw; mom.home = p.clone(); ra.world.add(mom.obj); mom.to('Quieta', 0);
  baby = ra.creature(babyG, {walkSpeed: .2, run: 'Trote', runSpeed: .44, turn: 2.2, accel: 1.2, wander: 1.5, once: ['Pisoton']});
  UD = udder(mom, {pos: [0, 1.16, .18], size: [.24, .09, .13], teats: 2, skin: true, color: 0xd0ccc8, teatColor: 0x6f6562});   // elephants have 2 breasts between the front legs
  baby.pos.copy(mom.local(1.25, 0, -.4)); baby.yaw = yaw; ra.world.add(baby.obj); baby.to('Quieta', 0);
  babyFollow();
  ra.world.add(spray); ra.tickers.push(sprayTick);
  ra.play('barrito', .8);
  say("🐘 Look at her! A mother elephant and her baby. Say \"come!\" or use the buttons below.");
}
function babyFollow() { baby.set('follow', {get: () => mom.local(1.35, 0, -.5), near: .45}) }

// ---------- actions ----------
function giveRest(c) { c.idle(); c.st.wait = rnd(8, 12) }
function feedPeanuts() {
  if (!pile) return; busy = true; ra.busy = true;
  say("🥜 She smells the peanuts! She walks over…");
  mom.approach(pile.position, 1.68, () => pickOnce(0));
}
function pickOnce(n) {
  if (!pile) { busy = ra.busy = false; return }
  let carried = null;
  if (n === 0) say("🐘 She uses the tip of her trunk like a finger to pick up the peanuts.");
  mom.act('Recoger', 4.8, () => {
    if (pile && pile.userData.left > 0) pickOnce(n + 1);
    else { if (pile) { ra.world.remove(pile); pile = null } busy = ra.busy = false; say("😋 She ate all the peanuts! Her trunk has more than 40,000 muscles."); giveRest(mom) }
  }, [
    [1.15, () => { if (!pile || pile.userData.left <= 0) return; pile.userData.left--; const k = pile.userData.left / 3; pile.userData.m.scale.set(.55 + .45 * k, .3 + .7 * k, .55 + .45 * k); if (!pile.userData.left) pile.visible = false;
      carried = ra.prop(maniG); carried.scale.setScalar(.28); ra.world.add(carried); carried.userData.f = attach(ra, carried, mom, 'tr5', new THREE.Vector3(0, -.04, .02)) }],
    [2.9, () => { if (carried) { detach(ra, carried.userData.f); ra.world.remove(carried); carried = null } ra.play('crunch', .9) }],
    [3.4, () => ra.play('crunch', .7)],
  ]);
}
function drink(after) {
  if (!bucket) return; busy = ra.busy = true;
  if (water < .05) { setWater(1); say("🪣 We filled the bucket again.") }
  say("🪣 She's going to drink some water…");
  mom.approach(bucket.position, 2.06, () => {
    say("💧 She sucks the water up with her trunk and then pours it into her mouth. An elephant drinks up to 200 liters (50 gallons) a day!");
    mom.act('Beber', 6, () => { busy = ra.busy = false; if (after) after(); else giveRest(mom) }, [
      [1.2, () => ra.play('beber', .8)], [2.3, () => setWater(water - .3)], [4.2, () => ra.play('splash', .5, .8)]]);
  });
}
function shower() {
  if (!bucket) { ra.ask('agua', "First put down the bucket: tap the floor where you want it"); return }
  busy = ra.busy = true; if (water < .05) setWater(1);
  mom.approach(bucket.position, 2.06, () => {
    say("💦 Bath time! She sprays water on herself to cool off and protect her skin from the sun.");
    mom.act('Ducha', 6, () => { busy = ra.busy = false; giveRest(mom); say("😎 Nice and cool! Afterwards she throws dirt on herself like sunscreen.") }, [
      [1.3, () => ra.play('beber', .6)], [2.2, () => setWater(water - .35)],
      [3.25, () => { emitting = 1.6; ra.play('ducha', 1) }], [4.0, () => ra.play('splash', .8, .9)]]);
  });
}
let UD = null;
function nurse() {
  if (!baby) return; busy = ra.busy = true; mom.hold('Quieta');
  say("🍼 The baby is going to drink milk from its mother…");
  const spot = () => mom.local(.95, 0, .25);
  baby.goto(spot(), () => { baby.turnTo(mom.local(0, 0, .25), () => {
    const mouth = snoutOf(baby, {r: .5, skip: /^tr|^ear/, flat: .6}), m0 = mouth.at();
    const tip = UD.userData.teats.reduce((a, t) => t.getWorldPosition(new THREE.Vector3()).distanceTo(m0) < a.getWorldPosition(new THREE.Vector3()).distanceTo(m0) ? t : a);
    const L = latch(ra, baby, mouth, () => tip.getWorldPosition(new THREE.Vector3()), {k: 3, maxY: .05, bend: [['neck', 'x', -.45], ['head', 'x', -.3]]});
    const M = milk(ra, () => mouth.at(), {every: 1});
    say("🍼 The baby is nursing! Elephant moms have two teats between their front legs. The baby curls its trunk up and drinks the milk with its mouth.");
    ra.playLoop('mamar', .9); baby.act('Mamar', 14, () => { L.stop(); M.stop(); ra.stop('mamar'); busy = ra.busy = false; babyFollow(); mom.idle(); say("🐘 Full tummy! Baby elephants drink milk until they are 2 or 3 years old.") },
      [[6, () => say("🍼 It drinks about 10 liters of milk a day!")]]);
  }) }, {dist: .12});
}
function trumpet() { if (busy) return; mom.act('Barrito', 3, () => giveRest(mom), [[.35, () => ra.play('barrito', 1)]]); say("📢 A trumpet call! That's how elephants talk to each other… and also through the ground, with their feet!") }

// ---------- buttons & taps ----------
function onButton(id) {
  if (busy && id !== 'barrito') { say("🐘 Wait, she's busy…"); return }
  if (id === 'mani') ra.ask('mani', "Tap the floor where you want to throw the peanuts");
  else if (id === 'agua') ra.ask('agua', "Tap the floor where you want to put the water bucket");
  else if (id === 'ducha') shower();
  else if (id === 'mamar') nurse();
  else if (id === 'barrito') trumpet();
}
function onTap(id, p) {
  if (id === 'mani') { if (pile) ra.world.remove(pile); pile = makePile(); pile.position.copy(p); ra.world.add(pile); feedPeanuts() }
  else if (id === 'agua') { if (bucket) ra.world.remove(bucket); bucket = makeBucket(); bucket.position.copy(p); bucket.rotation.y = rnd(0, 6.28); ra.world.add(bucket); setWater(1); drink() }
}
function command(c) {
  if (busy && !['stay', 'speak'].includes(c)) { say("🐘 She's busy! Wait a moment."); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); const d = mom.pos.distanceTo(cp);
      mom.free = false; ra.play('barrito', .6);
      if (d < 3) { mom.turnTo(cp, () => mom.hold('Quieta')); say("🐘 Here I am!") }
      else { mom.approach(cp, 2.6, () => { mom.hold('Quieta'); say("🐘 Here she is! Try: \"trunk\", \"trumpet\", \"stomp\"…") }); say("🐾 She heard you! She's coming, slowly.") } break }
    case 'stay': mom.free = false; mom.hold('Quieta'); say("🧍 She stays still. Walk around her and look closely: look at her ears and her trunk!"); break;
    case 'free': mom.free = true; mom.idle(); babyFollow(); say("🌿 She wanders around freely with her baby."); break;
    case 'speak': trumpet(); break;
    case 'trunk': case 'sit': mom.free = false; mom.hold('Saludo'); say(c === 'sit' ? "🐘 Elephants almost never sit down… but she waves at you with her trunk!" : "🐘 She waves at you with her trunk!"); break;
    case 'lie': mom.free = false; mom.hold('Quieta'); say("😴 Did you know elephants almost always sleep standing up? They sleep only about 2 hours a day."); break;
    case 'jump': case 'stomp': mom.act('Pisoton', 1.6, () => mom.hold('Quieta'), [[.62, () => ra.play('crunch', .3, .5)]]);
      say(c === 'jump' ? "🦶 Elephants can't jump! But they can stomp." : "🦶 Stomp! They feel vibrations in the ground with their feet."); break;
    case 'run': { const f = mom.fwd(); mom.goto(mom.pos.clone().addScaledVector(f, 5), () => giveRest(mom), {run: true}); say("💨 Elephants don't run like other animals, they walk really fast!"); break }
    case 'eat': case 'peanut': ra.ask('mani', "Tap the floor where you want to throw the peanuts"); break;
    case 'drink': if (bucket) drink(); else ra.ask('agua', "Tap the floor where you want to put the water bucket"); break;
    case 'shower': shower(); break;
    case 'nurse': nurse(); break;
    case 'baby': babyFollow(); baby.goto(ra.camFloorPos().lerp(baby.pos, .6), () => { baby.act('Juego', 3, () => babyFollow()) }); say("🐘 The baby is coming to play with you!"); break;
  }
}
function update(dt) {
  // keep the baby out of mom's body (simple ellipse push in mom's frame)
  if (!mom || !baby || baby.state === 'act') return;
  const f = mom.fwd(), d = baby.pos.clone().sub(mom.pos);
  let x = d.x * f.z - d.z * f.x, z = d.x * f.x + d.z * f.z;
  if (z > -2.1 && z < 1.4 && Math.abs(x) < .95) { x = (x >= 0 ? 1 : -1) * .95; baby.pos.set(mom.pos.x + f.z * x + f.x * z, 0, mom.pos.z - f.x * x + f.z * z) }
}
