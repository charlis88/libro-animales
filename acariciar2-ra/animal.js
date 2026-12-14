// PRUEBA: acariciar y dar de comer con tu propia mano a un bebé castor (puesto en la cama, el sofá o el piso).
// La cámara detecta tu mano (MediaPipe) y la cubre con una mano virtual. La profundidad es aproximada.
import {RA, THREE, rnd} from '../ra-comun/core.js?v=1797268984';
import {Hands} from '../ra-comun/mano.js?v=1797268984';
const VER = 'prueba v5';

let kit = null, kitG = null, hands = null, food = null, foodOn = false, petT = 0, lastPet = 0, hearts = [], lastSnd = 0, petTotal = 0, eatT = 0, hintT = 0;
const say = t => ra.msg(t);
const MOUTH_NURSE = new THREE.Vector3(0, .19, .16), MOUTH = new THREE.Vector3(0, .11, .20);

const ra = new RA({
  emoji: '🦫', title: 'Acaricia al bebé castor', theName: 'al bebé castor',
  intro: '🧪 PRUEBA: pon un bebé castor en tu cama (o en el piso) y acarícialo con tu propia mano. La cámara ve tu mano y la convierte en una mano mágica. ¡También puedes darle una manzanita en la mano!',
  placeText: '¡Listo! Toca la cama o el piso donde quieres que aparezca el bebé castor',
  sounds: {kits: '../castor-ra/kits.mp3', crunch: '../castor-ra/mordisco.mp3'},
  usdz: '../castor-ra/castor.usdz', qlimg: '../castor-ra/castor-ql.jpg',
  sizes: {'Tamaño real': 1, 'Grande': 1.8},
  sizeMsg: {'Grande': '🔍 Más grande, para acariciarlo mejor.'},
  realText: '🦫 Un bebé castor mide unos 40 cm con la cola: ¡como un gatito!',
  viewDist: 1.1, viewH: .25, shadowSpan: .3, groundColor: 0x8d8d95, zoneR: .35,
  cameraAccess: true, occlusion: false,   // the glove is drawn on top; real-depth occlusion made the kit flicker and vanish behind the hand
  buttons: [{id: 'comida', label: '🍎 Comida en la mano'}, {id: 'mano', label: '✋ ¿Cómo?'}, {id: 'voltear', label: '🔃 Mano al revés'}],
  commands: [['food', ['comida', 'manzana', 'come', 'food', 'apple']]],
  help: '<b>Cómo jugar</b><br>✋ Mete tu mano delante de la cámara, despacio, hasta que veas tu <b>mano mágica</b> azul.<br>🦫 Pasa la mano sobre el bebé castor como si lo acariciaras: la mano se pone rosada cuando lo tocas.<br>🍎 Toca "Comida en la mano" y acerca la manzana a su boquita.<br>👆 Si la cámara no ve tu mano, también puedes acariciarlo tocándolo en la pantalla.<br><small>La distancia de la mano es aproximada: acércala hasta que se vea del tamaño del castor.</small>',
  onPlace, onButton, onTap, command, update,
  afterXRFrame: (frame, r) => { if (hands) hands.xrFrame(frame, r) },
  onCameraPixels: c => { if (hands) hands.pixels8(c) },
});
ra.cfg.ready = Promise.all([ra.load('../castor-ra/castor_cria.glb').then(g => { kitG = g })]);

function onPlace(p, yaw) {
  kit = ra.creature(kitG, {walkSpeed: .14, turn: 2.5, accel: 1.5, wander: .25, nose: .2, rad: .1});
  kit.pos.copy(p); kit.yaw = yaw; kit.home = p.clone(); ra.world.add(kit.obj); kit.to('Quieta', 0);
  ra.play('kits', .5);
  hands = new Hands(ra, {style: 'sparkle'}); window.__hands = hands; startLabel();
  hands.onDraw = (g, P, w) => { if (!foodOn || !food) return; const x = (P[0][0] + P[9][0]) / 2 * .4 + P[9][0] * .6, y = (P[0][1] + P[9][1]) / 2 * .4 + P[9][1] * .6;
    const sz = w * .85 * food.scale.x / 1.2; g.save(); g.font = `${sz | 0}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 8; g.fillText('🍎', x, y); g.restore() };
  hands.ready.then(ok => say(ok ? '✋ Mete tu mano delante de la cámara, despacio… ¡y acarícialo!' : '👆 Tu teléfono no pudo activar la mano mágica. Acarícialo tocándolo en la pantalla.'));
  say('🦫 ¡Un bebé castor! Espera un momento mientras preparo tu mano mágica…');
  addEventListener('pointerdown', screenPet, true);
  const fl = ra.btn('voltear'); if (fl && !ra.eight) fl.style.display = 'none';   // only the iPhone engine may give the picture upside down
}

// small status line (bottom-left) so a phone test can be read from a screenshot
function startLabel() {
  const d = document.createElement('div'); Object.assign(d.style, {position: 'fixed', left: '6px', bottom: '4px', font: '11px sans-serif', color: '#fff', background: 'rgba(0,0,0,.45)', padding: '2px 6px', borderRadius: '6px', zIndex: 20, pointerEvents: 'none'});
  (document.getElementById('ui') || document.body).appendChild(d);
  setInterval(() => { if (!hands) return; const k = kit && kit.obj, p = k ? k.getWorldPosition(new THREE.Vector3()) : null;
    d.textContent = `${VER} · mano ${hands.state}${hands.delegate ? ' ' + hands.delegate : ''} ${hands.ms ?? '-'}ms #${hands.n || 0}${hands.visible ? ' ✋' : ''}${hands.noCam ? ' sin cámara' : ''}${hands.lost ? ' ⚠ seguimiento perdido' : ''} · castor ${p ? p.toArray().map(v => v.toFixed(2)).join(',') : '-'}${VER_ERR ? ' ❌ ' + VER_ERR : ''}` }, 300);
  addEventListener('error', e => { d.style.background = 'rgba(160,0,0,.7)'; VER_ERR = String(e.message).slice(0, 80) });
}
let VER_ERR = '';

// ---------- touching ----------
function kitHit(ray) {   // distance along the ray to the kit's body, or null
  const rc = new THREE.Raycaster(); rc.ray.copy(ray); const h = rc.intersectObject(kit.obj, true)[0]; return h ? h : null;
}
function petAt(point) {
  const now = performance.now(); if (now - lastPet > 1200) petT = 0; lastPet = now;
  if (kit.st.name !== 'hold' || kit.st.clip !== 'Mamar') { kit.free = false; kit.turnTo(ra.camFloorPos(), () => kit.hold('Mamar')) }
  if (now - lastSnd > 2600) { lastSnd = now; ra.play('kits', .55, 1.15) }
  if (Math.random() < .35) heart(point);
}
function screenPet(e) {
  if (!kit || !ra.placed || e.target.closest && e.target.closest('button')) return;
  const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), ra.camera);
  const h = kitHit(rc.ray); if (h) { petAt(h.point); petTotal += .6; petTalk() }
}
function petTalk() {
  if (petTotal > 1 && !petTalk.a) { petTalk.a = 1; say('💗 ¡Le encanta! Mira cómo levanta la cabecita para que lo sigas acariciando.') }
  else if (petTotal > 6 && !petTalk.b) { petTalk.b = 1; say('🦫 Su pelo es súper suave y espeso: ¡tiene como 20 mil pelitos en un centímetro! Así no le entra el agua.') }
  else if (petTotal > 14 && !petTalk.c) { petTalk.c = 1; say('😊 Las crías de castor son muy cariñosas: juegan, se acicalan y duermen pegaditas a su familia.') }
}
function heart(at) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.font = '52px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('💗', 32, 36);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false}));
  const p = at.clone(); ra.world.worldToLocal(p); s.position.copy(p); s.scale.setScalar(.06); s.userData = {t: 0, vx: rnd(-.05, .05)}; ra.world.add(s); hearts.push(s);
}

// ---------- food in the hand ----------
function makeApple() {
  const g = new THREE.Group();
  const skin = new THREE.Mesh(new THREE.SphereGeometry(.028, 20, 14, 0, Math.PI), new THREE.MeshStandardMaterial({color: 0xc0202a, roughness: .35, side: THREE.DoubleSide}));
  const cut = new THREE.Mesh(new THREE.CircleGeometry(.028, 20, Math.PI / 2, Math.PI).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({color: 0xf3e7c4, roughness: .7, side: THREE.DoubleSide}));
  skin.rotation.y = -Math.PI / 2; g.add(skin, cut); g.traverse(o => { if (o.isMesh) o.castShadow = true }); g.scale.setScalar(1.2); return g;
}
function giveFood() {
  if (foodOn) return; foodOn = true; eatT = 0; food = makeApple(); food.visible = false; ra.world.add(food);
  say('🍎 ¡Tienes una manzanita en tu mano mágica! Acércala despacio a la boquita del bebé castor.');
  if (!hands || !hands.visible) setTimeout(() => { if (foodOn && (!hands || !hands.visible)) say('✋ Mete tu mano delante de la cámara para ver la manzana.') }, 2500);
}
function eatStep(dt, hp) {   // hp: 3D point of the hand (world) or null
  if (!food) return;
  if (!hp) { food.visible = false; return }
  const lp = hp.clone(); ra.world.worldToLocal(lp); food.visible = false; food.position.lerp(lp, .5); food.rotation.y += dt;
  const mouth = kit.obj.localToWorld((kit.st.clip === 'Mamar' ? MOUTH_NURSE : MOUTH).clone()); ra.world.worldToLocal(mouth);
  const d = mouth.distanceTo(food.position) / 1, flat = Math.hypot(lp.x - kit.pos.x, lp.z - kit.pos.z);
  // the kit walks towards the food when it is close by
  if (d > .14 && flat < .7 && flat > .22 && kit.st.name !== 'goto') { kit.free = false; const f = new THREE.Vector3(lp.x, 0, lp.z); kit.goto(kit.pos.clone().lerp(f, 1 - .2 / flat), () => kit.turnTo(f, () => kit.hold('Mamar')), {dist: .03}) }
  if (d < .14) {
    if (kit.st.name !== 'hold') { kit.hold('Mamar') }
    eatT += dt; if (Math.floor(eatT / .7) !== Math.floor((eatT - dt) / .7)) { ra.play('crunch', .5, 1.5); food.scale.multiplyScalar(.82) }
    if (eatT > 4) { ra.world.remove(food); food = null; foodOn = false; ra.play('kits', .6, 1.2); kit.act('Juego', 1.2, () => { kit.free = true; kit.idle() });
      say('😋 ¡Se comió la manzana de tu mano! A los castores les encantan las manzanas, las hojas y la corteza de los árboles.') }
    else if (eatT < dt * 1.5) say('😋 ¡Ñam, ñam! Come de tu mano con sus dientecitos naranjas.');
  }
}

function update(dt) {
  for (let i = hearts.length - 1; i >= 0; i--) { const s = hearts[i], u = s.userData; u.t += dt; s.position.y += dt * .12; s.position.x += u.vx * dt; s.material.opacity = 1 - u.t / 1.4; if (u.t > 1.4) { ra.world.remove(s); hearts.splice(i, 1) } }
  if (!hands || !kit) return;
  if (hands.noCam && !update.told) { update.told = 1; say('👆 Este teléfono no deja ver la cámara para la mano mágica. Acarícialo tocándolo en la pantalla.') }
  const info = hands.update(dt); hands.glow = Math.max(0, hands.glow - dt * 2);
  if (info) {
    // touching = one of the rays (palm, two fingertips) hits the kit at about the same distance as the hand
    let hit = null;
    for (const ray of [info.ray, ...info.tips]) { const h = kitHit(ray); if (h && Math.abs(h.distance - info.dist) < .22 * Math.max(1, ra.k)) { hit = h; break } }
    if (hit && !foodOn) { hands.glow = 1; const pv = hands.prevScreen, mv = pv ? Math.hypot(info.screen[0] - pv[0], info.screen[1] - pv[1]) : 0; petTotal += dt + mv * .004; petAt(hit.point); petTalk() }
    else if (!hit && !foodOn && (hintT -= dt) < 0) { const any = kitHit(info.ray); if (any) { hintT = 4; say(any.distance < info.dist ? '✋ Acerca más tu mano… ¡hasta tocar al castor!' : '✋ Tu mano está muy cerca de la cámara: estírala un poco más hacia el castor.') } }
    hands.prevScreen = info.screen;
    if (foodOn) eatStep(dt, info.point);
  } else if (foodOn) eatStep(dt, null);
  if (!foodOn && kit.st.name === 'hold' && performance.now() - lastPet > 1500) { kit.free = true; kit.to('Quieta', .5); kit.idle(); kit.st.wait = rnd(4, 7) }
}

function onButton(id) {
  if (id === 'comida') giveFood();
  else if (id === 'mano') document.getElementById('help')?.classList.remove('hide');
  else if (id === 'voltear' && hands) { hands.flip8 = !hands.flip8; say('🔃 Listo, volteé la imagen de la cámara. ¿Ahora la mano mágica sigue a tu mano?') }
}
function onTap() {}
function command(c) {
  if (c === 'food' || c === 'eat') return giveFood();
  if (c === 'come') { const cp = ra.camFloorPos(); kit.free = false; kit.approach(cp, .35, () => kit.hold('Quieta')); say('🐾 ¡Ya viene!') }
  else if (c === 'stay') { kit.free = false; kit.hold('Quieta') }
  else if (c === 'free') { kit.free = true; kit.idle() }
}
// test hook (no camera): run the hand detector on a picture
window.__handImg = async url => { const im = new Image(); im.src = url; await im.decode(); const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * im.height / im.width);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const id = c.getContext('2d').getImageData(0, 0, c.width, c.height); await hands.ready;
  const s = Math.max(innerWidth / c.width, innerHeight / c.height), ox = (c.width * s - innerWidth) / 2, oy = (c.height * s - innerHeight) / 2;
  hands.detect(id, (x, y) => [x * c.width * s - ox, y * c.height * s - oy]); };
