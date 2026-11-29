// Macro Lab download page: scroll-linked motion. Each scene's progress follows the scroll through a short ease
// (so wheel steps glide instead of jumping), and only transform/opacity change. No scroll hijacking: the page scrolls
// natively. With "reduce motion" on, everything is shown as is.
(function () {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = t => t * t * (3 - 2 * t);
  const nav = document.getElementById('nav');

  // Reveal as things come into view.
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
  document.querySelectorAll('[data-reveal]').forEach(el => (reduce ? el.classList.add('in') : io.observe(el)));

  // The statement lights up word by word.
  const words = document.querySelector('.words');
  const HI = new Set(['3D.', 'timers', 'Lanes', 'Pieces', 'city']);
  if (words) words.innerHTML = words.textContent.trim().split(/\s+/).map(w => `<span${HI.has(w) ? ' class="hi"' : ''}>${w}</span> `).join('');
  const wordEls = words ? [...words.querySelectorAll('span')] : [];

  const scenes = [...document.querySelectorAll('[data-scene]')].map(el => ({ el, kind: el.dataset.scene, target: 0, cur: 0 }));
  const storySteps = [...document.querySelectorAll('.story-steps li')];
  const stage = document.querySelector('.story-stage');

  // Progress of a scene for the current scroll position.
  function measure(s) {
    const r = s.el.getBoundingClientRect(), vh = innerHeight;
    if (s.kind === 'hero') return clamp(-r.top / (vh * 0.55));                         // settles flat as you start scrolling
    if (s.kind === 'story') return clamp(-r.top / Math.max(1, r.height - vh));          // through the pinned section
    if (s.kind === 'words') return clamp((vh * 0.85 - r.top) / (r.height * 0.75));
    return clamp((vh - r.top) / (vh + r.height));
  }
  function apply(s, p) {
    s.el.style.setProperty('--p', p.toFixed(4));
    if (s.kind === 'words') {
      const n = Math.round(p * wordEls.length * 1.08);
      wordEls.forEach((w, i) => w.classList.toggle('lit', i < n));
    } else if (s.kind === 'story' && stage) {
      // Three frames: the map pushes in and fades to the floor plan, which fades to the 3D city settling into place.
      const a = smooth(clamp((p - 0.22) / 0.16)), b = smooth(clamp((p - 0.58) / 0.16));
      stage.style.setProperty('--o1', (1 - a).toFixed(3));
      stage.style.setProperty('--s1', (1 + 0.55 * smooth(clamp(p / 0.38))).toFixed(4));
      stage.style.setProperty('--o2', (a * (1 - b)).toFixed(3));
      stage.style.setProperty('--s2', (1.08 - 0.08 * a + 0.12 * b).toFixed(4));
      stage.style.setProperty('--o3', b.toFixed(3));
      stage.style.setProperty('--s3', (1.12 - 0.12 * smooth(clamp((p - 0.58) / 0.42))).toFixed(4));
      const step = p < 0.3 ? 0 : p < 0.66 ? 1 : 2;
      storySteps.forEach((li, i) => li.classList.toggle('on', i === step));
    }
  }

  let running = false;
  function frame() {
    let moving = false;
    for (const s of scenes) {
      s.target = measure(s);
      const d = s.target - s.cur;
      s.cur = Math.abs(d) < 0.0005 ? s.target : s.cur + d * 0.14;          // the glide
      if (s.cur !== s.target) moving = true;
      apply(s, s.cur);
    }
    nav.classList.toggle('scrolled', scrollY > 10);
    running = moving;
    if (moving) requestAnimationFrame(frame);
  }
  const kick = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
  if (reduce) {
    for (const s of scenes) apply(s, s.kind === 'words' ? 1 : s.kind === 'hero' ? 1 : measure(s));
    addEventListener('scroll', () => { for (const s of scenes) if (s.kind === 'story') apply(s, measure(s)); nav.classList.toggle('scrolled', scrollY > 10); }, { passive: true });
  } else {
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', kick);
    kick();
  }
})();
