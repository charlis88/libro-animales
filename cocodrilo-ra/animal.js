// Cocodrilo de agua salada en realidad aumentada: boca abierta al sol, atrapa el pez, lleva una cría en la boca, bramido.
import {RA, THREE, attach, detach, rnd} from '../ra-comun/core.js?v=1797278308';

let mom = null, momG = null, babyG = null, fishG = null, busy = false, fish = null, babies = [];
const say = t => ra.msg(t);
const SNOUT = 2.0, JAW_OFF = new THREE.Vector3(0, .035, .42);   // head tip ahead of the root; a point inside the jaws (m)

const ra = new RA({
  emoji: '🐊', title: 'Cocodrilo de tamaño real', theName: 'al cocodrilo',
  intro: 'Pon a la mamá cocodrilo y a sus crías en el patio o en tu cuarto. ¡Mide 4 metros! Mira cómo abre la boca al sol, cómo atrapa un pez y cómo lleva a sus crías con cuidado en la boca.',
  placeText: '¡Listo! Toca el piso donde quieres que aparezca la cocodrilo',
  sounds: {bram: 'bramido.mp3', crias: 'crias_coco.mp3', crunch: 'mordisco.mp3', splash: 'splash.mp3', reptar: '../ra-comun/snd/reptar.mp3'},
  steps: [{snd: 'reptar', who: () => mom, vol: .5}],
  usdz: 'cocodrilo.usdz', qlimg: 'cocodrilo-ql.jpg',
  sizes: {'Tamaño real': 1, 'Tamaño casa': 0.4},
  realText: '🐊 ¡4 metros! El cocodrilo de agua salada es el reptil más grande del mundo.',
  viewDist: 6.5, viewH: .5, shadowSpan: 1.5, groundColor: 0x9a8f66, zoneR: 3,
  buttons: [
    {id: 'sol', label: '☀️ Sol'}, {id: 'pez', label: '🐟 Pez'}, {id: 'crias', label: '🐊 Crías'}, {id: 'bramido', label: '📢 Bramido'},
  ],
  commands: [
    ['sun', ['sol', 'abre la boca', 'boca', 'bostezo', 'sun', 'open your mouth', 'open']],
    ['fish', ['pez', 'pescado', 'fish']],
    ['babies', ['crias', 'crías', 'bebes', 'bebés', 'hijos', 'babies', 'baby']],
    ['bellow', ['bramido', 'ruge', 'rugido', 'bellow', 'roar']],
  ],
  help: '<b>Dile a la cocodrilo</b> (español o inglés):<br>🐾 <b>ven</b> / come · 🧍 <b>quieta</b> / stay · 🌿 <b>libre</b> / free<br>☀️ <b>abre la boca</b> / open · 🐟 <b>pez</b> / fish · 📢 <b>ruge</b> / roar<br>🐊 <b>crías</b> / babies · 🔊 <b>habla</b> / speak · 💨 <b>corre</b> / run<br><small>Toca 🇪🇸/🇺🇸 para cambiar el idioma que escucha. Con 🐟 eliges dónde poner el pez: toca el botón y luego el piso.</small>',
  onPlace, onButton, onTap, command,
});
ra.cfg.ready = Promise.all([ra.load('cocodrilo.glb').then(g => { momG = g }), ra.load('cocodrilo_cria.glb').then(g => { babyG = g }), ra.load('pez.glb').then(g => { fishG = g })]);

const SPOTS = [[.8, 1.25], [-1.05, -.5], [1.0, -1.1]];   // where the babies rest, beside mom (local x, z)
function onPlace(p, yaw) {
  mom = ra.creature(momG, {walkSpeed: .45, run: null, turn: 1.1, accel: .8, wander: 2, nose: 2.0, rad: .5, once: ['Atrapar']});
  mom.pos.copy(p); mom.yaw = yaw; mom.home = p.clone(); ra.world.add(mom.obj); mom.to('Quieta', 0);
  for (let i = 0; i < 3; i++) { const b = ra.creature(ra.clone(babyG), {walkSpeed: .3, turn: 3, accel: 2, wander: .4, nose: .1, rad: .07});
    b.pos.copy(mom.local(SPOTS[i][0], 0, SPOTS[i][1])); b.yaw = yaw + rnd(-.5, .5); b.i = i; ra.world.add(b.obj); b.to('Quieta', 0); babyBeside(b); babies.push(b) }
  ra.play('crias', .7);
  say('🐊 ¡Una mamá cocodrilo con sus crías! Las mamás cocodrilo cuidan mucho a sus bebés. Dile "¡ven!" o usa los botones.');
}
function babyBeside(b) { b.set('follow', {get: () => mom.local(SPOTS[b.i][0], 0, SPOTS[b.i][1]), near: .25}) }
const rest = c => { c.idle(); c.st.wait = rnd(9, 14) };
const free = () => { busy = ra.busy = false; mom.free = true };

function sun() { if (busy) return; busy = ra.busy = true; mom.free = false; mom.act('Boca', 9, () => { free(); rest(mom) }, [], .8);
  say('☀️ ¡Abre la boca al sol! Así se refresca: los cocodrilos no sudan. Mira sus dientes… ¡tiene unos 66!') }
function bellow() { if (busy) return; mom.act('Bramido', 3, () => rest(mom), [[.3, () => ra.play('bram', 1)]]); for (const b of babies) b.act('Quieta', 3, () => babyBeside(b));
  say('📢 ¡Bramido! El cocodrilo ruge tan fuerte que el agua a su lado tiembla y salta en gotitas.') }
function chirp() { ra.play('crias', 1); say('🔊 Las crías llaman a su mamá con un "¡iiik, iiik!" desde que están dentro del huevo.') }

function dropFish(p) {
  if (fish) ra.world.remove(fish); fish = ra.prop(fishG); fish.rotation.set(0, rnd(0, 6.28), Math.PI / 2); fish.position.copy(p); fish.position.y = .05; ra.world.add(fish);
  busy = ra.busy = true; mom.free = false; ra.play('splash', .4); say('🐟 ¡Un pez! La cocodrilo se acerca despacito, sin hacer ruido…');
  mom.approach(p, SNOUT + .15, () => {
    const f = fish; let fa = null;
    mom.act('Atrapar', 1.3, () => {
      mom.act('Comer', 5, () => { if (fa) detach(ra, fa); if (f) ra.world.remove(f); if (fish === f) fish = null; free(); rest(mom); say('😋 ¡Se lo tragó entero! Los cocodrilos no mastican: tragan pedazos grandes.') },
        [[.6, () => ra.play('crunch', .8, .6)], [1.5, () => { ra.play('crunch', .8, .6); f.scale.multiplyScalar(.7) }], [2.4, () => { f.scale.multiplyScalar(.6) }], [3.3, () => { if (fa) detach(ra, fa); ra.world.remove(f) }]]);
    }, [[.42, () => { ra.play('crunch', 1, .5); fa = attach(ra, f, mom, 'jaw', JAW_OFF, new THREE.Euler(0, Math.PI / 2, Math.PI / 2)) }]], .15);
    say('💥 ¡ZAS! Su mordida es la más fuerte de todos los animales.');
  }, {});
}
function carryBaby() {   // babies gather at mom's head chirping, then she guides them to a new spot; they stay BESIDE her
  if (busy) return; busy = ra.busy = true; mom.free = false;
  const HEAD = [[.45, 1.75], [-.45, 1.7], [.55, 1.25]];
  say('🐊 Las crías la llaman con chillidos… ¡la mamá viene a cuidarlas!'); ra.play('crias', 1);
  mom.act('Llevar', 99, null, [], .7);
  babies.forEach((b, i) => b.set('follow', {get: () => mom.local(HEAD[i][0], 0, HEAD[i][1]), near: .12}));
  setTimeout(() => {
    const dst = mom.local(rnd(-1.2, 1.2), 0, 2.6); mom.o.walkSpeed = .3;
    say('💗 Ella las guía y las protege. Las crías caminan junto a su cabeza: ¡nadie se acerca con mamá ahí!');
    mom.goto(dst, () => { mom.o.walkSpeed = .45; mom.to('Quieta', .6); ra.play('crias', .8);
      babies.forEach(babyBeside); free(); rest(mom); say('🐊 ¡Llegaron! Las crías se quedan con su mamá casi dos años.') }, {dist: .3});
  }, 4500);
}
// a carried baby only animates (its position comes from the jaw)
const _cr = ra.creature.bind(ra);
ra.creature = (g, o) => { const c = _cr(g, o); const u = c.update.bind(c); c.update = dt => { if (c.carried) { c.mixer.update(dt); return } u(dt) }; return c };

function onButton(id) {
  if (busy && id !== 'bramido') { say('🐊 Espera, está ocupada…'); return }
  if (id === 'sol') sun(); else if (id === 'pez') ra.ask('pez', 'Toca el piso donde quieres poner el pez'); else if (id === 'crias') carryBaby(); else if (id === 'bramido') bellow();
}
function onTap(id, p) { if (id === 'pez') dropFish(p) }
function command(c) {
  if (c === 'speak') return chirp();
  if (busy && c !== 'stay') { say('🐊 ¡Está ocupada! Espera un momento.'); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); mom.free = false; mom.approach(cp, SNOUT + 1.0, () => { mom.hold('Quieta'); say('🐊 ¡Aquí está! Mira sus ojos y su nariz: están arriba para ver y respirar escondida en el agua.') }); say('🐾 ¡Te escuchó! Ya viene arrastrándose.'); break }
    case 'stay': mom.free = false; mom.hold('Quieta'); say('🧍 Se queda quieta. Dale la vuelta: ¡mira las placas duras de su espalda!'); break;
    case 'free': mom.free = true; mom.idle(); say('🌿 Anda libre por ahí.'); break;
    case 'sit': case 'lie': mom.free = false; mom.hold('Quieta'); say('😴 Descansa tomando sol: así calienta su cuerpo.'); break;
    case 'jump': say('🐊 ¡En el agua sí saltan! Pueden lanzarse hacia arriba con la cola para atrapar comida.'); break;
    case 'run': { const f = mom.fwd(); mom.goto(mom.pos.clone().addScaledVector(f, 2.5), () => rest(mom)); say('💨 En tierra camina despacio… ¡pero puede correr muy rápido en distancias cortas!'); break }
    case 'eat': case 'fish': ra.ask('pez', 'Toca el piso donde quieres poner el pez'); break;
    case 'sun': sun(); break;
    case 'babies': carryBaby(); break;
    case 'bellow': bellow(); break;
  }
}
