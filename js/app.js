/* ============================================================
   app.js — Anubhav portfolio interactions
   ============================================================ */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var body = doc.body;
  var $ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var pad2 = function (n) { return String(n).padStart(2, '0'); };
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reducedMotion = reduceQuery.matches;

  /* ---------------- 1. Loader ---------------- */
  var loader = $('#loader');
  var loaderPct = $('#loaderPct');
  var loaderBar = $('#loaderBar');

  function finishLoader() {
    if (loaderPct) loaderPct.textContent = '100';
    if (loaderBar) loaderBar.style.width = '100%';
    body.classList.add('is-ready');
    if (loader) {
      loader.classList.add('is-done');
      loader.setAttribute('aria-hidden', 'true');
      window.setTimeout(function () { loader.classList.add('is-gone'); }, 1000);
    }
  }

  if (reducedMotion || !loader) {
    finishLoader();
  } else {
    var loadStart = performance.now();
    var loadDur = 980;
    var stepLoad = function (now) {
      var t = clamp((now - loadStart) / loadDur, 0, 1);
      var eased = 1 - Math.pow(1 - t, 3);
      var v = Math.round(eased * 100);
      if (loaderPct) loaderPct.textContent = String(v).padStart(3, '0');
      if (loaderBar) loaderBar.style.width = (eased * 100).toFixed(1) + '%';
      if (t < 1) requestAnimationFrame(stepLoad);
      else finishLoader();
    };
    requestAnimationFrame(stepLoad);
  }

  /* ---------------- 2. Custom cursor ---------------- */
  (function initCursor() {
    var cursor = $('#cursor');
    var dot = $('#cursorDot');
    var ring = $('#cursorRing');
    var label = $('#cursorLabel');
    if (!cursor || !dot || !ring || !label || !finePointer.matches) return;

    body.classList.add('has-cursor');
    var mx = window.innerWidth / 2, my = window.innerHeight / 2;
    var dx = mx, dy = my, rx = mx, ry = my;
    var labels = { view: 'View case', copy: 'Email', drag: 'Drag', open: 'Open', spray: 'Spray', roll: 'Roll' };

    doc.addEventListener('pointermove', function (e) {
      mx = e.clientX; my = e.clientY;
      cursor.classList.remove('is-hidden');
    }, { passive: true });

    doc.addEventListener('pointerover', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('[data-cursor], a, button') : null;
      cursor.classList.remove('is-link', 'is-label');
      if (!el) { label.textContent = ''; return; }
      var kind = el.getAttribute('data-cursor');
      if (kind && kind !== 'link') {
        label.textContent = labels[kind] || kind;
        cursor.classList.add('is-label');
      } else {
        label.textContent = '';
        cursor.classList.add('is-link');
      }
    });

    doc.addEventListener('pointerdown', function () { cursor.classList.add('is-down'); }, { passive: true });
    doc.addEventListener('pointerup', function () { cursor.classList.remove('is-down'); }, { passive: true });
    root.addEventListener('mouseleave', function () { cursor.classList.add('is-hidden'); });
    root.addEventListener('mouseenter', function () { cursor.classList.remove('is-hidden'); });

    function loop() {
      dx += (mx - dx) * 0.6; dy += (my - dy) * 0.6;
      rx += (mx - rx) * 0.14; ry += (my - ry) * 0.14;
      dot.style.transform = 'translate3d(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px,0) translate(-50%,-50%)';
      ring.style.transform = 'translate3d(' + rx.toFixed(2) + 'px,' + ry.toFixed(2) + 'px,0) translate(-50%,-50%)';
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  })();

  /* ---------------- 3. India clock (IST) ---------------- */
  (function initClock() {
    var full = $('#clock');
    var contact = $('#clockContact');
    var mobile = $('#clockMobile');
    if (!full && !contact && !mobile) return;

    function tick() {
      var hh = '00', mm = '00', ss = '00';
      try {
        var parts = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
        }).formatToParts(new Date());
        var pick = function (type) { var p = parts.filter(function (x) { return x.type === type; })[0]; return p ? p.value : '00'; };
        hh = pick('hour'); mm = pick('minute'); ss = pick('second');
      } catch (err) {
        var d = new Date();
        hh = pad2(d.getHours()); mm = pad2(d.getMinutes()); ss = pad2(d.getSeconds());
      }
      if (full) full.textContent = hh + ':' + mm + ':' + ss;
      if (contact) contact.textContent = hh + ':' + mm + ':' + ss;
      if (mobile) mobile.textContent = hh + ':' + mm;
    }
    tick();
    window.setInterval(tick, 1000);
  })();

  /* ---------------- 4. Mobile menu ---------------- */
  var menuBtn = $('#menuBtn');
  var mobileMenu = $('#mobileMenu');
  var menuOpen = false;

  function setMenu(open) {
    if (!menuBtn || !mobileMenu) return;
    menuOpen = open;
    body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    mobileMenu.setAttribute('aria-hidden', String(!open));
    updateChrome();
  }
  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener('click', function () { setMenu(!menuOpen); });
    $$('a', mobileMenu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  }

  /* ---------------- 5. Chrome: header, progress, hero parallax, band ---------------- */
  var head = $('#siteHead');
  var progressTop = $('#progressTop');
  var hero = $('#hero');
  var band = $('.band');
  var lightSections = [$('#manifesto'), $('#contact')].filter(Boolean);

  function updateChrome() {
    var y = window.scrollY || window.pageYOffset || 0;
    if (head) {
      head.classList.toggle('is-scrolled', y > 24);
      var probe = 42;
      var light = !menuOpen && lightSections.some(function (el) {
        var r = el.getBoundingClientRect();
        return r.top <= probe && r.bottom > probe;
      });
      head.classList.toggle('is-light', light);
    }
    if (progressTop) {
      var max = root.scrollHeight - window.innerHeight;
      var p = max > 0 ? clamp(y / max, 0, 1) : 0;
      progressTop.style.width = (p * 100).toFixed(2) + '%';
    }
    if (hero) hero.style.setProperty('--hero-scroll', (y * 0.5).toFixed(1) + 'px');
    if (band) {
      var br = band.getBoundingClientRect();
      var bp = clamp((window.innerHeight - br.top) / (window.innerHeight + br.height), 0, 1);
      band.style.setProperty('--band-p', bp.toFixed(3));
    }
  }

  /* ---------------- 6. Work archive (flagships live in js/projects.js) ---------------- */
  var archiveCards = $$('.arch__card');
  var archiveArt = { tarmac: 'tarmac', nightshift: 'night', flux: 'flux', nachtlinie: 'nacht' };

  /* ---------------- 7. Manifesto word fill ---------------- */
  var fillText = $('[data-fill-text]');
  var fillWords = fillText ? $$('.w', fillText) : [];
  var lastFilled = -1;

  function updateManifesto(force) {
    if (!fillText || reducedMotion) return;
    var r = fillText.getBoundingClientRect();
    var vh = window.innerHeight;
    var start = vh * 0.84, end = vh * 0.36;
    var raw = clamp((start - r.top) / (r.height * 0.72 + (start - end)), 0, 1);
    var count = Math.min(fillWords.length, Math.round(raw * fillWords.length));
    if (force) lastFilled = -1;
    if (count !== lastFilled) {
      lastFilled = count;
      fillWords.forEach(function (w, i) { w.classList.toggle('is-fill', i < count); });
    }
  }

  /* ---------------- 8. Reveals ---------------- */
  function initReveals() {
    var auto = [
      ['.about__head', 0], ['.about__copy', 120], ['.recognition__head', 0], ['.recognition li', 70],
      ['.manifesto__head', 0], ['.manifesto__foot', 0], ['.services__aside', 0],
      ['.contact__head', 0], ['.contact__title', 80], ['.contact__email', 120], ['.contact__side', 210], ['.contact__foot', 80],
      ['.work__end', 0]
    ];
    auto.forEach(function (pair) {
      $$(pair[0]).forEach(function (el, i) {
        if (el.hasAttribute('data-reveal')) return;
        el.setAttribute('data-reveal', '');
        if (!el.style.getPropertyValue('--d')) {
          el.style.setProperty('--d', (pair[0].indexOf('li') > -1 ? i * pair[1] : pair[1]) + 'ms');
        }
      });
    });

    var revealEls = $$('[data-reveal]');
    var idCard = $('.id-card');
    if (idCard) revealEls.push(idCard);

    if (!('IntersectionObserver' in window) || reducedMotion) {
      revealEls.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ---------------- 9. Counters ---------------- */
  function initCounters() {
    var counters = $$('[data-count]');
    if (!counters.length || reducedMotion || !('IntersectionObserver' in window)) return;
    var fired = false;
    var stats = $('.stats') || counters[0].parentElement;

    function run(el) {
      var target = parseFloat(el.getAttribute('data-count')) || 0;
      var pad = parseInt(el.getAttribute('data-pad') || '0', 10);
      var suffix = el.getAttribute('data-suffix') || '';
      var start = performance.now();
      var dur = 1500;
      function step(now) {
        var t = clamp((now - start) / dur, 0, 1);
        var eased = 1 - Math.pow(1 - t, 4);
        var val = Math.round(target * eased);
        el.textContent = String(val).padStart(pad, '0') + suffix;
        if (t < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && !fired) {
          fired = true;
          counters.forEach(run);
          io.disconnect();
        }
      });
    }, { threshold: 0.35 });
    io.observe(stats);
  }

  /* ---------------- 10. Archive cards: tilt, depth parallax + live props ---------------- */
  (function initArtInteractions() {
    if (!finePointer.matches || reducedMotion) return;

    archiveCards.forEach(function (project) {
      var art = $('.art', project);
      if (!art) return;
      var hasFlux = art.hasAttribute('data-flux');
      var fluxAA = hasFlux ? $('.flux__aa', art) : null;
      var fluxThumb = hasFlux ? $('.flux__thumb', art) : null;
      var fluxW = hasFlux ? $('.flux__wlabel', art) : null;
      var fluxS = hasFlux ? $('.flux__slabel', art) : null;
      var fluxPanel = hasFlux ? $('.flux__panel', art) : null;

      /* NACHTLINIE — the departure board actually counts down while you hover */
      var nachtMinute = $('.nacht__board-main strong', art);
      var nachtValue = nachtMinute ? nachtMinute.firstChild : null;
      var nachtCount = 3;
      var nachtTimer = 0;

      project.addEventListener('pointerenter', function () {
        project.classList.add('is-hover');
        if (nachtMinute && nachtValue && !nachtTimer) {
          nachtTimer = window.setInterval(function () {
            nachtCount = nachtCount > 1 ? nachtCount - 1 : 3;
            nachtValue.nodeValue = '0' + nachtCount;
            nachtMinute.classList.remove('is-tick');
            void nachtMinute.offsetWidth;
            nachtMinute.classList.add('is-tick');
          }, 2500);
        }
      });

      project.addEventListener('pointermove', function (e) {
        var r = project.getBoundingClientRect();
        var nx = clamp((e.clientX - r.left) / r.width, 0, 1);
        var ny = clamp((e.clientY - r.top) / r.height, 0, 1);
        project.classList.add('is-tilting');
        art.style.setProperty('--tilt-x', ((nx - 0.5) * 2.4).toFixed(2));
        art.style.setProperty('--tilt-y', ((ny - 0.5) * 1.8).toFixed(2));
        art.style.setProperty('--px', ((nx - 0.5) * 2).toFixed(3));
        art.style.setProperty('--py', ((ny - 0.5) * 2).toFixed(3));

        if (hasFlux && fluxAA) {
          var pr = (fluxPanel || art).getBoundingClientRect();
          var fx = clamp((e.clientX - pr.left) / pr.width, 0, 1);
          var wght = Math.round(100 + fx * 800);
          fluxAA.style.fontVariationSettings = "'wght' " + wght + ", 'wdth' " + Math.round(125 - fx * 50);
          if (fluxThumb) fluxThumb.style.setProperty('--flux-pos', (10 + fx * 80) + '%');
          if (fluxW) fluxW.textContent = String(wght);
          if (fluxS) fluxS.textContent = (fx * 20 - 10).toFixed(0).padStart(2, '0');
        }
      });

      function resetCard() {
        project.classList.remove('is-tilting', 'is-hover');
        art.style.setProperty('--tilt-x', '0');
        art.style.setProperty('--tilt-y', '0');
        art.style.setProperty('--px', '0');
        art.style.setProperty('--py', '0');
        if (nachtTimer) { window.clearInterval(nachtTimer); nachtTimer = 0; }
        if (nachtValue) nachtValue.nodeValue = '03';
        if (hasFlux && fluxAA) {
          fluxAA.style.fontVariationSettings = '';
          if (fluxThumb) fluxThumb.style.setProperty('--flux-pos', '72%');
          if (fluxW) fluxW.textContent = '800';
          if (fluxS) fluxS.textContent = '-04';
        }
      }

      project.addEventListener('pointerleave', resetCard);
      project.addEventListener('pointercancel', resetCard);
    });
  })();

  /* ---------------- 11. Case study modal ---------------- */
  var CASE_ORDER = ['hypergrid', 'vektor', 'unsupervised', 'tarmac', 'nightshift', 'flux', 'nachtlinie'];
  var CASES = {
    hypergrid: {
      sector: 'Visual identity / Design system',
      title: 'HYPERGRID',
      tagline: 'A museum for the digitally unnatural.',
      facts: [
        ['Client', 'Fictional institute — HYPERGRID, Berlin'],
        ['Year', '2026'],
        ['Role', 'Identity, art direction, type system, wayfinding, front-end'],
        ['Deliverables', 'Poster series, night programme, wayfinding system, 96-page brand book, 48 pictograms, 12-column grid']
      ],
      brief: 'HYPERGRID is a fictional institute for digital culture in Berlin. It needed one identity that could carry a manifesto poster, a night programme, a wayfinding system and a 96-page brand book without looking like four different studios had a go at it. The rule from day one: one grid, five colours, and no boring spreads.',
      did: [
        'Built the whole identity on a single 12-column grid and a five-colour palette: ink, bone, signal red, acid and lilac.',
        'Designed four plates — manifesto, After Dark, wayfinding and the system board — and shipped them as live, switchable specimens.',
        'Set everything in Big Shoulders Display, Space Grotesk, Instrument Serif and IBM Plex Mono, with clear rules for when to use which.',
        'Wrote the plates as a dependency-free front-end, with depth-reactive layers, motion cues and a reduced-motion fallback.'
      ],
      results: [
        ['1 grid', '12 columns holding four plates together'],
        ['5 colours', 'Ink, bone, signal, acid and lilac'],
        ['96 pp', 'Brand book built as one system']
      ]
    },
    vektor: {
      sector: 'Motion design / Urban art',
      title: 'VEKTOR',
      tagline: '48 hours of motion & street culture.',
      facts: [
        ['Client', 'Fictional festival — VEKTOR, Kreuzberg, Berlin'],
        ['Year', '2026'],
        ['Role', 'Art direction, motion design, creative development'],
        ['Stack', 'GSAP 3 (timeline, ScrollTrigger, MotionPath) + Motion 12 / Framer, SVG, CSS']
      ],
      brief: 'VEKTOR is a fictional festival that takes over Kreuzberg for 48 hours of sound, type and speed. It needed a campaign and a live motion wall that could run all weekend without wearing thin. My answer: three acts, one looping wall, and two motion engines sharing the same stage.',
      did: [
        'Art-directed a poster language built from spray splats, peeled stickers, hazard tape and very large type.',
        'Cut a 24-second GSAP timeline in three acts — TAG, RHYTHM, CITY — with a scrub bar and proper act jumping.',
        'Used MotionPathPlugin to roll dots along a stylised Kreuzberg map, and ScrollTrigger to start and pause the wall as it enters the viewport.',
        'Made the wall physical: Motion (Framer) springs drive the draggable stickers, spray bursts, the pointer-reactive ghost word and every button press.'
      ],
      results: [
        ['3 acts', 'Tag, rhythm, city — one 24s loop'],
        ['2 engines', 'GSAP timelines plus Motion springs'],
        ['1 wall', 'Playable, draggable and scrubbable']
      ]
    },
    unsupervised: {
      sector: 'Generative design',
      title: 'UNSUPERVISED',
      tagline: 'No brief. No client. No human hand.',
      facts: [
        ['Client', 'None. Brief: none. Deadline: none.'],
        ['Year', '2026'],
        ['Role', 'Concept, identity, generative engine, copy'],
        ['Stack', 'Vanilla JS, seeded PRNG, GSAP, Motion (Framer), CSS container queries']
      ],
      brief: 'This one is mine. I wanted a project with no client and no rules, so I wrote a poster engine and let it take over. Give it a four-digit seed, pick a mood and set how much chaos you can handle, and it composes a complete poster: headline, script line, number, stamp and shape. I built the rules; I never fully tamed them.',
      did: [
        'Wrote a seeded PRNG engine that turns a four-digit seed into a full poster — word, script line, secondary copy, number, stamp and shape.',
        'Designed four moods — Acid, Night, Lilac and Mono — each with its own contrast and type treatment.',
        'Turned chaos into a dial: at 0% everything snaps to a tidy grid, at 100% type rotates, overlaps and drifts, but it never leaves the sheet.',
        'Sized every piece with CSS container queries, so one composition holds from a 280px poster to a full-bleed screen.'
      ],
      results: [
        ['∞', 'Posters from one rule set'],
        ['4', 'Moods around one chaos dial'],
        ['1', 'Rule: the machine has to feel something']
      ]
    },
    tarmac: {
      sector: 'Headless Shopify / Commerce',
      title: 'TARMAC',
      tagline: 'Drop-day energy, without the crash.',
      facts: [
        ['Client', 'Self-initiated concept — Berlin'],
        ['Year', '2026'],
        ['Role', 'UX / UI, art direction, front-end'],
        ['Stack', 'Headless Shopify, vanilla JS']
      ],
      brief: 'TARMAC is a self-initiated concept for a streetwear label that drops four pieces at a time. I wanted to design the whole ritual around a drop — the teaser, the queue, the cart — and build a storefront that feels like an event rather than a catalogue.',
      did: [
        'Built the storefront around drop windows instead of a permanent catalogue, with a ticket-style RSVP for each release.',
        'Designed product cards that lead with fabric, fit and attitude. Fewer carousels, more proof.',
        'Prototyped a queue-aware cart and a one-screen checkout on headless Shopify.',
        'Wrote a small motion system for launch days: hazard tape, countdowns and the odd red flash.'
      ],
      results: [
        ['4 drops', 'One release window at a time'],
        ['16:10', 'Card art built in CSS, no stock imagery'],
        ['1 screen', 'Concept checkout, no detours']
      ]
    },
    nightshift: {
      sector: 'iOS / SwiftUI',
      title: 'NIGHTSHIFT',
      tagline: "It's 1am. Where do you actually go?",
      facts: [
        ['Client', 'Concept project — Berlin'],
        ['Year', '2026'],
        ['Role', 'Product design, prototyping, design system'],
        ['Platform', 'iOS — SwiftUI']
      ],
      brief: "Most nightlife apps are event listings with a map bolted on. They tell you what's on, not whether it's worth crossing town for. Nightshift is a concept that answers one question quickly: where should I go right now?",
      did: [
        'Mapped the decision down to four signals: rooms open, queue, walk time and music policy.',
        'Designed a live map that weighs those signals and points at one room, not twelve.',
        'Built a dark-first interface that stays readable in a club at 3am.',
        'Prototyped a SwiftUI component library and handed over tokens and motion specs.'
      ],
      results: [
        ['4 signals', 'Rooms, queue, walk time, music'],
        ['3am', 'Dark-first type, designed for the club'],
        ['1 tap', 'Concept path from open room to door']
      ]
    },
    flux: {
      sector: 'Creative development / Typography',
      title: 'FLUX FOUNDRY',
      tagline: 'A typeface you can play like an instrument.',
      facts: [
        ['Client', 'Fictional foundry — Berlin'],
        ['Year', '2025'],
        ['Role', 'Art direction, interaction, creative development'],
        ['Stack', 'Variable fonts, WebGL, vanilla JS']
      ],
      brief: 'Flux Foundry is a fictional variable grotesk with a huge range of weight and width. A static specimen page would flatten that story, so I built a launch site where you can feel the range within three seconds of landing.',
      did: [
        'Art-directed the launch around a single morphing "Aa" glyph.',
        'Built a live type tester that maps cursor position to weight and width axes.',
        'Designed a specimen system that works as a poster, a grid and a website.',
        'Built it as a static front-end with self-hosted fonts and no runtime dependencies.'
      ],
      results: [
        ['100–900', 'Weight axis, mapped to the cursor'],
        ['2 axes', 'Weight and slant on one specimen'],
        ['0 libs', 'Static front-end, self-hosted fonts']
      ]
    },
    nachtlinie: {
      sector: 'React Native / Service design',
      title: 'NACHTLINIE',
      tagline: 'Berlin after midnight, finally legible.',
      facts: [
        ['Client', 'Fictional service — Berlin'],
        ['Year', '2025'],
        ['Role', 'Service design, UI, motion, React Native'],
        ['Platform', 'iOS & Android']
      ],
      brief: "Berlin's night buses keep running while the U-Bahn sleeps, but the information around them is scattered across PDFs, old signs and luck. Nachtlinie is a concept service that pulls the night network into one calm, live interface.",
      did: [
        'Redrew the night network as one diagram you can read at a glance.',
        'Designed a live departure board that puts the next bus first, not the whole timetable.',
        'Built a mobile ticket that works offline for stations with no signal.',
        'Kept the type legible at 3am: high contrast, big numbers, no decoration.'
      ],
      results: [
        ['14 lines', 'One diagram, one glance'],
        ['03 min', 'Next-bus-first board'],
        ['Offline', 'Ticket that survives no signal']
      ]
    }
  };

  var caseModal = $('#caseModal');
  var caseClose = $('#caseClose');
  var caseScroll = $('#caseScroll');
  var caseProgress = $('#caseProgress');
  var caseIdx = 0;
  var caseOpen = false;
  var lastFocus = null;
  var morphGhost = null;
  var morphToken = 0;

  function clearMorph() {
    morphToken++;
    if (morphGhost && morphGhost.parentNode) morphGhost.parentNode.removeChild(morphGhost);
    morphGhost = null;
    if (caseModal) caseModal.classList.remove('is-morphing');
  }

  function revealCase(instantArt) {
    if (!caseModal) return;
    caseModal.classList.remove('is-revealed');
    caseModal.classList.toggle('has-morphed', !!instantArt);
    void caseModal.offsetWidth;
    caseModal.classList.add('is-revealed');
  }

  /* Where the artwork lives outside the modal — used as the flight origin */
  function sourceArtFor(id) {
    if (archiveArt[id]) return $('.arch__card .art[data-art="' + archiveArt[id] + '"]');
    var section = $('#project-' + id);
    if (!section) return null;
    var sel = id === 'hypergrid' ? '.hg-stage' : id === 'vektor' ? '.vk-wall' : id === 'unsupervised' ? '.us-stage' : null;
    return sel ? $(sel, section) : null;
  }

  function runCaseMorph(id, done) {
    var src = sourceArtFor(id);
    var target = $('#caseArt');
    if (!src || !target) { done(); return; }
    var sr = src.getBoundingClientRect();
    var tr = target.getBoundingClientRect();
    if (sr.width < 20 || sr.height < 20 || tr.width < 20 || tr.height < 20) { done(); return; }

    /* Fly a copy of the modal artwork, laid out at its final size, then scale it
       down to the clicked card and back up. The landing is pixel-identical. */
    var artClone = (target.firstElementChild || src).cloneNode(true);
    artClone.removeAttribute('data-tilt');
    artClone.removeAttribute('data-flux');
    artClone.removeAttribute('aria-label');
    artClone.removeAttribute('data-art');
    artClone.querySelectorAll('.liquid-reveal').forEach(function (el) { el.remove(); });
    artClone.querySelectorAll('[id]').forEach(function (el) { el.removeAttribute('id'); });

    var ghost = doc.createElement('div');
    ghost.className = 'case__art case-morph';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.cssText =
      'position:fixed;left:' + tr.left + 'px;top:' + tr.top + 'px;' +
      'width:' + tr.width + 'px;height:' + tr.height + 'px;margin:0;' +
      'z-index:650;pointer-events:none;transform-origin:0 0;' +
      'overflow:hidden;will-change:transform;';
    ghost.appendChild(artClone);
    doc.body.appendChild(ghost);
    morphGhost = ghost;

    var dx = sr.left - tr.left;
    var dy = sr.top - tr.top;
    var sx = sr.width / tr.width;
    var sy = sr.height / tr.height;
    var token = morphToken;
    var finished = false;

    function finish() {
      if (finished || token !== morphToken) return;
      finished = true;
      clearMorph();
      done(true);
    }

    if (typeof ghost.animate === 'function') {
      var anim = ghost.animate([
        { transform: 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(' + sx + ',' + sy + ')', easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
        { transform: 'translate3d(0,0,0) scale(1,1)' }
      ], { duration: 780, fill: 'forwards' });
      anim.onfinish = finish;
      anim.oncancel = finish;
      window.setTimeout(finish, 1000);
    } else {
      finish();
    }
  }

  function fillCase(id) {
    var c = CASES[id];
    if (!c || !caseModal) return;
    if (caseProgress) caseProgress.style.transform = 'scaleX(0)';
    $('#caseIndex').textContent = 'Case ' + pad2(caseIdx + 1) + ' / ' + pad2(CASE_ORDER.length);
    $('#caseSector').textContent = c.sector;
    $('#caseTitle').textContent = c.title;
    $('#caseTagline').textContent = c.tagline;
    $('#caseBrief').textContent = c.brief;
    $('#caseFacts').innerHTML = c.facts.map(function (f) {
      return '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>';
    }).join('');
    $('#caseDid').innerHTML = c.did.map(function (d) { return '<li>' + d + '</li>'; }).join('');
    $('#caseResults').innerHTML = c.results.map(function (r) {
      return '<div class="case__result"><strong>' + r[0] + '</strong><span>' + r[1] + '</span></div>';
    }).join('');

    var nextId = CASE_ORDER[(caseIdx + 1) % CASE_ORDER.length];
    var nextLabel = $('.case__next-label', caseModal);
    if (nextLabel) nextLabel.textContent = CASES[nextId].title;

    var artHost = $('#caseArt');
    if (artHost) {
      var clone = null;
      var isFlagship = id === 'hypergrid' || id === 'vektor' || id === 'unsupervised';
      if (isFlagship) {
        var section = $('#project-' + id);
        var selector = id === 'hypergrid' ? '.hg-stage' : id === 'vektor' ? '.vk-wall' : '.us-stage';
        var src = section ? $(selector, section) : null;
        if (src) clone = src.cloneNode(true);
      } else if (archiveArt[id]) {
        var archSrc = $('.arch__card .art[data-art="' + archiveArt[id] + '"]');
        if (archSrc) {
          clone = archSrc.cloneNode(true);
          clone.removeAttribute('data-tilt');
          clone.removeAttribute('data-flux');
          clone.removeAttribute('aria-label');
          clone.removeAttribute('data-art');
          clone.style.cssText = '';
        }
      }
      if (clone) {
        clone.querySelectorAll('[id]').forEach(function (el) { el.removeAttribute('id'); });
        clone.querySelectorAll('[data-cursor]').forEach(function (el) { el.removeAttribute('data-cursor'); });
        clone.querySelectorAll('[data-vk-drag]').forEach(function (el) { el.removeAttribute('data-vk-drag'); });
        /* cursor-driven liquid layers belong to the archive card only, never the modal preview */
        clone.querySelectorAll('.liquid-reveal').forEach(function (el) { el.remove(); });
        clone.removeAttribute('id');
        clone.removeAttribute('data-cursor');
        clone.removeAttribute('aria-label');
        clone.setAttribute('aria-hidden', 'true');

        if (id === 'hypergrid') {
          clone.removeAttribute('style');
          var hgBoards = clone.querySelectorAll('[data-hg-board]');
          hgBoards.forEach(function (b, bi) {
            b.removeAttribute('style');
            b.querySelectorAll('[data-depth]').forEach(function (el) { el.removeAttribute('style'); });
            b.classList.toggle('is-active', bi === 0);
          });
        }
        if (id === 'vektor') {
          clone.removeAttribute('style');
          var ghost = clone.querySelector('.vk-wall__ghost');
          if (ghost) ghost.removeAttribute('style');
          clone.querySelectorAll('[data-vk-act]').forEach(function (act, actIdx) {
            act.removeAttribute('style');
            if (actIdx === 0) {
              act.querySelectorAll('[style]').forEach(function (el) { el.removeAttribute('style'); });
            }
          });
          clone.querySelectorAll('.vk-stick').forEach(function (el) { el.classList.remove('is-dragging'); el.removeAttribute('style'); });
          clone.querySelectorAll('.vk-mq__t').forEach(function (el) { el.removeAttribute('style'); });
          /* The preview is always the opening of Act I — reset live HUD + paint layer. */
          var ck = clone.querySelector('[data-vk-clock]');
          if (ck) ck.textContent = '00:00.0';
          var al = clone.querySelector('[data-vk-actlabel]');
          if (al) al.textContent = 'ACT 01 / 03 — TAG';
          var spl = clone.querySelector('.vk-spray');
          if (spl) spl.innerHTML = '';
        }
        if (id === 'unsupervised') {
          var cp = clone.querySelector('.us-poster');
          if (cp) {
            cp.style.opacity = '';
            cp.style.visibility = '';
            cp.style.transform = '';
            cp.style.filter = '';
          }
          var cpw = clone.querySelector('.us-poster-wrap');
          if (cpw) cpw.removeAttribute('style');
        }

        artHost.innerHTML = '';
        artHost.appendChild(clone);
      }
    }
  }

  function openCase(id) {
    if (!caseModal || !CASES[id]) return;
    var i = CASE_ORDER.indexOf(id);
    if (i < 0) return;
    caseIdx = i;
    if (menuOpen) setMenu(false);
    lastFocus = doc.activeElement;
    /* dismiss any cursor reveal that was open on the card (mouse, keyboard or touch open) */
    doc.querySelectorAll('.liquid-reveal.is-on').forEach(function (el) { el.classList.remove('is-on'); });
    fillCase(id);
    caseOpen = true;
    caseModal.classList.remove('is-revealed', 'has-morphed');
    caseModal.classList.add('is-open');
    caseModal.setAttribute('aria-hidden', 'false');
    body.classList.add('modal-open');
    if (caseScroll) caseScroll.scrollTop = 0;
    if (caseProgress) caseProgress.style.transform = 'scaleX(0)';

    var canMorph = !reducedMotion && finePointer.matches && !window.matchMedia('(max-width: 860px)').matches;
    if (canMorph) {
      caseModal.classList.add('is-morphing');
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          runCaseMorph(id, revealCase);
        });
      });
    } else {
      revealCase();
    }
    window.setTimeout(function () { if (caseClose) caseClose.focus({ preventScroll: true }); }, 90);
  }

  function closeCase() {
    if (!caseOpen || !caseModal) return;
    caseOpen = false;
    clearMorph();
    caseModal.classList.remove('is-open', 'is-revealed', 'is-morphing', 'has-morphed');
    caseModal.setAttribute('aria-hidden', 'true');
    body.classList.remove('modal-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  if (caseModal) {
    $$('[data-project-open]').forEach(function (btn) {
      btn.addEventListener('click', function () { openCase(btn.getAttribute('data-project-open')); });
    });
    $$('[data-case-close]', caseModal).forEach(function (el) {
      el.addEventListener('click', closeCase);
    });
    var caseNext = $('#caseNext');
    if (caseNext) {
      caseNext.addEventListener('click', function () {
        var nextId = CASE_ORDER[(caseIdx + 1) % CASE_ORDER.length];
        caseIdx = CASE_ORDER.indexOf(nextId);
        clearMorph();
        fillCase(nextId);
        if (caseScroll) caseScroll.scrollTop = 0;
        if (caseProgress) caseProgress.style.transform = 'scaleX(0)';
        revealCase();
      });
    }
    if (caseScroll && caseProgress) {
      caseScroll.addEventListener('scroll', function () {
        var max = caseScroll.scrollHeight - caseScroll.clientHeight;
        var p = max > 0 ? clamp(caseScroll.scrollTop / max, 0, 1) : 0;
        caseProgress.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      }, { passive: true });
    }
  }

  /* ---------------- 12. Copy email ---------------- */
  (function initCopy() {
    var btn = $('#copyEmail');
    var label = $('#copyEmailLabel');
    if (!btn || !label) return;
    var email = 'anubhavsn7@gmail.com';
    var original = label.textContent;
    var timer = null;
    btn.addEventListener('click', function () {
      var done = function (ok) {
        label.textContent = ok ? 'Copied ✓' : 'Copy failed';
        btn.classList.add('is-copied');
        window.clearTimeout(timer);
        timer = window.setTimeout(function () {
          btn.classList.remove('is-copied');
          label.textContent = original;
        }, 1800);
      };
      var fallback = function () {
        var ok = false;
        try {
          var ta = doc.createElement('textarea');
          ta.value = email;
          ta.setAttribute('readonly', '');
          ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
          doc.body.appendChild(ta);
          ta.select();
          ok = doc.execCommand('copy');
          ta.remove();
        } catch (err) { ok = false; }
        done(ok);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(function () { done(true); }, fallback);
      } else {
        fallback();
      }
    });
  })();

  /* ---------------- 13. Active nav link ---------------- */
  (function initNavSpy() {
    var links = $$('.site-nav a');
    if (!links.length || !('IntersectionObserver' in window)) return;
    var map = {};
    links.forEach(function (a) {
      var id = (a.getAttribute('href') || '').replace('#', '');
      var sec = id ? doc.getElementById(id) : null;
      if (sec) map[id] = a;
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          links.forEach(function (a) { a.classList.remove('is-active'); });
          var active = map[en.target.id];
          if (active) active.classList.add('is-active');
        }
      });
    }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
    Object.keys(map).forEach(function (id) { io.observe(doc.getElementById(id)); });
  })();

  /* ---------------- 14. Scroll / resize orchestration ---------------- */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      updateChrome();
      updateManifesto();
    });
  }

  var resizeRaf = 0;
  function onResize() {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(function () {
      resizeRaf = 0;
      updateChrome();
      updateManifesto(true);
      updateCursorSoon();
    });
  }

  function updateCursorSoon() { updateChrome(); }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('load', function () { updateChrome(); updateManifesto(true); });
  if (doc.fonts && doc.fonts.ready && doc.fonts.ready.then) {
    doc.fonts.ready.then(function () { updateChrome(); });
  }

  /* ---------------- 15. Global keys (menu + modal) ---------------- */
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (caseOpen) closeCase();
      else if (menuOpen) { setMenu(false); if (menuBtn) menuBtn.focus(); }
      return;
    }
    if (e.key === 'Tab' && caseOpen && caseModal) {
      var focusables = $$('button, a[href], [tabindex]:not([tabindex="-1"])', caseModal).filter(function (el) {
        return el.offsetParent !== null;
      });
      if (!focusables.length) return;
      var first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------------- 16. Boot ---------------- */
  initReveals();
  initCounters();
  updateChrome();
  updateManifesto(true);
})();
