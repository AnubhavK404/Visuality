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
      '.live__title',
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
      '.work__note', '.live__head p', '.arch__head p', '.flagship__desc',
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
     B. Liquid cursor reveal — symbiotic goo engine (hero poster)
     A spring-chained mass instead of a single blob: the head
     chases the pointer, every lobe of the tail chases the one
     before it, droplets tear off at speed and are reabsorbed at
     rest. The silhouette is a metaball contour sampled around
     the head, so the revealed world stays continuous across all
     merged lobes, and the headline is clipped by the very same
     path for perfect register.
     ============================================================ */
  (function initLiquidReveals() {
    if (!fine) return;

    var data = {
      poster: { word: 'NIGHT<br>SHIFT', sub: 'ABOUT BLANK / OXI / 23:00' }
    };

    var TAIL = 11;   /* lagged lobes behind the head */
    var POOL = 10;   /* detached droplets */
    var RAYS = 60;   /* silhouette samples */

    function build(skin, poster) {
      var layer = doc.createElement('div');
      layer.className = 'liquid-reveal' + (poster ? ' liquid-reveal--poster' : '');
      layer.setAttribute('data-liquid', skin);
      layer.setAttribute('aria-hidden', 'true');
      layer.innerHTML =
        '<div class="liquid-reveal__paint">' +
          '<span class="liquid-reveal__sheen"></span>' +
          '<div class="liquid-reveal__title-mask">' +
            '<div class="liquid-reveal__title">' +
              '<span class="liquid-reveal__word">' + data[skin].word + '</span>' +
              '<span class="liquid-reveal__sub">' + data[skin].sub + '</span>' +
            '</div>' +
          '</div>' +
        '</div>';
      return layer;
    }

    var items = [];
    var posterInner = $('.hero-poster__inner');
    if (posterInner) {
      var pl = build('poster', true);
      posterInner.appendChild(pl);
      items.push({ host: posterInner.closest('.hero__poster') || posterInner, layer: pl });
    }

    items.forEach(function (item) {
      var host = item.host;
      var layer = item.layer;
      var paint = $('.liquid-reveal__paint', layer);
      var titleEl = $('.liquid-reveal__title', layer);

      var lobes = [];
      for (var i = 0; i < TAIL; i++) lobes.push({ x: -999, y: -999, px: -999, py: -999, r: 0 });
      var drops = [];
      for (var d = 0; d < POOL; d++) drops.push({ life: 0, max: 1, x: 0, y: 0, vx: 0, vy: 0, r: 0 });

      var st = {
        on: false, raf: 0, last: 0, now: 0,
        x: 0, y: 0, vx: 0, vy: 0,
        tx: 0, ty: 0,
        r: 0, tr: 0,
        wx: 0, wy: 0, twx: 0, twy: 0, side: 0,
        still: 0, spawn: 0, impulse: 0
      };

      function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
      function fmt(n) { return (Math.round(n * 10) / 10).toString(); }

      function freeDrop() {
        var out = drops[0];
        for (var i = 0; i < drops.length; i++) {
          if (drops[i].life <= 0) return drops[i];
          if (drops[i].life < out.life) out = drops[i];
        }
        return out;
      }

      function splash() {
        st.impulse = 1;
        var tip = lobes[lobes.length - 1];
        var ox = tip && tip.r > 2 ? tip.x : st.x;
        var oy = tip && tip.r > 2 ? tip.y : st.y;
        for (var i = 0; i < 6; i++) {
          var drop = freeDrop();
          var a = Math.random() * Math.PI * 2;
          var sp = 1.6 + Math.random() * 4.4;
          drop.x = ox;
          drop.y = oy;
          drop.vx = Math.cos(a) * sp + st.vx * 0.4;
          drop.vy = Math.sin(a) * sp + st.vy * 0.4;
          drop.max = 3.5 + Math.random() * 7;
          drop.life = 420 + Math.random() * 520;
        }
        kick();
      }

      function move(e) {
        var rect = layer.getBoundingClientRect();
        var w = layer.offsetWidth || rect.width;
        var h = layer.offsetHeight || rect.height;
        var sx = rect.width / w || 1;
        var sy = rect.height / h || 1;
        var x = clamp((e.clientX - rect.left) / sx, 0, w);
        var y = clamp((e.clientY - rect.top) / sy, 0, h);
        var base = Math.min(w, h);
        var r = clamp(base * 0.6, 110, 260);

        /* headline stays inside both the frame and the blob */
        var half = (titleEl ? titleEl.offsetWidth : 0) / 2 + 18;
        var fMin = Math.min(half, w / 2);
        var fMax = Math.max(w - half, w / 2);
        var reach = r * 0.84 - half;
        var lo = Math.max(fMin, x - reach);
        var hi = Math.min(fMax, x + reach);
        var txw = lo <= hi ? clamp(x, lo, hi) : clamp(x, fMin, fMax);

        /* the headline dodges the pointer: glides to the roomier half */
        if (st.side === 0) st.side = y < h * 0.5 ? 1 : -1;
        else {
          var ny = y / h;
          if (st.side > 0 && ny > 0.6) st.side = -1;
          if (st.side < 0 && ny < 0.4) st.side = 1;
        }
        var off = clamp(r * 0.42, 58, 104);

        if (!st.on || st.r < 1) {
          /* first contact: collapse the whole mass onto the pointer */
          st.x = x; st.y = y; st.vx = 0; st.vy = 0;
          st.wx = txw; st.wy = off * st.side;
          for (var i = 0; i < lobes.length; i++) { lobes[i].x = x; lobes[i].y = y; lobes[i].r = 0; }
        }
        st.tx = x; st.ty = y; st.tr = r;
        st.twx = txw; st.twy = off * st.side;
        st.still = 0;
        kick();
      }

      function enter(e) {
        st.on = true;
        st.side = 0;
        for (var i = 0; i < drops.length; i++) drops[i].life = 0;
        layer.classList.add('is-on');
        move(e);
      }

      function leave() {
        st.on = false;
        st.tr = 0;
        layer.classList.remove('is-on');
        kick();
      }

      function kick() {
        if (!st.raf) { st.last = 0; st.raf = requestAnimationFrame(tick); }
      }

      function tick(now) {
        st.raf = 0;
        var t = now || performance.now();
        var dt = st.last ? Math.min(50, t - st.last) : 16.7;
        st.last = t;
        st.now += dt;
        var f = dt / 16.7;
        function k(base) { return 1 - Math.pow(1 - base, f); }

        /* head: quick, viscous chase; at rest it keeps breathing around the pointer */
        var ox = st.x, oy = st.y;
        var kh = k(0.3);
        var idleK = st.on ? Math.min(1, st.still / 650) : 0;
        var gx = st.tx + (Math.sin(st.now * 0.0011) * 6 + Math.sin(st.now * 0.0023) * 3) * idleK;
        var gy = st.ty + (Math.cos(st.now * 0.0013) * 5 + Math.sin(st.now * 0.0019) * 2.5) * idleK;
        st.x += (gx - st.x) * kh;
        st.y += (gy - st.y) * kh;
        st.vx = st.x - ox;
        st.vy = st.y - oy;

        /* radius breathes even at rest: the mass is alive */
        var breathe = 1 + Math.sin(st.now * 0.0022) * 0.012;
        st.r += (st.tr * breathe - st.r) * k(0.14);

        /* tail: each lobe chases the one before it, stiffness falling */
        var lead = { x: st.x, y: st.y };
        for (var i = 0; i < lobes.length; i++) {
          var n = lobes[i];
          n.px = n.x; n.py = n.y;
          var kk = k(0.42 - i * 0.026);
          n.x += (lead.x - n.x) * kk;
          n.y += (lead.y - n.y) * kk;
          /* resting surface tension: the tail shivers instead of freezing */
          var wob = (1 + Math.sin(st.now * 0.003 + i * 0.85) * 0.05) *
                    (1 + Math.sin(st.now * 0.0013 - i * 1.4) * 0.03);
          n.r = Math.max(0, st.r * Math.pow(0.82, i + 1) * wob);
          lead = n;
        }

        /* droplets tear off the tail tip at speed */
        var speed = Math.sqrt(st.vx * st.vx + st.vy * st.vy);
        st.still = speed > 0.6 ? 0 : st.still + dt;
        st.spawn -= dt;
        if (speed > 4.5 && st.spawn <= 0) {
          st.spawn = 90;
          var tip = lobes[lobes.length - 1];
          if (tip.r > 2) {
            var nd = freeDrop();
            nd.x = tip.x; nd.y = tip.y;
            nd.vx = (tip.x - tip.px) * 0.9 + st.vx * 0.35;
            nd.vy = (tip.y - tip.py) * 0.9 + st.vy * 0.35;
            nd.max = clamp(tip.r * 0.75, 3, 16);
            nd.life = 520 + Math.random() * 380;
          }
        }
        st.impulse *= Math.pow(0.9, f);

        /* droplets: drift with inertia, then gather back into the head */
        var gathering = st.still > 300 || !st.on;
        for (var j = 0; j < drops.length; j++) {
          var dr = drops[j];
          if (dr.life <= 0) { dr.r = 0; continue; }
          dr.life -= dt;
          if (gathering) {
            var g = k(0.05);
            dr.x += (st.x - dr.x) * g;
            dr.y += (st.y - dr.y) * g;
            dr.vx *= 0.8; dr.vy *= 0.8;
            var ddx = dr.x - st.x, ddy = dr.y - st.y;
            if (ddx * ddx + ddy * ddy < st.r * st.r * 0.2) dr.life = Math.min(dr.life, 90);
          } else {
            dr.x += dr.vx * f;
            dr.y += dr.vy * f;
            dr.vx *= Math.pow(0.9, f);
            dr.vy *= Math.pow(0.9, f);
          }
          dr.r = dr.life > 0 ? dr.max * Math.min(1, dr.life / 220) : 0;
        }

        /* silhouette: metaball contour + living surface tension */
        var pts = [];
        var noiseAmp = 0.045 + Math.min(0.05, speed * 0.004) + st.impulse * 0.03;
        var phase = st.now * 0.001;
        for (var s = 0; s < RAYS; s++) {
          var a = (s / RAYS) * Math.PI * 2;
          var ux = Math.cos(a), uy = Math.sin(a);
          var dist = st.r;
          for (var m = 0; m < lobes.length; m++) {
            var c = lobes[m];
            if (c.r < 1) continue;
            var dx = c.x - st.x, dy = c.y - st.y;
            var b = ux * dx + uy * dy;
            var disc = b * b - (dx * dx + dy * dy - c.r * c.r);
            if (disc > 0) {
              var hit = b + Math.sqrt(disc);
              if (hit > dist) dist = hit;
            }
          }
          var nz = Math.sin(a * 5 + phase * 1.7) * 0.5 +
                   Math.sin(a * 9 - phase * 2.3) * 0.3 +
                   Math.sin(a * 13 + phase * 3.1) * 0.2;
          dist *= 1 + nz * noiseAmp;
          pts.push([st.x + ux * dist, st.y + uy * dist]);
        }

        /* squash & stretch along the pointer velocity */
        var stretch = Math.min(0.2, speed * 0.012);
        if (stretch > 0.005) {
          var ang = Math.atan2(st.vy, st.vx);
          var ca = Math.cos(ang), sa = Math.sin(ang);
          for (var q = 0; q < pts.length; q++) {
            var rx = pts[q][0] - st.x, ry = pts[q][1] - st.y;
            var al = rx * ca + ry * sa;
            var ac = -rx * sa + ry * ca;
            al *= 1 + stretch;
            ac *= 1 - stretch * 0.55;
            pts[q][0] = st.x + al * ca - ac * sa;
            pts[q][1] = st.y + al * sa + ac * ca;
          }
        }

        /* closed Catmull-Rom → cubic Bézier path */
        var path = 'M' + fmt(pts[0][0]) + ' ' + fmt(pts[0][1]);
        for (var i2 = 0; i2 < RAYS; i2++) {
          var p0 = pts[(i2 - 1 + RAYS) % RAYS];
          var p1 = pts[i2];
          var p2 = pts[(i2 + 1) % RAYS];
          var p3 = pts[(i2 + 2) % RAYS];
          path += 'C' + fmt(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + fmt(p1[1] + (p2[1] - p0[1]) / 6) +
                  ' ' + fmt(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + fmt(p2[1] - (p3[1] - p1[1]) / 6) +
                  ' ' + fmt(p2[0]) + ' ' + fmt(p2[1]);
        }
        path += 'Z';

        /* detached droplets are extra subpaths of the same window */
        for (var j2 = 0; j2 < drops.length; j2++) {
          var dd = drops[j2];
          if (dd.r <= 0.8) continue;
          path += 'M' + fmt(dd.x - dd.r) + ' ' + fmt(dd.y) +
            'a' + fmt(dd.r) + ' ' + fmt(dd.r) + ' 0 1 0 ' + fmt(dd.r * 2) + ' 0' +
            'a' + fmt(dd.r) + ' ' + fmt(dd.r) + ' 0 1 0 ' + fmt(-dd.r * 2) + ' 0Z';
        }

        paint.style.webkitClipPath = 'path("' + path + '")';
        paint.style.clipPath = 'path("' + path + '")';

        /* headline glides with hysteresis; the sheen leads the motion */
        st.wx += (st.twx - st.wx) * k(0.22);
        st.wy += (st.twy - st.wy) * k(0.22);
        var ls = layer.style;
        ls.setProperty('--lx', st.x.toFixed(1) + 'px');
        ls.setProperty('--ly', st.y.toFixed(1) + 'px');
        ls.setProperty('--lwx', st.wx.toFixed(1) + 'px');
        ls.setProperty('--lwy', st.wy.toFixed(1) + 'px');
        ls.setProperty('--shx', (st.x - st.vx * 2.6).toFixed(1) + 'px');
        ls.setProperty('--shy', (st.y - st.vy * 2.6).toFixed(1) + 'px');
        ls.setProperty('--shr', (st.r * 1.05).toFixed(1) + 'px');

        var settling =
          Math.abs(st.tx - st.x) > 0.15 || Math.abs(st.ty - st.y) > 0.15 ||
          Math.abs(st.tr - st.r) > 0.2 ||
          Math.abs(st.twx - st.wx) > 0.15 || Math.abs(st.twy - st.wy) > 0.15;
        var alive = false;
        for (var z = 0; z < drops.length; z++) if (drops[z].life > 0) { alive = true; break; }
        if ((st.on && st.r > 0.3) || settling || alive) kick();
      }

      host.addEventListener('pointerenter', enter);
      host.addEventListener('pointermove', move);
      host.addEventListener('pointerleave', leave);
      host.addEventListener('pointercancel', leave);
      host.addEventListener('pointerdown', splash);
    });
  })();

  /* ============================================================
     C. Cursor-following glow border on archive cards
     ============================================================ */
  (function initCardGlow() {
    if (!fine) return;
    $$('.arch__card, .live__card').forEach(function (card) {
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
