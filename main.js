// Sixth Borough. Two things the stylesheet can't do: the eye looks at the mouse, and the mouse wheel glides instead of stepping.
// Everything tied to the scroll position is in styles.css. Without this file the page works the same, only plainer.
(function () {
  'use strict';
  const $ = s => document.querySelector(s), root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- the iris follows the mouse, slowly ----------
  const iris = $('.iris'), eye = $('.eye');
  if (matchMedia('(pointer: fine)').matches) {
    let tx = 0, ty = 0, x = 0, y = 0, on = false;
    const look = () => {
      x += (tx - x) * .07; y += (ty - y) * .07;
      iris.style.transform = `translate3d(${x.toFixed(2)}%, ${y.toFixed(2)}%, 0)`;
      on = Math.abs(tx - x) + Math.abs(ty - y) > .05; if (on) requestAnimationFrame(look);
    };
    addEventListener('pointermove', e => {
      if (calm.matches || scrollY > innerHeight * .8) return;
      const b = eye.getBoundingClientRect(), dx = (e.clientX - b.left - b.width / 2) / innerWidth, dy = (e.clientY - b.top - b.height * .66) / innerHeight;
      tx = Math.max(-1, Math.min(1, dx * 2)) * 17; ty = Math.max(-1, Math.min(1, dy * 2)) * 8;
      if (!on) { on = true; requestAnimationFrame(look); }
    }, { passive: true });
  }

  // ---------- gliding ----------
  // The page follows its target like something with weight: it speeds up and slows down, it never jumps. Touch, touchpads, the
  // keyboard and the scroll bar stay the browser's own.
  const GLIDE = 11;                                        // how quickly it follows (bigger is quicker)
  let goal = 0, pos = 0, speed = 0, last = 0, going = false, fine = 0;
  const most = () => root.scrollHeight - innerHeight;
  function glide(t) {
    const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
    const d = pos - goal, e = Math.exp(-GLIDE * dt), v = (speed + GLIDE * d) * dt;      // a critically damped spring, solved exactly
    pos = goal + (d + v) * e; speed = (speed - GLIDE * v) * e;
    if (Math.abs(pos - goal) < .4 && Math.abs(speed) < 12) { pos = goal; going = false; }
    scrollTo(0, pos); if (going) requestAnimationFrame(glide);
  }
  function go(y) {
    if (!going) { pos = scrollY; speed = 0; last = performance.now(); going = true; requestAnimationFrame(glide); }
    goal = Math.max(0, Math.min(most(), y));
  }
  addEventListener('wheel', e => {
    if (calm.matches || e.ctrlKey || e.shiftKey || e.deltaX) return;
    const d = e.deltaMode === 1 ? e.deltaY * 34 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    if (Math.abs(d) < 50 || d % 1) { fine = e.timeStamp; going = false; return; }       // a touchpad: already smooth
    if (e.timeStamp - fine < 400) return;
    e.preventDefault(); go((going ? goal : scrollY) + d);
  }, { passive: false });
  for (const k of ['pointerdown', 'keydown', 'touchstart']) addEventListener(k, () => { going = false; }, { passive: true });

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'), to = a && document.getElementById(a.hash.slice(1));
    if (!to || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); history.pushState(null, '', a.hash);
    const y = to.id === 'top' ? 0 : to.getBoundingClientRect().top + scrollY - (to.id === 'downloads' ? -30 : 10);
    if (calm.matches) scrollTo(0, y); else go(y);
    to.setAttribute('tabindex', '-1'); to.focus({ preventScroll: true });
  });
})();
