// Elefante africano en realidad aumentada: maní, balde de agua, ducha con la trompa, bebé que mama.
import {RA, THREE, attach, detach, rnd} from '../ra-comun/core.js?v=1797267872';

let mom = null, baby = null, momG = null, babyG = null;
let pile = null, bucket = null, water = 1, busy = false;
const say = t => ra.msg(t);

const ra = new RA({
  emoji: '🐘', title: 'Elefante de tamaño real', theName: 'al elefante',
  intro: 'Pon a la mamá elefante y a su bebé en el patio o en tu cuarto. Dale maní, ponle un balde de agua para que beba o se dé una ducha, y deja que el bebé tome leche.',
  placeText: '¡Listo! Toca el piso donde quieres que aparezca la elefanta',
  sounds: {barrito: 'barrito.mp3', splash: 'splash.mp3', crunch: 'mordisco.mp3'},
  usdz: 'elefante.usdz', qlimg: 'elefante-ql.jpg',
  sizes: {'Tamaño real': 1, 'Tamaño casa': 0.45},
  realText: '🐘 ¡Mide casi 3 metros de alto! Es el animal terrestre más grande del mundo.',
  viewDist: 9, viewH: 2.7, shadowSpan: 1.6, groundColor: 0xc8b27a,
  buttons: [
    {id: 'mani', label: '🥜 Maní'}, {id: 'agua', label: '🪣 Agua'}, {id: 'ducha', label: '💦 Ducha'},
    {id: 'mamar', label: '🍼 Mamar'}, {id: 'barrito', label: '📢 Barrito'},
  ],
  commands: [
    ['peanut', ['mani', 'maní', 'cacahuate', 'cacahuete', 'peanut', 'peanuts', 'nuts']],
    ['drink', ['bebe', 'toma agua', 'agua', 'tienes sed', 'drink', 'water']],
    ['shower', ['ducha', 'duchate', 'dúchate', 'bañate', 'báñate', 'baño', 'shower', 'bath', 'splash']],
    ['nurse', ['mamar', 'mama', 'leche', 'tetero', 'milk', 'nurse', 'feed the baby']],
    ['trunk', ['trompa', 'saludo', 'saluda con la trompa', 'trunk', 'trunk up', 'salute']],
    ['stomp', ['pisoton', 'pisotón', 'pisa', 'stomp']],
    ['baby', ['bebe ven', 'bebé ven', 'bebe', 'bebé', 'hijo', 'baby', 'calf']],
    ['speak', ['barrito', 'barrita', 'trompeta', 'trumpet']],
  ],
  help: '<b>Dile al elefante</b> (español o inglés):<br>🐾 <b>ven</b> / come · 🧍 <b>quieto</b> / stay · 🌿 <b>libre</b> / free<br>📢 <b>habla</b> / speak (barrito) · 🐘 <b>trompa</b> / trunk (saludo)<br>🥜 <b>maní</b> / peanut · 🪣 <b>bebe</b> / drink · 💦 <b>dúchate</b> / shower<br>🍼 <b>mamar</b> / milk (el bebé toma leche) · 🦶 <b>pisotón</b> / stomp<br>🦘 <b>salta</b> / jump · 💨 <b>corre</b> / run · 🪑 <b>siéntate</b> / sit<br><small>Toca 🇪🇸/🇺🇸 para cambiar el idioma que escucha. Con los botones de abajo eliges dónde poner el maní o el balde: toca el botón y luego el piso.</small>',
  onPlace, onButton, onTap, command, update,
});
ra.cfg.ready = Promise.all([
  ra.load('elefante.glb').then(g => { momG = g }),
  ra.load('elefante_bebe.glb').then(g => { babyG = g }),
]);

// ---------- props made in code ----------
function makePeanut() {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({color: 0xc9a46a, roughness: .9});
  for (const z of [-.016, .016]) { const s = new THREE.Mesh(new THREE.SphereGeometry(.019, 12, 9), m); s.scale.set(1, .95, 1.15); s.position.z = z; s.castShadow = true; g.add(s) }
  const w = new THREE.Mesh(new THREE.SphereGeometry(.015, 10, 8), m); w.scale.set(1, .9, 1.3); g.add(w); return g
}
function makePile() {
  const g = new THREE.Group(); g.userData.nuts = [];
  for (let i = 0; i < 18; i++) { const n = makePeanut(); const a = rnd(0, 6.28), r = Math.sqrt(Math.random()) * .13;
    n.position.set(Math.cos(a) * r, .018 + (r < .06 ? .03 * Math.random() : 0), Math.sin(a) * r); n.rotation.set(rnd(-.5, .5), rnd(0, 6.28), rnd(-.4, .4)); g.add(n); g.userData.nuts.push(n) }
  return g
}
function makeBucket() {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({color: 0xb8bfc6, metalness: .75, roughness: .35, side: THREE.DoubleSide});
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.26, .2, .38, 36, 1, true), metal); body.position.y = .19; body.castShadow = true; g.add(body);
  const bot = new THREE.Mesh(new THREE.CircleGeometry(.2, 32).rotateX(-Math.PI / 2), metal); bot.position.y = .004; g.add(bot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.26, .012, 8, 40).rotateX(Math.PI / 2), metal); rim.position.y = .38; g.add(rim);
  for (const y of [.12, .26]) { const rib = new THREE.Mesh(new THREE.TorusGeometry(.2 + y * .158, .006, 6, 40).rotateX(Math.PI / 2), metal); rib.position.y = y; g.add(rib) }
  const handle = new THREE.Mesh(new THREE.TorusGeometry(.26, .008, 6, 30, Math.PI), metal); handle.position.y = .38; handle.rotation.y = Math.PI / 2; handle.rotation.z = 0; g.add(handle);
  const wat = new THREE.Mesh(new THREE.CircleGeometry(.245, 36).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: 0x3f8fb8, roughness: .1, metalness: .1, transparent: true, opacity: .85}));
  wat.position.y = .34; g.add(wat); g.userData.water = wat; return g
}
function setWater(v) { water = Math.max(0, v); if (bucket) { const w = bucket.userData.water; w.position.y = .02 + .32 * water; w.scale.setScalar(.8 + .2 * water); w.visible = water > .02 } }

// water spray particles
const N = 360; const sprayPos = new Float32Array(N * 3), sprayVel = new Float32Array(N * 3), sprayLife = new Float32Array(N);
const sprayGeo = new THREE.BufferGeometry(); sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
const spray = new THREE.Points(sprayGeo, new THREE.PointsMaterial({color: 0xd6f0ff, size: .05, transparent: true, opacity: .85, depthWrite: false}));
spray.frustumCulled = false; let emitting = 0, emitIdx = 0;
function sprayTick(dt) {
  if (emitting > 0 && mom) { emitting -= dt;
    const tip = ra.boneWorld(mom, 'tr5'), t4 = ra.boneWorld(mom, 'tr4'); const dir = tip.clone().sub(t4).normalize();
    const back = mom.fwd().multiplyScalar(-1);
    for (let k = 0; k < 14; k++) { const i = emitIdx = (emitIdx + 1) % N;
      sprayPos.set([tip.x, tip.y, tip.z], i * 3);
      const v = dir.clone().multiplyScalar(2.2).addScaledVector(back, 1.6).add(new THREE.Vector3(rnd(-.5, .5), rnd(0, .6), rnd(-.5, .5)));
      sprayVel.set([v.x, v.y, v.z], i * 3); sprayLife[i] = 1.4 } }
  for (let i = 0; i < N; i++) { if (sprayLife[i] <= 0) { sprayPos[i * 3 + 1] = -99; continue } sprayLife[i] -= dt;
    sprayVel[i * 3 + 1] -= 9.8 * dt; for (let a = 0; a < 3; a++) sprayPos[i * 3 + a] += sprayVel[i * 3 + a] * dt;
    if (sprayPos[i * 3 + 1] < 0) sprayLife[i] = 0 }
  sprayGeo.attributes.position.needsUpdate = true;
}

// ---------- placement ----------
function onPlace(p, yaw) {
  mom = ra.creature(momG, {walkSpeed: .5, turn: .9, accel: .6, wander: 3, once: ['Pisoton', 'Barrito']});
  mom.pos.copy(p); mom.yaw = yaw; mom.home = p.clone(); ra.world.add(mom.obj); mom.to('Quieta', 0);
  baby = ra.creature(babyG, {walkSpeed: .2, run: 'Trote', runSpeed: .44, turn: 2.2, accel: 1.2, wander: 1.5, once: ['Pisoton']});
  baby.pos.copy(mom.local(1.25, 0, -.4)); baby.yaw = yaw; ra.world.add(baby.obj); baby.to('Quieta', 0);
  babyFollow();
  ra.world.add(spray); ra.tickers.push(sprayTick);
  ra.play('barrito', .8);
  say('🐘 ¡Mírala! Una elefanta y su bebé. Dile "¡ven!" o usa los botones de abajo.');
}
function babyFollow() { baby.set('follow', {get: () => mom.local(1.35, 0, -.5), near: .45}) }

// ---------- actions ----------
function giveRest(c) { c.idle(); c.st.wait = rnd(8, 12) }
function feedPeanuts() {
  if (!pile) return; busy = true; ra.busy = true;
  say('🥜 ¡Huele el maní! Camina hacia él…');
  mom.approach(pile.position, 1.68, () => pickOnce(0));
}
function pickOnce(n) {
  if (!pile) { busy = ra.busy = false; return }
  let carried = null;
  if (n === 0) say('🐘 Usa la punta de su trompa como si fuera un dedo para agarrar el maní.');
  mom.act('Recoger', 4.8, () => {
    if (pile && pile.userData.nuts.length) pickOnce(n + 1);
    else { if (pile) { ra.world.remove(pile); pile = null } busy = ra.busy = false; say('😋 ¡Se comió todo el maní! Su trompa tiene más de 40.000 músculos.'); giveRest(mom) }
  }, [
    [1.15, () => { const nuts = pile?.userData.nuts; if (!nuts?.length) return; carried = new THREE.Group(); for (let i = 0; i < 6 && nuts.length; i++) { const nut = nuts.pop(); pile.remove(nut); nut.position.set(rnd(-.03, .03), 0, rnd(-.03, .03)); carried.add(nut) }
      ra.world.add(carried); carried.userData.f = attach(ra, carried, mom, 'tr5', new THREE.Vector3(0, -.04, .02)) }],
    [2.9, () => { if (carried) { detach(ra, carried.userData.f); ra.world.remove(carried); carried = null } ra.play('crunch', .9) }],
    [3.4, () => ra.play('crunch', .7)],
  ]);
}
function drink(after) {
  if (!bucket) return; busy = ra.busy = true;
  if (water < .05) { setWater(1); say('🪣 Llenamos el balde otra vez.') }
  say('🪣 Va a tomar agua…');
  mom.approach(bucket.position, 2.06, () => {
    say('💧 Chupa el agua con la trompa y luego se la echa en la boca. ¡Un elefante toma hasta 200 litros al día!');
    mom.act('Beber', 6, () => { busy = ra.busy = false; if (after) after(); else giveRest(mom) }, [
      [1.2, () => ra.play('splash', .35, 1.4)], [2.3, () => setWater(water - .3)], [4.2, () => ra.play('splash', .5, .8)]]);
  });
}
function shower() {
  if (!bucket) { ra.ask('agua', 'Primero pon el balde: toca el piso donde quieres ponerlo'); return }
  busy = ra.busy = true; if (water < .05) setWater(1);
  mom.approach(bucket.position, 2.06, () => {
    say('💦 ¡Hora del baño! Se echa agua para refrescarse y cuidar su piel del sol.');
    mom.act('Ducha', 6, () => { busy = ra.busy = false; giveRest(mom); say('😎 ¡Qué fresquita quedó! Después se echa tierra encima como protector solar.') }, [
      [1.3, () => ra.play('splash', .3, 1.4)], [2.2, () => setWater(water - .35)],
      [3.25, () => { emitting = 1.6; ra.play('splash', 1, 1) }], [4.0, () => ra.play('splash', .8, .9)]]);
  });
}
function nurse() {
  if (!baby) return; busy = ra.busy = true; mom.hold('Quieta');
  say('🍼 El bebé va a tomar leche de su mamá…');
  const spot = () => mom.local(1.05, 0, .3);
  baby.goto(spot(), () => { baby.turnTo(mom.local(0, 0, .3), () => {
    say('🍼 ¡Está mamando! Dobla la trompa hacia arriba y toma la leche con la boca. Toma unos 10 litros al día.');
    baby.act('Mamar', 9, () => { busy = ra.busy = false; babyFollow(); mom.idle(); say('🐘 ¡Barriga llena! Los bebés elefantes toman leche hasta los 2 o 3 años.') })
  }) }, {dist: .12});
}
function trumpet() { if (busy) return; mom.act('Barrito', 3, () => giveRest(mom), [[.35, () => ra.play('barrito', 1)]]); say('📢 ¡Barrito! Así se comunican los elefantes… ¡y también por el piso, con sus patas!') }

// ---------- buttons & taps ----------
function onButton(id) {
  if (busy && id !== 'barrito') { say('🐘 Espera, está ocupada…'); return }
  if (id === 'mani') ra.ask('mani', 'Toca el piso donde quieres tirar el maní');
  else if (id === 'agua') ra.ask('agua', 'Toca el piso donde quieres poner el balde de agua');
  else if (id === 'ducha') shower();
  else if (id === 'mamar') nurse();
  else if (id === 'barrito') trumpet();
}
function onTap(id, p) {
  if (id === 'mani') { if (pile) ra.world.remove(pile); pile = makePile(); pile.position.copy(p); ra.world.add(pile); feedPeanuts() }
  else if (id === 'agua') { if (bucket) ra.world.remove(bucket); bucket = makeBucket(); bucket.position.copy(p); ra.world.add(bucket); setWater(1); drink() }
}
function command(c) {
  if (busy && !['stay', 'speak'].includes(c)) { say('🐘 ¡Está ocupada! Espera un momento.'); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); const d = mom.pos.distanceTo(cp);
      mom.free = false; ra.play('barrito', .6);
      if (d < 3) { mom.turnTo(cp, () => mom.hold('Quieta')); say('🐘 ¡Aquí estoy!') }
      else { mom.approach(cp, 2.6, () => { mom.hold('Quieta'); say('🐘 ¡Aquí está! Prueba: "trompa", "barrito", "pisotón"…') }); say('🐾 ¡Te escuchó! Ya viene, despacito.') } break }
    case 'stay': mom.free = false; mom.hold('Quieta'); say('🧍 Se queda quieta. Dale la vuelta y mírala de cerca: ¡mira sus orejas y su trompa!'); break;
    case 'free': mom.free = true; mom.idle(); babyFollow(); say('🌿 Anda libre por ahí con su bebé.'); break;
    case 'speak': trumpet(); break;
    case 'trunk': case 'sit': mom.free = false; mom.hold('Saludo'); say(c === 'sit' ? '🐘 Los elefantes casi nunca se sientan… ¡pero te saluda con la trompa!' : '🐘 ¡Te saluda con la trompa!'); break;
    case 'lie': mom.free = false; mom.hold('Quieta'); say('😴 ¿Sabías que los elefantes casi siempre duermen de pie? Duermen solo unas 2 horas al día.'); break;
    case 'jump': case 'stomp': mom.act('Pisoton', 1.6, () => mom.hold('Quieta'), [[.62, () => ra.play('crunch', .3, .5)]]);
      say(c === 'jump' ? '🦶 ¡Los elefantes no pueden saltar! Pero sí pueden dar un pisotón.' : '🦶 ¡Pisotón! Sienten vibraciones del piso con sus patas.'); break;
    case 'run': { const f = mom.fwd(); mom.goto(mom.pos.clone().addScaledVector(f, 5), () => giveRest(mom), {run: true}); say('💨 Los elefantes no corren como otros animales, ¡caminan muy rápido!'); break }
    case 'eat': case 'peanut': ra.ask('mani', 'Toca el piso donde quieres tirar el maní'); break;
    case 'drink': if (bucket) drink(); else ra.ask('agua', 'Toca el piso donde quieres poner el balde de agua'); break;
    case 'shower': shower(); break;
    case 'nurse': nurse(); break;
    case 'baby': babyFollow(); baby.goto(ra.camFloorPos().lerp(baby.pos, .6), () => { baby.act('Juego', 3, () => babyFollow()) }); say('🐘 ¡El bebé viene a jugar contigo!'); break;
  }
}
function update(dt) {
  // keep the baby out of mom's body (simple ellipse push in mom's frame)
  if (!mom || !baby || baby.state === 'act') return;
  const f = mom.fwd(), d = baby.pos.clone().sub(mom.pos);
  let x = d.x * f.z - d.z * f.x, z = d.x * f.x + d.z * f.z;
  if (z > -2.1 && z < 1.4 && Math.abs(x) < .95) { x = (x >= 0 ? 1 : -1) * .95; baby.pos.set(mom.pos.x + f.z * x + f.x * z, 0, mom.pos.z - f.x * x + f.z * z) }
}
