// Murciélago abejorro en realidad aumentada: uno de los mamíferos más pequeños del mundo.
// Cuelga de cabeza de su rama, sale a cazar mosquitos "viendo" con su eco, se estira y vuelve a colgarse.
import {RA, THREE, rnd} from '../ra-comun/core.js?v=1797278308';
import {flyer, rings} from '../ra-comun/vuelo.js?v=1797278308';

let bat = null, batG = null, perch = null, busy = false, F = null, R = null, night = null, bugs = [], caught = 0, nextT = 15;
const say = t => ra.msg(t);
const BIG = 4, FEET = .036;
const timers = []; const later = (s, fn) => timers.push({t: s, fn});

const ra = new RA({
  emoji: '🦇', title: 'Murciélago abejorro', theName: 'al murciélago',
  intro: 'Pon en tu cuarto al murciélago abejorro, ¡pesa lo mismo que una moneda! Míralo colgado de cabeza, suelta mosquitos para que los cace con su eco y apaga la luz con la noche.',
  placeText: '¡Listo! Toca el piso donde quieres poner la rama del murciélago',
  sounds: {eco: 'eco.mp3', caza: 'caza.mp3', chillido: 'cria.mp3', aleteo: '../ra-comun/snd/aleteo2.mp3'},
  usdz: 'murcielago.usdz', qlimg: 'murcielago-ql.jpg',
  sizes: {'Grande': BIG, 'Tamaño real': 1, 'Gigante': 10},
  sizeMsg: {'Grande': '🔍 Grande, para verlo bien.', 'Gigante': '😮 ¡Gigante! Mira su nariz de cerdito y sus orejas grandes.'},
  realText: '🦇 Este es su tamaño real: su cuerpo mide 3 cm, ¡como una abeja grande!',
  viewDist: .6, viewH: .3, shadowSpan: .15, groundColor: 0x6b5d4c, zoneR: .6,
  buttons: [{id: 'mosquitos', label: '🦟 Mosquitos'}, {id: 'eco', label: '📡 Eco'}, {id: 'volar', label: '🦇 Volar'}, {id: 'noche', label: '🌙 Noche'}],
  commands: [
    ['hunt', ['mosquito', 'mosquitos', 'caza', 'insectos', 'mosquitoes', 'bugs', 'hunt']],
    ['echo', ['eco', 'sonar', 'grita', 'echo']],
    ['fly', ['vuela', 'volar', 'fly']],
    ['night', ['noche', 'oscuro', 'night', 'dark']],
    ['stretch', ['estirate', 'estírate', 'alas', 'stretch', 'wings']],
  ],
  help: '<b>Dile al murciélago</b> (español o inglés):<br>🐾 <b>ven</b> / come · 🧍 <b>quieto</b> / stay · 🌿 <b>libre</b> / free<br>🦟 <b>mosquitos</b> / bugs · 📡 <b>eco</b> / echo · 🦇 <b>vuela</b> / fly<br>🌙 <b>noche</b> / night · 🙆 <b>estírate</b> / stretch<br><small>Toca 🇪🇸/🇺🇸 para cambiar el idioma que escucha. Si tocas al murciélago, ¡se estira! 📏 cambia el tamaño.</small>',
  onPlace, onButton, onFreeTap, command, update,
});
ra.cfg.ready = Promise.all([ra.load('murcielago.glb').then(g => { batG = g }), ra.load('rama.glb').then(g => { ramaG = g }), ra.load('mosquito.glb').then(g => { mosqG = g })]);
let ramaG = null, mosqG = null;
const H = m => m / ra.k;

// ---------- the perch: a dry branch on a stone, like the roof of its cave ----------
function makePerch(top) {   // real dead branch on a rock (Meshy); the bat hangs under its highest point
  const g = ra.prop(ramaG); g.scale.set(top * .45, top, top * .45); g.updateMatrixWorld(true);
  const v = new THREE.Vector3(), best = new THREE.Vector3(0, -1, 0);
  g.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i += 3) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); if (v.y > best.y) best.copy(v) } });
  g.userData.top = best; return g;
}
let HANG;   // world-local point where the feet grip
function onPlace(p, yaw) {
  ra.setScale(BIG); const top = H(1.15);
  perch = makePerch(top); perch.position.copy(p); perch.rotation.y = yaw; ra.world.add(perch);
  const tp = perch.userData.top; HANG = new THREE.Vector3(tp.x, tp.y - .004 * top, tp.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(p);
  bat = ra.creature(batG, {walkSpeed: .1, walk: 'Colgado', idle: 'Colgado', turn: 3, accel: 1, wander: 0, nose: .02, rad: .03, ds: .1});
  bat.pos.copy(HANG).setY(0); bat.yaw = yaw + Math.PI / 2; bat.home = bat.pos.clone(); ra.world.add(bat.obj); bat.set('hang'); bat.to('Colgado', 0);
  bat.yOff = HANG.y - FEET; ra.setScale(BIG);
  F = flyer(ra, bat, {speed: .5, accel: 3, turn: 5, minY: .03, near: .006, bank: 1, pitch: .6}); R = rings(ra, 0x9fe8ff);
  bat.custom = dt => { if (bat.state === 'fly') { F.update(dt); ra.playLoop('aleteo', .5, 1.6) } else ra.stop('aleteo') };
  say('🦇 ¡Un murciélago abejorro! Duerme de día colgado de cabeza en las cuevas de Tailandia. Pesa 2 gramos: ¡lo mismo que un clip!');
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
  if (busy) return; busy = ra.busy = true; say('🦇 ¡A volar! Sus alas son su piel estirada entre sus dedos larguísimos: ¡es una mano que vuela!');
  takeOff(() => laps(6, () => goHang(() => { free(); say('🦇 Y otra vez colgado de cabeza. Así puede salir volando con solo soltarse.') })));
}
// ---------- echo ----------
function echo(dir) {
  ra.play('eco', .8); const h = headPos(); R.emit(h, dir || bat.fwd(), 3, .03, .9);
}
function echoBtn() {
  echo(); say('📡 ¡Eco! Lanza chillidos muy agudos y escucha cómo rebotan: así "ve" en la oscuridad. Los humanos casi no podemos oírlos.');
}
// ---------- mosquitoes: tiny bugs buzzing around; he hunts them one by one with his echo ----------
function makeBug() { const g = ra.prop(mosqG, false); g.scale.setScalar(.0096); return g }   // real mosquito (Meshy)
function releaseBugs() {
  if (busy) return; busy = ra.busy = true; caught = 0;
  bugs.forEach(b => ra.world.remove(b)); bugs = [];
  for (let i = 0; i < 6; i++) { const b = makeBug(); const p = F.randomPoint(.55, 1.4, .7); b.position.copy(p); b.userData.home = p.clone(); b.userData.ph = rnd(0, 6.28); ra.world.add(b); bugs.push(b) }
  say('🦟 ¡Mosquitos! Ya oscureció y el murciélago sale a cazar…');
  later(1.5, () => takeOff(hunt));
}
function hunt() {
  bugs = bugs.filter(b => b.parent); if (!bugs.length) return goHang(() => { free(); say(`😋 ¡Se comió los ${caught} mosquitos! Un murciélago puede comer cientos de insectos en una noche. ¡Nos ayuda mucho!`) });
  const p = F.pos(); bugs.sort((a, b) => a.position.distanceTo(p) - b.position.distanceTo(p)); const bug = bugs[0];
  const dir = bug.position.clone().sub(p).normalize(); echo(dir);
  if (caught === 0) say('📡 Lanza su eco… el sonido rebota en el mosquito y así sabe dónde está.');
  later(.5, () => F.to(bug.position, () => {
    bat.to('Atrapar', .1); ra.play('caza', .8); bug.userData.dead = true; ra.world.remove(bug); caught++;
    if (caught === 2) say('💥 ¡Lo atrapó en pleno vuelo! A veces los recoge con la piel entre sus patas, como una red.');
    later(.6, () => { bat.to('Volar', .3, 1.6); later(.4, hunt) });
  }, {speed: .7, near: .012}));
}
function bugsStep(dt) {
  for (const b of bugs) { if (!b.parent) continue; const u = b.userData; u.ph += dt;
    const t = u.ph; b.position.set(u.home.x + Math.sin(t * 1.3) * .03 + Math.sin(t * 3.1) * .008, u.home.y + Math.sin(t * 1.7) * .02, u.home.z + Math.cos(t * 1.1) * .03);
    b.rotation.y = t * 1.3; b.rotation.z = Math.sin(t * 60) * .06;   // buzzing wobble
  }
}
// ---------- stretch ----------
function stretch(fromTap) {
  if (busy || bat.state !== 'hang') return; busy = ra.busy = true; ra.play('chillido', .4);
  bat.to('Estirarse', .3); later(3, () => { bat.to('Colgado', .4); free() });
  say(fromTap ? '🙆 ¡Lo despertaste! Se estira primero un ala y luego la otra.' : '🙆 Se estira: mira la piel finita de sus alas y sus deditos largos.');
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
  if (night) { ra.scene.remove(night); night = null; ra.sun.intensity = 2.2; say('☀️ Es de día: hora de dormir colgado en la cueva.'); return }
  night = makeNight(); ra.scene.add(night); ra.sun.intensity = .8;
  say('🌙 ¡De noche! Los murciélagos salen al atardecer a cazar. Toca 🦟 para soltarle mosquitos.');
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
  if (busy) { say('🦇 Espera, está ocupado…'); return }
  if (id === 'mosquitos') releaseBugs(); else if (id === 'volar') flyAround();
}
function command(c) {
  if (c === 'speak' || c === 'echo') return echoBtn(); if (c === 'night') return nightMode();
  if (busy && c !== 'stay') { say('🦇 ¡Está ocupado! Espera un momento.'); return }
  switch (c) {
    case 'come': { busy = ra.busy = true; const cp = ra.camFloorPos(); const d = bat.pos.clone().sub(cp).setY(0).normalize(); const t = cp.clone().addScaledVector(d, H(.5)); t.y = H(1.1);
      say('🐾 ¡Viene volando hacia ti! Mira su nariz de cerdito: por eso también le dicen "murciélago nariz de cerdo".');
      const go = () => F.to(t, () => later(1.5, () => goHang(() => { free() })), {speed: .5, face: cp.clone().setY(H(1.2))}); if (bat.state === 'fly') go(); else takeOff(go); break }
    case 'stay': bat.free = false; say('🧍 Se queda colgado, quietecito. ¡Dale la vuelta para verlo!'); break;
    case 'free': bat.free = true; nextT = 4; say('🌿 ¡Libre! De vez en cuando volará o se estirará.'); break;
    case 'hunt': case 'eat': case 'food': releaseBugs(); break;
    case 'fly': case 'run': case 'jump': flyAround(); break;
    case 'stretch': stretch(); break;
  }
}
