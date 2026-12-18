// Medusa melena de león en realidad aumentada: flota en el aire de tu cuarto como si fuera el mar,
// con burbujas y rayos de luz; late su campana para nadar, y unos pececitos se esconden entre sus tentáculos.
import {RA, THREE, rnd} from '../ra-comun/core-en.js?v=1797300001';
import {flyer} from '../ra-comun/vuelo.js?v=1797300001';
import {sea, school} from '../ra-comun/mar.js?v=1797300001';

let jelly = null, jellyG = null, fishG = null, busy = false, F = null, S = null, fish = null, tent = null, pulse = 0, pulseRate = 1, nextT = 6, deep = false;
const say = t => ra.msg(t);
const timers = []; const later = (s, fn) => timers.push({t: s, fn});
const RIM = .2, RIMY = .2, NT = 90, NP = 26;

const ra = new RA({
  emoji: '🪼', title: "Lion's mane jellyfish", theName: "the jellyfish",
  intro: "Turn your room into the bottom of the sea: a lion's mane jellyfish floats in the air among bubbles and rays of light. Watch it pulse to swim and release little fish that hide among its tentacles.",
  placeText: "Ready! Tap the floor where you want the jellyfish to float",
  sounds: {mar: '../ra-comun/snd/submarino.mp3'},
  usdz: 'medusa.usdz', qlimg: 'medusa-ql.jpg',
  sizes: {"Medium": 1, "Small": .4, "Giant": 4},
  sizeMsg: {"Medium": "🪼 Medium: its bell is half a meter (1.5 feet) wide.", "Small": "🪼 Small, like the ones that wash up on the beach.", "Giant": "😮 Giant! The biggest ones have a 2-meter (6.5-foot) bell and tentacles longer than a blue whale."},
  viewDist: 2, viewH: 1.1, shadowSpan: .6, groundColor: 0x2c5a6e, zoneR: 1.2,
  buttons: [{id: 'peces', label: "🐟 Fish"}, {id: 'nadar', label: "💓 Swim"}, {id: 'mar', label: "🌊 Deep sea"}],
  commands: [
    ['fish', ['peces', 'pez', 'pececitos', 'fish']],
    ['swim', ['nada', 'nadar', 'late', 'swim', 'pulse']],
    ['deep', ['mar', 'profundo', 'oscuro', 'sea', 'deep', 'dark']],
  ],
  help: "<b>Tell the jellyfish</b> (English or Spanish):<br>🐾 <b>come</b> / ven · 🧍 <b>stay</b> / quieta · 🌿 <b>free</b> / libre<br>🐟 <b>fish</b> / peces · 💓 <b>swim</b> / nada · 🌊 <b>deep sea</b> / mar profundo<br><small>Tap 🇺🇸/🇪🇸 to change the language it listens to. 📏 changes the size: try the giant one!</small>",
  onPlace, onButton, onFreeTap, command, update,
});
ra.cfg.ready = Promise.all([ra.load('medusa.glb').then(g => { jellyG = g }), ra.load('pez.glb').then(g => { fishG = g })]);
ra.SND.mar.loop = true;
const H = m => m / ra.k;

// ---------- long, thin stinging tentacles hanging from the rim (drawn as swaying lines) ----------
function makeTentacles() {
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(NT * NP * 3), idx = [];
  for (let i = 0; i < NT; i++) for (let j = 0; j < NP - 1; j++) idx.push(i * NP + j, i * NP + j + 1);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
  const col = new Float32Array(NT * NP * 3); for (let i = 0; i < NT; i++) for (let j = 0; j < NP; j++) { const k = j / (NP - 1); col.set([.98, .7 - .25 * k, .45 - .2 * k], (i * NP + j) * 3) }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({vertexColors: true, transparent: true, opacity: .6, depthWrite: false})); lines.frustumCulled = false;
  lines.userData.t = Array.from({length: NT}, (_, i) => ({a: i / NT * Math.PI * 2 + rnd(-.03, .03), r: RIM * rnd(.75, 1), len: rnd(.9, 1.5), ph: rnd(0, 6.28)}));
  return lines;
}
const vel = new THREE.Vector3(), lastP = new THREE.Vector3();
function tentStep(dt, t) {
  const a = tent.geometry.attributes.position.array, sq = 1 + .1 * pulse;
  // drag: tentacles trail behind the motion (in the jelly's local frame)
  const back = vel.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -jelly.yaw).multiplyScalar(-.6);
  for (let i = 0; i < NT; i++) { const u = tent.userData.t[i]; const x0 = Math.sin(u.a) * u.r * sq, z0 = Math.cos(u.a) * u.r * sq;
    for (let j = 0; j < NP; j++) { const k = j / (NP - 1), d = k * u.len;
      const sw = Math.sin(t * .9 + u.ph + k * 3) * .06 * k + Math.sin(t * 2.1 + u.ph * 2 + k * 6) * .015 * k;
      const o = (i * NP + j) * 3; a[o] = x0 * (1 - .55 * k) + sw + back.x * k * k; a[o + 1] = RIMY - d + Math.abs(back.y) * 0; a[o + 2] = z0 * (1 - .55 * k) + Math.cos(t * .8 + u.ph + k * 2.5) * .05 * k + back.z * k * k }
  }
  tent.geometry.attributes.position.needsUpdate = true;
}

function onPlace(p, yaw) {
  jelly = ra.creature(jellyG, {walkSpeed: .05, turn: .5, accel: .2, wander: 0, nose: .25, rad: .3});
  jelly.pos.copy(p); jelly.yaw = yaw; jelly.home = p.clone(); ra.world.add(jelly.obj); jelly.set('float'); jelly.yOff = H(1.05);
  jelly.obj.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .82; o.material.roughness = .35; o.material.emissive = new THREE.Color(0x40200c); o.castShadow = false } });
  tent = makeTentacles(); jelly.obj.add(tent);
  F = flyer(ra, jelly, {speed: .06, accel: .6, turn: .3, minY: .25, near: .05});
  jelly.custom = dt => F.update(dt);
  S = sea(ra, {radius: 1.3, height: 2.4}); S.center(p);
  fish = school(ra, fishG, 7, .07);
  lastP.set(p.x, jelly.yOff, p.z); ra.play('mar', .55);
  say("🪼 A lion's mane jellyfish! It's the biggest jellyfish in the world. It has no brain, no heart and no bones: it's almost all water!");
}
const free = () => { busy = ra.busy = false; nextT = rnd(6, 10) };

// ---------- buttons ----------
function fishBtn() {
  if (busy) return; busy = ra.busy = true;
  const c = () => new THREE.Vector3(jelly.pos.x, jelly.yOff - .1, jelly.pos.z);
  if (!fish.on) fish.show(c); fish.release();
  say("🐟 Little fish! They swim around the jellyfish…");
  later(5, () => { fish.hide(() => new THREE.Vector3(jelly.pos.x, jelly.yOff - .25, jelly.pos.z));
    say("🐟 They hide among its tentacles! Some small fish live like this: the tentacles protect them from big fish. And they don't get stung!");
    later(9, () => { fish.release(); free() }) });
}
function swim() {
  if (busy) return; busy = ra.busy = true; pulseRate = 2.2; const p0 = F.pos();
  say("💓 It swims by pulsing! It opens and closes its bell and the water pushes it up. Then it lets the current carry it.");
  F.to(p0.clone().add(new THREE.Vector3(0, H(.45), 0)), () => { pulseRate = .7; F.to(p0, () => { pulseRate = 1; free() }, {speed: .03}) }, {speed: .1});
}
function deepSea() {
  deep = S.deep(!deep);
  jelly.obj.traverse(o => { if (o.isMesh) o.material.emissive.setHex(deep ? 0xa0582a : 0x40200c) }); tent.material.opacity = deep ? .85 : .6; ra.sun.intensity = deep ? 1.1 : 2.2;
  say(deep ? "🌊 Into the deep sea! It lives in very cold northern waters, where almost no light reaches." : "☀️ Back near the surface, where the sunlight comes in.");
}

function onFreeTap(p) {
  if (!jelly || busy) return; const l = jelly.obj.worldToLocal(ra.world.localToWorld(p.clone()));
  if (Math.hypot(l.x, l.z) < .35) { say("⚠️ Careful! Its tentacles sting. You look at jellyfish, but you never touch them."); swim() }
}
function update(dt) {
  for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f() }
  if (!jelly || !(dt > 0)) return;
  const t = performance.now() / 1000;
  // bell pulse: quick squeeze, slow relax (each squeeze pushes it up a little)
  const cyc = 2.4 / pulseRate; jelly.ph = ((jelly.ph || 0) + dt / cyc) % 1; const ph = jelly.ph;
  pulse = ph < .3 ? Math.sin(ph / .3 * Math.PI / 2) : Math.cos((ph - .3) / .7 * Math.PI / 2);
  jelly.obj.scale.set(1 - .09 * pulse, 1 + .07 * pulse, 1 - .09 * pulse);
  if (!F.moving()) jelly.yOff += (ph < .3 ? .03 : -.012) * dt;
  const p = F.pos(); vel.copy(p).sub(lastP).divideScalar(dt); lastP.copy(p); vel.clampLength(0, .3);
  tentStep(dt, t); S.update(dt); fish.update(dt);
  if (busy || !jelly.free || F.moving()) return;
  if ((nextT -= dt) < 0) { nextT = rnd(8, 14); F.to(F.randomPoint(.9, 1.5, .8), null, {speed: .05}) }   // drifts slowly around the room
}
function onButton(id) {
  if (id === 'mar') return deepSea();
  if (busy) { say("🪼 Wait a moment…"); return }
  if (id === 'peces') fishBtn(); else if (id === 'nadar') swim();
}
function command(c) {
  if (c === 'deep') return deepSea();
  if (busy && c !== 'stay') { say("🪼 It's busy! Wait a moment."); return }
  switch (c) {
    case 'come': { busy = ra.busy = true; const cp = ra.camFloorPos(); const d = jelly.pos.clone().sub(cp).setY(0).normalize(); const t = cp.clone().addScaledVector(d, H(1.3)); t.y = H(1.0);
      F.to(t, () => free(), {speed: .12}); say("🐾 It's floating toward you… slowly. But don't touch it: it stings!"); break }
    case 'stay': jelly.free = false; F.stop(); say("🧍 It stays floating in place. Walk around it to see it from every side!"); break;
    case 'free': jelly.free = true; nextT = 2; say("🌿 Free! It will let the current carry it."); break;
    case 'fish': case 'eat': case 'food': fishBtn(); break;
    case 'swim': case 'run': case 'jump': swim(); break;
  }
}
