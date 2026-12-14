// Mariposa atlas en realidad aumentada: la oruga come hojas y crece, teje su capullo, y de él sale
// una de las mariposas (polillas) más grandes del mundo, con "cabezas de cobra" en las puntas de las alas.
import {RA, THREE, rnd} from '../ra-comun/core-en.js?v=1797269388';
import {palmMode} from '../ra-comun/palma.js';
import {flyer} from '../ra-comun/vuelo.js?v=1797269388';

let cat = null, catG = null, moth = null, mothG = null, leaf = null, cocoon = null, busy = false, F = null, stage = 'oruga', grow = 1, nextT = 12;
const say = t => ra.msg(t);
const BIG = 2;
const timers = []; const later = (s, fn) => timers.push({t: s, fn});

const ra = new RA({
  emoji: '🦋', title: "Atlas moth", theName: "the caterpillar",
  intro: "Watch the life of the atlas moth in your room: give the caterpillar leaves so it grows, make it spin its cocoon and see one of the biggest moths in the world come out.",
  placeText: "Ready! Tap the floor or the table where you want to put the caterpillar",
  sounds: {selva: 'selva.mp3', munch: 'munch.mp3', aleteo: 'aleteo.mp3', salir: 'salir.mp3'},
  usdz: 'mariposa.usdz', qlimg: 'mariposa-ql.jpg',
  sizes: {"Big": BIG, "Real size": 1, "Giant": 6},
  sizeMsg: {"Big": "🔍 Big, so you can see it well.", "Giant": "😮 Giant! Look at the patterns on its wings."},
  realText: "🦋 This is its real size: its open wings are up to 25 cm (10 inches) wide, like a big plate!",
  viewDist: .7, viewH: .25, shadowSpan: .3, groundColor: 0x6d7a4e, zoneR: .6,
  buttons: [{id: 'mano', label: "🖐️ On your hand"}, {id: 'hoja', label: "🍃 Leaf"}, {id: 'capullo', label: "🐛 Cocoon"}, {id: 'volar', label: "🦋 Fly"}, {id: 'cobra', label: "🐍 Cobra"}],
  commands: [
    ['food', ['hoja', 'comida', 'come hojas', 'leaf', 'food']],
    ['cocoon', ['capullo', 'cocon', 'crisalida', 'crisálida', 'cocoon']],
    ['fly', ['vuela', 'volar', 'fly']],
    ['cobra', ['cobra', 'serpiente', 'alas', 'snake', 'wings']],
  ],
  help: "<b>Tell the caterpillar or the moth</b> (English or Spanish):<br>🐾 <b>come</b> / ven · 🧍 <b>stay</b> / quieta · 🌿 <b>free</b> / libre<br>🍃 <b>leaf</b> / hoja · 🐛 <b>cocoon</b> / capullo · 🦋 <b>fly</b> / vuela · 🐍 <b>snake</b> / cobra<br><small>Tap 🇺🇸/🇪🇸 to change the language it listens to. With 🍃 you choose where to put the leaf: tap the button and then the floor. 📏 changes the size.</small>",
  onPlace, onButton, onTap, onFreeTap, command, update,
});
const P = palmMode(ra, {who: () => (moth || cat), K: 1, fly: () => !!moth, reach: () => moth ? 3 : .8, onClip: 'Quieta', moveClip: () => moth ? 'Volar' : 'Caminar', onOff: () => { if (moth) moth.set('rest') }, onStop: () => { if (moth) moth.set('rest') },
  txt: {start: "🖐️ Put your open hand, palm up, close by. When you see little lights on your fingers, hold still…", seen: "✨ I can see your hand! Keep it open and still for a moment…", jump: "🦋 It’s coming to your hand!", on: "🦋 It’s on your hand! Hold still so it doesn’t get scared. If you move your hand away, it leaves.", off: "👋 You moved your hand away and it climbed down. Put your open hand out again whenever you want.", fail: "😕 Your phone could not turn on the camera to see your hand.", stop: "🖐️ Done, the hand game is over.", far: "🖐️ Bring your hand a little closer."}});   // 🖐️ the animal jumps onto the child's open hand
let cocG = null, leafTex = null;
ra.cfg.ready = Promise.all([ra.load('oruga.glb').then(g => { catG = g }), ra.load('mariposa.glb').then(g => { mothG = g }), ra.load('capullo.glb').then(g => { cocG = g }),
  new THREE.TextureLoader().loadAsync('hoja.webp').then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; leafTex = t })]);
const H = m => m / ra.k;

function newCat(p, yaw) {
  cat = ra.creature(ra.clone(catG), {walkSpeed: .012, walk: 'Caminar', turn: .9, accel: .03, wander: .1, nose: .05, rad: .03, ds: .06});
  cat.pos.copy(p); cat.yaw = yaw; cat.home = p.clone(); ra.world.add(cat.obj); cat.to('Quieta', 0); grow = 1; cat.obj.scale.setScalar(1); stage = 'oruga';
}
function onPlace(p, yaw) {
  newCat(p, yaw); ra.setScale(BIG); ra.play('selva', .35); if (ra.SND.aleteo) ra.SND.aleteo.loop = true;
  say("🐛 An atlas moth caterpillar! It lives in the forests of Asia. Give it leaves with 🍃: it has to eat a lot to grow.");
}
const free = () => { busy = ra.busy = false; nextT = rnd(14, 22) };

// ---------- leaf ----------
// real leaf photo (alpha cut) on a gently cupped surface; bites are holes cut in the shader
const LEAF_L = .11, LEAF_W = LEAF_L * 588 / 1024, MAXB = 16;
function makeLeaf() {
  const geo = new THREE.PlaneGeometry(LEAF_L, LEAF_W, 24, 12), P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), u = x / (LEAF_L / 2), v = y / (LEAF_W / 2);
    P.setXYZ(i, x, .0012 + .0045 * v * v + .0025 * (1 - u * u), -y) }
  geo.computeVertexNormals();
  const bites = []; for (let i = 0; i < MAXB; i++) bites.push(new THREE.Vector3(0, 0, -1));
  const mat = new THREE.MeshStandardMaterial({map: leafTex, alphaTest: .5, roughness: .45, side: THREE.DoubleSide});
  mat.onBeforeCompile = sh => {
    sh.uniforms.bites = {value: bites};
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLeaf;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeaf = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vLeaf; uniform vec3 bites[${MAXB}];`)
      .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
  for (int i = 0; i < ${MAXB}; i++) { vec3 b = bites[i]; if (b.z <= 0.0) continue; vec2 d = vLeaf - b.xy; float an = atan(d.y, d.x);
    float r = b.z * (1.0 + 0.10 * sin(an * 9.0 + b.x * 400.0) + 0.06 * sin(an * 23.0)); if (length(d) < r) discard; }`);
  };
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; m.userData = {bites, n: 0};
  return m;
}
// a bite where the caterpillar's head is, a bit further into the leaf each time
function biteLeaf(L) {
  const u = L.userData; if (u.n >= MAXB) return;
  const head = cat.pos.clone().add(new THREE.Vector3(Math.sin(cat.yaw), 0, Math.cos(cat.yaw)).multiplyScalar(.05 * grow));
  if (!u.edge) { const l = L.worldToLocal(ra.world.localToWorld(head)), a = LEAF_L / 2 * .9, b = LEAF_W / 2 * .9;
    const t = 1 / Math.hypot(l.x / a, l.z / b); u.edge = new THREE.Vector2(l.x * t, l.z * t); u.into = u.edge.clone().negate().normalize() }   // leaf edge facing the caterpillar
  const k = u.n; const c = u.edge.clone().addScaledVector(u.into, k * .0075);
  c.x += rnd(-.004, .004); c.y += rnd(-.004, .004);
  u.bites[k].set(c.x, c.y, .011 + k * .0016); u.n++;
}
function leafAt(p) {
  if (busy) return; if (stage !== 'oruga') { say("🦋 The adult moth doesn't eat anymore: it doesn't even have a mouth! It lives on the fat it stored as a caterpillar."); return }
  if (leaf) ra.world.remove(leaf); leaf = makeLeaf(); leaf.position.copy(p); leaf.rotation.y = rnd(0, 6.28); ra.world.add(leaf); ra.play('salir', .35, 1.4);
  busy = ra.busy = true; cat.free = false; say("🍃 A leaf! There goes the caterpillar… slowly.");
  cat.approach(p, .052 * grow, () => {
    const L = leaf; const bite = () => { if (L) biteLeaf(L) }; const munch = () => ra.play('munch', .9, rnd(.9, 1.1));
    const ev = [[.3, munch], [.6, bite], [1.4, bite], [2.4, munch], [2.6, bite], [3.4, bite]];
    cat.act('Comer', 4, () => cat.act('Comer', 4, () => cat.act('Comer', 4, () => {
      if (L) { L.userData.fade = 1.2 } grow = Math.min(1.45, grow * 1.15); cat.obj.scale.setScalar(grow); free(); cat.free = true; cat.idle();
      say(grow < 1.4 ? "😋 It ate it and grew! Caterpillars grow so much that they change their skin several times, as if their clothes got too small." : "🐛 It's fat and ready! Now tap 🐛 Cocoon so it transforms.");
    }, ev), ev), ev);
    say("😋 Munch, munch! It eats leaves from cinnamon, guava and lemon trees.");
  });
}
// ---------- cocoon and metamorphosis ----------
// real cocoon model (Meshy, length COC_L along local z, head end +z). While spinning it is revealed
// from the tail to the head by a moving clipping plane, first as thin translucent silk, then solid.
const COC_L = .085;
function makeCocoon() {
  const g = new THREE.Group(), o = ra.prop(cocG); g.add(o);
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0), mats = [];
  o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.clippingPlanes = [plane]; m.material.clipShadows = true; m.material.transparent = true; m.material.opacity = .4; mats.push(m.material) } });
  g.userData = {plane, mats, grow: 0}; return g;
}
function cocoonUpdate(dt) {
  const u = cocoon.userData;
  if (u.grow < 1 && stage === 'oruga') {
    u.grow = Math.min(1, u.grow + dt / 7);
    const cut = -COC_L / 2 - .004 + (COC_L + .012) * Math.min(1, u.grow * 1.25);
    const n = new THREE.Vector3(0, 0, -1).transformDirection(cocoon.matrixWorld), pt = cocoon.localToWorld(new THREE.Vector3(0, 0, cut));
    u.plane.setFromNormalAndCoplanarPoint(n, pt);
    for (const m of u.mats) m.opacity = .4 + .6 * Math.max(0, (u.grow - .55) / .45);
  }
  if ((u.grow >= 1 || stage !== 'oruga') && !u.done) { u.done = true; for (const m of u.mats) { m.clippingPlanes = []; m.transparent = false; m.opacity = 1; m.needsUpdate = true } }
  if (u.shake > 0) { u.shake -= dt; cocoon.rotation.z = Math.sin(u.shake * 38) * .1 * Math.min(1, u.shake) } else cocoon.rotation.z = 0;
}
function spin() {
  if (busy) return;
  if (stage === 'mariposa') { restart(); return }
  if (stage !== 'oruga') return;
  ra.renderer.localClippingEnabled = true;
  busy = ra.busy = true; cat.free = false;
  cocoon = makeCocoon(); cocoon.position.copy(cat.pos); cocoon.rotation.y = cat.yaw; cocoon.scale.setScalar(grow * .95); ra.world.add(cocoon); cocoon.updateMatrixWorld(true);
  say("🐛 It spins its cocoon with silk thread that comes out of its mouth… moving its head from side to side, thousands of times!");
  cat.act('Hilar', 7, () => {
    cat.obj.visible = false; stage = 'capullo';
    say("⏳ Inside the cocoon the caterpillar changes completely… it takes about 4 weeks.");
    let n = 0; const day = () => { ra.sun.intensity = n % 2 ? 2.2 : .5; if (++n < 7) later(.6, day); else hatch() }; day();
  });
}
function hatch() {
  ra.sun.intensity = 2.2; say("👀 Something is moving inside the cocoon!"); cocoon.userData.shake = 2.2; ra.play('salir', .7);
  later(2, () => {
    stage = 'mariposa'; const yaw = cocoon.rotation.y, fw = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), sc = cocoon.scale.x;
    const start = cocoon.position.clone().addScaledVector(fw, COC_L * .32 * sc), end = cocoon.position.clone().addScaledVector(fw, COC_L * .5 * sc + .045);
    moth = ra.creature(ra.clone(mothG), {walkSpeed: .05, walk: 'Quieta', turn: 2, accel: .5, wander: 0, nose: .05, rad: .1, ds: .1});
    moth.pos.copy(start); moth.yaw = yaw; moth.home = end.clone(); ra.world.add(moth.obj); moth.set('rest'); moth.to('Plegada', 0); moth.obj.scale.setScalar(.18); moth.free = false;
    F = flyer(ra, moth, {speed: .35, accel: 2, turn: 3, minY: 0, near: .01, bank: .8});
    let crawl = 0, wing = null;   // crawls out of the cocoon's front end, then pumps up its wings
    moth.custom = dt => { if (moth.state === 'fly') { F.update(dt) }
      if (crawl < 1) { crawl = Math.min(1, crawl + dt / 3.5); const e = crawl * crawl * (3 - 2 * crawl); moth.pos.lerpVectors(start, end, e); moth.obj.scale.setScalar(.18 + .12 * e); moth.yOff = .006 * Math.sin(crawl * Math.PI) }
      else if (wing != null && wing < 1) { wing = Math.min(1, wing + dt / 5); moth.obj.scale.setScalar(.3 + .7 * wing * wing * (3 - 2 * wing)) } };
    say("🦋 It's coming out of the cocoon! It pushes with its little legs through the tip.");
    later(3.6, () => { wing = 0; say("🦋 The atlas moth came out! Its wings are crumpled and wet: it pumps them up with liquid through its tiny veins.");
      later(5, () => { moth.to('Quieta', 2.5); moth.obj.scale.setScalar(1); moth.yOff = 0;
        later(2.5, () => { free(); moth.free = true; say("🦋 Look how big it is! It's one of the biggest moths in the world. Tap 🐍 Cobra to see its trick.") }) }) });
  });
}
function restart() {
  if (moth) { ra.world.remove(moth.obj); const i = ra.creatures.indexOf(moth); if (i >= 0) ra.creatures.splice(i, 1); moth = null }
  if (cocoon) { ra.world.remove(cocoon); cocoon = null }
  const p = cat.pos.clone(); ra.world.remove(cat.obj); const i = ra.creatures.indexOf(cat); if (i >= 0) ra.creatures.splice(i, 1);
  newCat(p, rnd(0, 6.28)); say("🐛 Another caterpillar! The mother moth laid little eggs and this caterpillar hatched from one. Give it leaves!");
}
// ---------- the moth ----------
function cobra() {
  if (stage !== 'mariposa') { say("🐛 First the caterpillar has to turn into a moth. Give it leaves and then tap 🐛 Cocoon."); return }
  if (busy || moth.state !== 'rest') return; busy = ra.busy = true;
  moth.to('Cobra', .3); later(3, () => { moth.to('Quieta', .5); free() });
  say("🐍 Look at the tips of its wings! They look like cobra snake heads. If a bird bothers it, it shakes them to scare it away.");
}
function flyLaps(n, then) {
  moth.set('fly'); moth.to('Volar', .3); ra.play('aleteo', .55);
  const pts = []; for (let i = 0; i < n; i++) pts.push(F.randomPoint(.3, 1.2, .9));
  const go = i => { if (i < pts.length) return F.to(pts[i], () => go(i + 1), {speed: .3});
    const l = F.randomPoint(0, 0, .6); l.y = .08; F.to(l, () => F.to(l.clone().setY(0), () => { moth.set('rest'); moth.obj.rotation.z = 0; moth.to('Quieta', .6); ra.stop('aleteo'); then && then() }, {speed: .1, near: .004}), {speed: .25}) };
  go(0);
}
function flyBtn() {
  if (stage !== 'mariposa') { say("🐛 The caterpillar doesn't have wings yet. Give it leaves and then tap 🐛 Cocoon!"); return }
  if (busy || moth.state !== 'rest') return; busy = ra.busy = true;
  say("🦋 Let's fly! It flaps slowly, like a big leaf in the air. Males find females by their smell, with their feathery antennae.");
  flyLaps(5, () => { free(); say("🦋 It landed with its wings open. Adult atlas moths live only one or two weeks.") });
}

function onFreeTap(p) {
  if (busy) return;
  if (stage === 'mariposa' && moth && moth.state === 'rest') { const l = moth.obj.worldToLocal(ra.world.localToWorld(p.clone())); if (Math.hypot(l.x, l.z) < .14) cobra() }
}
function update(dt) {
  for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f() }
  if (leaf && leaf.userData.fade > 0) { const L = leaf; L.userData.fade -= dt; L.material.transparent = true; L.material.opacity = Math.max(0, L.userData.fade / 1.2); if (L.userData.fade <= 0) { ra.world.remove(L); if (leaf === L) leaf = null } }
  if (cocoon) cocoonUpdate(dt);
  if (stage === 'oruga' && cocoon && cat.obj.visible) cat.obj.scale.setScalar(THREE.MathUtils.lerp(cat.obj.scale.x, grow * .62, Math.min(1, dt * .4)));   // shrinks into a pupa while spinning
  if (busy || stage !== 'mariposa' || !moth || !moth.free || moth.state !== 'rest') return;
  if ((nextT -= dt) < 0) { if (Math.random() < .6) flyBtn(); else cobra() }   // free: now and then flies around or shows its wings
}
function onButton(id) {
  if (id === 'mano') return P.toggle(); if (P.active) P.stop();
  if (busy) { say("🦋 Wait a moment…"); return }
  if (id === 'hoja') { if (stage === 'oruga') ra.ask('hoja', "Tap the floor or the table where you want to put the leaf"); else leafAt(null) }
  else if (id === 'capullo') spin(); else if (id === 'volar') flyBtn(); else if (id === 'cobra') cobra();
}
function onTap(id, p) { if (id === 'hoja') leafAt(p) }
function command(c) {
  if (busy && c !== 'stay') { say("🦋 It's busy! Wait a moment."); return }
  const me = stage === 'mariposa' ? moth : cat;
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); const d = me.pos.clone().sub(cp).setY(0).normalize(); const t = cp.clone().addScaledVector(d, H(.5));
      if (stage === 'oruga') { busy = ra.busy = true; cat.free = false; cat.goto(t, () => { free(); cat.free = true }); say("🐾 It's coming toward you… at caterpillar speed!") }
      else if (stage === 'mariposa' && moth.state === 'rest') { busy = ra.busy = true; moth.set('fly'); moth.to('Volar', .3); ra.play('aleteo', .55); F.to(t.clone().setY(.1), () => F.to(t, () => { moth.set('rest'); moth.obj.rotation.z = 0; moth.to('Quieta', .5); ra.stop('aleteo'); free() }, {speed: .1, near: .004}), {speed: .3}); say("🐾 It's flying toward you!") }
      break }
    case 'stay': me.free = false; if (stage === 'oruga') cat.hold('Quieta'); say("🧍 It stays still. Walk around it to see it!"); break;
    case 'free': me.free = true; if (stage === 'oruga') cat.idle(); nextT = 4; say("🌿 Free!"); break;
    case 'food': case 'eat': onButton('hoja'); break;
    case 'cocoon': spin(); break;
    case 'fly': case 'run': case 'jump': flyBtn(); break;
    case 'cobra': cobra(); break;
  }
}
