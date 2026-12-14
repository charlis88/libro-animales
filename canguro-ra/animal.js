// Canguro rojo en realidad aumentada: saltos, cría que sale y entra a la bolsa y mama, pasto, descanso.
import {RA, THREE, attach, detach, rnd} from '../ra-comun/core.js?v=1797267872';

let mom = null, joey = null, momG, joeyG, grass = null, busy = false, joeyTick = null, inPouch = false, xray = null;
const POUCH_OFF = new THREE.Vector3(0, -.173, .152), JOEY_S = .72;
const say = t => ra.msg(t);

const ra = new RA({
  emoji: '🦘', title: 'Canguro rojo de tamaño real', theName: 'al canguro',
  intro: 'Pon a la mamá canguro en tu cuarto o en el patio. ¡Su cría va a su lado y puede meterse en la bolsa. Hazla saltar, dale pasto y mira por dentro de la bolsa cómo la cría toma leche.',
  placeText: '¡Listo! Toca el piso donde quieres que aparezca la canguro',
  sounds: {roo: 'roo.mp3', crunch: 'mordisco.mp3'},
  usdz: 'canguro.usdz', qlimg: 'canguro-ql.jpg',
  viewDist: 4, viewH: 1.5, groundColor: 0xc98f5a,
  buttons: [
    {id: 'pasto', label: '🌾 Pasto'}, {id: 'cria', label: '🦘 Cría'}, {id: 'mamar', label: '🍼 Mamar'},
    {id: 'saltos', label: '💨 Saltos'}, {id: 'descansar', label: '😴 Descansar'},
  ],
  commands: [
    ['grass', ['pasto', 'hierba', 'grama', 'come pasto', 'grass', 'eat grass']],
    ['pouch', ['bolsa', 'a la bolsa', 'entra', 'metete', 'métete', 'pouch', 'get in']],
    ['out', ['sal', 'sal de la bolsa', 'afuera', 'fuera', 'out', 'get out', 'come out']],
    ['nurse', ['mamar', 'mama', 'leche', 'tetero', 'milk', 'nurse']],
    ['scratch', ['rascate', 'ráscate', 'rasca', 'scratch']],
    ['baby', ['bebe', 'bebé', 'cria', 'cría', 'joey', 'baby']],
  ],
  help: '<b>Dile al canguro</b> (español o inglés):<br>🐾 <b>ven</b> / come · 🧍 <b>quieta</b> / stay · 🌿 <b>libre</b> / free<br>🦘 <b>salta</b> / jump · 💨 <b>corre</b> / run<br>🌾 <b>pasto</b> / grass · 🍼 <b>mamar</b> / milk · 😴 <b>échate</b> / lie down<br>👜 <b>bolsa</b> / pouch · 🚪 <b>sal</b> / out (la cría) · 🐾 <b>ráscate</b> / scratch<br>🔊 <b>habla</b> / speak<br><small>Toca 🇪🇸/🇺🇸 para cambiar el idioma que escucha. Con 🌾 eliges el lugar: toca el botón y luego el piso.</small>',
  onPlace, onButton, onTap, command, update,
});
ra.cfg.ready = Promise.all([ra.load('canguro.glb').then(g => { momG = g }), ra.load('canguro_cria.glb').then(g => { joeyG = g })]);

function onPlace(p, yaw) {
  mom = ra.creature(momG, {walk: 'Salto', walkSpeed: 1.3, turn: 2.6, accel: 2.5, wander: 2.5});
  mom.pos.copy(p); mom.yaw = yaw; mom.home = p.clone(); ra.world.add(mom.obj); mom.to('Quieta', 0);
  joey = ra.creature(joeyG, {walk: 'Salto', walkSpeed: .7, turn: 3, accel: 2, wander: 1});
  joey.pos.copy(mom.local(.6, 0, -.1)); joey.yaw = yaw; ra.world.add(joey.obj); joeyBeside();
  ra.play('roo', .8);
  say('🦘 ¡Mira! Una canguro roja con su cría al lado. Dile a la cría "¡a la bolsa!" o usa los botones.');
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
  if (!grass) return; busy = ra.busy = true; say('🌾 ¡Pasto fresco! Va saltando hacia él…');
  mom.approach(grass.position, .78, () => {
    say('🌾 Para comer se apoya en sus manos y en la cola: ¡la cola es como una quinta pata!');
    const ev = []; for (let i = 0; i < 6; i++) ev.push([1 + i * 1.6, () => { ra.play('crunch', .3, 1.2); for (const b of grass.userData.blades) b.scale.y *= .82 }]);
    mom.act('Pastar', 10, () => { busy = ra.busy = false; rest(mom); if (grass) { ra.world.remove(grass); grass = null } say('🦘 ¡Listo! Los canguros pueden pasar mucho tiempo sin tomar agua.') }, ev);
  });
}
function nurse() {
  if (busy) return; busy = ra.busy = true; mom.hold('Quieta'); mom.free = false;
  const go = () => { toPouch('Mamar'); setXray(true); say('🔍 ¡Mira por dentro de la bolsa! La cría toma leche de su mamá. Allí adentro está calientita y segura.');
    mom.act('Quieta', 10, () => { setXray(false); toPouch(); busy = ra.busy = false; mom.free = true; rest(mom); say('🦘 ¡Barriga llena! La cría vive en la bolsa unos 8 meses. Dile "¡sal!" para que salga.') }) };
  if (inPouch) go(); else { say('🍼 La cría va de un salto a la bolsa…'); intoPouch(go) }
}
function hops() { if (busy) return; busy = ra.busy = true; const c = mom.pos.clone(); let k = 0; const R = 1.8;
  const pts = [0, 1, 2, 3, 4].map(i => { const a = mom.yaw + i * 1.4; return c.clone().add(new THREE.Vector3(Math.sin(a) * R, 0, Math.cos(a) * R)) });
  const next = () => { if (k < pts.length) mom.goto(pts[k++], next, {dist: .4}); else mom.goto(c, () => { busy = ra.busy = false; rest(mom) }) };
  next(); ra.play('roo', .5); say('💨 ¡Saltos! Un canguro rojo puede saltar 8 metros de largo y correr a 60 km por hora.') }
function lie() { mom.free = false; mom.hold('Echada'); say('😴 En el calor del día los canguros se echan de lado a descansar en la sombra.') }

function onButton(id) {
  if (busy) { say('🦘 Espera, está ocupada…'); return }
  if (id === 'pasto') ra.ask('pasto', 'Toca el piso donde quieres poner el pasto');
  else if (id === 'cria') { if (inPouch) { outOfPouch(); say('🦘 ¡La cría sale de la bolsa y se queda al lado de su mamá!') } else { say('👜 ¡A la bolsa! La cría se mete de cabeza y luego se da la vuelta.'); intoPouch() } }
  else if (id === 'mamar') nurse();
  else if (id === 'saltos') hops();
  else if (id === 'descansar') lie();
}
function onTap(id, p) { if (id === 'pasto') { if (grass) ra.world.remove(grass); grass = makeGrass(); grass.position.copy(p); ra.world.add(grass); graze() } }
function command(c) {
  if (busy && !['stay', 'speak'].includes(c)) { say('🦘 ¡Está ocupada! Espera un momento.'); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); mom.free = false; ra.play('roo', .6);
      mom.approach(cp, 1.1, () => { mom.hold('Quieta'); say('🦘 ¡Aquí está! Prueba: "salta", "pasto", "a la bolsa"…') }); say('🐾 ¡Te escuchó! Ya viene saltando.'); break }
    case 'stay': mom.free = false; mom.hold('Quieta'); say('🧍 Se queda quieta. Dale la vuelta: ¡mira sus patas largas y su cola gruesa!'); break;
    case 'free': mom.free = true; mom.idle(); say('🌿 Anda libre por ahí.'); break;
    case 'speak': ra.play('roo', 1); mom.act('Rascarse', 1.2, () => rest(mom)); say('🔊 Los canguros hacen gruñidos suaves y tosecitas para hablar entre ellos.'); break;
    case 'sit': mom.free = false; mom.hold('Quieta'); say('🦘 ¡Ya está sentada! Se apoya sobre su cola como si fuera una silla.'); break;
    case 'lie': lie(); break;
    case 'jump': { const f = mom.fwd(); mom.goto(mom.pos.clone().addScaledVector(f, 2.4), () => rest(mom), {dist: .3}); say('🦘 ¡Boing! Salta con sus dos patas al mismo tiempo.'); break }
    case 'run': hops(); break;
    case 'scratch': mom.act('Rascarse', 3, () => rest(mom)); say('🐾 ¡Se rasca! Los canguros también se lamen los brazos para refrescarse.'); break;
    case 'eat': case 'grass': ra.ask('pasto', 'Toca el piso donde quieres poner el pasto'); break;
    case 'nurse': nurse(); break;
    case 'out': if (inPouch) onButton('cria'); break;
    case 'pouch': if (!inPouch) onButton('cria'); break;
    case 'baby': onButton('cria'); break;
  }
}
const _cr = ra.creature.bind(ra); ra.creature = (g, o) => { const c = _cr(g, o); if (g === joeyG) jUpd(c); return c };
