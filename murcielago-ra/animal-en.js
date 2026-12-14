// Murciélago abejorro en realidad aumentada: uno de los mamíferos más pequeños del mundo.
// Cuelga de cabeza de su rama, sale a cazar mosquitos "viendo" con su eco, se estira y vuelve a colgarse.
import {RA, THREE, rnd} from '../ra-comun/core-en.js?v=1797267872';
import {flyer, rings} from '../ra-comun/vuelo.js?v=1797267872';

let bat = null, batG = null, perch = null, busy = false, F = null, R = null, night = null, bugs = [], caught = 0, nextT = 15;
const say = t => ra.msg(t);
const BIG = 4, FEET = .036;
const timers = []; const later = (s, fn) => timers.push({t: s, fn});

const ra = new RA({
  emoji: '🦇', title: "Bumblebee bat", theName: "the bat",
  intro: "Put the bumblebee bat in your room: it weighs the same as a coin! Watch it hang upside down, release mosquitoes so it catches them with its echo, and turn off the light with the night.",
  placeText: "Ready! Tap the floor where you want to put the bat's branch",
  sounds: {eco: 'eco.mp3', caza: 'caza.mp3', chillido: 'cria.mp3'},
  usdz: 'murcielago.usdz', qlimg: 'murcielago-ql.jpg',
  sizes: {"Big": BIG, "Real size": 1, "Giant": 10},
  sizeMsg: {"Big": "🔍 Big, so you can see it well.", "Giant": "😮 Giant! Look at its piggy nose and its big ears."},
  realText: "🦇 This is its real size: its body is 3 cm (just over an inch) long, like a big bee!",
  viewDist: .6, viewH: .3, shadowSpan: .15, groundColor: 0x6b5d4c, zoneR: .6,
  buttons: [{id: 'mosquitos', label: "🦟 Mosquitoes"}, {id: 'eco', label: "📡 Echo"}, {id: 'volar', label: "🦇 Fly"}, {id: 'noche', label: "🌙 Night"}],
  commands: [
    ['hunt', ['mosquito', 'mosquitos', 'caza', 'insectos', 'mosquitoes', 'bugs', 'hunt']],
    ['echo', ['eco', 'sonar', 'grita', 'echo']],
    ['fly', ['vuela', 'volar', 'fly']],
    ['night', ['noche', 'oscuro', 'night', 'dark']],
    ['stretch', ['estirate', 'estírate', 'alas', 'stretch', 'wings']],
  ],
  help: "<b>Tell the bat</b> (English or Spanish):<br>🐾 <b>come</b> / ven · 🧍 <b>stay</b> / quieto · 🌿 <b>free</b> / libre<br>🦟 <b>bugs</b> / mosquitos · 📡 <b>echo</b> / eco · 🦇 <b>fly</b> / vuela<br>🌙 <b>night</b> / noche · 🙆 <b>stretch</b> / estírate<br><small>Tap 🇺🇸/🇪🇸 to change the language it listens to. If you touch the bat, it stretches! 📏 changes the size.</small>",
  onPlace, onButton, onFreeTap, command, update,
});
ra.cfg.ready = Promise.all([ra.load('murcielago.glb').then(g => { batG = g })]);
const H = m => m / ra.k;

// ---------- the perch: a dry branch on a stone, like the roof of its cave ----------
function makePerch(top) {
  const g = new THREE.Group(); const bark = new THREE.MeshStandardMaterial({color: 0x5b4632, roughness: .95});
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-.01, 0, -.02), new THREE.Vector3(.005, top * .45, -.025), new THREE.Vector3(-.005, top * .85, -.02), new THREE.Vector3(.01, top, .005), new THREE.Vector3(.008, top - .004, .07)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, .0045, 8), bark));
  const twig = new THREE.CatmullRomCurve3([new THREE.Vector3(.005, top * .7, -.022), new THREE.Vector3(-.03, top * .78, -.03), new THREE.Vector3(-.05, top * .8, -.02)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(twig, 12, .002, 6), bark));
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(.025, 1), new THREE.MeshStandardMaterial({color: 0x8d8579, roughness: 1})); rock.scale.set(1.3, .5, 1.1); rock.position.y = .006; g.add(rock);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } }); return g;
}
let HANG;   // world-local point where the feet grip
function onPlace(p, yaw) {
  ra.setScale(BIG); const top = H(1.15);
  perch = makePerch(top); perch.position.copy(p); perch.rotation.y = yaw; ra.world.add(perch);
  HANG = new THREE.Vector3(.009, top - .006, .045).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(p);
  bat = ra.creature(batG, {walkSpeed: .1, walk: 'Colgado', idle: 'Colgado', turn: 3, accel: 1, wander: 0, nose: .02, rad: .03, ds: .1});
  bat.pos.copy(HANG).setY(0); bat.yaw = yaw + Math.PI / 2; bat.home = bat.pos.clone(); ra.world.add(bat.obj); bat.set('hang'); bat.to('Colgado', 0);
  bat.yOff = HANG.y - FEET; ra.setScale(BIG);
  F = flyer(ra, bat, {speed: .5, accel: 3, turn: 5, minY: .03, near: .006, bank: 1, pitch: .6}); R = rings(ra, 0x9fe8ff);
  bat.custom = dt => { if (bat.state === 'fly') F.update(dt) };
  say("🦇 A bumblebee bat! During the day it sleeps hanging upside down in the caves of Thailand. It weighs 2 grams: the same as a paper clip!");
}
const free = () => { busy = ra.busy = false; nextT = rnd(18, 28) };
const headPos = () => bat.obj.localToWorld(new THREE.Vector3(0, .02, .012)).applyMatrix4(new THREE.Matrix4().copy(ra.world.matrixWorld).invert());

// ---------- flight ----------
function takeOff(then) {
  bat.set('fly'); bat.to('Volar', .35, 1.6); ra.play('chillido', .3, 1.3);
  const p = F.pos(); F.to(p.clone().add(new THREE.Vector3(Math.sin(bat.yaw) * .05, -.04, Math.cos(bat.yaw) * .05)), then, {speed: .3});
}
function goHang(then) {
  const below = HANG.clone(); below.y -= FEET + .03;
  F.to(below, () => F.to(HANG.clone().setY(HANG.y - FEET), () => {
    bat.set('hang'); bat.obj.rotation.x = 0; bat.obj.rotation.z = 0; bat.to('Colgado', .5); then && then();
  }, {speed: .1, near: .003}), {speed: .4});
}
function laps(n, then) {
  const pts = []; for (let i = 0; i < n; i++) pts.push(F.randomPoint(.5, 1.5, .9));
  const go = i => i >= pts.length ? then() : F.to(pts[i], () => go(i + 1), {speed: .55});
  go(0);
}
function flyAround() {
  if (busy) return; busy = ra.busy = true; say("🦇 Let's fly! Its wings are skin stretched between its super-long fingers: it's a flying hand!");
  takeOff(() => laps(6, () => goHang(() => { free(); say("🦇 And hanging upside down again. That way it can fly off just by letting go.") })));
}
// ---------- echo ----------
function echo(dir) {
  ra.play('eco', .8); const h = headPos(); R.emit(h, dir || bat.fwd(), 3, .03, .9);
}
function echoBtn() {
  echo(); say("📡 Echo! It sends out very high squeaks and listens to how they bounce back: that's how it \"sees\" in the dark. We humans can hardly hear them.");
}
// ---------- mosquitoes: tiny bugs buzzing around; he hunts them one by one with his echo ----------
function makeBug() {
  const g = new THREE.Group(); const dark = new THREE.MeshStandardMaterial({color: 0x2a2520, roughness: .6});
  const b = new THREE.Mesh(new THREE.CylinderGeometry(.0008, .0005, .006, 5), dark); b.rotation.x = Math.PI / 2; g.add(b);
  const wm = new THREE.MeshBasicMaterial({color: 0xdfe8ee, transparent: true, opacity: .5, side: THREE.DoubleSide, depthWrite: false});
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(.004, .0015), wm); w.position.set(s * .002, .0005, 0); g.add(w); g.userData['w' + s] = w }
  for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.0002, .0002, .005, 3), dark); l.position.set((i % 2 ? 1 : -1) * .0015, -.0018, (i / 2 | 0) * .0015 - .0015); l.rotation.z = (i % 2 ? 1 : -1) * .7; g.add(l) }
  g.scale.setScalar(1.6); return g;
}
function releaseBugs() {
  if (busy) return; busy = ra.busy = true; caught = 0;
  bugs.forEach(b => ra.world.remove(b)); bugs = [];
  for (let i = 0; i < 6; i++) { const b = makeBug(); const p = F.randomPoint(.55, 1.4, .7); b.position.copy(p); b.userData.home = p.clone(); b.userData.ph = rnd(0, 6.28); ra.world.add(b); bugs.push(b) }
  say("🦟 Mosquitoes! It's dark now and the bat goes out to hunt…");
  later(1.5, () => takeOff(hunt));
}
function hunt() {
  bugs = bugs.filter(b => b.parent); if (!bugs.length) return goHang(() => { free(); say(`😋 It ate all ${caught} mosquitoes! A bat can eat hundreds of insects in one night. It helps us a lot!`) });
  const p = F.pos(); bugs.sort((a, b) => a.position.distanceTo(p) - b.position.distanceTo(p)); const bug = bugs[0];
  const dir = bug.position.clone().sub(p).normalize(); echo(dir);
  if (caught === 0) say("📡 It sends out its echo… the sound bounces off the mosquito and that's how it knows where it is.");
  later(.5, () => F.to(bug.position, () => {
    bat.to('Atrapar', .1); ra.play('caza', .8); bug.userData.dead = true; ra.world.remove(bug); caught++;
    if (caught === 2) say("💥 It caught it in mid-air! Sometimes it scoops them up with the skin between its legs, like a net.");
    later(.6, () => { bat.to('Volar', .3, 1.6); later(.4, hunt) });
  }, {speed: .7, near: .012}));
}
function bugsStep(dt) {
  for (const b of bugs) { if (!b.parent) continue; const u = b.userData; u.ph += dt;
    const t = u.ph; b.position.set(u.home.x + Math.sin(t * 1.3) * .03 + Math.sin(t * 3.1) * .008, u.home.y + Math.sin(t * 1.7) * .02, u.home.z + Math.cos(t * 1.1) * .03);
    b.rotation.y = t * 1.3; const f = Math.sin(t * 90) * .8; u['w-1'].rotation.z = f; u['w1'].rotation.z = -f;
  }
}
// ---------- stretch ----------
function stretch(fromTap) {
  if (busy || bat.state !== 'hang') return; busy = ra.busy = true; ra.play('chillido', .4);
  bat.to('Estirarse', .3); later(3, () => { bat.to('Colgado', .4); free() });
  say(fromTap ? "🙆 You woke it up! It stretches one wing first and then the other." : "🙆 It stretches: look at the thin skin of its wings and its long little fingers.");
}
// ---------- night ----------
function makeNight() {
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({color: 0x050b22, transparent: true, opacity: .75, side: THREE.BackSide, depthWrite: false})); dome.renderOrder = -10; g.add(dome);
  const N = 500, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const th = rnd(0, 6.28), ph = Math.acos(rnd(.05, 1)); pos.set([Math.cos(th) * Math.sin(ph) * 18, Math.cos(ph) * 18, Math.sin(th) * Math.sin(ph) * 18], i * 3) }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(geo, new THREE.PointsMaterial({size: 2, sizeAttenuation: false, color: 0xffffff, transparent: true, depthWrite: false})); stars.renderOrder = -9; g.add(stars);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(.8, 32), new THREE.MeshBasicMaterial({color: 0xfff6d8, transparent: true, depthWrite: false})); moon.position.set(6, 10, -12); moon.lookAt(0, 0, 0); moon.renderOrder = -9; g.add(moon);
  return g;
}
function nightMode() {
  if (night) { ra.scene.remove(night); night = null; ra.sun.intensity = 2.2; say("☀️ It's daytime: time to sleep hanging in the cave."); return }
  night = makeNight(); ra.scene.add(night); ra.sun.intensity = .8;
  say("🌙 It's night! Bats come out at sunset to hunt. Tap 🦟 to release mosquitoes.");
}

function onFreeTap(p) { if (!bat || busy) return; const l = bat.obj.worldToLocal(ra.world.localToWorld(p.clone())); if (Math.hypot(l.x, l.z) < .05) stretch(true) }
function update(dt) {
  for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f() }
  if (!bat) return; R.update(dt); bugsStep(dt); if (night) night.position.copy(ra.camera.position);
  if (busy || !bat.free || bat.state !== 'hang') return;
  if ((nextT -= dt) < 0) { if (Math.random() < .5) stretch(); else flyAround() }   // free: now and then he stretches or takes a short flight
}
function onButton(id) {
  if (id === 'eco') return echoBtn(); if (id === 'noche') return nightMode();
  if (busy) { say("🦇 Wait, it's busy…"); return }
  if (id === 'mosquitos') releaseBugs(); else if (id === 'volar') flyAround();
}
function command(c) {
  if (c === 'speak' || c === 'echo') return echoBtn(); if (c === 'night') return nightMode();
  if (busy && c !== 'stay') { say("🦇 It's busy! Wait a moment."); return }
  switch (c) {
    case 'come': { busy = ra.busy = true; const cp = ra.camFloorPos(); const d = bat.pos.clone().sub(cp).setY(0).normalize(); const t = cp.clone().addScaledVector(d, H(.5)); t.y = H(1.1);
      say("🐾 It's flying toward you! Look at its piggy nose: that's why it's also called the \"hog-nosed bat\".");
      const go = () => F.to(t, () => later(1.5, () => goHang(() => { free() })), {speed: .5, face: cp.clone().setY(H(1.2))}); if (bat.state === 'fly') go(); else takeOff(go); break }
    case 'stay': bat.free = false; say("🧍 It stays hanging, very still. Walk around it to see it!"); break;
    case 'free': bat.free = true; nextT = 4; say("🌿 Free! Every now and then it will fly or stretch."); break;
    case 'hunt': case 'eat': case 'food': releaseBugs(); break;
    case 'fly': case 'run': case 'jump': flyAround(); break;
    case 'stretch': stretch(); break;
  }
}
