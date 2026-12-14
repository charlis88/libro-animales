// Caracol de jardín en realidad aumentada: come lechuga, se esconde en su concha (también si lo tocas),
// haces llover y sale feliz, y deja su rastro brillante de baba por donde pasa.
import {RA, THREE, rnd} from '../ra-comun/core-en.js?v=1797270198';
import {palmMode} from '../ra-comun/palma.js';

let snail = null, snailG = null, leafG = null, leaf = null, busy = false, rain = null, rainT = 0, trail = [], lastTrail = null;
const say = t => ra.msg(t);
const BIG = 5;

const ra = new RA({
  emoji: '🐌', title: "Garden snail", theName: "the snail",
  intro: "Put a snail on the floor or on the table. Give it a lettuce leaf, touch it so it hides in its shell, make it rain and look at the shiny trail it leaves.",
  placeText: "Ready! Tap the floor or the table where you want the snail to appear",
  sounds: {rain: 'lluvia.mp3', crunch: 'mordisco.mp3'},
  usdz: 'caracol.usdz', qlimg: 'caracol-ql.jpg',
  sizes: {"Big": BIG, "Real size": 1, "Giant": 15},
  sizeMsg: {"Big": "🔍 Big, so you can see it well.", "Giant": "😮 Giant! Look at its little eyes on the tips of its long horns."},
  realText: "🐌 This is its real size: it fits in the palm of your hand!",
  viewDist: .35, viewH: .05, shadowSpan: .12, groundColor: 0x7d6a4f, zoneR: .25,
  buttons: [{id: 'mano', label: "🖐️ On your hand"}, {id: 'lechuga', label: "🥬 Lettuce"}, {id: 'esconder', label: "🐌 Hide"}, {id: 'lluvia', label: "🌧️ Rain"}],
  commands: [
    ['food', ['lechuga', 'hoja', 'comida', 'lettuce', 'leaf', 'food']],
    ['hide', ['escondete', 'escóndete', 'esconder', 'concha', 'hide', 'shell']],
    ['rain', ['lluvia', 'llueve', 'agua', 'rain', 'water']],
  ],
  help: "<b>Tell the snail</b> (English or Spanish):<br>🐾 <b>come</b> / ven · 🧍 <b>stay</b> / quieto · 🌿 <b>free</b> / libre<br>🥬 <b>food</b> / lechuga · 🐌 <b>hide</b> / escóndete · 🌧️ <b>rain</b> / lluvia<br><small>Tap 🇺🇸/🇪🇸 to change the language it listens to. With 🥬 you choose where to put the leaf: tap the button and then the floor. If you touch the snail, it hides! 📏 changes the size.</small>",
  onPlace, onButton, onTap, onFreeTap, command, update,
});
const P = palmMode(ra, {who: () => snail, K: 1.3, onClip: 'Paso', moveClip: 'Paso', onClosed: closed => { if (closed && snail.curName !== 'Escondido') snail.to('Escondido', .25); else if (!closed && snail.curName === 'Escondido') snail.to('Paso', .8) },
  txt: {start: "🖐️ Put your open hand, palm up, near the snail. When you see little lights on your fingers, hold still…", seen: "✨ I can see your hand! Keep it open and still for a moment…", jump: "🐌 It’s going to climb onto your hand! Slowly, like a good snail…", on: "🐌 It’s on your hand! Does it tickle? If you close your hand, it hides in its shell. If you move your hand away, it climbs down.", off: "👋 You moved your hand away and it climbed down. Put your open hand out again whenever you want.", fail: "😕 Your phone could not turn on the camera to see your hand.", stop: "🖐️ Done, the hand game is over.", far: "🖐️ Bring your hand a little closer."}});   // 🖐️ the animal jumps onto the child's open hand
ra.cfg.ready = Promise.all([ra.load('caracol.glb').then(g => { snailG = g }), ra.load('lechuga.glb').then(g => { leafG = g })]);

function onPlace(p, yaw) {
  snail = ra.creature(snailG, {walkSpeed: .007, turn: .9, accel: .02, wander: .08, nose: .035, rad: .02, ds: .05});
  snail.pos.copy(p); snail.yaw = yaw; snail.home = p.clone(); ra.world.add(snail.obj); snail.to('Quieta', 0);
  ra.setScale(BIG); lastTrail = p.clone();
  say("🐌 A snail! It's 5 times bigger so you can see it well. Look at its eyes: they're on the tips of its long horns!");
}
const rest = () => { snail.idle(); snail.st.wait = rnd(5, 9) };
const free = () => { busy = ra.busy = false; snail.free = true };

// ---------- slime trail: a shiny ribbon on the floor wherever he crawls ----------
const slimeMat = new THREE.MeshStandardMaterial({color: 0xdfe9ee, roughness: .08, metalness: .35, transparent: true, opacity: .45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1});
function trailStep(dt) {
  for (let i = trail.length - 1; i >= 0; i--) { const s = trail[i]; s.userData.t += dt; if (s.userData.t > 40) { s.material.opacity = Math.max(0, .5 * (45 - s.userData.t) / 5); if (s.userData.t > 45) { ra.world.remove(s); s.material.dispose(); trail.splice(i, 1) } } }
  if (!snail || snail.yOff) return; const tail = snail.local(0, 0, -.02); tail.y = 0;
  const d = tail.distanceTo(lastTrail); if (d < .004) return; if (d > .03) { lastTrail.copy(tail); return }
  const seg = new THREE.Mesh(new THREE.PlaneGeometry(.012, d).rotateX(-Math.PI / 2), slimeMat.clone());
  seg.position.copy(lastTrail).lerp(tail, .5); seg.position.y = .0004; seg.rotation.y = Math.atan2(tail.x - lastTrail.x, tail.z - lastTrail.z); seg.userData.t = 0; seg.renderOrder = 1;
  ra.world.add(seg); trail.push(seg); lastTrail.copy(tail);
  if (trail.length > 500) { const o = trail.shift(); ra.world.remove(o); o.material.dispose() }
}
// ---------- lettuce ----------
function dropLeaf(p) {
  if (leaf) ra.world.remove(leaf);
  const g = new THREE.Group(); const l = ra.prop(leafG); l.rotation.x = -Math.PI / 2 + .08; l.scale.multiplyScalar(.45); g.add(l);
  const b = new THREE.Box3().setFromObject(l); const c = b.getCenter(new THREE.Vector3()); l.position.set(-c.x, -b.min.y + .001, -c.z);
  g.position.copy(p); g.rotation.y = rnd(0, 6.28); ra.world.add(g); leaf = g;
  busy = ra.busy = true; snail.free = false; say("🥬 A lettuce leaf! There goes the snail… slowly, slowly.");
  snail.approach(p, .05, () => {
    const L = leaf; const bite = () => { ra.play('crunch', .35, 2.2); if (L) { L.scale.multiplyScalar(.9) } };
    snail.act('Comer', 4, () => snail.act('Comer', 4, () => { if (L) ra.world.remove(L); if (leaf === L) leaf = null; free(); rest();
      say("😋 It ate it! Snails eat leaves, fruit… and even their own old shell to get calcium!") }, [[1, bite], [2.2, bite], [3.4, bite]]), [[1, bite], [2.2, bite], [3.4, bite]]);
    say("🦷 Yum! Its tongue is like sandpaper with more than 10 thousand tiny teeth!");
  }, {});
}
// ---------- hide in the shell ----------
function hide(fromTap) {
  if (busy) return; busy = ra.busy = true; snail.free = false;
  say(fromTap ? "🐌 Oops! You touched it and it went into its shell. It's its house and its shield." : "🐌 It hides in its shell! When it's very hot, it seals the opening with a little lid of dried slime.");
  snail.act('Esconderse', 6, () => { free(); rest(); say("🐌 It came out… first it pokes out its horns to check for danger.") }, [], .2);
}
// ---------- rain ----------
function makeRain() {
  const N = 260, pos = new Float32Array(N * 6); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({color: 0xbfd6ea, transparent: true, opacity: .75}));
  lines.userData.drops = Array.from({length: N}, () => ({x: rnd(-.2, .2), y: rnd(0, .35), z: rnd(-.2, .2), v: rnd(.5, .7)})); lines.frustumCulled = false;
  const ripples = []; return {lines, ripples};
}
function rainStep(dt) {
  if (!rain) return; rainT -= dt; const L = rain.lines, d = L.userData.drops, a = L.geometry.attributes.position;
  d.forEach((q, i) => { q.y -= q.v * dt; if (q.y < 0) { if (rainT > 0) { if (Math.random() < .3) ripple(q.x, q.z); q.y = rnd(.3, .38); q.x = rnd(-.2, .2); q.z = rnd(-.2, .2) } else q.y = -9 }
    a.setXYZ(i * 2, q.x, q.y, q.z); a.setXYZ(i * 2 + 1, q.x, q.y + .012, q.z) });
  a.needsUpdate = true;
  for (let i = rain.ripples.length - 1; i >= 0; i--) { const r = rain.ripples[i]; r.userData.t += dt; const u = r.userData.t / .6; r.scale.setScalar(.002 + .012 * u); r.material.opacity = .6 * (1 - u); if (u >= 1) { L.remove(r); rain.ripples.splice(i, 1) } }
  if (rainT < -1) { ra.world.remove(L); rain = null; ra.stop('rain') }
}
function ripple(x, z) {
  const r = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: 0xe6f0f8, transparent: true, depthWrite: false}));
  r.position.set(x, .0006, z); r.userData.t = 0; rain.lines.add(r); rain.ripples.push(r);
}
function letItRain() {
  if (busy) return; busy = ra.busy = true; snail.free = false;
  if (!rain) { rain = makeRain(); ra.world.add(rain.lines) } rain.lines.position.copy(snail.pos); rainT = 10; ra.play('rain', .7);
  say("🌧️ It's raining! Snails love the rain: their skin needs to stay moist.");
  snail.act('Feliz', 4, () => { snail.free = true; busy = ra.busy = false; const t = snail.local(rnd(-.08, .08), 0, .12);
    snail.goto(t, () => rest()); say("🐌 That's why they come out when it rains or at night. Look at the shiny slime trail it leaves behind!") }, [], .5);
}

function onFreeTap(p) {
  if (snail && !busy) { const l = snail.obj.worldToLocal(ra.world.localToWorld(p.clone())); if (Math.abs(l.x) < .03 && l.z > -.045 && l.z < .045) return hide(true) }
}
function update(dt) { trailStep(dt); rainStep(dt) }
function onButton(id) {
  if (id === 'mano') return P.toggle(); if (P.active) P.stop();
  if (busy) { say("🐌 Wait, it's busy… snails go slowly!"); return }
  if (id === 'lechuga') ra.ask('lechuga', "Tap the floor where you want to put the lettuce");
  else if (id === 'esconder') hide(false);
  else if (id === 'lluvia') letItRain();
}
function onTap(id, p) { if (id === 'lechuga') dropLeaf(p) }
function command(c) {
  if (busy && c !== 'stay') { say("🐌 It's busy! Wait a moment."); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); snail.free = false; snail.approach(cp, .08, () => { snail.hold('Quieta'); say("🐌 It made it! Snails can't hear: it found you with its sense of smell.") }); say("🐾 It's coming… at snail speed."); break }
    case 'stay': snail.free = false; snail.hold('Quieta'); say("🧍 It stays still. Walk around it and look at its spiral shell!"); break;
    case 'free': snail.free = true; snail.idle(); say("🌿 She wanders around freely."); break;
    case 'hide': case 'sit': case 'lie': hide(false); break;
    case 'rain': letItRain(); break;
    case 'eat': case 'food': ra.ask('lechuga', "Tap the floor where you want to put the lettuce"); break;
    case 'run': case 'jump': say("🐌 Snails don't run or jump! They move only 1 millimeter per second."); break;
    case 'speak': say("🐌 Snails don't make noise… but if you listen closely, you can hear them biting the lettuce!"); ra.play('crunch', .5, 2); break;
  }
}
