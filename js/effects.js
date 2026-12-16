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
     B. Liquid cursor reveals — solid visuals hide a second world
     ============================================================ */
  (function initLiquidReveals() {
    if (!fine) return;

    var data = {
      tarmac: { word: 'NO RESTOCK', sub: 'TARMAC / DROP 04 / REVEALED' },
      night: { word: 'OPEN LATE', sub: 'NIGHTSHIFT / 4 ROOMS OPEN / 23:48' },
      flux: { word: 'Aa', sub: 'FLUX GROTESK / VARIABLE / 100\u2014900' },
      nacht: { word: 'N8', sub: 'NACHTLINIE / NIGHT TRANSIT / LIVE' },
      poster: { word: 'NIGHT<br>SHIFT', sub: 'ABOUT BLANK / OXI / 23:00' }
    };

    function build(skin, poster) {
      var layer = doc.createElement('div');
      layer.className = 'liquid-reveal' + (poster ? ' liquid-reveal--poster' : '');
      layer.setAttribute('data-liquid', skin);
      layer.setAttribute('aria-hidden', 'true');
      layer.innerHTML =
        '<div class="liquid-reveal__world">' +
          '<div class="liquid-reveal__blob"></div>' +
          '<div class="liquid-reveal__drop"></div>' +
        '</div>' +
        '<div class="liquid-reveal__title-mask">' +
          '<div class="liquid-reveal__title">' +
            '<span class="liquid-reveal__word">' + data[skin].word + '</span>' +
            '<span class="liquid-reveal__sub">' + data[skin].sub + '</span>' +
          '</div>' +
        '</div>';
      return layer;
    }

    var items = [];
    $$('.arch__grid .art[data-art]').forEach(function (art) {
      var skin = art.getAttribute('data-art');
      if (!data[skin]) return;
      var layer = build(skin, false);
      art.appendChild(layer);
      items.push({ host: art.closest('.arch__art') || art, layer: layer });
    });

    var posterInner = $('.hero-poster__inner');
    if (posterInner) {
      var pl = build('poster', true);
      posterInner.appendChild(pl);
      items.push({ host: posterInner.closest('.hero__poster') || posterInner, layer: pl });
    }

    items.forEach(function (item) {
      var host = item.host;
      var layer = item.layer;
      var titleEl = layer.querySelector('.liquid-reveal__title');
      var st = {
        x: 0, y: 0, tx: 0, ty: 0,
        dx: 0, dy: 0,
        wx: 0, wy: 0, twx: 0, twy: 0,
        r: 0, tr: 0, dr: 0, tdr: 0,
        side: 0, on: false, raf: 0, last: 0
      };

      function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
      function kick() {
        if (!st.raf) { st.last = 0; st.raf = requestAnimationFrame(tick); }
      }

      function move(e) {
        var rect = layer.getBoundingClientRect();
        var x = clamp(e.clientX - rect.left, 0, rect.width);
        var y = clamp(e.clientY - rect.top, 0, rect.height);
        var base = Math.min(rect.width, rect.height);
        var r = clamp(base * 0.62, 120, 280);
        /* Headline stays inside both the frame and the blob */
        var half = (titleEl ? titleEl.offsetWidth : 0) / 2 + 18;
        var fMin = Math.min(half, rect.width / 2);
        var fMax = Math.max(rect.width - half, rect.width / 2);
        var reach = r * 0.84 - half;
        var lo = Math.max(fMin, x - reach);
        var hi = Math.min(fMax, x + reach);
        var txw = lo <= hi ? clamp(x, lo, hi) : clamp(x, fMin, fMax);
        /* Dodge the cursor: headline glides to the roomier half (soft hysteresis) */
        if (st.side === 0) st.side = y < rect.height * 0.5 ? 1 : -1;
        else { var ny = y / rect.height; if (st.side > 0 && ny > 0.58) st.side = -1; if (st.side < 0 && ny < 0.42) st.side = 1; }
        var off = clamp(r * 0.4, 62, 108);
        var twy = off * st.side;
        if (!st.on || st.r < 1) {
          /* first contact: seed blob, droplet and headline at the pointer */
          st.x = x; st.y = y; st.dx = x; st.dy = y;
          st.wx = txw; st.wy = twy;
        }
        st.tx = x; st.ty = y; st.tr = r; st.tdr = r * 0.34;
        st.twx = txw; st.twy = twy;
        kick();
      }
      function enter(e) {
        st.on = true;
        st.side = 0;
        layer.classList.add('is-on');
        move(e);
      }
      function leave() {
        st.on = false;
        st.tr = 0; st.tdr = 0;
        layer.classList.remove('is-on');
        kick();
      }
      function tick(now) {
        st.raf = 0;
        var t = now || performance.now();
        var dt = st.last ? Math.min(48, t - st.last) : 16.7;
        st.last = t;
        /* frame-rate independent easing: same feel at 60 / 120 / 144 Hz */
        var kBlob = 1 - Math.exp(-dt / 68);
        var kDrop = 1 - Math.exp(-dt / 145);
        var kRad = 1 - Math.exp(-dt / 110);
        var kTit = 1 - Math.exp(-dt / 58);
        st.x += (st.tx - st.x) * kBlob;
        st.y += (st.ty - st.y) * kBlob;
        st.dx += (st.x - st.dx) * kDrop;
        st.dy += (st.y - st.dy) * kDrop;
        st.r += (st.tr - st.r) * kRad;
        st.dr += (st.tdr - st.dr) * kRad;
        st.wx += (st.twx - st.wx) * kTit;
        st.wy += (st.twy - st.wy) * kTit;

        /* squash & stretch along pointer velocity — settles to a perfect circle at rest */
        var vx = st.tx - st.x;
        var vy = st.ty - st.y;
        var speed = Math.max(0.1, Math.sqrt(vx * vx + vy * vy));
        var sx = Math.min(0.3, speed / 250);
        var sy = Math.min(0.3, speed / 300);
        var rx = st.r * (1 + 0.22 * sx - 0.12 * sy);
        var ry = st.r * (1 + 0.22 * sy - 0.12 * sx);

        var s = layer.style;
        s.setProperty('--lx', st.x.toFixed(1) + 'px');
        s.setProperty('--ly', st.y.toFixed(1) + 'px');
        s.setProperty('--lwx', st.wx.toFixed(1) + 'px');
        s.setProperty('--lwy', st.wy.toFixed(1) + 'px');
        s.setProperty('--lrx', rx.toFixed(1) + 'px');
        s.setProperty('--lry', ry.toFixed(1) + 'px');
        s.setProperty('--dx', st.dx.toFixed(1) + 'px');
        s.setProperty('--dy', st.dy.toFixed(1) + 'px');
        s.setProperty('--dr', Math.max(0, st.dr).toFixed(1) + 'px');

        var settling = Math.abs(st.tx - st.x) > 0.15 || Math.abs(st.ty - st.y) > 0.15 ||
          Math.abs(st.x - st.dx) > 0.2 || Math.abs(st.y - st.dy) > 0.2 ||
          Math.abs(st.tr - st.r) > 0.2 || Math.abs(st.tdr - st.dr) > 0.2 ||
          Math.abs(st.twx - st.wx) > 0.15 || Math.abs(st.twy - st.wy) > 0.15;
        if ((st.on && st.r > 0.3) || settling) kick();
      }

      host.addEventListener('pointerenter', enter);
      host.addEventListener('pointermove', move);
      host.addEventListener('pointerleave', leave);
      host.addEventListener('pointercancel', leave);
      /* clicking opens the case modal: dissolve the reveal so it never lingers under or after it */
      host.addEventListener('pointerdown', leave);
    });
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
