// Oso polar en realidad aumentada: pescado, se para en dos patas, rueda en la nieve, el osezno mama a su lado.
import {RA, THREE, rnd} from '../ra-comun/core.js?v=1797279196';
import {snoutOf, teatsOnBody, latch, milk} from '../ra-comun/leche.js?v=5';

let mom = null, cub = null, momG = null, cubG = null, fishG = null, busy = false, fish = null, snow = null;
const say = t => ra.msg(t);
const EAT_REACH = .60;   // mouth ahead of the root while eating (m)

const ra = new RA({
  emoji: '🐻‍❄️', title: 'Oso polar de tamaño real', theName: 'al oso polar',
  intro: 'Pon a la mamá osa polar y a su osezno en tu cuarto o en el patio. Dale pescado, haz que se pare en dos patas, que ruede en la nieve y que el osezno tome leche.',
  placeText: '¡Listo! Toca el piso donde quieres que aparezca la osa polar',
  sounds: {grr: 'grunido.mp3', huff: 'resoplido.mp3', crunch: 'mordisco.mp3', pasos: '../ra-comun/snd/pasos.mp3', pasos2: '../ra-comun/snd/pasos2.mp3', nieve: '../ra-comun/snd/nieve.mp3', mamar: '../ra-comun/snd/mamar.mp3'},
  steps: [{snd: 'pasos', who: () => mom, vol: .5}, {snd: 'pasos2', who: () => cub, vol: .25}],
  usdz: 'oso.usdz', qlimg: 'oso-ql.jpg',
  sizes: {'Tamaño real': 1, 'Tamaño casa': 0.5},
  realText: '🐻‍❄️ ¡Tamaño real: mide 2 metros y medio de largo! Parada en dos patas llega a casi 3 metros: más alta que una puerta.',
  viewDist: 5, viewH: 1.4, shadowSpan: 1.1, groundColor: 0xe8eef2,
  buttons: [
    {id: 'pez', label: '🐟 Pescado'}, {id: 'parada', label: '🐻 Pararse'}, {id: 'rodar', label: '❄️ Rodar'},
    {id: 'mamar', label: '🍼 Mamar'}, {id: 'sonido', label: '🔊 Sonido'},
  ],
  commands: [
    ['fish', ['pescado', 'pez', 'pescao', 'fish']],
    ['standup', ['parate', 'párate', 'de pie', 'arriba', 'dos patas', 'stand up', 'stand', 'up']],
    ['roll', ['rueda', 'ruedate', 'ruédate', 'revuelcate', 'revuélcate', 'nieve', 'roll', 'roll over', 'snow']],
    ['nurse', ['mamar', 'mama', 'leche', 'tetero', 'milk', 'nurse']],
    ['cub', ['osito', 'osezno', 'bebe', 'bebé', 'cria', 'cría', 'cub', 'baby']],
  ],
  help: '<b>Dile a la osa</b> (español o inglés):<br>🐾 <b>ven</b> / come · 🧍 <b>quieta</b> / stay · 🌿 <b>libre</b> / free<br>🐻 <b>párate</b> / stand up · ❄️ <b>rueda</b> / roll · 💨 <b>corre</b> / run<br>🐟 <b>pescado</b> / fish · 🍼 <b>mamar</b> / milk · 😴 <b>échate</b> / lie down<br>🐻‍❄️ <b>osito</b> / cub (juega) · 🔊 <b>habla</b> / speak<br><small>Toca 🇪🇸/🇺🇸 para cambiar el idioma que escucha. Con 🐟 eliges dónde poner el pescado: toca el botón y luego el piso.</small>',
  onPlace, onButton, onTap, command, update,
});
ra.cfg.ready = Promise.all([ra.load('oso.glb').then(g => { momG = g }), ra.load('oso_cria.glb').then(g => { cubG = g }), ra.load('pez.glb').then(g => { fishG = g })]);

function onPlace(p, yaw) {
  mom = ra.creature(momG, {walkSpeed: .7, run: 'Trote', runSpeed: 2.2, turn: 1.8, accel: 1.5, wander: 2.5, nose: 1.0, rad: .45});
  mom.obj.scale.setScalar(1.15);   // a big adult: 2.5 m long, almost 3 m tall when she stands up
  mom.obj.traverse(q => { if (q.isMesh) { const m = q.material; m.roughness = 1; m.metalness = 0; if ('sheen' in m) { m.sheen = .6; m.sheenRoughness = .8; m.sheenColor = new THREE.Color(0xfff6e6) } } });   // soft fur look
  mom.pos.copy(p); mom.yaw = yaw; mom.home = p.clone(); ra.world.add(mom.obj); mom.to('Quieta', 0);
  cub = ra.creature(cubG, {walkSpeed: .35, run: 'Trote', runSpeed: 1.1, turn: 3, accel: 2, wander: 1, nose: .3, rad: .18,
    onIdle: c => { c.act('Juego', 1.4, () => cubBeside()) }});
  cub.pos.copy(mom.local(.85, 0, -.2)); cub.yaw = yaw; ra.world.add(cub.obj); cub.to('Quieta', 0); cubBeside();
  ra.play('huff', .8);
  say('🐻‍❄️ ¡Una mamá osa polar con su osezno! Dile "¡ven!" o usa los botones.');
}
function cubBeside() { cub.set('follow', {get: () => mom.local(.85, 0, -.2), near: .3}) }
const rest = c => { c.idle(); c.st.wait = rnd(7, 11) };
const free = () => { busy = ra.busy = false; mom.free = true };

// ---------- fish ----------
function dropFish(p) {
  if (fish) ra.world.remove(fish); fish = ra.prop(fishG); fish.rotation.set(0, rnd(0, 6.28), Math.PI / 2); fish.position.copy(p); fish.position.y = .05; ra.world.add(fish);
  busy = ra.busy = true; mom.free = false; say('🐟 ¡Huele el pescado! Los osos polares huelen la comida a más de un kilómetro.');
  mom.approach(p, EAT_REACH, () => {
    const f = fish; const bite = s => () => { ra.play('crunch', .8, .8); if (f) f.scale.multiplyScalar(s) };
    mom.act('Comer', 9, () => { if (f) ra.world.remove(f); if (fish === f) fish = null; free(); rest(mom); say('😋 ¡Rico! En el Ártico cazan focas en el hielo. ¡Son excelentes nadadoras!') },
      [[1.2, bite(.8)], [2.6, bite(.8)], [4.0, bite(.75)], [5.5, bite(.7)], [7.2, bite(.6)]]);
    say('🐟 ¡Ñam! El osezno mira y aprende cómo come su mamá.');
  }, {});
}
// ---------- stand up, roll, nurse ----------
function standUp() { if (busy) return; busy = ra.busy = true; mom.act('Parada', 5, () => { free(); rest(mom) }, [[1.0, () => ra.play('huff', .7)]], .5);
  say('🐻 ¡Se para en dos patas para mirar y oler a lo lejos! Mira qué alta: ¡casi 3 metros, más que una puerta!') }
function snowPatch(p) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 10, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.7, 'rgba(240,246,252,.8)'); gr.addColorStop(1, 'rgba(240,246,252,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); const m = new THREE.Mesh(new THREE.CircleGeometry(1.4, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: t, transparent: true, depthWrite: false, roughness: .9}));
  m.position.copy(p); m.position.y = .006; m.receiveShadow = true; return m;
}
function roll() {
  if (busy) return; busy = ra.busy = true; mom.free = false;
  if (snow) ra.world.remove(snow); snow = snowPatch(mom.pos); ra.world.add(snow); snow.userData.life = 14;
  say('❄️ ¡A rodar en la nieve! Así se limpia el pelaje… ¡y se divierte!');
  ra.playLoop('nieve', .8); mom.act('Lado', 1.2, () => mom.act('Rodar', 4, () => mom.act('Rodar', 4, () => mom.act('Lado', 1.5, () => { ra.stop('nieve'); mom.to('Quieta', .9); free(); rest(mom);
    say('🐻‍❄️ ¿Sabías? Su pelo no es blanco: es transparente y hueco. ¡Y su piel es negra para guardar el calor del sol!') }, [], .6), [], .1), [], .5), [], .9);
}
let TEATS = null;
function nurse() {
  if (busy) return; busy = ra.busy = true; mom.free = false; say('🍼 La mamá se echa de lado para que su osezno tome leche…');
  mom.act('Lado', 1.4, () => {
    mom.hold('Lado');
    cub.goto(mom.local(.75, 0, -.1), () => cub.turnTo(mom.local(0, 0, -.1), () => {
      const mouth = snoutOf(cub, {r: .3}), m0 = mouth.at(), my = ra.world.worldToLocal(m0.clone()).y + .02;
      if (TEATS) TEATS.forEach(t => t.removeFromParent());
      TEATS = teatsOnBody(ra, mom, mom.local(1.4, my, -.1), mom.local(0, my, -.1), {parent: 'spine', n: 2, gap: .1});
      const tip = TEATS.length ? TEATS.reduce((a, t) => t.getWorldPosition(new THREE.Vector3()).distanceTo(m0) < a.getWorldPosition(new THREE.Vector3()).distanceTo(m0) ? t : a) : null;
      const L = tip ? latch(ra, cub, mouth, () => tip.getWorldPosition(new THREE.Vector3()), {k: 3, maxY: .05}) : {stop() {}};
      const M = milk(ra, () => mouth.at(), {every: 1.1, r: .006});
      say('🍼 ¡Toma leche de las tetas de su mamá! La leche de osa polar es tan gordita como la crema: así el osezno crece fuerte contra el frío.');
      ra.playLoop('mamar', .9); cub.act('Mamar', 14, () => { L.stop(); M.stop(); TEATS.forEach(t => t.visible = false); ra.stop('mamar'); mom.to('Quieta', .9); mom.idle(); free(); cubBeside(); say('🐻‍❄️ ¡Barriga llena! El osezno se queda con su mamá más de dos años.') });
    }), {dist: .15});
  }, [], .9);
}
function growl() { ra.play(Math.random() < .5 ? 'grr' : 'huff', 1); if (!busy) mom.act('Quieta', 1.5, () => rest(mom));
  say('🔊 Los osos polares resoplan y gruñen para hablar. ¡La mamá llama a su osezno con resoplidos suaves!') }

function update(dt) { if (snow && (snow.userData.life -= dt) < 2) { snow.material.opacity = Math.max(0, snow.userData.life / 2); if (snow.userData.life <= 0) { ra.world.remove(snow); snow = null } } }

function onButton(id) {
  if (id === 'sonido') return growl();
  if (busy) { say('🐻‍❄️ Espera, está ocupada…'); return }
  if (id === 'pez') ra.ask('pez', 'Toca el piso donde quieres poner el pescado');
  else if (id === 'parada') standUp();
  else if (id === 'rodar') roll();
  else if (id === 'mamar') nurse();
}
function onTap(id, p) { if (id === 'pez') dropFish(p) }
function command(c) {
  if (c === 'speak') return growl();
  if (busy && c !== 'stay') { say('🐻‍❄️ ¡Está ocupada! Espera un momento.'); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); mom.free = false; mom.approach(cp, 1.3, () => { mom.hold('Quieta'); say('🐻‍❄️ ¡Aquí está! Mira sus patas: son enormes, como raquetas para la nieve.') }); say('🐾 ¡Te escuchó! Ya viene.'); break }
    case 'stay': mom.free = false; mom.hold('Quieta'); say('🧍 Se queda quieta. Dale la vuelta: ¡tiene una capa de grasa de 10 cm bajo la piel!'); break;
    case 'free': mom.free = true; mom.idle(); say('🌿 Anda libre por ahí.'); break;
    case 'sit': case 'lie': mom.free = false; mom.act('Lado', 1.4, () => mom.hold('Lado'), [], .9); say('😴 Se echa a descansar. Los osos polares duermen mucho para ahorrar energía.'); break;
    case 'jump': say('🐻‍❄️ Los osos no saltan mucho… ¡pero nadan sin parar por días! Dile "¡párate!".'); break;
    case 'run': { const f = mom.fwd(); mom.goto(mom.pos.clone().addScaledVector(f, 3), () => rest(mom), {run: true}); say('💨 ¡Corre! Puede correr a 40 km por hora.'); break }
    case 'eat': case 'fish': ra.ask('pez', 'Toca el piso donde quieres poner el pescado'); break;
    case 'standup': standUp(); break;
    case 'roll': roll(); break;
    case 'nurse': nurse(); break;
    case 'cub': cub.act('Juego', 1.4, () => cub.act('Juego', 1.4, () => cubBeside())); say('🐻‍❄️ ¡El osezno juega! Así aprende a cazar.'); break;
  }
}
