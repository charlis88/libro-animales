// Canguro rojo en realidad aumentada: saltos, cría que sale y entra a la bolsa y mama, pasto, descanso.
import {RA, THREE, attach, detach, rnd} from '../ra-comun/core-en.js?v=1797267872';

let mom = null, joey = null, momG, joeyG, grass = null, busy = false, joeyTick = null, inPouch = false, xray = null;
const POUCH_OFF = new THREE.Vector3(0, -.173, .152), JOEY_S = .72;
const say = t => ra.msg(t);

const ra = new RA({
  emoji: '🦘', title: "Real-size red kangaroo", theName: "the kangaroo",
  intro: "Put the mother kangaroo in your room or yard. Her joey stays beside her and can climb into the pouch. Make her hop, give her grass, and look inside the pouch to see the joey drinking milk.",
  placeText: "Ready! Tap the floor where you want the kangaroo to appear",
  sounds: {roo: 'roo.mp3', crunch: 'mordisco.mp3'},
  usdz: 'canguro.usdz', qlimg: 'canguro-ql.jpg',
  viewDist: 4, viewH: 1.5, groundColor: 0xc98f5a,
  buttons: [
    {id: 'pasto', label: "🌾 Grass"}, {id: 'cria', label: "🦘 Joey"}, {id: 'mamar', label: "🍼 Nurse"},
    {id: 'saltos', label: "💨 Hops"}, {id: 'descansar', label: "😴 Rest"},
  ],
  commands: [
    ['grass', ['pasto', 'hierba', 'grama', 'come pasto', 'grass', 'eat grass']],
    ['pouch', ['bolsa', 'a la bolsa', 'entra', 'metete', 'métete', 'pouch', 'get in']],
    ['out', ['sal', 'sal de la bolsa', 'afuera', 'fuera', 'out', 'get out', 'come out']],
    ['nurse', ['mamar', 'mama', 'leche', 'tetero', 'milk', 'nurse']],
    ['scratch', ['rascate', 'ráscate', 'rasca', 'scratch']],
    ['baby', ['bebe', 'bebé', 'cria', 'cría', 'joey', 'baby']],
  ],
  help: "<b>Tell the kangaroo</b> (English or Spanish):<br>🐾 <b>come</b> / ven · 🧍 <b>stay</b> / quieta · 🌿 <b>free</b> / libre<br>🦘 <b>jump</b> / salta · 💨 <b>run</b> / corre<br>🌾 <b>grass</b> / pasto · 🍼 <b>milk</b> / mamar · 😴 <b>lie down</b> / échate<br>👜 <b>pouch</b> / bolsa · 🚪 <b>out</b> / sal (the joey) · 🐾 <b>scratch</b> / ráscate<br>🔊 <b>speak</b> / habla<br><small>Tap 🇺🇸/🇪🇸 to change the language it listens to. With 🌾 you choose the spot: tap the button and then the floor.</small>",
  onPlace, onButton, onTap, command, update,
});
ra.cfg.ready = Promise.all([ra.load('canguro.glb').then(g => { momG = g }), ra.load('canguro_cria.glb').then(g => { joeyG = g })]);

function onPlace(p, yaw) {
  mom = ra.creature(momG, {walk: 'Salto', walkSpeed: 1.3, turn: 2.6, accel: 2.5, wander: 2.5});
  mom.pos.copy(p); mom.yaw = yaw; mom.home = p.clone(); ra.world.add(mom.obj); mom.to('Quieta', 0);
  joey = ra.creature(joeyG, {walk: 'Salto', walkSpeed: .7, turn: 3, accel: 2, wander: 1});
  joey.pos.copy(mom.local(.6, 0, -.1)); joey.yaw = yaw; ra.world.add(joey.obj); joeyBeside();
  ra.play('roo', .8);
  say("🦘 Look! A red kangaroo with her joey beside her. Tell the joey \"pouch!\" or use the buttons.");
}
// joey in / out of the pouch
const jUpd = joey => { const u = joey.update.bind(joey); joey.update = dt => { if (joeyTick) { joey.mixer.update(dt); return } u(dt) } };
// nursing inside the pouch: joey lower and deeper, tipped head-down towards the teat (seen through the x-ray view)
const NURSE = window.__kn = {off: new THREE.Vector3(0, .06, .17), rot: new THREE.Euler(2.5, 0, 0), s: .55};
function toPouch(clip = 'EnBolsa') {
  if (joeyTick) detach(ra, joeyTick); inPouch = true; const n = clip === 'Mamar'; joey.obj.scale.setScalar(n ? NURSE.s : JOEY_S); joey.hold(clip); joey.to(clip, .2);
  joeyTick = n ? attach(ra, joey.obj, mom, 'hips', NURSE.off, NURSE.rot) : attach(ra, joey.obj, mom, 'hips', POUCH_OFF);
}
window.__kp = toPouch;
function outOfPouch() {
  if (!inPouch) return; detach(ra, joeyTick); joeyTick = null; inPouch = false;
  joey.obj.scale.setScalar(1); joey.pos.copy(mom.local(0, 0, .55)); joey.yaw = mom.yaw;
  joey.act('Salto', .62, () => joeyBeside());
}
// the joey always stays BESIDE its mother (or inside the pouch when told)
function joeyBeside() { if (inPouch) return; joey.set('follow', {get: () => mom.local(.6, 0, -.1), near: .25}) }
function joeyPlay() { joeyBeside() }
function update() {}
// x-ray view: mom turns see-through so the child can look inside the pouch
function setXray(on) {
  if (on && !xray) {
    xray = {mats: []};
    mom.obj.traverse(o => { if (o.isMesh) { xray.mats.push([o, o.material]); const m = o.material.clone(); m.transparent = true; m.opacity = .28; m.depthWrite = false; o.material = m; o.castShadow = false } });
    const lin = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), new THREE.MeshStandardMaterial({color: 0xf2a0a0, roughness: .8, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false}));
    lin.scale.set(.12, .15, .11); ra.world.add(lin); xray.lin = lin; xray.f = attach(ra, lin, mom, 'hips', new THREE.Vector3(0, -.15, .17));
    const nip = new THREE.Mesh(new THREE.SphereGeometry(.012, 10, 8), new THREE.MeshStandardMaterial({color: 0xd9707a})); ra.world.add(nip); xray.nip = nip; xray.f2 = attach(ra, nip, mom, 'hips', new THREE.Vector3(0, -.22, .13));
  } else if (!on && xray) {
    for (const [o, m] of xray.mats) { o.material.dispose(); o.material = m; o.castShadow = true }
    detach(ra, xray.f); detach(ra, xray.f2); ra.world.remove(xray.lin); ra.world.remove(xray.nip); xray = null;
  }
}
function intoPouch(then) {
  if (inPouch) { then && then(); return }
  joey.goto(mom.local(0, 0, .75), () => joey.turnTo(mom.pos, () => joey.act('Salto', .62, () => { toPouch(); then && then() })), {dist: .15});
}

function makeGrass() {
  const g = new THREE.Group(); g.userData.blades = [];
  for (let i = 0; i < 90; i++) { const h = rnd(.18, .42); const m = new THREE.Mesh(new THREE.ConeGeometry(.012, h, 4).translate(0, h / 2, 0), new THREE.MeshStandardMaterial({color: new THREE.Color().setHSL(rnd(.2, .28), .55, rnd(.28, .42)), roughness: 1}));
    const a = rnd(0, 6.28), r = Math.sqrt(Math.random()) * .2; m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); m.rotation.set(rnd(-.35, .35), rnd(0, 6), rnd(-.35, .35)); m.castShadow = true; g.add(m); g.userData.blades.push(m) }
  return g
}
function rest(c) { c.idle(); c.st.wait = rnd(7, 11) }
function graze() {
  if (!grass) return; busy = ra.busy = true; say("🌾 Fresh grass! She hops over to it…");
  mom.approach(grass.position, .78, () => {
    say("🌾 To eat she leans on her hands and her tail: the tail is like a fifth leg!");
    const ev = []; for (let i = 0; i < 6; i++) ev.push([1 + i * 1.6, () => { ra.play('crunch', .3, 1.2); for (const b of grass.userData.blades) b.scale.y *= .82 }]);
    mom.act('Pastar', 10, () => { busy = ra.busy = false; rest(mom); if (grass) { ra.world.remove(grass); grass = null } say("🦘 Done! Kangaroos can go a long time without drinking water.") }, ev);
  });
}
function nurse() {
  if (busy) return; busy = ra.busy = true; mom.hold('Quieta'); mom.free = false;
  const go = () => { toPouch('Mamar'); setXray(true); say("🔍 Look inside the pouch! The joey drinks milk from its mom. In there it's warm and safe.");
    mom.act('Quieta', 10, () => { setXray(false); toPouch(); busy = ra.busy = false; mom.free = true; rest(mom); say("🦘 Full tummy! The joey lives in the pouch for about 8 months. Say \"out!\" so it comes out.") }) };
  if (inPouch) go(); else { say("🍼 The joey jumps into the pouch…"); intoPouch(go) }
}
function hops() { if (busy) return; busy = ra.busy = true; const c = mom.pos.clone(); let k = 0; const R = 1.8;
  const pts = [0, 1, 2, 3, 4].map(i => { const a = mom.yaw + i * 1.4; return c.clone().add(new THREE.Vector3(Math.sin(a) * R, 0, Math.cos(a) * R)) });
  const next = () => { if (k < pts.length) mom.goto(pts[k++], next, {dist: .4}); else mom.goto(c, () => { busy = ra.busy = false; rest(mom) }) };
  next(); ra.play('roo', .5); say("💨 Hops! A red kangaroo can jump 8 meters (26 feet) and run 60 km (37 miles) per hour.") }
function lie() { mom.free = false; mom.hold('Echada'); say("😴 In the heat of the day kangaroos lie on their side to rest in the shade.") }

function onButton(id) {
  if (busy) { say("🦘 Wait, she's busy…"); return }
  if (id === 'pasto') ra.ask('pasto', "Tap the floor where you want to put the grass");
  else if (id === 'cria') { if (inPouch) { outOfPouch(); say("🦘 The joey comes out of the pouch and stays beside its mom!") } else { say("👜 Into the pouch! The joey dives in head first and then turns around."); intoPouch() } }
  else if (id === 'mamar') nurse();
  else if (id === 'saltos') hops();
  else if (id === 'descansar') lie();
}
function onTap(id, p) { if (id === 'pasto') { if (grass) ra.world.remove(grass); grass = makeGrass(); grass.position.copy(p); ra.world.add(grass); graze() } }
function command(c) {
  if (busy && !['stay', 'speak'].includes(c)) { say("🦘 She's busy! Wait a moment."); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); mom.free = false; ra.play('roo', .6);
      mom.approach(cp, 1.1, () => { mom.hold('Quieta'); say("🦘 Here she is! Try: \"jump\", \"grass\", \"pouch\"…") }); say("🐾 She heard you! She's hopping over."); break }
    case 'stay': mom.free = false; mom.hold('Quieta'); say("🧍 She stays still. Walk around her: look at her long feet and her thick tail!"); break;
    case 'free': mom.free = true; mom.idle(); say("🌿 She wanders around freely."); break;
    case 'speak': ra.play('roo', 1); mom.act('Rascarse', 1.2, () => rest(mom)); say("🔊 Kangaroos make soft grunts and little coughs to talk to each other."); break;
    case 'sit': mom.free = false; mom.hold('Quieta'); say("🦘 She's sitting! She leans on her tail as if it were a chair."); break;
    case 'lie': lie(); break;
    case 'jump': { const f = mom.fwd(); mom.goto(mom.pos.clone().addScaledVector(f, 2.4), () => rest(mom), {dist: .3}); say("🦘 Boing! She jumps with both feet at the same time."); break }
    case 'run': hops(); break;
    case 'scratch': mom.act('Rascarse', 3, () => rest(mom)); say("🐾 She scratches! Kangaroos also lick their arms to cool off."); break;
    case 'eat': case 'grass': ra.ask('pasto', "Tap the floor where you want to put the grass"); break;
    case 'nurse': nurse(); break;
    case 'out': if (inPouch) onButton('cria'); break;
    case 'pouch': if (!inPouch) onButton('cria'); break;
    case 'baby': onButton('cria'); break;
  }
}
const _cr = ra.creature.bind(ra); ra.creature = (g, o) => { const c = _cr(g, o); if (g === joeyG) jUpd(c); return c };
