/* Bento 02 · Connected workflows.
   A hub device in the middle (your mark under a glass pane, I/O ports on both sides), wired to
   six tools mirrored left and right. Events run along the wires both ways; the port they use
   lights up and the tool confirms. Monochrome white/grey, same material as the firewall bento. */
(() => {
  'use strict';

  const svg = document.querySelector('#flow');
  if (!svg) return;
  const NS = 'http://www.w3.org/2000/svg';
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const r2 = (n) => Math.round(n * 100) / 100;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const VW = 400, VH = 368;
  const CX = 200, CY = 184;          // hub centre
  const H = 62;                      // hub half-size
  const TILE = 48, TR = 13;          // tool tile size / corner radius
  const PORT_Y = [-24, 0, 24];       // port rows on each side of the hub
  const COL = 150;                   // horizontal distance from the hub centre to a tool column
  const ROW = 100;                   // vertical distance between tool rows
  const BUS = 92;                    // where the wires turn (distance from hub centre)

  // generic, monochrome tool icons (24×24 strokes)
  const ICONS = {
    mail: 'M4 6.5h16v11H4zM4.5 7.2L12 12.6l7.5-5.4',
    branch: 'M7 4.5v11M7 15.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5M17 3.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5M17 8.5c0 4.5-10 2.5-10 7',
    calendar: 'M4.5 6h15v14h-15zM4.5 10h15M8.5 3.5v4M15.5 3.5v4',
    chat: 'M5 5.5h14v9.5H10l-5 4z M8.5 10h7',
    cloud: 'M7.2 17.5a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17.3 8.6a4.3 4.3 0 0 1 .2 8.9z',
    db: 'M5 6.5c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3zM5 6.5v11c0 1.7 3.1 3 7 3s7-1.3 7-3v-11M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3',
  };

  // three tools per side, mirrored; each uses the port on the same row
  const TOOLS = [];
  [['mail', 'branch', 'calendar'], ['chat', 'cloud', 'db']].forEach((ids, s) => {
    const side = s === 0 ? -1 : 1;
    ids.forEach((id, row) => {
      TOOLS.push({ id, side, row, x: CX + side * COL, y: CY + (row - 1) * ROW, py: CY + PORT_Y[row] });
    });
  });

  // polyline with rounded corners
  function rounded(pts, r) {
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const l1 = Math.hypot(x1 - x0, y1 - y0), l2 = Math.hypot(x2 - x1, y2 - y1);
      const k = Math.min(r, l1 / 2, l2 / 2);
      const ax = x1 - ((x1 - x0) / l1) * k, ay = y1 - ((y1 - y0) / l1) * k;
      const bx = x1 + ((x2 - x1) / l2) * k, by = y1 + ((y2 - y1) / l2) * k;
      d += `L${r2(ax)} ${r2(ay)}Q${x1} ${y1} ${r2(bx)} ${r2(by)}`;
    }
    const [xe, ye] = pts[pts.length - 1];
    return d + `L${xe} ${ye}`;
  }

  // port → out to the bus → along the bus to the tool's row → into the tool's inner side
  function wire(t) {
    const px = CX + t.side * (H + 6);
    const bx = CX + t.side * BUS;
    const ex = t.x - t.side * (TILE / 2);
    if (t.py === t.y) return `M${px} ${t.py}H${ex}`;
    return rounded([[px, t.py], [bx, t.py], [bx, t.y], [ex, t.y]], 12);
  }

  /* ---------- the hub device ---------- */
  function hub() {
    const L = 40, gw = L * 0.2, lx = -L / 2, ly = -L / 2;
    const slit = (c) => {
      const x0 = r2(lx + L * c - gw / 2), x1 = r2(lx + L * c + gw / 2), xc = r2(lx + L * c);
      return `M${x0} ${ly}H${x1}L${xc} 0zM${x0} ${ly + L}H${x1}L${xc} 0z`;
    };
    const mark = `M${lx} ${ly}h${L}v${L}h-${L}z${slit(0.3)}${slit(0.7)}`;
    const P = 44;                                   // glass pane half-size
    let g = `<g id="flHub" transform="translate(${CX} ${CY})">`;

    // ports on both sides (drawn first, so the housing sits over their inner ends)
    [-1, 1].forEach((side) => {
      PORT_Y.forEach((y, row) => {
        const x = side * (H + 1);
        g += `<rect x="${x - 6}" y="${y - 5}" width="12" height="10" rx="3" fill="#eef0ef" stroke="#cfd4d2" stroke-width=".8"/>
          <circle class="fl-led" data-side="${side}" data-row="${row}" cx="${x + side * 2.2}" cy="${y}" r="1.7" fill="#c3c9c6"/>`;
      });
    });

    // housing + recessed tray
    g += `<rect x="${-H}" y="${-H}" width="${H * 2}" height="${H * 2}" rx="24" fill="url(#flShell)" stroke="#d4d8d6" filter="url(#flLift)"/>
      <rect x="${-H + 1.2}" y="${-H + 1.2}" width="${H * 2 - 2.4}" height="${H * 2 - 2.4}" rx="22.8" fill="none" stroke="#fff" stroke-width="1.2"/>
      <rect x="${-H + 8}" y="${-H + 8}" width="${H * 2 - 16}" height="${H * 2 - 16}" rx="17" fill="url(#flTray)" stroke="#d6dad8"/>`;

    // corner screws + vents top/bottom + status LEDs (all mirrored)
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
      const x = sx * 46, y = sy * 46;
      g += `<circle cx="${x}" cy="${y}" r="2.6" fill="url(#flScrew)" stroke="#b9bfbc" stroke-width=".5"/>
        <path d="M${x - 1.2} ${y}h2.4M${x} ${y - 1.2}v2.4" stroke="#a3aaa6" stroke-width=".6" stroke-linecap="round"/>`;
    });
    [-1, 1].forEach((sy) => {
      for (let i = -2; i <= 2; i++) g += `<rect x="${i * 6 - 2}" y="${sy * 51 - 1}" width="4" height="2" rx="1" fill="#cdd2d0"/>`;
    });

    // glass pane with the mark underneath
    g += `<rect x="${-P}" y="${-P}" width="${P * 2}" height="${P * 2}" rx="12" fill="#f8f9f9"/>
      <path id="flMark" d="${mark}" fill="#cdd2d0" fill-rule="evenodd"/>
      <clipPath id="flPane"><rect x="${-P}" y="${-P}" width="${P * 2}" height="${P * 2}" rx="12"/></clipPath>
      <g clip-path="url(#flPane)">
        <rect x="${-P}" y="${-P}" width="${P * 2}" height="${P * 2}" fill="url(#flGlass)"/>
        <path d="M${-P} ${P * 0.24}L${P * 0.24} ${-P}h${P * 0.32}L${-P} ${P * 0.56}z" fill="#fff" opacity=".45"/>
        <path d="M${-P} ${P * 0.8}L${P * 0.8} ${-P}h${P * 0.1}L${-P} ${P * 0.9}z" fill="#fff" opacity=".35"/>
        <rect id="flSweep" x="${-P - 30}" y="${-P}" width="${P * 0.7}" height="${P * 2}" fill="url(#flSweepGrad)" transform="skewX(-20)" opacity="0"/>
      </g>
      <rect x="${-P + 0.5}" y="${-P + 0.5}" width="${P * 2 - 1}" height="${P * 2 - 1}" rx="11.5" fill="none" stroke="#fff" stroke-width="1"/>
      <rect x="${-P - 0.3}" y="${-P - 0.3}" width="${P * 2 + 0.6}" height="${P * 2 + 0.6}" rx="12.3" fill="none" stroke="#c4c9c7" stroke-width=".6"/>`;
    return g + `</g>`;
  }

  /* ---------- build the scene ---------- */
  let s = `<defs>
    <radialGradient id="flShell" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#eceeed"/></radialGradient>
    <radialGradient id="flTray" cx=".5" cy=".5" r=".72"><stop offset="0" stop-color="#eef0ef"/><stop offset="1" stop-color="#e3e6e5"/></radialGradient>
    <radialGradient id="flScrew" cx=".35" cy=".32" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#d6dad8"/><stop offset="1" stop-color="#a8afac"/></radialGradient>
    <linearGradient id="flGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".35" stop-color="#fff" stop-opacity=".08"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".2"/></linearGradient>
    <linearGradient id="flSweepGrad" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="flTile" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#f4f6f5"/></linearGradient>
    <filter id="flShadow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="0" stdDeviation="3" flood-color="#1c2620" flood-opacity=".1"/></filter>
    <filter id="flLift" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="0" stdDeviation="7" flood-color="#1c2620" flood-opacity=".13"/></filter>
    <filter id="flBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>
  </defs>`;

  // wires
  TOOLS.forEach((t) => {
    t.d = wire(t);
    s += `<path d="${t.d}" fill="none" stroke="#e3e6e5" stroke-width="1.3" stroke-linecap="round"/>`;
  });
  s += `<g id="flTrails"></g>`;

  // tool tiles
  TOOLS.forEach((t, i) => {
    const h = TILE / 2;
    s += `<g id="flT${i}" transform="translate(${t.x} ${t.y})">
      <g class="fl-pop">
        <rect x="${-h}" y="${-h}" width="${TILE}" height="${TILE}" rx="${TR}" fill="url(#flTile)" stroke="#e1e4e3" filter="url(#flShadow)"/>
        <rect x="${-h + 1}" y="${-h + 1}" width="${TILE - 2}" height="${TILE - 2}" rx="${TR - 1}" fill="none" stroke="#fff"/>
        <g transform="translate(-10 -10) scale(${20 / 24})" fill="none" stroke="#6b7470" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[t.id]}"/></g>
      </g>
      <g class="fl-badge" opacity="0">
        <circle r="6.5" fill="#3a413d" stroke="#fff" stroke-width="1.5"/>
        <path d="M-2.6 .2l1.8 1.8 3.4-3.6" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
    </g>`;
  });

  s += hub();

  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.innerHTML = s;

  /* ---------- motion ---------- */
  const trails = svg.querySelector('#flTrails');
  const sweep = svg.querySelector('#flSweep');
  const tiles = TOOLS.map((_, i) => svg.querySelector('#flT' + i));
  const leds = {};
  svg.querySelectorAll('.fl-led').forEach((el) => { leds[el.dataset.side + ':' + el.dataset.row] = el; });

  TOOLS.forEach((t) => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', t.d);
    t.path = p;
    t.len = p.getTotalLength();
  });

  const packets = [];
  const busy = new Set();
  const TRAIL = 30;

  function send() {
    const free = TOOLS.map((_, i) => i).filter((i) => !busy.has(i));
    if (!free.length) return;
    const i = pick(free);
    busy.add(i);
    const t = TOOLS[i];
    const inbound = Math.random() < 0.5;            // tool → hub, or hub → tool

    const mk = (stroke, width, extra = {}) => {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', t.d);
      p.setAttribute('fill', 'none');
      p.setAttribute('stroke', stroke);
      p.setAttribute('stroke-width', width);
      p.setAttribute('stroke-linecap', 'round');
      p.setAttribute('stroke-dasharray', `${TRAIL} ${t.len + TRAIL + 10}`);
      Object.entries(extra).forEach(([k, v]) => p.setAttribute(k, v));
      return p;
    };
    const glow = mk('#b3bab6', 4, { filter: 'url(#flBlur)', opacity: '.45' });
    const trail = mk('#8f9692', 1.5);
    const dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('r', '2.6');
    dot.setAttribute('fill', '#3a413d');
    trails.append(glow, trail, dot);
    if (!inbound) lightPort(t);                      // leaving the hub: its port lights first
    packets.push({ i, t, inbound, glow, trail, dot, age: 0, dur: t.len / 140 + 0.3 });
  }

  function lightPort(t) {
    const led = leds[t.side + ':' + t.row];
    if (!led) return;
    led.animate([{ fill: '#c3c9c6' }, { fill: '#2f3532', offset: 0.15 }, { fill: '#2f3532', offset: 0.6 }, { fill: '#c3c9c6' }],
      { duration: 700, easing: 'ease-out' });
  }

  function arrive(pk) {
    if (pk.inbound) {
      lightPort(pk.t);
      // a soft light sweep across the glass pane
      sweep.animate([{ transform: 'translateX(0) skewX(-20deg)', opacity: 0 },
                     { transform: 'translateX(60px) skewX(-20deg)', opacity: 0.9, offset: 0.4 },
                     { transform: 'translateX(150px) skewX(-20deg)', opacity: 0 }],
        { duration: 900, easing: 'ease-out' });
    } else {
      const tile = tiles[pk.i];
      tile.querySelector('.fl-pop').animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: 0.35 }, { transform: 'scale(1)' }],
        { duration: 420, easing: 'ease-out' });
      const bx = TILE / 2 - 3, by = -TILE / 2 + 3;
      tile.querySelector('.fl-badge').animate(
        [{ opacity: 0, transform: `translate(${bx}px, ${by}px) scale(.5)` },
         { opacity: 1, transform: `translate(${bx}px, ${by}px) scale(1)`, offset: 0.2 },
         { opacity: 1, transform: `translate(${bx}px, ${by}px) scale(1)`, offset: 0.75 },
         { opacity: 0, transform: `translate(${bx}px, ${by}px) scale(1)` }],
        { duration: 1000, easing: 'ease-out' });
    }
  }

  let sendIn = 0.4, last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    sendIn -= dt;
    if (sendIn <= 0) { send(); sendIn = rand(0.55, 1.1); }

    for (let k = packets.length - 1; k >= 0; k--) {
      const pk = packets[k];
      pk.age += dt;
      const q = clamp(pk.age / pk.dur, 0, 1);
      const e = ease(q);
      // distance along the wire from the hub; inbound packets run it backwards
      const along = pk.inbound ? (1 - e) * pk.t.len : e * pk.t.len;
      const pt = pk.t.path.getPointAtLength(along);
      pk.dot.setAttribute('cx', r2(pt.x));
      pk.dot.setAttribute('cy', r2(pt.y));
      // the bright dash trails behind the packet
      const off = pk.inbound ? -along : TRAIL - along;
      pk.trail.setAttribute('stroke-dashoffset', r2(off));
      pk.glow.setAttribute('stroke-dashoffset', r2(off));
      const fade = q < 0.12 ? q / 0.12 : q > 0.9 ? (1 - q) / 0.1 : 1;
      pk.dot.setAttribute('opacity', fade.toFixed(3));
      pk.trail.setAttribute('opacity', fade.toFixed(3));
      if (q >= 1) {
        arrive(pk);
        pk.trail.remove(); pk.glow.remove(); pk.dot.remove();
        packets.splice(k, 1);
        busy.delete(pk.i);
      }
    }
    requestAnimationFrame(frame);
  }
  if (!reduce) requestAnimationFrame((t) => { last = t; frame(t); });
})();
