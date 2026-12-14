// Avestruz en realidad aumentada: nido con huevos que el niño ayuda a romper, polluelos, piedritas, carrera, baile de alas.
import {RA, THREE, rnd} from '../ra-comun/core.js';

let dad = null, dadG = null, chickG = null, busy = false;
let nest = null, eggs = [], chicks = [], pebbles = null, hatchReady = false;
const say = t => ra.msg(t);
const NEGG = 5, PECK_TIP = {x: -0.175, z: 1.0}, CHICK_PECK = .07;

const ra = new RA({
  emoji: '🪶', title: 'Avestruz de tamaño real', theName: 'al avestruz',
  intro: 'Pon al avestruz en el patio o en tu cuarto. Hazle un nido: él se sienta a empollar los huevos y luego tú ayudas a los polluelos a romper el cascarón. ¡Y mira qué rápido corre!',
  placeText: '¡Listo! Toca el piso donde quieres que aparezca el avestruz',
  sounds: {boom: 'boom.mp3', pio: 'pollitos.mp3', crack: 'mordisco.mp3'},
  usdz: 'avestruz.usdz', qlimg: 'avestruz-ql.jpg',
  sizes: {'Tamaño real': 1, 'Tamaño casa': 0.55},
  realText: '🪶 ¡Mide casi 2 metros y medio! Es el ave más grande del mundo.',
  viewDist: 6, viewH: 2.2, shadowSpan: 1.3, groundColor: 0xd8c08a,
  buttons: [
    {id: 'nido', label: '🥚 Nido'}, {id: 'piedras', label: '🪨 Piedritas'}, {id: 'carrera', label: '💨 Carrera'},
    {id: 'alas', label: '🪶 Alas'}, {id: 'sonido', label: '🔊 Sonido'},
  ],
  commands: [
    ['nest', ['nido', 'huevos', 'huevo', 'empolla', 'nest', 'eggs', 'egg']],
    ['stones', ['piedras', 'piedritas', 'piedra', 'stones', 'pebbles', 'rocks']],
    ['wings', ['alas', 'baila', 'baile', 'abre las alas', 'wings', 'dance', 'spread your wings']],
    ['chicks', ['pollitos', 'polluelos', 'bebes', 'bebés', 'crias', 'crías', 'chicks', 'babies']],
  ],
  help: '<b>Dile al avestruz</b> (español o inglés):<br>🐾 <b>ven</b> / come · 🧍 <b>quieto</b> / stay · 🌿 <b>libre</b> / free<br>💨 <b>corre</b> / run · 🪶 <b>baila</b> / dance · 🔊 <b>habla</b> / speak<br>🥚 <b>nido</b> / nest · 🪨 <b>piedritas</b> / pebbles · 🪑 <b>siéntate</b> / sit<br>🐣 <b>pollitos</b> / chicks (vienen con papá)<br><small>Toca 🇪🇸/🇺🇸 para cambiar el idioma que escucha. Con 🥚 y 🪨 eliges el lugar: toca el botón y luego el piso. Para romper un huevo, tócalo varias veces.</small>',
  onPlace, onButton, onTap, onFreeTap, command, update,
});
ra.cfg.ready = Promise.all([ra.load('avestruz.glb').then(g => { dadG = g }), ra.load('avestruz_pollito.glb').then(g => { chickG = g })]);

function onPlace(p, yaw) {
  dad = ra.creature(dadG, {walkSpeed: .8, run: 'Carrera', runSpeed: 4.3, turn: 2.2, accel: 2.5, wander: 2.5, nose: .9, rad: .35, once: ['Sentarse', 'Pararse']});
  dad.pos.copy(p); dad.yaw = yaw; dad.home = p.clone(); ra.world.add(dad.obj); dad.to('Quieta', 0);
  ra.play('boom', .7);
  say('🪶 ¡Un avestruz macho! Es el ave más grande del mundo… pero no puede volar. Toca 🥚 Nido para que empolle sus huevos.');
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
  const sand = new THREE.Mesh(new THREE.CircleGeometry(.62, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: 0xc9a46a, roughness: 1})); sand.position.y = .004; sand.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.6, .07, 10, 40).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({color: 0xb38b55, roughness: 1})); rim.scale.y = .45; rim.position.y = .02; rim.receiveShadow = true;
  g.add(sand, rim); g.position.copy(p);
  eggs = [];
  for (let i = 0; i < NEGG; i++) { const e = makeEgg(); const a = i / NEGG * Math.PI * 2 + rnd(-.2, .2), d = i === 0 ? 0 : .2;
    e.position.set(i === 0 ? 0 : Math.sin(a) * d, 0, i === 0 ? 0 : Math.cos(a) * d); if (i === 0) e.position.set(.02, 0, .03);
    e.userData.body.rotation.set(Math.PI / 2 - .15, 0, 0); e.rotation.y = rnd(0, 6.28); e.userData.body.rotation.x = Math.PI / 2;
    g.add(e); eggs.push(e) }
  // lay the eggs on their side: cut (cap) faces sideways-up
  for (const e of eggs) { e.userData.body.rotation.set(Math.PI / 2 - .5, 0, 0); e.userData.body.position.y = .066 }
  return g;
}
function placeNest(p) {
  if (nest) { ra.world.remove(nest); for (const c of chicks) {} }
  nest = makeNest(p); ra.world.add(nest); hatchReady = false; busy = ra.busy = true; dad.free = false;
  say('🥚 ¡Un nido con huevos de avestruz! Cada huevo pesa como 24 huevos de gallina. El papá va a empollarlos…');
  dad.goto(p, () => {
    dad.act('Sentarse', 1.6, () => {
      dad.hold('Echada'); say('🥚 Se sienta sobre los huevos para darles calor. El papá empolla de noche y la mamá de día.');
      setTimeout(() => { if (!nest) return; ra.play('pio', .8); say('🐣 ¡Pío, pío! Se oyen los polluelos dentro de los huevos…');
        dad.act('Pararse', 1.4, () => {
          const side = dad.local(1.1, 0, -.2); dad.goto(side, () => { dad.turnTo(nest.position, () => { dad.hold('Quieta'); hatchReady = true;
            ra.guide('👆', 'Toca los huevos para ayudar a los polluelos a salir', true); say('👆 ¡Ayúdalos! Toca cada huevo varias veces para romper el cascarón.') }) }, {dist: .15});
        });
      }, 7000);
    });
  }, {dist: .12});
}
function tapEgg(e) {
  const u = e.userData; if (u.done) return; u.taps++; u.wob = 1; ra.play('crack', .9, 1.6 + rnd(0, .3)); drawCracks(e); ra.guide(null);
  if (u.taps === 1) say('🥚 ¡Crac! El polluelo también picotea desde adentro con un "diente" especial en el pico.');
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
  say(n === 1 ? '🐣 ¡Nació el primer polluelo! Sale mojadito y en unas horas ya puede caminar.' : n < NEGG ? `🐣 ¡Ya van ${n} polluelos! Toca los otros huevos.` : '🐣 ¡Nacieron todos! Los polluelos siguen a su papá a todas partes.');
  if (n === NEGG) setTimeout(() => { hatchReady = false; free(); rest(dad) }, 2500);
}
const angToCam = p => { const c = ra.camFloorPos(); return Math.atan2(c.x - p.x, c.z - p.z) };
function chickFollow(c) { const i = c.idx; c.set('follow', {get: () => dad.local((i % 2 ? -1 : 1) * (.55 + .15 * (i >> 1)), 0, -.35 - .3 * (i >> 1)), near: .2}) }
function onFreeTap(p) {
  if (!nest || !hatchReady) return;
  let best = null, bd = .4;
  for (const e of eggs) { if (e.userData.done) continue; const w = new THREE.Vector3(); e.getWorldPosition(w); ra.world.worldToLocal(w); const d = Math.hypot(w.x - p.x, w.z - p.z); if (d < bd) { bd = d; best = e } }
  if (best) tapEgg(best); else if (eggs.some(e => !e.userData.done)) say('👆 Toca justo encima de un huevo.');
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
  say('🪨 ¡Piedritas! Va a picotearlas…');
  const d = target.clone().sub(dad.pos).setY(0).normalize(); const aim = target.clone().add(new THREE.Vector3(d.z, 0, -d.x).multiplyScalar(PECK_TIP.x));
  dad.approach(aim, PECK_TIP.z, () => {
    const gulp = () => { if (pebbles && pebbles.children.length) { pebbles.remove(pebbles.children[0]); ra.play('crack', .35, .7) } };
    let n = 0; const again = () => {
      if (!pebbles || !pebbles.children.length || n++ > 3) { if (pebbles) { ra.world.remove(pebbles); pebbles = null } free(); rest(dad); say('😋 ¡Listo! Los avestruces no tienen dientes: tragan piedritas que muelen la comida dentro de su estómago.'); return }
      dad.act('Picotear', 2.6, again, [[1.0, gulp], [1.55, gulp]], .3) };
    say('🪨 ¡Se las traga! Así muele la comida en su barriga.'); again();
  });
  // the chicks peck too, next to dad
  for (const c of chicks) if (c.state === 'follow' || c.state === 'idle') setTimeout(() => { if (c.state === 'follow') c.act('Picotear', 2.6, () => chickFollow(c)) }, rnd(1500, 4000));
}

// ---------- run, wings, call ----------
function race() {
  if (busy) return; busy = ra.busy = true; dad.free = false;
  const c = ra.zoneCenter(); const R = Math.max(1, Math.min(3, ra.zoneInR(c) - .8)); const a0 = Math.atan2(dad.pos.x - c.x, dad.pos.z - c.z);
  const pts = []; for (let i = 1; i <= 9; i++) { const a = a0 + i * .75; pts.push(c.clone().add(new THREE.Vector3(Math.sin(a) * R, 0, Math.cos(a) * R))) }
  let k = 0; const next = () => { if (k < pts.length) dad.goto(pts[k++], next, {run: true, dist: .6}); else { free(); rest(dad); say('💨 ¡Uf! El avestruz corre a 70 km por hora: es el ave más rápida en tierra. Cada paso mide hasta 5 metros.') } };
  next(); say('💨 ¡A correr! Mira cómo usa las alas para no caerse en las curvas.');
}
function wings() { if (busy) return; dad.act('Alas', 4, () => rest(dad)); say('🪶 ¡Abre las alas! Las usa para bailar, dar sombra a los polluelos y equilibrarse al correr.') }
function call() { if (busy && !hatchReady) return; dad.act('Llamada', 3, () => hatchReady ? dad.hold('Quieta') : rest(dad), [[.25, () => ra.play('boom', 1)]]); say('🔊 ¡Bum, bum! El avestruz macho llama inflando el cuello. Se oye como un rugido lejano.') }

function onButton(id) {
  if (id === 'sonido') return call();
  if (busy) { say('🪶 Espera, está ocupado…'); return }
  if (id === 'nido') ra.ask('nido', 'Toca el piso donde quieres poner el nido');
  else if (id === 'piedras') ra.ask('piedras', 'Toca el piso donde quieres poner las piedritas');
  else if (id === 'carrera') race();
  else if (id === 'alas') wings();
}
function onTap(id, p) { if (id === 'nido') placeNest(p); else if (id === 'piedras') placePebbles(p) }
function command(c) {
  if (c === 'speak') return call();
  if (busy && c !== 'stay') { say('🪶 ¡Está ocupado! Espera un momento.'); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); dad.free = false; dad.approach(cp, 1.2, () => { dad.hold('Quieta'); say('🪶 ¡Aquí está! Mira sus ojos: son los más grandes de todos los animales de tierra.') }); say('🐾 ¡Te escuchó! Ya viene.'); break }
    case 'stay': dad.free = false; dad.hold('Quieta'); say('🧍 Se queda quieto. Dale la vuelta: ¡solo tiene dos dedos en cada pata!'); break;
    case 'free': dad.free = true; dad.idle(); say('🌿 Anda libre por ahí.'); break;
    case 'sit': case 'lie': dad.free = false; dad.act('Sentarse', 1.6, () => dad.hold('Echada')); say('🪑 Se echa doblando sus patas largas.'); break;
    case 'jump': say('🪶 Los avestruces no saltan… ¡pero pueden dar patadas muy fuertes y correr muy rápido! Dile "¡corre!".'); break;
    case 'run': race(); break;
    case 'eat': case 'stones': ra.ask('piedras', 'Toca el piso donde quieres poner las piedritas'); break;
    case 'nest': ra.ask('nido', 'Toca el piso donde quieres poner el nido'); break;
    case 'wings': wings(); break;
    case 'chicks': if (!chicks.length) say('🥚 Todavía no hay polluelos. Toca 🥚 Nido.'); else { for (const k of chicks) chickFollow(k); ra.play('pio', .8); say('🐣 ¡Pío, pío! Los polluelos corren con su papá.') } break;
  }
}
