/* ============================================================
   projects.js — flagship chapters for Anubhav portfolio
   01 HYPERGRID     — switchable identity plates, pointer depth
   02 VEKTOR        — live motion wall, GSAP 3 timeline × Motion 12
   03 UNSUPERVISED  — generative poster engine
   Depends on (optional): gsap, ScrollTrigger, MotionPathPlugin, Motion.
   Everything degrades to a usable static state if a library fails.
   ============================================================ */
(function () {
  'use strict';

  var doc = document;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var pad = function (n, l) { return String(n).padStart(l, '0'); };
  var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var fine = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  var G = window.gsap || null;
  var ST = window.ScrollTrigger || null;
  var MP = window.MotionPathPlugin || null;
  var M = (window.Motion && typeof window.Motion.animate === 'function') ? window.Motion : null;
  if (G && ST) { try { G.registerPlugin(ST); } catch (e) {} }
  if (G && MP) { try { G.registerPlugin(MP); } catch (e2) {} }

  /* Motion (Framer) spring helper — silently skipped if unavailable / reduced. */
  function spring(el, vars, opts) {
    if (!el || reduced || !M) return;
    var o = { type: 'spring', stiffness: 420, damping: 24, mass: 0.7 };
    if (opts) { for (var k in opts) { if (Object.prototype.hasOwnProperty.call(opts, k)) o[k] = opts[k]; } }
    try { M.animate(el, vars, o); } catch (e) {}
  }

  /* ============================================================
     01 — HYPERGRID
     ============================================================ */
  function initHypergrid() {
    var stage = $('[data-hg-stage]');
    if (!stage) return;
    var boards = $$('[data-hg-board]', stage);
    if (!boards.length) return;
    var host = stage.closest('.flagship') || doc;
    var tabs = $$('[data-hg-go]', host);
    var tabsWrap = $('.hg-tabs', host);
    var prev = $('#hgPrev'), next = $('#hgNext'), idxEl = $('#hgIdx');
    var current = 0;
    boards.forEach(function (b, i) { if (b.classList.contains('is-active')) current = i; });
    var animated = !!(G && !reduced);
    var switching = false;
    var interacted = false;
    var switchTimer = 0;
    var pointer = { x: 0, y: 0 };
    var quick = [];

    function syncChrome() {
      tabs.forEach(function (t) {
        var on = parseInt(t.getAttribute('data-hg-go'), 10) === current;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      if (idxEl) idxEl.textContent = pad(current + 1, 2);
    }

    function showStatic(i) {
      boards.forEach(function (b, j) { b.classList.toggle('is-active', j === i); });
      syncChrome();
    }

    /* --- pointer depth (GSAP quickTo) --- */
    function buildQuick() {
      if (!animated || !fine) return;
      quick = [];
      $$('[data-depth]', stage).forEach(function (el) {
        quick.push({
          el: el,
          depth: parseFloat(el.getAttribute('data-depth')) || 0.2,
          x: G.quickTo(el, 'x', { duration: 0.7, ease: 'power3' }),
          y: G.quickTo(el, 'y', { duration: 0.7, ease: 'power3' })
        });
      });
    }

    function applyParallax(reset) {
      var nx = reset ? 0 : pointer.x;
      var ny = reset ? 0 : pointer.y;
      stage.style.setProperty('--hg-px', nx.toFixed(3));
      stage.style.setProperty('--hg-py', ny.toFixed(3));
      if (!quick.length) return;
      quick.forEach(function (q) {
        if (q.el.closest('[data-hg-board]') !== boards[current]) return;
        q.x(nx * q.depth * 26);
        q.y(ny * q.depth * 18);
      });
    }

    function clearLayers(board) {
      if (!animated) return;
      $$('[data-depth]', board).forEach(function (el) {
        G.killTweensOf(el);
        G.set(el, { clearProps: 'transform,opacity,visibility' });
      });
    }

    /* --- staged entrance of a plate's layers --- */
    function playIntro(board) {
      if (!animated) { switching = false; return; }
      var items = $$('[data-depth]', board);
      if (!items.length) { switching = false; return; }
      G.killTweensOf(items);
      G.fromTo(items,
        { autoAlpha: 0, y: 24 },
        {
          autoAlpha: 1, y: 0, duration: 0.64, ease: 'power3.out', stagger: 0.045,
          overwrite: 'auto',
          onComplete: function () {
            G.set(items, { clearProps: 'opacity,visibility,transform' });
            buildQuick();
            switching = false;
            applyParallax(false);
          }
        });
      window.clearTimeout(switchTimer);
      switchTimer = window.setTimeout(function () {
        if (switching) {
          G.set(items, { clearProps: 'opacity,visibility,transform' });
          buildQuick();
          switching = false;
          applyParallax(false);
        }
      }, 1600);
    }

    function go(i, dir) {
      i = ((i % boards.length) + boards.length) % boards.length;
      if (i === current) return;
      var oldIndex = current;
      var oldBoard = boards[oldIndex];
      var newBoard = boards[i];
      if (dir === undefined) dir = i > oldIndex ? 1 : -1;
      interacted = true;
      current = i;
      syncChrome();

      if (!animated) { showStatic(i); return; }

      switching = true;
      window.clearTimeout(switchTimer);

      /* Clean every non-target board (kills in-flight transitions). */
      boards.forEach(function (b) {
        if (b === newBoard) return;
        G.killTweensOf(b);
        clearLayers(b);
        G.set(b, { clearProps: 'all' });
        b.classList.remove('is-active');
      });

      /* Old plate slides out. */
      G.set(oldBoard, { autoAlpha: 1, x: 0, scale: 1 });
      G.to(oldBoard, {
        autoAlpha: 0, x: -34 * dir, scale: 0.985, duration: 0.34, ease: 'power2.in',
        overwrite: 'auto',
        onComplete: function () {
          if (!oldBoard.classList.contains('is-active')) G.set(oldBoard, { clearProps: 'all' });
        }
      });

      /* New plate slides in. */
      G.killTweensOf(newBoard);
      G.set(newBoard, { clearProps: 'all' });
      newBoard.classList.add('is-active');
      G.fromTo(newBoard,
        { autoAlpha: 0, x: 44 * dir, scale: 0.982 },
        {
          autoAlpha: 1, x: 0, scale: 1, duration: 0.6, ease: 'power3.out',
          clearProps: 'transform,opacity,visibility'
        });
      playIntro(newBoard);
    }

    /* --- bindings --- */
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        var i = parseInt(t.getAttribute('data-hg-go'), 10) || 0;
        spring(t, { scale: [0.95, 1] });
        go(i);
      });
    });
    if (prev) prev.addEventListener('click', function () { go(current - 1, -1); });
    if (next) next.addEventListener('click', function () { go(current + 1, 1); });
    if (tabsWrap) {
      tabsWrap.addEventListener('keydown', function (e) {
        var key = e.key;
        if (key !== 'ArrowRight' && key !== 'ArrowLeft' && key !== 'Home' && key !== 'End') return;
        e.preventDefault();
        var n = key === 'ArrowRight' ? current + 1 : key === 'ArrowLeft' ? current - 1 : key === 'Home' ? 0 : boards.length - 1;
        go(n);
        if (tabs[current]) tabs[current].focus();
      });
    }

    syncChrome();

    if (!animated) return;

    /* Initial animated state (quickTo layers are rebuilt once the intro finishes). */
    switching = true;
    G.set(boards, { autoAlpha: 0 });
    G.set(boards[current], { autoAlpha: 1 });

    if (fine) {
      stage.addEventListener('pointermove', function (e) {
        if (switching) return;
        var r = stage.getBoundingClientRect();
        if (!r.width || !r.height) return;
        pointer.x = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
        pointer.y = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
        applyParallax(false);
      }, { passive: true });
      stage.addEventListener('pointerleave', function () {
        pointer.x = 0; pointer.y = 0;
        applyParallax(true);
      });
    }

    function startIntro() {
      if (interacted) return;
      G.set(boards, { autoAlpha: 0 });
      G.set(boards[current], { autoAlpha: 1 });
      switching = true;
      playIntro(boards[current]);
    }

    if ('IntersectionObserver' in window) {
      var seen = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { seen.disconnect(); startIntro(); }
        });
      }, { threshold: 0.22 });
      seen.observe(stage);
    } else {
      startIntro();
    }
  }


  /* ============================================================
     02 — VEKTOR (GSAP timeline × Motion springs)
     ============================================================ */
  function initVektor() {
    var player = $('[data-vk]');
    var wall = $('[data-vk-wall]');
    if (!player || !wall) return;
    var acts = $$('[data-vk-act]', wall);
    if (!acts.length) return;
    var actBtns = $$('[data-vk-go]', player);
    var playBtn = $('#vkPlay'), playIco = $('#vkPlayIco'), playTxt = $('#vkPlayTxt');
    var scrub = $('#vkScrub'), scrubFill = $('#vkScrubFill');
    var clock = $('[data-vk-clock]', wall);
    var actLabel = $('[data-vk-actlabel]', wall);
    var bpmEl = $('[data-vk-bpm]', wall);
    var eqWrap = $('.vk-eq__bars', wall);
    var beats = $$('.vk-beats i', wall);
    var sprayLayer = $('[data-vk-spray]', wall) || $('.vk-spray', wall);
    var sprayBtn = $('#vkSpray');
    var labels = ['TAG', 'RHYTHM', 'CITY'];
    var ACT_LEN = 8, TOTAL = 24;
    var animated = !!(G && !reduced);
    var tl = null, jumpTl = null;
    var playing = false, userPaused = false, inView = false;
    var lastAct = -1, lastClock = '', lastProg = -1;

    function fmtTime(t) {
      t = clamp(t, 0, 24);
      var m = Math.floor(t / 60);
      var s = t - m * 60;
      return pad(m, 2) + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
    }

    function setActiveAct(i) {
      if (i === lastAct) return;
      lastAct = i;
      actBtns.forEach(function (b, j) {
        var on = j === i;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      if (actLabel) actLabel.textContent = 'ACT 0' + (i + 1) + ' / 03 — ' + labels[i];
    }

    function paintProgress(p, t) {
      p = clamp(p, 0, 1);
      if (Math.abs(p - lastProg) > 0.0002) {
        lastProg = p;
        if (scrub) {
          scrub.style.setProperty('--vk-p', p.toFixed(4));
          scrub.setAttribute('aria-valuenow', String(Math.round(p * 100)));
        }
        if (scrubFill) scrubFill.style.width = (p * 100).toFixed(2) + '%';
      }
      if (typeof t === 'number' && clock) {
        var s = fmtTime(t);
        if (s !== lastClock) { lastClock = s; clock.textContent = s; }
      }
    }

    function renderPlayState() {
      if (playBtn) {
        playBtn.setAttribute('aria-label', playing ? 'Pause motion wall' : 'Play motion wall');
      }
      if (playIco) playIco.textContent = playing ? '❚❚' : '▶';
      if (playTxt) playTxt.textContent = playing ? 'Pause' : 'Play';
      player.classList.toggle('is-paused', !playing);
    }

    function setPlaying(v, manual) {
      if (!tl) return;
      if (jumpTl) { jumpTl.kill(); jumpTl = null; }
      playing = !!v;
      if (manual) userPaused = !playing;
      tl.paused(!playing);
      renderPlayState();
    }

    /* ---------- static fallback / reduced motion ---------- */
    function showActStatic(i) {
      acts.forEach(function (a, j) {
        var on = j === i;
        a.style.opacity = on ? '1' : '0';
        a.style.visibility = on ? 'visible' : 'hidden';
        a.style.pointerEvents = 'none';
      });
      setActiveAct(i);
      if (clock) { lastClock = fmtTime(i * ACT_LEN); clock.textContent = lastClock; }
      if (scrub) {
        var p = i / 3;
        scrub.style.setProperty('--vk-p', p.toFixed(4));
        scrub.setAttribute('aria-valuenow', String(Math.round(p * 100)));
        if (scrubFill) scrubFill.style.width = (p * 100) + '%';
      }
    }

    /* ---------- DOM prep: EQ bars, split tag letters ---------- */
    if (eqWrap) {
      var eqFrag = doc.createDocumentFragment();
      for (var bi = 0; bi < 28; bi++) eqFrag.appendChild(doc.createElement('i'));
      eqWrap.appendChild(eqFrag);
    }
    var delayBars = eqWrap ? $$('i', eqWrap) : [];

    var tagWord = $('.vk-tag__word', wall);
    var tagLetters = [];
    if (tagWord && animated) {
      var txt = (tagWord.textContent || 'VEKTOR').trim();
      tagWord.textContent = '';
      txt.split('').forEach(function (ch) {
        var sp = doc.createElement('span');
        sp.textContent = ch;
        sp.setAttribute('aria-hidden', 'true');
        tagWord.appendChild(sp);
        tagLetters.push(sp);
      });
    }

    /* ---------- spray paint (works with or without animation) ---------- */
    var SPRAY_COLORS = ['#ff2e1f', '#d8ff3e', '#e9e4d8', '#b8a6ff'];
    var stickDragged = false;
    function addBlob(xPct, yPct) {
      if (!sprayLayer) return;
      while (sprayLayer.children.length >= 18) sprayLayer.removeChild(sprayLayer.firstChild);
      var blob = doc.createElement('i');
      blob.className = 'vk-spray__blob' + (Math.random() < 0.18 ? ' vk-spray__blob--ring' : '');
      var size = 34 + Math.random() * 76;
      blob.style.setProperty('--x', xPct.toFixed(2) + '%');
      blob.style.setProperty('--y', yPct.toFixed(2) + '%');
      blob.style.setProperty('--s', size.toFixed(0) + 'px');
      blob.style.setProperty('--c', SPRAY_COLORS[Math.floor(Math.random() * SPRAY_COLORS.length)]);
      blob.style.setProperty('--r', Math.round((Math.random() * 2 - 1) * 70) + 'deg');
      sprayLayer.appendChild(blob);
      if (reduced) return;
      if (M) {
        try {
          M.animate(blob, { scale: [0, 1], opacity: [0, 0.94] },
            { type: 'spring', stiffness: 300, damping: 16, mass: 0.6 });
          return;
        } catch (e) {}
      }
      if (G) {
        G.fromTo(blob, { scale: 0, opacity: 0 }, { scale: 1, opacity: 0.94, duration: 0.42, ease: 'back.out(2)' });
      }
    }
    wall.addEventListener('click', function (e) {
      if (stickDragged) return;
      if (e.target && e.target.closest && e.target.closest('[data-vk-drag]')) return;
      var r = wall.getBoundingClientRect();
      if (!r.width || !r.height) return;
      addBlob(clamp((e.clientX - r.left) / r.width, 0.03, 0.97) * 100,
        clamp((e.clientY - r.top) / r.height, 0.05, 0.95) * 100);
    });
    if (sprayBtn) {
      sprayBtn.addEventListener('click', function () {
        spring(sprayBtn, { scale: [0.92, 1] });
        for (var k = 0; k < 3; k++) addBlob(14 + Math.random() * 72, 24 + Math.random() * 58);
        var star = sprayBtn.querySelector('span');
        if (star) spring(star, { rotate: [0, 180], scale: [1, 1.3, 1] }, { stiffness: 360, damping: 14 });
      });
    }

    /* ---------- Motion: pointer-reactive ghost word ---------- */
    (function ghostFollow() {
      var ghost = $('.vk-wall__ghost', wall);
      if (!ghost || !M || !fine || reduced) return;
      var raf = 0, gx = 0, gy = 0;
      wall.addEventListener('pointermove', function (e) {
        var r = wall.getBoundingClientRect();
        if (!r.width || !r.height) return;
        gx = ((e.clientX - r.left) / r.width - 0.5) * 46;
        gy = ((e.clientY - r.top) / r.height - 0.5) * 28;
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = 0;
          try { M.animate(ghost, { x: gx, y: gy }, { type: 'spring', stiffness: 80, damping: 20, mass: 0.8 }); } catch (err) {}
        });
      }, { passive: true });
      wall.addEventListener('pointerleave', function () {
        try { M.animate(ghost, { x: 0, y: 0 }, { type: 'spring', stiffness: 80, damping: 20 }); } catch (err) {}
      });
    })();

    /* ---------- Motion: draggable stickers with spring rebound ---------- */
    (function sticks() {
      if (!fine || reduced || !M) return;
      $$('[data-vk-drag]', wall).forEach(function (stick) {
        var inner = $('.vk-stick__in', stick);
        var pos = { x: 0, y: 0 };
        var start = null, bounds = null;

        stick.addEventListener('pointerdown', function (e) {
          if (e.button !== undefined && e.button !== 0) return;
          if (acts[0] && window.getComputedStyle(acts[0]).visibility === 'hidden') return;
          e.preventDefault();
          if (e.stopPropagation) e.stopPropagation();
          try { stick.setPointerCapture(e.pointerId); } catch (err) {}
          stickDragged = true;
          stick.classList.add('is-dragging');
          var sr = stick.getBoundingClientRect();
          var wr = wall.getBoundingClientRect();
          var baseCx = sr.left + sr.width / 2 - pos.x - wr.left;
          var baseCy = sr.top + sr.height / 2 - pos.y - wr.top;
          var padPx = Math.max(24, sr.width * 0.42);
          bounds = {
            minX: padPx - baseCx, maxX: wr.width - padPx - baseCx,
            minY: padPx - baseCy, maxY: wr.height - padPx - baseCy
          };
          start = { px: e.clientX, py: e.clientY, x: pos.x, y: pos.y };
        });

        stick.addEventListener('pointermove', function (e) {
          if (!start || !bounds) return;
          var nx = start.x + (e.clientX - start.px);
          var ny = start.y + (e.clientY - start.py);
          /* rubber-band beyond bounds while dragging */
          nx = nx < bounds.minX ? bounds.minX + (nx - bounds.minX) * 0.25 : nx > bounds.maxX ? bounds.maxX + (nx - bounds.maxX) * 0.25 : nx;
          ny = ny < bounds.minY ? bounds.minY + (ny - bounds.minY) * 0.25 : ny > bounds.maxY ? bounds.maxY + (ny - bounds.maxY) * 0.25 : ny;
          pos.x = nx; pos.y = ny;
          stick.style.transform = 'translate3d(' + nx.toFixed(2) + 'px,' + ny.toFixed(2) + 'px,0)';
        });

        function release(e) {
          if (!start) return;
          start = null;
          stick.classList.remove('is-dragging');
          try { stick.releasePointerCapture(e.pointerId); } catch (err) {}
          var tx = bounds ? clamp(pos.x, bounds.minX, bounds.maxX) : pos.x;
          var ty = bounds ? clamp(pos.y, bounds.minY, bounds.maxY) : pos.y;
          pos.x = tx; pos.y = ty;
          try {
            M.animate(stick, { x: tx, y: ty },
              { type: 'spring', stiffness: 300, damping: 19, mass: 0.7, restDelta: 0.4 });
          } catch (err2) {
            stick.style.transform = 'translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0)';
          }
          if (inner) spring(inner, { scale: [1.16, 1] }, { stiffness: 460, damping: 17 });
          window.setTimeout(function () { stickDragged = false; }, 120);
        }
        stick.addEventListener('pointerup', release);
        stick.addEventListener('pointercancel', release);
        stick.addEventListener('dblclick', function (e) {
          e.preventDefault();
          pos.x = 0; pos.y = 0;
          try { M.animate(stick, { x: 0, y: 0 }, { type: 'spring', stiffness: 260, damping: 18 }); } catch (err) {}
        });
      });
    })();

    /* ---------- Reduced motion / no-GSAP static mode ---------- */
    if (!animated) {
      var dotsStatic = [
        [$('.vk-map__dot--red', wall), 610, 330],
        [$('.vk-map__dot--acid', wall), 760, 440],
        [$('.vk-map__dot--bone', wall), 300, 470]
      ];
      dotsStatic.forEach(function (d) {
        if (d[0]) { d[0].setAttribute('cx', d[1]); d[0].setAttribute('cy', d[2]); }
      });
      if (playBtn) {
        playBtn.disabled = true;
        playBtn.setAttribute('aria-label', 'Animation disabled by reduced-motion preference');
      }
      if (playIco) playIco.textContent = '■';
      if (playTxt) playTxt.textContent = 'Motion off';
      if (scrub) {
        scrub.setAttribute('tabindex', '-1');
        scrub.setAttribute('aria-disabled', 'true');
        scrub.style.pointerEvents = 'none';
        scrub.style.opacity = '0.45';
      }
      actBtns.forEach(function (b) {
        b.addEventListener('click', function () {
          var i = parseInt(b.getAttribute('data-vk-go'), 10) || 0;
          showActStatic(i);
        });
      });
      showActStatic(0);
      return;
    }

    /* ============================================================
       GSAP master timeline — 3 acts × 8s = 24s, looping
       ============================================================ */
    var tagK = $('.vk-tag__k', wall), tagSub = $('.vk-tag__sub', wall), tagMeta = $('.vk-tag__meta', wall);
    var hazard = $('.vk-tag__hazard', wall);
    var splatA = $('.vk-splat--a', wall), splatB = $('.vk-splat--b', wall);
    var scribble = $('.vk-tag__scribble path', wall);
    var scribbleLen = 900;
    if (scribble) { try { scribbleLen = scribble.getTotalLength(); } catch (eS) {} }
    var sticksEls = $$('[data-vk-drag]', wall);

    var disc = $('.vk-disc', wall), discCore = $('.vk-disc i', wall);
    var mqTrack = $$('.vk-mq__t', wall);
    var rhythmMeta = $('.vk-rhythm__meta', wall), rhythmStamp = $('.vk-rhythm__stamp', wall);
    var bpmState = { v: 112 };

    var routeA = $('#vkRouteA', wall), routeB = $('#vkRouteB', wall);
    var lenA = 1700, lenB = 1200;
    if (routeA) { try { lenA = routeA.getTotalLength(); } catch (eA) {} }
    if (routeB) { try { lenB = routeB.getTotalLength(); } catch (eB) {} }
    var mapGridEl = $('.vk-map__grid', wall);
    var mapStops = $$('.vk-map__stops circle', wall);
    var mapLabels = $$('.vk-map__labels text', wall);
    var dotRed = $('.vk-map__dot--red', wall), dotAcid = $('.vk-map__dot--acid', wall), dotBone = $('.vk-map__dot--bone', wall);
    var cityDots = [dotRed, dotAcid, dotBone].filter(Boolean);
    var cityKicker = $('.vk-city__title .vk-kicker', wall);
    var cityBigSpans = $$('.vk-city__big span', wall);
    var cityDash = $('.vk-city__big i', wall);
    var citySmall = $('.vk-city__big small', wall);
    var cityP = $('.vk-city__title p', wall);
    var cityChips = $$('.vk-city__chips span', wall);
    var T2 = ACT_LEN, T3 = ACT_LEN * 2;

    function buildTimeline() {
      var t = G.timeline({
        paused: true, repeat: -1,
        onUpdate: function () {
          var time = t.time();
          var idx = clamp(Math.floor(time / ACT_LEN), 0, 2);
          setActiveAct(idx);
          paintProgress(time / TOTAL, time);
        }
      });

      /* ---- act visibility + cross-fades ---- */
      t.set(acts, { autoAlpha: 0 }, 0);
      t.set(acts[0], { autoAlpha: 1 }, 0);
      t.to(acts[0], { autoAlpha: 0, duration: 0.4, ease: 'power2.in' }, 7.62);
      t.set(acts[0], { autoAlpha: 0 }, T2);
      t.set(acts[1], { autoAlpha: 1 }, T2);
      t.to(acts[1], { autoAlpha: 0, duration: 0.4, ease: 'power2.in' }, 15.62);
      t.set(acts[1], { autoAlpha: 0 }, T3);
      t.set(acts[2], { autoAlpha: 1 }, T3);
      t.to(acts[2], { autoAlpha: 0, duration: 0.4, ease: 'power2.in' }, 23.6);

      /* ================= ACT I — TAG (0–8s) ================= */
      var A = 0;
      t.set(tagLetters, { yPercent: 118, opacity: 0, rotate: 9 }, A);
      t.set(tagWord, { skewX: 0 }, A);
      t.set([splatA, splatB].filter(Boolean), { opacity: 0, scale: 0.4, rotation: -38 }, A);
      if (splatB) t.set(splatB, { rotation: 38 }, A);
      t.set(tagK, { opacity: 0, y: 14 }, A);
      t.set(tagSub, { opacity: 0, y: 14 }, A);
      t.set(tagMeta, { opacity: 0, y: 12 }, A);
      if (scribble) t.set(scribble, { strokeDasharray: scribbleLen, strokeDashoffset: scribbleLen }, A);
      t.set(sticksEls, { autoAlpha: 0 }, A);

      if (splatA) t.to(splatA, { opacity: 1, scale: 1, rotation: -14, duration: 0.62, ease: 'back.out(1.7)' }, A + 0.06);
      if (splatB) t.to(splatB, { opacity: 0.92, scale: 1, rotation: 16, duration: 0.62, ease: 'back.out(1.7)' }, A + 0.2);
      if (tagLetters.length) t.to(tagLetters, {
        yPercent: 0, opacity: 1, rotate: 0, duration: 0.62, ease: 'back.out(1.55)', stagger: 0.052
      }, A + 0.14);
      if (scribble) t.to(scribble, { strokeDashoffset: 0, duration: 1.15, ease: 'power2.inOut' }, A + 0.66);
      if (tagK && tagSub && tagMeta) t.to([tagK, tagSub, tagMeta], {
        opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.09
      }, A + 0.45);
      if (hazard) {
        try {
          t.fromTo(hazard, { backgroundPositionX: '0px' }, {
            backgroundPositionX: '120px', duration: 1.2, ease: 'none', repeat: 5, immediateRender: false
          }, A + 0.85);
        } catch (eH) {}
      }
      t.to(sticksEls, { autoAlpha: 1, duration: 0.32, ease: 'power2.out' }, A + 0.92);
      if (tagLetters.length) t.to(tagLetters, {
        yPercent: -7, duration: 0.55, ease: 'sine.inOut', repeat: 7, yoyo: true,
        stagger: { each: 0.075, from: 'center' }
      }, A + 2.55);
      t.to(tagWord, { skewX: -5, duration: 0.72, ease: 'sine.inOut', repeat: 5, yoyo: true }, A + 2.9);
      t.to([splatA, splatB].filter(Boolean), {
        scale: 1.06, duration: 1.35, ease: 'sine.inOut', repeat: 2, yoyo: true, stagger: 0.28
      }, A + 3.1);

      /* ================= ACT II — RHYTHM (8–16s) ================= */
      var B = T2;
      t.set(rhythmMeta, { autoAlpha: 0, x: -20 }, B);
      t.set(rhythmStamp, { autoAlpha: 0, scale: 0.55 }, B);
      t.set(beats, { backgroundColor: 'rgba(233, 228, 216, 0.18)', scaleY: 1 }, B);
      if (disc) t.set(disc, { scale: 0.55, opacity: 0, rotation: 0 }, B);

      t.to(rhythmMeta, { autoAlpha: 1, x: 0, duration: 0.55, ease: 'power3.out' }, B + 0.05);
      t.to(rhythmStamp, { autoAlpha: 1, scale: 1, duration: 0.55, ease: 'back.out(1.8)', clearProps: 'transform' }, B + 0.22);
      if (disc) {
        t.to(disc, { opacity: 1, scale: 1, duration: 0.65, ease: 'back.out(1.6)' }, B + 0.08);
        t.fromTo(disc, { rotation: 0 }, { rotation: 360, duration: 7.45, ease: 'none' }, B + 0.22);
      }
      if (discCore) {
        t.fromTo(discCore, { scale: 1 }, {
          scale: 1.22, duration: 0.234, ease: 'sine.inOut', repeat: 25, yoyo: true, immediateRender: false
        }, B + 0.4);
      }

      /* infinite-feel marquee rows (both directions) */
      var mqCfg = [
        { dur: 2.1, dir: -1 }, { dur: 2.7, dir: 1 }, { dur: 1.8, dir: -1 }, { dur: 2.3, dir: 1 }
      ];
      mqTrack.forEach(function (track, mi) {
        var cfg = mqCfg[mi % mqCfg.length];
        var rev = cfg.dir > 0;
        t.fromTo(track, { xPercent: rev ? -50 : 0 }, {
          xPercent: rev ? 0 : -50, duration: cfg.dur, ease: 'none',
          repeat: Math.ceil(7.55 / cfg.dur) - 1
        }, B + 0.05 + mi * 0.03);
      });

      /* equaliser — 28 bars, each with its own rhythm */
      delayBars.forEach(function (bar, idx) {
        var lo = 0.16 + ((idx * 37) % 10) / 10 * 0.22;
        var hi = 0.64 + ((idx * 53) % 10) / 10 * 0.55;
        var dur = 0.16 + ((idx * 29) % 10) / 10 * 0.2;
        t.fromTo(bar, { scaleY: lo }, {
          scaleY: hi, duration: dur, ease: 'sine.inOut', repeat: 18, yoyo: true, immediateRender: false
        }, B + 0.08 + (idx % 8) * 0.015);
      });

      /* 16-beat step sequencer (128 BPM → 0.46875s per beat) */
      beats.forEach(function (beat, i) {
        t.fromTo(beat,
          { backgroundColor: '#ff2e1f', scaleY: 2, boxShadow: '0 0 12px rgba(255,46,31,0.95)' },
          {
            backgroundColor: 'rgba(233, 228, 216, 0.22)', scaleY: 1,
            boxShadow: '0 0 0 rgba(255,46,31,0)', duration: 0.3, ease: 'power2.out', immediateRender: false
          }, B + 0.2 + i * 0.46875);
      });

      /* BPM counter */
      t.fromTo(bpmState, { v: 112 }, {
        v: 128, duration: 2.4, ease: 'power2.out', immediateRender: false,
        onUpdate: function () { if (bpmEl) bpmEl.textContent = String(Math.round(bpmState.v)); }
      }, B + 0.08);

      /* ================= ACT III — CITY (16–24s) ================= */
      var C = T3;
      t.set(cityDots, { opacity: 0 }, C);
      t.set(mapStops, { opacity: 0, scale: 0 }, C);
      t.set(mapLabels, { opacity: 0 }, C);
      if (routeA) t.set(routeA, { strokeDasharray: lenA, strokeDashoffset: lenA }, C);
      if (routeB) t.set(routeB, { strokeDasharray: lenB, strokeDashoffset: lenB }, C);
      t.set([cityKicker, cityDash, citySmall, cityP].filter(Boolean), { opacity: 0, y: 22 }, C);
      t.set(cityBigSpans, { opacity: 0, y: 46 }, C);
      t.set(cityChips, { opacity: 0, y: 14 }, C);

      if (mapGridEl) t.fromTo(mapGridEl, { opacity: 0.25 }, { opacity: 1, duration: 0.8, ease: 'power2.out', immediateRender: false }, C + 0.02);
      if (routeA) t.to(routeA, { strokeDashoffset: 0, duration: 1.9, ease: 'power2.inOut' }, C + 0.06);
      if (routeB) t.to(routeB, { strokeDashoffset: 0, duration: 1.9, ease: 'power2.inOut' }, C + 0.34);
      if (mapStops.length) t.to(mapStops, {
        opacity: 1, scale: 1, duration: 0.48, ease: 'back.out(2.4)', stagger: 0.11
      }, C + 0.52);
      if (mapLabels.length) t.to(mapLabels, { opacity: 1, duration: 0.5, ease: 'power2.out', stagger: 0.08 }, C + 0.92);

      if (cityKicker) t.to(cityKicker, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }, C + 0.1);
      if (cityBigSpans.length) t.to(cityBigSpans, {
        opacity: 1, y: 0, duration: 0.7, ease: 'expo.out', stagger: 0.09
      }, C + 0.18);
      if (cityDash) t.to(cityDash, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }, C + 0.32);
      if (citySmall) t.to(citySmall, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }, C + 0.42);
      if (cityP) t.to(cityP, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }, C + 0.46);
      if (cityChips.length) t.to(cityChips, {
        opacity: 1, y: 0, duration: 0.45, ease: 'power3.out', stagger: 0.07
      }, C + 0.58);

      /* rolling route dots via MotionPathPlugin */
      if (MP) {
        if (dotRed && routeA) {
          t.to(dotRed, {
            motionPath: { path: routeA, align: routeA, alignOrigin: [0.5, 0.5] },
            duration: 5.9, ease: 'none'
          }, C + 1.18);
        }
        if (dotAcid && routeB) {
          t.to(dotAcid, {
            motionPath: { path: routeB, align: routeB, alignOrigin: [0.5, 0.5] },
            duration: 5.3, ease: 'none'
          }, C + 1.34);
        }
        if (dotBone && routeA) {
          t.to(dotBone, {
            motionPath: { path: routeA, align: routeA, alignOrigin: [0.5, 0.5] },
            duration: 4.7, ease: 'none'
          }, C + 1.62);
        }
        t.to(cityDots, { opacity: 1, duration: 0.3, ease: 'power1.out', stagger: 0.1 }, C + 1.12);
      } else {
        /* no MotionPathPlugin: place the dots as live markers on the routes */
        var statics = [[dotRed, 610, 330], [dotAcid, 760, 440], [dotBone, 300, 470]];
        statics.forEach(function (s) {
          if (s[0]) { s[0].setAttribute('cx', s[1]); s[0].setAttribute('cy', s[2]); }
        });
        t.to(cityDots, { opacity: 1, duration: 0.35, stagger: 0.1 }, C + 1.7);
      }

      t.set({}, {}, TOTAL);
      return t;
    }

    tl = buildTimeline();
    tl.progress(0.00001);
    tl.pause();
    playing = false;
    renderPlayState();
    setActiveAct(0);
    paintProgress(0, 0);

    /* ---------- transport: play / pause ---------- */
    if (playBtn) {
      playBtn.addEventListener('click', function () {
        spring(playBtn, { scale: [0.92, 1] });
        setPlaying(!playing, true);
      });
    }

    /* ---------- transport: act jump (tweened timeline seek) ---------- */
    function goAct(i) {
      i = clamp(i, 0, 2);
      if (scrub && scrub.classList.contains('is-scrubbing')) return;
      var targetP = clamp((i * ACT_LEN + 0.02) / TOTAL, 0.0001, 0.998);
      var wasPlaying = playing || !!jumpTl;
      if (jumpTl) { jumpTl.kill(); jumpTl = null; }
      tl.pause();
      playing = false;
      var proxy = { p: tl.progress() };
      jumpTl = G.to(proxy, {
        p: targetP, duration: 0.62, ease: 'power2.inOut',
        onUpdate: function () {
          tl.progress(proxy.p);
          var time = tl.time();
          setActiveAct(clamp(Math.floor(time / ACT_LEN), 0, 2));
          paintProgress(proxy.p, time);
        },
        onComplete: function () {
          jumpTl = null;
          if (wasPlaying && inView) {
            setPlaying(true);
          } else {
            playing = false;
            tl.pause();
            renderPlayState();
          }
        }
      });
    }
    actBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        spring(b, { scale: [0.93, 1] });
        goAct(parseInt(b.getAttribute('data-vk-go'), 10) || 0);
      });
    });

    /* ---------- transport: scrubber ---------- */
    if (scrub) {
      var scrubbing = false, resumeAfter = false;
      function seekTo(p) {
        p = clamp(p, 0, 0.9995);
        tl.progress(p);
        var time = tl.time();
        setActiveAct(clamp(Math.floor(time / ACT_LEN), 0, 2));
        paintProgress(p, time);
      }
      function pFromEvent(e) {
        var r = scrub.getBoundingClientRect();
        return clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 0.9995);
      }
      scrub.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button !== 0) return;
        scrubbing = true;
        if (jumpTl) { jumpTl.kill(); jumpTl = null; }
        resumeAfter = playing;
        playing = false;
        tl.pause();
        renderPlayState();
        scrub.classList.add('is-scrubbing');
        try { scrub.setPointerCapture(e.pointerId); } catch (err) {}
        seekTo(pFromEvent(e));
        e.preventDefault();
      });
      scrub.addEventListener('pointermove', function (e) {
        if (!scrubbing) return;
        seekTo(pFromEvent(e));
      });
      function endScrub(e) {
        if (!scrubbing) return;
        scrubbing = false;
        scrub.classList.remove('is-scrubbing');
        try { scrub.releasePointerCapture(e.pointerId); } catch (err) {}
        if (resumeAfter && inView) {
          setPlaying(true);
        } else {
          playing = false;
          tl.pause();
          renderPlayState();
        }
      }
      scrub.addEventListener('pointerup', endScrub);
      scrub.addEventListener('pointercancel', endScrub);
      scrub.addEventListener('keydown', function (e) {
        var d = 0;
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') d = e.shiftKey ? 0.05 : 0.0125;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') d = -(e.shiftKey ? 0.05 : 0.0125);
        else return;
        e.preventDefault();
        if (jumpTl) { jumpTl.kill(); jumpTl = null; }
        var p = clamp(tl.progress() + d, 0, 0.9995);
        tl.pause();
        playing = false;
        userPaused = true;
        renderPlayState();
        seekTo(p);
      });
    }

    /* ---------- ScrollTrigger: autoplay when wall is in view + section reveals ---------- */
    if (ST) {
      try {
        ST.create({
          trigger: wall,
          start: 'top 82%',
          end: 'bottom 14%',
          onToggle: function (self) {
            inView = self.isActive;
            if (!tl) return;
            if (self.isActive) {
              if (!userPaused && !scrubbing && !jumpTl) setPlaying(true);
            } else if (playing) {
              setPlaying(false);
            }
          }
        });
        G.from('.flagship--vk .flagship__lead > *', {
          y: 30, autoAlpha: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out',
          scrollTrigger: { trigger: '.flagship--vk', start: 'top 74%', once: true }
        });
        G.from('.flagship--vk .flagship__aside', {
          y: 24, autoAlpha: 0, duration: 0.7, delay: 0.12, ease: 'power3.out',
          scrollTrigger: { trigger: '.flagship--vk', start: 'top 74%', once: true }
        });
        G.from('.flagship--vk .flagship__foot > div', {
          y: 18, autoAlpha: 0, duration: 0.5, stagger: 0.06, ease: 'power2.out',
          scrollTrigger: { trigger: '.flagship--vk .flagship__foot', start: 'top 90%', once: true }
        });
      } catch (eST) {}
    } else {
      inView = true;
      setPlaying(true);
    }
  }


  /* ============================================================
     03 — UNSUPERVISED (generative poster engine)
     ============================================================ */
  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function initUnsupervised() {
    var machine = $('[data-us]');
    if (!machine) return;
    var poster = $('#usPoster');
    if (!poster) return;
    var wrap = $('#usPosterWrap') || poster.parentElement;
    var shapeEl = $('.us-shape', poster);
    var wordEl = $('[data-us-word]', poster);
    var scriptEl = $('[data-us-script]', poster);
    var subEl = $('[data-us-sub]', poster);
    var numEl = $('[data-us-num]', poster);
    var stampEl = $('[data-us-stamp]', poster);
    var bandEl = $('.us-band', poster);
    var seedEl = $('[data-us-seed]', poster);
    var dateEl = $('[data-us-date]', poster);
    var seedTxt = $('#usSeedTxt');
    var chaos = $('#usChaos');
    var chaosOut = $('#usChaosOut');
    var rollBtn = $('#usRoll');
    var copyBtn = $('#usCopy');
    var logEl = $('#usLog');
    var moodBtns = $$('.us-mood[data-us-mood]', machine);

    var US_DEFAULT = {
      word: 'NOISE', script: 'is a language', sub: 'A STUDY IN<br>CONTROLLED NOISE',
      num: '01', stamp: 'NO HUMAN<br>HAND', stampSym: '✳', date: 'DEC 2026', shape: 'disc'
    };
    var US_WORDS = ['SIGNAL', 'STATIC', 'DESIRE', 'GLITCH', 'HEAT', 'GHOST', 'ORBIT', 'VELVET', 'FAULT', 'PULSE', 'RITUAL', 'MIRAGE', 'ECHO', 'SURFACE', 'LUCID', 'FERAL'];
    var US_SCRIPTS = ['is a feeling', 'eats structure', 'has a pulse', 'is not a bug', 'is a strategy', 'wants out', 'knows your name', 'never sleeps', 'is a verb', 'tastes electric', 'forgets you', 'is a language'];
    var US_SUBS = ['NOTES FROM<br>THE MACHINE', 'NO PERMISSION<br>REQUIRED', 'PRINTED ON<br>PURE INSTINCT', 'DESIGNED BY<br>NOBODY', 'A POSTER FOR<br>NO REASON', 'A STUDY IN<br>CONTROLLED NOISE', 'LOUD BY<br>ACCIDENT'];
    var US_STAMPS = [
      ['NO HUMAN<br>HAND', '✳'], ['NO BRIEF<br>NO FEAR', '✦'], ['MACHINE<br>MADE', '●'],
      ['UNPAID<br>UNBOTHERED', '◆'], ['NO CLIENT<br>NO MERCY', '✺'], ['PRINTED<br>BY INSTINCT', '✳']
    ];
    var US_SHAPES = ['disc', 'square', 'arch', 'burst', 'blob'];
    var US_LAYOUTS = ['split', 'offset', 'diagonal', 'corner', 'overlap'];
    var US_MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

    var state = { seed: 0, mood: 'acid', chaos: 62, count: 1 };
    var content = US_DEFAULT;
    var layoutName = 'split';
    var rollTl = null;
    var copyTimer = 0;

    function contentFor(seed) {
      if (seed === 0) {
        return {
          word: US_DEFAULT.word, script: US_DEFAULT.script, sub: US_DEFAULT.sub,
          num: US_DEFAULT.num, stamp: US_DEFAULT.stamp, stampSym: US_DEFAULT.stampSym,
          date: US_DEFAULT.date, shape: US_DEFAULT.shape
        };
      }
      var r = mulberry32((Math.imul(seed + 1, 0x9E3779B1) ^ 0x85EBCA6B) >>> 0);
      var word = US_WORDS[Math.floor(r() * US_WORDS.length)];
      var script = US_SCRIPTS[Math.floor(r() * US_SCRIPTS.length)];
      if (script === 'is a language' && word === 'NOISE') script = 'is a feeling';
      var sub = US_SUBS[1 + Math.floor(r() * (US_SUBS.length - 1))];
      var num = pad(1 + Math.floor(r() * 99), 2);
      var st = US_STAMPS[Math.floor(r() * US_STAMPS.length)];
      var mi = Math.floor(r() * US_MONTHS.length);
      var yr = 2026 + Math.floor(r() * 2);
      return {
        word: word, script: script, sub: sub, num: num,
        stamp: st[0], stampSym: st[1], date: US_MONTHS[mi] + ' ' + yr,
        shape: US_SHAPES[Math.floor(r() * US_SHAPES.length)]
      };
    }

    function layoutNameFor(seed) {
      if (seed === 0) return 'split';
      var r = mulberry32(((Math.imul(seed + 7, 7919) + 3) >>> 0));
      return US_LAYOUTS[Math.floor(r() * US_LAYOUTS.length)];
    }

    /* Deterministic composition for a seed × chaos level. */
    function layoutFor(seed, chaosVal, c) {
      var k = clamp(chaosVal, 0, 100) / 100;
      var r = mulberry32((Math.imul(seed + 1, 0x45D9F3B) ^ 0x85EBCA6B) >>> 0);
      function sym() { return r() * 2 - 1; }
      var baseWS = c.word.length <= 5 ? 31 : c.word.length <= 6 ? 26.2 : 22.2;
      var baseTS = c.script.length <= 11 ? 13.4 : c.script.length <= 14 ? 10.8 : 9.6;
      var ws = baseWS * (1 + sym() * 0.08 * k);
      var wx = clamp(4.8 + sym() * 8.5 * k - 2.2 * k, -4.5, 10.5);
      var wy = clamp(15.2 + sym() * 5.5 * k + 4.8 * k * Math.abs(sym()), 11, 27);
      var wr = sym() * 10 * k;
      var wk = sym() * 3.6 * k;
      var shs = clamp(40 + sym() * 7 * k, 30, 50);
      var shx = clamp(52 + sym() * 13 * k, 33, 64);
      var shy = clamp(15 + sym() * 7 * k, 7, 26);
      var shr = sym() * 38 * k;
      var ts = baseTS * (1 + sym() * 0.08 * k);
      var tx = clamp(6.0 + sym() * 7 * k - 1.0 * k, 2.4, 11.5);
      var ty = clamp(55 + sym() * 5.5 * k + 4.5 * k, 48, 68);
      var tr = sym() * 5.5 * k;
      var ux = clamp(6.0 + sym() * 7 * k - 1.0 * k, 2.4, 13);
      var uy = clamp(65.5 + sym() * 5 * k + 6.5 * k, 61, 83);
      var nx = clamp(62 + sym() * 16 * k, 48, 82);
      var ny = clamp(57.5 + sym() * 11 * k, 47, 80);
      var nr = sym() * 11 * k;
      var sty = clamp(17 + sym() * 9 * k, 8, 31);
      var str = 12 + sym() * 28 * k;
      var br = -4 + sym() * 4.5 * k;
      return {
        wx: wx, wy: wy, ws: ws, wr: wr, wk: wk,
        shx: shx, shy: shy, shs: shs, shr: shr,
        tx: tx, ty: ty, ts: ts, tr: tr,
        ux: ux, uy: uy, nx: nx, ny: ny, nr: nr,
        sty: sty, str: str, br: br
      };
    }

    function cqw(v) { return v.toFixed(2) + 'cqw'; }

    function updateLayout() {
      var L = layoutFor(state.seed, state.chaos, content);
      if (chaos) chaos.style.setProperty('--us-chaos', String(state.chaos));
      if (chaosOut) chaosOut.textContent = state.chaos + '%';
      poster.style.setProperty('--us-chaos', String(state.chaos));
      if (wordEl) {
        wordEl.style.setProperty('--wx', cqw(L.wx));
        wordEl.style.setProperty('--wy', cqw(L.wy));
        wordEl.style.setProperty('--ws', cqw(L.ws));
        wordEl.style.setProperty('--wr', L.wr.toFixed(2) + 'deg');
        wordEl.style.setProperty('--wk', L.wk.toFixed(2) + 'deg');
      }
      if (shapeEl) {
        shapeEl.style.setProperty('--shx', cqw(L.shx));
        shapeEl.style.setProperty('--shy', cqw(L.shy));
        shapeEl.style.setProperty('--shs', cqw(L.shs));
        shapeEl.style.setProperty('--shr', L.shr.toFixed(2) + 'deg');
      }
      if (scriptEl) {
        scriptEl.style.setProperty('--tx', cqw(L.tx));
        scriptEl.style.setProperty('--ty', cqw(L.ty));
        scriptEl.style.setProperty('--ts', cqw(L.ts));
        scriptEl.style.setProperty('--tr', L.tr.toFixed(2) + 'deg');
      }
      if (subEl) {
        subEl.style.setProperty('--ux', cqw(L.ux));
        subEl.style.setProperty('--uy', cqw(L.uy));
      }
      if (numEl) {
        numEl.style.setProperty('--nx', cqw(L.nx));
        numEl.style.setProperty('--ny', cqw(L.ny));
        numEl.style.setProperty('--nr', L.nr.toFixed(2) + 'deg');
      }
      if (stampEl) {
        stampEl.style.setProperty('--sty', cqw(L.sty));
        stampEl.style.setProperty('--str', L.str.toFixed(2) + 'deg');
      }
      if (bandEl) bandEl.style.setProperty('--br', L.br.toFixed(2) + 'deg');
    }

    function updateAria() {
      poster.setAttribute('aria-label', 'Generated poster: ' + content.word + ' — ' + content.script +
        ' (seed ' + pad(state.seed, 4) + ', ' + state.mood + ' mood, ' + state.chaos + '% chaos)');
    }

    function updateMoodButtons() {
      moodBtns.forEach(function (b) {
        var on = b.getAttribute('data-us-mood') === state.mood;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }

    function updateLog() {
      if (logEl) {
        logEl.textContent = 'Poster #' + pad(state.count, 4) + ' — ' + layoutName + ' / ' + content.word + ' / ' + state.mood;
      }
    }

    function applyContent() {
      poster.dataset.shape = content.shape;
      poster.dataset.palette = state.mood;
      poster.dataset.layout = layoutName;
      if (wordEl) wordEl.textContent = content.word;
      if (scriptEl) scriptEl.innerHTML = '<em>' + content.script + '</em>';
      if (subEl) subEl.innerHTML = content.sub;
      if (numEl) numEl.textContent = content.num;
      if (stampEl) stampEl.innerHTML = '<span>' + content.stamp + '</span><i>' + content.stampSym + '</i>';
      if (seedEl) seedEl.textContent = 'S-' + pad(state.seed, 4);
      if (dateEl) dateEl.textContent = content.date;
      if (seedTxt) seedTxt.textContent = 'SEED ' + pad(state.seed, 4);
      updateMoodButtons();
      updateLayout();
      updateAria();
      updateLog();
    }

    function nextSeed() {
      /* Pick a fresh seed whose poster differs from the current one — no twin rolls. */
      var ns = state.seed, nc = content;
      for (var tries = 0; tries < 16; tries++) {
        ns = state.seed;
        while (ns === state.seed) ns = Math.floor(Math.random() * 10000);
        nc = contentFor(ns);
        if (nc.word !== content.word && nc.script !== content.script) break;
      }
      return { seed: ns, content: nc };
    }

    function roll(animate) {
      var pick = nextSeed();
      state.seed = pick.seed;
      state.count += 1;
      content = pick.content;
      layoutName = layoutNameFor(state.seed);

      var doAnim = animate !== false && !reduced && !!G;
      if (!doAnim) {
        if (rollTl) {
          rollTl.kill();
          rollTl = null;
          if (G) G.set(poster, { clearProps: 'transform,opacity,visibility,filter' });
        }
        applyContent();
        if (!reduced && M) spring(shapeEl, { scale: [0.5, 1] }, { stiffness: 240, damping: 16 });
        return;
      }

      if (rollTl) {
        rollTl.kill();
        rollTl = null;
        G.set(poster, { clearProps: 'transform,opacity,visibility,filter' });
      }
      rollTl = G.timeline({
        onComplete: function () {
          rollTl = null;
          G.set(poster, { clearProps: 'transform,opacity,visibility,filter' });
        }
      });
      rollTl.to(poster, {
        autoAlpha: 0, xPercent: -5, rotation: -3, scale: 0.94, filter: 'blur(8px)',
        duration: 0.24, ease: 'power2.in'
      }, 0);
      rollTl.add(function () {
        applyContent();
        if (M) {
          spring(shapeEl, { scale: [0.35, 1] }, { stiffness: 230, damping: 15 });
        } else if (shapeEl) {
          rollTl.fromTo(shapeEl, { scale: 0.4 }, { scale: 1, duration: 0.6, ease: 'back.out(2)', immediateRender: false }, 0.02);
        }
      }, 0.24);
      rollTl.fromTo(poster,
        { autoAlpha: 0, xPercent: 7, rotation: 3, scale: 0.92, filter: 'blur(8px)' },
        {
          autoAlpha: 1, xPercent: 0, rotation: 0, scale: 1, filter: 'blur(0px)',
          duration: 0.62, ease: 'expo.out', clearProps: 'transform,opacity,visibility,filter'
        }, 0.24);
      rollTl.fromTo([wordEl, scriptEl, subEl, numEl, stampEl].filter(Boolean),
        { autoAlpha: 0, y: 16 },
        {
          autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.045,
          immediateRender: false, clearProps: 'transform,opacity,visibility'
        }, 0.25);
    }

    /* ---------- bindings ---------- */
    if (rollBtn) {
      rollBtn.addEventListener('click', function () {
        spring(rollBtn, { scale: [0.95, 1] });
        roll(true);
      });
    }
    if (chaos) {
      chaos.addEventListener('input', function () {
        state.chaos = clamp(parseInt(chaos.value, 10) || 0, 0, 100);
        updateLayout();
        updateAria();
      });
    }
    moodBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var mood = btn.getAttribute('data-us-mood') || 'acid';
        spring(btn, { scale: [0.93, 1] });
        if (mood === state.mood) return;
        state.mood = mood;
        poster.dataset.palette = mood;
        updateMoodButtons();
        updateAria();
        updateLog();
        if (!reduced) {
          if (M) spring(shapeEl, { scale: [0.84, 1] }, { stiffness: 300, damping: 17 });
          else if (G) G.fromTo(wrap, { rotation: -1.6 }, { rotation: 0, duration: 0.5, ease: 'back.out(2.2)' });
        }
      });
    });
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var text = 'S-' + pad(state.seed, 4);
        function done(ok) {
          copyBtn.classList.toggle('is-copied', ok);
          copyBtn.textContent = ok ? 'Copied ✓' : 'Copy failed';
          window.clearTimeout(copyTimer);
          copyTimer = window.setTimeout(function () {
            copyBtn.classList.remove('is-copied');
            copyBtn.textContent = 'Copy seed';
          }, 1500);
        }
        function fallback() {
          var ok = false;
          try {
            var ta = doc.createElement('textarea');
            ta.value = text;
            ta.setAttribute('readonly', '');
            ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
            doc.body.appendChild(ta);
            ta.select();
            ok = doc.execCommand('copy');
            ta.remove();
          } catch (err) { ok = false; }
          done(ok);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
        } else {
          fallback();
        }
      });
    }

    /* Space / Enter rolls the machine while the section is on screen. */
    doc.addEventListener('keydown', function (e) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key !== ' ' && e.key !== 'Enter' && e.key !== 'Spacebar') return;
      if (doc.body.classList.contains('modal-open') || doc.body.classList.contains('menu-open')) return;
      var tgt = e.target;
      if (tgt && tgt.closest && tgt.closest('input, textarea, select, button, a, [role="button"], [role="slider"], [role="tab"], [contenteditable="true"]')) return;
      var rect = machine.getBoundingClientRect();
      var vh = window.innerHeight || doc.documentElement.clientHeight;
      var inMachine = tgt && tgt.closest && tgt.closest('.us-machine');
      var visible = rect.top < vh * 0.72 && rect.bottom > vh * 0.32;
      if (!inMachine && !visible) return;
      e.preventDefault();
      roll(true);
    });

    /* ---------- first render (matches the static HTML defaults) ---------- */
    content = contentFor(0);
    layoutName = layoutNameFor(0);
    applyContent();

    /* ---------- ScrollTrigger: chapter entrance ---------- */
    if (G && ST && !reduced) {
      try {
        G.from(wrap, {
          y: 46, rotation: 5, autoAlpha: 0, duration: 0.9, ease: 'expo.out',
          scrollTrigger: { trigger: '.us-machine', start: 'top 80%', once: true }
        });
        G.from('.us-panel > *', {
          y: 22, autoAlpha: 0, duration: 0.55, stagger: 0.06, ease: 'power3.out',
          scrollTrigger: { trigger: '.us-machine', start: 'top 80%', once: true }
        });
      } catch (eU) {}
    }
  }

  /* ============================================================
     BOOT
     ============================================================ */
  function boot() {
    try { initHypergrid(); } catch (e1) { if (window.console) console.error('HYPERGRID:', e1); }
    try { initVektor(); } catch (e2) { if (window.console) console.error('VEKTOR:', e2); }
    try { initUnsupervised(); } catch (e3) { if (window.console) console.error('UNSUPERVISED:', e3); }
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
