// Mono aullador en realidad aumentada: cambur, aullido, colgarse de la cola en una rama, bebé en la espalda que mama.
import {RA, THREE, attach, detach, rnd} from '../ra-comun/core-en.js?v=1797282721';
import {snoutOf, teatsOnBody, milk} from '../ra-comun/leche.js?v=5';

let mom = null, baby = null, momG, babyG, bananaG, ramaG;
let banana = null, stand = null, busy = false, babyOn = 'floor', hanging = false;
const BH = 1.75, HANG_Z = -0.518;   // branch height (m) and clip offset (see rig/mono.py HANG_OFF)
const say = t => ra.msg(t);

const ra = new RA({
  emoji: '🐒', title: "Real-size howler monkey", theName: "the howler monkey",
  intro: "Put the mother howler monkey and her baby in your room. Give her a banana, set up a branch so she can hang by her tail, and listen to her howl.",
  placeText: "Ready! Tap the floor where you want the monkey to appear",
  sounds: {howl: 'howl.mp3', howlLong: 'howlLong.mp3', crunch: 'mordisco.mp3', pasos: '../ra-comun/snd/pasos2.mp3', hojas: '../ra-comun/snd/hojas.mp3', mamar: '../ra-comun/snd/mamar.mp3'},
  steps: [{snd: 'pasos', who: () => mom, vol: .25}],
  usdz: 'mono.usdz', qlimg: 'mono-ql.jpg',
  viewDist: 2.2, viewH: .6, groundColor: 0x6f8f4a,
  buttons: [
    {id: 'cambur', label: "🍌 Banana"}, {id: 'rama', label: "🌳 Branch"}, {id: 'aullar', label: "📢 Howl"},
    {id: 'bebe', label: "🐒 Baby"}, {id: 'mamar', label: "🍼 Nurse"},
  ],
  commands: [
    ['banana', ['cambur', 'banana', 'banano', 'platano', 'plátano', 'guineo', 'fruta', 'fruit']],
    ['hang', ['cuelgate', 'cuélgate', 'colgar', 'cuelga', 'rama', 'arbol', 'árbol', 'sube', 'trepa', 'hang', 'climb', 'branch', 'tree']],
    ['speak', ['aulla', 'aúlla', 'aullido', 'grita', 'howl', 'roar']],
    ['nurse', ['mamar', 'mama', 'leche', 'tetero', 'milk', 'nurse']],
    ['baby', ['bebe', 'bebé', 'cria', 'cría', 'hijo', 'baby']],
    ['down', ['bajate', 'bájate', 'baja', 'abajo', 'get down', 'come down']],
  ],
  help: "<b>Tell the monkey</b> (English or Spanish):<br>🐾 <b>come</b> / ven · 🧍 <b>stay</b> / quieto · 🌿 <b>free</b> / libre<br>📢 <b>howl</b> / aúlla · 🍌 <b>banana</b> / cambur · 🌳 <b>hang</b> / cuélgate · ⬇️ <b>get down</b> / bájate<br>🐒 <b>baby</b> / bebé · 🍼 <b>milk</b> / mamar<br>🦘 <b>jump</b> / salta · 🪑 <b>sit</b> / siéntate · 😴 <b>sleep</b> / duerme · 💨 <b>run</b> / corre<br><small>Tap 🇺🇸/🇪🇸 to change the language it listens to. With 🍌 and 🌳 you choose the spot: tap the button and then the floor.</small>",
  onPlace, onButton, onTap, command, update: () => {},
});
ra.cfg.ready = Promise.all([
  ra.load('mono.glb').then(g => { momG = g }), ra.load('mono_bebe.glb').then(g => { babyG = g }),
  ra.load('cambur.glb').then(g => { bananaG = g }), ra.load('rama.glb').then(g => { ramaG = g }),
]);

function onPlace(p, yaw) {
  mom = ra.creature(momG, {idle: 'Sentado', walkSpeed: .26, turn: 2.6, accel: 1.2, wander: 1.2, once: ['Salto']});
  mom.pos.copy(p); mom.yaw = yaw; mom.home = p.clone(); ra.world.add(mom.obj); mom.to('Sentado', 0);
  baby = ra.creature(babyG, {idle: 'Parado', walkSpeed: .11, turn: 3, accel: 1, wander: .6});
  baby.obj.rotation.order = 'YXZ'; ra.world.add(baby.obj); babyFloor();
  ra.play('howl', .7);
  say("🐒 Hello! It's a mother howler monkey with her baby beside her. Say \"come!\" or use the buttons.");
}
// baby positions
// the baby always stays on the floor BESIDE its mother (never on top of her)
const NURSE = {x: 0, z: .03, y: 0};   // upright against mom's belly while she sits
function babyUpright(on) { baby.obj.rotation.x = on ? -Math.PI / 2 : 0; baby.yOff = on ? NURSE.y : 0 }
function babyFloor(first = true) {
  babyOn = 'floor'; babyUpright(false); if (first) { baby.pos.copy(mom.local(.38, 0, -.1)); baby.yaw = mom.yaw }
  baby.free = true; baby.set('follow', {get: () => mom.local(.38, 0, -.15), near: .2});
}
function babyPlay() {
  if (babyOn !== 'floor') return; const cp = ra.camFloorPos(); babyOn = 'play';
  say("🐒 The baby comes over to play with you… but it doesn't go far from its mom!");
  const back = () => baby.goto(mom.local(.38, 0, -.15), () => { babyFloor(false); say("🐒 Back beside mom!") }, {dist: .15});
  baby.goto(mom.pos.clone().lerp(cp, .45), () => baby.turnTo(cp, () => baby.act('Salto', 1.1, () => baby.act('Salto', 1.1, back))), {dist: .15});
}
// a creature that is stuck to a bone must not be moved by its own update
const _upd = (c) => { const u = c.update.bind(c); c.update = dt => { if (babyOn === 'nurse' && c === baby) { c.mixer.update(dt); return } u(dt) } };

// ---------- props ----------
function makeStand() {
  const g = new THREE.Group();
  const bar = ra.prop(ramaG);   // branch runs left-right of the hanging monkey (stand local x)
  bar.position.y = BH - .26; g.add(bar);
  const post = ra.prop(ramaG); post.rotation.z = Math.PI / 2; const ps = (BH - .1) / 1.6; post.scale.setScalar(ps); post.position.set(.72, .8 * ps, .12);
  g.add(post); return g
}
function dropBanana(p) { if (banana) ra.world.remove(banana); banana = ra.prop(bananaG); banana.position.copy(p); banana.rotation.y = rnd(0, 6); ra.world.add(banana); eatBanana() }
function eatBanana() {
  if (!banana || hanging) { if (hanging) say("🐒 First tell her \"get down!\""); return }
  busy = ra.busy = true; say("🍌 A banana! She goes to get it…");
  mom.approach(banana.position, .3, () => {
    let f = null; const b = banana;
    mom.act('Comer', 9.6, () => { if (f) detach(ra, f); ra.world.remove(b); if (banana === b) banana = null; busy = ra.busy = false; mom.idle(); say("😋 Yummy! Howler monkeys mostly eat leaves, fruit and flowers.") }, [
      [.2, () => { b.rotation.set(0, 0, 0); f = attach(ra, b, mom, 'FL2', new THREE.Vector3(0, -.01, .05), new THREE.Euler(Math.PI / 2, 0, Math.PI / 2)); say("🐒 She sits down and holds the banana in her hand… yum!") }],
      [1.0, () => { ra.play('crunch', .6, 1.3); b.scale.setScalar(.8) }], [4.2, () => { ra.play('crunch', .6, 1.2); b.scale.setScalar(.55) }],
      [7.4, () => { ra.play('crunch', .6, 1.3); b.scale.setScalar(.3) }],
    ]);
  }, {});
}
function hang() {
  if (!stand) { ra.ask('rama', "Tap the floor where you want to put the branch"); return }
  if (hanging) return; busy = ra.busy = true;
  const spot = stand.position.clone(); const dir = stand.userData.dir;
  say("🌳 She's going to the branch!");
  mom.goto(spot.clone().addScaledVector(dir, -.3), () => {
    mom.yaw = Math.atan2(dir.x, dir.z);
    mom.act('Salto', 1.0, () => {
      mom.pos.copy(spot); mom.yaw = Math.atan2(dir.x, dir.z); hanging = true; mom.free = false; mom.hold('Colgar'); mom.to('Colgar', .25); ra.play('hojas', .8);
      busy = ra.busy = false; ra.play('howl', .5);
      say("🐒 She hangs by her tail! Her tail is like a fifth hand: she grabs branches with it.");
    });
  }, {dist: .12});
}
function getDown() {
  if (!hanging) return; hanging = false; const dir = stand.userData.dir;
  mom.pos.copy(stand.position).addScaledVector(dir, .3); mom.act('Salto', 1.0, () => { mom.idle(); say("🐒 She jumped down!") }, [], .25);
}
function howl() {
  if (busy) return; if (hanging) { ra.play('howlLong', 1); say("📢 HOOOWL! You can hear it up to 5 kilometers (3 miles) away. It's one of the loudest animals in the world."); return }
  mom.act('Aullar', 5, () => mom.idle(), [[.5, () => ra.play('howlLong', 1)]]);
  say("📢 HOOOWL! Her howl can be heard up to 5 kilometers (3 miles) away. It's one of the loudest animals in the world.");
}
function nurse() {
  if (hanging) { say("🐒 First tell her \"get down!\""); return } if (busy) return;
  busy = ra.busy = true; mom.hold('Sentado'); mom.free = false; babyOn = 'go';
  say("🍼 Milk time! The baby goes to its mom…");
  baby.goto(mom.local(NURSE.x, 0, NURSE.z + .2), () => {
    babyOn = 'nurse'; baby.pos.copy(mom.local(NURSE.x, 0, NURSE.z)); baby.yaw = mom.yaw + Math.PI; babyUpright(true);
    baby.obj.position.set(baby.pos.x, baby.yOff, baby.pos.z); baby.obj.rotation.y = baby.yaw; baby.to('Mamar', .3);
    say("🍼 It stands up and hugs its mom's tummy to drink milk. Babies drink milk for almost a year.");
    let M = {stop() {}}, T = [], w = 0; const go = dt => { if ((w += dt) < .6) return; ra.tickers.splice(ra.tickers.indexOf(go), 1); baby.obj.updateMatrixWorld(true); const mouth = snoutOf(baby, {r: .2}), m = ra.world.worldToLocal(mouth.at());
      const ch = ra.world.worldToLocal(mom.obj.getObjectByName('chest').getWorldPosition(new THREE.Vector3())), y = ch.y - .06, b = ra.world.worldToLocal(mom.obj.getWorldPosition(new THREE.Vector3())).setY(y);
      T = teatsOnBody(ra, mom, m.clone().setY(y).addScaledVector(b.clone().sub(m.clone().setY(y)).normalize(), -.3), b, {parent: 'chest', n: 2, gap: .09, r: .009, color: 0x6e4a46});
      if (T.length) { const t = ra.world.worldToLocal(T[0].getWorldPosition(new THREE.Vector3())); baby.obj.position.add(t.sub(m)); baby.obj.updateMatrixWorld(true) }   // mom holds the baby up to her chest, mouth on the teat
      M = milk(ra, () => mouth.at(), {every: 1.2, r: .004}) }; ra.tickers.push(go);
    ra.playLoop('mamar', .9); mom.act('Sentado', 12, () => { M.stop(); T.forEach(t => t.removeFromParent()); ra.stop('mamar'); babyUpright(false); baby.pos.copy(mom.local(.38, 0, .1)); baby.yaw = mom.yaw; babyFloor(false); busy = ra.busy = false; mom.free = true; mom.idle(); say("🐒 Full tummy! In the jungle the baby rides holding on to its mom, but here it stays by her side.") });
  }, {dist: .12});
}

function onButton(id) {
  if (busy && id !== 'aullar') { say("🐒 Wait, she's busy…"); return }
  if (id === 'cambur') ra.ask('cambur', "Tap the floor where you want to put the banana");
  else if (id === 'rama') { if (stand && !hanging) hang(); else if (hanging) getDown(); else ra.ask('rama', "Tap the floor where you want to put the branch") }
  else if (id === 'aullar') howl();
  else if (id === 'bebe') babyPlay();
  else if (id === 'mamar') nurse();
}
function onTap(id, p) {
  if (id === 'cambur') dropBanana(p);
  else if (id === 'rama') {
    if (hanging) getDown(); if (stand) ra.world.remove(stand);
    stand = makeStand(); stand.position.copy(p); const d = p.clone().sub(mom.pos); d.y = 0; d.normalize(); stand.userData.dir = d;
    stand.rotation.y = Math.atan2(d.x, d.z); ra.world.add(stand); hang()
  }
}
function command(c) {
  if (busy && !['stay', 'speak'].includes(c)) { say("🐒 She's busy! Wait a moment."); return }
  if (hanging && !['speak', 'down', 'free', 'come', 'jump', 'baby', 'stay'].includes(c)) { say("🐒 She's hanging. Tell her \"get down!\" first."); return }
  switch (c) {
    case 'come': if (hanging) getDown(); { const cp = ra.camFloorPos(); mom.free = false; ra.play('howl', .4);
      mom.approach(cp, .9, () => { mom.hold('Sentado'); say("🐒 Here she is! Try: \"howl\", \"hang\", \"banana\"…") }); say("🐾 She heard you! She's coming, walking on all fours.") } break;
    case 'stay': if (!hanging) { mom.free = false; mom.hold('Parado') } say("🧍 She stays still. Walk around her and look: see her beard and her long tail!"); break;
    case 'free': if (hanging) getDown(); mom.free = true; mom.idle(); say("🌿 She wanders around freely."); break;
    case 'speak': howl(); break;
    case 'sit': mom.free = false; mom.hold('Sentado'); say("🐒 Sitting! That's how she rests on the branches."); break;
    case 'lie': mom.free = false; mom.hold('Sentado'); say("😴 Howler monkeys sleep up to 15 hours a day! They eat leaves that give them little energy."); break;
    case 'jump': if (hanging) { getDown(); break } { const f = mom.fwd(); mom.act('Salto', 1.1, () => mom.idle()); mom.custom = dt => { if (mom.state === 'act' && mom.st.clip === 'Salto' && mom.st.t > .33 && mom.st.t < .78) mom.pos.addScaledVector(f, .9 * dt) } } say("🦘 Jump!"); break;
    case 'run': { const f = mom.fwd(); mom.goto(mom.pos.clone().addScaledVector(f, 2.2), () => mom.idle(), {run: true}); say("💨 Running on all fours!"); break }
    case 'eat': case 'banana': ra.ask('cambur', "Tap the floor where you want to put the banana"); break;
    case 'hang': hang(); break;
    case 'down': getDown(); break;
    case 'nurse': nurse(); break;
    case 'baby': onButton('bebe'); break;
  }
}
// hook creature updates after they exist
const _origCreature = ra.creature.bind(ra);
ra.creature = (g, o) => { const c = _origCreature(g, o); _upd(c); return c };
