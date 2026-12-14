// Castor en realidad aumentada: roe un árbol hasta tumbarlo, golpe de cola, las crías maman a su lado.
import {RA, THREE, rnd} from '../ra-comun/core.js?v=1797282721';

let mom = null, momG = null, kitG = null, treeG = null, busy = false, kits = [], tree = null, chips = [];
const say = t => ra.msg(t);
const GNAW_REACH = .27;   // sitting mouth ahead of the root (m) + trunk radius

const ra = new RA({
  emoji: '🦫', title: 'Castor de tamaño real', theName: 'al castor',
  intro: 'Pon una mamá castor y sus crías en tu cuarto o en el patio. Ponle un árbol y mira cómo lo roe hasta tumbarlo, haz que golpee con la cola y deja que las crías tomen leche.',
  placeText: '¡Listo! Toca el piso donde quieres que aparezca la castor',
  sounds: {gnaw: 'gnawS.mp3', roer: 'gnaw2.mp3', crack: 'crack.mp3', crash: 'crash.mp3', slap: 'slap.mp3', kits: 'kits.mp3', call: 'beaver.mp3', fall: 'fall.mp3', pasos: '../ra-comun/snd/pasos2.mp3', mamar: '../ra-comun/snd/mamar.mp3'},
  steps: [{snd: 'pasos', who: () => mom, vol: .25}],
  usdz: 'castor.usdz', qlimg: 'castor-ql.jpg',
  sizes: {'Tamaño real': 1, 'Gigante': 2},
  sizeMsg: {'Gigante': '🔍 ¡Castor gigante! Mira de cerca sus dientes naranjas.'},
  realText: '🦫 Mide más de un metro con la cola. ¡Es el roedor más grande de Norteamérica!',
  viewDist: 2.6, viewH: .7, shadowSpan: .7, groundColor: 0x8a9a62, zoneR: 2,
  buttons: [
    {id: 'arbol', label: '🌳 Árbol'}, {id: 'cola', label: '💥 Cola'}, {id: 'mamar', label: '🍼 Mamar'}, {id: 'sonido', label: '🔊 Sonido'},
  ],
  commands: [
    ['tree', ['árbol', 'arbol', 'roe', 'tronco', 'muerde', 'tree', 'chew', 'gnaw']],
    ['slap', ['cola', 'golpe', 'golpea', 'tail', 'slap']],
    ['nurse', ['mamar', 'mama', 'leche', 'tetero', 'milk', 'nurse']],
    ['kits', ['crías', 'crias', 'bebes', 'bebés', 'castorcitos', 'kits', 'babies', 'baby']],
  ],
  help: '<b>Dile a la castor</b> (español o inglés):<br>🐾 <b>ven</b> / come · 🧍 <b>quieta</b> / stay · 🌿 <b>libre</b> / free<br>🌳 <b>árbol</b> / tree · 💥 <b>cola</b> / tail · 🍼 <b>mamar</b> / milk<br>🦫 <b>crías</b> / kits (juegan) · 🪑 <b>siéntate</b> / sit · 🔊 <b>habla</b> / speak<br><small>Toca 🇪🇸/🇺🇸 para cambiar el idioma que escucha. Con 🌳 eliges dónde poner el árbol: toca el botón y luego el piso.</small>',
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
  say('🦫 ¡Una mamá castor con sus dos crías! Mira sus dientes naranjas: ¡tienen hierro y nunca dejan de crecer!');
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
  say('🌳 ¡Un árbol! La castor lo va a roer para usar sus ramas en su casa y en su dique.');
  mom.approach(p, GNAW_REACH, () => {
    mom.act('Sentarse', 1.0, () => {
      say('🦷 ¡A roer! Sus dientes cortan la madera como un cincel. Mira cómo saltan las astillas.');
      const g = () => {}; ra.playLoop('roer', 1);   // continuous wood-gnawing while she bites the trunk
      mom.act('Roer', 8, () => fell(), [[0, g], [.1, () => notch.material.opacity = .4], [3.8, g], [4, () => { notch.material.opacity = .8; notch.scale.set(.75, 1.25, .75) }], [6.5, () => { say('🦫 Ya casi… ¡cuidado, que se va a caer!') }], [7.6, g]], .3);
    }, [], .3);
  });
}
function fell() {
  const T = tree; const away = T.position.clone().sub(mom.pos).setY(0).normalize();
  T.userData.notch.visible = false;
  T.userData.fall = {t: 0, axis: new THREE.Vector3(away.z, 0, -away.x).normalize(), ang: 0, v: 0};
  ra.stop('roer'); ra.play('crack', 1); say('🌲 ¡CRAAAC! ¡Se cayó el árbol! Un castor puede tumbar un árbol pequeño en una sola noche.');
  mom.act('Pararse', 1.0, () => { mom.to('Quieta', .4); free(); rest(mom); kits.forEach(k => k.act('Juego', 1.2, () => kitBeside(k)));
    setTimeout(() => say('🏠 Con troncos, ramas y barro construyen diques en los ríos… ¡y sus casas, que se llaman madrigueras!'), 3500) }, [], .3);
}
function spawnChip() {
  if (!tree) return; const m = new THREE.Mesh(new THREE.BoxGeometry(.012, .004, .02), new THREE.MeshStandardMaterial({color: 0xe3cf98, roughness: .9}));
  m.position.copy(tree.position); m.position.y = .38; const a = rnd(0, 6.28); m.userData.v = new THREE.Vector3(Math.sin(a) * rnd(.3, .7), rnd(.4, 1), Math.cos(a) * rnd(.3, .7));
  m.userData.life = 6; ra.world.add(m); chips.push(m);
}

function slap() {
  if (busy) return; busy = ra.busy = true; mom.free = false;
  mom.act('Cola', 1.6, () => { free(); rest(mom) }, [[.66, () => { ra.play('slap', 1); kits.forEach(k => k.act('Juego', 1.2, () => kitBeside(k))) }]], .3);
  say('💥 ¡PLAF! Golpea el agua con su cola plana para avisar a su familia: "¡Peligro, todos al agua!"');
}
function nurse() {
  if (busy) return; busy = ra.busy = true; mom.free = false; say('🍼 La mamá se sienta para que sus crías tomen leche…');
  mom.act('Sentarse', 1.0, () => {
    mom.hold('Sentada'); let n = 0;
    kits.forEach((k, i) => {
      k.goto(mom.local(i ? -.14 : .14, 0, .30), () => k.turnTo(mom.local(0, 0, -.2), () => {
        if (!i) ra.playLoop('mamar', .45); k.act('Mamar', 10, () => { kitBeside(k); if (++n === kits.length) { ra.stop('mamar'); mom.act('Pararse', 1.0, () => { mom.to('Quieta', .4); free(); rest(mom) }, [], .3);
          say('🦫 ¡Barriguitas llenas! Las crías se quedan con su familia dos años, ayudando a construir la casa.') } });
        if (i === 0) { ra.play('kits', .7); say('🍼 ¡Toman leche! Las crías de castor nacen con pelo y con los ojos abiertos… ¡y nadan desde el primer día!') }
      }), {dist: .06});
    });
  }, [], .3);
}
function speak() { ra.play(Math.random() < .5 ? 'kits' : 'call', 1); kits.forEach(k => { if (!busy) k.act('Juego', 1.2, () => kitBeside(k)) });
  say('🔊 Los castores se hablan con gemidos y silbidos. ¡Las crías lloriquean para pedir comida!') }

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
  if (busy) { say('🦫 Espera, está ocupada…'); return }
  if (id === 'arbol') ra.ask('arbol', 'Toca el piso donde quieres poner el árbol');
  else if (id === 'cola') slap();
  else if (id === 'mamar') nurse();
}
function onTap(id, p) { if (id === 'arbol') placeTree(p) }
function command(c) {
  if (c === 'speak') return speak();
  if (busy && c !== 'stay') { say('🦫 ¡Está ocupada! Espera un momento.'); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); mom.free = false; mom.approach(cp, 1.0, () => { mom.hold('Quieta'); say('🦫 ¡Aquí está! Su pelo es tan espeso que el agua no le llega a la piel.') }); say('🐾 ¡Te escuchó! Ya viene.'); break }
    case 'stay': mom.free = false; mom.hold('Quieta'); say('🧍 Se queda quieta. Dale la vuelta: ¡mira su cola plana como un remo!'); break;
    case 'free': mom.free = true; mom.idle(); say('🌿 Anda libre por ahí.'); break;
    case 'sit': case 'lie': mom.free = false; mom.act('Sentarse', 1.0, () => mom.hold('Sentada'), [], .3); say('🪑 Se sienta sobre su cola, como en una silla.'); break;
    case 'jump': case 'run': say('🦫 En tierra es lenta… ¡pero en el agua nada muy rápido y aguanta 15 minutos sin respirar!'); break;
    case 'eat': case 'tree': ra.ask('arbol', 'Toca el piso donde quieres poner el árbol'); break;
    case 'slap': slap(); break;
    case 'nurse': nurse(); break;
    case 'kits': kits.forEach(k => k.act('Juego', 1.2, () => k.act('Juego', 1.2, () => kitBeside(k)))); say('🦫 ¡Las crías juegan!'); break;
  }
}
