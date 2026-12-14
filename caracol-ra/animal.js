// Caracol de jardín en realidad aumentada: come lechuga, se esconde en su concha (también si lo tocas),
// haces llover y sale feliz, y deja su rastro brillante de baba por donde pasa.
import {RA, THREE, rnd} from '../ra-comun/core.js?v=1797281695';
import {palmMode} from '../ra-comun/palma.js';

let snail = null, snailG = null, leafG = null, leaf = null, busy = false, rain = null, rainT = 0, trail = [], lastTrail = null;
const say = t => ra.msg(t);
const BIG = 5;

const ra = new RA({
  emoji: '🐌', title: 'Caracol de jardín', theName: 'al caracol',
  intro: 'Pon un caracol en el piso o en la mesa. Dale una hoja de lechuga, tócalo para que se esconda en su concha, haz llover y mira el rastro brillante que deja.',
  placeText: '¡Listo! Toca el piso o la mesa donde quieres que aparezca el caracol',
  sounds: {rain: 'lluvia.mp3', crunch: 'mordisco.mp3'},
  usdz: 'caracol.usdz', qlimg: 'caracol-ql.jpg',
  sizes: {'Grande': BIG, 'Tamaño real': 1, 'Gigante': 15},
  sizeMsg: {'Grande': '🔍 Grande, para verlo bien.', 'Gigante': '😮 ¡Gigante! Mira sus ojitos en la punta de los cuernos largos.'},
  realText: '🐌 Este es su tamaño real: ¡cabe en la palma de tu mano!',
  viewDist: .35, viewH: .05, shadowSpan: .12, groundColor: 0x7d6a4f, zoneR: .25,
  buttons: [{id: 'mano', label: '🖐️ A tu mano'}, {id: 'lechuga', label: '🥬 Lechuga'}, {id: 'esconder', label: '🐌 Esconderse'}, {id: 'lluvia', label: '🌧️ Lluvia'}],
  commands: [
    ['food', ['lechuga', 'hoja', 'comida', 'lettuce', 'leaf', 'food']],
    ['hide', ['escondete', 'escóndete', 'esconder', 'concha', 'hide', 'shell']],
    ['rain', ['lluvia', 'llueve', 'agua', 'rain', 'water']],
  ],
  help: '<b>Dile al caracol</b> (español o inglés):<br>🐾 <b>ven</b> / come · 🧍 <b>quieto</b> / stay · 🌿 <b>libre</b> / free<br>🥬 <b>lechuga</b> / food · 🐌 <b>escóndete</b> / hide · 🌧️ <b>lluvia</b> / rain<br><small>Toca 🇪🇸/🇺🇸 para cambiar el idioma que escucha. Con 🥬 eliges dónde poner la hoja: toca el botón y luego el piso. Si tocas al caracol, ¡se esconde! 📏 cambia el tamaño.</small>',
  onPlace, onButton, onTap, onFreeTap, command, update,
});
const P = palmMode(ra, {who: () => snail, K: 1.3, onClip: 'Paso', moveClip: 'Paso', onClosed: closed => { if (closed && snail.curName !== 'Escondido') snail.to('Escondido', .25); else if (!closed && snail.curName === 'Escondido') snail.to('Paso', .8) },
  txt: {start: '🖐️ Pon tu mano abierta, con la palma hacia arriba, cerca del caracol. Cuando veas lucecitas en tus dedos, quédate quieto…', seen: '✨ ¡Ya veo tu mano! Déjala abierta y quieta un momento…', jump: '🐌 ¡Se va a subir a tu mano! Despacito, como buen caracol…', on: '🐌 ¡Está en tu mano! ¿Sientes cosquillas? Si cierras la mano, se esconde en su concha. Si la quitas, se baja.', off: '👋 Quitaste la mano y se bajó. Pon tu mano abierta otra vez cuando quieras.', fail: '😕 Tu teléfono no pudo activar la cámara para ver tu mano.', stop: '🖐️ Listo, se terminó el juego de la mano.', far: '🖐️ Acerca tu mano un poco más.'}});   // 🖐️ the animal jumps onto the child's open hand
ra.cfg.ready = Promise.all([ra.load('caracol.glb').then(g => { snailG = g }), ra.load('lechuga.glb').then(g => { leafG = g })]);

function onPlace(p, yaw) {
  snail = ra.creature(snailG, {walkSpeed: .007, turn: .9, accel: .02, wander: .08, nose: .035, rad: .02, ds: .05});
  snail.pos.copy(p); snail.yaw = yaw; snail.home = p.clone(); ra.world.add(snail.obj); snail.to('Quieta', 0);
  ra.setScale(BIG); lastTrail = p.clone();
  say('🐌 ¡Un caracol! Está 5 veces más grande para que lo veas bien. Mira sus ojos: ¡están en la punta de los cuernos largos!');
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
  busy = ra.busy = true; snail.free = false; say('🥬 ¡Una hoja de lechuga! Allá va el caracol… despacito, despacito.');
  snail.approach(p, .05, () => {
    const L = leaf; const bite = () => { ra.play('crunch', .35, 2.2); if (L) { L.scale.multiplyScalar(.9) } };
    snail.act('Comer', 4, () => snail.act('Comer', 4, () => { if (L) ra.world.remove(L); if (leaf === L) leaf = null; free(); rest();
      say('😋 ¡Se la comió! Los caracoles comen hojas, frutas… ¡y hasta su propia concha vieja para tener calcio!') }, [[1, bite], [2.2, bite], [3.4, bite]]), [[1, bite], [2.2, bite], [3.4, bite]]);
    say('🦷 ¡Ñam! Su lengua es como una lija con ¡más de 10 mil dientecitos!');
  }, {});
}
// ---------- hide in the shell ----------
function hide(fromTap) {
  if (busy) return; busy = ra.busy = true; snail.free = false;
  say(fromTap ? '🐌 ¡Uy! Lo tocaste y se metió en su concha. Es su casa y su escudo.' : '🐌 ¡Se esconde en su concha! Cuando hace mucho calor, tapa la entrada con una tapita de baba seca.');
  snail.act('Esconderse', 6, () => { free(); rest(); say('🐌 Ya salió… primero saca los cuernitos para ver si hay peligro.') }, [], .2);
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
  say('🌧️ ¡Llueve! A los caracoles les encanta la lluvia: su piel necesita estar húmeda.');
  snail.act('Feliz', 4, () => { snail.free = true; busy = ra.busy = false; const t = snail.local(rnd(-.08, .08), 0, .12);
    snail.goto(t, () => rest()); say('🐌 Por eso salen cuando llueve o de noche. ¡Mira el rastro brillante de baba que deja al pasar!') }, [], .5);
}

function onFreeTap(p) {
  if (snail && !busy) { const l = snail.obj.worldToLocal(ra.world.localToWorld(p.clone())); if (Math.abs(l.x) < .03 && l.z > -.045 && l.z < .045) return hide(true) }
}
function update(dt) { trailStep(dt); rainStep(dt) }
function onButton(id) {
  if (id === 'mano') return P.toggle(); if (P.active) P.stop();
  if (busy) { say('🐌 Espera, está ocupado… ¡los caracoles van despacio!'); return }
  if (id === 'lechuga') ra.ask('lechuga', 'Toca el piso donde quieres poner la lechuga');
  else if (id === 'esconder') hide(false);
  else if (id === 'lluvia') letItRain();
}
function onTap(id, p) { if (id === 'lechuga') dropLeaf(p) }
function command(c) {
  if (busy && c !== 'stay') { say('🐌 ¡Está ocupado! Espera un momento.'); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); snail.free = false; snail.approach(cp, .08, () => { snail.hold('Quieta'); say('🐌 ¡Llegó! Los caracoles no oyen: te encontró con su olfato.') }); say('🐾 Ya viene… a la velocidad de un caracol.'); break }
    case 'stay': snail.free = false; snail.hold('Quieta'); say('🧍 Se queda quieto. ¡Dale la vuelta y mira su concha en espiral!'); break;
    case 'free': snail.free = true; snail.idle(); say('🌿 Anda libre por ahí.'); break;
    case 'hide': case 'sit': case 'lie': hide(false); break;
    case 'rain': letItRain(); break;
    case 'eat': case 'food': ra.ask('lechuga', 'Toca el piso donde quieres poner la lechuga'); break;
    case 'run': case 'jump': say('🐌 ¡Los caracoles no corren ni saltan! Avanzan apenas 1 milímetro por segundo.'); break;
    case 'speak': say('🐌 Los caracoles no hacen ruido… ¡pero si escuchas bien, se oye cuando muerden la lechuga!'); ra.play('crunch', .5, 2); break;
  }
}
