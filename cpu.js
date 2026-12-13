/*
 * Square, see-through security device drawn as SVG (viewBox 240×240), monochrome white/grey.
 * Seen straight from above, so everything is flat: no side walls, shadows fall evenly.
 * Everything is mirrored around the centre: the CPU (with the logo) sits dead centre under
 * a glass panel, with balanced parts, grilles and connectors around it, and light pipes on
 * two opposite corners.
 */
(() => {
  'use strict';

  const V = 240, M = V / 2;        // centre of the device
  const mono = 'font-family="JetBrains Mono, ui-monospace, monospace"';
  const r2 = (n) => Math.round(n * 100) / 100;

  function screw(x, y, r = 3.2) {
    return `<g filter="url(#cpuSoft)">
      <circle cx="${x}" cy="${y}" r="${r + 1.5}" fill="#dfe2e1" stroke="#cbd0ce" stroke-width=".5"/>
      <circle cx="${x}" cy="${y}" r="${r}" fill="url(#cpuScrew)" stroke="#a9b0ad" stroke-width=".45"/>
      <path d="M${x - r * 0.5} ${y}h${r}M${x} ${y - r * 0.5}v${r}" stroke="#9aa19e" stroke-width=".7" stroke-linecap="round"/>
    </g>`;
  }

  // mirror a list of [x, y] points into all four quadrants around the centre
  const mirror4 = (pts) => pts.flatMap(([x, y]) => [[x, y], [V - x, y], [x, V - y], [V - x, V - y]]);

  window.buildCPU = function buildCPU(svg) {
    let s = `<defs>
      <radialGradient id="cpuShell" cx=".5" cy=".5" r=".75"><stop offset="0" stop-color="#fbfbfb"/><stop offset="1" stop-color="#eceeed"/></radialGradient>
      <radialGradient id="cpuTray" cx=".5" cy=".5" r=".72"><stop offset="0" stop-color="#e7eae9"/><stop offset="1" stop-color="#dfe2e1"/></radialGradient>
      <radialGradient id="cpuPanel" cx=".5" cy=".5" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#eef0ef"/></radialGradient>
      <linearGradient id="cpuGlass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".3" stop-color="#fff" stop-opacity=".1"/>
        <stop offset=".65" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".25"/>
      </linearGradient>
      <linearGradient id="cpuSub" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eff1f0"/><stop offset="1" stop-color="#dee1e0"/></linearGradient>
      <linearGradient id="cpuMetal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f3f2"/><stop offset="1" stop-color="#b1b8b4"/></linearGradient>
      <radialGradient id="cpuScrew" cx=".35" cy=".32" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#d6dad8"/><stop offset="1" stop-color="#a8afac"/></radialGradient>
      <radialGradient id="cpuCan" cx=".38" cy=".34" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#e9eceb"/><stop offset="1" stop-color="#cdd2d0"/></radialGradient>
      <radialGradient id="cpuHalo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#dfe3e1" stop-opacity=".9"/><stop offset="1" stop-color="#dfe3e1" stop-opacity="0"/></radialGradient>
      <linearGradient id="cpuLogoGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".5" stop-color="#e9ecea" stop-opacity=".75"/><stop offset="1" stop-color="#cdd2d0" stop-opacity=".85"/></linearGradient>
      <linearGradient id="cpuLogoRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#ffffff" stop-opacity=".2"/><stop offset="1" stop-color="#b9bfbc"/></linearGradient>
      <filter id="cpuSoft" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="0" stdDeviation=".8" flood-color="#1c2620" flood-opacity=".18"/></filter>
      <filter id="cpuLift" x="-25%" y="-25%" width="150%" height="150%"><feDropShadow dx="0" dy="0" stdDeviation="2" flood-color="#1c2620" flood-opacity=".14"/></filter>
      <filter id="cpuBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>
      <pattern id="cpuGrille" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="#dadedc"/><circle cx="1.5" cy="1.5" r=".62" fill="#b0b7b3"/></pattern>
      <clipPath id="cpuWin"><rect x="34" y="34" width="172" height="172" rx="16"/></clipPath>
    </defs>`;

    /* ---------- housing + recessed tray ---------- */
    s += `<rect x="2" y="2" width="236" height="236" rx="26" fill="url(#cpuShell)" stroke="#d0d4d2" stroke-width=".7"/>
      <rect x="3.4" y="3.4" width="233.2" height="233.2" rx="24.6" fill="none" stroke="#fff" stroke-width=".9"/>
      <rect x="11" y="11" width="218" height="218" rx="19" fill="url(#cpuTray)" stroke="#cbd0ce" stroke-width=".6"/>`;

    /* ---------- internals around the glass, mirrored ---------- */
    // corner screws
    s += mirror4([[23, 23]]).map(([x, y]) => screw(x, y)).join('');
    // top + bottom: pin headers
    [16.5, 216.5].forEach((y) => {
      s += `<g filter="url(#cpuSoft)"><rect x="88" y="${y}" width="64" height="7" rx="1.8" fill="#eceeed" stroke="#c9cecc" stroke-width=".5"/></g>`;
      for (let i = 0; i < 9; i++) s += `<rect x="${92.4 + i * 6.6}" y="${y + 1.9}" width="3.2" height="3.2" rx=".5" fill="url(#cpuMetal)"/>`;
    });
    // left + right: speaker grilles
    [16.5, 216.5].forEach((x) => {
      s += `<rect x="${x}" y="92" width="7" height="56" rx="2" fill="url(#cpuGrille)" stroke="#d2d6d4" stroke-width=".4"/>`;
    });
    // tiny parts flanking each connector/grille, mirrored
    s += mirror4([[66, 19.5], [19.5, 66]]).map(([x, y]) => `<rect x="${x - 2.4}" y="${y - 1.3}" width="4.8" height="2.6" rx=".5" fill="#7e8682"/>`).join('');

    /* ---------- glass panel and what's underneath ---------- */
    s += `<g filter="url(#cpuLift)"><rect x="34" y="34" width="172" height="172" rx="16" fill="url(#cpuPanel)"/></g>
      <g clip-path="url(#cpuWin)">`;

    // capacitor cans left and right of the chip, with small parts above/below
    [48, 192].forEach((x) => {
      s += `<g filter="url(#cpuSoft)">
          <circle cx="${x}" cy="${M}" r="8.4" fill="#e2e6e4" stroke="#cdd2d0" stroke-width=".5"/>
          <circle cx="${x}" cy="${M}" r="7.2" fill="url(#cpuCan)" stroke="#c3c9c6" stroke-width=".5"/>
        </g>
        <path d="M${x - 3.2} ${M}h6.4M${x} ${M - 3.2}v6.4" stroke="#c6ccc9" stroke-width=".7" stroke-linecap="round"/>`;
      [M - 18, M + 14.4].forEach((y) => {
        s += `<g filter="url(#cpuSoft)"><rect x="${x - 4.5}" y="${y}" width="9" height="3.6" rx=".7" fill="#f5f6f5" stroke="#d4d8d6" stroke-width=".4"/></g>
          <rect x="${x - 4.5}" y="${y}" width="2" height="3.6" rx=".5" fill="url(#cpuMetal)"/><rect x="${x + 2.5}" y="${y}" width="2" height="3.6" rx=".5" fill="url(#cpuMetal)"/>`;
      });
    });

    // status lines: top and bottom centre
    s += `<rect x="99" y="45" width="42" height="9" rx="2" fill="#262c29"/>
      <text x="${M}" y="51.6" text-anchor="middle" ${mono} font-size="5.2" fill="#ffffff" letter-spacing=".4">BLK <tspan id="cpuBlocked">0320</tspan></text>
      <circle id="cpuLedGlow" cx="${M - 21}" cy="192" r="3.6" fill="#ffffff"/>
      <circle id="cpuLed" cx="${M - 21}" cy="192" r="1.7" fill="#4b524f"/>
      <text x="${M + 3}" y="193.8" text-anchor="middle" ${mono} font-size="5" fill="#8a918d" letter-spacing=".4">USERS <tspan id="cpuUsers" fill="#4d5551">8.1K</tspan></text>`;

    // the CPU, dead centre
    const sub = 56, ihs = 44;
    s += `<circle cx="${M}" cy="${M}" r="${sub + 18}" fill="url(#cpuHalo)"/>
      <g filter="url(#cpuLift)"><rect x="${M - sub}" y="${M - sub}" width="${sub * 2}" height="${sub * 2}" rx="5" fill="url(#cpuSub)" stroke="#cdd2d0" stroke-width=".6"/></g>`;
    const n = 17, st = (sub * 2 - 16) / (n - 1);
    for (let i = 0; i < n; i++) {
      const o = -sub + 8 + i * st;
      s += `<rect x="${r2(M + o - 0.9)}" y="${M - sub + 2}" width="1.8" height="3.6" rx=".5" fill="url(#cpuMetal)"/>
        <rect x="${r2(M + o - 0.9)}" y="${M + sub - 5.6}" width="1.8" height="3.6" rx=".5" fill="url(#cpuMetal)"/>
        <rect x="${M - sub + 2}" y="${r2(M + o - 0.9)}" width="3.6" height="1.8" rx=".5" fill="url(#cpuMetal)"/>
        <rect x="${M + sub - 5.6}" y="${r2(M + o - 0.9)}" width="3.6" height="1.8" rx=".5" fill="url(#cpuMetal)"/>`;
    }
    s += `<rect x="${M - ihs - 1.2}" y="${M - ihs - 1.2}" width="${(ihs + 1.2) * 2}" height="${(ihs + 1.2) * 2}" rx="6.5" fill="none" stroke="#c7ccca" stroke-width=".6"/>
      <g filter="url(#cpuLift)"><rect x="${M - ihs}" y="${M - ihs}" width="${ihs * 2}" height="${ihs * 2}" rx="5.5" fill="#f8f9f9" stroke="#cdd2d0" stroke-width=".6"/></g>`;
    // the logo mark, in grey, centred on the heat spreader: a square split into three columns
    // by two hourglass slits (a triangle from the top and one from the bottom, meeting mid-height)
    const L = 54, lx = M - L / 2, ly = M - L / 2, gw = L * 0.2;
    const slit = (c) => {
      const x0 = r2(lx + L * c - gw / 2), x1 = r2(lx + L * c + gw / 2), xc = r2(lx + L * c);
      return `M${x0} ${ly}H${x1}L${xc} ${M}zM${x0} ${ly + L}H${x1}L${xc} ${M}z`;
    };
    // the mark in soft grey on the flat spreader; its slits show the flat colour underneath
    const d = `M${lx} ${ly}h${L}v${L}h-${L}z${slit(0.3)}${slit(0.7)}`;
    // the logo itself is flat grey; the glass is the square pane (the "mika") that sits over it
    s += `<path d="${d}" fill="#cdd2d0" fill-rule="evenodd"/>`;
    const gx = M - ihs, gy = M - ihs, gs = ihs * 2;
    s += `<clipPath id="cpuMika"><rect x="${gx}" y="${gy}" width="${gs}" height="${gs}" rx="5.5"/></clipPath>
      <g clip-path="url(#cpuMika)">
        <rect x="${gx}" y="${gy}" width="${gs}" height="${gs}" fill="url(#cpuGlass)"/>
        <path d="M${gx} ${gy + gs * 0.62}L${gx + gs * 0.62} ${gy}h${gs * 0.16}L${gx} ${gy + gs * 0.8}z" fill="#fff" opacity=".5"/>
        <path d="M${gx} ${gy + gs * 0.9}L${gx + gs * 0.9} ${gy}h${gs * 0.05}L${gx} ${gy + gs * 0.95}z" fill="#fff" opacity=".4"/>
      </g>
      <rect x="${gx + 0.5}" y="${gy + 0.5}" width="${gs - 1}" height="${gs - 1}" rx="5" fill="none" stroke="#fff" stroke-width="1"/>
      <rect x="${gx - 0.3}" y="${gy - 0.3}" width="${gs + 0.6}" height="${gs + 0.6}" rx="5.8" fill="none" stroke="#c4c9c7" stroke-width=".6"/>`;

    s += `</g>`;

    // glass: sheen, one soft diagonal reflection, crisp edges
    s += `<rect x="34" y="34" width="172" height="172" rx="16" fill="url(#cpuGlass)"/>
      <g clip-path="url(#cpuWin)"><path d="M34 140L140 34h26L34 166z" fill="#fff" opacity=".2"/></g>
      <rect x="34.5" y="34.5" width="171" height="171" rx="15.5" fill="none" stroke="#ffffff" stroke-width="1.1"/>
      <rect x="33.6" y="33.6" width="172.8" height="172.8" rx="16.4" fill="none" stroke="#c8cdcb" stroke-width=".6"/>`;

    // light pipes on two opposite corners
    const glow = 'M150 33.6H190A16.4 16.4 0 0 1 206.4 50V90M33.6 150V190A16.4 16.4 0 0 0 50 206.4H90';
    s += `<g id="cpuGlow" opacity=".85">
      <path d="${glow}" fill="none" stroke="#6f7874" stroke-width="4" filter="url(#cpuBlur)" opacity=".55" stroke-linecap="round"/>
      <path d="${glow}" fill="none" stroke="#aeb5b1" stroke-width="2" stroke-linecap="round"/>
      <path d="${glow}" fill="none" stroke="#ffffff" stroke-width="1" stroke-linecap="round"/>
    </g>`;

    svg.setAttribute('viewBox', `0 0 ${V} ${V}`);
    svg.innerHTML = s;
  };

  window.CPU_ASPECT = 1;
})();
