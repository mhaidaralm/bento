/* Bento 02 · High performance: a live latency gauge, request lanes finishing in a flash,
   and a few vital signs. Same palette as bento 01 (greys + the green → lime gradient). */
(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- gauge ---------------- */
  const gauge = $('#gauge');
  const C = 120, R = 98;                        // centre and radius in the 240×240 box
  const START = 135, SWEEP = 270;               // a 270° dial, open at the bottom
  const pt = (deg, r = R) => [C + r * Math.cos((deg * Math.PI) / 180), C + r * Math.sin((deg * Math.PI) / 180)];
  const arc = (a0, a1, r = R) => {
    const [x0, y0] = pt(a0, r), [x1, y1] = pt(a1, r);
    return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };

  let g = `<defs>
    <linearGradient id="gaugeGrad" gradientUnits="userSpaceOnUse" x1="30" y1="200" x2="210" y2="40">
      <stop offset="0" stop-color="#4cc9a5"/><stop offset=".5" stop-color="#22b66a"/><stop offset="1" stop-color="#8fd418"/>
    </linearGradient>
    <filter id="gaugeGlow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.2"/></filter>
  </defs>
  <circle cx="${C}" cy="${C}" r="${R + 14}" fill="none" stroke="#f1f3f2"/>
  <circle cx="${C}" cy="${C}" r="${R - 22}" fill="#fff" stroke="#eef0ef"/>`;
  for (let i = 0; i <= 54; i++) {                // tick marks, every 5th one longer
    const a = START + (SWEEP * i) / 54, long = i % 9 === 0;
    const [x0, y0] = pt(a, R + 8), [x1, y1] = pt(a, R + (long ? 15 : 12));
    g += `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${long ? '#c9cfcc' : '#e2e6e4'}" stroke-width="1"/>`;
  }
  g += `<path d="${arc(START, START + SWEEP)}" fill="none" stroke="#eff1f0" stroke-width="12" stroke-linecap="round"/>
    <path id="gaugeGlowArc" d="${arc(START, START + 40)}" fill="none" stroke="#22b66a" stroke-width="12" stroke-linecap="round" filter="url(#gaugeGlow)" opacity=".28"/>
    <path id="gaugeArc" d="${arc(START, START + 40)}" fill="none" stroke="url(#gaugeGrad)" stroke-width="12" stroke-linecap="round"/>
    <circle id="gaugeDot" r="5" fill="#fff" stroke="#22b66a" stroke-width="2.4"/>`;
  gauge.innerHTML = g;

  const gArc = $('#gaugeArc'), gGlow = $('#gaugeGlowArc'), gDot = $('#gaugeDot'), gMs = $('#gaugeMs');
  let shown = 12, target = 12;
  function drawGauge(ms) {
    // 0 ms is a full dial, 40 ms is empty: lower is better, so the arc stays long
    const fill = clamp(1 - ms / 40, 0.04, 1);
    const end = START + SWEEP * fill;
    const d = arc(START, Math.max(end, START + 1));
    gArc.setAttribute('d', d); gGlow.setAttribute('d', d);
    const [x, y] = pt(end);
    gDot.setAttribute('cx', x.toFixed(2)); gDot.setAttribute('cy', y.toFixed(2));
  }

  /* ---------------- request lanes ---------------- */
  const ROUTES = ['GET /', 'GET /api/users', 'POST /checkout', 'GET /feed', 'GET /search', 'PUT /profile', 'GET /assets/app.js', 'POST /events'];
  const lanesEl = $('#lanes');
  const lanes = Array.from({ length: 7 }, () => {
    const li = document.createElement('li');
    li.className = 'lane';
    li.innerHTML = '<span class="route"></span><div class="track"><i class="fill"></i></div><span class="ms">–</span>';
    lanesEl.appendChild(li);
    return { li, route: li.querySelector('.route'), fill: li.querySelector('.fill'), ms: li.querySelector('.ms') };
  });

  function runLane(l, delay) {
    setTimeout(() => {
      const took = Math.round(rand(5, 17));
      l.route.textContent = pick(ROUTES);
      l.ms.textContent = '…';
      l.fill.style.transition = 'none';
      l.fill.style.opacity = '1';
      l.fill.style.width = '0%';
      void l.fill.offsetWidth;
      // time on screen is proportional to how long the request "took", scaled up so it can be seen
      const dur = 0.12 + took / 55;
      l.fill.style.transition = `width ${dur}s cubic-bezier(.2,.7,.2,1)`;
      l.fill.style.width = clamp(took * 4.2 + 8, 22, 92) + '%';
      setTimeout(() => {
        l.ms.textContent = took + ' ms';
        target = clamp(target * 0.8 + took * 0.2, 7, 14);
        setTimeout(() => {
          l.fill.style.transition = 'opacity .5s';
          l.fill.style.opacity = '0';
          runLane(l, rand(150, 900));
        }, rand(500, 1100));
      }, dur * 1000);
    }, delay);
  }
  lanes.forEach((l, i) => runLane(l, i * 180 + rand(0, 200)));

  /* ---------------- tiles + sparkline ---------------- */
  const tTtfb = $('#pTtfb'), tHit = $('#pHit'), tRps = $('#pRps');
  const spark = $('#perfSpark');
  const N = 48;
  const series = Array.from({ length: N }, () => rand(0.35, 0.6));
  function drawSpark() {
    const pts = series.map((v, i) => `${((i / (N - 1)) * 300).toFixed(1)},${(52 - v * 44).toFixed(1)}`);
    spark.innerHTML = `<defs>
        <linearGradient id="sparkFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#22b66a" stop-opacity=".18"/><stop offset="1" stop-color="#22b66a" stop-opacity="0"/></linearGradient>
        <linearGradient id="sparkLine" x1="0" x2="1"><stop offset="0" stop-color="#4cc9a5" stop-opacity="0"/><stop offset=".25" stop-color="#4cc9a5"/><stop offset="1" stop-color="#22b66a"/></linearGradient>
      </defs>
      <polygon points="0,56 ${pts.join(' ')} 300,56" fill="url(#sparkFill)"/>
      <polyline points="${pts.join(' ')}" fill="none" stroke="url(#sparkLine)" stroke-width="1.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
  }
  drawSpark();

  setInterval(() => {
    series.push(clamp(series[N - 1] + rand(-0.12, 0.12), 0.2, 0.85));
    series.shift();
    drawSpark();
    tTtfb.textContent = Math.round(rand(34, 42));
    tHit.textContent = (98.4 + Math.random() * 0.5).toFixed(1);
    tRps.textContent = (41.2 + Math.random() * 1.8).toFixed(1);
  }, 900);

  /* ---------------- gauge loop ---------------- */
  let last = performance.now(), wobble = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    wobble += dt;
    const live = target + Math.sin(wobble * 1.7) * 0.6;
    shown += (live - shown) * Math.min(1, dt * 5);   // ease towards the live value
    drawGauge(shown);
    gMs.textContent = Math.round(shown);
    requestAnimationFrame(frame);
  }
  drawGauge(shown);
  if (!reduce) requestAnimationFrame(frame);
})();
