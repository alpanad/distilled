/* ─────────────────────────────────────────────────────────
   DISTILLED site script. No dependencies.

   What lives here
   1. Scroll progress bar, solid header, active nav link
   2. Reveal on scroll (+ number count-up)
   3. Ticker loop
   4. Research filters
   5. Weekend-trial checklist note
   6. Sign-up form (works with or without a provider connected)
   7. Industry radar sweep and hover links
   8. The lab: the animated hero canvas

   Every part checks that its elements exist, so the same file
   is safe on the home page, issue pages, archive and about.
   Visitors who prefer reduced motion get the final state of
   everything, with no animation.
   ───────────────────────────────────────────────────────── */
(function () {
  'use strict';

  var doc = document;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function $(sel, root) { return (root || doc).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }
  function ready(fn) {
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', fn);
    else fn();
  }
  function safe(fn) { try { fn(); } catch (err) { if (window.console) console.error('[distilled]', err); } }

  /* ── 1. Scroll: progress bar, header, active section ── */
  function initScroll() {
    var bar = $('#progress');
    var head = $('#masthead');
    var links = $$('#masthead nav a[href^="#"]').map(function (a) {
      var id = a.getAttribute('href').slice(1);
      return { a: a, el: id ? doc.getElementById(id) : null };
    }).filter(function (l) { return l.el; });
    var queued = false;

    function update() {
      queued = false;
      var y = window.pageYOffset || doc.documentElement.scrollTop || 0;
      var max = doc.documentElement.scrollHeight - window.innerHeight;
      if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, Math.max(0, y / max)) : 0).toFixed(4) + ')';
      if (head) head.classList.toggle('solid', y > 40);

      var current = null;
      var line = window.innerHeight * 0.35;
      for (var i = 0; i < links.length; i++) {
        if (links[i].el.getBoundingClientRect().top <= line) current = links[i];
      }
      links.forEach(function (l) {
        if (l === current) l.a.setAttribute('aria-current', 'true');
        else l.a.removeAttribute('aria-current');
      });
    }
    function onScroll() {
      if (!queued) { queued = true; window.requestAnimationFrame(update); }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  /* ── 2. Reveal on scroll, and count-up numbers ── */
  function formatNumber(value, decimals) {
    return decimals ? value.toFixed(decimals) : String(Math.round(value));
  }
  function countUp(el) {
    if (el.getAttribute('data-counted')) return;
    el.setAttribute('data-counted', '1');
    var raw = el.getAttribute('data-count') || '0';
    var end = parseFloat(raw) || 0;
    var decimals = (raw.split('.')[1] || '').length;
    if (reduce || end === 0) { el.textContent = formatNumber(end, decimals); return; }
    var start = null;
    var duration = 1100;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min(1, (ts - start) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatNumber(end * eased, decimals);
      if (p < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }
  function initReveal() {
    var targets = $$('[data-reveal], .paper, .issue-row');
    if (!targets.length) return;

    function show(el) {
      el.classList.add('in');
      if (el.hasAttribute('data-reveal')) $$('[data-count]', el).forEach(countUp);
    }
    if (reduce || !('IntersectionObserver' in window)) {
      targets.forEach(show);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        show(en.target);
        io.unobserve(en.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* ── 3. Ticker: repeat the topics so the loop is seamless ── */
  function initTicker() {
    var track = $('#track');
    if (!track || !track.children.length) return;
    var originals = Array.prototype.slice.call(track.children);

    function appendCopies() {
      originals.forEach(function (node) { track.appendChild(node.cloneNode(true)); });
    }
    var guard = 0;
    while (track.scrollWidth < window.innerWidth * 1.1 && guard++ < 12) appendCopies();

    // Duplicate the whole run once: the CSS slides the track by exactly half its width.
    var run = Array.prototype.slice.call(track.children);
    var half = track.scrollWidth;
    run.forEach(function (node) { track.appendChild(node.cloneNode(true)); });
    track.style.animationDuration = Math.max(24, Math.round(half / 45)) + 's';
  }

  /* ── 4. Research filters ── */
  function initFilters() {
    var group = $('.filters');
    if (!group) return;
    var buttons = $$('button', group);
    var themes = $$('.theme');
    var timers = [];

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var f = btn.getAttribute('data-f');
        buttons.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        themes.forEach(function (th, i) {
          var match = f === 'all' || th.getAttribute('data-t') === f;
          clearTimeout(timers[i]);
          if (match) {
            var wasHidden = th.hidden;
            th.hidden = false;
            if (wasHidden) {
              th.classList.add('dim');
              void th.offsetWidth; // let the browser register the dimmed state, then fade in
            }
            th.classList.remove('dim');
          } else {
            th.classList.add('dim');
            timers[i] = setTimeout(function () { th.hidden = true; }, reduce ? 0 : 350);
          }
        });
      });
    });
  }

  /* ── 5. Weekend trial: progress note under the checklist ── */
  function initTrial() {
    var boxes = $$('.steps input[type="checkbox"]');
    var note = $('#trial-note');
    if (!boxes.length || !note) return;
    function update() {
      var done = boxes.filter(function (b) { return b.checked; }).length;
      if (done === 0) note.textContent = '';
      else if (done === boxes.length) note.textContent = 'All done. That\u2019s a weekend well spent.';
      else note.textContent = done + ' of ' + boxes.length + ' steps done';
    }
    boxes.forEach(function (b) { b.addEventListener('change', update); });
    update();
  }

  /* ── 6. Sign-up form ──
     Without an "action" in _config.yml the form never leaves the page; it shows the
     fallback message. With an action, the browser posts to the provider in a new tab. */
  function initSubscribe() {
    $$('form.sub').forEach(function (form) {
      var box = form.parentNode;
      var note = $('.note', box);
      var input = $('input[type="email"]', form);
      var action = $('input[name="action"]', form);
      var isUnsubscribe = action && action.value === 'unsubscribe';
      var frequencies = $$('input[name="frequency"]', form);
      if (!note || !input) return;

      function say(text, state) {
        note.textContent = text;
        if (state) note.setAttribute('data-state', state);
        else note.removeAttribute('data-state');
      }
      input.addEventListener('input', function () { say('', null); });
      frequencies.forEach(function (frequency) {
        frequency.addEventListener('change', function () {
          if (frequency.checked) {
            frequencies.forEach(function (other) {
              if (other !== frequency) other.checked = false;
            });
          }
          say('', null);
        });
      });

      form.addEventListener('submit', function (e) {
        var email = input.value.replace(/^\s+|\s+$/g, '');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
          e.preventDefault();
          say('Please enter a valid email address.', 'err');
          input.focus();
          return;
        }
        if (!isUnsubscribe && !frequencies.some(function (frequency) {
          return frequency.type === 'hidden' ? frequency.value === 'weekly' || frequency.value === 'daily_and_weekly' : frequency.checked;
        })) {
          e.preventDefault();
          say('Choose weekly only or daily and weekly.', 'err');
          if (frequencies.length) frequencies[0].focus();
          return;
        }
        if (!form.getAttribute('action')) {
          e.preventDefault();
          say(form.getAttribute('data-fallback') || 'Email sign-up opens soon.', null);
          return;
        }
        say(isUnsubscribe
          ? 'Check your inbox to confirm the unsubscribe request.'
          : 'Check your inbox to confirm your subscription. If it does not arrive, check your spam folder.', 'ok');
        setTimeout(function () { form.reset(); }, 400);
      });
    });
  }

  /* ── 7. Industry radar ── */
  function initRadar() {
    var sweep = $('#sweep');
    var blips = $$('.blip');
    if (!blips.length) return;

    var rows = {};
    $$('.co').forEach(function (row) { rows[row.getAttribute('data-key')] = row; });
    var pinned = null;

    blips.forEach(function (b) {
      var a = parseFloat(b.getAttribute('data-a')) || 0;
      var r = parseFloat(b.getAttribute('data-r')) || 0;
      var rad = a * Math.PI / 180;
      b.setAttribute('transform', 'translate(' + (150 + r * Math.cos(rad)).toFixed(1) + ' ' + (150 + r * Math.sin(rad)).toFixed(1) + ')');
      b.setAttribute('tabindex', '0');
      b._angle = ((a % 360) + 360) % 360;
      b._halo = $('.halo', b);
      b._ping = 0;
      b._last = null;
    });

    function setHot(key) {
      blips.forEach(function (b) { b.classList.toggle('hot', !!key && b.getAttribute('data-key') === key); });
      Object.keys(rows).forEach(function (k) { rows[k].classList.toggle('hot', !!key && k === key); });
    }
    function bind(el, key) {
      el.addEventListener('mouseenter', function () { setHot(key); });
      el.addEventListener('mouseleave', function () { setHot(pinned); });
    }
    blips.forEach(function (b) {
      var key = b.getAttribute('data-key');
      bind(b, key);
      b.addEventListener('focus', function () { setHot(key); });
      b.addEventListener('blur', function () { setHot(pinned); });
      b.addEventListener('click', function () { pinned = pinned === key ? null : key; setHot(pinned || key); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.dispatchEvent(new Event('click')); }
      });
    });
    Object.keys(rows).forEach(function (key) { bind(rows[key], key); });

    if (reduce || !sweep) {
      if (sweep) sweep.setAttribute('transform', 'rotate(-20 150 150)');
      blips.forEach(function (b) { var l = $('.blip-label', b); if (l) l.style.opacity = '1'; });
      return;
    }

    var angle = 200;
    var last = 0;
    var running = false;
    function tick(ts) {
      if (!running) return;
      var dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      angle = (angle + 36 * dt) % 360;
      sweep.setAttribute('transform', 'rotate(' + angle.toFixed(1) + ' 150 150)');
      blips.forEach(function (b) {
        var d = (angle - b._angle + 360) % 360;
        if (b._last !== null && d < b._last - 180) b._ping = 1; // the sweep just passed this blip
        b._last = d;
        b._ping = Math.max(0, b._ping - dt * 0.9);
        if (b._halo) {
          b._halo.setAttribute('r', (6 + (1 - b._ping) * 12).toFixed(1));
          b._halo.setAttribute('opacity', (b._ping * 0.5).toFixed(2));
        }
      });
      window.requestAnimationFrame(tick);
    }
    function go() { if (!running) { running = true; last = performance.now(); window.requestAnimationFrame(tick); } }
    function halt() { running = false; }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries[0].isIntersecting ? go() : halt();
      }, { threshold: 0.05 }).observe(sweep.ownerSVGElement || sweep);
    } else {
      go();
    }
  }

  /* ── 8. The lab ──────────────────────────────────────────
     The banner, alive. Noise drifts in from the left. The flask pulls
     it in and distills it into gold beads that run down the tube. The
     arm's drop follows your pointer: anything it touches is distilled
     on the spot. Each signal that arrives in the drop adds one to the
     readout.

     The scene is drawn in "scene units" (a 72 x 43 window taken from the
     banner) and scaled to fit beside the headline, or under it on phones. */
  function initLab() {
    var canvas = $('#lab');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var hero = canvas.parentNode;
    var copy = $('.hero-copy', hero);
    var readout = $('#distilled');
    var portraitQuery = window.matchMedia ? window.matchMedia('(max-width:860px) and (max-aspect-ratio:4/3)') : { matches: false };

    var TAU = Math.PI * 2;
    var MINT = '#5DCAA5', GOLD = '#FAC775', LAV = '#AFA9EC';

    // Scene geometry (units)
    var SX0 = 28, SY0 = 12, SW = 72, SH = 43;
    var FLASK = { x: 42.7, y: 38.3, r: 5.2 };
    var TUBE = { x0: 43.9, y0: 29.6, x1: 67.4, y1: 35.2 };
    var BASE = { x: 91, y: 42.7 };
    var L1 = 11.4, L2 = 18.8;
    var HOME = { x: 67.5, y: 39.2 };       // where the drop rests
    var HAND = { x: 2.9, y: 4.9 };         // wrist position relative to the drop
    var STARS = [[57.7, 25, 1.0, '#CECBF6'], [75.2, 16.7, 0.9, MINT], [94, 19.8, 1.2, GOLD]];

    // View state
    var W = 0, H = 0, dpr = 1, u = 8, ox = 0, oy = 0;
    var bg = doc.createElement('canvas');

    // Simulation state
    var parts = [];
    var beads = [];
    var flies = [];
    var drop = { x: HOME.x, y: HOME.y };
    var aim = { x: HOME.x, y: HOME.y };
    var pulse = 0, flaskPulse = 0;
    var total = 0;
    var t = 0;
    var lastPointer = -1e9;
    var beadClock = 1.2;

    function rand(a, b) { return a + Math.random() * (b - a); }
    function px(x) { return ox + (x - SX0) * u; }
    function py(y) { return oy + (y - SY0) * u; }

    function bump() {
      total++;
      if (readout) readout.textContent = String(total);
    }

    /* layout: where the scene sits on this screen */
    function layout() {
      var r = canvas.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return false;
      W = r.width; H = r.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);

      var bx, by, bw, bh, vAlign;
      if (portraitQuery.matches) {
        bx = 0; bw = W; by = H * 0.5; bh = Math.max(120, H * 0.5 - 52); vAlign = 1;
      } else {
        var cr = copy ? copy.getBoundingClientRect() : null;
        bx = cr ? Math.max(cr.right - r.left + 24, W * 0.38) : W * 0.42;
        bw = Math.max(120, W - bx - 16);
        by = H * 0.1; bh = H * 0.8; vAlign = 0.72;
      }
      u = Math.min(bw / SW, bh / SH);
      ox = bx + (bw - SW * u) / 2;
      oy = by + (bh - SH * u) * vAlign;

      // faint grid, drawn once
      bg.width = canvas.width; bg.height = canvas.height;
      var g = bg.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.lineWidth = 1;
      g.strokeStyle = 'rgba(175,169,236,0.045)';
      g.beginPath();
      for (var gy = 0.5; gy < H; gy += 28) { g.moveTo(0, gy); g.lineTo(W, gy); }
      g.stroke();
      g.strokeStyle = 'rgba(175,169,236,0.025)';
      g.beginPath();
      for (var gx = 0.5; gx < W; gx += 56) { g.moveTo(gx, 0); g.lineTo(gx, H); }
      g.stroke();
      return true;
    }

    function wantedCount() {
      return Math.max(34, Math.min(110, Math.round(W * H / 12500)));
    }
    function makePart(anywhere) {
      return {
        x: anywhere ? rand(0, W) : rand(-60, -8),
        y: rand(0, H),
        vx: rand(12, 30),
        ph: rand(0, TAU),
        r: rand(1.4, 3.4),
        bright: Math.random() < 0.18,
        absorbing: 0
      };
    }
    function seed() {
      parts = [];
      var n = wantedCount();
      for (var i = 0; i < n; i++) parts.push(makePart(true));
    }
    function reseat(p) {
      var fresh = makePart(false);
      p.x = fresh.x; p.y = fresh.y; p.vx = fresh.vx; p.ph = fresh.ph; p.r = fresh.r; p.bright = fresh.bright; p.absorbing = 0;
    }

    /* the arm: two links, solved so the wrist can reach the drop */
    function solveArm(tx, ty) {
      var dx = tx - BASE.x, dy = ty - BASE.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      var min = Math.abs(L1 - L2) + 0.6, max = L1 + L2 - 0.4;
      if (d > max) { dx *= max / d; dy *= max / d; d = max; }
      else if (d < min) {
        if (d < 1e-6) { dx = -min; dy = 0; } else { dx *= min / d; dy *= min / d; }
        d = min;
      }
      var a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
      var h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
      var mx = BASE.x + dx * a / d, my = BASE.y + dy * a / d;
      var k1 = { x: mx - dy * h / d, y: my + dx * h / d };
      var k2 = { x: mx + dy * h / d, y: my - dx * h / d };
      return { k: k1.y < k2.y ? k1 : k2, e: { x: BASE.x + dx, y: BASE.y + dy } };
    }

    /* pointer: the drop follows it */
    function onPointer(e) {
      var r = canvas.getBoundingClientRect();
      var cx = e.clientX - r.left, cy = e.clientY - r.top;
      if (cx < 0 || cy < 0 || cx > r.width || cy > r.height) return;
      aim.x = (cx - ox) / u + SX0;
      aim.y = (cy - oy) / u + SY0;
      lastPointer = performance.now();
    }

    /* simulation step */
    function update(dt) {
      // aim: pointer if recent, otherwise a slow sway around home
      var idle = performance.now() - lastPointer > 2600;
      var gx = aim.x, gy = aim.y;
      if (idle) {
        gx = HOME.x + Math.sin(t * 0.7) * 3.4;
        gy = HOME.y + Math.cos(t * 0.9) * 2.3;
      }
      // clamp via the arm's reach, then ease toward it
      var sol = solveArm(gx + HAND.x, gy + HAND.y);
      var tx = sol.e.x - HAND.x, ty = sol.e.y - HAND.y;
      var k = 1 - Math.exp(-dt * 7);
      drop.x += (tx - drop.x) * k;
      drop.y += (ty - drop.y) * k;

      pulse = Math.max(0, pulse - dt * 1.8);
      flaskPulse = Math.max(0, flaskPulse - dt * 1.4);

      var fx = px(FLASK.x), fy = py(FLASK.y), fr = FLASK.r * u;
      var dx0 = px(drop.x), dy0 = py(drop.y), catchR = 4.2 * u;
      var reach = 24 * u;

      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        if (p.absorbing > 0) {
          p.absorbing += dt / 0.35;
          if (p.absorbing >= 1) {
            beads.push(0);
            flaskPulse = 1;
            reseat(p);
          }
          continue;
        }
        p.x += (p.vx + Math.sin(t * 0.6 + p.ph) * 6) * dt;
        p.y += Math.cos(t * 0.5 + p.ph * 1.3) * 8 * dt;

        var fdx = fx - p.x, fdy = fy - p.y;
        var fd = Math.sqrt(fdx * fdx + fdy * fdy);
        if (fd < reach && fd > 1) {
          var pull = 34 * (1 - fd / reach);
          p.x += fdx / fd * pull * dt;
          p.y += fdy / fd * pull * dt;
        }
        if (fd < fr * 0.8) { p.absorbing = 0.001; continue; }

        var ddx = dx0 - p.x, ddy = dy0 - p.y;
        if (ddx * ddx + ddy * ddy < catchR * catchR) {
          flies.push({ x0: p.x, y0: p.y, t: 0, dur: 0.38 });
          reseat(p);
          continue;
        }
        if (p.x > W + 12) { p.x = rand(-50, -8); p.y = rand(0, H); }
        if (p.y < -12) p.y += H + 24;
        if (p.y > H + 12) p.y -= H + 24;
      }

      // beads run down the tube, then drop into the drop
      beadClock -= dt;
      if (beadClock <= 0) { beads.push(0); beadClock = rand(3.2, 5.5); }
      for (var b = beads.length - 1; b >= 0; b--) {
        beads[b] += dt / 2.6;
        if (beads[b] >= 1) {
          beads.splice(b, 1);
          flies.push({ x0: px(TUBE.x1), y0: py(TUBE.y1), t: 0, dur: 0.55 });
        }
      }
      for (var f = flies.length - 1; f >= 0; f--) {
        flies[f].t += dt / flies[f].dur;
        if (flies[f].t >= 1) { flies.splice(f, 1); pulse = 1; bump(); }
      }
    }

    /* drawing helpers */
    function scene() { ctx.setTransform(dpr * u, 0, 0, dpr * u, dpr * (ox - SX0 * u), dpr * (oy - SY0 * u)); }
    function plain() { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function glow(x, y, r, rgb, a) {
      var g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(' + rgb + ',' + a.toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    function rrect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
    function star(x, y, r, color, alpha) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.quadraticCurveTo(x, y, x, y + r);
      ctx.quadraticCurveTo(x, y, x - r, y);
      ctx.quadraticCurveTo(x, y, x, y - r);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    function drawNoise() {
      plain();
      var i, j, a, b;
      var maxD = 9 * u;
      ctx.lineWidth = 1;
      for (i = 0; i < parts.length; i++) {
        a = parts[i];
        if (a.absorbing) continue;
        for (j = i + 1; j < parts.length; j++) {
          b = parts[j];
          if (b.absorbing) continue;
          var dx = a.x - b.x, dy = a.y - b.y;
          if (Math.abs(dx) > maxD || Math.abs(dy) > maxD) continue;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d < maxD) {
            ctx.strokeStyle = 'rgba(175,169,236,' + (0.24 * (1 - d / maxD)).toFixed(3) + ')';
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      var fx = px(FLASK.x), fy = py(FLASK.y);
      for (i = 0; i < parts.length; i++) {
        a = parts[i];
        var x = a.x, y = a.y, r = a.r, alpha = a.bright ? 0.9 : 0.6;
        if (a.absorbing) {
          var p = Math.min(1, a.absorbing), e = p * p;
          x = a.x + (fx - a.x) * e; y = a.y + (fy - a.y) * e;
          r *= 1 - p * 0.7;
          ctx.fillStyle = 'rgba(93,202,165,' + (0.9 - p * 0.4).toFixed(2) + ')';
        } else {
          ctx.fillStyle = (a.bright ? 'rgba(206,203,246,' : 'rgba(150,146,200,') + alpha + ')';
        }
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      }
    }

    function drawFlask() {
      scene();
      var cx = FLASK.x, cy = FLASK.y, R = FLASK.r;

      // glass
      ctx.fillStyle = 'rgba(93,202,165,0.07)';
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();

      // liquid
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, R - 0.15, 0, TAU); ctx.clip();
      var level = 0.46 + flaskPulse * 0.1;
      var top = cy + R - 2 * R * level;
      var lg = ctx.createLinearGradient(0, top, 0, cy + R);
      lg.addColorStop(0, 'rgba(93,202,165,0.62)');
      lg.addColorStop(1, 'rgba(93,202,165,0.16)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(cx - R, cy + R);
      for (var wx = -R; wx <= R + 0.01; wx += 0.4) {
        ctx.lineTo(cx + wx, top + Math.sin(wx * 1.5 + t * 2.1) * (0.22 + flaskPulse * 0.2));
      }
      ctx.lineTo(cx + R, cy + R);
      ctx.closePath(); ctx.fill();
      // bubbles
      ctx.fillStyle = 'rgba(224,250,240,0.7)';
      for (var i = 0; i < 4; i++) {
        var bp = ((t * 0.22 + i * 0.27) % 1);
        var bxp = cx + Math.sin(i * 2.3 + t * 0.8) * R * 0.5;
        var byp = cy + R * 0.9 - bp * (R * 1.1);
        ctx.beginPath(); ctx.arc(bxp, byp, 0.2 + (i % 2) * 0.12, 0, TAU); ctx.fill();
      }
      ctx.restore();

      // outline, neck, highlight
      ctx.lineWidth = 0.3; ctx.strokeStyle = MINT; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
      var nx = 1.25, ny = Math.sqrt(R * R - nx * nx);
      ctx.beginPath();
      ctx.moveTo(cx - nx, cy - ny + 0.2); ctx.lineTo(cx - nx, TUBE.y0 - 0.9);
      ctx.lineTo(cx + nx, TUBE.y0 - 0.9); ctx.lineTo(cx + nx, cy - ny + 0.2);
      ctx.stroke();
      ctx.lineWidth = 0.22; ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(cx, cy, R * 0.8, Math.PI * 1.08, Math.PI * 1.38); ctx.stroke();
      ctx.lineWidth = 0.16; ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(cx + 1.4, cy - 0.8, 1.5, 0, TAU); ctx.stroke();
    }

    function drawTube() {
      scene();
      var x0 = TUBE.x0, y0 = TUBE.y0, x1 = TUBE.x1, y1 = TUBE.y1;
      var gr = ctx.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, MINT); gr.addColorStop(1, GOLD);
      ctx.lineCap = 'round';
      ctx.strokeStyle = gr; ctx.lineWidth = 1.55;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.strokeStyle = '#090D20'; ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();

      var len = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0));
      var nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 0.12;
      for (var i = 1; i <= 5; i++) {
        var f = 0.12 + i * 0.14, mx = x0 + (x1 - x0) * f, my = y0 + (y1 - y0) * f;
        ctx.beginPath(); ctx.moveTo(mx - nx * 0.5, my - ny * 0.5); ctx.lineTo(mx + nx * 0.5, my + ny * 0.5); ctx.stroke();
      }
      for (var b = 0; b < beads.length; b++) {
        var bx = x0 + (x1 - x0) * beads[b], by = y0 + (y1 - y0) * beads[b];
        ctx.fillStyle = 'rgba(250,199,117,0.28)';
        ctx.beginPath(); ctx.arc(bx, by, 0.85, 0, TAU); ctx.fill();
        ctx.fillStyle = GOLD;
        ctx.beginPath(); ctx.arc(bx, by, 0.38, 0, TAU); ctx.fill();
      }
      ctx.fillStyle = GOLD;
      ctx.beginPath(); ctx.arc(x1, y1 + 0.15, 0.42, 0, TAU); ctx.fill();
    }

    function drawFlies() {
      plain();
      var tx = px(drop.x), ty = py(drop.y);
      for (var i = 0; i < flies.length; i++) {
        var f = flies[i];
        var p = f.t, e = p * p * (3 - 2 * p);
        var x = f.x0 + (tx - f.x0) * e;
        var y = f.y0 + (ty - f.y0) * e - Math.sin(Math.PI * e) * 14;
        var pp = Math.max(0, p - 0.1), ee = pp * pp * (3 - 2 * pp);
        var x2 = f.x0 + (tx - f.x0) * ee;
        var y2 = f.y0 + (ty - f.y0) * ee - Math.sin(Math.PI * ee) * 14;
        ctx.strokeStyle = 'rgba(250,199,117,0.45)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x, y); ctx.stroke();
        ctx.fillStyle = 'rgba(250,199,117,0.25)';
        ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.fill();
        ctx.fillStyle = GOLD;
        ctx.beginPath(); ctx.arc(x, y, 2.4, 0, TAU); ctx.fill();
      }
    }

    function joint(x, y, r) {
      var g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
      g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#A9A4E6');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      ctx.fillStyle = MINT;
      ctx.beginPath(); ctx.arc(x, y, r * 0.38, 0, TAU); ctx.fill();
    }
    function link(a, b) {
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#7F79CF'; ctx.lineWidth = 2.1;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = '#DAD7F8'; ctx.lineWidth = 1.7;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(93,202,165,0.95)'; ctx.lineWidth = 0.26;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }

    function drawArm() {
      scene();
      var sol = solveArm(drop.x + HAND.x, drop.y + HAND.y);
      var K = sol.k, E = sol.e;

      // pad under the base
      ctx.fillStyle = '#080B1E'; ctx.strokeStyle = 'rgba(175,169,236,0.55)'; ctx.lineWidth = 0.18;
      ctx.beginPath(); ctx.ellipse(BASE.x, BASE.y + 3.6, 7, 1.25, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#CFCBEE';
      rrect(BASE.x - 3.4, BASE.y + 1.7, 6.8, 1.6, 0.6); ctx.fill();

      link(BASE, K);
      link(K, E);
      joint(BASE.x, BASE.y, 1.9);
      joint(K.x, K.y, 1.75);
      joint(E.x, E.y, 1.15);

      // hand: plate and three fingers around the drop
      var dx = drop.x, dy = drop.y + Math.sin(t * 2.2) * 0.12;
      ctx.fillStyle = '#C9C5EE'; ctx.strokeStyle = LAV; ctx.lineWidth = 0.14;
      rrect(dx - 3.1, dy + 4.5, 6.2, 1.0, 0.5); ctx.fill(); ctx.stroke();
      ctx.lineCap = 'round'; ctx.lineWidth = 0.42; ctx.strokeStyle = '#E4E1FF';
      ctx.beginPath(); ctx.moveTo(dx - 3.3, dy + 4.6); ctx.quadraticCurveTo(dx - 3.9, dy + 2.6, dx - 3.0, dy + 1.7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(dx + 3.3, dy + 4.6); ctx.quadraticCurveTo(dx + 3.9, dy + 2.6, dx + 3.0, dy + 1.7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(dx, dy + 4.6); ctx.lineTo(dx, dy + 3.1); ctx.stroke();
      ctx.fillStyle = MINT;
      [[dx - 3.0, dy + 1.7], [dx + 3.0, dy + 1.7], [dx, dy + 3.0]].forEach(function (pt) {
        ctx.beginPath(); ctx.arc(pt[0], pt[1], 0.3, 0, TAU); ctx.fill();
      });

      // the drop and its rings
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(t * 0.3);
      ctx.setLineDash([0.6, 0.9]);
      ctx.strokeStyle = 'rgba(250,199,117,0.55)'; ctx.lineWidth = 0.14;
      ctx.beginPath(); ctx.arc(0, 0, 4.1 * (1 + pulse * 0.16), 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.fillStyle = 'rgba(26,22,69,0.8)'; ctx.strokeStyle = 'rgba(250,199,117,' + (0.5 + pulse * 0.4).toFixed(2) + ')'; ctx.lineWidth = 0.2;
      ctx.beginPath(); ctx.arc(dx, dy, 2.9, 0, TAU); ctx.fill(); ctx.stroke();

      // the drop itself: the same teardrop as the logo
      ctx.save();
      ctx.translate(dx, dy + 0.1);
      var s = 0.5 * (1 + pulse * 0.12);
      ctx.scale(s, s);
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.moveTo(0, -4.5);
      ctx.bezierCurveTo(-3.5, 0.5, -3.5, 4.5, 0, 4.5);
      ctx.bezierCurveTo(3.5, 4.5, 3.5, 0.5, 0, -4.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.ellipse(dx - 0.45, dy + 0.4, 0.17, 0.32, 0, 0, TAU); ctx.fill();
    }

    function draw() {
      plain();
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(bg, 0, 0, W, H);

      glow(px(FLASK.x), py(FLASK.y), 15 * u, '93,202,165', 0.13 + flaskPulse * 0.12);
      glow(px(drop.x), py(drop.y), 13 * u, '239,159,39', 0.15 + pulse * 0.22);
      glow(px(BASE.x), py(BASE.y - 2), 30 * u, '127,119,221', 0.2);

      // rings around the arm, and a few stars
      scene();
      ctx.lineWidth = 0.1; ctx.strokeStyle = 'rgba(175,169,236,0.14)';
      ctx.beginPath(); ctx.arc(BASE.x, BASE.y, 24, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(BASE.x, BASE.y, 38, 0, TAU); ctx.stroke();
      ctx.setLineDash([0.25, 0.8]); ctx.strokeStyle = 'rgba(175,169,236,0.2)';
      ctx.beginPath(); ctx.arc(BASE.x, BASE.y, 31, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      for (var s = 0; s < STARS.length; s++) {
        var st = STARS[s];
        star(st[0], st[1], st[2], st[3], 0.55 + 0.4 * Math.sin(t * 1.3 + s * 2));
      }

      drawNoise();
      drawFlask();
      drawTube();
      drawFlies();
      drawArm();
      plain();
    }

    /* loop control */
    var running = false, last = 0, visible = true;
    function frame(ts) {
      if (!running) return;
      var dt = Math.min(0.05, (ts - last) / 1000);
      last = ts; t += dt;
      update(dt);
      draw();
      window.requestAnimationFrame(frame);
    }
    function start() {
      if (running || reduce || !visible || doc.hidden || !W) return;
      running = true; last = performance.now();
      window.requestAnimationFrame(frame);
    }
    function stop() { running = false; }

    function setup() {
      if (!layout()) return;
      if (!parts.length) seed();
      else {
        var want = wantedCount();
        while (parts.length < want) parts.push(makePart(true));
        if (parts.length > want) parts.length = want;
        parts.forEach(function (p) { if (p.x > W) p.x = rand(0, W); if (p.y > H) p.y = rand(0, H); });
      }
      if (reduce) draw();
      else start();
    }

    // reduced motion: one still frame, no readout (nothing is counting)
    if (reduce) {
      var box = readout && readout.parentNode;
      if (box) box.style.display = 'none';
    }

    var timer = null;
    function onResize() {
      clearTimeout(timer);
      timer = setTimeout(setup, 120);
    }
    if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(hero);
    else window.addEventListener('resize', onResize);

    if (!reduce) {
      window.addEventListener('pointermove', onPointer, { passive: true });
      window.addEventListener('pointerdown', onPointer, { passive: true });
      doc.addEventListener('visibilitychange', function () { doc.hidden ? stop() : start(); });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting;
          visible ? start() : stop();
        }, { threshold: 0 }).observe(hero);
      }
    }
    setup();
  }

  /* ── go ── */
  ready(function () {
    safe(initScroll);
    safe(initReveal);
    safe(initTicker);
    safe(initFilters);
    safe(initTrial);
    safe(initSubscribe);
    safe(initRadar);
    safe(initLab);
  });
})();
