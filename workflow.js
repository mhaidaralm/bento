/* Bento 02 · Connected workflows: a glass hub in the middle, wired to the tools around it
   with right-angled connectors. Events travel along the wires in both directions.
   Monochrome white/grey, same material language as the firewall bento. */
(() => {
  'use strict';

  const svg = document.querySelector('#flow');
  if (!svg) return;
  const NS = 'http://www.w3.org/2000/svg';
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const VW = 400, VH = 368;
  const HUB = { x: 200, y: 184, s: 76 };
  const TILE = 52, R = 12;

  // generic, monochrome tool icons (24×24 strokes)
  const ICONS = {
    mail: 'M4 6.5h16v11H4zM4.5 7.2L12 12.6l7.5-5.4',
    chat: 'M5 5.5h14v9.5H10l-5 4z M8.5 10h7',
    cloud: 'M7.2 17.5a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17.3 8.6a4.3 4.3 0 0 1 .2 8.9z',
    db: 'M5 6.5c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3zM5 6.5v11c0 1.7 3.1 3 7 3s7-1.3 7-3v-11M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3',
    calendar: 'M4.5 6h15v14h-15zM4.5 10h15M8.5 3.5v4M15.5 3.5v4',
    branch: 'M7 4.5v11M7 15.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5M17 3.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5M17 8.5c0 4.5-10 2.5-10 7',
  };

  // tools around the hub; side = which side of the hub its wire leaves from, off = lane offset on that side
  const TOOLS = [
    { id: 'mail', x: 118, y: 62, side: -1, off: -16 },
    { id: 'branch', x: 54, y: 184, side: -1, off: 0 },
    { id: 'calendar', x: 92, y: 300, side: -1, off: 16 },
    { id: 'chat', x: 300, y: 54, side: 1, off: -16 },
    { id: 'cloud', x: 346, y: 184, side: 1, off: 0 },
    { id: 'db', x: 312, y: 302, side: 1, off: 16 },
  ];

  // gear outline for the hub
  function gearPath(cx, cy, ro, ri, teeth) {
    let d = '';
    const n = teeth * 4;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      const r = i % 4 < 2 ? ro : ri;
      const x = (cx + Math.cos(a) * r).toFixed(2), y = (cy + Math.sin(a) * r).toFixed(2);
      d += (i ? 'L' : 'M') + x + ' ' + y;
    }
    return d + 'z';
  }

  // right-angled wire from the hub's side to the tool, with a rounded elbow
  function wire(t) {
    const sx = HUB.x + t.side * (HUB.s / 2), sy = HUB.y + t.off;
    if (Math.abs(t.y - sy) < 2) {
      const ex = t.x - t.side * (TILE / 2);
      return `M${sx} ${sy}H${ex}`;
    }
    const up = t.y < sy ? -1 : 1;
    const ey = t.y - up * (TILE / 2);
    const r = 12;
    return `M${sx} ${sy}H${t.x - t.side * r}Q${t.x} ${sy} ${t.x} ${sy + up * r}V${ey}`;
  }

  /* ---------- build the scene ---------- */
  let s = `<defs>
    <pattern id="flGrid" width="28" height="28" patternUnits="userSpaceOnUse">
      <path d="M28 0H0V28" fill="none" stroke="#eef0ef" stroke-width="1"/>
    </pattern>
    <radialGradient id="flFade" cx=".5" cy=".5" r=".6"><stop offset=".35" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>
    <mask id="flMask"><rect width="${VW}" height="${VH}" fill="url(#flFade)"/></mask>
    <linearGradient id="flTile" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#f3f5f4"/></linearGradient>
    <linearGradient id="flHub" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f4f6f5"/><stop offset="1" stop-color="#e6e9e8"/></linearGradient>
    <linearGradient id="flSheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <filter id="flShadow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="0" stdDeviation="3" flood-color="#1c2620" flood-opacity=".12"/></filter>
    <filter id="flLift" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="0" stdDeviation="6" flood-color="#1c2620" flood-opacity=".14"/></filter>
    <filter id="flBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4"/></filter>
  </defs>
  <rect width="${VW}" height="${VH}" fill="url(#flGrid)" mask="url(#flMask)"/>`;

  // wires (base) + a layer for moving highlights
  TOOLS.forEach((t, i) => {
    t.d = wire(t);
    s += `<path d="${t.d}" fill="none" stroke="#e2e5e4" stroke-width="1.4" stroke-linecap="round"/>`;
  });
  s += `<g id="flTrails"></g>`;
  // little sockets where the wires meet the hub
  TOOLS.forEach((t) => {
    s += `<circle cx="${HUB.x + t.side * (HUB.s / 2)}" cy="${HUB.y + t.off}" r="2.4" fill="#fff" stroke="#cfd4d2" stroke-width="1"/>`;
  });

  // tool tiles
  TOOLS.forEach((t, i) => {
    s += `<g class="fl-tile" id="flT${i}" transform="translate(${t.x} ${t.y})">
      <g class="fl-pop">
        <rect x="${-TILE / 2}" y="${-TILE / 2}" width="${TILE}" height="${TILE}" rx="${R}" fill="url(#flTile)" stroke="#e1e4e3" filter="url(#flShadow)"/>
        <rect x="${-TILE / 2 + 1}" y="${-TILE / 2 + 1}" width="${TILE - 2}" height="${TILE - 2}" rx="${R - 1}" fill="none" stroke="#fff"/>
        <g transform="translate(-11 -11) scale(${22 / 24})" fill="none" stroke="#6b7470" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[t.id]}"/></g>
      </g>
      <g class="fl-badge" opacity="0" transform="translate(${TILE / 2 - 4} ${-TILE / 2 + 4})">
        <circle r="7" fill="#2b312e" stroke="#fff" stroke-width="1.5"/>
        <path d="M-2.8 0.2l1.9 1.9 3.6-3.8" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
    </g>`;
  });

  // the hub: glass block with a turning gear
  const h = HUB.s / 2;
  s += `<g id="flHubG" transform="translate(${HUB.x} ${HUB.y})">
    <rect id="flHalo" x="${-h - 10}" y="${-h - 10}" width="${HUB.s + 20}" height="${HUB.s + 20}" rx="26" fill="none" stroke="#d9dddb" stroke-dasharray="3 4"/>
    <rect x="${-h}" y="${-h}" width="${HUB.s}" height="${HUB.s}" rx="20" fill="url(#flHub)" stroke="#dde1df" filter="url(#flLift)"/>
    <rect x="${-h + 1.2}" y="${-h + 1.2}" width="${HUB.s - 2.4}" height="${HUB.s - 2.4}" rx="18.8" fill="none" stroke="#fff" stroke-width="1.2"/>
    <rect x="${-h + 8}" y="${-h + 8}" width="${HUB.s - 16}" height="${HUB.s - 16}" rx="13" fill="#f7f8f8" stroke="#e8ebea"/>
    <g id="flGear">
      <path d="${gearPath(0, 0, 15, 12, 8)}" fill="#fbfcfb" stroke="#5c6460" stroke-width="2" stroke-linejoin="round"/>
      <circle r="5" fill="#fff" stroke="#5c6460" stroke-width="2"/>
    </g>
    <path d="M${-h + 2} ${-h + 22}Q${-h + 2} ${-h + 2} ${-h + 22} ${-h + 2}H${h - 30}L${-h + 2} ${h - 30}z" fill="url(#flSheen)" opacity=".6"/>
  </g>`;

  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.innerHTML = s;

  /* ---------- motion ---------- */
  const trails = svg.querySelector('#flTrails');
  const gear = svg.querySelector('#flGear');
  const halo = svg.querySelector('#flHalo');
  const tiles = TOOLS.map((t, i) => svg.querySelector('#flT' + i));

  // a measuring path per wire, so packets can ride the exact route
  TOOLS.forEach((t) => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', t.d);
    t.len = p.getTotalLength();
    t.path = p;
  });

  const packets = [];
  let busy = new Set();

  function send() {
    const free = TOOLS.map((_, i) => i).filter((i) => !busy.has(i));
    if (!free.length) return;
    const i = pick(free);
    busy.add(i);
    const t = TOOLS[i];
    const inbound = Math.random() < 0.55;          // tool → hub, or hub → tool

    const trail = document.createElementNS(NS, 'path');
    trail.setAttribute('d', t.d);
    trail.setAttribute('fill', 'none');
    trail.setAttribute('stroke', '#8c938f');
    trail.setAttribute('stroke-width', '1.6');
    trail.setAttribute('stroke-linecap', 'round');
    trail.setAttribute('stroke-dasharray', `34 ${t.len + 40}`);
    const glow = trail.cloneNode();
    glow.setAttribute('stroke', '#aab1ad');
    glow.setAttribute('stroke-width', '4');
    glow.setAttribute('filter', 'url(#flBlur)');
    glow.setAttribute('opacity', '.5');
    const dot = document.createElementNS(NS, 'rect');
    dot.setAttribute('width', '7'); dot.setAttribute('height', '7'); dot.setAttribute('rx', '2');
    dot.setAttribute('fill', '#2b312e');
    trails.append(glow, trail, dot);

    packets.push({ i, t, inbound, trail, glow, dot, age: 0, dur: t.len / 150 + 0.25 });
  }

  function arrive(pk) {
    if (pk.inbound) {
      halo.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0.2, transform: 'scale(1.08)' }, { opacity: 1, transform: 'scale(1)' }],
        { duration: 520, easing: 'ease-out' });
      gearKick = 1;
    } else {
      const tile = tiles[pk.i];
      tile.querySelector('.fl-pop').animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.08)', offset: 0.35 }, { transform: 'scale(1)' }],
        { duration: 420, easing: 'ease-out' });
      tile.querySelector('.fl-badge').animate(
        [{ opacity: 0, transform: `translate(${TILE / 2 - 4}px, ${-TILE / 2 + 4}px) scale(.4)` },
         { opacity: 1, transform: `translate(${TILE / 2 - 4}px, ${-TILE / 2 + 4}px) scale(1)`, offset: 0.2 },
         { opacity: 1, transform: `translate(${TILE / 2 - 4}px, ${-TILE / 2 + 4}px) scale(1)`, offset: 0.8 },
         { opacity: 0, transform: `translate(${TILE / 2 - 4}px, ${-TILE / 2 + 4}px) scale(1)` }],
        { duration: 1100, easing: 'ease-out' });
    }
  }

  let gearAngle = 0, gearKick = 0, sendIn = 0.3;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    sendIn -= dt;
    if (sendIn <= 0) { send(); sendIn = rand(0.35, 0.8); }

    for (let k = packets.length - 1; k >= 0; k--) {
      const pk = packets[k];
      pk.age += dt;
      const q = clamp(pk.age / pk.dur, 0, 1);
      const e = ease(q);
      // distance along the wire, measured from the hub; inbound packets run it backwards
      const along = pk.inbound ? (1 - e) * pk.t.len : e * pk.t.len;
      const pt = pk.t.path.getPointAtLength(along);
      pk.dot.setAttribute('x', (pt.x - 3.5).toFixed(2));
      pk.dot.setAttribute('y', (pt.y - 3.5).toFixed(2));
      // the bright dash trails behind the packet
      const head = pk.inbound ? along : along - 34;
      const off = -head;
      pk.trail.setAttribute('stroke-dashoffset', off.toFixed(2));
      pk.glow.setAttribute('stroke-dashoffset', off.toFixed(2));
      const fade = q < 0.12 ? q / 0.12 : q > 0.88 ? (1 - q) / 0.12 : 1;
      pk.dot.setAttribute('opacity', fade.toFixed(3));
      pk.trail.setAttribute('opacity', fade.toFixed(3));
      if (q >= 1) {
        arrive(pk);
        pk.trail.remove(); pk.glow.remove(); pk.dot.remove();
        packets.splice(k, 1);
        busy.delete(pk.i);
      }
    }

    // the gear idles slowly and spins up briefly when something arrives
    gearKick = Math.max(0, gearKick - dt * 1.6);
    gearAngle += dt * (18 + gearKick * 160);
    gear.setAttribute('transform', `rotate(${gearAngle.toFixed(2)})`);

    requestAnimationFrame(frame);
  }
  if (!reduce) requestAnimationFrame((t) => { last = t; frame(t); });
})();
