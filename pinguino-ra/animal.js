// Pingüino emperador en realidad aumentada: pescado, se desliza de panza en la nieve, el polluelo a su lado pide comida, llamada.
import {RA, THREE, rnd, attach, detach} from '../ra-comun/core.js?v=1797300001';

let mom = null, chick = null, momG = null, chickG = null, fishG = null, busy = false, fish = null, snow = null, slide = null, sparks = [];
const say = t => ra.msg(t);
const BEAK = new THREE.Vector3(0, .10, .20);   // beak tip from the head bone (m)

const ra = new RA({
  emoji: '🐧', title: 'Pingüino emperador de tamaño real', theName: 'al pingüino emperador',
  intro: 'Pon a la mamá pingüino emperador y a su polluelo en tu cuarto o en el patio. Dale pescado, mira cómo se desliza de panza en la nieve y cómo alimenta a su polluelo.',
  placeText: '¡Listo! Toca el piso donde quieres que aparezcan los pingüinos',
  sounds: {call: 'pinguino.mp3', call2: 'pinguino2.mp3', splash: 'splash.mp3', pasos: '../ra-comun/snd/pasos2.mp3', nieve: '../ra-comun/snd/nieve.mp3'},
  steps: [{snd: 'pasos', who: () => mom, vol: .3}],
  usdz: 'pinguino.usdz', qlimg: 'pinguino-ql.jpg',
  sizes: {'Tamaño real': 1, 'Pequeño': 0.6},
  realText: '🐧 ¡Mide casi como un niño de 6 años: 1.15 metros! Es el pingüino más grande del mundo.',
  viewDist: 3, viewH: .9, shadowSpan: .6, groundColor: 0xe8eef2, zoneR: 1.8,
  buttons: [
    {id: 'pez', label: '🐟 Pescado'}, {id: 'panza', label: '🛷 Deslizarse'}, {id: 'polluelo', label: '🐣 Polluelo'},
    {id: 'aletear', label: '🪽 Aletear'}, {id: 'sonido', label: '📢 Llamada'},
  ],
  commands: [
    ['fish', ['pescado', 'pez', 'comida', 'fish', 'food']],
    ['slide', ['deslizate', 'deslízate', 'desliza', 'panza', 'barriga', 'tobogan', 'tobogán', 'slide', 'belly']],
    ['chick', ['polluelo', 'pollito', 'bebe', 'bebé', 'cria', 'cría', 'chick', 'baby']],
    ['flap', ['aletea', 'aletear', 'alas', 'aletas', 'flap', 'wings']],
  ],
  help: '<b>Dile al pingüino</b> (español o inglés):<br>🐾 <b>ven</b> / come · 🧍 <b>quieto</b> / stay · 🌿 <b>libre</b> / free<br>🐟 <b>pescado</b> / fish · 🛷 <b>deslízate</b> / slide · 🐣 <b>polluelo</b> / chick<br>🪽 <b>aletea</b> / flap · 📢 <b>habla</b> / speak<br><small>Toca 🇪🇸/🇺🇸 para cambiar el idioma que escucha. Con 🐟 y 🛷 eliges el lugar: toca el botón y luego el piso.</small>',
  onPlace, onButton, onTap, onFreeTap, command, update,
});
ra.cfg.ready = Promise.all([ra.load('pinguino.glb').then(g => { momG = g }), ra.load('pinguino_cria.glb').then(g => { chickG = g }), ra.load('pez.glb').then(g => { fishG = g })]);

const SPOT = [.55, -.05];   // chick always BESIDE mom (right side, a little behind), never on top
function onPlace(p, yaw) {
  mom = ra.creature(momG, {walkSpeed: .32, turn: 2, accel: 1, wander: 1, nose: .25, rad: .3});
  mom.pos.copy(p); mom.yaw = yaw; mom.home = p.clone(); ra.world.add(mom.obj); mom.to('Quieta', 0); mom.roam = true;
  chick = ra.creature(chickG, {walkSpeed: .35, turn: 3, accel: 1.5, wander: .3, nose: .1, rad: .15});
  chick.pos.copy(mom.local(SPOT[0], 0, SPOT[1])); chick.yaw = yaw; ra.world.add(chick.obj); chick.to('Quieta', 0); chickBeside();
  ra.play('call', .7);
  say('🐧 ¡Una mamá pingüino emperador con su polluelo! Viven en la Antártida, el lugar más frío del mundo. Dile "¡ven!" o usa los botones.');
}
function chickBeside() { chick.set('follow', {get: () => mom.local(SPOT[0], 0, SPOT[1]), near: .12}) }
const rest = c => { c.idle(); c.st.wait = rnd(7, 11) };
const free = () => { busy = ra.busy = false; mom.free = true };

// ---------- fish ----------
function dropFish(p) {
  if (fish) ra.world.remove(fish); fish = ra.prop(fishG); fish.scale.multiplyScalar(.75); fish.rotation.set(0, rnd(0, 6.28), Math.PI / 2); fish.position.copy(p); fish.position.y = .03; ra.world.add(fish);
  busy = ra.busy = true; mom.free = false; ra.play('splash', .5); say('🐟 ¡Un pescado! Allá va… caminando como un pingüino: ¡de un lado a otro!');
  mom.approach(p, .42, () => {
    const f = fish; let fa = null;
    mom.act('Comer', 3, () => { if (fa) detach(ra, fa); if (f) ra.world.remove(f); if (fish === f) fish = null; free(); rest(mom);
      say('😋 ¡Se lo tragó entero, de cabeza! Los pingüinos no tienen dientes: su lengua tiene espinitas para que el pez no se escape.') },
      [[1.15, () => { ra.play('splash', .3, 1.6); fa = attach(ra, f, mom, 'head', BEAK.clone(), new THREE.Euler(0, Math.PI / 2, 0)) }],
       [2.0, () => f.scale.multiplyScalar(.6)], [2.4, () => f.scale.multiplyScalar(.5)], [2.7, () => { if (fa) detach(ra, fa); ra.world.remove(f) }]]);
  }, {});
}
// ---------- belly slide on snow ----------
function snowPatch(p, dir) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 64, 0);
  gr.addColorStop(0, 'rgba(240,246,252,0)'); gr.addColorStop(.25, 'rgba(250,252,255,.9)'); gr.addColorStop(.75, 'rgba(250,252,255,.9)'); gr.addColorStop(1, 'rgba(240,246,252,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  const ge = g.createLinearGradient(0, 0, 0, 256); ge.addColorStop(0, 'rgba(0,0,0,1)'); ge.addColorStop(.12, 'rgba(0,0,0,0)'); ge.addColorStop(.88, 'rgba(0,0,0,0)'); ge.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = ge; g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); const L = 3.4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, L).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: t, transparent: true, depthWrite: false, roughness: .85}));
  m.position.copy(p).addScaledVector(dir, L / 2 - .3); m.position.y = .006; m.rotation.y = Math.atan2(dir.x, dir.z); m.receiveShadow = true; return m;
}
function bellySlide(target) {
  if (busy) return; busy = ra.busy = true; mom.free = false;
  const go = () => {
    const dir = mom.fwd(); if (snow) ra.world.remove(snow); snow = snowPatch(mom.pos, dir); ra.world.add(snow); snow.userData.life = 12;
    say('🛷 ¡Se tira de panza! Así se deslizan los pingüinos sobre el hielo: ¡más rápido que caminando y sin cansarse!');
    mom.act('Echarse', 1, () => { mom.hold('Barriga'); slide = {t: 0, v: 1.4}; ra.play('splash', .25, 1.4); ra.play('nieve', .8, 1.2) }, [], .3);
  };
  if (target) mom.turnTo(target, go); else go();
}
function slideStep(dt) {
  if (!slide) return; slide.t += dt; const v = slide.v * Math.max(0, 1 - slide.t / 2.6); const f = mom.fwd();
  ra.stepMove(mom, f.x * v * dt, f.z * v * dt);
  if (Math.random() < .5 && v > .2) spark(mom.local(rnd(-.15, .15), .05, -.3));
  if (slide.t > 2.6) { slide = null; mom.act('Levantarse', 1, () => { free(); rest(mom); say('🐧 ¡Otra vez de pie! Con sus aletas y sus patas empuja para deslizarse.') }, [], .3) }
}
function spark(p) {
  const s = new THREE.Mesh(new THREE.SphereGeometry(.012, 6, 4), new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true}));
  s.position.copy(p); s.userData = {v: new THREE.Vector3(rnd(-.4, .4), rnd(.4, .9), rnd(-.4, .4)), t: 0}; ra.world.add(s); sparks.push(s);
}
// ---------- chick: begs beside mom, she feeds it beak to beak ----------
function feedChick() {
  if (busy) return; busy = ra.busy = true; mom.free = false;
  say('🐣 ¡El polluelo tiene hambre! Pide comida silbando y moviendo la cabeza…'); ra.play('call2', .9, 1.5);
  const cp = ra.camFloorPos(); const side = mom.local(.42, 0, .16);
  chick.goto(side, () => { chick.turnTo(mom.pos, () => {
    chick.act('Pedir', 2, () => chick.hold('Pedir'), [[.2, () => ra.play('call2', .8, 1.6)]], .3);
    mom.turnTo(chick.pos, () => mom.act('Alimentar', 4, () => { chick.act('Quieta', 1, chickBeside); free(); rest(mom);
      say('💗 ¡Listo! La mamá le guarda comida en la pancita y se la da de su pico. El papá también lo cuida: ¡lo calienta sobre sus patas!') },
      [[1.2, () => ra.play('call', .4, 1.3)]], .5));
  }) }, {dist: .05});
  say('🐣 Se pone al lado de su mamá y abre el pico.');
}
function call() { ra.play('call', 1); if (!busy) mom.act('Llamada', 3, () => rest(mom), [], .4);
  setTimeout(() => { ra.play('call2', .8, 1.6); if (chick.st.name !== 'act') chick.act('Pedir', 2, chickBeside, [], .3) }, 1600);
  say('📢 Cada pingüino tiene su propio canto. ¡Entre miles de pingüinos, el polluelo reconoce la voz de su mamá!') }
function flap() { if (busy) return; mom.act('Aletear', 2.5, () => rest(mom), [], .3);
  say('🪽 ¡No puede volar! Sus aletas son duras como remos: bajo el agua "vuela" y bucea más de 500 metros de profundidad.') }

function onFreeTap(p) {
  if (mom && !busy) { const l = mom.obj.worldToLocal(ra.world.localToWorld(p.clone())); if (Math.hypot(l.x, l.z) < .4) return flap() }
}
function update(dt) {
  slideStep(dt);
  for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i], u = s.userData; u.t += dt; u.v.y -= 3 * dt; s.position.addScaledVector(u.v, dt); s.material.opacity = 1 - u.t / .7; if (u.t > .7) { ra.world.remove(s); sparks.splice(i, 1) } }
  if (snow && (snow.userData.life -= dt) < 2) { snow.material.opacity = Math.max(0, snow.userData.life / 2); if (snow.userData.life <= 0) { ra.world.remove(snow); snow = null } }
}
function onButton(id) {
  if (id === 'sonido') return call();
  if (busy) { say('🐧 Espera, está ocupada…'); return }
  if (id === 'pez') ra.ask('pez', 'Toca el piso donde quieres poner el pescado');
  else if (id === 'panza') ra.ask('panza', 'Toca el piso hacia donde quieres que se deslice');
  else if (id === 'polluelo') feedChick();
  else if (id === 'aletear') flap();
}
function onTap(id, p) { if (id === 'pez') dropFish(p); else if (id === 'panza') bellySlide(p) }
function command(c) {
  if (c === 'speak') return call();
  if (busy && c !== 'stay') { say('🐧 ¡Está ocupada! Espera un momento.'); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); mom.free = false; mom.approach(cp, 1, () => { mom.hold('Quieta'); say('🐧 ¡Aquí está! Mira las manchas amarillas de su cuello.') }); say('🐾 ¡Te escuchó! Ya viene… caminando de lado a lado.'); break }
    case 'stay': mom.free = false; mom.hold('Quieta'); say('🧍 Se queda quieta. ¡Dale la vuelta! Su espalda negra y su pancita blanca la esconden en el mar.'); break;
    case 'free': mom.free = true; mom.idle(); say('🌿 Anda libre por ahí.'); break;
    case 'run': case 'slide': case 'lie': bellySlide(null); break;
    case 'jump': flap(); break;
    case 'sit': mom.free = false; mom.hold('Quieta'); say('🐧 Los pingüinos emperador casi no se sientan: ¡duermen de pie!'); break;
    case 'eat': case 'fish': ra.ask('pez', 'Toca el piso donde quieres poner el pescado'); break;
    case 'chick': feedChick(); break;
    case 'flap': flap(); break;
  }
}
