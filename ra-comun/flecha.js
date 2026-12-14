// "Where is my animal?" arrow: when the animal is out of view, an arrow on the screen edge points to it
// (with how many metres away); when it is in view but far, a small bouncing arrow sits above it.
import * as THREE from 'three';

export function finder(getCam, getPos, o = {}) {
  const far = o.far || 6, emoji = o.emoji || '🐾';
  const el = document.createElement('div');
  Object.assign(el.style, {position: 'fixed', left: '0', top: '0', width: '0', height: '0', zIndex: 6, pointerEvents: 'none', display: 'none'});
  el.innerHTML = `<div class="fA" style="position:absolute;left:-30px;top:-30px;width:60px;height:60px;filter:drop-shadow(0 2px 4px rgba(0,0,0,.6))">
    <svg viewBox="-30 -30 60 60" width="60" height="60"><path d="M26 0 L-6 -20 L-6 -9 L-24 -9 L-24 9 L-6 9 L-6 20 Z" fill="#ffd23f" stroke="#5a3a00" stroke-width="3" stroke-linejoin="round"/></svg></div>
    <div class="fL" style="position:absolute;left:-40px;width:80px;text-align:center;font:800 15px system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px #000,0 0 2px #000;white-space:nowrap"></div>`;
  (document.getElementById('ui') || document.body).appendChild(el);
  const arrow = el.querySelector('.fA'), label = el.querySelector('.fL');
  const c = new THREE.Vector3(), v = new THREE.Vector3(), cp = new THREE.Vector3();
  let t = 0, shown = false;
  const hide = () => { if (shown) { el.style.display = 'none'; shown = false } };
  const tick = dt => {
    t += dt || 0;
    const cam = getCam(), p = getPos();
    if (!cam || !p || (o.enabled && !o.enabled())) return hide();
    cam.updateMatrixWorld(); cam.getWorldPosition(cp);
    const dist = Math.hypot(p.x - cp.x, p.z - cp.z);
    c.copy(p).applyMatrix4(cam.matrixWorldInverse);           // camera space: -z is forward
    const top = o.top ? o.top() : 0; v.copy(p); v.y += top; v.project(cam);   // aim at the top of the animal
    const W = innerWidth, H = innerHeight, on = q => q.z < 1 && Math.abs(q.x) < .92 && Math.abs(q.y) < .88;
    const m = c.clone(); m.y += top * .5;   // middle of the body, camera space
    const inView = c.z < 0 && (on(v) || on(m.clone().applyMatrix4(cam.projectionMatrix)) || on(c.clone().applyMatrix4(cam.projectionMatrix)));
    if ((inView && dist < far) || (o.near && dist < o.near())) return hide();   // big animals: you are right next to / under it
    let x, y, ang;
    if (inView) {   // visible but far: little arrow above it, pointing down, bouncing
      x = (v.x + 1) / 2 * W; y = (1 - v.y) / 2 * H - 46 - Math.abs(Math.sin(t * 4)) * 12; ang = 90; arrow.style.scale = 1;
    } else {        // off screen: arrow on the edge, pointing the way to turn
      let dx = c.x, dy = -c.y;
      if (c.z > 0) { dy = Math.min(dy, 0) * .3; if (Math.abs(dx) < .05) dx = .05 }   // behind you: point left/right
      const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
      const mx = W / 2 - 48, my = Math.max(60, (H - 270) / 2), cy = 120 + my, s = Math.min(mx / Math.max(1e-3, Math.abs(dx)), my / Math.max(1e-3, Math.abs(dy)));
      x = W / 2 + dx * s; y = cy + dy * s; ang = Math.atan2(dy, dx) * 180 / Math.PI;
      const pulse = 1 + .12 * Math.sin(t * 6); arrow.style.scale = pulse;
    }
    if (!shown) { el.style.display = 'block'; shown = true }
    el.style.transform = `translate(${x | 0}px,${y | 0}px)`;
    arrow.style.transform = `rotate(${ang | 0}deg)`;
    label.textContent = `${emoji} ${dist < 10 ? dist.toFixed(1) : Math.round(dist)} m`;
    label.style.top = (inView ? -62 : 30) + 'px';
  };
  tick.el = el; return tick;
}
