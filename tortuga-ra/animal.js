// Tortuga gigante de Galápagos en realidad aumentada: come tuna, se esconde en el caparazón (también si la tocas),
// estira el cuello, y un nido de huevos que el niño ayuda a romper para que nazcan las tortuguitas.
import {RA, THREE, rnd} from '../ra-comun/core.js';

let mom = null, momG = null, babyG = null, tunaG = null, busy = false, tuna = null, nest = null, eggs = [], babies = [], hatchReady = false;
const say = t => ra.msg(t);
const EAT_REACH = .86;   // mouth ahead of the root while eating (m)
const NEGG = 5;

const ra = new RA({
  emoji: '🐢', title: 'Tortuga gigante de tamaño real', theName: 'a la tortuga gigante',
  intro: 'Pon una tortuga gigante de Galápagos en tu cuarto o en el patio. Dale tuna (hoja de cactus), tócala para que se esconda en su caparazón y ayuda a nacer a sus tortuguitas.',
  placeText: '¡Listo! Toca el piso donde quieres que aparezca la tortuga',
  sounds: {grr: 'tortuga.mp3', hiss: 'siseo.mp3', crunch: 'mordisco.mp3'},
  usdz: 'tortuga.usdz', qlimg: 'tortuga-ql.jpg',
  sizes: {'Tamaño real': 1, 'Tamaño casa': 0.5},
  realText: '🐢 ¡Mide casi 2 metros con el cuello estirado y pesa como 3 personas grandes!',
  viewDist: 3.5, viewH: 1.1, shadowSpan: .9, groundColor: 0xb59a6e, zoneR: 1.6,
  buttons: [
    {id: 'tuna', label: '🌵 Tuna'}, {id: 'esconder', label: '🐢 Esconderse'}, {id: 'nido', label: '🥚 Nido'},
    {id: 'estirar', label: '🦒 Cuello'}, {id: 'sonido', label: '🔊 Sonido'},
  ],
  commands: [
    ['food', ['tuna', 'cactus', 'comida', 'hoja', 'food', 'leaf']],
    ['hide', ['escondete', 'escóndete', 'esconder', 'caparazon', 'caparazón', 'hide', 'shell']],
    ['nest', ['nido', 'huevos', 'huevo', 'nest', 'eggs', 'egg']],
    ['stretch', ['cuello', 'estira', 'estírate', 'estirate', 'arriba', 'neck', 'stretch', 'up']],
    ['babies', ['tortuguitas', 'bebes', 'bebés', 'crias', 'crías', 'babies', 'baby']],
  ],
  help: '<b>Dile a la tortuga</b> (español o inglés):<br>🐾 <b>ven</b> / come · 🧍 <b>quieta</b> / stay · 🌿 <b>libre</b> / free<br>🌵 <b>tuna</b> / food · 🐢 <b>escóndete</b> / hide · 🦒 <b>cuello</b> / neck<br>🥚 <b>nido</b> / nest · 🔊 <b>habla</b> / speak<br><small>Toca 🇪🇸/🇺🇸 para cambiar el idioma que escucha. Con 🌵 y 🥚 eliges el lugar: toca el botón y luego el piso. Si tocas a la tortuga, ¡se esconde! Para romper un huevo, tócalo varias veces.</small>',
  onPlace, onButton, onTap, onFreeTap, command, update,
});
ra.cfg.ready = Promise.all([ra.load('tortuga.glb').then(g => { momG = g }), ra.load('tortuguita.glb').then(g => { babyG = g }), ra.load('tuna.glb').then(g => { tunaG = g })]);

function onPlace(p, yaw) {
  mom = ra.creature(momG, {walkSpeed: .16, run: null, turn: .7, accel: .4, wander: 1.2, nose: .95, rad: .5});
  mom.pos.copy(p); mom.yaw = yaw; mom.home = p.clone(); ra.world.add(mom.obj); mom.to('Quieta', 0);
  ra.play('grr', .6);
  say('🐢 ¡Una tortuga gigante de Galápagos! Puede vivir más de 100 años. Dile "¡ven!" o usa los botones.');
}
const rest = c => { c.idle(); c.st.wait = rnd(7, 11) };
const free = () => { busy = ra.busy = false; mom.free = true };

// ---------- tuna (cactus pad) ----------
function dropTuna(p) {
  if (tuna) ra.world.remove(tuna); tuna = ra.prop(tunaG); tuna.rotation.set(Math.PI / 2 - .15, rnd(0, 6.28), 0); tuna.position.copy(p); tuna.position.y = .03; ra.world.add(tuna);
  busy = ra.busy = true; mom.free = false; say('🌵 ¡Una tuna! Es la hoja del cactus: su comida favorita. Va despacito… las tortugas no tienen prisa.');
  mom.approach(p, EAT_REACH, () => {
    const t = tuna; const bite = s => () => { ra.play('crunch', .7, .7); if (t) t.scale.multiplyScalar(s) };
    mom.act('Comer', 6, () => mom.act('Comer', 6, () => { if (t) ra.world.remove(t); if (tuna === t) tuna = null; free(); rest(mom);
      say('😋 ¡Se la comió con espinas y todo! El cactus también le da agua: puede pasar un año sin beber.') }, [[1.3, bite(.8)], [2.5, bite(.75)], [3.7, bite(.6)]]),
    [[1.3, bite(.88)], [2.5, bite(.88)], [3.7, bite(.85)]]);
    say('🌵 ¡Ñam! No tiene dientes: corta con su pico duro, como unas tijeras.');
  }, {});
}
// ---------- hide in the shell, stretch the neck ----------
function hide(fromTap) {
  if (busy) return; busy = ra.busy = true; mom.free = false; ra.play('hiss', 1);
  say(fromTap ? '🐢 ¡Uy, se asustó! Mete la cabeza y las patas en su caparazón y suelta un "¡ffff!".' : '🐢 ¡Se esconde en su caparazón! Al meter la cabeza saca el aire: por eso suena "¡ffff!".');
  mom.act('Esconderse', 6, () => { free(); rest(mom); say('🐢 Ya salió. Su caparazón es su casa: crece con ella toda la vida.') }, [], .2);
}
function stretch() {
  if (busy) return; busy = ra.busy = true; mom.free = false; ra.play('grr', .5);
  mom.act('Estirar', 4, () => { free(); rest(mom) }, [], .6);
  say('🦒 ¡Estira el cuello bien alto! Así alcanza las tunas de los cactus… y les muestra a otras tortugas quién es la más alta.');
}
function grunt() { ra.play('grr', 1); if (!busy) mom.act('Estirar', 4, () => rest(mom), [], .6);
  say('🔊 Las tortugas casi no hacen ruido… pero los machos grandes hacen este sonido fuerte. ¡Y sisean al esconderse!') }

// ---------- nest and eggs (made in code); the child taps to hatch them ----------
function eggTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#f3eee4'; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${170 + rnd(0, 50) | 0},${160 + rnd(0, 50) | 0},${140 + rnd(0, 40) | 0},${rnd(.06, .18)})`; g.fillRect(rnd(0, 256), rnd(0, 128), 1.5, 1.5) }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return {t, c};
}
function drawCracks(egg) {
  const g = egg.userData.tex.c.getContext('2d'); g.strokeStyle = '#5a4a38'; g.lineWidth = 2.4; g.lineCap = 'round';
  for (let n = 0; n < 4; n++) { let x = rnd(0, 256), y = rnd(30, 50); g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += rnd(-14, 14); y += rnd(-9, 9); g.lineTo(x, Math.max(18, Math.min(62, y))) } g.stroke() }
  egg.userData.tex.t.needsUpdate = true;
}
function makeEgg() {   // round like a billiard ball, ~6 cm
  const tex = eggTexture(); const mat = new THREE.MeshStandardMaterial({map: tex.t, roughness: .5, metalness: 0, side: THREE.DoubleSide});
  const o = new THREE.Group(); const R = .03;
  const cup = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, Math.PI * .35, Math.PI * .65), mat);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 6, 0, Math.PI * 2, 0, Math.PI * .35), mat);
  for (const m of [cup, cap]) { m.scale.setScalar(R); m.castShadow = true; m.receiveShadow = true }
  const body = new THREE.Group(); body.add(cup, cap); body.position.y = R * .95; o.add(body);
  o.userData = {tex, cup, cap, body, taps: 0, wob: 0, done: false}; return o;
}
function makeNest(p) {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const gr = x.createRadialGradient(64, 64, 8, 64, 64, 64);
  gr.addColorStop(0, 'rgba(120,90,55,1)'); gr.addColorStop(.6, 'rgba(150,115,70,.95)'); gr.addColorStop(1, 'rgba(160,125,80,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(${90 + rnd(0, 80) | 0},${70 + rnd(0, 60) | 0},${40 + rnd(0, 40) | 0},.35)`; x.fillRect(rnd(16, 112), rnd(16, 112), 2, 2) }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const soil = new THREE.Mesh(new THREE.CircleGeometry(.32, 36).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: t, transparent: true, depthWrite: false, roughness: 1}));
  soil.position.y = .004; soil.receiveShadow = true; g.add(soil); g.position.copy(p);
  eggs = [];
  for (let i = 0; i < NEGG; i++) { const e = makeEgg(); const a = i / NEGG * Math.PI * 2 + rnd(-.2, .2), d = i === 0 ? 0 : .085;
    e.position.set(Math.sin(a) * d, 0, Math.cos(a) * d); e.rotation.y = rnd(0, 6.28); e.userData.body.rotation.set(rnd(-.4, .4), 0, rnd(-.4, .4)); g.add(e); eggs.push(e) }
  return g;
}
function placeNest(p) {
  if (nest) ra.world.remove(nest); for (const b of babies) ra.world.remove(b.obj); babies = [];
  nest = makeNest(p); ra.world.add(nest); hatchReady = false; busy = ra.busy = true; mom.free = false;
  say('🥚 ¡Un nido! La mamá tortuga cava un hoyo con sus patas de atrás y pone huevos redondos como pelotitas.');
  mom.approach(p, .7, () => {
    mom.act('Quieta', 3, () => {
      say('🌞 El sol calienta la tierra y los huevos tardan ¡4 a 8 meses! en nacer. Vamos a adelantar el tiempo…');
      setTimeout(() => { if (!nest) return; hatchReady = true; free(); rest(mom);
        ra.guide('👆', 'Toca los huevos para ayudar a las tortuguitas a salir', true); say('👆 ¡Ayúdalas! Toca cada huevo varias veces para romper el cascarón.') }, 4000);
    }, [], .6);
  });
}
function tapEgg(e) {
  const u = e.userData; if (u.done) return; u.taps++; u.wob = 1; ra.play('crunch', .7, 1.8 + rnd(0, .3)); drawCracks(e); ra.guide(null);
  if (u.taps === 1 && !babies.length) say('🥚 ¡Crac! La tortuguita rompe el cascarón con un "diente de huevo" en la punta del pico.');
  if (u.taps >= 3) hatch(e);
}
const BSPOT = i => [(i % 2 ? -1 : 1) * (.62 + .1 * (i >> 1)), -.15 - .18 * (i >> 1)];   // beside mom, never on top
function hatch(e) {
  const u = e.userData; u.done = true;
  ra.world.attach(u.cap); u.flyCap = {v: new THREE.Vector3(rnd(-.3, .3), .8, rnd(-.3, .3))};
  const b = ra.creature(ra.clone(babyG), {walkSpeed: .12, turn: 2.5, accel: 1, wander: .3, nose: .05, rad: .04, once: ['Nacer']});
  const p = new THREE.Vector3(); e.getWorldPosition(p); ra.world.worldToLocal(p); b.pos.copy(p); b.yaw = angToCam(p); b.obj.scale.setScalar(.6);
  ra.world.add(b.obj); b.idx = babies.length; babies.push(b);
  let t = 0; b.grow = dt => { t += dt; b.obj.scale.setScalar(Math.min(1, .6 + t * .2)); return t > 2 };
  b.act('Nacer', 2.2, () => { b.obj.scale.setScalar(1); b.pos.addScaledVector(b.fwd(), .05); setTimeout(() => babyFollow(b), 1500) }, [], .2);
  const n = babies.length;
  say(n === 1 ? '🐢 ¡Nació la primera tortuguita! Es tan pequeña como tu mano… y crecerá hasta pesar más de 200 kilos.' : n < NEGG ? `🐢 ¡Ya van ${n} tortuguitas! Toca los otros huevos.` : '🐢 ¡Nacieron todas! En la naturaleza se cuidan solas desde el primer día. Aquí pasean junto a la mamá.');
  if (n === NEGG) hatchReady = false;
}
const angToCam = p => { const c = ra.camFloorPos(); return Math.atan2(c.x - p.x, c.z - p.z) };
function babyFollow(b) { const s = BSPOT(b.idx); b.set('follow', {get: () => mom.local(s[0], 0, s[1]), near: .08}) }

function onFreeTap(p) {
  if (nest && hatchReady) {
    let best = null, bd = .15;
    for (const e of eggs) { if (e.userData.done) continue; const w = new THREE.Vector3(); e.getWorldPosition(w); ra.world.worldToLocal(w); const d = Math.hypot(w.x - p.x, w.z - p.z); if (d < bd) { bd = d; best = e } }
    if (best) return tapEgg(best);
  }
  // touching the tortoise (her shell or head on the floor plan) makes her hide
  if (mom && !busy) { const l = mom.obj.worldToLocal(ra.world.localToWorld(p.clone())); const s = mom.obj.scale.x || 1;
    if (Math.abs(l.x) < .55 && l.z > -.95 && l.z < 1.0) return hide(true) }
  if (nest && hatchReady && eggs.some(e => !e.userData.done)) say('👆 Toca justo encima de un huevo.');
}
function update(dt) {
  for (const e of eggs) { const u = e.userData;
    if (u.wob > 0) { u.wob = Math.max(0, u.wob - dt * 2); e.rotation.z = Math.sin(u.wob * 30) * .3 * u.wob }
    else if (hatchReady && !u.done) e.rotation.z = Math.sin(performance.now() / 160 + e.id) * .05 * (Math.sin(performance.now() / 900 + e.id) > .6 ? 1 : 0);
    if (u.flyCap) { const f = u.flyCap; if (u.cap.position.y > .01 || f.v.y > 0) { f.v.y -= 9.8 * dt; u.cap.position.addScaledVector(f.v, dt); u.cap.rotation.x += dt * 8 } else u.flyCap = null }
  }
  for (const b of babies) if (b.grow && b.grow(dt)) b.grow = null;
}

function onButton(id) {
  if (id === 'sonido') return grunt();
  if (busy) { say('🐢 Espera, está ocupada… ¡las tortugas hacen todo con calma!'); return }
  if (id === 'tuna') ra.ask('tuna', 'Toca el piso donde quieres poner la tuna');
  else if (id === 'esconder') hide(false);
  else if (id === 'nido') ra.ask('nido', 'Toca el piso donde quieres poner el nido');
  else if (id === 'estirar') stretch();
}
function onTap(id, p) { if (id === 'tuna') dropTuna(p); else if (id === 'nido') placeNest(p) }
function command(c) {
  if (c === 'speak') return grunt();
  if (busy && c !== 'stay') { say('🐢 ¡Está ocupada! Espera un momento.'); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); mom.free = false; mom.approach(cp, 1.3, () => { mom.hold('Quieta'); say('🐢 ¡Aquí está! Mira su caparazón: cada placa tiene anillos, como los árboles.') }); say('🐾 ¡Te escuchó! Ya viene… despacito.'); break }
    case 'stay': mom.free = false; mom.hold('Quieta'); say('🧍 Se queda quieta. ¡Dale la vuelta! Su caparazón tiene forma de silla de montar.'); break;
    case 'free': mom.free = true; mom.idle(); say('🌿 Anda libre por ahí… a su ritmo.'); break;
    case 'sit': case 'lie': case 'hide': hide(false); break;
    case 'jump': case 'run': say('🐢 ¡Las tortugas no corren ni saltan! Caminan menos de medio kilómetro por hora.'); break;
    case 'eat': case 'food': ra.ask('tuna', 'Toca el piso donde quieres poner la tuna'); break;
    case 'nest': ra.ask('nido', 'Toca el piso donde quieres poner el nido'); break;
    case 'stretch': stretch(); break;
    case 'babies': if (babies.length) say('🐢 ¡Ahí están las tortuguitas, junto a su mamá!'); else ra.ask('nido', 'Toca el piso donde quieres poner el nido'); break;
  }
}
