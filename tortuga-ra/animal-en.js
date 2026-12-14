// Tortuga gigante de Galápagos en realidad aumentada: come tuna, se esconde en el caparazón (también si la tocas),
// estira el cuello, y un nido de huevos que el niño ayuda a romper para que nazcan las tortuguitas.
import {RA, THREE, rnd} from '../ra-comun/core-en.js?v=1797275176';

let nestG = null, mom = null, momG = null, babyG = null, tunaG = null, busy = false, tuna = null, nest = null, eggs = [], babies = [], hatchReady = false;
const say = t => ra.msg(t);
const EAT_REACH = .86;   // mouth ahead of the root while eating (m)
const NEGG = 5;

const ra = new RA({
  emoji: '🐢', title: "Real-size giant tortoise", theName: "the giant tortoise",
  intro: "Put a Galápagos giant tortoise in your room or your yard. Give her a cactus pad, touch her so she hides in her shell, and help her baby tortoises hatch.",
  placeText: "Ready! Tap the floor where you want the tortoise to appear",
  sounds: {grr: 'tortuga.mp3', hiss: 'siseo.mp3', crunch: 'mordisco.mp3', pasos: '../ra-comun/snd/pasos2.mp3'},
  steps: [{snd: 'pasos', who: () => mom, vol: .3}],
  usdz: 'tortuga.usdz', qlimg: 'tortuga-ql.jpg',
  sizes: {"Real size": 1, "House size": 0.5},
  realText: "🐢 She's almost 2 meters (6.5 feet) long with her neck stretched out, and she weighs as much as 3 big people!",
  viewDist: 3.5, viewH: 1.1, shadowSpan: .9, groundColor: 0xb59a6e, zoneR: 1.6,
  buttons: [
    {id: 'tuna', label: "🌵 Cactus"}, {id: 'esconder', label: "🐢 Hide"}, {id: 'nido', label: "🥚 Nest"},
    {id: 'estirar', label: "🦒 Neck"}, {id: 'sonido', label: "🔊 Sound"},
  ],
  commands: [
    ['food', ['tuna', 'cactus', 'comida', 'hoja', 'food', 'leaf']],
    ['hide', ['escondete', 'escóndete', 'esconder', 'caparazon', 'caparazón', 'hide', 'shell']],
    ['nest', ['nido', 'huevos', 'huevo', 'nest', 'eggs', 'egg']],
    ['stretch', ['cuello', 'estira', 'estírate', 'estirate', 'arriba', 'neck', 'stretch', 'up']],
    ['babies', ['tortuguitas', 'bebes', 'bebés', 'crias', 'crías', 'babies', 'baby']],
  ],
  help: "<b>Tell the tortoise</b> (English or Spanish):<br>🐾 <b>come</b> / ven · 🧍 <b>stay</b> / quieta · 🌿 <b>free</b> / libre<br>🌵 <b>food</b> / tuna · 🐢 <b>hide</b> / escóndete · 🦒 <b>neck</b> / cuello<br>🥚 <b>nest</b> / nido · 🔊 <b>speak</b> / habla<br><small>Tap 🇺🇸/🇪🇸 to change the language it listens to. With 🌵 and 🥚 you choose the spot: tap the button and then the floor. If you touch the tortoise, she hides! To break an egg, tap it several times.</small>",
  onPlace, onButton, onTap, onFreeTap, command, update,
});
ra.cfg.ready = Promise.all([ra.load('tortuga.glb').then(g => { momG = g }), ra.load('tortuguita.glb').then(g => { babyG = g }), ra.load('tuna.glb').then(g => { tunaG = g }), ra.load('nido.glb').then(g => { nestG = g })]);

function onPlace(p, yaw) {
  mom = ra.creature(momG, {walkSpeed: .16, run: null, turn: .7, accel: .4, wander: 1.2, nose: .95, rad: .5});
  mom.pos.copy(p); mom.yaw = yaw; mom.home = p.clone(); ra.world.add(mom.obj); mom.to('Quieta', 0);
  ra.play('grr', .6);
  say("🐢 A Galápagos giant tortoise! She can live more than 100 years. Say \"come!\" or use the buttons.");
}
const rest = c => { c.idle(); c.st.wait = rnd(7, 11) };
const free = () => { busy = ra.busy = false; mom.free = true };

// ---------- tuna (cactus pad) ----------
function dropTuna(p) {
  if (tuna) ra.world.remove(tuna); tuna = ra.prop(tunaG); tuna.rotation.set(Math.PI / 2 - .15, rnd(0, 6.28), 0); tuna.position.copy(p); tuna.position.y = .03; ra.world.add(tuna);
  busy = ra.busy = true; mom.free = false; say("🌵 A cactus pad! Her favorite food. She goes slowly… tortoises are never in a hurry.");
  mom.approach(p, EAT_REACH, () => {
    const t = tuna; const bite = s => () => { ra.play('crunch', .7, .7); if (t) t.scale.multiplyScalar(s) };
    mom.act('Comer', 6, () => mom.act('Comer', 6, () => { if (t) ra.world.remove(t); if (tuna === t) tuna = null; free(); rest(mom);
      say("😋 She ate it, spines and all! The cactus also gives her water: she can go a year without drinking.") }, [[1.3, bite(.8)], [2.5, bite(.75)], [3.7, bite(.6)]]),
    [[1.3, bite(.88)], [2.5, bite(.88)], [3.7, bite(.85)]]);
    say("🌵 Yum! She has no teeth: she cuts with her hard beak, like scissors.");
  }, {});
}
// ---------- hide in the shell, stretch the neck ----------
function hide(fromTap) {
  if (busy) return; busy = ra.busy = true; mom.free = false; ra.play('hiss', 1);
  say(fromTap ? "🐢 Oh, she got scared! She pulls her head and legs into her shell and lets out a \"ffff!\"." : "🐢 She hides in her shell! Pulling her head in pushes the air out: that's why it sounds \"ffff!\".");
  mom.act('Esconderse', 6, () => { free(); rest(mom); say("🐢 She came out. Her shell is her house: it grows with her all her life.") }, [], .2);
}
function stretch() {
  if (busy) return; busy = ra.busy = true; mom.free = false; ra.play('grr', .5);
  mom.act('Estirar', 4, () => { free(); rest(mom) }, [], .6);
  say("🦒 She stretches her neck up high! That's how she reaches the cactus pads… and shows other tortoises who's the tallest.");
}
function grunt() { ra.play('grr', 1); if (!busy) mom.act('Estirar', 4, () => rest(mom), [], .6);
  say("🔊 Tortoises are almost silent… but big males make this loud sound. And they hiss when they hide!") }

// ---------- nest and eggs (made in code); the child taps to hatch them ----------
function eggTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#f3eee4'; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${170 + rnd(0, 50) | 0},${160 + rnd(0, 50) | 0},${140 + rnd(0, 40) | 0},${rnd(.06, .18)})`; g.fillRect(rnd(0, 256), rnd(0, 128), 1.5, 1.5) }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return {t, c};
}
function drawCracks(egg) {
  const g = egg.userData.tex.c.getContext('2d'); g.strokeStyle = '#5a4a38'; g.lineWidth = 2.4; g.lineCap = 'round';
  for (let n = 0; n < 4; n++) { let x = rnd(0, 256), y = rnd(30, 50); g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += rnd(-14, 14); y += rnd(-9, 9); g.lineTo(x, Math.max(18, Math.min(62, y))) } g.stroke() }
  egg.userData.tex.t.needsUpdate = true;
}
function makeEgg() {   // round like a billiard ball, ~6 cm
  const tex = eggTexture(); const mat = new THREE.MeshStandardMaterial({map: tex.t, roughness: .5, metalness: 0, side: THREE.DoubleSide});
  const o = new THREE.Group(); const R = .03;
  const cup = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, Math.PI * .35, Math.PI * .65), mat);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 6, 0, Math.PI * 2, 0, Math.PI * .35), mat);
  for (const m of [cup, cap]) { m.scale.setScalar(R); m.castShadow = true; m.receiveShadow = true }
  const body = new THREE.Group(); body.add(cup, cap); body.position.y = R * .95; o.add(body);
  o.userData = {tex, cup, cap, body, taps: 0, wob: 0, done: false}; return o;
}
function makeNest(p) {
  const g = new THREE.Group();
  const hole = ra.prop(nestG); hole.rotation.y = rnd(0, 6.28); g.add(hole); g.position.copy(p);   // real 3D hole dug in the soil with the dug-out earth around it
  eggs = [];
  for (let i = 0; i < NEGG; i++) { const e = makeEgg(); const a = i / NEGG * Math.PI * 2 + rnd(-.2, .2), d = i === 0 ? 0 : .085;
    e.position.set(Math.sin(a) * d, .009, Math.cos(a) * d); e.rotation.y = rnd(0, 6.28); e.userData.body.rotation.set(rnd(-.4, .4), 0, rnd(-.4, .4)); g.add(e); eggs.push(e) }
  return g;
}
function placeNest(p) {
  if (nest) ra.world.remove(nest); for (const b of babies) ra.world.remove(b.obj); babies = [];
  nest = makeNest(p); ra.world.add(nest); hatchReady = false; busy = ra.busy = true; mom.free = false;
  say("🥚 A nest! The mother tortoise digs a hole with her back legs and lays eggs as round as little balls.");
  mom.approach(p, .7, () => {
    mom.act('Quieta', 3, () => {
      say("🌞 The sun warms the ground and the eggs take 4 to 8 months to hatch! Let's fast-forward time…");
      setTimeout(() => { if (!nest) return; hatchReady = true; free(); rest(mom);
        ra.guide('👆', "Tap the eggs to help the baby tortoises come out", true); say("👆 Help them! Tap each egg several times to break the shell.") }, 4000);
    }, [], .6);
  });
}
function tapEgg(e) {
  const u = e.userData; if (u.done) return; u.taps++; u.wob = 1; ra.play('crunch', .7, 1.8 + rnd(0, .3)); drawCracks(e); ra.guide(null);
  if (u.taps === 1 && !babies.length) say("🥚 Crack! The baby tortoise breaks the shell with an \"egg tooth\" on the tip of its beak.");
  if (u.taps >= 3) hatch(e);
}
const BSPOT = i => [(i % 2 ? -1 : 1) * (.62 + .1 * (i >> 1)), -.15 - .18 * (i >> 1)];   // beside mom, never on top
function hatch(e) {
  const u = e.userData; u.done = true;
  ra.world.attach(u.cap); u.flyCap = {v: new THREE.Vector3(rnd(-.3, .3), .8, rnd(-.3, .3))};
  const b = ra.creature(ra.clone(babyG), {walkSpeed: .12, turn: 2.5, accel: 1, wander: .3, nose: .05, rad: .04, once: ['Nacer']});
  const p = new THREE.Vector3(); e.getWorldPosition(p); ra.world.worldToLocal(p); b.pos.copy(p); b.yaw = angToCam(p); b.obj.scale.setScalar(.6);
  ra.world.add(b.obj); b.idx = babies.length; babies.push(b);
  let t = 0; b.grow = dt => { t += dt; b.obj.scale.setScalar(Math.min(1, .6 + t * .2)); return t > 2 };
  b.act('Nacer', 2.2, () => { b.obj.scale.setScalar(1); b.pos.addScaledVector(b.fwd(), .05); setTimeout(() => babyFollow(b), 1500) }, [], .2);
  const n = babies.length;
  say(n === 1 ? "🐢 The first baby tortoise hatched! It's as small as your hand… and it will grow to weigh more than 200 kilos (440 pounds)." : n < NEGG ? `🐢 That's ${n} baby tortoises! Tap the other eggs.` : "🐢 They all hatched! In the wild they take care of themselves from day one. Here they walk beside their mom.");
  if (n === NEGG) hatchReady = false;
}
const angToCam = p => { const c = ra.camFloorPos(); return Math.atan2(c.x - p.x, c.z - p.z) };
function babyFollow(b) { const s = BSPOT(b.idx); b.set('follow', {get: () => mom.local(s[0], 0, s[1]), near: .08}) }

function onFreeTap(p) {
  if (nest && hatchReady) {
    let best = null, bd = .15;
    for (const e of eggs) { if (e.userData.done) continue; const w = new THREE.Vector3(); e.getWorldPosition(w); ra.world.worldToLocal(w); const d = Math.hypot(w.x - p.x, w.z - p.z); if (d < bd) { bd = d; best = e } }
    if (best) return tapEgg(best);
  }
  // touching the tortoise (her shell or head on the floor plan) makes her hide
  if (mom && !busy) { const l = mom.obj.worldToLocal(ra.world.localToWorld(p.clone())); const s = mom.obj.scale.x || 1;
    if (Math.abs(l.x) < .55 && l.z > -.95 && l.z < 1.0) return hide(true) }
  if (nest && hatchReady && eggs.some(e => !e.userData.done)) say("👆 Tap right on top of an egg.");
}
function update(dt) {
  for (const e of eggs) { const u = e.userData;
    if (u.wob > 0) { u.wob = Math.max(0, u.wob - dt * 2); e.rotation.z = Math.sin(u.wob * 30) * .3 * u.wob }
    else if (hatchReady && !u.done) e.rotation.z = Math.sin(performance.now() / 160 + e.id) * .05 * (Math.sin(performance.now() / 900 + e.id) > .6 ? 1 : 0);
    if (u.flyCap) { const f = u.flyCap; if (u.cap.position.y > .01 || f.v.y > 0) { f.v.y -= 9.8 * dt; u.cap.position.addScaledVector(f.v, dt); u.cap.rotation.x += dt * 8 } else u.flyCap = null }
  }
  for (const b of babies) if (b.grow && b.grow(dt)) b.grow = null;
}

function onButton(id) {
  if (id === 'sonido') return grunt();
  if (busy) { say("🐢 Wait, she's busy… tortoises do everything calmly!"); return }
  if (id === 'tuna') ra.ask('tuna', "Tap the floor where you want to put the cactus pad");
  else if (id === 'esconder') hide(false);
  else if (id === 'nido') ra.ask('nido', "Tap the floor where you want to put the nest");
  else if (id === 'estirar') stretch();
}
function onTap(id, p) { if (id === 'tuna') dropTuna(p); else if (id === 'nido') placeNest(p) }
function command(c) {
  if (c === 'speak') return grunt();
  if (busy && c !== 'stay') { say("🐢 She's busy! Wait a moment."); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); mom.free = false; mom.approach(cp, 1.3, () => { mom.hold('Quieta'); say("🐢 Here she is! Look at her shell: each plate has rings, like trees.") }); say("🐾 She heard you! She's coming… slowly."); break }
    case 'stay': mom.free = false; mom.hold('Quieta'); say("🧍 She stays still. Walk around her! Her shell is shaped like a saddle."); break;
    case 'free': mom.free = true; mom.idle(); say("🌿 She wanders around freely… at her own pace."); break;
    case 'sit': case 'lie': case 'hide': hide(false); break;
    case 'jump': case 'run': say("🐢 Tortoises don't run or jump! They walk less than half a kilometer (a quarter mile) per hour."); break;
    case 'eat': case 'food': ra.ask('tuna', "Tap the floor where you want to put the cactus pad"); break;
    case 'nest': ra.ask('nido', "Tap the floor where you want to put the nest"); break;
    case 'stretch': stretch(); break;
    case 'babies': if (babies.length) say("🐢 There are the baby tortoises, beside their mom!"); else ra.ask('nido', "Tap the floor where you want to put the nest"); break;
  }
}
