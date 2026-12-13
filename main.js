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

  const RED = 'rgb(232, 30, 37)';
  // green accent, like the reference: icons run green → lime, arcs fade green → soft teal
  const ACCENT = '#22b66a';
  const ARC_MID = (a) => `rgba(34,182,106,${a.toFixed(3)})`;
  const ARC_END = (a) => `rgba(76,201,165,${a.toFixed(3)})`;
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
  // defenses + users (drawn with the green gradient, in DOM)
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
  const userPath = new Path2D(D_ICONS.user);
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
  const DEFENSES = ['shield', 'wall', 'ban'];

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
    sctx.beginPath(); sctx.arc(0, 0, RING_R, dir - 0.55, dir + 0.55); sctx.stroke();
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
    const bw = clamp(W * 0.28, 160, 206);   // ~82% of the previous size
    const bh = Math.round(bw * CPU_ASPECT);
    cpuWrap.style.width = bw + 'px';
    cpuWrap.style.height = bh + 'px';
    place(cpuWrap, O.x - bw / 2, O.y - bh / 2);

    // the ring the defenses live on: clear of the CPU, with room outside for threats
    const halfDiag = Math.hypot(bw / 2, bh / 2);
    const R0 = halfDiag + 36;      // close in around the CPU
    // three evenly spaced rings: near (the node ring, close to the CPU), middle, and outer.
    // Spread them as wide as the card allows so threats have a real approach from the outer ring.
    const gap = clamp((Math.min(W, H) / 2 - 20 - R0) / 2, 50, 95);
    const radii = [R0, R0 + gap, R0 + gap * 2];
    G = { O, bw, bh, R0, outer: radii[2], box: { l: O.x - bw / 2, r: O.x + bw / 2, t: O.y - bh / 2, b: O.y + bh / 2 } };

    const n = (v) => v.toFixed(1);
    const far = Math.hypot(W, H);
    let s = '';
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;   // | - and X through the centre
      s += `<line x1="${n(O.x)}" y1="${n(O.y)}" x2="${n(O.x + Math.cos(a) * far)}" y2="${n(O.y + Math.sin(a) * far)}" stroke="#f0f1f1"/>`;
    }
    radii.forEach((rr) => {
      s += `<circle cx="${n(O.x)}" cy="${n(O.y)}" r="${n(rr)}" fill="none" stroke="#ebedec"/>`;
    });
    // dots only where the lines cross the node ring; a white halo opens a small gap in the lines
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      const x = n(O.x + Math.cos(a) * R0), y = n(O.y + Math.sin(a) * R0);
      s += `<circle cx="${x}" cy="${y}" r="6.5" fill="#fff"/>
        <circle cx="${x}" cy="${y}" r="3.6" fill="#fff" stroke="#e1e4e3"/>`;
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
    el.innerHTML = svgIcon(icon, 1.8).replace('stroke="currentColor"', 'stroke="url(#nodeGrad)"');
    place(el, x, y);
    el.style.transform = 'scale(0)';
    nodesEl.appendChild(el);
    return el;
  }

  // pop in with a little overshoot, hold, shrink out; optional recoil offset
  const backOut = (t) => { t = clamp(t, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  function styleNode(el, age, outAt, kx = 0, ky = 0, squash = 0) {
    const sIn = backOut(age / 0.3);         // the circle grows from a tiny dot to full size first
    const out = clamp((age - outAt) / 0.24, 0, 1);
    const s = sIn * (1 - out * 0.6) * (1 - squash);
    el.style.transform = `translate(${kx.toFixed(2)}px, ${ky.toFixed(2)}px) scale(${s.toFixed(3)})`;
    el.style.opacity = (clamp(age / 0.08, 0, 1) * (1 - out)).toFixed(3);
    const ic = el.firstElementChild;
    if (ic) {
      // same moment and pace as the circle: the icon fades in while the circle grows
      const q = clamp(age / 0.3, 0, 1);
      ic.style.opacity = clamp(q * 1.4, 0, 1).toFixed(3);
      ic.style.transform = '';
    }
  }

  function drawArc(theta, half, alpha) {
    if (half <= 0.002 || alpha <= 0.01) return;
    const { O, R0 } = G;
    const a0 = theta - half, span = 2 * half;
    ctx.lineWidth = 2;
    ctx.lineCap = 'butt';
    ctx.globalAlpha = 1;

    if (ctx.createConicGradient) {
      // two strokes with white space around the node: each is solid next to the gap and fades out away from the node
      const gap = (NODE_R + 9) / R0;
      const len = half - gap;
      if (len <= 0.004) return;
      const f = len / (Math.PI * 2);
      const left = ctx.createConicGradient(theta - half, O.x, O.y);
      left.addColorStop(0, ARC_END(0));
      left.addColorStop(f * 0.5, ARC_MID(alpha * 0.35));
      left.addColorStop(f, ARC_MID(alpha));
      left.addColorStop(1, ARC_MID(alpha));
      ctx.strokeStyle = left;
      ctx.beginPath(); ctx.arc(O.x, O.y, R0, theta - half, theta - gap); ctx.stroke();
      const right = ctx.createConicGradient(theta + gap, O.x, O.y);
      right.addColorStop(0, ARC_MID(alpha));
      right.addColorStop(f * 0.5, ARC_MID(alpha * 0.35));
      right.addColorStop(f, ARC_END(0));
      right.addColorStop(1, ARC_END(0));
      ctx.strokeStyle = right;
      ctx.beginPath(); ctx.arc(O.x, O.y, R0, theta + gap, theta + half); ctx.stroke();
      return;
    }

    // fallback: fine butt-capped steps (no overlaps, so no visible seams)
    const N = 48;
    ctx.strokeStyle = ACCENT;
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N;
      const k = clamp((0.5 - Math.abs(u - 0.5)) / 0.2, 0, 1);
      ctx.globalAlpha = alpha * k;
      ctx.beginPath();
      ctx.arc(O.x, O.y, R0, a0 + span * (i / N), a0 + span * ((i + 1) / N));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /* ------------------------------------------------------------------ */
  /* Attack: defense pops up, threat appears, closes in, pixel-dissolves */
  /* ------------------------------------------------------------------ */
  // how a threat breaks apart: 'ascii' (default) turns the icon into scrambling characters;
  // open the page with ?fx=pixel for the pixel-glyph version instead
  const FX = new URLSearchParams(location.search).get('fx') === 'pixel' ? 'pixel' : 'ascii';
  const CELL = 5.4;                                   // character grid size (px)
  const GLYPHS = '#%&@$*+=<>/\\|01x?!:;';
  const snap = (v) => Math.round(v / CELL) * CELL;

  // re-sample the icon into a character grid, scaled up so the burst is as big as the node it
  // hit (same diameter), and nudged outward along u so it sits just outside that node
  function toGlyphs(parts, u) {
    const icon = parts.filter((p) => Math.hypot(p.ox, p.oy) < ICON_R + 3);   // icon only, not the aim arc
    const ext = Math.max(...icon.map((p) => Math.max(Math.abs(p.ox), Math.abs(p.oy)))) || ICON_R;
    const S = NODE_R / ext;
    const shift = 6;
    const cells = new Map();
    for (const p of icon) {
      const x = p.ox * S + u.x * shift, y = p.oy * S + u.y * shift;
      const k = Math.round(x / CELL) + ',' + Math.round(y / CELL);
      cells.set(k, (cells.get(k) || 0) + 1);
    }
    const out = [];
    for (const [k, n] of cells) {
      if (n < 1) continue;
      const [gx, gy] = k.split(',').map(Number);
      out.push({
        ox: gx * CELL, oy: gy * CELL, x: 0, y: 0, vx: 0, vy: 0,
        free: false, at: 0, life: 0, max: rand(0.55, 1.05), a: rand(0.8, 1),
        ch: pick(GLYPHS), swap: rand(0.03, 0.09),
      });
    }
    return out;
  }

  // timeline (seconds): icon appears → flies in as an outline → touches the node → crumbles into pixels
  const T_APPEAR = 0.25;          // outline icon fully visible
  const T_HIT = 1.12;             // icon touches the node (after its run in from the outer ring, 25% faster)
  const T_NODE = T_HIT - 0.4;     // defense node pops up only when the threat is already close
  const T_OUT = T_HIT + 0.75;     // node leaves
  const T_END = T_OUT + 0.35;
  const ICON_R = 12;              // half-size of the outlined icon
  const RING_R = 22;              // dashed circle around the icon; the red aim arc sits on it

  class Attack {
    constructor(theta) {
      this.theta = theta;
      this.t = pick(THREATS);
      const { O, R0 } = G;
      const c = Math.cos(theta), s = Math.sin(theta);
      this.N = { x: O.x + c * R0, y: O.y + s * R0 };
      this.node = makeNode(pick(DEFENSES), this.N.x, this.N.y);

      // the threat shows up further out on the same line and flies straight down it at the node
      const start = Math.max(R0 + NODE_R + RING_R + 26, Math.min(G.outer, edgeDist(theta, 28)));
      this.S = { x: O.x + c * start, y: O.y + s * start };
      const dx = this.S.x - this.N.x, dy = this.S.y - this.N.y, L = Math.hypot(dx, dy) || 1;
      this.u = { x: dx / L, y: dy / L };                            // node → threat
      const at = (d) => ({ x: this.N.x + this.u.x * d, y: this.N.y + this.u.y * d });
      this.Tc = at(NODE_R + RING_R + 1);                            // the red arc touches the node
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
        if (FX === 'ascii') this.parts = toGlyphs(this.parts, this.u);   // the icon turns into characters
        const hold = FX === 'ascii' ? 0.08 : 0, speed = FX === 'ascii' ? 220 : 300;
        for (const p of this.parts) {
          const px = this.c.x + p.ox, py = this.c.y + p.oy;
          p.at = T_HIT + hold + Math.hypot(px - this.front.x, py - this.front.y) / speed + rand(0, 0.03);
        }
        onImpact(this);
      }
      this.flash = Math.max(0, this.flash - dt * 2.2);

      let alive = 0;
      for (const p of this.parts) {
        if (p.ch && (p.swap -= dt) <= 0) { p.ch = pick(GLYPHS); p.swap = rand(0.04, 0.1); }   // scramble
        if (!p.free) {
          p.x = this.c.x + p.ox;
          p.y = this.c.y + p.oy;
          if (this.hit && a >= p.at) {
            p.free = true;
            // drift away from the node, mostly outward, a little sideways
            const dx = p.x - this.N.x, dy = p.y - this.N.y, L = Math.hypot(dx, dy) || 1;
            const nx = dx / L, ny = dy / L;
            const out = (p.ch ? rand(18, 70) : rand(25, 110)) * 1.25, side = (p.ch ? rand(-25, 25) : rand(-45, 45)) * 1.25;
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
      const grow = easeOut(a / 0.45) * 0.48;   // half-angle of the green arc: wide, reaching well along the ring
      const shrink = 1 - easeIn((this.age - T_OUT) / 0.35);
      drawArc(this.theta, grow * Math.max(0, shrink), (0.75 + this.flash * 0.25) * Math.max(0, shrink));
    }

    draw() {
      const a = this.age;
      const { c } = this;

      // 1) outlined red icon inside a dashed grey circle, with a red aim arc on the circle facing the node
      const outlineA = clamp(a / T_APPEAR, 0, 1);
      const sc = lerp(0.6, 1, easeOut(a / T_APPEAR));
      const ringA = outlineA * (1 - clamp((a - T_HIT) / 0.2, 0, 1));   // the dashed circle fades as it shatters
      if (ringA > 0.01) {
        ctx.save();
        ctx.globalAlpha = ringA;
        // solid white disc so the background lines don't show through the circle
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(c.x, c.y, RING_R * sc, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#c9cfcc';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3.5]);
        ctx.beginPath(); ctx.arc(c.x, c.y, RING_R * sc, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      if (!this.hit) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.globalAlpha = outlineA;
        ctx.strokeStyle = RED;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, 0, RING_R * sc, this.dir - 0.55, this.dir + 0.55); ctx.stroke();
        ctx.scale(sc, sc);
        ctx.translate(-12, -12);
        ctx.lineWidth = 1.8;
        ctx.stroke(paths[this.t.icon]);
        ctx.restore();
      }
      if (!this.hit) return;

      // 2) after contact: the icon breaks apart
      ctx.fillStyle = RED;
      if (FX === 'ascii') {
        // scrambling characters on a grid, stepping outward and fading
        ctx.font = '700 6.4px "JetBrains Mono", ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const p of this.parts) {
          const q = p.free ? p.life / p.max : 0;
          if (q >= 1 || (p.free && Math.random() < 0.1)) continue;
          ctx.globalAlpha = p.a * (1 - q * q);
          ctx.fillText(p.ch, snap(p.x), snap(p.y));
        }
        ctx.globalAlpha = 1;
        return;
      }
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
      // the visitor starts further out on the same line, like a threat, and flies straight in
      const start = Math.max(R0 + NODE_R + RING_R + 26, Math.min(G.outer, edgeDist(theta, 28)));
      this.S = { x: O.x + c * start, y: O.y + s * start };
      // where the line reaches the CPU board
      let t = Infinity;
      if (Math.abs(c) > 1e-3) t = Math.min(t, (box.r - O.x) / Math.abs(c));
      if (Math.abs(s) > 1e-3) t = Math.min(t, (box.b - O.y) / Math.abs(s));
      this.tEdge = t;
      this.B = { x: O.x + c * t * 0.8, y: O.y + s * t * 0.8 };   // goes in underneath the CPU
      // speed on arrival at the ring = end speed of the fly-in curve (derivative 1.7 at t = 1)
      const vIn = 1.7 * Math.hypot(this.N.x - this.S.x, this.N.y - this.S.y) / (T_HIT - 0.2);
      this.tRun = Math.hypot(this.B.x - this.N.x, this.B.y - this.N.y) / vIn;
      this.dir = theta + Math.PI;               // the green aim arc faces the way it is heading
      this.c = { ...this.S };
      this.age = 0;
      this.passed = false;
      this.arrived = false;
    }

    update(dt) {
      this.age += dt;
      const a = this.age;
      if (a < T_HIT) {
        // fly in speeding up, exactly like a threat
        const t = clamp((a - 0.2) / (T_HIT - 0.2), 0, 1);
        const k = 0.3 * t + 0.7 * t * t;
        this.c = { x: lerp(this.S.x, this.N.x, k), y: lerp(this.S.y, this.N.y, k) };
      } else {
        // the node lets it through: it passes on to the CPU
        // keeps the speed it arrived with (no slowing down) until it is under the CPU
        const q = clamp((a - T_HIT) / this.tRun, 0, 1);
        this.c = { x: lerp(this.N.x, this.B.x, q), y: lerp(this.N.y, this.B.y, q) };
      }
      if (!this.arrived && a >= T_HIT + this.tRun * 0.85) { this.arrived = true; onVisit(); }
      this.done = a >= T_HIT + this.tRun + 0.05;
    }

    arc() {}

    draw() {
      const a = this.age, { c } = this;
      const appear = clamp(a / T_APPEAR, 0, 1);
      const sc = lerp(0.6, 1, easeOut(a / T_APPEAR));
      // fades out the closer it gets to the CPU: full strength at the ring, gone at the board edge
      const dist = Math.hypot(c.x - G.O.x, c.y - G.O.y);
      const fade = appear * clamp((dist - this.tEdge) / (G.R0 - this.tEdge), 0, 1);
      if (fade <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = fade;
      // dashed grey circle on a solid white disc, like the threats
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(c.x, c.y, RING_R * sc, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c9cfcc';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3.5]);
      ctx.beginPath(); ctx.arc(c.x, c.y, RING_R * sc, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      // green aim arc and the person icon in the green → lime gradient
      const g = ctx.createLinearGradient(0, c.y - 12 * sc, 0, c.y + 12 * sc);
      g.addColorStop(0, '#119a55'); g.addColorStop(1, '#8fd418');
      ctx.strokeStyle = g;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(c.x, c.y, RING_R * sc, this.dir - 0.55, this.dir + 0.55); ctx.stroke();
      ctx.translate(c.x, c.y);
      ctx.scale(sc, sc);
      ctx.translate(-12, -12);
      ctx.lineWidth = 1.8;
      ctx.stroke(userPath);
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Feedback                                                            */
  /* ------------------------------------------------------------------ */
  const rings = [];   // green ripple around a node on impact

  function onImpact(atk) {
    cpuGlow.animate([{ opacity: 0.85 }, { opacity: 1, offset: 0.15 }, { opacity: 0.85 }], { duration: 700, easing: 'ease-out' });
    onBlocked(atk.t);
  }

  function onVisit() {
    users += randInt(1, 3);
    usersEl.textContent = (users / 1000).toFixed(1) + 'K';
    [cpuLed, cpuLedGlow].forEach((el) => el.animate([{ opacity: 1 }, { opacity: 0.15 }, { opacity: 1 }], { duration: 260, iterations: 2 }));
  }

  function drawRipples(dt) {
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.age += dt;
      const q = r.age / 0.6;
      if (q >= 1) { rings.splice(i, 1); continue; }
      ctx.globalAlpha = (1 - q) * 0.7;
      ctx.strokeStyle = ACCENT;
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

  // nodes only ever sit where the 8 lines (| - X) cross the defense ring
  const SLOTS = Array.from({ length: 8 }, (_, k) => (k * Math.PI) / 4);
  function freeAngle(roomOutside) {
    // keep a free slot between active nodes: never the same slot or a neighbouring one (45° away)
    const open = SLOTS.filter((a) =>
      !events.some((e) => angDiff(e.theta, a) < Math.PI / 4 + 0.1) &&
      (lastAngle === null || angDiff(lastAngle, a) > 0.1) &&
      (!roomOutside || edgeDist(a, 30) >= G.R0 + NODE_R + RING_R + 24));
    if (!open.length) return null;
    const a = pick(open);
    lastAngle = a;
    return a;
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
      const a = freeAngle(true);
      if (a !== null) events.push(new Visit(a));
      visitIn = rand(1.8, 3.2);
    }

    ctx.clearRect(0, 0, W, H);
    for (const e of events) e.update(dt);
    events = events.filter((e) => !e.done);
    for (const e of events) e.arc();
    drawRipples(dt);
    for (const e of events) e.draw();

    requestAnimationFrame(frame);
  }

  layout();
  new ResizeObserver(() => {
    layout();
    events.forEach((e) => e.node && e.node.remove());
    events = [];
  }).observe(stage);
  requestAnimationFrame((t) => { last = t; frame(t); });
})();
