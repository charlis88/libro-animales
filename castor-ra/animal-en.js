// Castor en realidad aumentada: roe un árbol hasta tumbarlo, golpe de cola, las crías maman a su lado.
import {RA, THREE, rnd} from '../ra-comun/core-en.js?v=1797281547';

let mom = null, momG = null, kitG = null, treeG = null, busy = false, kits = [], tree = null, chips = [];
const say = t => ra.msg(t);
const GNAW_REACH = .27;   // sitting mouth ahead of the root (m) + trunk radius

const ra = new RA({
  emoji: '🦫', title: "Real-size beaver", theName: "the beaver",
  intro: "Put a mother beaver and her kits in your room or yard. Give her a tree and watch her gnaw it until it falls, make her slap her tail, and let the kits drink milk.",
  placeText: "Ready! Tap the floor where you want the beaver to appear",
  sounds: {gnaw: 'gnawS.mp3', roer: 'gnaw2.mp3', crack: 'crack.mp3', crash: 'crash.mp3', slap: 'slap.mp3', kits: 'kits.mp3', call: 'beaver.mp3', fall: 'fall.mp3', pasos: '../ra-comun/snd/pasos2.mp3', mamar: '../ra-comun/snd/mamar.mp3'},
  steps: [{snd: 'pasos', who: () => mom, vol: .25}],
  usdz: 'castor.usdz', qlimg: 'castor-ql.jpg',
  sizes: {"Real size": 1, "Giant": 2},
  sizeMsg: {"Giant": "🔍 Giant beaver! Look closely at her orange teeth."},
  realText: "🦫 She's more than a meter (3 feet) long with her tail. It's the biggest rodent in North America!",
  viewDist: 2.6, viewH: .7, shadowSpan: .7, groundColor: 0x8a9a62, zoneR: 2,
  buttons: [
    {id: 'arbol', label: "🌳 Tree"}, {id: 'cola', label: "💥 Tail"}, {id: 'mamar', label: "🍼 Nurse"}, {id: 'sonido', label: "🔊 Sound"},
  ],
  commands: [
    ['tree', ['árbol', 'arbol', 'roe', 'tronco', 'muerde', 'tree', 'chew', 'gnaw']],
    ['slap', ['cola', 'golpe', 'golpea', 'tail', 'slap']],
    ['nurse', ['mamar', 'mama', 'leche', 'tetero', 'milk', 'nurse']],
    ['kits', ['crías', 'crias', 'bebes', 'bebés', 'castorcitos', 'kits', 'babies', 'baby']],
  ],
  help: "<b>Tell the beaver</b> (English or Spanish):<br>🐾 <b>come</b> / ven · 🧍 <b>stay</b> / quieta · 🌿 <b>free</b> / libre<br>🌳 <b>tree</b> / árbol · 💥 <b>tail</b> / cola · 🍼 <b>milk</b> / mamar<br>🦫 <b>kits</b> / crías (they play) · 🪑 <b>sit</b> / siéntate · 🔊 <b>speak</b> / habla<br><small>Tap 🇺🇸/🇪🇸 to change the language it listens to. With 🌳 you choose where to put the tree: tap the button and then the floor.</small>",
  onPlace, onButton, onTap, command, update,
});
ra.cfg.ready = Promise.all([ra.load('castor.glb').then(g => { momG = g }), ra.load('castor_cria.glb').then(g => { kitG = g }), ra.load('tronco.glb').then(g => { treeG = g })]);

const KSPOT = [[.5, -.15], [-.5, -.3]];
function onPlace(p, yaw) {
  mom = ra.creature(momG, {walkSpeed: .35, run: null, turn: 1.8, accel: 1.2, wander: 2, nose: .55, rad: .25, once: ['Sentarse', 'Pararse']});
  mom.pos.copy(p); mom.yaw = yaw; mom.home = p.clone(); ra.world.add(mom.obj); mom.to('Quieta', 0);
  kits = [];
  for (let i = 0; i < 2; i++) { const k = ra.creature(ra.clone(kitG), {walkSpeed: .28, turn: 3, accel: 2, wander: .6, nose: .2, rad: .1, onIdle: c => c.act('Juego', 1.2, () => kitBeside(c))});
    k.i = i; k.pos.copy(mom.local(KSPOT[i][0], 0, KSPOT[i][1])); k.yaw = yaw; ra.world.add(k.obj); k.to('Quieta', 0); kitBeside(k); kits.push(k) }
  ra.play('kits', .6);
  say("🦫 A mother beaver with her two kits! Look at her orange teeth: they have iron in them and never stop growing!");
}
function kitBeside(k) { k.set('follow', {get: () => mom.local(KSPOT[k.i][0], 0, KSPOT[k.i][1]), near: .2}) }
const rest = c => { c.idle(); c.st.wait = rnd(7, 11) };
const free = () => { busy = ra.busy = false; mom.free = true };

// ---------- tree: gnaw a pale notch, chips fly, the tree falls ----------
const CUT = .38;   // notch height (m)
function clipped(obj, keepBelow) {   // own materials with a local clipping plane (updated every frame in update())
  const plane = new THREE.Plane(); obj.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.clippingPlanes = [plane]; o.material.clipShadows = true } });
  return {plane, base: new THREE.Plane(new THREE.Vector3(0, keepBelow ? -1 : 1, 0), keepBelow ? CUT : -CUT), obj};
}
function placeTree(p) {
  if (tree) ra.world.remove(tree); ra.renderer.localClippingEnabled = true;
  tree = new THREE.Group(); tree.position.copy(p); ra.world.add(tree);
  const stump = ra.prop(treeG); tree.add(stump);
  const top = new THREE.Group(); top.position.y = CUT; const topM = ra.prop(treeG); topM.position.y = -CUT; top.add(topM); tree.add(top);
  const notch = new THREE.Mesh(new THREE.CylinderGeometry(.047, .047, .09, 20, 1, true), new THREE.MeshStandardMaterial({color: 0xe8d29a, roughness: .9, transparent: true, opacity: 0}));
  notch.position.y = CUT; tree.add(notch); tree.userData = {notch, top, fall: null, clips: [clipped(stump, true), clipped(topM, false)]};
  tree.userData.clips[1].frame = topM; tree.userData.clips[0].frame = stump;
  busy = ra.busy = true; mom.free = false;
  say("🌳 A tree! The beaver is going to gnaw it to use its branches for her house and her dam.");
  mom.approach(p, GNAW_REACH, () => {
    mom.act('Sentarse', 1.0, () => {
      say("🦷 Let's gnaw! Her teeth cut wood like a chisel. Look at the wood chips fly.");
      const g = () => {}; ra.playLoop('roer', 1);   // continuous wood-gnawing while she bites the trunk
      mom.act('Roer', 8, () => fell(), [[0, g], [.1, () => notch.material.opacity = .4], [3.8, g], [4, () => { notch.material.opacity = .8; notch.scale.set(.75, 1.25, .75) }], [6.5, () => { say("🦫 Almost there… watch out, it's going to fall!") }], [7.6, g]], .3);
    }, [], .3);
  });
}
function fell() {
  const T = tree; const away = T.position.clone().sub(mom.pos).setY(0).normalize();
  T.userData.notch.visible = false;
  T.userData.fall = {t: 0, axis: new THREE.Vector3(away.z, 0, -away.x).normalize(), ang: 0, v: 0};
  ra.stop('roer'); ra.play('crack', 1); say("🌲 CRAAACK! The tree fell! A beaver can cut down a small tree in a single night.");
  mom.act('Pararse', 1.0, () => { mom.to('Quieta', .4); free(); rest(mom); kits.forEach(k => k.act('Juego', 1.2, () => kitBeside(k)));
    setTimeout(() => say("🏠 With logs, branches and mud they build dams in rivers… and their houses, called lodges!"), 3500) }, [], .3);
}
function spawnChip() {
  if (!tree) return; const m = new THREE.Mesh(new THREE.BoxGeometry(.012, .004, .02), new THREE.MeshStandardMaterial({color: 0xe3cf98, roughness: .9}));
  m.position.copy(tree.position); m.position.y = .38; const a = rnd(0, 6.28); m.userData.v = new THREE.Vector3(Math.sin(a) * rnd(.3, .7), rnd(.4, 1), Math.cos(a) * rnd(.3, .7));
  m.userData.life = 6; ra.world.add(m); chips.push(m);
}

function slap() {
  if (busy) return; busy = ra.busy = true; mom.free = false;
  mom.act('Cola', 1.6, () => { free(); rest(mom) }, [[.66, () => { ra.play('slap', 1); kits.forEach(k => k.act('Juego', 1.2, () => kitBeside(k))) }]], .3);
  say("💥 SPLASH! She slaps the water with her flat tail to warn her family: \"Danger, everyone into the water!\"");
}
function nurse() {
  if (busy) return; busy = ra.busy = true; mom.free = false; say("🍼 Mom sits down so her kits can drink milk…");
  mom.act('Sentarse', 1.0, () => {
    mom.hold('Sentada'); let n = 0;
    kits.forEach((k, i) => {
      k.goto(mom.local(i ? -.14 : .14, 0, .30), () => k.turnTo(mom.local(0, 0, -.2), () => {
        if (!i) ra.playLoop('mamar', .45); k.act('Mamar', 10, () => { kitBeside(k); if (++n === kits.length) { ra.stop('mamar'); mom.act('Pararse', 1.0, () => { mom.to('Quieta', .4); free(); rest(mom) }, [], .3);
          say("🦫 Full little tummies! The kits stay with their family for two years, helping to build the house.") } });
        if (i === 0) { ra.play('kits', .7); say("🍼 They're drinking milk! Beaver kits are born with fur and with their eyes open… and they swim from the very first day!") }
      }), {dist: .06});
    });
  }, [], .3);
}
function speak() { ra.play(Math.random() < .5 ? 'kits' : 'call', 1); kits.forEach(k => { if (!busy) k.act('Juego', 1.2, () => kitBeside(k)) });
  say("🔊 Beavers talk to each other with whines and whistles. The kits whimper to ask for food!") }

function update(dt) {
  if (tree && tree.userData.fall) { const F = tree.userData.fall;
    if (F.ang < 1.48) { F.v += dt * (1.2 + F.ang * 6); F.ang = Math.min(1.48, F.ang + F.v * dt); tree.userData.top.quaternion.setFromAxisAngle(F.axis, F.ang) }
    else if (!F.done) { F.done = true; F.drop = 0; ra.play('crash', 1) }
    if (F.drop !== undefined && F.drop < 1) { F.drop = Math.min(1, F.drop + dt * 3.5); const top = tree.userData.top; top.position.y = CUT - (CUT - .045) * F.drop * F.drop; const aw = new THREE.Vector3(-F.axis.z, 0, F.axis.x); top.position.x = aw.x * .12 * F.drop; top.position.z = aw.z * .12 * F.drop } }
  if (tree) for (const c of tree.userData.clips) { c.frame.updateWorldMatrix(true, false); c.plane.copy(c.base).applyMatrix4(c.frame.matrixWorld) }
  if (mom && mom.st && mom.st.clip === 'Roer' && tree && Math.random() < dt * 14) spawnChip();
  for (let i = chips.length - 1; i >= 0; i--) { const c = chips[i], u = c.userData; u.life -= dt;
    if (c.position.y > .003 || u.v.y > 0) { u.v.y -= 9.8 * dt; c.position.addScaledVector(u.v, dt); c.rotation.x += dt * 9; c.rotation.z += dt * 7 } else c.position.y = .003;
    if (u.life < 0) { ra.world.remove(c); chips.splice(i, 1) } }
}

function onButton(id) {
  if (id === 'sonido') return speak();
  if (busy) { say("🦫 Wait, she's busy…"); return }
  if (id === 'arbol') ra.ask('arbol', "Tap the floor where you want to put the tree");
  else if (id === 'cola') slap();
  else if (id === 'mamar') nurse();
}
function onTap(id, p) { if (id === 'arbol') placeTree(p) }
function command(c) {
  if (c === 'speak') return speak();
  if (busy && c !== 'stay') { say("🦫 She's busy! Wait a moment."); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); mom.free = false; mom.approach(cp, 1.0, () => { mom.hold('Quieta'); say("🦫 Here she is! Her fur is so thick that water doesn't reach her skin.") }); say("🐾 She heard you! She's coming."); break }
    case 'stay': mom.free = false; mom.hold('Quieta'); say("🧍 She stays still. Walk around her: look at her tail, flat like a paddle!"); break;
    case 'free': mom.free = true; mom.idle(); say("🌿 She wanders around freely."); break;
    case 'sit': case 'lie': mom.free = false; mom.act('Sentarse', 1.0, () => mom.hold('Sentada'), [], .3); say("🪑 She sits on her tail, like on a chair."); break;
    case 'jump': case 'run': say("🦫 On land she's slow… but in the water she swims very fast and can hold her breath for 15 minutes!"); break;
    case 'eat': case 'tree': ra.ask('arbol', "Tap the floor where you want to put the tree"); break;
    case 'slap': slap(); break;
    case 'nurse': nurse(); break;
    case 'kits': kits.forEach(k => k.act('Juego', 1.2, () => k.act('Juego', 1.2, () => kitBeside(k)))); say("🦫 The kits are playing!"); break;
  }
}
