// Escarabajo pelotero en realidad aumentada: rueda su bola de estiércol (patas de atrás, de reversa) hacia donde tocas,
// modo noche: se sube a la bola, "baila" mirando la Vía Láctea y rueda en línea recta; bola gigante para ver su fuerza.
import {RA, THREE, rnd} from '../ra-comun/core-en.js?v=1797300001';
import {palmMode} from '../ra-comun/palma.js';

let bug = null, bugG = null, ball = null, busy = false, push = null, night = null, onBall = false;
const say = t => ra.msg(t);
const BR = .016;                    // ball radius (m, real size; the world is scaled by the size button)
const BIG = 6;                      // the page starts 6x bigger so you can see him

const ra = new RA({
  emoji: '🪲', title: "Dung beetle", theName: "the dung beetle",
  intro: "Put a dung beetle with its ball on the floor or on the table. Tap where you want it to roll its ball, turn on the night to see how it finds its way by the stars, and see how strong it is with a giant ball.",
  placeText: "Ready! Tap the floor or the table where you want the beetle to appear",
  sounds: {roll: 'rodar.mp3', buzz: 'zumbido.mp3'},
  usdz: 'escarabajo.usdz', qlimg: 'escarabajo-ql.jpg',
  sizes: {"Big": BIG, "Real size": 1, "Giant": 25},
  sizeMsg: {"Big": "🔍 Big, so you can see it well.", "Giant": "😮 Giant! Look at its spiny legs for pushing and digging."},
  realText: "🪲 This is its real size: like your thumbnail! Look for it on the floor.",
  viewDist: .25, viewH: .04, shadowSpan: .08, groundColor: 0xb59a6e, zoneR: .1, maxPlace: .7,
  buttons: [{id: 'mano', label: "🖐️ On your hand"}, {id: 'rodar', label: "🟤 Roll the ball"}, {id: 'noche', label: "🌙 Night"}, {id: 'gigante', label: "💪 Giant ball"}, {id: 'sonido', label: "🔊 Buzz"}],
  commands: [
    ['roll', ['rueda', 'rodar', 'bola', 'empuja', 'roll', 'push', 'ball']],
    ['night', ['noche', 'estrellas', 'luna', 'night', 'stars']],
    ['big', ['gigante', 'fuerza', 'fuerte', 'grande', 'strong', 'giant', 'big']],
  ],
  help: "<b>Tell the beetle</b> (English or Spanish):<br>🐾 <b>come</b> / ven · 🧍 <b>stay</b> / quieto · 🌿 <b>free</b> / libre<br>🟤 <b>roll</b> / rueda · 🌙 <b>night</b> / noche · 💪 <b>strong</b> / fuerza<br><small>Tap 🇺🇸/🇪🇸 to change the language it listens to. With 🟤 you choose where it rolls: tap the button and then the floor. 📏 changes the size: try the real size!</small>",
  onPlace, onButton, onTap, command, update,
});
const P = palmMode(ra, {who: () => bug, K: 2, onClip: 'Quieta', moveClip: 'Paso',
  txt: {start: "🖐️ Put your open hand, palm up, near the beetle. When you see little lights on your fingers, hold still…", seen: "✨ I can see your hand! Keep it open and still for a moment…", jump: "🪲 There it goes! It climbs onto your hand with its little hooked legs.", on: "🪲 It’s on your hand! It weighs less than a sheet of paper… and it can push 1,000 times its own weight.", off: "👋 You moved your hand away and it climbed down. Put your open hand out again whenever you want.", fail: "😕 Your phone could not turn on the camera to see your hand.", stop: "🖐️ Done, the hand game is over.", far: "🖐️ Bring your hand a little closer."}});   // 🖐️ the animal jumps onto the child's open hand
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
  say("🪲 A dung beetle with its ball of poop! It's 6 times bigger so you can see it well. Tap \"Roll the ball\".");
}
const rest = () => { bug.idle(); bug.st.wait = rnd(6, 10) };
const free = () => { busy = ra.busy = false; bug.free = true };

// ---------- rolling the ball: he goes to the ball, turns his back to where it must go, head down, pushes with the back legs ----------
const BACK = .031;   // ball centre behind the beetle's root while pushing (m, local)
function rollTo(target) {
  if (busy) return; busy = ra.busy = true; bug.free = false; if (onBall) getOff();
  const bp = ball.position.clone().setY(0); const dir = target.clone().sub(bp).setY(0); if (dir.length() < .02) dir.set(0, 0, 1); dir.normalize();
  const spot = bp.clone().addScaledVector(dir, -(BACK + ball.userData.r - BR));   // stand on the far side of the ball
  say("🪲 First it goes to the other side of the ball…");
  bug.goto(spot, () => { bug.turnTo(bp.clone().addScaledVector(dir, -1), () => {   // face AWAY from the target
    bug.hold('Empujar'); push = {left: Math.min(.25, target.distanceTo(bp)), dir};
    ra.play('roll', .7); say("💪 And it pushes backwards, head down, with its back legs! That's how it rolls a ball heavier than itself.");
  }) }, {dist: .004});
}
function pushStep(dt) {
  if (!push) return; const v = .018 * (BR / ball.userData.r) ** .3; const step = Math.min(push.left, v * dt); push.left -= step;
  const back = bug.fwd().multiplyScalar(-step); ra.stepMove(bug, back.x, back.z);
  const R = ball.userData.r; ball.position.copy(bug.local(0, R, -(BACK + R - BR)));
  const axis = new THREE.Vector3(-bug.fwd().z, 0, bug.fwd().x).normalize(); ball.rotateOnWorldAxis(axis, -step / R);
  if (Math.random() < dt * .6) ra.play('roll', .5, rnd(.9, 1.1));
  if (push.left <= 0) { push = null; free(); rest();
    say(ball.userData.r > BR * 1.5 ? "😮 It moved it! A dung beetle can push more than a thousand times its own weight: as if you pushed 6 buses!" : "🟤 Done! Then it buries it: it's its food… and the cradle for its babies.") }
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
  if (night) { ra.scene.remove(night); night = null; ra.sun.intensity = 2.2; say("☀️ Daytime again!"); return }
  night = makeNight(); ra.scene.add(night); ra.sun.intensity = .9; busy = ra.busy = true; bug.free = false;
  say("🌙 It's night! Look at the sky: that band of stars is the Milky Way.");
  bug.goto(ball.position.clone().setY(0).add(bug.fwd().multiplyScalar(-.002)).sub(ball.position.clone().setY(0).sub(bug.pos).setY(0).normalize().multiplyScalar(ball.userData.r + .012)), () => {
    climbOn(() => { say("💃 It climbs on its ball and \"dances\" in circles: it's looking at the Milky Way to know which way to go!");
      bug.act('Bailar', 6, () => { getOff(); say("⭐ It's the first animal we know of that uses the Milky Way to find its way! That's how it rolls its ball in a straight line."); busy = ra.busy = false;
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
  say(big ? "💪 A giant ball! Can it move it? Tap \"Roll the ball\"." : "🟤 The ball is back to its normal size.");
}
function buzz() { ra.play('buzz', 1); say("🔊 Bzzzz! Dung beetles can also fly: they keep their wings under their hard shell.") }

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
  if (busy) { say("🪲 Wait, it's busy…"); return }
  if (id === 'rodar') ra.ask('rodar', "Tap the floor where you want the ball to roll to");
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
  if (busy && c !== 'stay') { say("🪲 It's busy! Wait a moment."); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); bug.free = false; bug.approach(cp, .06, () => { bug.hold('Quieta'); say("🪲 Here it is! Look at the little horns on its head: it uses them like a shovel.") }); say("🐾 It's coming!"); break }
    case 'stay': bug.free = false; bug.hold('Quieta'); say("🧍 It stays still. Walk around it to see it from every side!"); break;
    case 'free': bug.free = true; bug.idle(); say("🌿 She wanders around freely."); break;
    case 'roll': case 'run': ra.ask('rodar', "Tap the floor where you want the ball to roll to"); break;
    case 'night': nightMode(); break;
    case 'big': case 'jump': giant(); break;
    case 'eat': say("🟤 Dung beetles eat the juice from other animals' poop: they clean the fields and fertilize the soil!"); break;
  }
}
