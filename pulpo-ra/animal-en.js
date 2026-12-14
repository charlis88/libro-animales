// Pulpo en realidad aumentada: cambia de color para camuflarse, atrapa un cangrejo con sus brazos
// y suelta su tinta para escapar como un cohete. Con burbujas y rayos de luz, como en el fondo del mar.
import {RA, THREE, rnd} from '../ra-comun/core-en.js?v=1797281547';
import {sea} from '../ra-comun/mar.js?v=1797281547';

let octo = null, octoG = null, crabG = null, crab = null, busy = false, S = null, inks = [], ci = 0, deep = false;
const say = t => ra.msg(t);
const timers = []; const later = (s, fn) => timers.push({t: s, fn});
const TINT = {u: {uTint: {value: new THREE.Color(0xb5523b)}, uMix: {value: 0}}, from: 0, target: 0, t: 1, col0: null, col1: null};
const COLORS = [
  [0xc9b38a, 0.85, '🏖️ Sand color! If it stays still on the sand, you can hardly see it.'],
  [0x6f6a62, 0.85, '🪨 Gray like the rocks! It can even make little bumps on its skin to look like a stone.'],
  [0xe8e2d6, 0.75, '⚪ Pale! That’s how it looks when it’s scared.'],
  [0x8c1d12, 0.8, '🔴 Dark red! That’s how it looks when it’s angry or excited.'],
  [0xb5523b, 0, '🐙 And back to its normal color! It changes color in less than a second.'],
];

const ra = new RA({
  emoji: '🐙', title: "Octopus", theName: "the octopus",
  intro: "Put an octopus on the floor of your room as if it were the bottom of the sea. Watch it change color, give it a crab to catch with its arms, and make it squirt its ink to escape.",
  placeText: "Ready! Tap the floor where you want the octopus to appear",
  sounds: {mar: '../ra-comun/snd/submarino.mp3', chorro: 'splash.mp3', pinzas: '../ra-comun/snd/pinzas.mp3'},
  usdz: 'pulpo.usdz', qlimg: 'pulpo-ql.jpg',
  sizes: {"Real size": 1, "Big": 2.5},
  sizeMsg: {"Big": "🔍 Big, so you can see its suckers."},
  realText: "🐙 This is its real size: with its arms spread out it's about a meter (3 feet) across.",
  viewDist: 1.4, viewH: .5, shadowSpan: .6, groundColor: 0x9a8a68, zoneR: 1.2,
  buttons: [{id: 'color', label: "🎨 Camouflage"}, {id: 'cangrejo', label: "🦀 Crab"}, {id: 'tinta', label: "🖤 Ink"}, {id: 'mar', label: "🌊 Deep sea"}],
  commands: [
    ['color', ['color', 'colores', 'camuflaje', 'camuflate', 'camúflate', 'colour', 'camouflage']],
    ['food', ['cangrejo', 'comida', 'crab', 'food']],
    ['ink', ['tinta', 'escapa', 'huye', 'ink', 'escape']],
    ['deep', ['mar', 'profundo', 'sea', 'deep']],
  ],
  help: "<b>Tell the octopus</b> (English or Spanish):<br>🐾 <b>come</b> / ven · 🧍 <b>stay</b> / quieto · 🌿 <b>free</b> / libre<br>🎨 <b>camouflage</b> / camuflaje · 🦀 <b>crab</b> / cangrejo · 🖤 <b>ink</b> / tinta<br>🌊 <b>deep sea</b> / mar profundo<br><small>Tap 🇺🇸/🇪🇸 to change the language it listens to. With 🦀 you choose where to put the crab: tap the button and then the floor. If you touch the octopus, it changes color!</small>",
  onPlace, onButton, onTap, onFreeTap, command, update,
});
ra.cfg.ready = Promise.all([ra.load('pulpo.glb').then(g => { octoG = g }), ra.load('cangrejo.glb').then(g => { crabG = g })]);
ra.SND.mar.loop = true;

// colour change: keep the skin pattern (brightness) and tint it with the chosen colour
function tintable(obj) {
  obj.traverse(o => { if (!o.isMesh) return; const m = o.material = o.material.clone();
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, TINT.u);
      sh.fragmentShader = 'uniform vec3 uTint; uniform float uMix;\n' + sh.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\n float lum = dot(diffuseColor.rgb, vec3(.299,.587,.114)); vec3 tc = uTint * (0.35 + lum * 1.7); diffuseColor.rgb = mix(diffuseColor.rgb, tc, uMix);') }; m.needsUpdate = true });
}
function tintTo(col, mix) { TINT.col0 = TINT.u.uTint.value.clone(); TINT.col1 = new THREE.Color(col); if (!mix) TINT.col1 = TINT.col0.clone(); TINT.from = TINT.u.uMix.value; TINT.target = mix; TINT.t = 0 }

function onPlace(p, yaw) {
  octo = ra.creature(octoG, {walkSpeed: .12, walk: 'Caminar', turn: 1.2, accel: .3, wander: .4, nose: .3, rad: .3});
  tintable(octo.obj); octo.pos.copy(p); octo.yaw = yaw; octo.home = p.clone(); ra.world.add(octo.obj); octo.to('Quieta', 0);
  S = sea(ra, {radius: 1.4, height: 1.8, bubbleSize: .02}); S.center(p); ra.play('mar', .55);
  say("🐙 An octopus! It has 8 arms full of suckers, 3 hearts and blue blood! Tap 🎨 to see it change color.");
}
const free = () => { busy = ra.busy = false; octo.free = true };
const rest = () => { octo.idle(); octo.st.wait = rnd(6, 10) };

function camo(fromTap) {
  const c = COLORS[ci++ % COLORS.length]; tintTo(c[0], c[1]); say(fromTap && ci === 1 ? "🐙 You touched it and it changed color! " + c[2] : c[2]);
}
// ---------- crab: scuttles sideways; the octopus sneaks up, pounces and wraps it in its arms ----------
function crabAt(p) {
  if (busy) return; if (crab) ra.world.remove(crab);
  crab = new THREE.Group(); const c = ra.prop(crabG); crab.add(c); crab.position.copy(p); crab.rotation.y = rnd(0, 6.28); crab.userData = {t: 0, dir: 1, alive: true}; ra.world.add(crab);
  busy = ra.busy = true; octo.free = false; say("🦀 A crab! It's the octopus's favorite food. Look how it walks sideways…");
  later(2.5, () => { tintTo(0xc9b38a, .8); say("🐙 The octopus turns the color of the sand so the crab can't see it… and creeps closer slowly.");
    octo.approach(crab.position, .25, () => {
      crab.userData.alive = false; ra.play('pinzas', .9); octo.act('Atrapar', 2, () => {
        octo.act('Quieta', 3, () => { tintTo(0xb5523b, 0); free(); rest(); say("😋 It ate it! It cracks the shell with its hard beak, like a parrot's, which is in the middle of its arms.") }, [], .4);
      }, [[1.1, () => { crab.userData.hide = true; tintTo(0x8c1d12, .6) }]], .2);
      say("💥 It caught it! It wraps it in its arms and its suckers hold on tight.");
    }, {});
  });
}
function crabStep(dt) {
  if (!crab) return; const u = crab.userData; u.t += dt;
  if (u.alive) { const s = Math.sin(u.t * 1.3); const side = new THREE.Vector3(Math.cos(crab.rotation.y), 0, -Math.sin(crab.rotation.y)); crab.position.addScaledVector(side, s * .05 * dt); crab.position.y = Math.abs(Math.sin(u.t * 18)) * .003; crab.children[0].rotation.z = Math.sin(u.t * 18) * .04 }
  if (u.hide) { crab.scale.multiplyScalar(Math.max(0, 1 - dt * 1.5)); crab.position.lerp(octo.pos, Math.min(1, dt * 2)); if (crab.scale.x < .05) { ra.world.remove(crab); crab = null } }
}
// ---------- ink: dark cloud left behind, octopus shoots backwards ----------
function ink() {
  if (busy) return; busy = ra.busy = true; octo.free = false; ra.play('chorro', .7); tintTo(0xe8e2d6, .75);
  const back = octo.fwd().multiplyScalar(-1);
  const N = 140, pos = new Float32Array(N * 3), v = []; const o = octo.pos.clone().add(new THREE.Vector3(0, .12, 0));
  for (let i = 0; i < N; i++) { pos.set([o.x, o.y, o.z], i * 3); v.push(new THREE.Vector3(rnd(-1, 1), rnd(-.3, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(.05, .4)).addScaledVector(back, -.1)) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const cloud = new THREE.Points(g, new THREE.PointsMaterial({map: smokeTex(), color: 0x14101a, size: .18 * ra.k, transparent: true, opacity: .9, depthWrite: false})); cloud.frustumCulled = false;
  cloud.userData = {t: 0, v, o}; ra.world.add(cloud); inks.push(cloud);
  say("🖤 Ink! It squirts a black cloud so the enemy can't see it… and shoots away like a rocket!");
  octo.set('jet'); octo.to('Chorro', .2); const p0 = octo.pos.clone(); let t = 0;
  octo.custom = dt => { t += dt; if (t < 1.4) { const v = 1.2 * (1 - t / 1.4); ra.stepMove(octo, back.x * v * dt, back.z * v * dt); octo.yOff = .06 * Math.sin(Math.PI * t / 1.4) } else { octo.custom = null; octo.yOff = 0; octo.to('Quieta', .5);
    later(2, () => { tintTo(0xb5523b, 0); free(); rest(); say("🐙 The danger is gone. To swim fast it pushes water out of a little tube, its \"siphon\". It's like a jet engine!") }) } };
}
let smoke = null;
function smokeTex() {   // soft round puff for the ink cloud
  if (smoke) return smoke; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.5, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return smoke = new THREE.CanvasTexture(c);
}
function inkStep(dt) {
  for (let i = inks.length - 1; i >= 0; i--) { const m = inks[i], u = m.userData; u.t += dt; const a = m.geometry.attributes.position.array;
    const k = 1 - Math.exp(-u.t * 1.6);   // fast burst, then it drifts and spreads slowly
    for (let j = 0; j < u.v.length; j++) { const w = u.v[j]; a[j * 3] = u.o.x + w.x * k * 2 + Math.sin(u.t * .7 + j) * .02 * u.t; a[j * 3 + 1] = u.o.y + w.y * k * 1.2 + .015 * u.t; a[j * 3 + 2] = u.o.z + w.z * k * 2 }
    m.geometry.attributes.position.needsUpdate = true; m.material.size = (.18 + u.t * .05) * ra.k; m.material.opacity = .9 * Math.max(0, 1 - u.t / 7);
    if (u.t > 7) { ra.world.remove(m); inks.splice(i, 1) } }
}
function deepSea() { deep = S.deep(!deep); ra.sun.intensity = deep ? 1.2 : 2.2; say(deep ? "🌊 To the bottom of the sea! During the day it hides in caves among the rocks and comes out to hunt at night." : "☀️ Back to the light.") }

function onFreeTap(p) { if (!octo || busy) return; const l = octo.obj.worldToLocal(ra.world.localToWorld(p.clone())); if (Math.hypot(l.x, l.z) < .45) camo(true) }
function update(dt) {
  for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f() }
  if (!octo) return; S.update(dt); crabStep(dt); inkStep(dt);
  if (TINT.t < 1) { TINT.t = Math.min(1, TINT.t + dt / .7); const e = TINT.t * TINT.t * (3 - 2 * TINT.t); TINT.u.uMix.value = TINT.from + (TINT.target - TINT.from) * e; if (TINT.col0) TINT.u.uTint.value.copy(TINT.col0).lerp(TINT.col1, e) }
}
function onButton(id) {
  if (id === 'mar') return deepSea(); if (id === 'color') return camo();
  if (busy) { say("🐙 Wait, it's busy…"); return }
  if (id === 'cangrejo') ra.ask('cangrejo', "Tap the floor where you want to put the crab"); else if (id === 'tinta') ink();
}
function onTap(id, p) { if (id === 'cangrejo') crabAt(p) }
function command(c) {
  if (c === 'deep') return deepSea(); if (c === 'color') return camo();
  if (busy && c !== 'stay') { say("🐙 It's busy! Wait a moment."); return }
  switch (c) {
    case 'come': { busy = ra.busy = true; octo.free = false; const cp = ra.camFloorPos(); const d = octo.pos.clone().sub(cp).setY(0).normalize(); octo.goto(cp.clone().addScaledVector(d, .8), () => { octo.turnTo(cp, () => { free(); rest() }) }); say("🐾 It's coming toward you, crawling on its 8 arms!"); break }
    case 'stay': octo.free = false; octo.hold('Quieta'); say("🧍 It stays still. Walk around it to see it!"); break;
    case 'free': free(); octo.idle(); say("🌿 Free! It will explore the bottom of the sea."); break;
    case 'food': case 'eat': ra.ask('cangrejo', "Tap the floor where you want to put the crab"); break;
    case 'ink': case 'run': ink(); break;
  }
}
