/* Menú "Jugar / Tráelo a tu casa" (compartido por los 25 juegos, ES y EN).
   Se inserta con: <script src="../menu-casa/menu.js" data-lang="es" data-ar="../elefante-ra/"></script>
   Después del video de introducción (cuando termina o se salta) muestra dos tarjetas:
   jugar el juego, o ver al animal en realidad aumentada en casa. Al final del juego agrega
   el botón "¡Ahora tráelo a tu casa!". */
(function () {
  const S = document.currentScript;
  const L = (S && S.dataset.lang) === 'en' ? 'en' : 'es';
  const AR = S ? S.dataset.ar : '';
  const BASE = S ? S.src.replace(/menu\.js(\?.*)?$/, '') : '';
  const T = {
    es: {
      title: '¡Ahora tú eliges!',
      play: 'Jugar la aventura', playTag: '🎮 JUEGO', playTxt: 'Ayuda al animal en su aventura dentro del juego.',
      ar: 'Tráelo a tu casa', arTag: '📱 CON LA CÁMARA', arTxt: 'Míralo de verdad, de su tamaño real, en tu casa: en tu cuarto, tu habitación o tu patio. ¡Dale comida y juega con él!',
      gTitle: 'Así se trae a tu casa', s1: 'Apunta la cámara al piso', s2: 'Toca la pantalla donde quieras al animal', s3: '¡Dale comida, llámalo y juega con él!',
      note: 'Para papá o mamá: el teléfono pedirá permiso para usar la cámara. Busquen un lugar con espacio y buena luz.',
      go: '¡Vamos! 📷', back: '← Volver', end: '📱 ¡Ahora tráelo a tu casa!',
      p1: 'Aquí lo manejas como un videojuego en tu teléfono o tableta', p2: 'Aquí lo ves de verdad con la cámara, en tu cuarto o tu patio'
    },
    en: {
      title: 'Now you choose!',
      play: 'Play the adventure', playTag: '🎮 GAME', playTxt: 'Help the animal on its adventure inside the game.',
      ar: 'Bring it home', arTag: '📱 WITH THE CAMERA', arTxt: 'See it for real, at its real size, in your home: in your room, your bedroom or your backyard. Feed it and play with it!',
      gTitle: 'How to bring it home', s1: 'Point the camera at the floor', s2: 'Tap the screen where you want the animal', s3: 'Feed it, call it and play with it!',
      note: 'For parents: the phone will ask for permission to use the camera. Find a spot with space and good light.',
      go: "Let's go! 📷", back: '← Back', end: '📱 Now bring it home!',
      p1: 'Here you control it like a video game on your phone or tablet', p2: 'Here you see it for real with the camera, in your room or backyard'
    }
  }[L];

  const css = `
#cm{position:fixed;inset:0;z-index:2147483000;display:none;font-family:'Baloo 2','Trebuchet MS',system-ui,sans-serif;color:#fff;
 background:radial-gradient(ellipse at 50% 0%,#2f7d4f 0%,#163d2a 55%,#0b2117 100%);overflow:hidden;-webkit-user-select:none;user-select:none}
#cm.on{display:block}
#cm .cmIn{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2.5vmin 3vmin;box-sizing:border-box}
@media (orientation:portrait){#cm .cmIn{inset:auto;top:50%;left:50%;width:100vh;width:100dvh;height:100vw;transform:translate(-50%,-50%) rotate(90deg)}}
#cm h1{margin:0 0 2vmin;font-size:clamp(22px,6.5vmin,46px);line-height:1;text-shadow:0 .08em 0 #0006;font-weight:800}
#cm .cmRow{display:flex;gap:3vmin;width:100%;max-width:1100px;flex:1 1 auto;max-height:78vmin;min-height:0}
#cm .cmCard{flex:1 1 0;position:relative;border:0;border-radius:4vmin;overflow:hidden;cursor:pointer;padding:0;color:#fff;text-align:left;
 box-shadow:0 1.4vmin 0 #0007,0 0 0 .6vmin #fff inset;transition:transform .12s;font:inherit;display:flex;flex-direction:column;background:#123}
#cm .cmCard:active{transform:scale(.97)}
#cm .cmPic{position:relative;flex:1 1 auto;min-height:0;background:#0d2a1d center/cover no-repeat}
#cm .cmPic video,#cm .cmPic canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
#cm .cmTag{position:absolute;left:2.4vmin;top:2.4vmin;font-size:clamp(11px,2.8vmin,18px);font-weight:800;padding:.3em .8em;border-radius:99px;background:#000a;letter-spacing:.04em}
#cm .cmTxt{padding:2vmin 2.6vmin 2.6vmin}
#cm .cmTxt b{display:block;font-size:clamp(18px,5.4vmin,38px);line-height:1.05;font-weight:800}
#cm .cmTxt span{display:block;margin-top:.5vmin;font-size:clamp(11px,3vmin,19px);line-height:1.2;opacity:.95}
#cm .cmPlay .cmTxt{background:linear-gradient(#ffb020,#f28a00)}
#cm .cmAr .cmTxt{background:linear-gradient(#27b6ff,#0a7fd6)}
#cm .cmPulse{animation:cmP 1.6s ease-in-out infinite}
@keyframes cmP{0%,100%{box-shadow:0 1.4vmin 0 #0007,0 0 0 .6vmin #fff inset}50%{box-shadow:0 1.4vmin 0 #0007,0 0 0 1.1vmin #fff inset,0 0 4vmin #6fd3ff}}
#cm .cmGuide{display:none;width:100%;max-width:1000px;flex-direction:column;align-items:center}
#cm.guide .cmGuide{display:flex}#cm.guide .cmRow,#cm.guide h1.cmT1{display:none}
#cm .cmSteps{display:flex;gap:2.4vmin;width:100%}
#cm .cmStep{flex:1;background:#ffffff1c;border:.5vmin solid #fff6;border-radius:3.5vmin;padding:2.4vmin;text-align:center;opacity:0;transform:translateY(2vmin);transition:opacity .4s,transform .4s}
#cm .cmStep.in{opacity:1;transform:none}
#cm .cmStep i{display:block;font-style:normal;font-size:clamp(30px,11vmin,80px);line-height:1.1}
#cm .cmStep em{display:inline-block;font-style:normal;font-weight:800;background:#ffd23f;color:#333;border-radius:99px;width:1.6em;height:1.6em;line-height:1.6em;font-size:clamp(12px,3.2vmin,20px)}
#cm .cmStep p{margin:1vmin 0 0;font-size:clamp(13px,3.6vmin,24px);font-weight:700;line-height:1.15}
#cm .cmNote{margin:2vmin 0 0;font-size:clamp(10px,2.6vmin,16px);opacity:.85;text-align:center;max-width:90%}
#cm .cmBtns{display:flex;gap:3vmin;margin-top:2.4vmin}
#cm .cmBtns button{font:inherit;font-weight:800;border:0;border-radius:99px;cursor:pointer;padding:.45em 1.4em;font-size:clamp(16px,4.6vmin,32px)}
#cm .cmGo{background:linear-gradient(#27b6ff,#0a7fd6);color:#fff;box-shadow:0 .9vmin 0 #064f86}
#cm .cmBack{background:#ffffffd0;color:#234;box-shadow:0 .9vmin 0 #0005}
#cm .cmRow{position:relative}
#cm .cmPt{position:absolute;z-index:5;top:16%;left:25%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;pointer-events:none;transition:left .9s cubic-bezier(.5,0,.3,1),opacity .3s;width:42%}
#cm .cmPt span{background:#fff;color:#1d2b22;font-weight:800;font-size:clamp(12px,3.3vmin,22px);line-height:1.15;padding:.5em .9em;border-radius:1em;box-shadow:0 .6vmin 0 #0005;text-align:center}
#cm .cmPt i{font-style:normal;font-size:clamp(34px,11vmin,84px);line-height:1;filter:drop-shadow(0 .5vmin 0 #0006);animation:cmA .7s ease-in-out infinite alternate}
@keyframes cmA{from{transform:translateY(0)}to{transform:translateY(2.4vmin)}}
#cm .cmCard.cmOn{transform:scale(1.03);box-shadow:0 1.4vmin 0 #0007,0 0 0 1.1vmin #ffd23f inset,0 0 5vmin #ffd23f}
#cm.guide .cmPt{display:none}
#cmEnd{position:fixed;inset:0;z-index:2147482000;pointer-events:none;display:none}
#cmEnd.on{display:block}
#cmEnd button{pointer-events:auto;position:absolute;left:50%;top:14px;transform:translateX(-50%);font:800 clamp(16px,4.2vmin,26px) 'Baloo 2','Trebuchet MS',sans-serif;
 border:0;border-radius:99px;padding:.45em 1.3em;background:linear-gradient(#27b6ff,#0a7fd6);color:#fff;box-shadow:0 5px 0 #064f86,0 0 0 3px #fff inset;cursor:pointer;animation:cmB 1.8s ease-in-out infinite}
@keyframes cmB{0%,100%{transform:translateX(-50%) scale(1)}50%{transform:translateX(-50%) scale(1.06)}}
.cmEndDom{background:linear-gradient(#27b6ff,#0a7fd6)!important;color:#fff!important;margin-top:.6em}
`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  let cm, pt, cards, ptT = null, voice = null, demo, pending = null, armed = true, pass = false, introFrame = null, grabbed = false;

  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function build() {
    if (cm) return;
    cm = el('div'); cm.id = 'cm';
    const inn = el('div', 'cmIn'); cm.appendChild(inn);
    const h = el('h1', 'cmT1', T.title); inn.appendChild(h);
    const row = el('div', 'cmRow'); inn.appendChild(row);
    const c1 = el('button', 'cmCard cmPlay');
    const p1 = el('div', 'cmPic'); introFrame = el('canvas'); p1.appendChild(introFrame); p1.appendChild(el('div', 'cmTag', T.playTag));
    c1.appendChild(p1); c1.appendChild(el('div', 'cmTxt', '<b>' + T.play + '</b><span>' + T.playTxt + '</span>'));
    const c2 = el('button', 'cmCard cmAr');
    const p2 = el('div', 'cmPic'); p2.style.backgroundImage = 'url(' + BASE + 'demo.jpg)';
    demo = document.createElement('video'); demo.src = BASE + 'demo.mp4'; demo.muted = true; demo.loop = true; demo.playsInline = true;
    demo.setAttribute('playsinline', ''); demo.setAttribute('muted', ''); demo.preload = 'auto';
    p2.appendChild(demo); p2.appendChild(el('div', 'cmTag', T.arTag));
    c2.appendChild(p2); c2.appendChild(el('div', 'cmTxt', '<b>' + T.ar + '</b><span>' + T.arTxt + '</span>'));
    row.appendChild(c1); row.appendChild(c2);
    pt = el('div', 'cmPt', '<span></span><i>👇</i>'); row.appendChild(pt); cards = [c1, c2];
    const g = el('div', 'cmGuide');
    g.appendChild(el('h1', '', T.gTitle));
    const steps = el('div', 'cmSteps');
    [['📱⬇️', T.s1], ['👆', T.s2], ['🐾🎉', T.s3]].forEach((s, i) => steps.appendChild(el('div', 'cmStep', '<i>' + s[0] + '</i><em>' + (i + 1) + '</em><p>' + s[1] + '</p>')));
    g.appendChild(steps); g.appendChild(el('p', 'cmNote', T.note));
    const bt = el('div', 'cmBtns'); const back = el('button', 'cmBack', T.back); const go = el('button', 'cmGo', T.go);
    bt.appendChild(back); bt.appendChild(go); g.appendChild(bt); inn.appendChild(g);
    document.body.appendChild(cm);
    c1.onclick = e => { e.stopPropagation(); choosePlay(); };
    c2.onclick = e => { e.stopPropagation(); showGuide(); };
    back.onclick = e => { e.stopPropagation(); if (pending) { cm.classList.remove('guide'); explain(); } else hide(); };
    go.onclick = e => { e.stopPropagation(); stopVoice(); location.href = AR; };
  }
  function say(k) {
    stopVoice();
    try { voice = new Audio(BASE + k + '-' + L + '.mp3'); voice.__p = voice.play(); if (voice.__p) voice.__p.catch(() => {}); } catch (e) {}
  }
  function point(i) {
    if (!pt) return;
    pt.style.left = i ? '75%' : '25%'; pt.querySelector('span').textContent = i ? T.p2 : T.p1;
    cards.forEach((c, k) => c.classList.toggle('cmOn', k === i));
  }
  // card 1 explained, then the arrow moves to card 2 (follows the voice; timer if audio can't play)
  function explain() {
    clearTimeout(ptT); point(0);
    const next = () => { clearTimeout(ptT); point(1); say('opcion2'); };
    say('opcion1');
    const a = voice; let done = false;
    const go = () => { if (done || voice !== a) return; done = true; next(); };
    if (a) { a.addEventListener('ended', () => setTimeout(go, 350)); a.addEventListener('error', go); if (a.__p) a.__p.catch(() => { ptT = setTimeout(go, 4500); }); }
    ptT = setTimeout(go, 13000);
  }
  function stopVoice() { if (voice) { try { voice.pause(); } catch (e) {} voice = null; } }
  function grabFrame(v) {
    try {
      if (!v || !v.videoWidth) return;
      introFrame.width = v.videoWidth; introFrame.height = v.videoHeight;
      introFrame.getContext('2d').drawImage(v, 0, 0);
    } catch (e) {}
  }
  function show(v) {
    build(); armed = false;
    if (!grabbed) grabFrame(v);
    cm.classList.remove('guide'); cm.classList.add('on');
    demo.play().catch(() => {});
    explain();
  }
  function showGuide() {
    build(); clearTimeout(ptT); cm.classList.add('on', 'guide');
    const st = cm.querySelectorAll('.cmStep'); st.forEach(s => s.classList.remove('in'));
    st.forEach((s, i) => setTimeout(() => s.classList.add('in'), 250 + i * 900));
    say('guia');
  }
  function hide() { clearTimeout(ptT); stopVoice(); if (cm) { cm.classList.remove('on', 'guide'); try { demo.pause(); } catch (e) {} } }
  function choosePlay() {
    hide();
    const f = pending; pending = null;
    if (f) { pass = true; try { f(); } finally { pass = false; } }
  }
  window.__cmShow = show; window.__cmGuide = showGuide;

  const mine = n => n && n.closest && n.closest('#cm,#cmEnd');
  // intro video finished (or failed): hold the game until the child chooses
  function onVid(e) {
    const v = e.target;
    if (pass || !armed || !v || v.tagName !== 'VIDEO' || mine(v)) return;
    if (e.type === 'error' && !v.currentSrc && !v.getAttribute('src')) return;
    e.stopImmediatePropagation();
    const type = e.type;
    pending = () => v.dispatchEvent(new Event(type));
    show(v);
  }
  window.addEventListener('ended', onVid, true);
  // keep a frame from late in the intro (the real animal) as the picture of the "play" card
  window.addEventListener('timeupdate', e => {
    const v = e.target;
    if (grabbed || !armed || !v || v.tagName !== 'VIDEO' || mine(v) || !(v.duration > 3)) return;
    if (v.currentTime / v.duration > 0.8) { build(); grabFrame(v); grabbed = true; }
  }, true);
  window.addEventListener('error', onVid, true);
  // "Saltar" (skip) button of the intro video
  window.addEventListener('click', e => {
    if (pass || !armed) return;
    const b = e.target && e.target.closest && e.target.closest('#skip,#ivxs');
    if (!b || mine(b)) return;
    const v = [...document.querySelectorAll('video')].find(x => !mine(x) && (x.offsetWidth > 0 || !x.paused));
    if (!v) return;
    e.stopImmediatePropagation(); e.preventDefault();
    try { v.pause(); } catch (er) {}
    pending = () => b.click();
    show(v);
    // skipped early: take the picture for the "play" card from late in the intro instead
    if (!grabbed && isFinite(v.duration) && v.duration > 3 && v.currentTime < v.duration * 0.7) {
      try { v.addEventListener('seeked', () => grabFrame(v), { once: true }); v.currentTime = v.duration * 0.85; } catch (er) {}
    }
  }, true);

  // end of the game: "Now bring it home!"
  function addEndButtons() {
    ['again'].forEach(id => {
      const a = document.getElementById(id);
      if (!a || document.getElementById('cmEndDom')) return;
      const b = document.createElement('button');
      b.id = 'cmEndDom'; b.type = 'button'; b.className = (a.className || '') + ' cmEndDom'; b.textContent = T.end;
      b.onclick = e => { e.stopPropagation(); showGuide(); };
      a.insertAdjacentElement('afterend', b);
    });
    if (document.getElementById('again')) return;
    // canvas games: watch the global "state" variable
    const box = el('div'); box.id = 'cmEnd'; const b = el('button', '', T.end); box.appendChild(b); document.body.appendChild(box);
    b.onclick = e => { e.stopPropagation(); showGuide(); };
    const G = s => { try { return (0, eval)(s); } catch (e) { return undefined; } };
    setInterval(() => {
      const on = G('typeof state!=="undefined"?state:null') === 'end' && !(cm && cm.classList.contains('on'));
      box.classList.toggle('on', on);
      if (on) {
        const side = !!G('typeof SIDE!=="undefined"&&SIDE');
        if (side) Object.assign(box.style, { inset: 'auto', left: '50%', top: '50%', width: innerHeight + 'px', height: innerWidth + 'px', transform: 'translate(-50%,-50%) rotate(90deg)' });
        else Object.assign(box.style, { inset: '0', left: '', top: '', width: '', height: '', transform: '' });
      }
    }, 400);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addEndButtons); else addEndButtons();
})();
