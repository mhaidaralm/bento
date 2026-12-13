(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeIn = (t) => Math.pow(clamp(t, 0, 1), 2);
  const fmt = (n) => n.toLocaleString('en-US');
  const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

  const stage = $('#stage');
  const canvas = $('#fx');
  const ctx = canvas.getContext('2d');
  const ringsEl = $('#rings');
  const nodesEl = $('#nodes');
  const cpuWrap = $('#cpuWrap');
  const cpuSvg = $('#cpu');
  buildCPU(cpuSvg);
  const cpuGlow = $('#cpuGlow');
  const cpuLed = $('#cpuLed');
  const cpuLedGlow = $('#cpuLedGlow');
  const cpuDots = [...cpuSvg.querySelectorAll('.cpu-dot')];
  const secureEl = $('#secure');
  const workersEl = $('#workers');

  const RED = 'rgb(232, 30, 37)';
  const GREEN = '#22c55e';
  const NODE_R = 26;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------ */
  /* Icons (24×24 grid)                                                  */
  /* ------------------------------------------------------------------ */
  function virusPath() {
    const f = (n) => n.toFixed(2);
    let d = 'M7.4 12a4.6 4.6 0 1 0 9.2 0a4.6 4.6 0 1 0-9.2 0';
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a);
      d += `M${f(12 + c * 4.6)} ${f(12 + s * 4.6)}L${f(12 + c * 7.3)} ${f(12 + s * 7.3)}`;
      const bx = 12 + c * 8.6, by = 12 + s * 8.6;
      d += `M${f(bx - 1.3)} ${f(by)}a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0`;
    }
    return d;
  }

  // threats (drawn red)
  const T_ICONS = {
    bug: 'M7.4 14.5a4.6 6 0 1 0 9.2 0a4.6 6 0 1 0-9.2 0M9.4 8.9a2.6 2.6 0 0 1 5.2 0M12 10.5V20M7.4 12L4 10M7.4 15H3.6M7.8 18l-3.4 2.4M16.6 12l3.4-2M16.6 15h3.8M16.2 18l3.4 2.4M10.6 6.6L9 4M13.4 6.6L15 4',
    virus: virusPath(),
    ghost: 'M5.5 20.5V11a6.5 6.5 0 0 1 13 0v9.5l-2.2-1.7-2.1 1.7-2.2-1.7-2.2 1.7-2.1-1.7zM9.6 10.6v1.2M14.4 10.6v1.2',
    lock: 'M7.5 10.5V8a4.5 4.5 0 0 1 9 0v2.5M5.5 10.5h13v10h-13zM12 14.5v2.5',
    code: 'M8 7l-5 5 5 5M16 7l5 5-5 5M13.6 4.5l-3.2 15',
    skull: 'M12 3a7.5 7.5 0 0 0-4.5 13.5V20h9v-3.5A7.5 7.5 0 0 0 12 3zM9.2 11.2h.01M14.8 11.2h.01M10.5 20v-2.2M13.5 20v-2.2',
  };
  // defenses + users (drawn green, in DOM)
  const D_ICONS = {
    shield: 'M12 3l7 3v5.2c0 4.4-3 7.9-7 9.8-4-1.9-7-5.4-7-9.8V6zM9 12l2.2 2.2L15.5 10',
    wall: 'M5.5 4h13A2.5 2.5 0 0 1 21 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-11A2.5 2.5 0 0 1 5.5 4zM3 8.5h18M3 12.5h18M3 16.5h18M9 8.5v4M15 8.5v4M12 12.5v4M7.5 16.5V20M16.5 16.5V20',
    globe: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M3.5 12h17M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z',
    ban: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M5.7 18.3L18.3 5.7',
    user: 'M12 11.5a3.8 3.8 0 1 0 0-7.6a3.8 3.8 0 1 0 0 7.6zM4.8 20.5a7.2 7.2 0 0 1 14.4 0',
  };
  const ALL_ICONS = { ...T_ICONS, ...D_ICONS };
  const svgIcon = (k, sw = 2) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><path d="${ALL_ICONS[k]}"/></svg>`;
  const paths = Object.fromEntries(Object.entries(T_ICONS).map(([k, d]) => [k, new Path2D(d)]));

  const THREATS = [
    { name: 'Malware upload', icon: 'virus' },
    { name: 'Bot swarm', icon: 'bug' },
    { name: 'Headless crawler', icon: 'ghost' },
    { name: 'Ransomware beacon', icon: 'lock' },
    { name: 'SQL injection', icon: 'code' },
    { name: 'XSS payload', icon: 'code' },
    { name: 'Trojan dropper', icon: 'bug' },
    { name: 'Exploit kit', icon: 'skull' },
    { name: 'Credential stuffing', icon: 'ghost' },
  ];
  const DEFENSES = ['shield', 'wall', 'globe', 'ban'];

  /* ------------------------------------------------------------------ */
  /* Threat pixels: the outlined icon (and its aim arc), as red pixels    */
  /* ------------------------------------------------------------------ */
  const SC = 64;
  const shapeCanvas = document.createElement('canvas');
  shapeCanvas.width = shapeCanvas.height = SC;
  const sctx = shapeCanvas.getContext('2d', { willReadFrequently: true });

  // draws exactly what Attack.draw() strokes, then samples it into particles
  function makeIconPixels(kind, dir) {
    const c = SC / 2;
    sctx.clearRect(0, 0, SC, SC);
    sctx.save();
    sctx.translate(c, c);
    sctx.strokeStyle = '#000';
    sctx.lineCap = 'round';
    sctx.lineJoin = 'round';
    sctx.lineWidth = 1.6;
    sctx.beginPath(); sctx.arc(0, 0, ICON_R + 7, dir - 0.5, dir + 0.5); sctx.stroke();
    sctx.translate(-12, -12);
    sctx.lineWidth = 1.8;
    sctx.stroke(paths[kind]);
    sctx.restore();

    const data = sctx.getImageData(0, 0, SC, SC).data;
    const pts = [];
    const step = 0.8;
    for (let y = 0; y < SC; y += step) {
      for (let x = 0; x < SC; x += step) {
        const jx = x + Math.random() * step, jy = y + Math.random() * step;
        const ix = Math.min(SC - 1, jx | 0), iy = Math.min(SC - 1, jy | 0);
        if (data[(iy * SC + ix) * 4 + 3] > 90) pts.push({ x: jx - c, y: jy - c });
      }
    }
    return pts;
  }

  /* ------------------------------------------------------------------ */
  /* Layout: CPU in the middle, rings + spokes around it                 */
  /* ------------------------------------------------------------------ */
  let W = 0, H = 0, DPR = 1;
  let G = null;   // geometry

  function place(el, x, y) {
    el.style.left = x + 'px';
    el.style.top = y + 'px';
  }

  function layout() {
    const r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    const O = { x: W / 2, y: H / 2 };
    const bw = clamp(W * 0.38, 200, 290);
    const bh = Math.round(bw * CPU_ASPECT);
    cpuWrap.style.width = bw + 'px';
    cpuWrap.style.height = bh + 'px';
    place(cpuWrap, O.x - bw / 2, O.y - bh / 2);

    // the ring the defenses live on: clear of the CPU, with room outside for threats
    const halfDiag = Math.hypot(bw / 2, bh / 2);
    const R0 = Math.max(halfDiag + 34, Math.min(W, H) / 2 - 92);
    G = { O, bw, bh, R0, box: { l: O.x - bw / 2, r: O.x + bw / 2, t: O.y - bh / 2, b: O.y + bh / 2 } };

    place(secureEl, O.x, O.y - bh / 2 - 36);
    place(workersEl, O.x, O.y + bh / 2 + 42);

    const n = (v) => v.toFixed(1);
    const radii = [0.7, 1, 1.36, 1.78, 2.3].map((k) => R0 * k);
    const far = Math.hypot(W, H);
    let s = '';
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6 + Math.PI / 12;
      s += `<line x1="${n(O.x)}" y1="${n(O.y)}" x2="${n(O.x + Math.cos(a) * far)}" y2="${n(O.y + Math.sin(a) * far)}" stroke="#eceeed"/>`;
    }
    radii.forEach((rr) => {
      s += `<circle cx="${n(O.x)}" cy="${n(O.y)}" r="${n(rr)}" fill="none" stroke="#e7eae8"/>`;
    });
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6 + Math.PI / 12;
      [radii[1], radii[2], radii[3]].forEach((rr, i) => {
        if ((k + i) % 2) return;
        s += `<circle cx="${n(O.x + Math.cos(a) * rr)}" cy="${n(O.y + Math.sin(a) * rr)}" r="3.5" fill="#fff" stroke="#dde1df"/>`;
      });
    }
    ringsEl.innerHTML = s;
  }

  // distance from the centre to the stage edge (minus a margin) along an angle
  function edgeDist(a, margin) {
    const { O } = G, c = Math.cos(a), s = Math.sin(a);
    let t = Infinity;
    if (c > 1e-3) t = Math.min(t, (W - margin - O.x) / c);
    if (c < -1e-3) t = Math.min(t, (margin - O.x) / c);
    if (s > 1e-3) t = Math.min(t, (H - margin - O.y) / s);
    if (s < -1e-3) t = Math.min(t, (margin - O.y) / s);
    return t;
  }

  /* ------------------------------------------------------------------ */
  /* Ring nodes (DOM) and the green arc that lights up around them        */
  /* ------------------------------------------------------------------ */
  function makeNode(icon, x, y) {
    const el = document.createElement('div');
    el.className = 'node';
    el.innerHTML = svgIcon(icon, 1.8);
    place(el, x, y);
    el.style.transform = 'scale(0)';
    nodesEl.appendChild(el);
    return el;
  }

  // pop in with a little overshoot, hold, shrink out; optional recoil offset
  const backOut = (t) => { t = clamp(t, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  function styleNode(el, age, outAt, kx = 0, ky = 0, squash = 0) {
    const sIn = backOut(age / 0.32);
    const out = clamp((age - outAt) / 0.24, 0, 1);
    const s = sIn * (1 - out * 0.6) * (1 - squash);
    el.style.transform = `translate(${kx.toFixed(2)}px, ${ky.toFixed(2)}px) scale(${s.toFixed(3)})`;
    el.style.opacity = (clamp(age / 0.12, 0, 1) * (1 - out)).toFixed(3);
  }

  function drawArc(theta, half, alpha) {
    if (half <= 0.002 || alpha <= 0.01) return;
    const { O, R0 } = G;
    const N = 18;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = GREEN;
    for (let i = 0; i < N; i++) {
      const u0 = i / N, u1 = (i + 1) / N;
      const fade = 1 - Math.abs((u0 + u1) / 2 - 0.5) * 2;     // bright at the node, fading at both ends
      ctx.globalAlpha = alpha * Math.pow(fade, 0.8);
      ctx.beginPath();
      ctx.arc(O.x, O.y, R0, theta - half + 2 * half * u0, theta - half + 2 * half * u1 + 0.004);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /* ------------------------------------------------------------------ */
  /* Attack: defense pops up, threat appears, closes in, pixel-dissolves */
  /* ------------------------------------------------------------------ */
  // timeline (seconds): icon appears → flies in as an outline → touches the node → crumbles into pixels
  const T_NODE = 0.12;            // defense node pops up
  const T_APPEAR = 0.25;          // outline icon fully visible
  const T_HIT = 1.05;             // icon touches the node
  const T_OUT = T_HIT + 0.75;     // node leaves
  const T_END = T_OUT + 0.35;
  const ICON_R = 12;              // half-size of the outlined icon

  class Attack {
    constructor(theta) {
      this.theta = theta;
      this.t = pick(THREATS);
      const { O, R0 } = G;
      const c = Math.cos(theta), s = Math.sin(theta);
      this.N = { x: O.x + c * R0, y: O.y + s * R0 };
      this.node = makeNode(pick(DEFENSES), this.N.x, this.N.y);

      // the threat shows up outside the ring, slightly off-axis, and flies at the node
      const off = rand(-0.14, 0.14);
      const start = Math.max(R0 + NODE_R + ICON_R + 40, Math.min(R0 + 130, edgeDist(theta + off, 28)));
      this.S = { x: O.x + Math.cos(theta + off) * start, y: O.y + Math.sin(theta + off) * start };
      const dx = this.S.x - this.N.x, dy = this.S.y - this.N.y, L = Math.hypot(dx, dy) || 1;
      this.u = { x: dx / L, y: dy / L };                            // node → threat
      const at = (d) => ({ x: this.N.x + this.u.x * d, y: this.N.y + this.u.y * d });
      this.Tc = at(NODE_R + ICON_R + 2);                            // icon edge touches the node
      this.front = at(NODE_R + 2);
      this.c = { ...this.S };
      this.age = 0;
      this.hit = false;
      this.flash = 0;

      this.dir = Math.atan2(-this.u.y, -this.u.x);                 // aim arc faces the node
      this.parts = makeIconPixels(this.t.icon, this.dir).map((p) => ({
        ox: p.x, oy: p.y, x: 0, y: 0, vx: 0, vy: 0,
        free: false, at: 0, life: 0, max: rand(0.4, 0.9),
        a: rand(0.75, 1),
        size: rand(1.1, 1.6),
        gw: randInt(1, 3), gh: randInt(1, 2),                      // little "glyph" footprint once it breaks off
      }));
    }

    update(dt) {
      this.age += dt;
      const a = this.age;

      // fly in as an outlined icon, speeding up, until it touches the node
      const t = clamp((a - 0.2) / (T_HIT - 0.2), 0, 1);
      const k = 0.3 * t + 0.7 * t * t;
      this.c = { x: lerp(this.S.x, this.Tc.x, k), y: lerp(this.S.y, this.Tc.y, k) };

      if (!this.hit && a >= T_HIT) {
        // contact: the icon itself shatters, starting from the point that touched
        this.hit = true;
        this.flash = 1;
        for (const p of this.parts) {
          const px = this.c.x + p.ox, py = this.c.y + p.oy;
          p.at = T_HIT + Math.hypot(px - this.front.x, py - this.front.y) / 300 + rand(0, 0.03);
        }
        onImpact(this);
      }
      this.flash = Math.max(0, this.flash - dt * 2.2);

      let alive = 0;
      for (const p of this.parts) {
        if (!p.free) {
          p.x = this.c.x + p.ox;
          p.y = this.c.y + p.oy;
          if (this.hit && a >= p.at) {
            p.free = true;
            // drift away from the node, mostly outward, a little sideways
            const dx = p.x - this.N.x, dy = p.y - this.N.y, L = Math.hypot(dx, dy) || 1;
            const nx = dx / L, ny = dy / L;
            const out = rand(25, 110), side = rand(-45, 45);
            p.vx = nx * out - ny * side;
            p.vy = ny * out + nx * side;
          }
          alive++;
        } else {
          p.life += dt;
          const drag = Math.exp(-1.6 * dt);
          p.vx *= drag; p.vy *= drag;
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.life < p.max) alive++;
        }
      }

      // node pops up, recoils on impact, leaves
      const r = this.hit ? Math.sin(clamp((a - T_HIT) / 0.34, 0, 1) * Math.PI) : 0;
      styleNode(this.node, a - T_NODE, T_OUT - T_NODE, -this.u.x * 4 * r, -this.u.y * 4 * r, 0.08 * r);
      this.done = this.hit && alive === 0 && a >= T_END;
      if (this.done) this.node.remove();
    }

    arc() {
      const a = this.age - T_NODE;
      const grow = easeOut(a / 0.45) * 0.3;
      const shrink = 1 - easeIn((this.age - T_OUT) / 0.35);
      drawArc(this.theta, grow * Math.max(0, shrink), (0.75 + this.flash * 0.25) * Math.max(0, shrink));
    }

    draw() {
      const a = this.age;
      const { c } = this;

      // 1) outlined red icon with a small aim arc facing the node
      const outlineA = clamp(a / T_APPEAR, 0, 1);
      if (!this.hit) {
        const sc = lerp(0.6, 1, easeOut(a / T_APPEAR));
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.globalAlpha = outlineA;
        ctx.strokeStyle = RED;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, 0, (ICON_R + 7) * sc, this.dir - 0.5, this.dir + 0.5); ctx.stroke();
        ctx.scale(sc, sc);
        ctx.translate(-12, -12);
        ctx.lineWidth = 1.8;
        ctx.stroke(paths[this.t.icon]);
        ctx.restore();
      }
      if (!this.hit) return;

      // 2) after contact: the icon's own pixels break off and drift away as pixel glyphs
      ctx.fillStyle = RED;
      const g = 2.2;                                            // pixel grid for the broken-off bits
      for (const p of this.parts) {
        if (!p.free) {
          ctx.globalAlpha = p.a;
          ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        } else {
          const q = p.life / p.max;
          if (q >= 1 || Math.random() < 0.12) continue;         // flicker
          ctx.globalAlpha = p.a * (1 - q * q);
          const x = Math.round(p.x / g) * g, y = Math.round(p.y / g) * g;
          ctx.fillRect(x, y, g * p.gw * (1 - q * 0.4), g * p.gh * (1 - q * 0.4));
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Visitor: a real user pops up on the ring and their request goes in  */
  /* ------------------------------------------------------------------ */
  class Visit {
    constructor(theta) {
      this.theta = theta;
      const { O, R0, box } = G;
      const c = Math.cos(theta), s = Math.sin(theta);
      this.N = { x: O.x + c * R0, y: O.y + s * R0 };
      this.node = makeNode('user', this.N.x, this.N.y);
      // where the ray from the node to the centre reaches the CPU board
      let t = Infinity;
      if (Math.abs(c) > 1e-3) t = Math.min(t, (box.r - O.x) / Math.abs(c));
      if (Math.abs(s) > 1e-3) t = Math.min(t, (box.b - O.y) / Math.abs(s));
      this.B = { x: O.x + c * t, y: O.y + s * t };
      this.age = 0;
      this.arrived = false;
    }

    update(dt) {
      this.age += dt;
      if (!this.arrived && this.age >= 1.15) { this.arrived = true; onVisit(); }
      styleNode(this.node, this.age, 1.45);
      this.done = this.age >= 1.8;
      if (this.done) this.node.remove();
    }

    arc() {
      const a = this.age;
      const shrink = 1 - easeIn((a - 1.45) / 0.3);
      drawArc(this.theta, easeOut(a / 0.4) * 0.16 * Math.max(0, shrink), 0.6 * Math.max(0, shrink));
    }

    draw() {
      const a = this.age;
      const q = clamp((a - 0.35) / 0.8, 0, 1);
      if (q <= 0) return;
      const e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
      const sx = this.N.x + (this.B.x - this.N.x) * (NODE_R / Math.hypot(this.B.x - this.N.x, this.B.y - this.N.y));
      const sy = this.N.y + (this.B.y - this.N.y) * (NODE_R / Math.hypot(this.B.x - this.N.x, this.B.y - this.N.y));
      const x = lerp(sx, this.B.x, e), y = lerp(sy, this.B.y, e);
      const fade = 1 - clamp((a - 1.2) / 0.4, 0, 1);

      // trail
      const grad = ctx.createLinearGradient(sx, sy, x, y);
      grad.addColorStop(0, 'rgba(34,197,94,0)');
      grad.addColorStop(1, `rgba(34,197,94,${0.7 * fade})`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(x, y); ctx.stroke();
      // packet
      ctx.globalAlpha = fade;
      ctx.fillStyle = 'rgba(34,197,94,.25)';
      ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(x - 3, y - 3, 6, 6);
      ctx.globalAlpha = 1;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Feedback                                                            */
  /* ------------------------------------------------------------------ */
  const rings = [];   // green ripple around a node on impact

  function onImpact(atk) {
    rings.push({ x: atk.N.x, y: atk.N.y, age: 0 });
    pulse(secureEl, 'rgba(34,197,94,.22)');
    cpuGlow.animate([{ opacity: 0.55 }, { opacity: 1, offset: 0.15 }, { opacity: 0.55 }], { duration: 700, easing: 'ease-out' });
    wave = 0;   // ripple of green across the die
    onBlocked(atk.t);
  }

  function onVisit() {
    pulse(workersEl, 'rgba(249,115,22,.2)');
    users += randInt(1, 3);
    usersEl.textContent = (users / 1000).toFixed(1) + 'K';
    [cpuLed, cpuLedGlow].forEach((el) => el.animate([{ opacity: 1 }, { opacity: 0.15 }, { opacity: 1 }], { duration: 260, iterations: 2 }));
  }

  function pulse(el, glow) {
    el.animate(
      [
        { transform: 'translate(-50%,-50%) scale(1)' },
        { transform: 'translate(-50%,-50%) scale(1.06)', boxShadow: `0 0 0 6px ${glow}`, offset: 0.35 },
        { transform: 'translate(-50%,-50%) scale(1)' },
      ],
      { duration: 480, easing: 'ease-out' }
    );
  }

  function drawRipples(dt) {
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.age += dt;
      const q = r.age / 0.6;
      if (q >= 1) { rings.splice(i, 1); continue; }
      ctx.globalAlpha = (1 - q) * 0.7;
      ctx.strokeStyle = GREEN;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, NODE_R + 4 + easeOut(q) * 22, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /* ------------------------------------------------------------------ */
  /* Side cards: counter, bars, live log                                 */
  /* ------------------------------------------------------------------ */
  const countEl = $('#count');
  const sessionEl = $('#sessionCount');
  const tileEl = $('#cpuBlocked');
  const usersEl = $('#cpuUsers');
  const barsEl = $('#bars');
  const logEl = $('#log');
  let total = 12847, session = 0, tile = 320, users = 8100, barHits = 0;

  const NBARS = 26;
  for (let i = 0; i < NBARS; i++) {
    const b = document.createElement('i');
    b.style.height = (i === NBARS - 1 ? 12 : rand(22, 92)) + '%';
    barsEl.appendChild(b);
  }

  const REGIONS = ['FRA', 'IAD', 'SIN', 'GRU', 'NRT', 'LHR', 'SYD', 'BOM', 'AMS', 'SFO'];
  const NETS = ['203.0.113', '198.51.100', '192.0.2'];

  function addLog(t, animate = true) {
    const li = document.createElement('li');
    li.className = 'row';
    if (!animate) li.style.animation = 'none';
    const time = new Date().toLocaleTimeString('en-GB');
    li.innerHTML = `<span class="ico">${svgIcon(t.icon)}</span>
      <div style="min-width:0"><div class="t">${t.name}</div>
      <div class="m">${pick(NETS)}.${randInt(2, 254)} · ${pick(REGIONS)} · ${time}</div></div>
      <span class="badge">Blocked</span>`;
    logEl.prepend(li);
    while (logEl.children.length > 5) logEl.lastElementChild.remove();
  }
  for (let i = 0; i < 4; i++) addLog(pick(THREATS), false);

  function onBlocked(t) {
    total++; session++; tile++;
    countEl.textContent = fmt(total);
    sessionEl.textContent = '+' + session;
    tileEl.textContent = String(tile).padStart(4, '0');

    const last = barsEl.lastElementChild;
    barHits++;
    last.style.height = Math.min(100, 12 + barHits * 16) + '%';
    last.classList.add('hot');
    setTimeout(() => last.classList.remove('hot'), 350);
    if (barHits >= 5) {
      barHits = 0;
      barsEl.firstElementChild.remove();
      const b = document.createElement('i');
      b.style.height = '4%';
      barsEl.appendChild(b);
      requestAnimationFrame(() => (b.style.height = '12%'));
    }
    addLog(t);
  }

  (function decorate() {
    let pts = [], y = 30;
    for (let i = 0; i <= 40; i++) { y = clamp(y + rand(-6, 6), 8, 42); pts.push(`${i * 5},${y.toFixed(1)}`); }
    $('#spark').innerHTML = `<polyline points="${pts.join(' ')}" fill="none" stroke="#0e1419" stroke-width="1.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`;

    const dots = $('#dots');
    for (let i = 0; i < 48; i++) {
      const d = document.createElement('i');
      if (Math.random() < 0.6) {
        d.className = 'on' + (Math.random() < 0.25 ? ' ping' : '');
        d.style.animationDelay = rand(0, 2.4).toFixed(2) + 's';
      }
      dots.appendChild(d);
    }

    const ticks = $('#ticks');
    for (let i = 0; i < 45; i++) {
      const tk = document.createElement('i');
      if (i === 31) tk.className = 'warn';
      ticks.appendChild(tk);
    }
  })();

  /* ------------------------------------------------------------------ */
  /* Scheduler + main loop                                               */
  /* ------------------------------------------------------------------ */
  let events = [];
  let attackIn = 0.2, visitIn = 1.2;
  let lastAngle = null;

  // pick a free spot on the ring: away from anything active, from a different side than last time
  function freeAngle(roomOutside) {
    for (let i = 0; i < 40; i++) {
      const a = rand(-Math.PI, Math.PI);
      if (events.some((e) => angDiff(e.theta, a) < 0.85)) continue;
      if (lastAngle !== null && angDiff(lastAngle, a) < 1.0) continue;
      if (roomOutside && edgeDist(a, 30) < G.R0 + NODE_R + ICON_R * 2 + 40) continue;
      lastAngle = a;
      return a;
    }
    return null;
  }

  // die activity: a few dots blink at random, and a green wave sweeps across after a block
  let blinkIn = 0, wave = -1;
  function dieActivity(dt) {
    blinkIn -= dt;
    if (blinkIn <= 0) {
      blinkIn = rand(0.08, 0.22);
      const d = pick(cpuDots);
      d.classList.add('on');
      setTimeout(() => d.classList.remove('on'), rand(120, 360));
    }
    if (wave >= 0) {
      wave += dt * 26;
      const k = Math.floor(wave);
      for (let i = 0; i < cpuDots.length; i++) {
        const x = i % 7, y = (i / 7) | 0;
        if (x + y === k) {
          const d = cpuDots[i];
          d.classList.add('on');
          setTimeout(() => d.classList.remove('on'), 140);
        }
      }
      if (k > 12) wave = -1;
    }
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    attackIn -= dt;
    visitIn -= dt;
    if (attackIn <= 0) {
      const a = events.filter((e) => e instanceof Attack).length < 3 ? freeAngle(true) : null;
      if (a !== null) events.push(new Attack(a));
      attackIn = reduceMotion ? rand(2.5, 3.5) : rand(0.75, 1.35);
    }
    if (visitIn <= 0) {
      const a = freeAngle(false);
      if (a !== null) events.push(new Visit(a));
      visitIn = rand(1.8, 3.2);
    }

    ctx.clearRect(0, 0, W, H);
    for (const e of events) e.update(dt);
    events = events.filter((e) => !e.done);
    for (const e of events) e.arc();
    drawRipples(dt);
    for (const e of events) e.draw();
    dieActivity(dt);

    requestAnimationFrame(frame);
  }

  layout();
  new ResizeObserver(() => {
    layout();
    events.forEach((e) => e.node.remove());
    events = [];
  }).observe(stage);
  requestAnimationFrame((t) => { last = t; frame(t); });
})();
