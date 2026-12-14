// Mariposa atlas en realidad aumentada: la oruga come hojas y crece, teje su capullo, y de él sale
// una de las mariposas (polillas) más grandes del mundo, con "cabezas de cobra" en las puntas de las alas.
import {RA, THREE, rnd} from '../ra-comun/core.js';
import {flyer} from '../ra-comun/vuelo.js';

let cat = null, catG = null, moth = null, mothG = null, leaf = null, cocoon = null, busy = false, F = null, stage = 'oruga', grow = 1, nextT = 12;
const say = t => ra.msg(t);
const BIG = 2;
const timers = []; const later = (s, fn) => timers.push({t: s, fn});

const ra = new RA({
  emoji: '🦋', title: 'Mariposa atlas', theName: 'a la oruga',
  intro: 'Mira la vida de la mariposa atlas en tu cuarto: dale hojas a la oruga para que crezca, haz que teje su capullo y ve salir a una de las mariposas más grandes del mundo.',
  placeText: '¡Listo! Toca el piso o la mesa donde quieres poner la oruga',
  sounds: {selva: 'selva.mp3'},
  usdz: 'mariposa.usdz', qlimg: 'mariposa-ql.jpg',
  sizes: {'Grande': BIG, 'Tamaño real': 1, 'Gigante': 6},
  sizeMsg: {'Grande': '🔍 Grande, para verla bien.', 'Gigante': '😮 ¡Gigante! Mira los dibujos de sus alas.'},
  realText: '🦋 Este es su tamaño real: sus alas abiertas miden hasta 25 cm, ¡como un plato grande!',
  viewDist: .7, viewH: .25, shadowSpan: .3, groundColor: 0x6d7a4e, zoneR: .6,
  buttons: [{id: 'hoja', label: '🍃 Hoja'}, {id: 'capullo', label: '🐛 Capullo'}, {id: 'volar', label: '🦋 Volar'}, {id: 'cobra', label: '🐍 Cobra'}],
  commands: [
    ['food', ['hoja', 'comida', 'come hojas', 'leaf', 'food']],
    ['cocoon', ['capullo', 'cocon', 'crisalida', 'crisálida', 'cocoon']],
    ['fly', ['vuela', 'volar', 'fly']],
    ['cobra', ['cobra', 'serpiente', 'alas', 'snake', 'wings']],
  ],
  help: '<b>Dile a la oruga o a la mariposa</b> (español o inglés):<br>🐾 <b>ven</b> / come · 🧍 <b>quieta</b> / stay · 🌿 <b>libre</b> / free<br>🍃 <b>hoja</b> / leaf · 🐛 <b>capullo</b> / cocoon · 🦋 <b>vuela</b> / fly · 🐍 <b>cobra</b> / snake<br><small>Toca 🇪🇸/🇺🇸 para cambiar el idioma que escucha. Con 🍃 eliges dónde poner la hoja: toca el botón y luego el piso. 📏 cambia el tamaño.</small>',
  onPlace, onButton, onTap, onFreeTap, command, update,
});
ra.cfg.ready = Promise.all([ra.load('oruga.glb').then(g => { catG = g }), ra.load('mariposa.glb').then(g => { mothG = g })]);
const H = m => m / ra.k;

function newCat(p, yaw) {
  cat = ra.creature(ra.clone(catG), {walkSpeed: .012, walk: 'Caminar', turn: .9, accel: .03, wander: .1, nose: .05, rad: .03, ds: .06});
  cat.pos.copy(p); cat.yaw = yaw; cat.home = p.clone(); ra.world.add(cat.obj); cat.to('Quieta', 0); grow = 1; cat.obj.scale.setScalar(1); stage = 'oruga';
}
function onPlace(p, yaw) {
  newCat(p, yaw); ra.setScale(BIG); ra.play('selva', .35);
  say('🐛 ¡Una oruga de mariposa atlas! Vive en los bosques de Asia. Dale hojas con 🍃: tiene que comer muchísimo para crecer.');
}
const free = () => { busy = ra.busy = false; nextT = rnd(14, 22) };

// ---------- leaf ----------
function makeLeaf() {
  const s = new THREE.Shape(); s.moveTo(0, -.04); s.bezierCurveTo(.03, -.03, .03, .03, 0, .05); s.bezierCurveTo(-.03, .03, -.03, -.03, 0, -.04);
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 16), new THREE.MeshStandardMaterial({color: 0x3f8a32, roughness: .6, side: THREE.DoubleSide}));
  m.rotation.x = -Math.PI / 2; m.position.y = .001; m.receiveShadow = true;
  const rib = new THREE.Mesh(new THREE.PlaneGeometry(.002, .085), new THREE.MeshStandardMaterial({color: 0x9cc56a, side: THREE.DoubleSide})); rib.rotation.x = -Math.PI / 2; rib.position.set(0, .0015, -.005);
  const g = new THREE.Group(); g.add(m, rib); return g;
}
function leafAt(p) {
  if (busy) return; if (stage !== 'oruga') { say('🦋 La mariposa adulta ya no come: ¡ni siquiera tiene boca! Vive de la grasa que guardó de oruga.'); return }
  if (leaf) ra.world.remove(leaf); leaf = makeLeaf(); leaf.position.copy(p); leaf.rotation.y = rnd(0, 6.28); ra.world.add(leaf);
  busy = ra.busy = true; cat.free = false; say('🍃 ¡Una hoja! Allá va la oruga… despacito.');
  cat.approach(p, .045 * grow, () => {
    const L = leaf; const bite = () => L && L.scale.multiplyScalar(.85);
    cat.act('Comer', 4, () => cat.act('Comer', 4, () => {
      if (L) ra.world.remove(L); if (leaf === L) leaf = null; grow = Math.min(1.45, grow * 1.15); cat.obj.scale.setScalar(grow); free(); cat.free = true; cat.idle();
      say(grow < 1.4 ? '😋 ¡Se la comió y creció! Las orugas crecen tanto que cambian de piel varias veces, como si la ropa les quedara chiquita.' : '🐛 ¡Ya está gorda y lista! Ahora toca 🐛 Capullo para que se transforme.');
    }, [[1, bite], [2.5, bite]]), [[1, bite], [2.5, bite]]);
    say('😋 ¡Ñam, ñam! Come hojas de árboles de canela, guayaba y limón.');
  });
}
// ---------- cocoon and metamorphosis ----------
function makeCocoon() {
  const g = new THREE.Group(); const mat = new THREE.MeshStandardMaterial({color: 0xc9b48a, roughness: .95, transparent: true, opacity: .35});
  const c = new THREE.Mesh(new THREE.SphereGeometry(.03, 24, 16), mat); c.scale.set(.85, .8, 1.7); c.position.y = .022; c.castShadow = true; g.add(c);
  const silk = new THREE.MeshBasicMaterial({color: 0xf3ead8, transparent: true, opacity: .5});
  for (let i = 0; i < 14; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.028, .0006, 4, 24), silk); t.scale.set(.9, 2.1, .85); t.rotation.set(Math.PI / 2 + rnd(-.5, .5), rnd(-.4, .4), rnd(0, 3)); t.position.y = .022; g.add(t) }
  g.userData.mat = mat; return g;
}
function spin() {
  if (busy) return;
  if (stage === 'mariposa') { restart(); return }
  if (stage !== 'oruga') return;
  busy = ra.busy = true; cat.free = false;
  cocoon = makeCocoon(); cocoon.position.copy(cat.pos); cocoon.rotation.y = cat.yaw; cocoon.scale.setScalar(.01); ra.world.add(cocoon);
  say('🐛 Teje su capullo con hilo de seda que sale de su boca… moviendo la cabeza de un lado a otro, ¡miles de vueltas!');
  cat.act('Hilar', 7, () => {
    cat.obj.visible = false; stage = 'capullo';
    say('⏳ Dentro del capullo la oruga se transforma por completo… pasan unas 4 semanas.');
    let n = 0; const day = () => { ra.sun.intensity = n % 2 ? 2.2 : .5; if (++n < 7) later(.6, day); else hatch() }; day();
  });
  cocoon.userData.grow = 0;
}
function hatch() {
  ra.sun.intensity = 2.2; say('👀 ¡Algo se mueve dentro del capullo!'); cocoon.userData.shake = 1.6;
  later(1.6, () => {
    stage = 'mariposa'; const yaw = cocoon.rotation.y; const p = cocoon.position.clone().add(new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(.15));
    moth = ra.creature(ra.clone(mothG), {walkSpeed: .05, walk: 'Quieta', turn: 2, accel: .5, wander: 0, nose: .05, rad: .1, ds: .1});
    moth.pos.copy(p); moth.yaw = yaw; moth.home = p.clone(); ra.world.add(moth.obj); moth.set('rest'); moth.to('Plegada', 0); moth.obj.scale.setScalar(.55); moth.free = false;
    F = flyer(ra, moth, {speed: .35, accel: 2, turn: 3, minY: 0, near: .01, bank: .8});
    moth.custom = dt => { if (moth.state === 'fly') { F.update(dt) } if (moth.userData_grow != null) { moth.userData_grow = Math.min(1, moth.userData_grow + dt / 5); moth.obj.scale.setScalar(.55 + .45 * moth.userData_grow) } };
    moth.userData_grow = 0;
    say('🦋 ¡Salió la mariposa atlas! Sus alas están arrugadas y mojadas: las infla bombeando líquido por sus venitas.');
    later(5, () => { moth.to('Quieta', 2.5); moth.userData_grow = null; moth.obj.scale.setScalar(1); cocoon.userData.fade = 2;
      later(2.5, () => { free(); moth.free = true; say('🦋 ¡Mira qué grande! Es una de las mariposas más grandes del mundo. Toca 🐍 Cobra para ver su truco.') }) });
  });
}
function restart() {
  if (moth) { ra.world.remove(moth.obj); const i = ra.creatures.indexOf(moth); if (i >= 0) ra.creatures.splice(i, 1); moth = null }
  if (cocoon) { ra.world.remove(cocoon); cocoon = null }
  const p = cat.pos.clone(); ra.world.remove(cat.obj); const i = ra.creatures.indexOf(cat); if (i >= 0) ra.creatures.splice(i, 1);
  newCat(p, rnd(0, 6.28)); say('🐛 ¡Otra oruga! La mamá mariposa puso huevitos y de uno nació esta oruga. ¡Dale hojas!');
}
// ---------- the moth ----------
function cobra() {
  if (stage !== 'mariposa') { say('🐛 Primero la oruga tiene que transformarse en mariposa. Dale hojas y luego toca 🐛 Capullo.'); return }
  if (busy || moth.state !== 'rest') return; busy = ra.busy = true;
  moth.to('Cobra', .3); later(3, () => { moth.to('Quieta', .5); free() });
  say('🐍 ¡Mira las puntas de sus alas! Parecen cabezas de serpiente cobra. Si un pájaro la molesta, las sacude para asustarlo.');
}
function flyLaps(n, then) {
  moth.set('fly'); moth.to('Volar', .3);
  const pts = []; for (let i = 0; i < n; i++) pts.push(F.randomPoint(.3, 1.2, .9));
  const go = i => { if (i < pts.length) return F.to(pts[i], () => go(i + 1), {speed: .3});
    const l = F.randomPoint(0, 0, .6); l.y = .08; F.to(l, () => F.to(l.clone().setY(0), () => { moth.set('rest'); moth.obj.rotation.z = 0; moth.to('Quieta', .6); then && then() }, {speed: .1, near: .004}), {speed: .25}) };
  go(0);
}
function flyBtn() {
  if (stage !== 'mariposa') { say('🐛 La oruga todavía no tiene alas. ¡Dale hojas y luego toca 🐛 Capullo!'); return }
  if (busy || moth.state !== 'rest') return; busy = ra.busy = true;
  say('🦋 ¡A volar! Aletea despacito, como una gran hoja en el aire. Los machos encuentran a las hembras por el olor, con sus antenas como plumas.');
  flyLaps(5, () => { free(); say('🦋 Se posó con las alas abiertas. Las mariposas atlas adultas viven solo una o dos semanas.') });
}

function onFreeTap(p) {
  if (busy) return;
  if (stage === 'mariposa' && moth && moth.state === 'rest') { const l = moth.obj.worldToLocal(ra.world.localToWorld(p.clone())); if (Math.hypot(l.x, l.z) < .14) cobra() }
}
function update(dt) {
  for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f() }
  if (cocoon) { const u = cocoon.userData;
    if (stage === 'oruga' || (stage === 'capullo' && u.grow < 1)) { u.grow = Math.min(1, u.grow + dt / 6.5); cocoon.scale.setScalar(.01 + .99 * u.grow * grow); u.mat.opacity = .35 + .6 * u.grow }
    if (stage === 'oruga' && cat.obj.visible) cat.obj.scale.setScalar(THREE.MathUtils.lerp(cat.obj.scale.x, grow * .62, Math.min(1, dt * .4)));   // shrinks into a pupa while spinning
    if (u.fade > 0) { u.fade -= dt; cocoon.traverse(o => { if (o.material) { o.material.transparent = true; o.material.opacity = Math.min(o.material.opacity, Math.max(0, u.fade / 2)) } }); if (u.fade <= 0) { ra.world.remove(cocoon); cocoon = null; return } }
    if (u.shake > 0) { u.shake -= dt; cocoon.rotation.z = Math.sin(u.shake * 40) * .12 * Math.min(1, u.shake) } else cocoon.rotation.z = 0 }
  if (busy || stage !== 'mariposa' || !moth || !moth.free || moth.state !== 'rest') return;
  if ((nextT -= dt) < 0) { if (Math.random() < .6) flyBtn(); else cobra() }   // free: now and then flies around or shows its wings
}
function onButton(id) {
  if (busy) { say('🦋 Espera un momento…'); return }
  if (id === 'hoja') { if (stage === 'oruga') ra.ask('hoja', 'Toca el piso o la mesa donde quieres poner la hoja'); else leafAt(null) }
  else if (id === 'capullo') spin(); else if (id === 'volar') flyBtn(); else if (id === 'cobra') cobra();
}
function onTap(id, p) { if (id === 'hoja') leafAt(p) }
function command(c) {
  if (busy && c !== 'stay') { say('🦋 ¡Está ocupada! Espera un momento.'); return }
  const me = stage === 'mariposa' ? moth : cat;
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); const d = me.pos.clone().sub(cp).setY(0).normalize(); const t = cp.clone().addScaledVector(d, H(.5));
      if (stage === 'oruga') { busy = ra.busy = true; cat.free = false; cat.goto(t, () => { free(); cat.free = true }); say('🐾 ¡Viene hacia ti… a paso de oruga!') }
      else if (stage === 'mariposa' && moth.state === 'rest') { busy = ra.busy = true; moth.set('fly'); moth.to('Volar', .3); F.to(t.clone().setY(.1), () => F.to(t, () => { moth.set('rest'); moth.obj.rotation.z = 0; moth.to('Quieta', .5); free() }, {speed: .1, near: .004}), {speed: .3}); say('🐾 ¡Viene volando hacia ti!') }
      break }
    case 'stay': me.free = false; if (stage === 'oruga') cat.hold('Quieta'); say('🧍 Se queda quieta. ¡Dale la vuelta para verla!'); break;
    case 'free': me.free = true; if (stage === 'oruga') cat.idle(); nextT = 4; say('🌿 ¡Libre!'); break;
    case 'food': case 'eat': onButton('hoja'); break;
    case 'cocoon': spin(); break;
    case 'fly': case 'run': case 'jump': flyBtn(); break;
    case 'cobra': cobra(); break;
  }
}
