// Jirafa en realidad aumentada: hojas de acacia en lo alto (lengua larga), beber abriendo las patas, cría que mama, galope.
import {RA, THREE, attach, detach, rnd} from '../ra-comun/core.js?v=1797281695';
import {snoutOf, udder, latch, milk} from '../ra-comun/leche.js?v=5';

let UD = null, mom = null, calf = null, momG, calfG, acaciaG, troncoG, aguaG;
let tree = null, trough = null, busy = false, tongue = null, tongueOut = 0;
const MOUTH_HI = {y: 4.85, z: 1.44}, MOUTH_LO = {y: .78, z: 1.17};   // from rig/jirafa.py (browse / drink poses)
const say = t => ra.msg(t);

const ra = new RA({
  emoji: '🦒', title: 'Jirafa de tamaño real', theName: 'a la jirafa',
  intro: 'Pon a la mamá jirafa y a su cría. ¡Mide casi 5 metros! Ponle un árbol de acacia para que coma con su lengua larga, dale agua y deja que la cría tome leche.',
  placeText: '¡Listo! Toca el piso donde quieres que aparezca la jirafa (mejor afuera, ¡es muy alta!)',
  sounds: {hum: 'hum.mp3', snort: 'snort.mp3', splash: 'splash.mp3', crunch: 'mordisco.mp3', pasos: '../ra-comun/snd/pasos2.mp3', galope: '../ra-comun/snd/galope.mp3', hojas: '../ra-comun/snd/hojas.mp3', beber: '../ra-comun/snd/beber.mp3', mamar: '../ra-comun/snd/mamar.mp3'},
  steps: [{snd: 'pasos', who: () => mom, vol: .5, run: {snd: 'galope', vol: .8}}, {snd: 'pasos', who: () => calf, vol: .25}],
  usdz: 'jirafa.usdz', qlimg: 'jirafa-ql.jpg',
  sizes: {'Tamaño real': 1, 'Tamaño casa': .38},
  realText: '🦒 ¡Casi 5 metros! Es el animal más alto del mundo: podría mirar por la ventana de un segundo piso.',
  viewDist: 11, viewH: 4.6, shadowSpan: 1.8, groundColor: 0xc8b27a,
  buttons: [
    {id: 'hojas', label: '🌿 Hojas'}, {id: 'agua', label: '💧 Agua'}, {id: 'mamar', label: '🍼 Mamar'},
    {id: 'galope', label: '💨 Galope'}, {id: 'sonido', label: '🔊 Sonido'},
  ],
  commands: [
    ['leaves', ['hojas', 'hoja', 'arbol', 'árbol', 'acacia', 'leaves', 'leaf', 'tree']],
    ['drink', ['bebe', 'toma agua', 'agua', 'tienes sed', 'drink', 'water']],
    ['nurse', ['mamar', 'mama', 'leche', 'tetero', 'milk', 'nurse']],
    ['baby', ['bebe ven', 'bebé ven', 'bebe', 'bebé', 'cria', 'cría', 'hijo', 'baby', 'calf']],
    ['tongue', ['lengua', 'saca la lengua', 'tongue']],
    ['run', ['galopa', 'galope', 'gallop']],
  ],
  help: '<b>Dile a la jirafa</b> (español o inglés):<br>🐾 <b>ven</b> / come · 🧍 <b>quieta</b> / stay · 🌿 <b>libre</b> / free<br>🌿 <b>hojas</b> / leaves · 💧 <b>bebe</b> / drink · 👅 <b>lengua</b> / tongue<br>🍼 <b>mamar</b> / milk · 🦒 <b>bebé</b> / baby · 💨 <b>corre</b> / run<br>🔊 <b>habla</b> / speak · 🦘 <b>salta</b> / jump · 😴 <b>duerme</b> / sleep<br><small>Toca 🇪🇸/🇺🇸 para cambiar el idioma que escucha. Con 🌿 y 💧 eliges el lugar: toca el botón y luego el piso. 📏 cambia el tamaño.</small>',
  onPlace, onButton, onTap, command, update,
});
ra.cfg.ready = Promise.all([
  ra.load('jirafa.glb').then(g => { momG = g }), ra.load('jirafa_cria.glb').then(g => { calfG = g }), ra.load('acacia.glb').then(g => { acaciaG = g }), ra.load('tronco.glb').then(g => { troncoG = g }), ra.load('abrevadero.glb').then(g => { aguaG = g }),
]);

function onPlace(p, yaw) {
  mom = ra.creature(momG, {walkSpeed: .7, run: 'Galope', runSpeed: 4.2, turn: .9, accel: .8, wander: 4});
  mom.pos.copy(p); mom.yaw = yaw; mom.home = p.clone(); ra.world.add(mom.obj); mom.to('Quieta', 0);
  calf = ra.creature(calfG, {walkSpeed: .27, run: 'Galope', runSpeed: 1.6, turn: 2, accel: 1.4, wander: 2, once: ['Brinco']});
  UD = udder(mom, {pos: [0, 1.9, -.95], size: [.075, .045, .085], teatLen: .035, teatR: .011, skin: true, color: 0xf0e2cf, teatColor: 0xe0bfae});   // udder between the hind legs
  calf.pos.copy(mom.local(1.4, 0, -.6)); calf.yaw = yaw; ra.world.add(calf.obj); calf.to('Quieta', 0); calfFollow();
  // purple tongue (giraffes have a 45-50 cm dark tongue)
  const tg = new THREE.Mesh(new THREE.CapsuleGeometry(.035, .4, 6, 12).rotateX(Math.PI / 2).translate(0, 0, .22), new THREE.MeshStandardMaterial({color: 0x3a2744, roughness: .45}));
  tg.scale.set(1, .6, .001); tongue = tg; ra.world.add(tg); attach(ra, tg, mom, 'head', new THREE.Vector3(0, -.15, .62), new THREE.Euler(.25, 0, 0));
  ra.play('snort', .8);
  say('🦒 ¡Mira hacia arriba! Una jirafa con su cría. Dile "¡ven!" o usa los botones.');
}
function calfFollow() { calf.set('follow', {get: () => mom.local(1.5, 0, -.7), near: .5}) }
function update(dt) {
  if (!mom) return;
  // tongue out while browsing, in otherwise
  const want = mom.curName === 'Ramonear' || mom.st.clip === 'Lengua' ? .6 + .4 * Math.sin(performance.now() / 260) : 0;
  tongueOut += (want - tongueOut) * Math.min(1, dt * 6); tongue.scale.z = Math.max(.001, tongueOut); tongue.visible = tongueOut > .02;
  // keep the calf out of mom's legs
  if (calf.state === 'act') return;
  const f = mom.fwd(), d = calf.pos.clone().sub(mom.pos); let x = d.x * f.z - d.z * f.x, z = d.x * f.x + d.z * f.z;
  if (z > -2.1 && z < 1.0 && Math.abs(x) < .75 && calf.state !== 'goto') { x = (x >= 0 ? 1 : -1) * .75; calf.pos.set(mom.pos.x + f.z * x + f.x * z, 0, mom.pos.z - f.x * x + f.z * z) }
}

// ---------- props ----------
function makeTree() {
  const g = new THREE.Group(), H = MOUTH_HI.y + .15;
  const trunk = ra.prop(troncoG); trunk.scale.set(2.2, H, 2.2); g.add(trunk);   // real acacia trunk (Meshy), leaf clumps on top
  const crown = new THREE.Group(); crown.position.y = H - .45; g.add(crown); g.userData.crown = crown; g.userData.leaves = [];
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const lf = ra.prop(acaciaG); lf.scale.setScalar(1.35); lf.position.set(Math.cos(a) * .75, rnd(0, .25), Math.sin(a) * .75); lf.rotation.y = -a; crown.add(lf); g.userData.leaves.push(lf) }
  return g
}
function makeTrough() { const g = ra.prop(aguaG); g.scale.set(.65, 1, .65); g.rotation.y = rnd(0, 6.28); return g }   // stone water trough (Meshy), water inside the model

// ---------- actions ----------
function rest(c) { c.idle(); c.st.wait = rnd(8, 12) }
function browse() {
  if (!tree) return; busy = ra.busy = true; say('🌿 ¡Hojas de acacia! Su comida favorita…');
  const tp = tree.position.clone(); const d = mom.pos.clone().sub(tp); d.y = 0; d.normalize();
  const edge = tp.clone().addScaledVector(d, .85);
  mom.approach(edge, MOUTH_HI.z, () => {
    say('👅 Enrolla su lengua de casi medio metro alrededor de las hojas… ¡y no le importan las espinas!');
    const leaves = tree.userData.leaves; const near = leaves.slice().sort((a, b) => a.getWorldPosition(new THREE.Vector3()).distanceTo(mom.obj.position) - b.getWorldPosition(new THREE.Vector3()).distanceTo(mom.obj.position)).slice(0, 3);
    const ev = []; for (let i = 0; i < 6; i++) ev.push([1.5 + i * 2.4, () => { ra.play('crunch', .35, .8); ra.play('hojas', .6); for (const l of near) l.scale.multiplyScalar(.88) }]);
    mom.act('Ramonear', 16, () => { busy = ra.busy = false; rest(mom); say('🦒 ¡Qué rico! Una jirafa come hasta 30 kilos de hojas al día.') }, ev);
  });
}
function drink() {
  if (!trough) return; busy = ra.busy = true; say('💧 Va a tomar agua…');
  mom.approach(trough.position, MOUTH_LO.z, () => {
    say('💧 Para beber tiene que abrir mucho sus patas delanteras. ¡Por eso toma agua solo cada pocos días!');
    mom.act('Beber', 7, () => { busy = ra.busy = false; rest(mom) }, [[2.2, () => ra.play('beber', .8)], [3.6, () => ra.play('splash', .25, 1.3)]]);
  });
}
function nurse() {
  if (busy) return; busy = ra.busy = true; mom.hold('Quieta'); mom.free = false;
  say('🍼 La cría va a tomar leche…');
  const spot = mom.local(.5, 0, -.5);
  calf.goto(spot, () => { calf.turnTo(mom.local(-.15, 0, -1.5), () => {
    const mouth = snoutOf(calf), m0 = mouth.at();
    const tip = UD.userData.teats.reduce((a, t) => t.getWorldPosition(new THREE.Vector3()).distanceTo(m0) < a.getWorldPosition(new THREE.Vector3()).distanceTo(m0) ? t : a);
    const L = latch(ra, calf, mouth, () => tip.getWorldPosition(new THREE.Vector3()), {k: 3, maxY: .04, inside: .03, suck: .008, bend: [['n0', 'x', -.5], ['n1', 'x', -.3]]});
    const M = milk(ra, () => mouth.at(), {every: .9});
    say('🍼 ¡Está mamando de las tetas de su mamá! Ponte debajo de la jirafa y mira hacia arriba: ¡verás las gotitas de leche!');
    ra.playLoop('mamar', .9); calf.act('Mamar', 18, () => { L.stop(); M.stop(); ra.stop('mamar'); busy = ra.busy = false; mom.free = true; rest(mom); calfFollow(); say('🦒 ¡Barriga llena! Ahora la cría quiere jugar.') },
      [[7, () => say('🍼 La cría de jirafa toma leche varias veces al día, ¡hasta un año! Al nacer ya mide casi 2 metros.')]]);
  }) }, {dist: .15});
}
function gallop() {
  if (busy) return; busy = ra.busy = true; const f = mom.fwd(); const tgt = mom.pos.clone().addScaledVector(f, 12);
  say('💨 ¡A galopar! Una jirafa puede correr a 50 km por hora.');
  mom.goto(tgt, () => { mom.goto(mom.home.clone(), () => { busy = ra.busy = false; rest(mom) }, {run: false}) }, {run: true, dist: .6});
}

function onButton(id) {
  if (busy && id !== 'sonido') { say('🦒 Espera, está ocupada…'); return }
  if (id === 'hojas') ra.ask('hojas', 'Toca el piso donde quieres poner el árbol de acacia');
  else if (id === 'agua') ra.ask('agua', 'Toca el piso donde quieres poner el agua');
  else if (id === 'mamar') nurse();
  else if (id === 'galope') gallop();
  else if (id === 'sonido') { ra.play('hum', 1); say('🔊 Las jirafas son muy calladas… pero de noche hacen un zumbido grave, ¡mmmm!') }
}
function onTap(id, p) {
  if (id === 'hojas') { if (tree) ra.world.remove(tree); tree = makeTree(); tree.position.copy(p); ra.world.add(tree); browse() }
  else if (id === 'agua') { if (trough) ra.world.remove(trough); trough = makeTrough(); trough.position.copy(p); ra.world.add(trough); drink() }
}
function command(c) {
  if (busy && !['stay', 'speak'].includes(c)) { say('🦒 ¡Está ocupada! Espera un momento.'); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); mom.free = false; ra.play('snort', .6);
      mom.approach(cp, 2.6, () => { mom.hold('Quieta'); say('🦒 ¡Aquí está! Mira hacia arriba: ¡qué cuello tan largo!') }); say('🐾 ¡Te escuchó! Ya viene.'); break }
    case 'stay': mom.free = false; mom.hold('Quieta'); say('🧍 Se queda quieta. Dale la vuelta: cada jirafa tiene manchas distintas, ¡como una huella digital!'); break;
    case 'free': mom.free = true; mom.idle(); calfFollow(); say('🌿 Anda libre por ahí con su cría.'); break;
    case 'speak': onButton('sonido'); break;
    case 'tongue': mom.free = false; mom.act('Ramonear', 6, () => mom.hold('Quieta')); say('👅 ¡Mira su lengua! Es oscura para que no se queme con el sol.'); break;
    case 'sit': case 'lie': mom.free = false; mom.hold('Quieta'); say('😴 Las jirafas casi siempre descansan de pie, y duermen ¡menos de 2 horas al día!'); break;
    case 'jump': calf.act('Brinco', 1.2, () => calfFollow()); say('🦒 La jirafa grande no salta… ¡pero su cría sí, cuando juega!'); break;
    case 'run': gallop(); break;
    case 'eat': case 'leaves': ra.ask('hojas', 'Toca el piso donde quieres poner el árbol de acacia'); break;
    case 'drink': if (trough) drink(); else ra.ask('agua', 'Toca el piso donde quieres poner el agua'); break;
    case 'nurse': nurse(); break;
    case 'baby': calf.goto(ra.camFloorPos().lerp(calf.pos, .5), () => calf.act('Brinco', 1.2, () => calfFollow())); say('🦒 ¡La cría viene a verte!'); break;
  }
}
