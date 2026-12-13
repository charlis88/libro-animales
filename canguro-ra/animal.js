// Canguro rojo en realidad aumentada: saltos, cría que sale y entra a la bolsa y mama, pasto, boxeo.
import {RA, THREE, attach, detach, rnd} from '../ra-comun/core.js';

let mom = null, joey = null, momG, joeyG, grass = null, busy = false, joeyTick = null, inPouch = true;
const POUCH_OFF = new THREE.Vector3(0, -.173, .152), JOEY_S = .72;
const say = t => ra.msg(t);

const ra = new RA({
  emoji: '🦘', title: 'Canguro rojo de tamaño real', theName: 'al canguro',
  intro: 'Pon a la mamá canguro en tu cuarto o en el patio. ¡Lleva a su cría en la bolsa! Hazla saltar, dale pasto, deja que la cría salga a jugar y que tome leche.',
  placeText: '¡Listo! Toca el piso donde quieres que aparezca la canguro',
  sounds: {roo: 'roo.mp3', crunch: 'mordisco.mp3'},
  usdz: 'canguro.usdz', qlimg: 'canguro-ql.jpg',
  viewDist: 4, viewH: 1.5, groundColor: 0xc98f5a,
  buttons: [
    {id: 'pasto', label: '🌾 Pasto'}, {id: 'cria', label: '🦘 Cría'}, {id: 'mamar', label: '🍼 Mamar'},
    {id: 'saltos', label: '💨 Saltos'}, {id: 'boxeo', label: '🥊 Boxeo'},
  ],
  commands: [
    ['grass', ['pasto', 'hierba', 'grama', 'come pasto', 'grass', 'eat grass']],
    ['box', ['boxea', 'boxeo', 'pelea', 'patada', 'box', 'boxing', 'fight', 'kick']],
    ['pouch', ['bolsa', 'a la bolsa', 'entra', 'metete', 'métete', 'pouch', 'get in']],
    ['out', ['sal', 'sal de la bolsa', 'afuera', 'fuera', 'out', 'get out', 'come out']],
    ['nurse', ['mamar', 'mama', 'leche', 'tetero', 'milk', 'nurse']],
    ['scratch', ['rascate', 'ráscate', 'rasca', 'scratch']],
    ['baby', ['bebe', 'bebé', 'cria', 'cría', 'joey', 'baby']],
  ],
  help: '<b>Dile al canguro</b> (español o inglés):<br>🐾 <b>ven</b> / come · 🧍 <b>quieta</b> / stay · 🌿 <b>libre</b> / free<br>🦘 <b>salta</b> / jump · 💨 <b>corre</b> / run · 🥊 <b>boxea</b> / box<br>🌾 <b>pasto</b> / grass · 🍼 <b>mamar</b> / milk · 😴 <b>échate</b> / lie down<br>👜 <b>bolsa</b> / pouch · 🚪 <b>sal</b> / out (la cría) · 🐾 <b>ráscate</b> / scratch<br>🔊 <b>habla</b> / speak<br><small>Toca 🇪🇸/🇺🇸 para cambiar el idioma que escucha. Con 🌾 eliges el lugar: toca el botón y luego el piso.</small>',
  onPlace, onButton, onTap, command, update,
});
ra.cfg.ready = Promise.all([ra.load('canguro.glb').then(g => { momG = g }), ra.load('canguro_cria.glb').then(g => { joeyG = g })]);

function onPlace(p, yaw) {
  mom = ra.creature(momG, {walk: 'Salto', walkSpeed: 1.3, turn: 2.6, accel: 2.5, wander: 2.5});
  mom.pos.copy(p); mom.yaw = yaw; mom.home = p.clone(); ra.world.add(mom.obj); mom.to('Quieta', 0);
  joey = ra.creature(joeyG, {walk: 'Salto', walkSpeed: .7, turn: 3, accel: 2, wander: 1});
  ra.world.add(joey.obj); toPouch();
  ra.play('roo', .8);
  say('🦘 ¡Mira! Una canguro roja… ¡y su cría asoma la cabeza por la bolsa! Dile "¡ven!" o usa los botones.');
}
// joey in / out of the pouch
const jUpd = joey => { const u = joey.update.bind(joey); joey.update = dt => { if (joeyTick) { joey.mixer.update(dt); return } u(dt) } };
function toPouch(clip = 'EnBolsa') {
  if (joeyTick) detach(ra, joeyTick); inPouch = true; joey.obj.scale.setScalar(JOEY_S); joey.hold(clip); joey.to(clip, .2);
  joeyTick = attach(ra, joey.obj, mom, 'hips', POUCH_OFF);
}
function outOfPouch() {
  if (!inPouch) return; detach(ra, joeyTick); joeyTick = null; inPouch = false;
  joey.obj.scale.setScalar(1); joey.pos.copy(mom.local(0, 0, .55)); joey.yaw = mom.yaw;
  joey.act('Salto', .62, () => { joey.goto(mom.local(rnd(-1, 1), 0, rnd(1, 1.6)), () => joeyPlay()) });
}
function joeyPlay() { if (inPouch) return; joey.free = true; joey.home = mom.pos.clone(); joey.idle(); joey.st.wait = rnd(3, 6) }
function update() {
  if (!joey || inPouch || joey.state !== 'idle' || busy) return;
  // a joey never goes far from mom
  if (joey.pos.distanceTo(mom.pos) > 3.5) joey.goto(mom.local(rnd(-.8, .8), 0, 1), () => joeyPlay());
}

function makeGrass() {
  const g = new THREE.Group(); g.userData.blades = [];
  for (let i = 0; i < 90; i++) { const h = rnd(.18, .42); const m = new THREE.Mesh(new THREE.ConeGeometry(.012, h, 4).translate(0, h / 2, 0), new THREE.MeshStandardMaterial({color: new THREE.Color().setHSL(rnd(.2, .28), .55, rnd(.28, .42)), roughness: 1}));
    const a = rnd(0, 6.28), r = Math.sqrt(Math.random()) * .2; m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); m.rotation.set(rnd(-.35, .35), rnd(0, 6), rnd(-.35, .35)); m.castShadow = true; g.add(m); g.userData.blades.push(m) }
  return g
}
function rest(c) { c.idle(); c.st.wait = rnd(7, 11) }
function graze() {
  if (!grass) return; busy = ra.busy = true; say('🌾 ¡Pasto fresco! Va saltando hacia él…');
  mom.approach(grass.position, .78, () => {
    say('🌾 Para comer se apoya en sus manos y en la cola: ¡la cola es como una quinta pata!');
    const ev = []; for (let i = 0; i < 6; i++) ev.push([1 + i * 1.6, () => { ra.play('crunch', .3, 1.2); for (const b of grass.userData.blades) b.scale.y *= .82 }]);
    mom.act('Pastar', 10, () => { busy = ra.busy = false; rest(mom); if (grass) { ra.world.remove(grass); grass = null } say('🦘 ¡Listo! Los canguros pueden pasar mucho tiempo sin tomar agua.') }, ev);
  });
}
function nurse() {
  if (busy) return; busy = ra.busy = true; mom.hold('Quieta'); mom.free = false;
  const go = () => { toPouch('Mamar'); say('🍼 La cría mete la cabeza en la bolsa y toma leche. ¡Allí adentro está calientita!');
    mom.act('Quieta', 9, () => { toPouch(); busy = ra.busy = false; mom.free = true; rest(mom); say('🦘 ¡Barriga llena! La cría vive en la bolsa unos 8 meses.') }) };
  if (inPouch) go();
  else { say('🍼 La cría va de un salto a la bolsa…'); joey.goto(mom.local(0, 0, .6), () => { joey.act('Salto', .62, go) }, {dist: .2}) }
}
function hops() { if (busy) return; busy = ra.busy = true; const c = mom.pos.clone(); let k = 0; const R = 1.8;
  const pts = [0, 1, 2, 3, 4].map(i => { const a = mom.yaw + i * 1.4; return c.clone().add(new THREE.Vector3(Math.sin(a) * R, 0, Math.cos(a) * R)) });
  const next = () => { if (k < pts.length) mom.goto(pts[k++], next, {dist: .4}); else mom.goto(c, () => { busy = ra.busy = false; rest(mom) }) };
  next(); ra.play('roo', .5); say('💨 ¡Saltos! Un canguro rojo puede saltar 8 metros de largo y correr a 60 km por hora.') }
function box() { if (busy) return; mom.act('Boxeo', 2.4, () => rest(mom), [[.9, () => ra.play('roo', .7, .9)]]); say('🥊 Los canguros machos "boxean" apoyados en su cola… ¡y dan patadas muy fuertes!') }

function onButton(id) {
  if (busy) { say('🦘 Espera, está ocupada…'); return }
  if (id === 'pasto') ra.ask('pasto', 'Toca el piso donde quieres poner el pasto');
  else if (id === 'cria') { if (inPouch) { outOfPouch(); say('🦘 ¡La cría salta fuera de la bolsa a jugar!') } else { say('👜 ¡De vuelta a la bolsa!'); joey.goto(mom.local(0, 0, .6), () => joey.act('Salto', .62, () => toPouch()), {dist: .2}) } }
  else if (id === 'mamar') nurse();
  else if (id === 'saltos') hops();
  else if (id === 'boxeo') box();
}
function onTap(id, p) { if (id === 'pasto') { if (grass) ra.world.remove(grass); grass = makeGrass(); grass.position.copy(p); ra.world.add(grass); graze() } }
function command(c) {
  if (busy && !['stay', 'speak'].includes(c)) { say('🦘 ¡Está ocupada! Espera un momento.'); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); mom.free = false; ra.play('roo', .6);
      mom.approach(cp, 1.1, () => { mom.hold('Quieta'); say('🦘 ¡Aquí está! Prueba: "salta", "boxea", "sal de la bolsa"…') }); say('🐾 ¡Te escuchó! Ya viene saltando.'); break }
    case 'stay': mom.free = false; mom.hold('Quieta'); say('🧍 Se queda quieta. Dale la vuelta: ¡mira sus patas largas y su cola gruesa!'); break;
    case 'free': mom.free = true; mom.idle(); if (!inPouch) joeyPlay(); say('🌿 Anda libre por ahí.'); break;
    case 'speak': ra.play('roo', 1); mom.act('Rascarse', 1.2, () => rest(mom)); say('🔊 Los canguros hacen gruñidos suaves y tosecitas para hablar entre ellos.'); break;
    case 'sit': mom.free = false; mom.hold('Quieta'); say('🦘 ¡Ya está sentada! Se apoya sobre su cola como si fuera una silla.'); break;
    case 'lie': mom.free = false; mom.hold('Echada'); say('😴 En el calor del día los canguros se echan de lado a descansar en la sombra.'); break;
    case 'jump': { const f = mom.fwd(); mom.goto(mom.pos.clone().addScaledVector(f, 2.4), () => rest(mom), {dist: .3}); say('🦘 ¡Boing! Salta con sus dos patas al mismo tiempo.'); break }
    case 'run': hops(); break;
    case 'box': box(); break;
    case 'scratch': mom.act('Rascarse', 3, () => rest(mom)); say('🐾 ¡Se rasca! Los canguros también se lamen los brazos para refrescarse.'); break;
    case 'eat': case 'grass': ra.ask('pasto', 'Toca el piso donde quieres poner el pasto'); break;
    case 'nurse': nurse(); break;
    case 'out': if (inPouch) onButton('cria'); break;
    case 'pouch': if (!inPouch) onButton('cria'); break;
    case 'baby': onButton('cria'); break;
  }
}
const _cr = ra.creature.bind(ra); ra.creature = (g, o) => { const c = _cr(g, o); if (g === joeyG) jUpd(c); return c };
