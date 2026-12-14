// Narrator voice for the AR pages: reads the important messages (facts, key moments) aloud with recorded
// natural voices (Marisol in Spanish, Arthur in English), one clip per line in ra-comun/voz/<lang>/<id>.mp3,
// listed in ra-comun/voz/lineas.json. Lines without a recording stay silent (no robotic phone voice).
// Lines are queued, never cut or spoken on top of each other. A 🔊/🔇 button turns it on or off.
const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{FE0F}\u{200D}\u{20E3}]/gu;
const BASE = new URL('./voz/', import.meta.url);
const clean = s => String(s).replace(EMOJI, '').replace(/\s+/g, ' ').trim();

export function narrator(getLang, o = {}) {
  const N = {on: localStorage.getItem('raVoz') !== '0', speaking: false, q: [], last: '', lastT: 0};
  const map = {es: new Map(), en: new Map()};
  fetch(new URL('lineas.json', BASE)).then(r => r.json()).then(L => { for (const x of L) { map.es.set(x.es, x.id); map.en.set(x.en, x.id) } }).catch(() => {});
  const A = new Audio(); A.preload = 'auto'; let safety = 0;
  const done = () => { if (!N.speaking) return; N.speaking = false; window.__narrating = false; clearTimeout(safety); setTimeout(next, 400) };
  A.onended = done; A.onerror = done;
  const next = () => {
    if (N.speaking || !N.q.length || !N.on) return;
    const {id, lang} = N.q.shift();
    N.speaking = true; window.__narrating = true;
    A.src = new URL(`${lang}/${id}.mp3`, BASE).href; A.volume = o.volume || 1;
    const p = A.play(); if (p && p.catch) p.catch(done);
    safety = setTimeout(() => { if (N.speaking && A.paused) done() }, 20000);   // never get stuck if a phone drops the ended event
  };
  N.say = raw => {
    if (!N.on || !raw) return; const t = clean(raw), lang = (getLang() || 'es').toLowerCase().startsWith('en') ? 'en' : 'es';
    const id = map[lang].get(t); if (!id) return;   // only recorded lines are spoken
    const now = performance.now(); if (t === N.last && now - N.lastT < 20000) return; N.last = t; N.lastT = now;
    N.q = N.q.slice(-1);   // never pile up: keep at most one line waiting (the one being spoken is never cut)
    N.q.push({id, lang}); next();
  };
  N.toggle = () => { N.on = !N.on; localStorage.setItem('raVoz', N.on ? '1' : '0'); if (!N.on) { N.q = []; A.pause(); N.speaking = false; window.__narrating = false } return N.on };
  N.unlock = () => { try { A.src = 'data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//tQxAADB8AhSmxhIIEVCSiJrDCQBTcu3UrAIwUdkRgQbFAZC1CQEwTJ9mjRvBA4UOLD8nKVOWfh+UlK3z/177OXrfOdKl7pyn3Xf//WreyTRUoAWgBgkOAGbZHBgG1OF6zM82DWbZaUmMBptgQhGjsyYqc9ae9XFz280948NMBWInljyzsNRFLPWdnZGWrddDsjK1unuSrVN9jJsK8KuQtQCtMBjCEtImISdNKJOopIpBFpNSMbIHCSRpRR5iakjTiyzLhchUUBwCgyKiweBv/7UsQbg8isVNoMPMjAAAA0gAAABEVFGmgqK////9bP/6XCykxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq'; A.play().catch(() => {}) } catch (e) {} };   // iPhone: first sound must start from a tap
  return N;
}
