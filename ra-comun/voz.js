// Narrator voice for the AR pages: reads the important messages (facts, what the animal is doing) aloud
// in Spanish or English with the phone's own voice. Lines are queued, never cut or spoken on top of each other;
// instructions ("Toca el piso…", "Mueve el teléfono…") are not read. A 🔊/🔇 button turns it on or off.
const SKIP = /^\s*(👆|📱|✋|👀|🗣️|📐|📏|🔍 Más|⏳)|\bToca\b|\bTap\b|\bMueve el teléfono\b|\bMove (your|the) phone\b|Cargando|Loading|prueba v|Espera, está|Wait, (she|he|it)/i;
const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{FE0F}\u{200D}\u{20E3}]/gu;

export function narrator(getLang, o = {}) {
  const S = window.speechSynthesis; const N = {on: localStorage.getItem('raVoz') !== '0', speaking: false, q: [], last: '', lastT: 0};
  if (!S) { N.say = () => {}; return N }
  let voices = []; const load = () => { voices = S.getVoices() || [] }; load(); S.onvoiceschanged = load;
  const pick = lang => {   // nicest voice for the language: prefer enhanced/premium/natural female ones
    const L = lang.toLowerCase(), base = L.slice(0, 2); const vs = voices.filter(v => v.lang && v.lang.toLowerCase().replace('_', '-').startsWith(base));
    const score = v => (v.lang.toLowerCase().replace('_', '-') === L ? 4 : 0) + (/premium|enhanced|natural|neural|google/i.test(v.name) ? 3 : 0) + (/paulina|m[oó]nica|samantha|ava|allison|sabina|helena|lupe/i.test(v.name) ? 2 : 0) + (v.localService ? 1 : 0);
    return vs.sort((a, b) => score(b) - score(a))[0] || null;
  };
  const next = () => {
    if (N.speaking || !N.q.length || !N.on) return;
    const {text, lang} = N.q.shift(); const u = new SpeechSynthesisUtterance(text); u.lang = lang; const v = pick(lang); if (v) u.voice = v;
    u.rate = o.rate || 1; u.pitch = o.pitch || 1.05; u.volume = 1;
    N.speaking = true; window.__narrating = true;
    const done = () => { if (!N.speaking) return; N.speaking = false; window.__narrating = false; setTimeout(next, 350) };
    u.onend = done; u.onerror = done; setTimeout(() => { if (N.speaking && !S.speaking) done() }, 400 + text.length * 120);   // safety if a browser never fires onend
    S.speak(u);
  };
  N.say = raw => {
    if (!N.on || !raw) return; let t = String(raw).replace(EMOJI, '').replace(/\s+/g, ' ').trim();
    if (t.length < 12 || SKIP.test(raw) || SKIP.test(t)) return;
    const now = performance.now(); if (t === N.last && now - N.lastT < 20000) return; N.last = t; N.lastT = now;
    N.q = N.q.slice(-1);   // never pile up: keep at most one line waiting (the one being spoken is never cut)
    N.q.push({text: t, lang: getLang()}); next();
  };
  N.toggle = () => { N.on = !N.on; localStorage.setItem('raVoz', N.on ? '1' : '0'); if (!N.on) { N.q = []; S.cancel(); N.speaking = false; window.__narrating = false } return N.on };
  N.unlock = () => { try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; S.speak(u) } catch (e) {} };   // iPhone: first speech must come from a tap
  return N;
}
