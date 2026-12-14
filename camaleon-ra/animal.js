// Camaleón en realidad aumentada: cambia al color que elijas, atrapa grillos con su lengua, sus ojos se mueven
// cada uno por su lado y uno de ellos te sigue a ti.
import {RA, THREE, rnd} from '../ra-comun/core.js?v=1797279042';
import {palmMode} from '../ra-comun/palma.js';

let cham = null, chamG = null, cricketG = null, busy = false, cricket = null, tongue = null, palette = null;
const say = t => ra.msg(t);
const MOUTH = new THREE.Vector3(0, .094, .222);   // root-local mouth tip in the aim pose (m)
const TINT = {u: {uTint: {value: new THREE.Color(0x3aa64a)}, uMix: {value: 0}}, target: 0, from: 0, t: 1};

const ra = new RA({
  emoji: '🦎', title: 'Camaleón de tamaño real', theName: 'al camaleón',
  intro: 'Pon un camaleón de verdad en tu cuarto. Elige un color y mira cómo cambia, dale un grillo y verás su lengua súper rápida. ¡Fíjate en sus ojos: se mueven cada uno por su lado!',
  placeText: '¡Listo! Toca el piso donde quieres que aparezca el camaleón',
  sounds: {cri: 'grillo.mp3', hiss: 'siseo.mp3', crunch: 'mordisco.mp3', lengua: '../ra-comun/snd/lengua.mp3'},
  usdz: 'camaleon.usdz', qlimg: 'camaleon-ql.jpg',
  sizes: {'Tamaño real': 1, 'Gigante': 4},
  sizeMsg: {'Gigante': '🔍 ¡Camaleón gigante! Así ves de cerca sus ojos y su lengua.'},
  realText: '🦎 Mide unos 45 cm con la cola enrollada. ¡Su lengua es casi tan larga como su cuerpo!',
  viewDist: 1.2, viewH: .3, shadowSpan: .4, groundColor: 0x9aa36a, zoneR: 1.2,
  buttons: [{id: 'mano', label: '🖐️ A tu mano'}, 
    {id: 'color', label: '🎨 Colores'}, {id: 'grillo', label: '🦗 Grillo'}, {id: 'ojos', label: '👀 Ojos'},
    {id: 'enojo', label: '😠 Enojado'},
  ],
  commands: [
    ['color', ['color', 'colores', 'cambia', 'colors', 'change color']],
    ['red', ['rojo', 'red']], ['blue', ['azul', 'blue']], ['yellow', ['amarillo', 'yellow']], ['green', ['verde', 'green']],
    ['orange', ['naranja', 'anaranjado', 'orange']], ['pink', ['rosado', 'rosa', 'pink']],
    ['cricket', ['grillo', 'bicho', 'insecto', 'cricket', 'bug']],
    ['eyes', ['ojos', 'mírame', 'mirame', 'eyes', 'look at me']],
    ['angry', ['enojado', 'bravo', 'angry']],
  ],
  help: '<b>Dile al camaleón</b> (español o inglés):<br>🐾 <b>ven</b> / come · 🧍 <b>quieto</b> / stay · 🌿 <b>libre</b> / free<br>🎨 <b>rojo, azul, amarillo, naranja, rosado, verde</b> / red, blue…<br>🦗 <b>grillo</b> / cricket · 👀 <b>mírame</b> / look at me · 😠 <b>enojado</b> / angry<br><small>Toca 🇪🇸/🇺🇸 para cambiar el idioma que escucha. Con 🦗 eliges dónde poner el grillo: toca el botón y luego el piso. Con 📏 lo haces gigante para verlo de cerca.</small>',
  onPlace, onButton, onTap, command, update,
});
const P = palmMode(ra, {who: () => cham, K: 1, onClip: 'Quieta', moveClip: 'Paso',
  txt: {start: '🖐️ Pon tu mano abierta, con la palma hacia arriba, cerca del camaleón. Cuando veas lucecitas en tus dedos, quédate quieto…', seen: '✨ ¡Ya veo tu mano! Déjala abierta y quieta un momento…', jump: '🦎 ¡Se sube a tu mano! Se agarra con sus patas como pinzas.', on: '🦎 ¡Está en tu mano! Mira cómo mueve cada ojo para mirarte. Si quitas la mano, se baja.', off: '👋 Quitaste la mano y se bajó. Pon tu mano abierta otra vez cuando quieras.', fail: '😕 Tu teléfono no pudo activar la cámara para ver tu mano.', stop: '🖐️ Listo, se terminó el juego de la mano.', far: '🖐️ Acerca tu mano un poco más.'}});   // 🖐️ the animal jumps onto the child's open hand
ra.cfg.ready = Promise.all([ra.load('camaleon.glb').then(g => { chamG = g }), ra.load('grillo.glb').then(g => { cricketG = g })]);

// colour change: keep the skin pattern (brightness) and tint it with the chosen colour
function tintable(obj) {
  obj.traverse(o => { if (!o.isMesh) return; const m = o.material = o.material.clone();
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, TINT.u);
      sh.fragmentShader = 'uniform vec3 uTint; uniform float uMix;\n' + sh.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\n float lum = dot(diffuseColor.rgb, vec3(.299,.587,.114)); vec3 tc = uTint * (0.35 + lum * 1.7); diffuseColor.rgb = mix(diffuseColor.rgb, tc, uMix);') };
    m.customProgramCacheKey = () => 'chamTint'; m.needsUpdate = true });
}
const COLORS = {red: [0xe0302a, 'rojo', '❤️ ¡Rojo! Los machos se ponen de colores fuertes cuando están emocionados o enojados.'],
  orange: [0xf08a1c, 'naranja', '🧡 ¡Naranja! No cambian para esconderse: cambian según su ánimo y la temperatura.'],
  yellow: [0xf2d21b, 'amarillo', '💛 ¡Amarillo! Debajo de su piel tienen cristalitos que reflejan la luz de otro color.'],
  blue: [0x2f7fe0, 'azul', '💙 ¡Azul! Cuando separa los cristalitos de su piel, refleja otros colores.'],
  pink: [0xf06aa8, 'rosado', '🩷 ¡Rosado! Cada camaleón tiene sus colores favoritos.'],
  green: [0x3aa64a, 'verde', '💚 De vuelta a verde: su color tranquilo, para estar entre las hojas.']};
function setColor(k) {
  const c = COLORS[k]; if (!c) return; TINT.from = TINT.u.uMix.value; TINT.target = k === 'green' ? 0 : .82; TINT.t = 0;
  TINT.col0 = TINT.u.uTint.value.clone(); TINT.col1 = new THREE.Color(c[0]); if (k === 'green') TINT.col1 = TINT.col0.clone();
  say(c[2]); if (cham && !busy) cham.act('Quieta', 2, () => rest(cham));
}
function showPalette() {
  if (palette) { palette.remove(); palette = null; return }
  palette = document.createElement('div');
  palette.style.cssText = 'position:fixed;left:50%;bottom:92px;transform:translateX(-50%);display:flex;gap:10px;padding:8px 12px;background:rgba(255,255,255,.9);border-radius:30px;box-shadow:0 4px 14px rgba(0,0,0,.25);z-index:50';
  for (const [k, c] of Object.entries(COLORS)) { const b = document.createElement('button'); b.setAttribute('aria-label', c[1]);
    b.style.cssText = `width:40px;height:40px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3);background:#${c[0].toString(16).padStart(6, '0')}`;
    b.onclick = e => { e.stopPropagation(); setColor(k) }; palette.appendChild(b) }
  (document.getElementById('ui') || document.body).appendChild(palette);
  say('🎨 Toca un color y mira cómo cambia su piel.');
}

// eyes: each one moves on its own; the left one keeps watching you (unless it is hunting)
let eyeMode = 'free', eyeT = 0;
function eyeTicker() {
  const q = new THREE.Quaternion(), wp = new THREE.Vector3(), cam = new THREE.Vector3(), rest_ = {eyeL: new THREE.Vector3(1, 0, .35).normalize(), eyeR: new THREE.Vector3(-1, 0, .35).normalize()};
  return dt => {
    if (!cham || busy && eyeMode !== 'me') return; eyeT += dt;
    ra.camera.getWorldPosition(cam);
    for (const n of ['eyeL', 'eyeR']) {
      if (n === 'eyeR' && eyeMode !== 'me') continue;   // the right eye keeps the clip's own wandering
      const b = cham.bone(n); if (!b) continue; b.parent.updateWorldMatrix(true, false); b.getWorldPosition(wp);
      const d = cam.clone().sub(wp); const inv = b.parent.getWorldQuaternion(q).invert(); d.applyQuaternion(inv).normalize();
      const r0 = rest_[n]; if (d.dot(r0) < .05) d.lerp(r0, .6).normalize();   // can't look straight behind
      b.quaternion.setFromUnitVectors(r0, d);
    }
  };
}

function onPlace(p, yaw) {
  cham = ra.creature(chamG, {walkSpeed: .06, run: null, turn: .9, accel: .2, wander: .6, nose: .22, rad: .12});
  tintable(cham.obj); cham.pos.copy(p); cham.yaw = yaw; cham.home = p.clone(); ra.world.add(cham.obj); cham.to('Quieta', 0);
  ra.tickers.push(eyeTicker());
  say('🦎 ¡Un camaleón! Mira su ojo: te está siguiendo… y el otro mira para otro lado. Toca 🎨 o 🦗.');
}
const rest = c => { c.idle(); c.st.wait = rnd(6, 10) };
const free = () => { busy = ra.busy = false; cham.free = true; eyeMode = 'free' };

// ---------- cricket + tongue ----------
function makeTongue() {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({color: 0xe58a9a, roughness: .45});
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(.0045, .0055, 1, 10, 1).translate(0, .5, 0).rotateX(Math.PI / 2), m);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(.011, 14, 10), m); g.add(tube, tip); g.userData = {tube, tip}; return g;
}
function dropCricket(p) {
  if (cricket) ra.world.remove(cricket); cricket = ra.prop(cricketG); cricket.position.copy(p); cricket.rotation.y = rnd(0, 6.28); ra.world.add(cricket);
  cricket.userData.hop = 0; ra.play('cri', .8);
  busy = ra.busy = true; cham.free = false; eyeMode = 'hunt';
  say('🦗 ¡Un grillo! Sus ojos lo encuentran solitos: ¡puede mirar dos cosas a la vez!');
  cham.approach(p, .30, () => {
    cham.act('Apuntar', 1.2, () => shoot(), [], .5);
    say('🎯 Ahora pone los DOS ojos en el grillo para medir la distancia…');
  }, {});
}
function shoot() {
  const c = cricket; if (!c) { free(); return }
  tongue = makeTongue(); ra.world.add(tongue); ra.play('lengua', .9); const mouth = () => cham.obj.localToWorld(MOUTH.clone()).applyMatrix4(ra.world.matrixWorld.clone().invert());
  let t = 0; const OUT = .09, HOLD = .06, BACK = .32; ra.play('crunch', .4, 2.2);
  say('💥 ¡ZAS! Su lengua sale más rápido que un parpadeo y el grillo se queda pegado.');
  const f = dt => {
    t += dt; if (window.__th) t = Math.min(t, window.__th); const m = mouth(); if (!f.tgt) f.tgt = c.position.clone().setY(.012); const tgt = f.tgt; const full = tgt.distanceTo(m);
    let L = t < OUT ? full * t / OUT : t < OUT + HOLD ? full : Math.max(0, full * (1 - (t - OUT - HOLD) / BACK));
    const dir = tgt.clone().sub(m).normalize(); tongue.position.copy(m); tongue.lookAt(m.clone().add(dir));
    tongue.userData.tube.scale.set(1, 1, Math.max(.001, L)); tongue.userData.tip.position.set(0, 0, L);
    if (t > OUT + HOLD) { const tp = m.clone().addScaledVector(dir, L); c.position.copy(tp); c.position.y -= .008 }
    if (t > OUT + HOLD + BACK) { const i = ra.tickers.indexOf(f); ra.tickers.splice(i, 1); ra.world.remove(tongue); tongue = null; ra.world.remove(c); if (cricket === c) cricket = null;
      ra.play('crunch', .7, 1.3); cham.act('Masticar', 3, () => { free(); rest(cham); say('😋 ¡Atrapado! Su lengua es pegajosa como un chicle y tiene un musculito en la punta.') }, [], .2) }
  };
  ra.tickers.push(f);
}
function lookAtMe() { eyeMode = 'me'; ra.msg('👀 ¡Ahora te mira con los DOS ojos! Puede ver casi todo a su alrededor sin mover la cabeza.'); setTimeout(() => { if (eyeMode === 'me') eyeMode = 'free' }, 5000) }
function angry() { if (busy) return; busy = ra.busy = true; cham.free = false; ra.play('hiss', 1);
  const prev = TINT.u.uMix.value, col = TINT.u.uTint.value.clone(); TINT.col0 = col; TINT.col1 = new THREE.Color(0x3a2a20); TINT.from = prev; TINT.target = .7; TINT.t = 0;
  cham.act('Amenaza', 3, () => { TINT.col0 = TINT.u.uTint.value.clone(); TINT.col1 = col; TINT.from = TINT.u.uMix.value; TINT.target = prev; TINT.t = 0; free(); rest(cham) }, [], .3);
  say('😠 ¡Se enoja! Se pone oscuro, se infla y abre la boca con un "¡ffff!" para parecer más grande.') }

function update(dt) {
  if (TINT.t < 1) { TINT.t = Math.min(1, TINT.t + dt / 1.6); const e = TINT.t * TINT.t * (3 - 2 * TINT.t);
    TINT.u.uMix.value = TINT.from + (TINT.target - TINT.from) * e; if (TINT.col0) TINT.u.uTint.value.copy(TINT.col0).lerp(TINT.col1, e) }
  if (cricket && cricket.parent && !tongue) { const u = cricket.userData; u.hop -= dt;   // the cricket hops a little now and then
    if (u.hop < 0) { u.hop = rnd(1.5, 3.5); u.jt = 0; u.dir = rnd(0, 6.28); if (Math.random() < .6) ra.play('cri', .5) }
    if (u.jt !== undefined && u.jt < .3) { u.jt += dt; cricket.position.y = Math.sin(Math.PI * Math.min(1, u.jt / .3)) * .05; if (!busy || !cham.st || cham.st.name !== 'act') { cricket.position.x += Math.sin(u.dir) * dt * .15; cricket.position.z += Math.cos(u.dir) * dt * .15 } } }
}

function onButton(id) {
  if (id === 'mano') return P.toggle(); if (P.active) P.stop();
  if (id === 'color') return showPalette();
  if (id === 'ojos') return lookAtMe();
  if (busy) { say('🦎 Espera, está ocupado…'); return }
  if (id === 'grillo') ra.ask('grillo', 'Toca el piso donde quieres poner el grillo');
  else if (id === 'enojo') angry();
}
function onTap(id, p) { if (id === 'grillo') dropCricket(p) }
function command(c) {
  if (COLORS[c]) return setColor(c);
  if (c === 'color') return showPalette();
  if (c === 'eyes' || c === 'speak') return lookAtMe();
  if (busy && c !== 'stay') { say('🦎 ¡Está ocupado! Espera un momento.'); return }
  switch (c) {
    case 'come': { const cp = ra.camFloorPos(); cham.free = false; cham.approach(cp, .5, () => { cham.hold('Quieta'); say('🦎 ¡Aquí está! Camina despacito, meciéndose como una hoja con el viento.') }); say('🐾 ¡Te escuchó! Ya viene… muy despacito.'); break }
    case 'stay': cham.free = false; cham.hold('Quieta'); say('🧍 Se queda quieto. Dale la vuelta: ¡mira su cola enrollada como un caracol!'); break;
    case 'free': cham.free = true; cham.idle(); say('🌿 Anda libre por ahí.'); break;
    case 'run': case 'jump': say('🦎 Los camaleones no corren ni saltan: ¡son los más lentos y cuidadosos!'); break;
    case 'eat': case 'cricket': ra.ask('grillo', 'Toca el piso donde quieres poner el grillo'); break;
    case 'angry': angry(); break;
  }
}
