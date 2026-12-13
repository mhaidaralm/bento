/*
 * White, top-down CPU board drawn as SVG (viewBox 280×230).
 * Product-render feel: soft shadows, metal screws, a glossy heat spreader,
 * fine traces, ceramic caps, an orange slide switch and a green edge glow.
 */
(() => {
  'use strict';

  const VW = 280, VH = 230;
  const C = { x: 140, y: 116 };        // chip centre

  // deterministic "random" so the board looks the same on every load
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const r2 = (n) => Math.round(n * 100) / 100;

  function screw(x, y) {
    return `<g filter="url(#cpuSoft)">
      <circle cx="${x}" cy="${y}" r="6.6" fill="#e6e9e8" stroke="#cfd4d2" stroke-width=".6"/>
      <circle cx="${x}" cy="${y}" r="4.6" fill="url(#cpuScrew)" stroke="#b4bbb8" stroke-width=".5"/>
      <path d="M${x - 1.6} ${y - 2.2}h3.2l1.6 2.2-1.6 2.2h-3.2l-1.6-2.2z" fill="#c3c9c6" stroke="#a9b0ad" stroke-width=".4"/>
    </g>`;
  }

  function ceramic(x, y, w, h) {
    const vertical = h > w;
    const e = vertical ? h * 0.22 : w * 0.22;
    const ends = vertical
      ? `<rect x="${x}" y="${y}" width="${w}" height="${e}" rx=".8" fill="url(#cpuMetal)"/>
         <rect x="${x}" y="${y + h - e}" width="${w}" height="${e}" rx=".8" fill="url(#cpuMetal)"/>`
      : `<rect x="${x}" y="${y}" width="${e}" height="${h}" rx=".8" fill="url(#cpuMetal)"/>
         <rect x="${x + w - e}" y="${y}" width="${e}" height="${h}" rx=".8" fill="url(#cpuMetal)"/>`;
    return `<g filter="url(#cpuSoft)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="#f6f2ea" stroke="#ddd6c8" stroke-width=".4"/>${ends}</g>`;
  }

  function resistor(x, y, vertical) {
    const w = vertical ? 2.6 : 5.2, h = vertical ? 5.2 : 2.6;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx=".5" fill="#7f8783"/>` +
      (vertical
        ? `<rect x="${x}" y="${y}" width="${w}" height="1" fill="#c9cecc"/><rect x="${x}" y="${y + h - 1}" width="${w}" height="1" fill="#c9cecc"/>`
        : `<rect x="${x}" y="${y}" width="1" height="${h}" fill="#c9cecc"/><rect x="${x + w - 1}" y="${y}" width="1" height="${h}" fill="#c9cecc"/>`);
  }

  function electrolytic(x, y, r) {
    let k = '';
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3 + Math.PI / 6;
      k += `M${r2(x - Math.cos(a) * r * 0.55)} ${r2(y - Math.sin(a) * r * 0.55)}L${r2(x + Math.cos(a) * r * 0.55)} ${r2(y + Math.sin(a) * r * 0.55)}`;
    }
    return `<g filter="url(#cpuSoft)">
      <circle cx="${x}" cy="${y}" r="${r + 1.6}" fill="#e3e7e5" stroke="#cdd2d0" stroke-width=".5"/>
      <circle cx="${x}" cy="${y}" r="${r}" fill="url(#cpuCap)" stroke="#c3c9c6" stroke-width=".6"/>
      <path d="M${x - r * 0.72} ${y - r * 0.7}A${r} ${r} 0 0 0 ${x - r * 0.72} ${y + r * 0.7}" fill="none" stroke="#cfd4d2" stroke-width="${r * 0.28}" stroke-linecap="round" opacity=".9"/>
      <path d="${k}" stroke="#c4cac7" stroke-width=".8" stroke-linecap="round"/>
    </g>`;
  }

  function inductor(x, y, w, h) {
    let legs = '';
    for (let i = 0; i < 3; i++) legs += `<rect x="${x - 4.5}" y="${r2(y + 4 + i * ((h - 10) / 2))}" width="5" height="2.4" rx=".6" fill="url(#cpuMetal)"/>`;
    return `<g filter="url(#cpuSoft)">${legs}
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#f1f3f2" stroke="#cbd0ce" stroke-width=".6"/>
      <rect x="${x + 3}" y="${y + 3}" width="${w - 6}" height="${h - 6}" rx="1.6" fill="url(#cpuGrip)"/>
    </g>`;
  }

  // a 45°-bent trace from a chip pin out towards the board edge, ending in a via
  function trace(x, y, dx, dy, len1, bend, len2) {
    const x1 = x + dx * len1, y1 = y + dy * len1;
    const x2 = x1 + (dy !== 0 ? bend : dx * Math.abs(bend)), y2 = y1 + (dx !== 0 ? bend : dy * Math.abs(bend));
    const x3 = x2 + dx * len2, y3 = y2 + dy * len2;
    return `<path d="M${r2(x)} ${r2(y)}L${r2(x1)} ${r2(y1)}L${r2(x2)} ${r2(y2)}L${r2(x3)} ${r2(y3)}" fill="none" stroke="#dde1df" stroke-width=".9" stroke-linejoin="round"/>
      <circle cx="${r2(x3)}" cy="${r2(y3)}" r="1.5" fill="#fff" stroke="#cdd2d0" stroke-width=".6"/>`;
  }

  window.buildCPU = function buildCPU(svg) {
    seed = 7;
    let s = `<defs>
      <linearGradient id="cpuBoard" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#eef0ef"/></linearGradient>
      <linearGradient id="cpuEdge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2e5e4"/><stop offset="1" stop-color="#c6cbc9"/></linearGradient>
      <linearGradient id="cpuIhs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#f0f2f1"/><stop offset="1" stop-color="#dfe3e1"/></linearGradient>
      <linearGradient id="cpuSheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <linearGradient id="cpuSub" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3f5f4"/><stop offset="1" stop-color="#e4e7e6"/></linearGradient>
      <radialGradient id="cpuScrew" cx=".35" cy=".32" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#dadedc"/><stop offset="1" stop-color="#b3bab7"/></radialGradient>
      <radialGradient id="cpuCap" cx=".38" cy=".34" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#e8ebea"/><stop offset="1" stop-color="#cdd2d0"/></radialGradient>
      <linearGradient id="cpuMetal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef0ef"/><stop offset="1" stop-color="#b6bcb9"/></linearGradient>
      <filter id="cpuSoft" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.1" stdDeviation="1.1" flood-color="#1c2620" flood-opacity=".2"/></filter>
      <filter id="cpuLift" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2.5" stdDeviation="3" flood-color="#1c2620" flood-opacity=".18"/></filter>
      <filter id="cpuBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter>
      <pattern id="cpuGrip" width="2.6" height="2.6" patternUnits="userSpaceOnUse"><rect width="2.6" height="2.6" fill="#e9eceb"/><circle cx="1.3" cy="1.3" r=".55" fill="#cbd0ce"/></pattern>
    </defs>`;

    // board: thickness, top surface, bevel highlight
    s += `<rect x="4" y="9" width="272" height="218" rx="16" fill="url(#cpuEdge)"/>
      <rect x="4" y="4" width="272" height="218" rx="16" fill="url(#cpuBoard)" stroke="#d6dad8" stroke-width=".8"/>
      <rect x="5.6" y="5.6" width="268.8" height="214.8" rx="14.6" fill="none" stroke="#fff" stroke-width="1"/>`;

    // traces from all four sides of the chip
    const half = 54;
    for (let i = 0; i < 9; i++) {
      const t = -38 + i * 9.5;
      const b = (rnd() - 0.5) * 30;
      if (i % 2 === 0) s += trace(C.x + t, C.y - half, 0, -1, 6 + rnd() * 6, b, 6 + rnd() * 10);
      if (i % 2 === 1) s += trace(C.x + t, C.y + half, 0, 1, 5 + rnd() * 5, b, 4 + rnd() * 4);
      if (i % 3 !== 2) s += trace(C.x - half, C.y + t, -1, 0, 6 + rnd() * 6, b * 0.6, 8 + rnd() * 10);
      if (i % 3 !== 0) s += trace(C.x + half, C.y + t, 1, 0, 6 + rnd() * 6, b * 0.6, 6 + rnd() * 8);
    }
    // scattered vias
    for (let i = 0; i < 26; i++) {
      const x = 14 + rnd() * 252, y = 14 + rnd() * 198;
      if (Math.abs(x - C.x) < 66 && Math.abs(y - C.y) < 66) continue;
      s += `<circle cx="${r2(x)}" cy="${r2(y)}" r="1.1" fill="#fff" stroke="#d3d8d6" stroke-width=".5"/>`;
    }

    // screws in the corners
    s += screw(18, 18) + screw(262, 18) + screw(18, 206) + screw(262, 206);

    // status readout (top-left), like a little label window
    s += `<g filter="url(#cpuSoft)">
      <rect x="32" y="11" width="84" height="21" rx="3.5" fill="#fafbfa" stroke="#d4d9d7" stroke-width=".6"/>
      <rect x="35" y="14" width="78" height="15" rx="2" fill="#f1f3f2"/>
    </g>
    <text x="38" y="20.2" font-family="JetBrains Mono, ui-monospace, monospace" font-size="4.6" fill="#7b837f" letter-spacing=".3">BLOCKED</text>
    <rect x="64" y="15.8" width="22" height="5.8" rx="1" fill="#1f2723"/>
    <text id="cpuBlocked" x="75" y="20.2" text-anchor="middle" font-family="JetBrains Mono, ui-monospace, monospace" font-size="4.6" fill="#ffffff" letter-spacing=".3">0320</text>
    <text x="38" y="26.6" font-family="JetBrains Mono, ui-monospace, monospace" font-size="4.6" fill="#7b837f" letter-spacing=".3">USERS <tspan id="cpuUsers" fill="#3f4743">8.1K</tspan> · EDGE OK</text>`;

    // header connector (top right)
    s += `<g filter="url(#cpuSoft)"><rect x="150" y="11" width="98" height="15" rx="2.4" fill="#eef0ef" stroke="#cbd0ce" stroke-width=".6"/></g>`;
    for (let i = 0; i < 12; i++) s += `<rect x="${155 + i * 7.6}" y="16.2" width="3.6" height="4.6" rx=".6" fill="url(#cpuMetal)" stroke="#aab1ae" stroke-width=".3"/>`;

    // power section on the left
    s += electrolytic(44, 64, 12);
    s += inductor(16, 94, 26, 28) + inductor(16, 130, 26, 28);
    s += resistor(50, 100, true) + resistor(50, 108, true) + resistor(50, 140, true);
    s += ceramic(58, 36, 12, 6) + ceramic(50, 172, 12, 6) + ceramic(64, 182, 6, 12);

    // right side
    s += electrolytic(236, 64, 9);
    s += ceramic(218, 104, 6, 12) + ceramic(228, 122, 6, 12) + ceramic(218, 140, 6, 12);
    s += resistor(244, 104, true) + resistor(244, 112, true) + resistor(244, 146, true);
    s += ceramic(206, 40, 12, 6);
    s += inductor(240, 166, 22, 22);

    // ribbon connector (bottom)
    s += `<g filter="url(#cpuSoft)"><rect x="98" y="184" width="84" height="13" rx="2" fill="#f2f4f3" stroke="#cbd0ce" stroke-width=".6"/></g>`;
    for (let i = 0; i < 16; i++) s += `<rect x="${102 + i * 4.9}" y="187.6" width="2.4" height="5.8" rx=".4" fill="#d4c7a8"/>`;

    // orange slide switch + status LED (bottom right)
    s += `<g filter="url(#cpuSoft)">
      <rect x="198" y="196" width="38" height="13" rx="6.5" fill="#e3e7e5" stroke="#cbd0ce" stroke-width=".5"/>
      <rect x="199.5" y="197.5" width="35" height="10" rx="5" fill="#f2691c"/>
      <circle cx="228.8" cy="202.5" r="4.4" fill="url(#cpuScrew)" stroke="#c2c8c5" stroke-width=".5"/>
    </g>
    <circle id="cpuLedGlow" cx="188" cy="202.5" r="5.5" fill="#22c55e" opacity=".22"/>
    <circle id="cpuLed" cx="188" cy="202.5" r="2.3" fill="#22c55e"/>`;

    // silkscreen
    const mono = 'font-family="JetBrains Mono, ui-monospace, monospace"';
    s += `<text x="32" y="215" ${mono} font-size="4.4" fill="#a7aeaa" letter-spacing=".5">BENTO SEC-01 · REV 1.0</text>
      <text x="58" y="56" ${mono} font-size="3.4" fill="#b8bfbb">C12</text>
      <text x="44" y="126" ${mono} font-size="3.4" fill="#b8bfbb">L1</text>
      <text x="44" y="162" ${mono} font-size="3.4" fill="#b8bfbb">L2</text>
      <text x="212" y="100" ${mono} font-size="3.4" fill="#b8bfbb">C7</text>
      <text x="150" y="33" ${mono} font-size="3.4" fill="#b8bfbb">J1 · I/O</text>
      <text x="104" y="204.5" ${mono} font-size="3.4" fill="#b8bfbb">FPC</text>`;

    // ---- the chip ----
    const sub = 54, ihs = 38, die = 16;
    s += `<g filter="url(#cpuLift)"><rect x="${C.x - sub}" y="${C.y - sub}" width="${sub * 2}" height="${sub * 2}" rx="7" fill="url(#cpuSub)" stroke="#cfd4d2" stroke-width=".7"/></g>`;
    // pins around the package
    const n = 15, step = (sub * 2 - 20) / (n - 1);
    for (let i = 0; i < n; i++) {
      const o = -sub + 10 + i * step;
      s += `<rect x="${r2(C.x + o - 1.1)}" y="${C.y - sub + 3}" width="2.2" height="7" rx=".6" fill="url(#cpuMetal)"/>`;
      s += `<rect x="${r2(C.x + o - 1.1)}" y="${C.y + sub - 10}" width="2.2" height="7" rx=".6" fill="url(#cpuMetal)"/>`;
      s += `<rect x="${C.x - sub + 3}" y="${r2(C.y + o - 1.1)}" width="7" height="2.2" rx=".6" fill="url(#cpuMetal)"/>`;
      s += `<rect x="${C.x + sub - 10}" y="${r2(C.y + o - 1.1)}" width="7" height="2.2" rx=".6" fill="url(#cpuMetal)"/>`;
    }
    // orange accent ring (nod to the reference chip) and the heat spreader
    s += `<rect x="${C.x - ihs - 4}" y="${C.y - ihs - 4}" width="${(ihs + 4) * 2}" height="${(ihs + 4) * 2}" rx="10" fill="none" stroke="#f97316" stroke-width=".9" opacity=".75"/>
      <g filter="url(#cpuLift)"><rect x="${C.x - ihs}" y="${C.y - ihs}" width="${ihs * 2}" height="${ihs * 2}" rx="8" fill="url(#cpuIhs)" stroke="#cdd2d0" stroke-width=".7"/></g>
      <rect x="${C.x - ihs + 1}" y="${C.y - ihs + 1}" width="${ihs * 2 - 2}" height="${ihs * 2 - 2}" rx="7" fill="url(#cpuSheen)"/>
      <text x="${C.x - ihs + 7}" y="${C.y - ihs + 12}" font-family="Inter, ui-sans-serif, system-ui, sans-serif" font-weight="600" font-size="7.2" fill="#a3aaa6" letter-spacing="1.4">BENTO</text>
      <text x="${C.x - ihs + 7}" y="${C.y + ihs - 6}" ${mono} font-size="3.8" fill="#adb4b0" letter-spacing=".4">SEC·01  EDGE-X</text>
      <path d="M${C.x + ihs - 11} ${C.y + ihs - 5}l5 0l0-5z" fill="#c9cfcc"/>`;
    // die window with a dot matrix that blinks with activity
    s += `<rect x="${C.x - die}" y="${C.y - die + 2}" width="${die * 2}" height="${die * 2}" rx="4" fill="#e6e9e8" stroke="#d3d8d6" stroke-width=".6"/>`;
    const dots = 7, ds = (die * 2 - 8) / (dots - 1);
    for (let y = 0; y < dots; y++) {
      for (let x = 0; x < dots; x++) {
        s += `<circle class="cpu-dot" cx="${r2(C.x - die + 4 + x * ds)}" cy="${r2(C.y - die + 6 + y * ds)}" r="1" fill="#bcc3bf"/>`;
      }
    }

    // green edge glow, like light leaking along the frame
    const glow = 'M206 6.6H258A15.4 15.4 0 0 1 273.4 22V112M6.6 126V204A15.4 15.4 0 0 0 22 219.4H76';
    s += `<g id="cpuGlow" opacity=".55">
      <path d="${glow}" fill="none" stroke="#22c55e" stroke-width="3.2" filter="url(#cpuBlur)" stroke-linecap="round"/>
      <path d="${glow}" fill="none" stroke="#4ade80" stroke-width="1.3" stroke-linecap="round"/>
      <path d="${glow}" fill="none" stroke="#ffffff" stroke-width=".5" stroke-linecap="round" opacity=".9"/>
    </g>`;

    svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
    svg.innerHTML = s;
  };

  window.CPU_ASPECT = VH / VW;
})();
