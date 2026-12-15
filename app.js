/* Mary Cristine · Rewrite Your Gut Code · v4
   Plain JS so it ports into a Shopify theme (assets/*.js, loaded with defer).
   Libraries: GSAP 3 + ScrollTrigger + SplitText, Lenis. No frameworks. */
(() => {
  'use strict';
  const html = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const cssVar = n => getComputedStyle(html).getPropertyValue(n).trim();

  // If a library failed to load, show the page as plain content.
  if (!window.gsap || !window.ScrollTrigger || !window.SplitText) { html.classList.remove('js'); return; }
  window.__ready = true;
  gsap.registerPlugin(ScrollTrigger, SplitText);
  if (reduce) html.classList.remove('js');
  const EASE = 'expo.out';

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const goTo = target => {
    if (lenis) lenis.scrollTo(target, { offset: target === 0 ? 0 : -40, duration: 1.5, easing: t => 1 - Math.pow(1 - t, 4) });
    else if (target === 0) scrollTo({ top: 0 });
    else target.scrollIntoView();
  };

  /* ---------- header, menu, anchors ---------- */
  const header = $('[data-header]'), burger = $('[data-burger]'), sheet = $('[data-sheet]'), cover = $('.cover');
  if (reduce) header.style.position = 'fixed';
  let menuOpen = false;
  const setMenu = open => {
    menuOpen = open;
    html.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    sheet.setAttribute('aria-hidden', !open);
    if (lenis) open ? lenis.stop() : lenis.start();
    syncBuybar();
  };
  burger.addEventListener('click', () => setMenu(!menuOpen));
  addEventListener('keydown', e => { if (e.key === 'Escape' && menuOpen) setMenu(false); });

  // The header is clear over the cover photo (or a dark page opening) and turns solid once it is gone.
  // The wordmark hides at the top only on the cover, where the big name is already on screen.
  const darkTop = cover || $('main > .page-hero.theme-green:first-child');
  const syncHeader = (y, dir) => {
    const ch = darkTop ? darkTop.offsetHeight : 0, hh = header.offsetHeight;
    header.classList.toggle('is-over', y < ch - hh);
    header.classList.toggle('is-top', !!cover && y < ch * .3);
    header.classList.toggle('is-scrolled', y > ch - hh + 4);
    header.classList.toggle('is-hidden', !menuOpen && dir === 1 && y > ch + 600);
  };
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => syncHeader(s.scroll(), s.direction) });
  syncHeader(window.scrollY, 0);

  // In-page links scroll smoothly. That includes links to this same page, like course.html#pricing on the course page.
  const samePage = a => { try { const u = new URL(a.href, location.href); return u.origin === location.origin && u.pathname.replace(/index\.html$/, '') === location.pathname.replace(/index\.html$/, '') && u.hash; } catch (e) { return false; } };
  $$('a[href*="#"]').forEach(a => a.addEventListener('click', e => {
    if (a.dataset.variant) return;            // handled below
    if (a.getAttribute('href') === '#') { e.preventDefault(); return; }   // placeholder links in the preview
    const id = samePage(a);
    if (!id) { if (menuOpen) setMenu(false); return; }
    e.preventDefault();
    if (id.length < 2) return;
    const el = id === '#top' ? 0 : $(id);
    if (el === null) return;
    if (menuOpen) setMenu(false);
    goTo(el);
  }));
  // Arriving from another page with a #section in the address: land on it once the page has its final layout.
  if (location.hash.length > 1) addEventListener('load', () => { const el = $(location.hash); if (el) setTimeout(() => goTo(el), 60); }, { once: true });

  // Buy buttons and forms are placeholders in this preview.
  const toast = document.createElement('div'); toast.className = 'toast'; toast.setAttribute('role', 'status'); document.body.appendChild(toast);
  let toastT;
  const say = (msg, ms) => { toast.textContent = msg; toast.classList.add('is-on'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('is-on'), ms || 2800); };
  $$('a[data-variant]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    say('Preview only. On the live store this opens checkout.');
  }));
  $$('form[data-preview-form]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    say('Preview only. On the live site this goes to Mary\'s team.', 3400);
  }));

  /* ---------- cover: wordmark fitted to the width, Mary in front of it ---------- */
  const word = cover && $('[data-cover-word]', cover), mary = cover && $('[data-cover-mary]', cover);
  const fitCover = () => {
    if (!word) return;
    const spans = $$(':scope > span', word), cs = getComputedStyle(word);
    const stacked = cs.flexDirection === 'column';
    const avail = word.clientWidth;
    const BASE = 200;
    word.style.setProperty('--word', BASE + 'px');
    const widths = spans.map(s => s.offsetWidth);
    const natural = stacked ? Math.max(...widths) : widths.reduce((a, b) => a + b, 0) + (parseFloat(getComputedStyle(word).columnGap) || 0) * (spans.length - 1);
    const size = Math.max(44, Math.floor(BASE * avail / natural * 100) / 100);
    word.style.setProperty('--word', size + 'px');
    // Her head rises about half-way up the letters, so the name clearly sits behind her.
    const overlap = stacked ? size * .7 : size * .66;
    cover.style.setProperty('--mary-top', Math.round(word.offsetTop + word.offsetHeight - overlap) + 'px');
    cover.style.setProperty('--word-bottom', Math.round(word.offsetTop + word.offsetHeight) + 'px');   // the badge and tagline hang from this on phones
  };
  if (cover) {
    fitCover();
    addEventListener('resize', fitCover);
    gsap.set(mary, { xPercent: -50, x: 0 });

    if (!reduce) {
      const plate = $('.cover-plate', cover);
      // depth on scroll: the name sinks behind her, the room drifts, the text lets go
      const st = { trigger: cover, start: 'top top', end: 'bottom top', scrub: true };
      gsap.to(plate, { yPercent: 7, ease: 'none', scrollTrigger: st });
      gsap.to(word, { yPercent: 46, ease: 'none', scrollTrigger: st });
      gsap.to(mary, { scale: 1.05, transformOrigin: '50% 100%', ease: 'none', scrollTrigger: st });
      gsap.to('.cover-ui', { opacity: 0, ease: 'none', scrollTrigger: { trigger: cover, start: 'top top', end: '40% top', scrub: true } });
      // depth on pointer move
      if (fine) {
        const px = gsap.quickTo(plate, 'x', { duration: 1.1, ease: 'power3' }), py = gsap.quickTo(plate, 'y', { duration: 1.1, ease: 'power3' });
        const wx = gsap.quickTo(word, 'x', { duration: 1.1, ease: 'power3' });
        const mx = gsap.quickTo(mary, 'x', { duration: 1.3, ease: 'power3' });
        cover.addEventListener('pointermove', e => {
          const r = cover.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
          px(nx * -22); py(ny * -14); wx(nx * -12); mx(nx * 12);
        }, { passive: true });
      }
    }
  }

  /* ---------- videos: load when near, play only while on screen ---------- */
  const lazyVideos = $$('video[data-lazyvideo]');
  if (lazyVideos.length && !reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      const v = e.target;
      if (e.isIntersecting) { if (!v.getAttribute('src')) v.src = v.dataset.src; v.play().catch(() => {}); }
      else if (v.getAttribute('src')) v.pause();
    }), { rootMargin: '240px 0px' });
    lazyVideos.forEach(v => io.observe(v));
  }

  /* ---------- logo marquee ---------- */
  $$('[data-marquee]').forEach(m => {
    const track = $('.marquee-track', m);
    $$('li', track).forEach(li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });
    m.classList.add('is-ready');
  });

  /* ---------- self-check chips ---------- */
  const check = $('[data-check]');
  if (check) {
    const chips = $$('.chip', check), n = $('[data-check-n]', check), msg = $('[data-check-msg]', check);
    const text = c => c === 0 ? 'Tap what you feel most days.'
      : c < 3 ? 'Even one is your gut asking for attention.'
      : c < 6 ? 'These often share one hidden root: your gut.'
      : 'You are exactly who this reset was made for.';
    chips.forEach(ch => ch.addEventListener('click', () => {
      const on = ch.getAttribute('aria-pressed') !== 'true';
      ch.setAttribute('aria-pressed', on);
      const c = chips.filter(x => x.getAttribute('aria-pressed') === 'true').length;
      n.textContent = c; msg.textContent = text(c);
      if (!reduce) gsap.fromTo(n, { yPercent: on ? 35 : -35, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .5, ease: EASE });
    }));
  }

  /* ---------- 26-day calendar ---------- */
  $$('[data-cal]').forEach(cal => {
    let n = 0;
    $$('.cal-dots', cal).forEach(g => {
      for (let i = 0; i < +g.dataset.days; i++) {
        const d = document.createElement('span');
        d.className = 'cal-dot'; d.dataset.kind = g.dataset.kind; d.style.setProperty('--n', n++); d.textContent = +g.dataset.start + i;
        g.appendChild(d);
      }
    });
    if (reduce) cal.classList.add('is-in');
    else ScrollTrigger.create({ trigger: cal, start: 'top 82%', once: true, onEnter: () => cal.classList.add('is-in') });
  });

  /* ---------- sliders: native scroll-snap + mouse drag + buttons + progress ---------- */
  $$('[data-slider]').forEach(sl => {
    const id = sl.dataset.slider, track = $('.slider-track', sl);
    const nav = $(`[data-slider-nav="${id}"]`), bar = $(`[data-slider-progress="${id}"] i`), count = $(`[data-slider-count="${id}"]`);
    const items = Array.from(track.children), real = items.filter(x => !x.classList.contains('ep--cta')).length;
    const prev = nav && $('[data-prev]', nav), next = nav && $('[data-next]', nav);
    const step = () => items[1] ? items[1].offsetLeft - items[0].offsetLeft : track.clientWidth;
    const max = () => Math.max(0, track.scrollWidth - track.clientWidth);
    const pad2 = v => String(v).padStart(2, '0');
    const update = () => {
      const m = max(), p = m ? Math.min(1, track.scrollLeft / m) : 0;
      if (bar) bar.style.transform = `scaleX(${Math.max(.06, p)})`;
      if (count) count.textContent = pad2(1 + Math.round(p * (real - 1))) + ' / ' + pad2(real);
      if (prev) { prev.disabled = track.scrollLeft < 4; next.disabled = track.scrollLeft > m - 4; }
    };
    track.addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update); update();
    const by = dir => track.scrollBy({ left: dir * step() * (innerWidth > 1100 ? 2 : 1), behavior: reduce ? 'auto' : 'smooth' });
    prev && prev.addEventListener('click', () => by(-1));
    next && next.addEventListener('click', () => by(1));

    // mouse drag with a little throw (touch uses native scrolling)
    let down = false, sx = 0, s0 = 0, moved = 0, vx = 0, lx = 0, lt = 0;
    track.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; sx = lx = e.clientX; s0 = track.scrollLeft; moved = 0; vx = 0; lt = performance.now();
      gsap.killTweensOf(track);
    });
    addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx));
      if (moved > 4) track.classList.add('is-dragging');
      track.scrollLeft = s0 - dx;
      const now = performance.now(); vx = (e.clientX - lx) / Math.max(1, now - lt); lx = e.clientX; lt = now;
    });
    const end = () => {
      if (!down) return; down = false;
      if (!track.classList.contains('is-dragging')) return;
      const s = step(), target = track.scrollLeft - vx * 280;
      const snapped = Math.max(0, Math.min(max(), Math.round(target / s) * s));
      gsap.to(track, { scrollLeft: snapped, duration: .9, ease: EASE, onComplete: () => track.classList.remove('is-dragging') });
    };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
    track.addEventListener('click', e => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
    track.addEventListener('dragstart', e => e.preventDefault());

    if (!reduce) gsap.from(items, { x: 70, opacity: 0, duration: 1.2, ease: EASE, stagger: .06, scrollTrigger: { trigger: sl, start: 'top 88%', once: true } });
  });

  /* ---------- drag hint that follows the pointer for a moment ---------- */
  if (fine && !reduce) {
    const dc = $('[data-dragcursor]');
    const x = gsap.quickTo(dc, 'x', { duration: .35, ease: 'power3' }), y = gsap.quickTo(dc, 'y', { duration: .35, ease: 'power3' });
    let hideT;
    const hide = () => gsap.to(dc, { scale: 0, duration: .35, ease: 'power2.out' });
    addEventListener('pointermove', e => { x(e.clientX + 34); y(e.clientY + 34); }, { passive: true });
    $$('[data-cursor]').forEach(el => {
      el.addEventListener('pointerenter', () => {
        if (el.dataset.hinted) return; el.dataset.hinted = '1';
        gsap.to(dc, { scale: 1, duration: .5, ease: EASE }); clearTimeout(hideT); hideT = setTimeout(hide, 2600);
      });
      el.addEventListener('pointerleave', hide);
      el.addEventListener('pointerdown', hide);
    });
  }

  /* ---------- FAQ ---------- */
  $$('[data-acc] details').forEach(d => {
    const s = $('summary', d), body = $('.acc-body', d);
    s.addEventListener('click', e => {
      if (reduce) return;
      e.preventDefault();
      if (d.open) gsap.to(body, { height: 0, duration: .55, ease: 'expo.inOut', onComplete: () => { d.open = false; body.style.height = ''; ScrollTrigger.refresh(); } });
      else { d.open = true; gsap.fromTo(body, { height: 0 }, { height: 'auto', duration: .7, ease: EASE, onComplete: () => ScrollTrigger.refresh() }); }
    });
  });

  /* ---------- sticky buy bar ---------- */
  const buybar = $('[data-buybar]');
  const bb = { pastHero: false, pricing: false, end: false };
  function syncBuybar() {
    if (!buybar) return;
    const on = bb.pastHero && !bb.pricing && !bb.end && !menuOpen;
    buybar.classList.toggle('is-on', on); buybar.setAttribute('aria-hidden', !on);
  }
  if (buybar) {
    ScrollTrigger.create({ trigger: cover || '[data-main-cta]', start: 'bottom 70%', onEnter: () => { bb.pastHero = true; syncBuybar(); }, onLeaveBack: () => { bb.pastHero = false; syncBuybar(); } });
    ScrollTrigger.create({ trigger: '#pricing', start: 'top 75%', end: 'bottom 35%', onToggle: s => { bb.pricing = s.isActive; syncBuybar(); } });
    ScrollTrigger.create({ trigger: '.final', start: 'top 55%', end: 'max', onToggle: s => { bb.end = s.isActive; syncBuybar(); } });
  }

  /* ---------- counters ---------- */
  if (!reduce) $$('[data-count]').forEach(el => {
    const end = +el.dataset.count, dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || '', o = { v: 0 };
    el.textContent = (0).toFixed(dec) + suf;
    ScrollTrigger.create({ trigger: el, start: 'top 94%', once: true, onEnter: () => gsap.to(o, { v: end, duration: 1.9, ease: 'power3.out', onUpdate: () => { el.textContent = o.v.toFixed(dec) + suf; } }) });
  });

  /* ---------- stacking cards ---------- */
  const cards = $$('.stack-card');
  cards.forEach((c, i) => {
    c.style.setProperty('--i', i);
    if (reduce || i === cards.length - 1) return;
    gsap.to(c, { scale: 1 - (cards.length - 1 - i) * .032, ease: 'none', scrollTrigger: { trigger: cards[i + 1], start: 'top 85%', endTrigger: cards[cards.length - 1], end: 'top 30%', scrub: true } });
  });

  /* ---------- film band: two lines of type cross as you scroll ---------- */
  if (!reduce) $$('[data-film-row]').forEach(row => {
    const dir = +row.dataset.filmRow, band = row.closest('.film');
    gsap.fromTo(row, { xPercent: dir < 0 ? 2 : -38 }, { xPercent: dir < 0 ? -38 : 2, ease: 'none', scrollTrigger: { trigger: band, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ---------- living map (canvas 2D) ---------- */
  const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // corner cutting: a jagged line becomes a soft curve, both ends stay where they are
  const soften = (pts, n = 2) => {
    for (let k = 0; k < n; k++) {
      const out = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
        out.push([x0 * .75 + x1 * .25, y0 * .75 + y1 * .25], [x0 * .25 + x1 * .75, y0 * .25 + y1 * .75]);
      }
      out.push(pts[pts.length - 1]); pts = out;
    }
    return pts;
  };

  class GutMap {
    constructor(canvas, o) {
      this.c = canvas; this.ctx = canvas.getContext('2d');
      this.o = Object.assign({ seed: 23, ink: '244,241,235', accent: '201,242,123', nodes: [], labelRoot: null, fill: 10, onActive: null }, o);
      this.p = 0; this.target = 0; this.active = -1; this.visible = false; this.w = 0; this.last = 0;
      this.pulses = []; this.lastPulse = 0; this.rings = []; this.lastRing = 0;
      this.ptr = { x: 0, y: 0, on: false, a: 0 };
      this.lit = this.o.nodes.map(() => ({ g: 0, d: 0 }));      // per branch: glow 0..1 and how far the light has run
      this.build(); this.resize(); this.listen();
      new ResizeObserver(() => this.resize()).observe(canvas);
      new IntersectionObserver(es => { this.visible = es[0].isIntersecting; }, { rootMargin: '120px' }).observe(canvas);
      gsap.ticker.add(t => this.tick(t));
    }
    build() {
      const r = rng(this.o.seed), P = this.paths = [];
      // root: the branch a line belongs to (-1 for the loose roots around the gut)
      const add = (pts, depth, parent, at, node, root) => { P.push({ pts, depth, parent, at, node, root, dark: r() < .2, ph: r() * 6.2832, near: 0 }); return P.length - 1; };
      const twig = (parent, at, x, y, ang, len, depth, root) => {
        const steps = 3 + (r() * 3 | 0); let pts = [[x, y]], a = ang;
        for (let i = 0; i < steps; i++) { a += (r() - .5) * .95; const l = len / steps * (.6 + r() * .8); x += Math.cos(a) * l; y += Math.sin(a) * l; pts.push([x, y]); }
        pts = soften(pts);
        const id = add(pts, depth, parent, at, -1, root);
        if (depth < 2) for (let i = 3; i < pts.length - 3; i += 4) if (r() < .45) twig(id, i, pts[i][0], pts[i][1], a + (r() < .5 ? 1 : -1) * (.5 + r() * .8), len * (.36 + r() * .3), depth + 1, root);
      };
      const branch = (ang, rad, node) => {
        const steps = 9 + (r() * 3 | 0), tx = Math.cos(ang) * rad, ty = Math.sin(ang) * rad, nx = -Math.sin(ang), ny = Math.cos(ang), pts = [[0, 0]];
        let off = 0;
        for (let i = 1; i <= steps; i++) {
          const t = i === steps ? 1 : (i + (r() - .5) * .5) / steps;
          off = off * .7 + (r() - .5) * .24 * rad;
          const env = Math.pow(Math.sin(Math.PI * t), .7);
          pts.push([tx * t + nx * off * env, ty * t + ny * off * env]);
        }
        const sp = soften(pts), id = add(sp, 0, -1, 0, node, node);
        for (let i = 7; i < sp.length - 5; i += 4) if (r() < .62) {
          const dir = Math.atan2(sp[i][1] - sp[i - 1][1], sp[i][0] - sp[i - 1][0]);
          twig(id, i, sp[i][0], sp[i][1], dir + (r() < .5 ? 1 : -1) * (.45 + r() * .75), rad * (.15 + r() * .2), 1, node);
        }
      };
      this.o.nodes.forEach((n, i) => branch(n.a * Math.PI / 180, n.r || 1, i));
      for (let i = 0; i < this.o.fill; i++) twig(-1, 0, 0, 0, r() * Math.PI * 2, .3 + r() * .34, 0, -1);
      this.mains = P.filter(p => p.node >= 0);
      this.byRoot = this.o.nodes.map((_, i) => P.filter(p => p.root === i));
    }
    resize() {
      const w = this.c.clientWidth, h = this.c.clientHeight; if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2), small = w < 620;
      this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr); this.dpr = dpr; this.w = w; this.h = h;
      this.cx = w / 2; this.cy = h / 2;
      this.rx = w / 2 - (small ? 50 : 72); this.ry = h / 2 - (small ? 30 : 34);
      let maxT = 0;
      for (const p of this.paths) {
        p.px = p.pts.map(([x, y]) => [this.cx + x * this.rx, this.cy + y * this.ry]);
        p.cum = [0];
        for (let i = 1; i < p.px.length; i++) p.cum[i] = p.cum[i - 1] + Math.hypot(p.px[i][0] - p.px[i - 1][0], p.px[i][1] - p.px[i - 1][1]);
        p.len = p.cum[p.cum.length - 1];
        p.start = p.parent < 0 ? 0 : this.paths[p.parent].start + this.paths[p.parent].cum[p.at];
        maxT = Math.max(maxT, p.start + p.len);
      }
      this.maxT = maxT;
      this.reach = this.byRoot.map(list => Math.max(...list.map(p => p.start + p.len)));
      this.placeLabels(); this.draw(performance.now() / 1000);
    }
    placeLabels() {
      const root = this.o.labelRoot; if (!root) return;
      if (!this.labels) this.labels = this.o.nodes.map((n, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'gutmap-node'; b.textContent = n.label; root.appendChild(b);
        ['pointerenter', 'click', 'focus'].forEach(ev => b.addEventListener(ev, e => { if (ev === 'pointerenter' && e.pointerType === 'touch') return; this.setActive(i, true); }));
        return b;
      });
      this.labels.forEach((b, i) => { const p = this.mains[i], e = p.px[p.px.length - 1]; b.style.left = e[0] + 'px'; b.style.top = e[1] + 'px'; });
    }
    // pointer: light the lines near it, and pick the branch under it
    listen() {
      const root = this.o.labelRoot; if (!root) return;
      const at = e => { const r = this.c.getBoundingClientRect(); this.ptr.x = e.clientX - r.left; this.ptr.y = e.clientY - r.top; };
      root.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; at(e); this.ptr.on = true; this.scan(34); }, { passive: true });
      root.addEventListener('pointerleave', () => { this.ptr.on = false; root.style.cursor = ''; });
      root.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; at(e); this.scan(46); }, { passive: true });
    }
    scan(reach) {
      const { x, y } = this.ptr, R = 150; let best = -1, bestD = 1e9;
      for (const p of this.paths) {
        let d = 1e9;
        for (let i = 0; i < p.px.length; i += 2) { const dx = p.px[i][0] - x, dy = p.px[i][1] - y, q = dx * dx + dy * dy; if (q < d) d = q; }
        d = Math.sqrt(d); p.near = Math.max(0, 1 - d / R);
        if (p.root >= 0 && d < bestD) { bestD = d; best = p.root; }
      }
      const hit = this.p > .9 && bestD < reach;
      this.o.labelRoot.style.cursor = hit ? 'pointer' : '';
      if (hit) this.setActive(best, true);
    }
    setProgress(v) { this.target = v; }
    setActive(i, user) {
      if (i === this.active) { if (user && this.o.onActive) this.o.onActive(i, true, true); return; }
      this.active = i;
      if (this.labels) this.labels.forEach((b, k) => b.classList.toggle('is-active', k === i));
      if (this.o.onActive) this.o.onActive(i, !!user, false);
    }
    pointAt(p, dist) {
      const c = p.cum; let i = 1; while (i < c.length - 1 && c[i] < dist) i++;
      const k = Math.min(1, Math.max(0, (dist - c[i - 1]) / ((c[i] - c[i - 1]) || 1)));
      return [p.px[i - 1][0] + (p.px[i][0] - p.px[i - 1][0]) * k, p.px[i - 1][1] + (p.px[i][1] - p.px[i - 1][1]) * k];
    }
    trace(p, vis) {
      const ctx = this.ctx; ctx.beginPath(); ctx.moveTo(p.px[0][0], p.px[0][1]);
      for (let i = 1; i < p.px.length; i++) {
        if (p.cum[i] <= vis) ctx.lineTo(p.px[i][0], p.px[i][1]);
        else { const q = this.pointAt(p, vis); ctx.lineTo(q[0], q[1]); break; }
      }
    }
    tick(t) {
      if (!this.visible || !this.w) { this.last = t; return; }
      // easing by elapsed time, so a slow device ends up in the same place as a fast one
      const dt = Math.min(.25, Math.max(0, t - this.last)), k = r => 1 - Math.exp(-r * dt); this.last = t;
      const d = this.target - this.p; this.p = Math.abs(d) > .0005 ? this.p + d * k(6.5) : this.target;
      this.ptr.a += ((this.ptr.on ? 1 : 0) - this.ptr.a) * k(8);
      this.lit.forEach((L, i) => {
        if (i === this.active) { L.g += (1 - L.g) * k(9); L.d = Math.min(this.reach[i], L.d + this.reach[i] * dt / .95); }
        else { L.g += (0 - L.g) * k(6.5); if (L.g < .012) { L.g = 0; L.d = 0; } }
        if (reduce) { L.g = i === this.active ? 1 : 0; L.d = this.reach[i]; }
      });
      this.draw(t);
    }
    draw(t) {
      const { ctx, dpr, o } = this, reach = this.p * this.maxT * 1.03, TAU = 6.2832;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, this.w, this.h); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const any = this.lit.reduce((m, L) => Math.max(m, L.g), 0), pa = this.ptr.a;
      // a soft light under the pointer
      if (pa > .01) {
        const R = 170, g = ctx.createRadialGradient(this.ptr.x, this.ptr.y, 0, this.ptr.x, this.ptr.y, R);
        g.addColorStop(0, `rgba(${o.accent},${.13 * pa})`); g.addColorStop(1, `rgba(${o.accent},0)`);
        ctx.fillStyle = g; ctx.fillRect(this.ptr.x - R, this.ptr.y - R, R * 2, R * 2);
      }
      // 1. every line, quiet. Lines near the pointer wake up, lines of other branches step back.
      for (const p of this.paths) {
        const vis = Math.min(p.len, reach - p.start); if (vis <= 0) continue;
        const mine = p.root >= 0 ? this.lit[p.root].g : 0, back = 1 - .5 * any * (1 - mine);
        let a = (p.depth === 0 ? (p.node >= 0 ? .82 : .46) : p.depth === 1 ? .44 : .3) * (p.dark ? 1.4 : 1) * back;
        if (pa > .01) a *= 1 + 1.6 * pa * p.near;
        ctx.lineWidth = p.depth === 0 ? (p.node >= 0 ? 1.35 : 1.1) : .85; ctx.strokeStyle = `rgba(${o.ink},${Math.min(1, a)})`;
        this.trace(p, vis); ctx.stroke();
        if (vis >= p.len && p.node < 0) {
          const e = p.px[p.px.length - 1], tw = reduce ? .6 : .46 + .24 * Math.sin(t * 1.3 + p.ph);
          ctx.fillStyle = `rgba(${o.ink},${tw * back})`; ctx.beginPath(); ctx.arc(e[0], e[1], 1.4, 0, TAU); ctx.fill();
        }
      }
      // 2. the chosen branch fills with light from the gut outward, its small roots follow
      for (let i = 0; i < this.lit.length; i++) {
        const L = this.lit[i]; if (L.g < .01) continue;
        const front = Math.min(reach, L.d);
        for (const p of this.byRoot[i]) {
          const vis = Math.min(p.len, front - p.start); if (vis <= 0) continue;
          const main = p.node >= 0;
          if (main) { ctx.lineWidth = 7; ctx.strokeStyle = `rgba(${o.accent},${.13 * L.g})`; this.trace(p, vis); ctx.stroke(); }
          ctx.lineWidth = main ? 2.1 : 1.2; ctx.strokeStyle = `rgba(${o.accent},${(main ? 1 : .82) * L.g})`;
          this.trace(p, vis); ctx.stroke();
          if (!main && vis >= p.len) { const e = p.px[p.px.length - 1]; ctx.fillStyle = `rgba(${o.accent},${L.g})`; ctx.beginPath(); ctx.arc(e[0], e[1], 1.9, 0, TAU); ctx.fill(); }
        }
        const m = this.mains[i], tip = Math.min(m.len, front);
        if (tip > 0 && tip < m.len) { const q = this.pointAt(m, tip); ctx.fillStyle = `rgba(${o.accent},${L.g})`; ctx.beginPath(); ctx.arc(q[0], q[1], 3.2, 0, TAU); ctx.fill(); }
      }
      if (this.labels) for (const p of this.mains) this.labels[p.node].classList.toggle('is-in', reach >= p.start + p.len - 1);
      // 3. the gut: a steady centre, slow rings leaving it
      const k = Math.min(1, this.p * 5), beat = (Math.sin(t * 2) + 1) / 2;
      if (!reduce && this.p > .15) {
        if (t - this.lastRing > 2.1) { this.lastRing = t; this.rings.push(t); }
        this.rings = this.rings.filter(t0 => t - t0 < 3.4);
        for (const t0 of this.rings) { const q = (t - t0) / 3.4; ctx.strokeStyle = `rgba(${o.accent},${.3 * (1 - q) * k})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(this.cx, this.cy, 9 + q * 62, 0, TAU); ctx.stroke(); }
      }
      ctx.fillStyle = `rgba(${o.accent},${.17 * k})`; ctx.beginPath(); ctx.arc(this.cx, this.cy, 12 + beat * 5, 0, TAU); ctx.fill();
      ctx.fillStyle = `rgba(${o.accent},${Math.min(1, k + .3)})`; ctx.beginPath(); ctx.arc(this.cx, this.cy, 5, 0, TAU); ctx.fill();
      // 4. signals travelling along the lines, most of them outward
      if (!reduce && this.p > .97) {
        if (t - this.lastPulse > .28) {
          this.lastPulse = t;
          const act = this.active >= 0 ? this.mains[this.active] : null, pick = Math.random();
          const p = act && pick < .42 ? act : pick < .78 ? this.mains[Math.random() * this.mains.length | 0] : this.paths[Math.random() * this.paths.length | 0];
          this.pulses.push({ p, t0: t, dur: Math.max(.8, p.len / 210) + Math.random() * .7, back: Math.random() < .2 });
        }
        this.pulses = this.pulses.filter(u => t - u.t0 < u.dur);
        for (const u of this.pulses) {
          const kk = (t - u.t0) / u.dur, e = kk * kk * (3 - 2 * kk), d = (u.back ? 1 - e : e) * u.p.len;
          const q = this.pointAt(u.p, d), q2 = this.pointAt(u.p, Math.max(0, Math.min(u.p.len, d + (u.back ? 26 : -26)))), fade = Math.sin(Math.PI * kk);
          const g = ctx.createLinearGradient(q2[0], q2[1], q[0], q[1]); g.addColorStop(0, `rgba(${o.accent},0)`); g.addColorStop(1, `rgba(${o.accent},${.95 * fade})`);
          ctx.strokeStyle = g; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(q2[0], q2[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
          ctx.fillStyle = `rgba(${o.accent},${.2 * fade})`; ctx.beginPath(); ctx.arc(q[0], q[1], 6, 0, TAU); ctx.fill();
          ctx.fillStyle = `rgba(${o.accent},${fade})`; ctx.beginPath(); ctx.arc(q[0], q[1], 2.1, 0, TAU); ctx.fill();
        }
      }
    }
  }

  // The rows beside the map are the content. The map reads its branches from them.
  const mapRoot = $('[data-gutmap]');
  if (mapRoot) {
    const stage = mapRoot.closest('[data-map-stage]') || mapRoot.parentElement;
    const rows = $$('[data-map-row]', stage);
    const NODES = rows.map(r => ({ label: $('b', r).textContent, a: +r.dataset.a, r: +r.dataset.r || 1, fact: $('[data-fact]', r).textContent }));
    const fact = $('[data-map-fact]'), fb = $('b', fact), fs = $('span', fact);
    const DUR = 4200, HOLD = 7000;
    let timer = null, resumeT = null, cur = 0, started = false, inside = false;
    const restartBar = i => { const bar = $('.map-row-bar', rows[i]); if (bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; } };
    const show = (i, held) => {
      cur = i;
      rows.forEach((r, k) => { r.classList.toggle('is-active', k === i); r.classList.toggle('is-held', k === i && (held || reduce)); r.setAttribute('aria-pressed', k === i); });
      restartBar(i);
      if (reduce) { fb.textContent = NODES[i].label; fs.textContent = NODES[i].fact; return; }
      gsap.to([fb, fs], { opacity: 0, duration: .18, overwrite: true, onComplete: () => { fb.textContent = NODES[i].label; fs.textContent = NODES[i].fact; gsap.to([fb, fs], { opacity: 1, duration: .45 }); } });
    };
    const next = () => map.setActive((cur + 1) % NODES.length);
    const run = () => { clearInterval(timer); timer = setInterval(next, DUR); };
    // the tour pauses while someone explores, and picks up again after they leave
    const resumeIn = ms => { clearTimeout(resumeT); resumeT = setTimeout(() => { if (inside || !started || reduce) return; rows[cur].classList.remove('is-held'); restartBar(cur); run(); }, ms); };
    const hold = () => { clearInterval(timer); timer = null; if (!inside) resumeIn(HOLD); };
    const map = new GutMap($('canvas', mapRoot), {
      nodes: NODES, labelRoot: mapRoot, ink: cssVar('--bone-rgb') || '244,241,235', accent: cssVar('--lime-rgb') || '201,242,123',
      onActive: (i, user, same) => { if (same) rows[i].classList.add('is-held'); else show(i, user); if (user) hold(); }
    });
    rows.forEach((r, i) => ['pointerenter', 'click', 'focus'].forEach(ev => r.addEventListener(ev, e => { if (ev === 'pointerenter' && e.pointerType === 'touch') return; map.setActive(i, true); })));
    stage.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') inside = true; });
    stage.addEventListener('pointerleave', () => { inside = false; if (started && !timer) resumeIn(2600); });
    addEventListener('mc:palette', () => { map.o.ink = cssVar('--bone-rgb') || map.o.ink; map.o.accent = cssVar('--lime-rgb') || map.o.accent; map.draw(performance.now() / 1000); });
    const begin = () => { if (started) return; started = true; if (map.active < 0) map.setActive(0); if (!inside) run(); };
    if (reduce) { map.p = map.target = 1; started = true; map.setActive(0); map.resize(); }
    else {
      // The lines wait until the map is well inside the screen, then grow on their own.
      // They used to follow the scroll, so they were half drawn before anyone was looking.
      const grow = { v: 0 };
      ScrollTrigger.create({
        trigger: mapRoot, start: () => innerWidth < 900 ? 'top 62%' : 'top 52%', once: true,
        onEnter: () => gsap.to(grow, { v: 1, duration: 2.6, ease: 'power2.inOut', onUpdate: () => map.setProgress(grow.v), onComplete: begin })
      });
    }
  }

  /* ---------- palette switcher (pitch tool, remove before go-live) ---------- */
  const PALETTES = ['forest', 'olive', 'clay', 'mulberry', 'ocean', 'noir'];
  const paletteUI = $('[data-palette-ui]');
  const applyPalette = (p, animate) => {
    if (!PALETTES.includes(p)) p = 'forest';
    if (animate) { html.classList.add('palette-switching'); clearTimeout(applyPalette.t); applyPalette.t = setTimeout(() => html.classList.remove('palette-switching'), 850); }
    if (p === 'forest') html.removeAttribute('data-palette'); else html.setAttribute('data-palette', p);
    // the course cover has one file per palette
    $$('img[data-poster]').forEach(img => {
      const cur = img.getAttribute('src'), nxt = cur.replace(/(poster-(?:wide|card|tall))(?:-[a-z]+)?(\.jpg)/, (m, a, b) => a + (p === 'forest' ? '' : '-' + p) + b);
      if (nxt !== cur) img.setAttribute('src', nxt);
    });
    $$('[data-palette-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.paletteSet === p));
    dispatchEvent(new CustomEvent('mc:palette', { detail: p }));
  };
  if (paletteUI) {
    const pbtn = $('[data-palette-toggle]', paletteUI);
    const setOpen = o => { paletteUI.classList.toggle('is-open', o); pbtn.setAttribute('aria-expanded', o); };
    pbtn.addEventListener('click', e => { e.stopPropagation(); paletteUI.classList.remove('is-hinting'); setOpen(!paletteUI.classList.contains('is-open')); });
    // a short one-time pointer to the button, so a first-time visitor finds it
    try {
      if (!sessionStorage.getItem('mc-palette-hint')) {
        setTimeout(() => { paletteUI.classList.add('is-hinting'); sessionStorage.setItem('mc-palette-hint', '1'); }, 3800);
        setTimeout(() => paletteUI.classList.remove('is-hinting'), 10500);
      }
    } catch (e) {}
    document.addEventListener('click', e => { if (!paletteUI.contains(e.target)) setOpen(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
    $$('[data-palette-set]', paletteUI).forEach(b => b.addEventListener('click', () => {
      const p = b.dataset.paletteSet; applyPalette(p, true);
      try {
        localStorage.setItem('mc-palette', p);
        const u = new URL(location.href); p === 'forest' ? u.searchParams.delete('palette') : u.searchParams.set('palette', p); history.replaceState(null, '', u);
      } catch (e) {}
    }));
  }
  applyPalette(html.getAttribute('data-palette') || 'forest', false);

  /* ---------- text + reveal motion (after fonts are in) ---------- */
  const fontsReady = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1800))]);
  fontsReady.then(() => {
    fitCover();
    if (reduce) { ScrollTrigger.refresh(); return; }

    // cover entrance
    if (cover) {
      const title = $('[data-cover-title]', cover);
      const split = SplitText.create(title, { type: 'lines', mask: 'lines', linesClass: 'ln' });
      gsap.set(title, { visibility: 'visible' });
      gsap.timeline({ defaults: { ease: EASE }, onComplete: () => split.revert() })
        .from('.cover-plate', { scale: 1.16, duration: 2.6, ease: 'power3.out' }, 0)
        .fromTo($$(':scope > span', word), { yPercent: 112, y: 0 }, { yPercent: 0, duration: 1.5, stagger: .12 }, .1)
        .fromTo(mary, { opacity: 0, yPercent: 5 }, { opacity: 1, yPercent: 0, duration: 1.7 }, .3)
        .from(split.lines, { yPercent: 110, duration: 1.2, stagger: .09 }, .85)
        .fromTo($$('[data-cover-item]', cover), { y: 16 }, { opacity: 1, y: 0, duration: 1.1, stagger: .08 }, .95);
    }

    // offer: cards float in beside the portrait
    const hv = $('[data-hero-visual]');
    if (hv) {
      const floats = $$('[data-float]', hv);
      gsap.timeline({ defaults: { ease: EASE }, scrollTrigger: { trigger: hv, start: 'top 72%', once: true } })
        .fromTo(floats, { y: 26, scale: .94 }, { opacity: 1, y: 0, scale: 1, duration: 1, stagger: .16 }, .5)
        .to('.ring circle:last-child', { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut' }, .8)
        .add(() => floats.forEach((f, i) => gsap.to(f, { y: i ? 7 : -7, duration: 3 + i * .6, ease: 'sine.inOut', yoyo: true, repeat: -1 })));
    }

    // headings: masked line reveal
    $$('[data-split]').forEach(el => {
      SplitText.create(el, {
        type: 'lines', mask: 'lines', linesClass: 'ln', autoSplit: true,
        onSplit(self) {
          gsap.set(el, { visibility: 'visible' });
          if (el._seen) return;
          return gsap.from(self.lines, { yPercent: 110, duration: 1.25, ease: EASE, stagger: .09, scrollTrigger: { trigger: el, start: 'top 90%', once: true, onEnter: () => { el._seen = true; } } });
        }
      });
    });

    // simple reveals
    $$('[data-reveal]').forEach(el => {
      const st = { trigger: el, start: 'top 90%', once: true };
      if (el.dataset.reveal === 'clip') {
        gsap.to(el, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut', scrollTrigger: st });
        const m = $(':scope > img, :scope > video', el); if (m) gsap.from(m, { scale: 1.14, duration: 2, ease: EASE, scrollTrigger: st });
      } else gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: EASE, scrollTrigger: st });
    });
    $$('[data-reveal-stagger]').forEach(el => gsap.to(el.children, { opacity: 1, y: 0, duration: 1, ease: EASE, stagger: .055, scrollTrigger: { trigger: el, start: 'top 88%', once: true } }));

    // devices drift apart a little on scroll
    $$('[data-device]').forEach((d, i) => gsap.fromTo(d, { yPercent: i ? 9 : 0 }, { yPercent: i ? -9 : -2, ease: 'none', scrollTrigger: { trigger: d.closest('.inc-visual'), start: 'top bottom', end: 'bottom top', scrub: true } }));

    // statements: words fill in as you scroll
    $$('[data-fill]').forEach(el => {
      const s = SplitText.create(el, { type: 'words', wordsClass: 'w' });
      gsap.fromTo(s.words, { opacity: .13 }, { opacity: 1, stagger: .06, ease: 'none', scrollTrigger: { trigger: el, start: 'top 84%', end: 'bottom 52%', scrub: true } });
      const pills = $$('.pill', el);
      if (pills.length) gsap.from(pills, { scaleX: 0, opacity: 0, duration: 1, ease: EASE, stagger: .15, scrollTrigger: { trigger: el, start: 'top 70%', once: true } });
    });

    // image parallax
    $$('[data-parallax]').forEach(img => gsap.fromTo(img, { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));

    ScrollTrigger.refresh();
  });
  addEventListener('load', () => { fitCover(); ScrollTrigger.refresh(); });
})();
