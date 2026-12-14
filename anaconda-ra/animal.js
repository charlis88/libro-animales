// Anaconda verde en realidad aumentada: se enrosca, saca la lengua para "oler", ataca y se traga un pez entero, repta.
import {RA, THREE, rnd, attach, detach} from '../ra-comun/core.js?v=1797268984';

let snake = null, snakeG = null, fishG = null, busy = false, fish = null, tongue = null, coiled = false, flickT = 3;
const say = t => ra.msg(t);
const STRIKE = 2.6;   // head tip ahead of the root at the end of the strike (m)

const ra = new RA({
  emoji: '🐍', title: 'Anaconda de tamaño real', theName: 'a la anaconda',
  intro: 'Pon en tu cuarto o en el patio una anaconda verde de 5 metros: ¡la serpiente más pesada del mundo! Mírala enroscarse, sacar la lengua y tragarse un pez entero.',
  placeText: '¡Listo! Toca el piso donde quieres que aparezca la anaconda',
  sounds: {hiss: 'hiss_ana.mp3', splash: 'splash.mp3', crunch: 'mordisco.mp3', reptar: '../ra-comun/snd/reptar.mp3'},
  steps: [{snd: 'reptar', who: () => snake, vol: .5}],
  usdz: 'anaconda.usdz', qlimg: 'anaconda-ql.jpg',
  sizes: {'Tamaño real': 1, 'Tamaño casa': 0.45},
  realText: '🐍 ¡Mide 5 metros! Es tan larga como un carro y pesa como dos personas grandes.',
  viewDist: 5.5, viewH: .6, shadowSpan: 1.2, groundColor: 0x7e8a5c, zoneR: 3,
  buttons: [
    {id: 'enroscar', label: '🌀 Enroscarse'}, {id: 'pez', label: '🐟 Pez'}, {id: 'lengua', label: '👅 Lengua'}, {id: 'reptar', label: '🐍 Reptar'},
  ],
  commands: [
    ['coil', ['enróscate', 'enroscate', 'enrosca', 'enroscar', 'rosca', 'coil', 'curl up']],
    ['fish', ['pez', 'pescado', 'comida', 'fish', 'food']],
    ['tongue', ['lengua', 'huele', 'tongue', 'smell']],
    ['crawl', ['repta', 'reptar', 'camina', 'crawl', 'slither', 'go']],
  ],
  help: '<b>Dile a la anaconda</b> (español o inglés):<br>🐾 <b>ven</b> / come · 🧍 <b>quieta</b> / stay · 🌿 <b>libre</b> / free<br>🌀 <b>enróscate</b> / coil · 🐟 <b>pez</b> / fish · 👅 <b>lengua</b> / tongue<br>🐍 <b>repta</b> / crawl · 🔊 <b>habla</b> / speak<br><small>Toca 🇪🇸/🇺🇸 para cambiar el idioma que escucha. Con 🐟 eliges dónde poner el pez: toca el botón y luego el piso.</small>',
  onPlace, onButton, onTap, command, update,
});
ra.cfg.ready = Promise.all([ra.load('anaconda.glb').then(g => { snakeG = g }), ra.load('pez.glb').then(g => { fishG = g })]);

function makeTongue() {   // forked tongue, flicked by scaling it in and out
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({color: 0x2a1418, roughness: .5});
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.006, .009, .09, 8).rotateX(Math.PI / 2).translate(0, 0, .045), m); g.add(base);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(.002, .005, .07, 6).rotateX(Math.PI / 2).translate(0, 0, .035), m); f.position.z = .088; f.rotation.y = s * .32; g.add(f) }
  g.scale.set(1, 1, .001); return g;
}
function onPlace(p, yaw) {
  snake = ra.creature(snakeG, {walkSpeed: .32, run: null, turn: .8, accel: .5, wander: 2.5, nose: 2.6, rad: .35});
  snake.pos.copy(p); snake.yaw = yaw; snake.home = p.clone(); ra.world.add(snake.obj); snake.to('Quieta', 0);
  tongue = makeTongue(); ra.world.add(tongue); tongue.userData.att = attach(ra, tongue, snake, 'head', new THREE.Vector3(0, .0, .40)); tongue.userData.t = 9;
  say('🐍 ¡Una anaconda verde! Mírala sacar la lengua: así "huele" el aire. Toca 🌀 para que se enrosque.');
}
const rest = c => { c.idle(); c.st.wait = rnd(8, 12) };
const free = () => { busy = ra.busy = false; snake.free = true };
function flick(n = 3) { if (tongue) { tongue.userData.t = 0; tongue.userData.n = n } }

function coil() {
  if (busy && !coiled) return;
  if (coiled) { coiled = false; snake.act('Desenroscarse', 2.0, () => { snake.to('Quieta', .5); free(); rest(snake) }, [], .4); say('🐍 Se desenrosca despacito…'); return }
  busy = ra.busy = true; snake.free = false; coiled = true; ra.play('hiss', .5);
  snake.act('Enroscarse', 2.5, () => { snake.hold('Enroscada'); flick(4); say('🌀 ¡Enroscada! Así descansa y se protege. Toca 🌀 otra vez para que se estire.') }, [], .5);
  say('🌀 Se enrolla en espiral con la cabeza en el centro… ¡como una manguera gigante!');
}
function dropFish(p) {
  if (fish) ra.world.remove(fish); fish = ra.prop(fishG); fish.rotation.set(0, rnd(0, 6.28), Math.PI / 2); fish.position.copy(p); fish.position.y = .05; ra.world.add(fish);
  busy = ra.busy = true; snake.free = false; flick(4);
  say('🐟 ¡Un pez! Saca la lengua para olerlo… y se acerca sin hacer ruido.');
  snake.approach(p, STRIKE, () => {
    flick(2); const f = fish; let att = null;
    snake.act('Atacar', 1.4, () => {
      say('😮 ¡Se lo traga ENTERO! Su mandíbula se estira muchísimo. No mastica: ¡no tiene muelas!');
      snake.act('Tragar', 5, () => { if (att) detach(ra, att); if (f) ra.world.remove(f); if (fish === f) fish = null; free(); rest(snake);
        say('🐍 Después de una comida grande, una anaconda puede pasar semanas sin comer.') },
        [[1.2, () => { if (f) f.userData.off.z = .48 }], [2.4, () => { if (f) { f.userData.off.z = .40; f.scale.multiplyScalar(.8) } }], [3.5, () => { if (f) { f.userData.off.z = .32; f.scale.multiplyScalar(.6) } }], [4.4, () => { if (att) detach(ra, att); att = null; if (f) ra.world.remove(f) }]], .3);
    }, [[.72, () => { ra.play('splash', .6, 1.3); ra.play('crunch', .7, .8); f.userData.off = new THREE.Vector3(0, -.01, .58); att = attach(ra, f, snake, 'head', f.userData.off, new THREE.Euler(0, 0, Math.PI / 2)) }]], .2);
    say('💥 ¡ZAS! Ataca en un segundo. Las anacondas no son venenosas: atrapan con la boca y aprietan.');
  }, {});
}
function crawl() {
  if (busy) return; busy = ra.busy = true; snake.free = false;
  const tgt = ra.randomInZone ? ra.randomInZone() : snake.local(0, 0, 3);
  snake.goto(tgt, () => { free(); rest(snake); say('🐍 ¿Viste? No tiene patas: empuja con las escamas de la barriga y con sus músculos.') }, {dist: .5});
  say('🐍 ¡A reptar! Se mueve en curvas de S. En el agua es aún más rápida: allí pasa casi toda su vida.');
}
function tongueBtn() { flick(5); ra.play('hiss', .8); if (!busy) snake.act('Quieta', 2, () => rest(snake));
  say('👅 Su lengua de dos puntas atrapa olores del aire y los lleva a un órgano en la boca. ¡Así "huele" con la lengua!') }

function update(dt) {
  if (tongue) { const u = tongue.userData; u.t += dt;
    const ph = u.t / .32; const k = u.n && ph < u.n ? Math.sin(Math.PI * (ph % 1)) : 0; tongue.scale.z = Math.max(.001, k);
    if (u.n && ph >= u.n) u.n = 0;
    if (!busy && (flickT -= dt) < 0) { flickT = rnd(3, 7); flick(rnd(2, 4) | 0) } }
}

function onButton(id) {
  if (id === 'lengua') return tongueBtn();
  if (id === 'enroscar') return coil();
  if (busy) { say('🐍 Espera, está ocupada…'); return }
  if (id === 'pez') ra.ask('pez', 'Toca el piso donde quieres poner el pez');
  else if (id === 'reptar') crawl();
}
function onTap(id, p) { if (id === 'pez') { if (coiled) { coiled = false; busy = false } dropFish(p) } }
function command(c) {
  if (c === 'speak' || c === 'tongue') return tongueBtn();
  if (c === 'coil') return coil();
  if (busy && c !== 'stay') { say('🐍 ¡Está ocupada! Espera un momento.'); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); snake.free = false; snake.approach(cp, 3.2, () => { snake.hold('Quieta'); flick(3); say('🐍 ¡Aquí está! Mira sus ojos y su nariz: están arriba para respirar y ver mientras nada escondida.') }); say('🐾 ¡Te escuchó! Ya viene reptando.'); break }
    case 'stay': snake.free = false; snake.hold('Quieta'); say('🧍 Se queda quieta. Camina a su lado: ¡mide como 3 niños acostados uno tras otro!'); break;
    case 'free': snake.free = true; snake.idle(); say('🌿 Anda libre por ahí.'); break;
    case 'sit': case 'lie': coil(); break;
    case 'run': case 'crawl': case 'jump': crawl(); break;
    case 'eat': case 'fish': ra.ask('pez', 'Toca el piso donde quieres poner el pez'); break;
  }
}
