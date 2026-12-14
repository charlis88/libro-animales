// Escarabajo pelotero en realidad aumentada: rueda su bola de estiércol (patas de atrás, de reversa) hacia donde tocas,
// modo noche: se sube a la bola, "baila" mirando la Vía Láctea y rueda en línea recta; bola gigante para ver su fuerza.
import {RA, THREE, rnd} from '../ra-comun/core.js?v=1797282721';
import {palmMode} from '../ra-comun/palma.js';

let bug = null, bugG = null, ball = null, busy = false, push = null, night = null, onBall = false;
const say = t => ra.msg(t);
const BR = .016;                    // ball radius (m, real size; the world is scaled by the size button)
const BIG = 6;                      // the page starts 6x bigger so you can see him

const ra = new RA({
  emoji: '🪲', title: 'Escarabajo pelotero', theName: 'al escarabajo pelotero',
  intro: 'Pon un escarabajo pelotero con su bola en el piso o en la mesa. Toca donde quieres que ruede su bola, prende la noche para ver cómo se guía con las estrellas y mira su fuerza con una bola gigante.',
  placeText: '¡Listo! Toca el piso o la mesa donde quieres que aparezca el escarabajo',
  sounds: {roll: 'rodar.mp3', buzz: 'zumbido.mp3'},
  usdz: 'escarabajo.usdz', qlimg: 'escarabajo-ql.jpg',
  sizes: {'Grande': BIG, 'Tamaño real': 1, 'Gigante': 25},
  sizeMsg: {'Grande': '🔍 Grande, para verlo bien.', 'Gigante': '😮 ¡Gigante! Mira sus patas con espinas para empujar y cavar.'},
  realText: '🪲 Este es su tamaño real: ¡como la uña de tu dedo gordo! Búscalo en el piso.',
  viewDist: .25, viewH: .04, shadowSpan: .08, groundColor: 0xb59a6e, zoneR: .1, maxPlace: .7,
  buttons: [{id: 'mano', label: '🖐️ A tu mano'}, {id: 'rodar', label: '🟤 Rodar la bola'}, {id: 'noche', label: '🌙 Noche'}, {id: 'gigante', label: '💪 Bola gigante'}, {id: 'sonido', label: '🔊 Zumbido'}],
  commands: [
    ['roll', ['rueda', 'rodar', 'bola', 'empuja', 'roll', 'push', 'ball']],
    ['night', ['noche', 'estrellas', 'luna', 'night', 'stars']],
    ['big', ['gigante', 'fuerza', 'fuerte', 'grande', 'strong', 'giant', 'big']],
  ],
  help: '<b>Dile al escarabajo</b> (español o inglés):<br>🐾 <b>ven</b> / come · 🧍 <b>quieto</b> / stay · 🌿 <b>libre</b> / free<br>🟤 <b>rueda</b> / roll · 🌙 <b>noche</b> / night · 💪 <b>fuerza</b> / strong<br><small>Toca 🇪🇸/🇺🇸 para cambiar el idioma que escucha. Con 🟤 eliges hacia dónde rueda: toca el botón y luego el piso. 📏 cambia el tamaño: ¡prueba el tamaño real!</small>',
  onPlace, onButton, onTap, command, update,
});
const P = palmMode(ra, {who: () => bug, K: 2, onClip: 'Quieta', moveClip: 'Paso',
  txt: {start: '🖐️ Pon tu mano abierta, con la palma hacia arriba, cerca del escarabajo. Cuando veas lucecitas en tus dedos, quédate quieto…', seen: '✨ ¡Ya veo tu mano! Déjala abierta y quieta un momento…', jump: '🪲 ¡Allá va! Se sube a tu mano con sus patitas con ganchos.', on: '🪲 ¡Está en tu mano! Pesa menos que una hoja de papel… y puede empujar 1000 veces su peso.', off: '👋 Quitaste la mano y se bajó. Pon tu mano abierta otra vez cuando quieras.', fail: '😕 Tu teléfono no pudo activar la cámara para ver tu mano.', stop: '🖐️ Listo, se terminó el juego de la mano.', far: '🖐️ Acerca tu mano un poco más.'}});   // 🖐️ the animal jumps onto the child's open hand
ra.cfg.ready = Promise.all([ra.load('escarabajo.glb').then(g => { bugG = g })]);

function dungTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#5b4126'; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 1800; i++) { const l = rnd(30, 95); g.fillStyle = `hsla(${rnd(25, 45)},${rnd(25, 50)}%,${l / 3}%,${rnd(.3, .8)})`; g.fillRect(rnd(0, 256), rnd(0, 128), rnd(1, 4), rnd(1, 3)) }
  g.lineWidth = 1.2; for (let i = 0; i < 160; i++) { g.strokeStyle = `hsla(${rnd(35, 55)},${rnd(30, 55)}%,${rnd(30, 50)}%,.7)`; const x = rnd(0, 256), y = rnd(0, 128), a = rnd(0, 6.28), L = rnd(4, 14); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke() }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function makeBall() {
  const geo = new THREE.IcosahedronGeometry(1, 5); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); v.multiplyScalar(1 + .06 * Math.sin(v.x * 9) * Math.cos(v.y * 7) + .03 * Math.sin(v.z * 17)); p.setXYZ(i, v.x, v.y, v.z) }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({map: dungTexture(), roughness: .95, bumpScale: 1}));
  m.castShadow = true; m.receiveShadow = true; const o = new THREE.Group(); o.add(m); o.userData = {mesh: m, r: BR}; m.scale.setScalar(BR); return o;
}
function setBallR(r) { ball.userData.r = r; ball.userData.mesh.scale.setScalar(r) }

function onPlace(p, yaw) {
  bug = ra.creature(bugG, {walkSpeed: .025, turn: 3, accel: .08, wander: .1, nose: .02, rad: .02, ds: .05});
  bug.pos.copy(p); bug.yaw = yaw; bug.home = p.clone(); ra.world.add(bug.obj); bug.to('Quieta', 0);
  ball = makeBall(); ball.position.copy(bug.local(.035, BR, .01)); ra.world.add(ball);
  ra.setScale(BIG); ra.play('buzz', .6);
  say('🪲 ¡Un escarabajo pelotero con su bola de caca! Está 6 veces más grande para que lo veas bien. Toca "Rodar la bola".');
}
const rest = () => { bug.idle(); bug.st.wait = rnd(6, 10) };
const free = () => { busy = ra.busy = false; bug.free = true };

// ---------- rolling the ball: he goes to the ball, turns his back to where it must go, head down, pushes with the back legs ----------
const BACK = .031;   // ball centre behind the beetle's root while pushing (m, local)
function rollTo(target) {
  if (busy) return; busy = ra.busy = true; bug.free = false; if (onBall) getOff();
  const bp = ball.position.clone().setY(0); const dir = target.clone().sub(bp).setY(0); if (dir.length() < .02) dir.set(0, 0, 1); dir.normalize();
  const spot = bp.clone().addScaledVector(dir, -(BACK + ball.userData.r - BR));   // stand on the far side of the ball
  say('🪲 Primero se pone del otro lado de la bola…');
  bug.goto(spot, () => { bug.turnTo(bp.clone().addScaledVector(dir, -1), () => {   // face AWAY from the target
    bug.hold('Empujar'); push = {left: Math.min(.25, target.distanceTo(bp)), dir};
    ra.play('roll', .7); say('💪 ¡Y empuja de reversa, con la cabeza abajo y las patas de atrás! Así rueda una bola más pesada que él.');
  }) }, {dist: .004});
}
function pushStep(dt) {
  if (!push) return; const v = .018 * (BR / ball.userData.r) ** .3; const step = Math.min(push.left, v * dt); push.left -= step;
  const back = bug.fwd().multiplyScalar(-step); ra.stepMove(bug, back.x, back.z);
  const R = ball.userData.r; ball.position.copy(bug.local(0, R, -(BACK + R - BR)));
  const axis = new THREE.Vector3(-bug.fwd().z, 0, bug.fwd().x).normalize(); ball.rotateOnWorldAxis(axis, -step / R);
  if (Math.random() < dt * .6) ra.play('roll', .5, rnd(.9, 1.1));
  if (push.left <= 0) { push = null; free(); rest();
    say(ball.userData.r > BR * 1.5 ? '😮 ¡La movió! Un escarabajo pelotero puede empujar más de mil veces su peso: ¡como si tú empujaras 6 autobuses!' : '🟤 ¡Listo! Después la entierra: es su comida… y la cuna para sus bebés.') }
}
// ---------- night: dark sky with stars and the Milky Way; he climbs the ball, dances, then rolls straight ----------
function makeNight() {
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({color: 0x050b22, transparent: true, opacity: .72, side: THREE.BackSide, depthWrite: false}));   // far away: depth test keeps it behind the beetle
  dome.renderOrder = -10; g.add(dome);
  const N = 900, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const milky = i < 500; let th = rnd(0, 6.28), ph = milky ? rnd(-.18, .18) + Math.sin(th * 2) * .05 : Math.acos(rnd(-.1, 1)) - Math.PI / 2;
    let v = new THREE.Vector3(Math.cos(th) * Math.cos(ph), Math.sin(ph), Math.sin(th) * Math.cos(ph));
    if (milky) v.applyAxisAngle(new THREE.Vector3(1, 0, 0), 1.1); if (v.y < .05) v.y = Math.abs(v.y) + .05; v.normalize().multiplyScalar(18);
    pos.set([v.x, v.y, v.z], i * 3); const b = rnd(.6, 1); col.set([b, b, b * rnd(.95, 1.1)], i * 3);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const stars = new THREE.Points(geo, new THREE.PointsMaterial({size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false}));
  stars.renderOrder = -9; g.add(stars); return g;
}
function nightMode() {
  if (busy) return;
  if (night) { ra.scene.remove(night); night = null; ra.sun.intensity = 2.2; say('☀️ ¡De día otra vez!'); return }
  night = makeNight(); ra.scene.add(night); ra.sun.intensity = .9; busy = ra.busy = true; bug.free = false;
  say('🌙 ¡Es de noche! Mira el cielo: esa franja de estrellas es la Vía Láctea.');
  bug.goto(ball.position.clone().setY(0).add(bug.fwd().multiplyScalar(-.002)).sub(ball.position.clone().setY(0).sub(bug.pos).setY(0).normalize().multiplyScalar(ball.userData.r + .012)), () => {
    climbOn(() => { say('💃 Se sube a su bola y "baila" dando vueltas: ¡está mirando la Vía Láctea para saber hacia dónde ir!');
      bug.act('Bailar', 6, () => { getOff(); say('⭐ ¡Es el primer animal que sabemos que se guía con la Vía Láctea! Así rueda su bola en línea recta.'); busy = ra.busy = false;
        rollTo(near(ball.position.clone().setY(0).add(new THREE.Vector3(rnd(-1, 1), 0, rnd(-1, 1)).normalize().multiplyScalar(.06)))) },
        [[1.5, () => spin = 1.6], [3.0, () => spin = -1.2], [4.5, () => spin = 0]], .3) });
  }, {dist: .006});
}
let spin = 0, climb = null;
function climbOn(then) { climb = {t: 0, then, from: bug.pos.clone()}; bug.to('Paso', .2, .6) }
function getOff() { onBall = false; bug.yOff = 0; const off = bug.fwd().multiplyScalar(ball.userData.r + .014); bug.pos.copy(ball.position).setY(0).add(off) }
function climbStep(dt) {
  if (!climb) return; climb.t += dt; const u = Math.min(1, climb.t / 1.2); const top = ball.position.clone().setY(0);
  bug.pos.lerpVectors(climb.from, top, u); bug.yOff = Math.sin(u * Math.PI / 2) * ball.userData.r * 2 * .97;
  if (u >= 1) { onBall = true; const f = climb.then; climb = null; f() }
}
// ---------- giant ball ----------
function giant() {
  if (busy) return; const big = ball.userData.r < BR * 2; setBallR(big ? BR * 2.6 : BR); ball.position.y = ball.userData.r;
  say(big ? '💪 ¡Una bola gigante! ¿Podrá moverla? Toca "Rodar la bola".' : '🟤 La bola volvió a su tamaño normal.');
}
function buzz() { ra.play('buzz', 1); say('🔊 ¡Bzzzz! Los escarabajos peloteros también vuelan: guardan sus alas debajo del caparazón duro.') }

function update(dt) {
  pushStep(dt); climbStep(dt);
  if (spin) bug.yaw += spin * dt;
  if (onBall) { bug.pos.copy(ball.position).setY(0); bug.yOff = ball.userData.r * 2 * .97 }
  if (night) night.position.copy(ra.camera.position);
}
function onButton(id) {
  if (id === 'mano') return P.toggle(); if (P.active) P.stop();
  if (id === 'sonido') return buzz();
  if (id === 'noche' && night) return nightMode();
  if (busy) { say('🪲 Espera, está ocupado…'); return }
  if (id === 'rodar') ra.ask('rodar', 'Toca el piso hacia donde quieres que ruede la bola');
  else if (id === 'noche') nightMode();
  else if (id === 'gigante') giant();
}
function onTap(id, p) { if (id === 'rodar') rollTo(near(p)) }
// keep the action close to the phone: at most 0.4 m (real) of rolling and never more than 0.8 m from the camera
function near(p) {
  const k = ra.k, bp = ball.position.clone().setY(0), c = ra.camFloorPos(); let t = p.clone().setY(0);
  const d = t.distanceTo(bp) * k; if (d > .4) t = bp.clone().lerp(t, .4 / d);
  const dc = t.distanceTo(c) * k; if (dc > .8) t = c.clone().lerp(t, .8 / dc);
  return t;
}
function command(c) {
  if (c === 'speak') return buzz();
  if (busy && c !== 'stay') { say('🪲 ¡Está ocupado! Espera un momento.'); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); bug.free = false; bug.approach(cp, .06, () => { bug.hold('Quieta'); say('🪲 ¡Aquí está! Mira los cuernitos de su cabeza: le sirven de pala.') }); say('🐾 ¡Ya viene!'); break }
    case 'stay': bug.free = false; bug.hold('Quieta'); say('🧍 Se queda quieto. ¡Dale la vuelta para verlo por todos lados!'); break;
    case 'free': bug.free = true; bug.idle(); say('🌿 Anda libre por ahí.'); break;
    case 'roll': case 'run': ra.ask('rodar', 'Toca el piso hacia donde quieres que ruede la bola'); break;
    case 'night': nightMode(); break;
    case 'big': case 'jump': giant(); break;
    case 'eat': say('🟤 Los peloteros comen el jugo de la caca de otros animales: ¡limpian el campo y abonan la tierra!'); break;
  }
}
