// Rana goliat en realidad aumentada: salto gigante, atrapa grillos con la lengua, se baña en un charco, silba.
import {RA, THREE, rnd} from '../ra-comun/core.js?v=1797281547';
import {palmMode} from '../ra-comun/palma.js';

let frog = null, frogG = null, cricketG = null, busy = false, cricket = null, tongue = null, pond = null, leapMove = null;
const say = t => ra.msg(t);
const MOUTH = new THREE.Vector3(0, .07, .16);   // root-local mouth (m)

const ra = new RA({
  emoji: '🐸', title: 'Rana goliat de tamaño real', theName: 'a la rana goliat',
  intro: 'Pon en tu cuarto la rana más grande del mundo: ¡es del tamaño de un gato! Hazla saltar, dale un grillo y ponle un charco para que nade.',
  placeText: '¡Listo! Toca el piso donde quieres que aparezca la rana',
  sounds: {cri: 'grillo.mp3', whistle: 'silbido.mp3', splash: 'splash.mp3', crunch: 'mordisco.mp3', lengua: '../ra-comun/snd/lengua.mp3'},
  usdz: 'rana.usdz', qlimg: 'rana-ql.jpg',
  sizes: {'Tamaño real': 1, 'Gigante': 3},
  sizeMsg: {'Gigante': '🔍 ¡Rana gigante! Así ves de cerca su piel y sus ojos.'},
  realText: '🐸 Mide 32 cm sin las patas… ¡con las patas estiradas, casi 80 cm! Pesa como un gato.',
  viewDist: 1.6, viewH: .35, shadowSpan: .5, groundColor: 0x7d8a5a, zoneR: 1.8,
  buttons: [{id: 'mano', label: '🖐️ A tu mano'}, 
    {id: 'salto', label: '🐸 Salto'}, {id: 'grillo', label: '🦗 Grillo'}, {id: 'charco', label: '💧 Charco'}, {id: 'silbido', label: '🎵 Silbido'},
  ],
  commands: [
    ['leap', ['salta', 'salto', 'brinca', 'jump', 'leap', 'hop']],
    ['cricket', ['grillo', 'bicho', 'insecto', 'cricket', 'bug']],
    ['pond', ['charco', 'agua', 'nada', 'nadar', 'baño', 'pond', 'water', 'swim']],
  ],
  help: '<b>Dile a la rana</b> (español o inglés):<br>🐾 <b>ven</b> / come · 🧍 <b>quieta</b> / stay · 🌿 <b>libre</b> / free<br>🐸 <b>salta</b> / jump · 🦗 <b>grillo</b> / cricket · 💧 <b>charco</b> / pond<br>🎵 <b>habla</b> / speak<br><small>Toca 🇪🇸/🇺🇸 para cambiar el idioma que escucha. Con 🦗 y 💧 eliges el lugar: toca el botón y luego el piso.</small>',
  onPlace, onButton, onTap, command, update,
});
const P = palmMode(ra, {who: () => frog, K: 0.6, onClip: 'Quieta', jumpClip: 'Salto',
  txt: {start: '🖐️ Pon tu mano abierta, con la palma hacia arriba, cerca de la rana. Cuando veas lucecitas en tus dedos, quédate quieto…', seen: '✨ ¡Ya veo tu mano! Déjala abierta y quieta un momento…', jump: '🐸 ¡Boing! Salta a tu mano.', on: '🐸 ¡Está en tu mano! Esta es una rana bebé: ¡una rana goliat grande no cabría en tu mano, pesa como un gato!', off: '👋 Quitaste la mano y se bajó. Pon tu mano abierta otra vez cuando quieras.', fail: '😕 Tu teléfono no pudo activar la cámara para ver tu mano.', stop: '🖐️ Listo, se terminó el juego de la mano.', far: '🖐️ Acerca tu mano un poco más.'}});   // 🖐️ the animal jumps onto the child's open hand
ra.cfg.ready = Promise.all([ra.load('rana.glb').then(g => { frogG = g }), ra.load('grillo.glb').then(g => { cricketG = g })]);

function onPlace(p, yaw) {
  frog = ra.creature(frogG, {walkSpeed: .3, run: null, turn: 2, accel: 3, wander: 1.2, nose: .18, rad: .16});
  frog.pos.copy(p); frog.yaw = yaw; frog.home = p.clone(); ra.world.add(frog.obj); frog.to('Quieta', 0);
  say('🐸 ¡La rana goliat! Es la rana más grande del mundo y vive en los ríos de África. Toca 🐸 Salto.');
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
  if (!then) say('🐸 ¡SALTO GIGANTE! Una rana goliat puede saltar 3 metros: ¡como 10 veces su cuerpo!');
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
  say('🦗 ¡Un grillo! La rana lo ve moverse… y se acerca de un salto.');
  frog.approach(p, .30, () => { frog.act('Quieta', .5, () => shoot(), [], .2) }, {});
}
function shoot() {
  const c = cricket; if (!c) { free(); return }
  tongue = makeTongue(); ra.world.add(tongue); ra.play('lengua', .9); const inv = new THREE.Matrix4();
  const mouth = () => { inv.copy(ra.world.matrixWorld).invert(); return frog.obj.localToWorld(MOUTH.clone()).applyMatrix4(inv) };
  let t = 0; const OUT = .07, HOLD = .05, BACK = .12;
  say('💥 ¡ZAS! Su lengua sale de un latigazo, pegajosa, y se lo lleva a la boca.');
  const f = dt => {
    t += dt; if (window.__th) t = Math.min(t, window.__th); const m = mouth(); if (!f.tgt) f.tgt = c.position.clone().setY(.012); const tgt = f.tgt; const full = tgt.distanceTo(m);
    const L = t < OUT ? full * t / OUT : t < OUT + HOLD ? full : Math.max(0, full * (1 - (t - OUT - HOLD) / BACK));
    const dir = tgt.clone().sub(m).normalize(); tongue.position.copy(m); tongue.lookAt(m.clone().add(dir));
    tongue.userData.tube.scale.set(1, 1, Math.max(.001, L)); tongue.userData.tip.position.set(0, 0, L);
    if (t > OUT + HOLD) { c.position.copy(m.clone().addScaledVector(dir, L)); c.position.y -= .01 }
    if (t > OUT + HOLD + BACK) { ra.tickers.splice(ra.tickers.indexOf(f), 1); ra.world.remove(tongue); tongue = null; ra.world.remove(c); if (cricket === c) cricket = null;
      ra.play('crunch', .6, 1.2); frog.act('Tragar', 2.5, () => { free(); rest(frog); say('😋 ¿Viste cómo cerraba los ojos? ¡Las ranas usan los ojos para empujar la comida hacia la garganta!') }, [], .2) }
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
  say('💧 ¡Un charco! Las ranas goliat viven junto a ríos con cascadas, y les encanta el agua limpia.');
  const d = frog.pos.distanceTo(p);
  const swim = () => { ra.play('splash', .9); ring(frog.pos); say('💦 ¡Al agua! Nada empujando con sus patas de atrás, que tienen membranas entre los dedos.');
    frog.act('Nadar', 7.2, () => { frog.to('Quieta', .4); free(); rest(frog); say('🐸 Las ranas no beben con la boca: ¡toman el agua a través de la piel!') },
      [[1.2, () => ring(frog.pos)], [2.4, () => ring(frog.pos)], [3.6, () => { ring(frog.pos); ra.play('splash', .4, 1.3) }], [4.8, () => ring(frog.pos)], [6, () => ring(frog.pos)]], .3) };
  if (d > .3) frog.turnTo(p, () => { const far = Math.max(0, d - 1.4); const go = () => leap(Math.min(1.4, d), () => { frog.pos.copy(p); swim() });
    if (far > 0) frog.goto(frog.pos.clone().lerp(p, far / d), () => frog.turnTo(p, go), {dist: .1}); else go() });
  else swim();
}
function whistle() { ra.play('whistle', 1); if (!busy) frog.act('Tragar', 1.2, () => rest(frog), [], .2);
  say('🎵 ¡La rana goliat no croa! No tiene saco de voz: hace un silbido suave… y ha estado aquí desde la época de los dinosaurios.') }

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
  if (busy) { say('🐸 Espera, está ocupada…'); return }
  if (id === 'salto') leap();
  else if (id === 'grillo') ra.ask('grillo', 'Toca el piso donde quieres poner el grillo');
  else if (id === 'charco') ra.ask('charco', 'Toca el piso donde quieres poner el charco');
}
function onTap(id, p) { if (id === 'grillo') dropCricket(p); else if (id === 'charco') placePond(p) }
function command(c) {
  if (c === 'speak') return whistle();
  if (busy && c !== 'stay') { say('🐸 ¡Está ocupada! Espera un momento.'); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); frog.free = false; frog.approach(cp, .5, () => { frog.hold('Quieta'); say('🐸 ¡Aquí está! Mira sus ojos: están arriba para ver fuera del agua mientras se esconde.') }); say('🐾 ¡Te escuchó! Ya viene saltando.'); break }
    case 'stay': frog.free = false; frog.hold('Quieta'); say('🧍 Se queda quieta. Dale la vuelta: ¡mira el tamaño de sus patas de atrás!'); break;
    case 'free': frog.free = true; frog.idle(); say('🌿 Anda libre por ahí.'); break;
    case 'jump': case 'leap': case 'run': leap(); break;
    case 'eat': case 'cricket': ra.ask('grillo', 'Toca el piso donde quieres poner el grillo'); break;
    case 'pond': ra.ask('charco', 'Toca el piso donde quieres poner el charco'); break;
  }
}
