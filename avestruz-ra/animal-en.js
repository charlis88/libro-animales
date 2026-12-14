// Avestruz en realidad aumentada: nido con huevos que el niño ayuda a romper, polluelos, piedritas, carrera, baile de alas.
import {RA, THREE, rnd} from '../ra-comun/core-en.js?v=1797275176';

let dad = null, dadG = null, chickG = null, busy = false;
let nestG = null, nest = null, eggs = [], chicks = [], pebbles = null, hatchReady = false;
const say = t => ra.msg(t);
const NEGG = 5, PECK_TIP = {x: -0.175, z: 1.0}, CHICK_PECK = .07;

const ra = new RA({
  emoji: '🪶', title: "Real-size ostrich", theName: "the ostrich",
  intro: "Put the ostrich in your yard or your room. Make a nest: he sits on the eggs to keep them warm and then you help the chicks break the shell. And see how fast he runs!",
  placeText: "Ready! Tap the floor where you want the ostrich to appear",
  sounds: {boom: 'boom.mp3', pio: 'pollitos.mp3', crack: 'mordisco.mp3', pasos: '../ra-comun/snd/pasos2.mp3', carrera: '../ra-comun/snd/carrera.mp3', alas: '../ra-comun/snd/alas.mp3'},
  steps: [{snd: 'pasos', who: () => dad, vol: .4, run: {snd: 'carrera', vol: .8}}],
  usdz: 'avestruz.usdz', qlimg: 'avestruz-ql.jpg',
  sizes: {"Real size": 1, "House size": 0.55},
  realText: "🪶 He's almost 2.5 meters (8 feet) tall! It's the biggest bird in the world.",
  viewDist: 6, viewH: 2.2, shadowSpan: 1.3, groundColor: 0xd8c08a,
  buttons: [
    {id: 'nido', label: "🥚 Nest"}, {id: 'piedras', label: "🪨 Pebbles"}, {id: 'carrera', label: "💨 Race"},
    {id: 'alas', label: "🪶 Wings"}, {id: 'sonido', label: "🔊 Sound"},
  ],
  commands: [
    ['nest', ['nido', 'huevos', 'huevo', 'empolla', 'nest', 'eggs', 'egg']],
    ['stones', ['piedras', 'piedritas', 'piedra', 'stones', 'pebbles', 'rocks']],
    ['wings', ['alas', 'baila', 'baile', 'abre las alas', 'wings', 'dance', 'spread your wings']],
    ['chicks', ['pollitos', 'polluelos', 'bebes', 'bebés', 'crias', 'crías', 'chicks', 'babies']],
  ],
  help: "<b>Tell the ostrich</b> (English or Spanish):<br>🐾 <b>come</b> / ven · 🧍 <b>stay</b> / quieto · 🌿 <b>free</b> / libre<br>💨 <b>run</b> / corre · 🪶 <b>dance</b> / baila · 🔊 <b>speak</b> / habla<br>🥚 <b>nest</b> / nido · 🪨 <b>pebbles</b> / piedritas · 🪑 <b>sit</b> / siéntate<br>🐣 <b>chicks</b> / pollitos (they come with dad)<br><small>Tap 🇺🇸/🇪🇸 to change the language it listens to. With 🥚 and 🪨 you choose the spot: tap the button and then the floor. To break an egg, tap it several times.</small>",
  onPlace, onButton, onTap, onFreeTap, command, update,
});
ra.cfg.ready = Promise.all([ra.load('avestruz.glb').then(g => { dadG = g }), ra.load('avestruz_pollito.glb').then(g => { chickG = g }), ra.load('nido.glb').then(g => { nestG = g })]);

function onPlace(p, yaw) {
  dad = ra.creature(dadG, {walkSpeed: .8, run: 'Carrera', runSpeed: 4.3, turn: 2.2, accel: 2.5, wander: 2.5, nose: .9, rad: .35, once: ['Sentarse', 'Pararse']});
  dad.pos.copy(p); dad.yaw = yaw; dad.home = p.clone(); ra.world.add(dad.obj); dad.to('Quieta', 0);
  ra.play('boom', .7);
  say("🪶 A male ostrich! It's the biggest bird in the world… but it can't fly. Tap 🥚 Nest so he sits on his eggs.");
}
const rest = c => { c.idle(); c.st.wait = rnd(7, 11) };
const free = () => { busy = ra.busy = false; dad.free = true };

// ---------- nest and eggs (made in code) ----------
function eggTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#efe3c6'; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${150 + rnd(0, 60) | 0},${130 + rnd(0, 50) | 0},${100 + rnd(0, 40) | 0},${rnd(.08, .25)})`; g.fillRect(rnd(0, 256), rnd(0, 128), 1.5, 1.5) }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return {t, c};
}
function drawCracks(egg) {   // more cracks for each tap, around the top of the egg (v small = top)
  const g = egg.userData.tex.c.getContext('2d'); g.strokeStyle = '#4a3a28'; g.lineWidth = 2.2; g.lineCap = 'round';
  for (let n = 0; n < 4; n++) { let x = rnd(0, 256), y = rnd(30, 50); g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += rnd(-14, 14); y += rnd(-9, 9); g.lineTo(x, Math.max(18, Math.min(62, y))) } g.stroke() }
  egg.userData.tex.t.needsUpdate = true;
}
function makeEgg() {
  const tex = eggTexture(); const mat = new THREE.MeshStandardMaterial({map: tex.t, roughness: .35, metalness: 0});
  const o = new THREE.Group(); const R = .072;
  const cup = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18, 0, Math.PI * 2, Math.PI * .3, Math.PI * .7), mat); cup.material.side = THREE.DoubleSide;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 8, 0, Math.PI * 2, 0, Math.PI * .3), mat);
  for (const m of [cup, cap]) { m.scale.set(R, R * 1.17, R); m.castShadow = true; m.receiveShadow = true }
  const body = new THREE.Group(); body.add(cup, cap); body.position.y = R * .98; o.add(body);
  o.userData = {tex, cup, cap, body, taps: 0, wob: 0, done: false}; return o;
}
function makeNest(p) {
  const g = new THREE.Group();
  const bowl = ra.prop(nestG); bowl.rotation.y = rnd(0, 6.28); g.add(bowl); g.position.copy(p);   // real 3D scrape in the sand with a rim of dry grass
  eggs = [];
  for (let i = 0; i < NEGG; i++) { const e = makeEgg(); const a = i / NEGG * Math.PI * 2 + rnd(-.2, .2), d = i === 0 ? 0 : .2;
    e.position.set(i === 0 ? 0 : Math.sin(a) * d, 0, i === 0 ? 0 : Math.cos(a) * d); if (i === 0) e.position.set(.02, 0, .03);
    e.userData.body.rotation.set(Math.PI / 2 - .15, 0, 0); e.rotation.y = rnd(0, 6.28); e.userData.body.rotation.x = Math.PI / 2;
    g.add(e); eggs.push(e) }
  // lay the eggs on their side: cut (cap) faces sideways-up
  for (const e of eggs) { e.userData.body.rotation.set(Math.PI / 2 - .5, 0, 0); e.userData.body.position.y = .066; e.position.y = .016 }
  return g;
}
function placeNest(p) {
  if (nest) { ra.world.remove(nest); for (const c of chicks) {} }
  nest = makeNest(p); ra.world.add(nest); hatchReady = false; busy = ra.busy = true; dad.free = false;
  say("🥚 A nest with ostrich eggs! Each egg weighs as much as 24 chicken eggs. Dad is going to keep them warm…");
  dad.goto(p, () => {
    dad.act('Sentarse', 1.6, () => {
      dad.hold('Echada'); say("🥚 He sits on the eggs to keep them warm. Dad sits on them at night and mom during the day.");
      setTimeout(() => { if (!nest) return; ra.play('pio', .8); say("🐣 Peep, peep! You can hear the chicks inside the eggs…");
        dad.act('Pararse', 1.4, () => {
          const side = dad.local(1.1, 0, -.2); dad.goto(side, () => { dad.turnTo(nest.position, () => { dad.hold('Quieta'); hatchReady = true;
            ra.guide('👆', "Tap the eggs to help the chicks come out", true); say("👆 Help them! Tap each egg several times to break the shell.") }) }, {dist: .15});
        });
      }, 7000);
    });
  }, {dist: .12});
}
function tapEgg(e) {
  const u = e.userData; if (u.done) return; u.taps++; u.wob = 1; ra.play('crack', .9, 1.6 + rnd(0, .3)); drawCracks(e); ra.guide(null);
  if (u.taps === 1) say("🥚 Crack! The chick also pecks from inside with a special \"egg tooth\" on its beak.");
  if (u.taps >= 3) hatch(e);
}
function hatch(e) {
  const u = e.userData; u.done = true; ra.play('pio', 1);
  // the cap pops off and falls beside the egg
  const cap = u.cap; const wp = new THREE.Vector3(); cap.getWorldPosition(wp); const q = new THREE.Quaternion(); cap.getWorldQuaternion(q);
  ra.world.attach(cap); u.flyCap = {v: new THREE.Vector3(rnd(-.4, .4), 1.1, rnd(-.4, .4)), t: 0};
  // chick unfolds out of the egg
  const c = ra.creature(ra.clone(chickG), {walkSpeed: .12, run: 'Carrera', runSpeed: .6, turn: 3, accel: 2, wander: .8, nose: .1, rad: .08, once: ['Nacer', 'Sentarse', 'Pararse']});
  const p = new THREE.Vector3(); e.getWorldPosition(p); ra.world.worldToLocal(p); c.pos.copy(p); c.yaw = angToCam(p); c.obj.scale.setScalar(.45);
  ra.world.add(c.obj); c.to('Encogido', 0); c.idx = chicks.length; chicks.push(c);
  let t = 0; c.grow = dt => { t += dt; c.obj.scale.setScalar(Math.min(1, .45 + t * .3)); return t > 1.9 };
  c.act('Nacer', 2.2, () => { c.obj.scale.setScalar(1); c.pos.addScaledVector(c.fwd(), .12); chickFollow(c); }, [], .2);
  const n = chicks.length;
  say(n === 1 ? "🐣 The first chick hatched! It comes out wet, and in a few hours it can already walk." : n < NEGG ? `🐣 That's ${n} chicks! Tap the other eggs.` : "🐣 They all hatched! The chicks follow their dad everywhere.");
  if (n === NEGG) setTimeout(() => { hatchReady = false; free(); rest(dad) }, 2500);
}
const angToCam = p => { const c = ra.camFloorPos(); return Math.atan2(c.x - p.x, c.z - p.z) };
function chickFollow(c) { const i = c.idx; c.set('follow', {get: () => dad.local((i % 2 ? -1 : 1) * (.55 + .15 * (i >> 1)), 0, -.35 - .3 * (i >> 1)), near: .2}) }
function onFreeTap(p) {
  if (!nest || !hatchReady) return;
  let best = null, bd = .4;
  for (const e of eggs) { if (e.userData.done) continue; const w = new THREE.Vector3(); e.getWorldPosition(w); ra.world.worldToLocal(w); const d = Math.hypot(w.x - p.x, w.z - p.z); if (d < bd) { bd = d; best = e } }
  if (best) tapEgg(best); else if (eggs.some(e => !e.userData.done)) say("👆 Tap right on top of an egg.");
}
function update(dt) {
  for (const e of eggs) { const u = e.userData;
    if (u.wob > 0) { u.wob = Math.max(0, u.wob - dt * 2); e.rotation.z = Math.sin(u.wob * 30) * .25 * u.wob }
    else if (hatchReady && !u.done) e.rotation.z = Math.sin(performance.now() / 160 + e.id) * .04 * (Math.sin(performance.now() / 900 + e.id) > .6 ? 1 : 0);
    if (u.flyCap) { const f = u.flyCap; f.t += dt; if (u.cap.position.y > .02 || f.v.y > 0) { f.v.y -= 9.8 * dt; u.cap.position.addScaledVector(f.v, dt); u.cap.rotation.x += dt * 8 } else u.flyCap = null }
  }
  for (const c of chicks) if (c.grow && c.grow(dt)) c.grow = null;
}

// ---------- pebbles ----------
function placePebbles(p) {
  if (pebbles) ra.world.remove(pebbles); pebbles = new THREE.Group(); pebbles.position.copy(p);
  const mat = new THREE.MeshStandardMaterial({color: 0x8d877c, roughness: .9});
  for (let i = 0; i < 9; i++) { const s = rnd(.018, .035); const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), mat.clone()); m.material.color.offsetHSL(0, 0, rnd(-.12, .12));
    m.position.set(rnd(-.12, .12), s * .7, rnd(-.12, .12)); m.rotation.set(rnd(0, 3), rnd(0, 3), 0); m.castShadow = true; pebbles.add(m) }
  ra.world.add(pebbles); eatPebbles();
}
function eatPebbles() {
  if (!pebbles) return; busy = ra.busy = true; dad.free = false; const target = pebbles.position.clone();
  say("🪨 Pebbles! He's going to peck at them…");
  const d = target.clone().sub(dad.pos).setY(0).normalize(); const aim = target.clone().add(new THREE.Vector3(d.z, 0, -d.x).multiplyScalar(PECK_TIP.x));
  dad.approach(aim, PECK_TIP.z, () => {
    const gulp = () => { if (pebbles && pebbles.children.length) { pebbles.remove(pebbles.children[0]); ra.play('crack', .35, .7) } };
    let n = 0; const again = () => {
      if (!pebbles || !pebbles.children.length || n++ > 3) { if (pebbles) { ra.world.remove(pebbles); pebbles = null } free(); rest(dad); say("😋 Done! Ostriches have no teeth: they swallow pebbles that grind the food inside their stomach."); return }
      dad.act('Picotear', 2.6, again, [[1.0, gulp], [1.55, gulp]], .3) };
    say("🪨 He swallows them! That's how he grinds the food in his tummy."); again();
  });
  // the chicks peck too, next to dad
  for (const c of chicks) if (c.state === 'follow' || c.state === 'idle') setTimeout(() => { if (c.state === 'follow') c.act('Picotear', 2.6, () => chickFollow(c)) }, rnd(1500, 4000));
}

// ---------- run, wings, call ----------
function race() {
  if (busy) return; busy = ra.busy = true; dad.free = false;
  const c = ra.zoneCenter(); const R = Math.max(1, Math.min(3, ra.zoneInR(c) - .8)); const a0 = Math.atan2(dad.pos.x - c.x, dad.pos.z - c.z);
  const pts = []; for (let i = 1; i <= 9; i++) { const a = a0 + i * .75; pts.push(c.clone().add(new THREE.Vector3(Math.sin(a) * R, 0, Math.cos(a) * R))) }
  let k = 0; const next = () => { if (k < pts.length) dad.goto(pts[k++], next, {run: true, dist: .6}); else { free(); rest(dad); say("💨 Whoosh! The ostrich runs 70 km (43 miles) per hour: it's the fastest bird on land. Each step is up to 5 meters (16 feet) long.") } };
  next(); say("💨 Let's run! See how he uses his wings to keep from falling on the turns.");
}
function wings() { if (busy) return; ra.play('alas', .8); dad.act('Alas', 4, () => rest(dad)); say("🪶 He opens his wings! He uses them to dance, to shade the chicks and to keep his balance when he runs.") }
function call() { if (busy && !hatchReady) return; dad.act('Llamada', 3, () => hatchReady ? dad.hold('Quieta') : rest(dad), [[.25, () => ra.play('boom', 1)]]); say("🔊 Boom, boom! The male ostrich calls by puffing up his neck. It sounds like a faraway roar.") }

function onButton(id) {
  if (id === 'sonido') return call();
  if (busy) { say("🪶 Wait, he's busy…"); return }
  if (id === 'nido') ra.ask('nido', "Tap the floor where you want to put the nest");
  else if (id === 'piedras') ra.ask('piedras', "Tap the floor where you want to put the pebbles");
  else if (id === 'carrera') race();
  else if (id === 'alas') wings();
}
function onTap(id, p) { if (id === 'nido') placeNest(p); else if (id === 'piedras') placePebbles(p) }
function command(c) {
  if (c === 'speak') return call();
  if (busy && c !== 'stay') { say("🪶 He's busy! Wait a moment."); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); dad.free = false; dad.approach(cp, 1.2, () => { dad.hold('Quieta'); say("🪶 Here he is! Look at his eyes: they're the biggest of any land animal.") }); say("🐾 She heard you! She's coming."); break }
    case 'stay': dad.free = false; dad.hold('Quieta'); say("🧍 He stays still. Walk around him: he has only two toes on each foot!"); break;
    case 'free': dad.free = true; dad.idle(); say("🌿 She wanders around freely."); break;
    case 'sit': case 'lie': dad.free = false; dad.act('Sentarse', 1.6, () => dad.hold('Echada')); say("🪑 He lies down by folding his long legs."); break;
    case 'jump': say("🪶 Ostriches don't jump… but they can kick very hard and run very fast! Say \"run!\"."); break;
    case 'run': race(); break;
    case 'eat': case 'stones': ra.ask('piedras', "Tap the floor where you want to put the pebbles"); break;
    case 'nest': ra.ask('nido', "Tap the floor where you want to put the nest"); break;
    case 'wings': wings(); break;
    case 'chicks': if (!chicks.length) say("🥚 There are no chicks yet. Tap 🥚 Nest."); else { for (const k of chicks) chickFollow(k); ra.play('pio', .8); say("🐣 Peep, peep! The chicks run with their dad.") } break;
  }
}
