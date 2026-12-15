/* ============================================================
   fluid.js — liquid neon pointer trail (2D canvas, additive)
   ============================================================ */
(function () {
  'use strict';

  var canvas = document.getElementById('fluid');
  if (!canvas) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (reduce || !fine) return;

  var ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  var w = 0, h = 0, dpr = 1;
  var running = true;
  var trail = [];
  var drops = [];
  var MAX_TRAIL = 62;
  var pointer = { x: 0, y: 0, down: false, has: false, lastAdd: 0 };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  function addPoint(x, y, dx, dy) {
    var last = trail[trail.length - 1];
    if (last && Math.hypot(x - last.x, y - last.y) > 90) trail.length = 0;
    var speed = Math.min(1, Math.hypot(dx, dy) / 26);
    trail.push({
      x: x, y: y,
      life: 1,
      decay: 0.026 + Math.random() * 0.018,
      width: 4.5 + speed * 17 + Math.random() * 4
    });
    if (trail.length > MAX_TRAIL) trail.shift();
  }

  function spawnDrop(x, y, dx, dy, burst) {
    if (drops.length > 70) return;
    drops.push({
      x: x, y: y,
      vx: dx * (burst ? 0.3 : 0.14) + (Math.random() - 0.5) * (burst ? 9 : 3),
      vy: dy * (burst ? 0.3 : 0.14) + (Math.random() - 0.5) * (burst ? 9 : 3) - 0.8,
      r: 1 + Math.random() * (burst ? 7 : 4.5),
      life: 1,
      decay: 0.026 + Math.random() * 0.03
    });
  }

  window.addEventListener('pointermove', function (e) {
    var x = e.clientX, y = e.clientY, now = performance.now();
    if (!pointer.has) {
      pointer.has = true; pointer.x = x; pointer.y = y; pointer.lastAdd = 0;
      return;
    }
    var dx = x - pointer.x, dy = y - pointer.y;
    var dist = Math.hypot(dx, dy);
    pointer.x = x; pointer.y = y;
    if (now - pointer.lastAdd > 12) {
      pointer.lastAdd = now;
      addPoint(x, y, dx, dy);
      if (dist > 22 && Math.random() < 0.62) spawnDrop(x, y, dx, dy, false);
    }
  }, { passive: true });

  window.addEventListener('pointerdown', function (e) {
    pointer.down = true;
    for (var i = 0; i < 5; i++) {
      addPoint(e.clientX + (Math.random() - 0.5) * 12, e.clientY + (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);
    }
    for (var j = 0; j < 7; j++) spawnDrop(e.clientX, e.clientY, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10, true);
  }, { passive: true });

  window.addEventListener('pointerup', function () { pointer.down = false; }, { passive: true });
  document.addEventListener('mouseleave', function () { pointer.has = false; });
  document.addEventListener('visibilitychange', function () { running = !document.hidden; });

  function frame() {
    if (running) {
      /* soft fade */
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,0.085)';
      ctx.fillRect(0, 0, w, h);

      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (var i = trail.length - 1; i >= 0; i--) {
        trail[i].life -= trail[i].decay;
        if (trail[i].life <= 0) trail.splice(i, 1);
      }

      for (var k = 1; k < trail.length; k++) {
        var a = trail[k - 1], b = trail[k];
        if (Math.hypot(b.x - a.x, b.y - a.y) > 150) continue;
        var al = Math.max(0, Math.min(a.life, b.life));
        if (al <= 0) continue;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = 'rgba(255,46,31,' + (al * al * 0.12).toFixed(3) + ')';
        ctx.lineWidth = b.width * 2.9;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,52,32,' + (al * 0.62).toFixed(3) + ')';
        ctx.lineWidth = Math.max(0.5, b.width * al);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,196,160,' + (al * al * 0.36).toFixed(3) + ')';
        ctx.lineWidth = Math.max(0.8, b.width * al * 0.26);
        ctx.stroke();
      }

      for (var d = drops.length - 1; d >= 0; d--) {
        var p = drops[d];
        if (!pointer.down) p.vy += 0.035;
        p.x += p.vx; p.y += p.vy;
        p.vx *= 0.962; p.vy *= 0.962;
        p.life -= p.decay;
        if (p.life <= 0) { drops.splice(d, 1); continue; }
        var rr = p.r * 3.4;
        var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr);
        g.addColorStop(0, 'rgba(255,96,64,' + (p.life * 0.78).toFixed(3) + ')');
        g.addColorStop(0.34, 'rgba(255,46,31,' + (p.life * 0.34).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(255,46,31,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    requestAnimationFrame(frame);
  }

  document.documentElement.classList.add('fluid-ready');
  requestAnimationFrame(frame);
})();
