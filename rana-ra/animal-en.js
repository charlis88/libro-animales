// Rana goliat en realidad aumentada: salto gigante, atrapa grillos con la lengua, se baña en un charco, silba.
import {RA, THREE, rnd} from '../ra-comun/core-en.js?v=1797279531';
import {palmMode} from '../ra-comun/palma.js';

let frog = null, frogG = null, cricketG = null, busy = false, cricket = null, tongue = null, pond = null, leapMove = null;
const say = t => ra.msg(t);
const MOUTH = new THREE.Vector3(0, .07, .16);   // root-local mouth (m)

const ra = new RA({
  emoji: '🐸', title: "Real-size goliath frog", theName: "the goliath frog",
  intro: "Put the biggest frog in the world in your room: it's the size of a cat! Make it jump, give it a cricket and set down a pond so it can swim.",
  placeText: "Ready! Tap the floor where you want the frog to appear",
  sounds: {cri: 'grillo.mp3', whistle: 'silbido.mp3', splash: 'splash.mp3', crunch: 'mordisco.mp3', lengua: '../ra-comun/snd/lengua.mp3'},
  usdz: 'rana.usdz', qlimg: 'rana-ql.jpg',
  sizes: {"Real size": 1, "Giant": 3},
  sizeMsg: {"Giant": "🔍 Giant frog! Now you can see its skin and eyes up close."},
  realText: "🐸 It's 32 cm (1 foot) long without its legs… with its legs stretched out, almost 80 cm (2.5 feet)! It weighs as much as a cat.",
  viewDist: 1.6, viewH: .35, shadowSpan: .5, groundColor: 0x7d8a5a, zoneR: 1.8,
  buttons: [{id: 'mano', label: "🖐️ On your hand"}, 
    {id: 'salto', label: "🐸 Jump"}, {id: 'grillo', label: "🦗 Cricket"}, {id: 'charco', label: "💧 Pond"}, {id: 'silbido', label: "🎵 Whistle"},
  ],
  commands: [
    ['leap', ['salta', 'salto', 'brinca', 'jump', 'leap', 'hop']],
    ['cricket', ['grillo', 'bicho', 'insecto', 'cricket', 'bug']],
    ['pond', ['charco', 'agua', 'nada', 'nadar', 'baño', 'pond', 'water', 'swim']],
  ],
  help: "<b>Tell the frog</b> (English or Spanish):<br>🐾 <b>come</b> / ven · 🧍 <b>stay</b> / quieta · 🌿 <b>free</b> / libre<br>🐸 <b>jump</b> / salta · 🦗 <b>cricket</b> / grillo · 💧 <b>pond</b> / charco<br>🎵 <b>speak</b> / habla<br><small>Tap 🇺🇸/🇪🇸 to change the language it listens to. With 🦗 and 💧 you choose the spot: tap the button and then the floor.</small>",
  onPlace, onButton, onTap, command, update,
});
const P = palmMode(ra, {who: () => frog, K: 0.6, onClip: 'Quieta', jumpClip: 'Salto',
  txt: {start: "🖐️ Put your open hand, palm up, near the frog. When you see little lights on your fingers, hold still…", seen: "✨ I can see your hand! Keep it open and still for a moment…", jump: "🐸 Boing! It jumps onto your hand.", on: "🐸 It’s on your hand! This is a baby frog: a grown goliath frog wouldn’t fit in your hand, it weighs as much as a cat!", off: "👋 You moved your hand away and it climbed down. Put your open hand out again whenever you want.", fail: "😕 Your phone could not turn on the camera to see your hand.", stop: "🖐️ Done, the hand game is over.", far: "🖐️ Bring your hand a little closer."}});   // 🖐️ the animal jumps onto the child's open hand
ra.cfg.ready = Promise.all([ra.load('rana.glb').then(g => { frogG = g }), ra.load('grillo.glb').then(g => { cricketG = g })]);

function onPlace(p, yaw) {
  frog = ra.creature(frogG, {walkSpeed: .3, run: null, turn: 2, accel: 3, wander: 1.2, nose: .18, rad: .16});
  frog.pos.copy(p); frog.yaw = yaw; frog.home = p.clone(); ra.world.add(frog.obj); frog.to('Quieta', 0);
  say("🐸 The goliath frog! It's the biggest frog in the world and it lives in the rivers of Africa. Tap 🐸 Jump.");
}
const rest = c => { c.idle(); c.st.wait = rnd(6, 10) };
const free = () => { busy = ra.busy = false; frog.free = true };

// ---------- big leap: the clip jumps in place, the page carries her forward while she is in the air ----------
function leap(dist = 1.6, then) {
  if (busy && !then) return; busy = ra.busy = true; frog.free = false;
  // aim at open floor: inside the play zone if possible
  let f = frog.fwd(); const tgt = frog.pos.clone().addScaledVector(f, dist);
  if (ra.inZone && !ra.inZone(tgt)) { const c = ra.zoneCenter ? ra.zoneCenter() : frog.home; frog.turnTo(c, () => leap(dist, then)); return }
  ra.play('splash', .25, 1.6);
  leapMove = {t: 0, from: frog.pos.clone(), to: tgt};
  frog.act('Salto', 1.1, () => { leapMove = null; frog.pos.copy(tgt); if (then) then(); else { free(); rest(frog) } }, [], .1);
  if (!then) say("🐸 GIANT JUMP! A goliath frog can jump 3 meters (10 feet): about 10 times its body length!");
}

// ---------- cricket + tongue ----------
function makeTongue() {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({color: 0xd98a8a, roughness: .4});
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(.008, .012, 1, 10, 1).translate(0, .5, 0).rotateX(Math.PI / 2), m);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(.016, 14, 10), m); tip.scale.set(1.3, .7, 1); g.add(tube, tip); g.userData = {tube, tip}; return g;
}
function dropCricket(p) {
  if (cricket) ra.world.remove(cricket); cricket = ra.prop(cricketG); cricket.position.copy(p); cricket.rotation.y = rnd(0, 6.28); ra.world.add(cricket);
  cricket.userData.hop = 0; ra.play('cri', .8); busy = ra.busy = true; frog.free = false;
  say("🦗 A cricket! The frog sees it move… and gets closer with one jump.");
  frog.approach(p, .30, () => { frog.act('Quieta', .5, () => shoot(), [], .2) }, {});
}
function shoot() {
  const c = cricket; if (!c) { free(); return }
  tongue = makeTongue(); ra.world.add(tongue); ra.play('lengua', .9); const inv = new THREE.Matrix4();
  const mouth = () => { inv.copy(ra.world.matrixWorld).invert(); return frog.obj.localToWorld(MOUTH.clone()).applyMatrix4(inv) };
  let t = 0; const OUT = .07, HOLD = .05, BACK = .12;
  say("💥 ZAP! Its sticky tongue whips out and pulls it into its mouth.");
  const f = dt => {
    t += dt; if (window.__th) t = Math.min(t, window.__th); const m = mouth(); if (!f.tgt) f.tgt = c.position.clone().setY(.012); const tgt = f.tgt; const full = tgt.distanceTo(m);
    const L = t < OUT ? full * t / OUT : t < OUT + HOLD ? full : Math.max(0, full * (1 - (t - OUT - HOLD) / BACK));
    const dir = tgt.clone().sub(m).normalize(); tongue.position.copy(m); tongue.lookAt(m.clone().add(dir));
    tongue.userData.tube.scale.set(1, 1, Math.max(.001, L)); tongue.userData.tip.position.set(0, 0, L);
    if (t > OUT + HOLD) { c.position.copy(m.clone().addScaledVector(dir, L)); c.position.y -= .01 }
    if (t > OUT + HOLD + BACK) { ra.tickers.splice(ra.tickers.indexOf(f), 1); ra.world.remove(tongue); tongue = null; ra.world.remove(c); if (cricket === c) cricket = null;
      ra.play('crunch', .6, 1.2); frog.act('Tragar', 2.5, () => { free(); rest(frog); say("😋 Did you see it close its eyes? Frogs use their eyes to push food down their throat!") }, [], .2) }
  };
  ra.tickers.push(f);
}

// ---------- pond ----------
function makePond(p) {
  const g = new THREE.Group(); g.position.copy(p);
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const gr = x.createRadialGradient(128, 128, 20, 128, 128, 128);
  gr.addColorStop(0, 'rgba(40,90,110,.92)'); gr.addColorStop(.75, 'rgba(60,110,120,.85)'); gr.addColorStop(.92, 'rgba(90,80,50,.6)'); gr.addColorStop(1, 'rgba(90,80,50,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const water = new THREE.Mesh(new THREE.CircleGeometry(.55, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: t, transparent: true, roughness: .05, metalness: .2, depthWrite: false}));
  water.position.y = .004; water.receiveShadow = true; g.add(water);
  const stones = new THREE.MeshStandardMaterial({color: 0x7a7468, roughness: .9});
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + rnd(-.2, .2); const s = new THREE.Mesh(new THREE.DodecahedronGeometry(rnd(.03, .06), 0), stones); s.position.set(Math.sin(a) * .56, .015, Math.cos(a) * .56); s.scale.y = .6; s.castShadow = true; g.add(s) }
  g.userData.rings = []; return g;
}
function ring(at) { const m = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: .6, depthWrite: false}));
  m.position.copy(at); m.position.y = .008; m.scale.setScalar(.05); ra.world.add(m); pond.userData.rings.push({m, t: 0}) }
function placePond(p) {
  if (pond) ra.world.remove(pond); pond = makePond(p); ra.world.add(pond); busy = ra.busy = true; frog.free = false;
  say("💧 A pond! Goliath frogs live by rivers with waterfalls, and they love clean water.");
  const d = frog.pos.distanceTo(p);
  const swim = () => { ra.play('splash', .9); ring(frog.pos); say("💦 Into the water! It swims by pushing with its back legs, which have webs between the toes.");
    frog.act('Nadar', 7.2, () => { frog.to('Quieta', .4); free(); rest(frog); say("🐸 Frogs don't drink with their mouth: they take in water through their skin!") },
      [[1.2, () => ring(frog.pos)], [2.4, () => ring(frog.pos)], [3.6, () => { ring(frog.pos); ra.play('splash', .4, 1.3) }], [4.8, () => ring(frog.pos)], [6, () => ring(frog.pos)]], .3) };
  if (d > .3) frog.turnTo(p, () => { const far = Math.max(0, d - 1.4); const go = () => leap(Math.min(1.4, d), () => { frog.pos.copy(p); swim() });
    if (far > 0) frog.goto(frog.pos.clone().lerp(p, far / d), () => frog.turnTo(p, go), {dist: .1}); else go() });
  else swim();
}
function whistle() { ra.play('whistle', 1); if (!busy) frog.act('Tragar', 1.2, () => rest(frog), [], .2);
  say("🎵 The goliath frog doesn't croak! It has no vocal sac: it makes a soft whistle… and it has been around since the time of the dinosaurs.") }

function update(dt) {
  if (leapMove) { const L = leapMove; L.t += dt; const a = Math.min(1, Math.max(0, (L.t - .25) / .6)); const e = a * a * (3 - 2 * a); frog.pos.copy(L.from).lerp(L.to, e) }
  if (pond) for (let i = pond.userData.rings.length - 1; i >= 0; i--) { const r = pond.userData.rings[i]; r.t += dt; r.m.scale.setScalar(.05 + r.t * .25); r.m.material.opacity = .6 * (1 - r.t / 1.6);
    if (r.t > 1.6) { ra.world.remove(r.m); pond.userData.rings.splice(i, 1) } }
  if (cricket && cricket.parent && !tongue) { const u = cricket.userData; u.hop -= dt;
    if (u.hop < 0) { u.hop = rnd(1.5, 3.5); u.jt = 0; u.dir = rnd(0, 6.28); if (Math.random() < .6) ra.play('cri', .5) }
    if (u.jt !== undefined && u.jt < .3) { u.jt += dt; cricket.position.y = Math.sin(Math.PI * Math.min(1, u.jt / .3)) * .05 } }
}

function onButton(id) {
  if (id === 'mano') return P.toggle(); if (P.active) P.stop();
  if (id === 'silbido') return whistle();
  if (busy) { say("🐸 Wait, it's busy…"); return }
  if (id === 'salto') leap();
  else if (id === 'grillo') ra.ask('grillo', "Tap the floor where you want to put the cricket");
  else if (id === 'charco') ra.ask('charco', "Tap the floor where you want to put the pond");
}
function onTap(id, p) { if (id === 'grillo') dropCricket(p); else if (id === 'charco') placePond(p) }
function command(c) {
  if (c === 'speak') return whistle();
  if (busy && c !== 'stay') { say("🐸 It's busy! Wait a moment."); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); frog.free = false; frog.approach(cp, .5, () => { frog.hold('Quieta'); say("🐸 Here it is! Look at its eyes: they're on top so it can see out of the water while it hides.") }); say("🐾 She heard you! She's hopping over."); break }
    case 'stay': frog.free = false; frog.hold('Quieta'); say("🧍 It stays still. Walk around it: look at the size of its back legs!"); break;
    case 'free': frog.free = true; frog.idle(); say("🌿 She wanders around freely."); break;
    case 'jump': case 'leap': case 'run': leap(); break;
    case 'eat': case 'cricket': ra.ask('grillo', "Tap the floor where you want to put the cricket"); break;
    case 'pond': ra.ask('charco', "Tap the floor where you want to put the pond"); break;
  }
}
