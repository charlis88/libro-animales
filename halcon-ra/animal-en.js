// Halcón peregrino en realidad aumentada: posado, abre las alas, vuela en círculos por el cuarto o el patio,
// y el señuelo: sube alto y hace su picada (el animal más rápido del mundo) hasta atraparlo.
import {RA, THREE, rnd} from '../ra-comun/core-en.js?v=1797268454';

let hawk = null, hawkG = null, busy = false, fl = null, lure = null, nextTrip = 20;
const say = t => ra.msg(t);
const UP = new THREE.Vector3(0, 1, 0);

const ra = new RA({
  emoji: '🦅', title: "Peregrine falcon", theName: "the peregrine falcon",
  intro: "Put a peregrine falcon in your room or yard. Open its wings, make it fly in circles and throw it the lure to see its dive: it's the fastest animal in the world!",
  placeText: "Ready! Tap the floor where you want the falcon to land",
  sounds: {kak: 'halcon.mp3', whoosh: 'silbido.mp3'},
  usdz: 'halcon.usdz', qlimg: 'halcon-ql.jpg',
  realText: "🦅 It's about 40 cm (16 inches) tall, and with its wings open, a meter (3 feet)!",
  viewDist: 2.2, viewH: .6, shadowSpan: .5, groundColor: 0x9a8a68, zoneR: 2,
  buttons: [{id: 'alas', label: "🪽 Wings"}, {id: 'volar', label: "🕊️ Fly"}, {id: 'senuelo', label: "🎯 Lure"}, {id: 'sonido', label: "🔊 Sound"}],
  commands: [
    ['wings', ['alas', 'abre', 'wings', 'open']],
    ['fly', ['vuela', 'volar', 'arriba', 'fly', 'up']],
    ['lure', ['señuelo', 'senuelo', 'atrapa', 'caza', 'picada', 'lure', 'catch', 'dive', 'hunt']],
  ],
  help: "<b>Tell the falcon</b> (English or Spanish):<br>🐾 <b>come</b> / ven · 🧍 <b>stay</b> / quieto · 🌿 <b>free</b> / libre<br>🪽 <b>wings</b> / alas · 🕊️ <b>fly</b> / vuela · 🎯 <b>lure</b> / señuelo<br>🔊 <b>speak</b> / habla<br><small>Tap 🇺🇸/🇪🇸 to change the language it listens to. With 🎯 you choose where to put the lure: tap the button and then the floor. To fly it needs space: better in the yard or a big room.</small>",
  onPlace, onButton, onTap, onFreeTap, command, update,
});
ra.cfg.ready = Promise.all([ra.load('halcon.glb').then(g => { hawkG = g })]);

function onPlace(p, yaw) {
  hawk = ra.creature(hawkG, {walkSpeed: .2, walk: 'Quieta', turn: 2.5, accel: 1, wander: 0, nose: .2, rad: .15});
  hawk.pos.copy(p); hawk.yaw = yaw; hawk.home = p.clone(); ra.world.add(hawk.obj); hawk.to('Quieta', 0); hawk.free = false; hawk.hold('Quieta');
  hawk.obj.rotation.order = 'YXZ'; hawk.custom = flyStep; hawk.freeFly = true;
  ra.play('kak', .7);
  say("🦅 A peregrine falcon! Look at its big eyes: it can see a pigeon more than a kilometer (half a mile) away. Tap \"Fly\" or \"Lure\".");
}
const free = () => { busy = ra.busy = false; nextTrip = rnd(22, 35) };

// ---------- flight: steer towards waypoints (x, height, z) ----------
function flyTo(pts, done, o = {}) { fl = Object.assign({pts, i: 0, done, speed: 1.6, climb: .9, h: hawk.yOff, pitch: 0}, o, fl ? {h: fl.h} : {}); hawk.set('flying') }
function takeOff(then) {
  hawk.to('Volar', .2); ra.play('kak', .6);
  const f = hawk.fwd(); flyTo([new THREE.Vector3(hawk.pos.x + f.x * 1, 1.1, hawk.pos.z + f.z * 1)], then, {climb: 1.2});
}
function circle(c, r, h, n, then) {   // n waypoints around c, starting near the falcon
  const a0 = Math.atan2(hawk.pos.x - c.x, hawk.pos.z - c.z), dir = Math.random() < .5 ? 1 : -1, pts = [];
  for (let i = 1; i <= n; i++) { const a = a0 + dir * i * Math.PI * 2 / 8; pts.push(new THREE.Vector3(c.x + Math.sin(a) * r, h + Math.sin(i) * .15, c.z + Math.cos(a) * r)) }
  flyTo(pts, then);
}
function land(p, then) {
  const f = p.clone().sub(hawk.pos).setY(0); const L = f.length(); f.normalize();
  flyTo([p.clone().addScaledVector(f, -Math.min(1, L * .5)).setY(.5), p.clone().setY(0)], () => {
    hawk.yOff = 0; hawk.obj.rotation.x = 0; fl = null; hawk.act('Atrapar', 1.4, () => { hawk.hold('Quieta'); then && then() }, [], .15) }, {land: true, climb: .7});
}
function flyStep(dt) {
  if (!fl || !(dt > 0)) return; const t = fl.pts[fl.i]; const dx = t.x - hawk.pos.x, dz = t.z - hawk.pos.z, dh = Math.hypot(dx, dz);
  const want = Math.atan2(dx, dz); let dy = ((want - hawk.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  const turnRate = fl.dive ? 6 : 1.9; hawk.yaw += Math.max(-turnRate * dt, Math.min(turnRate * dt, dy));
  const sp = fl.dive ? fl.speed : fl.speed * (Math.abs(dy) > 1 ? .6 : 1);
  let step = Math.min(sp * dt, dh); if (fl.dive) { const tot = Math.hypot(dh, fl.h - t.y); step = Math.min(sp * dt, tot) }
  const vh = fl.dive ? step * dh / Math.max(1e-4, Math.hypot(dh, fl.h - t.y)) : step;
  if (fl.dive || Math.abs(dy) < 1.4 || dh < .3) ra.stepMove(hawk, Math.sin(hawk.yaw) * vh, Math.cos(hawk.yaw) * vh);
  const vy = fl.dive ? -(step - vh * 0) * (fl.h - t.y) / Math.max(1e-4, Math.hypot(dh, fl.h - t.y)) : Math.max(-fl.climb * dt, Math.min(fl.climb * dt, t.y - fl.h));
  fl.h = Math.max(0, fl.h + vy); hawk.yOff = fl.h;
  const pitch = fl.dive ? Math.atan2(fl.h - t.y, Math.max(dh, .01)) : -Math.atan2(vy / dt, sp) * .8; fl.pitch += (pitch - fl.pitch) * Math.min(1, dt * 6);
  hawk.obj.rotation.x = fl.pitch; hawk.obj.rotation.z = fl.dive ? 0 : -Math.max(-.5, Math.min(.5, dy)) * .6;
  if (!fl.dive && !fl.land) hawk.to(vy > .002 || Math.abs(dy) > .6 ? 'Volar' : (Math.sin(performance.now() / 1500) > 0 ? 'Planear' : 'Volar'), .4);
  if (fl.land && fl.i === fl.pts.length - 1) hawk.to('Atrapar', .3);
  if (dh < (fl.dive ? .05 : .25) && Math.abs(fl.h - t.y) < (fl.dive || fl.land ? .05 : .35)) { fl.i++; if (fl.i >= fl.pts.length) { const d = fl.done; hawk.obj.rotation.z = 0; fl = null; d && d() } }
}

// ---------- buttons ----------
function wings() { if (busy) return; busy = ra.busy = true; ra.play('kak', .5); hawk.act('Alas', 3, () => { hawk.hold('Quieta'); free() }, [], .3);
  say("🪽 It opens its wings! They're long and pointed, like the wings of a fast plane.") }
function flyAround() {
  if (busy) return; busy = ra.busy = true; const c = ra.zoneCenter ? ra.zoneCenter() : hawk.home;
  say("🕊️ Let's fly! See how it flaps its wings and then glides without moving them.");
  takeOff(() => circle(c, 1.3, 1.6, 12, () => { say("🦅 Now it comes down to land… feet first."); land(c.clone().add(new THREE.Vector3(rnd(-.4, .4), 0, rnd(-.4, .4))), () => { free(); say("🦅 It landed! Falcons live on every continent except Antarctica.") }) }));
}
function makeLure() {
  const g = new THREE.Group(); const lea = new THREE.MeshStandardMaterial({color: 0x6b4426, roughness: .8});
  const body = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 10), lea); body.scale.set(1, .45, 1.4); body.position.y = .032; body.castShadow = true; g.add(body);
  const meat = new THREE.Mesh(new THREE.SphereGeometry(.03, 12, 8), new THREE.MeshStandardMaterial({color: 0xa3302a, roughness: .5})); meat.scale.set(1.4, .6, 1); meat.position.set(0, .06, .02); g.add(meat);
  const fm = new THREE.MeshStandardMaterial({color: 0x8d8d8d, roughness: .7, side: THREE.DoubleSide});
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(.13, .05), fm); w.position.set(s * .1, .04, -.01); w.rotation.set(-Math.PI / 2 + .2, 0, s * .25); w.castShadow = true; g.add(w) }
  return g;
}
function lureAt(p) {
  if (busy) return; if (lure) ra.world.remove(lure); lure = makeLure(); lure.position.copy(p); lure.rotation.y = rnd(0, 6.28); ra.world.add(lure);
  busy = ra.busy = true; say("🎯 The lure! Falconers use it to train falcons. First it climbs very high…");
  const L = p.clone(); const away = hawk.pos.clone().sub(L).setY(0); if (away.length() < .5) away.set(1, 0, 0); away.normalize();
  const high = L.clone().addScaledVector(away, 2.2).setY(2.3);
  const after = () => {
    flyTo([high], () => {
      say("⚡ THE DIVE! It closes its wings and drops straight down: more than 380 kilometers (240 miles) per hour! It's the fastest animal in the world.");
      ra.play('whoosh', 1); hawk.to('Picada', .2);
      flyTo([L.clone().setY(.02)], () => {
        hawk.yOff = 0; hawk.obj.rotation.x = 0; ra.play('kak', 1);
        hawk.act('Atrapar', 2, () => hawk.act('Comer', 4, () => hawk.act('Comer', 4, () => { if (lure) ra.world.remove(lure); lure = null; hawk.hold('Quieta'); free();
          say("🦅 Good job! In the wild it catches birds in mid-air with its talons.") }, [[1, () => lure && lure.scale.multiplyScalar(.85)]]), [[1.2, () => lure && lure.scale.multiplyScalar(.85)]]), [], .1);
        say("💥 It caught it! It covers its prey with its wings so nobody takes it.");
      }, {dive: true, speed: 5.5});
    }, {climb: 1.1});
  };
  if (fl || hawk.yOff > 0) after(); else takeOff(after);
}
function call() { ra.play('kak', 1); say("🔊 Kak-kak-kak! That's the peregrine falcon's call, especially near its nest high on cliffs… or skyscrapers!") }

function onFreeTap(p) { if (hawk && !busy && hawk.yOff === 0) { const l = hawk.obj.worldToLocal(ra.world.localToWorld(p.clone())); if (Math.hypot(l.x, l.z) < .3) return wings() } }
function update(dt) {
  if (!hawk || busy || !hawk.freeFly) return;
  if ((nextTrip -= dt) < 0) flyAround();   // free mode: he takes a short flight around the play zone from time to time
}
function onButton(id) {
  if (id === 'sonido') return call();
  if (busy) { say("🦅 Wait, it's busy…"); return }
  if (id === 'alas') wings(); else if (id === 'volar') flyAround(); else if (id === 'senuelo') ra.ask('senuelo', "Tap the floor where you want to put the lure");
}
function onTap(id, p) { if (id === 'senuelo') lureAt(p) }
function command(c) {
  if (c === 'speak') return call();
  if (busy && c !== 'stay') { say("🦅 It's busy! Wait a moment."); return }
  switch (c) {
    case 'come': { busy = ra.busy = true; const cp = ra.camFloorPos(); const d = hawk.pos.clone().sub(cp).setY(0).normalize(); say("🐾 It heard you! It's flying toward you.");
      takeOff(() => land(cp.clone().addScaledVector(d, 1.1), () => { hawk.turnTo(cp, () => { hawk.hold('Quieta'); free() }); say("🦅 Here it is! Look at the little stripes on its chest and its black \"mustache\".") })); break }
    case 'stay': hawk.freeFly = false; hawk.hold('Quieta'); say("🧍 It stays still. Walk around it to see it from every side!"); break;
    case 'free': hawk.freeFly = true; nextTrip = 3; say("🌿 Free! Every now and then it will fly around."); break;
    case 'fly': case 'run': case 'jump': flyAround(); break;
    case 'wings': wings(); break;
    case 'lure': case 'eat': ra.ask('senuelo', "Tap the floor where you want to put the lure"); break;
  }
}
