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

  // The header is clear over the cover photo and turns solid once the cover is gone.
  const syncHeader = (y, dir) => {
    const ch = cover ? cover.offsetHeight : 0, hh = header.offsetHeight;
    header.classList.toggle('is-over', y < ch - hh);
    header.classList.toggle('is-top', y < ch * .3);
    header.classList.toggle('is-scrolled', y > ch - hh + 4);
    header.classList.toggle('is-hidden', !menuOpen && dir === 1 && y > ch + 600);
  };
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => syncHeader(s.scroll(), s.direction) });
  syncHeader(window.scrollY, 0);

  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (a.dataset.variant) return;            // handled below
    e.preventDefault();
    if (id.length < 2) return;
    const el = id === '#top' ? 0 : $(id);
    if (el === null) return;
    if (menuOpen) setMenu(false);
    goTo(el);
  }));

  // Buy buttons are placeholders in this preview.
  const toast = document.createElement('div'); toast.className = 'toast'; toast.setAttribute('role', 'status'); document.body.appendChild(toast);
  let toastT;
  $$('a[data-variant]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    toast.textContent = 'Preview only. On the live store this opens checkout.';
    toast.classList.add('is-on'); clearTimeout(toastT);
    toastT = setTimeout(() => toast.classList.remove('is-on'), 2800);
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
    // Her hair starts part-way up the letters, so the name reads behind her.
    const overlap = stacked ? size * .2 : size * .34;
    cover.style.setProperty('--mary-top', Math.round(word.offsetTop + word.offsetHeight - overlap) + 'px');
  };
  if (cover) {
    fitCover();
    addEventListener('resize', fitCover);
    gsap.set(mary, { xPercent: -50, x: 0 });

    // The still photo comes first. A slow loop of the same shot fades in over it, so she smiles and blinks.
    const live = $('video[data-live]', mary);
    if (live && !reduce) {
      live.addEventListener('playing', () => mary.classList.add('is-live'), { once: true });
      const start = () => { live.src = live.dataset.src; live.play().catch(() => {}); };
      addEventListener('load', () => setTimeout(start, 1600), { once: true });
      if (document.readyState === 'complete') setTimeout(start, 1600);
      new IntersectionObserver(es => { if (!live.src) return; es[0].isIntersecting ? live.play().catch(() => {}) : live.pause(); }).observe(cover);
    }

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

  class GutMap {
    constructor(canvas, o) {
      this.c = canvas; this.ctx = canvas.getContext('2d');
      this.o = Object.assign({ seed: 23, ink: '15,15,15', accent: '47,107,72', nodes: [], labelRoot: null, alpha: 1, pulses: true, fill: 8, padX: null, padY: null, onActive: null }, o);
      this.p = 0; this.target = 0; this.active = -1; this.visible = false; this.pulses = []; this.lastPulse = 0; this.w = 0;
      this.build(); this.resize();
      new ResizeObserver(() => this.resize()).observe(canvas);
      new IntersectionObserver(es => { this.visible = es[0].isIntersecting; }, { rootMargin: '120px' }).observe(canvas);
      gsap.ticker.add(t => this.tick(t));
    }
    build() {
      const r = rng(this.o.seed), P = this.paths = [];
      const add = (pts, depth, parent, at, node) => { P.push({ pts, depth, parent, at, node, dark: r() < .2 }); return P.length - 1; };
      const twig = (parent, at, x, y, ang, len, depth) => {
        const steps = 3 + (r() * 3 | 0), pts = [[x, y]]; let a = ang;
        for (let i = 0; i < steps; i++) { a += (r() - .5) * .95; const l = len / steps * (.6 + r() * .8); x += Math.cos(a) * l; y += Math.sin(a) * l; pts.push([x, y]); }
        const id = add(pts, depth, parent, at, -1);
        if (depth < 2) for (let i = 1; i < pts.length - 1; i++) if (r() < .45) twig(id, i, pts[i][0], pts[i][1], a + (r() < .5 ? 1 : -1) * (.5 + r() * .8), len * (.36 + r() * .3), depth + 1);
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
        const id = add(pts, 0, -1, 0, node);
        for (let i = 2; i < pts.length - 1; i++) if (r() < .62) {
          const dir = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]);
          twig(id, i, pts[i][0], pts[i][1], dir + (r() < .5 ? 1 : -1) * (.45 + r() * .75), rad * (.15 + r() * .2), 1);
        }
      };
      this.o.nodes.forEach((n, i) => branch(n.a * Math.PI / 180, n.r || 1, i));
      for (let i = 0; i < this.o.fill; i++) twig(-1, 0, 0, 0, r() * Math.PI * 2, .3 + r() * .34, 0);
    }
    resize() {
      const w = this.c.clientWidth, h = this.c.clientHeight; if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2), small = w < 620;
      this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr); this.dpr = dpr; this.w = w; this.h = h;
      this.cx = w / 2; this.cy = h / 2;
      this.rx = w / 2 - (this.o.padX ?? (small ? 44 : 130)); this.ry = h / 2 - (this.o.padY ?? (small ? 46 : 42));
      let maxT = 0;
      for (const p of this.paths) {
        p.px = p.pts.map(([x, y]) => [this.cx + x * this.rx, this.cy + y * this.ry]);
        p.cum = [0];
        for (let i = 1; i < p.px.length; i++) p.cum[i] = p.cum[i - 1] + Math.hypot(p.px[i][0] - p.px[i - 1][0], p.px[i][1] - p.px[i - 1][1]);
        p.len = p.cum[p.cum.length - 1];
        p.start = p.parent < 0 ? 0 : this.paths[p.parent].start + this.paths[p.parent].cum[p.at];
        maxT = Math.max(maxT, p.start + p.len);
      }
      this.maxT = maxT; this.mains = this.paths.filter(p => p.node >= 0);
      this.placeLabels(small); this.draw(performance.now() / 1000);
    }
    placeLabels(small) {
      const root = this.o.labelRoot; if (!root) return;
      if (!this.labels) this.labels = this.o.nodes.map((n, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'gutmap-node';
        b.innerHTML = '<i></i><span></span>'; b.lastChild.textContent = n.label; root.appendChild(b);
        ['pointerenter', 'click', 'focus'].forEach(ev => b.addEventListener(ev, () => this.setActive(i, true)));
        return b;
      });
      this.labels.forEach((b, i) => {
        const p = this.mains[i], e = p.px[p.px.length - 1], a = this.o.nodes[i].a * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
        b.dataset.side = small ? (sn < .2 ? 'top' : 'bottom') : Math.abs(cs) > .5 ? (cs > 0 ? 'right' : 'left') : (sn < 0 ? 'top' : 'bottom');
        b.style.left = e[0] + 'px'; b.style.top = e[1] + 'px';
      });
    }
    setProgress(v) { this.target = v; }
    setActive(i, user) {
      if (i === this.active) return; this.active = i;
      if (this.labels) this.labels.forEach((b, k) => b.classList.toggle('is-active', k === i));
      if (this.o.onActive) this.o.onActive(i, !!user);
    }
    pointAt(p, dist) {
      const c = p.cum; let i = 1; while (i < c.length - 1 && c[i] < dist) i++;
      const k = Math.min(1, Math.max(0, (dist - c[i - 1]) / ((c[i] - c[i - 1]) || 1)));
      return [p.px[i - 1][0] + (p.px[i][0] - p.px[i - 1][0]) * k, p.px[i - 1][1] + (p.px[i][1] - p.px[i - 1][1]) * k];
    }
    tick(t) {
      if (!this.visible || !this.w) return;
      const d = this.target - this.p; this.p = Math.abs(d) > .0005 ? this.p + d * .1 : this.target;
      this.draw(t);
    }
    draw(t) {
      const { ctx, dpr, o } = this, A = o.alpha, reach = this.p * this.maxT * 1.03;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, this.w, this.h); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const p of this.paths) {
        const vis = Math.min(p.len, reach - p.start); if (vis <= 0) continue;
        const on = p.node >= 0 && p.node === this.active;
        const a = Math.min(1, (p.depth === 0 ? (p.node >= 0 ? .5 : .3) : p.depth === 1 ? .27 : .18) * (p.dark ? 1.6 : 1)) * A;
        ctx.lineWidth = on ? 1.4 : p.depth === 0 ? 1 : .8;
        ctx.strokeStyle = on ? `rgba(${o.accent},${.95 * A})` : `rgba(${o.ink},${a})`;
        ctx.beginPath(); ctx.moveTo(p.px[0][0], p.px[0][1]);
        for (let i = 1; i < p.px.length; i++) {
          if (p.cum[i] <= vis) ctx.lineTo(p.px[i][0], p.px[i][1]);
          else { const q = this.pointAt(p, vis); ctx.lineTo(q[0], q[1]); break; }
        }
        ctx.stroke();
        if (vis >= p.len && p.node < 0) { const e = p.px[p.px.length - 1]; ctx.fillStyle = `rgba(${o.ink},${.42 * A})`; ctx.beginPath(); ctx.arc(e[0], e[1], 1.3, 0, 6.2832); ctx.fill(); }
      }
      if (this.labels) for (const p of this.mains) this.labels[p.node].classList.toggle('is-in', reach >= p.start + p.len - 1);
      // core
      const beat = (Math.sin(t * 2) + 1) / 2, k = Math.min(1, this.p * 5);
      ctx.fillStyle = `rgba(${o.accent},${.15 * A * k})`; ctx.beginPath(); ctx.arc(this.cx, this.cy, 11 + beat * 5, 0, 6.2832); ctx.fill();
      ctx.fillStyle = `rgba(${o.accent},${A * Math.min(1, k + .3)})`; ctx.beginPath(); ctx.arc(this.cx, this.cy, 4.5, 0, 6.2832); ctx.fill();
      // signals travelling from the gut outward
      if (o.pulses && !reduce && this.p > .97) {
        if (t - this.lastPulse > .6) {
          this.lastPulse = t;
          const act = this.active >= 0 && Math.random() < .55 ? this.mains[this.active] : this.mains[Math.random() * this.mains.length | 0];
          this.pulses.push({ p: act, t0: t, dur: 1.5 + Math.random() });
        }
        this.pulses = this.pulses.filter(u => t - u.t0 < u.dur);
        for (const u of this.pulses) {
          const kk = (t - u.t0) / u.dur, e = kk * kk * (3 - 2 * kk), d = e * u.p.len, q = this.pointAt(u.p, d), q2 = this.pointAt(u.p, Math.max(0, d - 24));
          const fade = Math.sin(Math.PI * kk);
          const g = ctx.createLinearGradient(q2[0], q2[1], q[0], q[1]); g.addColorStop(0, `rgba(${o.accent},0)`); g.addColorStop(1, `rgba(${o.accent},${.9 * A * fade})`);
          ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(q2[0], q2[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
          ctx.fillStyle = `rgba(${o.accent},${A * fade})`; ctx.beginPath(); ctx.arc(q[0], q[1], 2, 0, 6.2832); ctx.fill();
        }
      }
    }
  }

  const NODES = [
    { label: 'Focus', a: -90, r: .9, fact: 'Your gut and brain talk all day through the vagus nerve.' },
    { label: 'Energy', a: -38, r: 1, fact: 'Your gut decides how well you turn food into fuel.' },
    { label: 'Sleep', a: 8, r: .92, fact: 'A calm gut helps your body shift into deep, restoring sleep.' },
    { label: 'Skin', a: 52, r: 1, fact: 'Inflammation in the gut often shows up on the skin.' },
    { label: 'Hormones', a: 98, r: .88, fact: 'Gut bacteria help keep your hormones in balance.' },
    { label: 'Cravings', a: 140, r: 1, fact: 'Your microbes send signals that shape what you crave.' },
    { label: 'Immunity', a: 186, r: .92, fact: 'Around 70% of your immune system lives in your gut.' },
    { label: 'Mood', a: 226, r: 1, fact: 'Most of your serotonin, the feel-good messenger, is made in your gut.' }
  ];
  const mapRoot = $('[data-gutmap]');
  if (mapRoot) {
    const fact = $('[data-map-fact]'), fb = $('b', fact), fs = $('span', fact);
    let timer = null, cur = -1;
    const show = i => {
      cur = i;
      if (reduce) { fb.textContent = NODES[i].label; fs.textContent = NODES[i].fact; return; }
      gsap.to([fb, fs], { opacity: 0, duration: .18, overwrite: true, onComplete: () => { fb.textContent = NODES[i].label; fs.textContent = NODES[i].fact; gsap.to([fb, fs], { opacity: 1, duration: .45 }); } });
    };
    const map = new GutMap($('canvas', mapRoot), {
      nodes: NODES, labelRoot: mapRoot, ink: cssVar('--ink-rgb') || '15,15,15', accent: cssVar('--leaf-rgb') || '47,107,72',
      onActive: (i, user) => { show(i); if (user && timer) { clearInterval(timer); timer = setInterval(next, 5200); } }
    });
    addEventListener('mc:palette', () => { map.o.ink = cssVar('--ink-rgb') || map.o.ink; map.o.accent = cssVar('--leaf-rgb') || map.o.accent; map.draw(performance.now() / 1000); });
    const next = () => map.setActive((cur + 1) % NODES.length);
    const startCycle = () => { if (timer) return; map.setActive(7); timer = setInterval(next, 3400); };
    if (reduce) { map.p = map.target = 1; map.active = 7; map.resize(); map.labels.forEach((b, k) => b.classList.toggle('is-active', k === 7)); }
    else ScrollTrigger.create({ trigger: mapRoot, start: 'top 82%', end: 'center 52%', scrub: true, onUpdate: s => { map.setProgress(s.progress); if (s.progress > .985) startCycle(); } });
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
