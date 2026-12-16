/* ============================================================
   effects.js — Inspira-style light effects, GSAP text
   choreography, liquid cursor reveals. Vanilla, no build step.
   Reduced motion is handled by CSS static fallbacks + early exit.
   ============================================================ */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var body = doc.body;
  var $ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var G = window.gsap || null;
  var ST = window.ScrollTrigger || null;

  if (reduce) return;

  if (G && ST) {
    try { G.registerPlugin(ST); } catch (e) { /* already registered */ }
  }

  /* ============================================================
     A. GSAP text choreography
     ============================================================ */
  function detachReveal(el) {
    if (el.hasAttribute('data-reveal')) {
      el.removeAttribute('data-reveal');
      el.classList.remove('is-in');
      el.style.removeProperty('--d');
    }
  }

  function splitWords(el, plain) {
    var out = [];
    var walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var textNodes = [];
    while (walker.nextNode()) {
      var cur = walker.currentNode;
      if (cur.nodeValue && /\S/.test(cur.nodeValue)) textNodes.push(cur);
    }
    textNodes.forEach(function (node) {
      var parts = node.nodeValue.split(/(\s+)/);
      var frag = doc.createDocumentFragment();
      parts.forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          frag.appendChild(doc.createTextNode(' '));
          return;
        }
        var w = doc.createElement('span');
        w.className = plain ? 'tg-word' : 'tm-word';
        var inner = doc.createElement('span');
        if (!plain) inner.className = 'tm-word-i';
        inner.textContent = part;
        w.appendChild(inner);
        frag.appendChild(w);
        out.push(plain ? w : inner);
      });
      node.parentNode.replaceChild(frag, node);
    });
    return out;
  }

  function splitChars(el) {
    var out = [];
    var walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var textNodes = [];
    while (walker.nextNode()) {
      var cur = walker.currentNode;
      var parent = cur.parentNode;
      if (parent && parent.closest && parent.closest('sup')) continue;
      if (cur.nodeValue && /\S/.test(cur.nodeValue)) textNodes.push(cur);
    }
    textNodes.forEach(function (node) {
      var frag = doc.createDocumentFragment();
      Array.prototype.forEach.call(node.nodeValue, function (ch) {
        if (/\s/.test(ch)) { frag.appendChild(doc.createTextNode(ch)); return; }
        var sp = doc.createElement('span');
        sp.className = 'tm-char';
        sp.textContent = ch;
        frag.appendChild(sp);
        out.push(sp);
      });
      node.parentNode.replaceChild(frag, node);
    });
    return out;
  }

  (function initTextMotion() {
    if (!G) return;

    /* ---- Hero name + lead: play once the loader hands over ---- */
    var nameEl = $('#heroTitle');
    var chars = [];
    var sup = null;
    var heroLead = $('.hero__lead');
    var leadWords = [];
    var heroPlayed = false;

    if (nameEl) {
      root.classList.add('has-text-motion');
      chars = splitChars(nameEl);
      sup = nameEl.querySelector('sup');
      G.set(chars, {
        yPercent: 128, rotateX: -52, opacity: 0,
        transformPerspective: 900, transformOrigin: '50% 100%'
      });
      if (sup) G.set(sup, { opacity: 0, scale: 0.3, transformOrigin: '50% 60%' });
    }
    if (heroLead) {
      leadWords = splitWords(heroLead, true);
      G.set(leadWords, { opacity: 0, y: 14 });
    }

    function playHero() {
      if (heroPlayed) return;
      heroPlayed = true;
      var tl = G.timeline({ delay: 0.1 });
      if (chars.length) {
        tl.to(chars, {
          yPercent: 0, rotateX: 0, opacity: 1,
          duration: 1.08, ease: 'power4.out', stagger: 0.055
        }, 0);
        if (sup) tl.to(sup, { opacity: 1, scale: 1, duration: 0.55, ease: 'back.out(2.4)' }, 0.66);
      }
      if (leadWords.length) {
        tl.to(leadWords, {
          opacity: 1, y: 0, duration: 0.62, ease: 'power2.out', stagger: 0.024
        }, chars.length ? 0.36 : 0);
      }
    }

    if (body.classList.contains('is-ready')) {
      playHero();
    } else {
      var mo = new MutationObserver(function () {
        if (body.classList.contains('is-ready')) { mo.disconnect(); playHero(); }
      });
      mo.observe(body, { attributes: true, attributeFilter: ['class'] });
      window.setTimeout(function () {
        if (!heroPlayed) { try { mo.disconnect(); } catch (e) {} playHero(); }
      }, 3400);
    }

    /* ---- Display headings: masked word rise on scroll ---- */
    var headingSel = [
      '.work__title',
      '.flagship--hg .flagship__title',
      '.flagship--us .flagship__title',
      '.flagship__sub',
      '.arch__title',
      '#servicesTitle',
      '#aboutTitle',
      '#contactTitle',
      '.us-panel__title'
    ];
    var seen = [];
    headingSel.forEach(function (sel) {
      $$(sel).forEach(function (el) {
        if (el.closest('.case')) return;
        if (seen.indexOf(el) === -1) seen.push(el);
      });
    });
    seen.forEach(function (el) {
      detachReveal(el);
      var ws = splitWords(el, false);
      if (!ws.length) return;
      G.set(ws, { yPercent: 122, opacity: 0, rotate: 1.5 });
      G.to(ws, {
        yPercent: 0, opacity: 1, rotate: 0,
        duration: 0.95, ease: 'power4.out', stagger: 0.045,
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      });
    });

    /* ---- Body copy: "text generate" word-by-word fade on scroll ---- */
    var genSel = [
      '.work__note', '.arch__head p', '.flagship__desc',
      '.about__copy .lead', '.contact__side > p', '.manifesto__foot > p'
    ];
    genSel.forEach(function (sel) {
      $$(sel).forEach(function (el) {
        if (el.closest('.case')) return;
        var ws = splitWords(el, true);
        if (!ws.length) return;
        G.set(ws, { opacity: 0.12, y: 8 });
        G.to(ws, {
          opacity: 1, y: 0, duration: 0.5, ease: 'power2.out', stagger: 0.018,
          scrollTrigger: { trigger: el, start: 'top 84%', once: true }
        });
      });
    });

    /* ---- Micro labels: soft rise ---- */
    $$('.eyebrow, .flagship__kicker, .contact__kicker, .manifesto__kicker').forEach(function (el) {
      if (el.closest('.case')) return;
      /* projects.js already runs an autoAlpha/y reveal on the VEKTOR head lines */
      if (el.closest('.flagship--vk')) return;
      G.fromTo(el, { opacity: 0, y: 14 }, {
        opacity: 1, y: 0, duration: 0.75, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 92%', once: true }
      });
    });
  })();

  /* ============================================================
     B. Liquid cursor lens — hero poster only
     A pointer-momentum chain rendered as six soft mask layers, so
     their union reads as one fused liquid form with a tapered tail.
     The ink bleed is fused by the #liquid-goo SVG filter; the hidden
     composition sits behind the mask with a small opposing parallax.
     ============================================================ */
  (function initLiquidReveals() {
    if (!fine) return;

    var posterInner = $('#heroPosterInner');
    if (!posterInner) return;

    var NB = 6;
    var layer = doc.createElement('div');
    layer.className = 'liquid-reveal liquid-reveal--poster';
    layer.setAttribute('data-liquid', 'poster');
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML =
      '<div class="liquid-reveal__halo"><i></i><i></i><i></i><i></i></div>' +
      '<div class="liquid-reveal__world">' +
        '<div class="liquid-reveal__field"></div>' +
        '<div class="liquid-reveal__grid"></div>' +
        '<div class="liquid-reveal__inner">' +
          '<span class="liquid-reveal__index">NS-02 / 23:00</span>' +
          '<div class="liquid-reveal__type">' +
            '<span class="liquid-reveal__eyebrow">After hours / Berlin</span>' +
            '<span class="liquid-reveal__word">Night<br>Shift</span>' +
            '<span class="liquid-reveal__sub">About Blank / OXI / 23:00</span>' +
          '</div>' +
          '<span class="liquid-reveal__coord">52.50&deg;N 13.40&deg;E</span>' +
        '</div>' +
        '<div class="liquid-reveal__gloss"></div>' +
      '</div>' +
      '<span class="liquid-reveal__splash"></span>';
    posterInner.appendChild(layer);

    var host = posterInner.closest('.hero__poster') || posterInner;
    var style = layer.style;
    var rect = null;
    var pts = [];
    var i;
    for (i = 0; i < NB; i++) pts.push({ x: 0, y: 0 });
    var target = { x: 0, y: 0 };
    var prev = { x: 0, y: 0 };
    var radius = 0;
    var radiusV = 0;
    var radiusTarget = 0;
    var baseR = 112;
    var speed = 0;
    var wob = 0;
    var on = false;
    var raf = 0;
    var last = 0;

    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function ease(dt, tau) { return 1 - Math.exp(-dt / tau); }

    function measure() { rect = layer.getBoundingClientRect(); }

    function place(x, y) {
      for (var n = 0; n < NB; n++) { pts[n].x = x; pts[n].y = y; }
      prev.x = x;
      prev.y = y;
    }

    function kick() {
      if (!raf) { last = 0; raf = requestAnimationFrame(tick); }
    }

    function move(e) {
      measure();
      if (!rect.width) return;
      var x = clamp(e.clientX - rect.left, 0, rect.width);
      var y = clamp(e.clientY - rect.top, 0, rect.height);
      if (!on) place(x, y);
      target.x = x;
      target.y = y;
      kick();
    }

    function enter(e) {
      on = true;
      measure();
      baseR = clamp(Math.min(rect.width, rect.height) * 0.34, 72, 126);
      radiusTarget = baseR;
      place(clamp(e.clientX - rect.left, 0, rect.width), clamp(e.clientY - rect.top, 0, rect.height));
      layer.classList.add('is-on');
      move(e);
    }

    function leave() {
      on = false;
      radiusTarget = 0;
      kick();
    }

    function splash(e) {
      measure();
      var x = clamp(e.clientX - rect.left, 0, rect.width);
      var y = clamp(e.clientY - rect.top, 0, rect.height);
      style.setProperty('--sx', x.toFixed(0) + 'px');
      style.setProperty('--sy', y.toFixed(0) + 'px');
      layer.classList.remove('is-splash');
      void layer.offsetWidth;
      layer.classList.add('is-splash');
      radiusV += 2.4;
      kick();
    }

    function tick(now) {
      raf = 0;
      var t = now || performance.now();
      var dt = last ? Math.min(50, t - last) : 16.7;
      last = t;

      /* the head chases the pointer; every tail sample chases the one before */
      var kHead = ease(dt, 42);
      pts[0].x += (target.x - pts[0].x) * kHead;
      pts[0].y += (target.y - pts[0].y) * kHead;
      for (var n = 1; n < NB; n++) {
        var k = ease(dt, 30 + n * 20);
        pts[n].x += (pts[n - 1].x - pts[n].x) * k;
        pts[n].y += (pts[n - 1].y - pts[n].y) * k;
      }

      /* grow / shrink with a touch of spring overshoot */
      var steps = Math.min(3, Math.max(1, Math.round(dt / 16.7)));
      for (var s = 0; s < steps; s++) {
        radiusV = (radiusV + (radiusTarget - radius) * 0.16) * 0.78;
        radius = Math.max(0, radius + radiusV);
      }

      /* pointer momentum drives stretch and surface wobble */
      var mvx = pts[0].x - prev.x;
      var mvy = pts[0].y - prev.y;
      prev.x = pts[0].x;
      prev.y = pts[0].y;
      speed += (Math.sqrt(mvx * mvx + mvy * mvy) - speed) * ease(dt, 90);

      wob += dt * 0.006;
      var stretch = clamp(speed / 26, 0, 1);
      var wobble = 1 + (Math.sin(wob * 2.3) * 0.022 + Math.sin(wob * 3.7 + 1.3) * 0.016) * (0.25 + stretch);

      for (n = 0; n < NB; n++) {
        var taper = n === 0 ? 1 : Math.max(0.16, 0.84 - (n - 1) * 0.13);
        var r = Math.max(0.5, radius * taper * wobble);
        if (n === 0) {
          style.setProperty('--b0x', pts[0].x.toFixed(1) + 'px');
          style.setProperty('--b0y', pts[0].y.toFixed(1) + 'px');
          style.setProperty('--b0rx', (r * (1 + 0.16 * stretch)).toFixed(1) + 'px');
          style.setProperty('--b0ry', (r * (1 - 0.1 * stretch)).toFixed(1) + 'px');
        } else {
          style.setProperty('--b' + n + 'x', pts[n].x.toFixed(1) + 'px');
          style.setProperty('--b' + n + 'y', pts[n].y.toFixed(1) + 'px');
          style.setProperty('--b' + n + 'r', r.toFixed(1) + 'px');
        }
      }

      /* two satellites orbit the head so the rim never reads as a clean circle */
      var orbit = radius * 0.94;
      var sat = Math.max(0.5, radius * 0.26);
      var ang = wob * 0.8;
      for (var q = 0; q < 2; q++) {
        var a = ang + q * 2.6;
        style.setProperty('--b' + (6 + q) + 'x', (pts[0].x + Math.cos(a) * orbit).toFixed(1) + 'px');
        style.setProperty('--b' + (6 + q) + 'y', (pts[0].y + Math.sin(a) * orbit * 0.92).toFixed(1) + 'px');
        style.setProperty('--b' + (6 + q) + 'r', sat.toFixed(1) + 'px');
      }
      var rw = Math.max(1, rect ? rect.width : 1);
      var rh = Math.max(1, rect ? rect.height : 1);
      style.setProperty('--ppx', (-(pts[0].x / rw - 0.5) * 12).toFixed(1) + 'px');
      style.setProperty('--ppy', (-(pts[0].y / rh - 0.5) * 12).toFixed(1) + 'px');

      var settled =
        Math.abs(target.x - pts[0].x) < 0.2 && Math.abs(target.y - pts[0].y) < 0.2 &&
        Math.abs(radiusTarget - radius) < 0.2 && speed < 0.15;
      for (n = 1; n < NB; n++) {
        if (Math.abs(pts[n - 1].x - pts[n].x) > 0.2 || Math.abs(pts[n - 1].y - pts[n].y) > 0.2) { settled = false; break; }
      }

      var hidden = !on && radius < 1;
      if (hidden) layer.classList.remove('is-on');
      if (!settled && !hidden) kick();
      else if (hidden) speed = 0;
    }

    host.addEventListener('pointerenter', enter);
    host.addEventListener('pointermove', move);
    host.addEventListener('pointerleave', leave);
    host.addEventListener('pointercancel', leave);
    host.addEventListener('pointerdown', splash);
    window.addEventListener('resize', function () { if (on) measure(); }, { passive: true });
    window.addEventListener('scroll', function () { if (on) measure(); }, { passive: true });
  })();

  /* ============================================================
     C. Cursor-following glow border on archive cards
     ============================================================ */
  (function initCardGlow() {
    if (!fine) return;
    $$('.arch__card').forEach(function (card) {
      var art = $('.arch__art', card);
      if (!art) return;
      card.addEventListener('pointerenter', function () { card.classList.add('is-glowing'); });
      card.addEventListener('pointermove', function (e) {
        var r = art.getBoundingClientRect();
        art.style.setProperty('--gx', (e.clientX - r.left).toFixed(0) + 'px');
        art.style.setProperty('--gy', (e.clientY - r.top).toFixed(0) + 'px');
      });
      card.addEventListener('pointerleave', function () { card.classList.remove('is-glowing'); });
    });
  })();

  /* ============================================================
     D. Hero cursor spotlight
     ============================================================ */
  (function initSpotlight() {
    if (!fine) return;
    var hero = $('#hero');
    var spot = $('.hero__spot');
    if (!hero || !spot) return;
    var sx = 0, sy = 0, tx = 0, ty = 0, raf = 0, active = false;

    function tick() {
      raf = 0;
      sx += (tx - sx) * 0.09;
      sy += (ty - sy) * 0.09;
      spot.style.setProperty('--sx', sx.toFixed(1) + 'px');
      spot.style.setProperty('--sy', sy.toFixed(1) + 'px');
      if (Math.abs(tx - sx) > 0.4 || Math.abs(ty - sy) > 0.4) raf = requestAnimationFrame(tick);
    }

    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      if (!active) { sx = tx; sy = ty; active = true; hero.classList.add('is-spotting'); }
      if (!raf) raf = requestAnimationFrame(tick);
    });
    hero.addEventListener('pointerleave', function () { hero.classList.remove('is-spotting'); });
  })();
})();
