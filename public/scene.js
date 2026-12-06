// Pixel-art cover: a 128x128 canvas scaled up with image-rendering: pixelated.
// Static parts are painted once into layers; the moving parts are drawn on top ~12 times a second.
(() => {
  const cv = document.getElementById('scene');
  if (!cv) return;
  const S = 128, ctx = cv.getContext('2d');
  // the page's accent colours tint the headphones and the screen
  const css = getComputedStyle(document.documentElement);
  const ACC = css.getPropertyValue('--accent').trim() || '#e8a23a', ACC2 = css.getPropertyValue('--accent-2').trim() || '#6fd3d3';
  const shade = (hex, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
  let seed = 11;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); // fixed seed: same city every visit
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const thr = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
  const px = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const line = (g, x0, y0, x1, y1, col) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) px(g, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 1, 1, col);
  };
  const layer = paint => { const c = document.createElement('canvas'); c.width = c.height = S; paint(c.getContext('2d')); return c; };

  const MX = 98, MY = 21;            // moon
  const GLASS_BOTTOM = 82;
  const skyTop = new Array(S).fill(GLASS_BOTTOM);

  // ---------- sky: dithered gradient, moon halo, moon ----------
  const SKY = ['#090b18', '#0d1022', '#12142d', '#1a1835', '#241b3a', '#321f3c', '#43253d', '#562d3c', '#6a3639'];
  const sky = layer(g => {
    for (let y = 0; y <= GLASS_BOTTOM; y++) for (let x = 0; x < S; x++) {
      const f = Math.pow(y / GLASS_BOTTOM, 1.3) * (SKY.length - 1), i = Math.floor(f);
      let col = f - i > thr(x, y) ? SKY[Math.min(i + 1, SKY.length - 1)] : SKY[i];
      const d = Math.hypot(x - MX, y - MY);
      if (d > 7.5 && d < 19) { const a = Math.pow(1 - (d - 7.5) / 11.5, 1.6) * 0.9; if (a > thr(x, y)) col = d < 11 ? '#3a3660' : '#29264c'; }
      px(g, x, y, 1, 1, col);
    }
    for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) {
      if (dx * dx + dy * dy > 52) continue;
      px(g, MX + dx, MY + dy, 1, 1, dx + dy < -7 ? '#fff7e0' : dx + dy > 5 ? '#d6c69f' : '#eee2c2');
    }
    for (const [x, y, w, h] of [[-3, -2, 2, 2], [2, 1, 2, 2], [-1, 3, 2, 1], [3, -4, 1, 1], [-4, 2, 1, 1]]) px(g, MX + x, MY + y, w, h, '#d3c39c');
  });

  // ---------- far + mid city, fog, elevated track ----------
  const mid = layer(g => {
    for (let x = 4; x < 124;) {
      const w = 5 + rnd() * 7 | 0, top = 34 + rnd() * 24 | 0;
      px(g, x, top, w, GLASS_BOTTOM - top + 1, '#191c31'); px(g, x, top, w, 1, '#22263f');
      for (let wy = top + 3; wy < 80; wy += 4) for (let wx = x + 1; wx < x + w - 1; wx += 3) if (rnd() < 0.12) px(g, wx, wy, 1, 1, '#2b304e');
      for (let i = x; i < x + w; i++) skyTop[i] = Math.min(skyTop[i], top);
      x += w;
    }
    for (let x = 2; x < 126;) {
      const w = 7 + rnd() * 8 | 0, top = 50 + rnd() * 18 | 0;
      px(g, x, top, w, GLASS_BOTTOM - top + 1, '#12152a'); px(g, x, top, w, 1, '#1b1f38');
      if (rnd() < 0.3) line(g, x + 2, top - 5, x + 2, top - 1, '#12152a');
      for (let wy = top + 3; wy < 80; wy += 4) for (let wx = x + 2; wx < x + w - 1; wx += 3)
        if (rnd() < 0.2) px(g, wx, wy, 1, 2, rnd() < 0.55 ? '#5e4632' : '#2e3c5c');
      for (let i = x; i < x + w && i < S; i++) skyTop[i] = Math.min(skyTop[i], top);
      x += w + (rnd() * 3 | 0);
    }
    // low fog over the far city
    for (let y = 62; y <= GLASS_BOTTOM; y++) for (let x = 0; x < S; x++) if ((y - 62) / 20 * 0.55 > thr(x, y)) px(g, x, y, 1, 1, '#1e1b33');
    // elevated railway
    px(g, 0, 72, S, 1, '#232842'); px(g, 0, 73, S, 2, '#0a0b13');
    for (let x = 6; x < S; x += 18) px(g, x, 75, 2, 8, '#0a0b13');
  });

  // ---------- near city with roof details; windows stay dynamic ----------
  const near = [], wins = [];
  let tallest;
  for (let x = 0, i = 0; x < S; i++) {
    const w = 9 + rnd() * 8 | 0, top = i === 4 ? 44 : 60 + rnd() * 18 | 0;
    const b = { x, w, top, tank: rnd() < 0.35, ac: rnd() < 0.5 };
    near.push(b); if (i === 4) tallest = b;
    x += w + (rnd() < 0.3 ? 2 : 0);
  }
  const sign = near.find(b => b !== tallest && b.w >= 11 && b.top < 70) || near[1];
  for (const b of near) for (let wy = b.top + 3; wy < 80; wy += 4) for (let wx = b.x + 2; wx < b.x + b.w - 2; wx += 3) {
    if (b === sign && wx <= b.x + 6 && wy <= b.top + 15) continue;
    const r = rnd();
    wins.push({ x: wx, y: wy, on: rnd() < 0.32, col: r < 0.12 ? '#7fd6d0' : r < 0.55 ? ACC : r < 0.85 ? '#ffd58a' : '#fff0cc' });
  }
  const tv = wins[(wins.length * 0.37) | 0]; tv.tv = true;
  const nearL = layer(g => {
    for (const b of near) {
      px(g, b.x, b.top, b.w, GLASS_BOTTOM - b.top + 1, '#0c0e18');
      px(g, b.x, b.top, b.w, 1, '#1b1f31'); px(g, b.x + b.w - 1, b.top, 1, GLASS_BOTTOM - b.top + 1, '#151929');
      if (b === tallest) {
        const ax = b.x + (b.w >> 1);
        line(g, ax, b.top - 11, ax, b.top - 1, '#0c0e18'); px(g, ax - 1, b.top - 6, 3, 1, '#0c0e18'); px(g, ax - 2, b.top - 3, 5, 1, '#0c0e18');
      } else if (b.tank) {
        px(g, b.x + 2, b.top - 2, 1, 2, '#0c0e18'); px(g, b.x + 6, b.top - 2, 1, 2, '#0c0e18');
        px(g, b.x + 1, b.top - 7, 7, 5, '#131726'); px(g, b.x + 1, b.top - 5, 7, 1, '#1d2236'); px(g, b.x + 2, b.top - 8, 5, 1, '#131726');
      } else if (b.ac) px(g, b.x + b.w - 5, b.top - 2, 3, 2, '#151929');
      for (const w of wins) if (w.x >= b.x && w.x < b.x + b.w) px(g, w.x, w.y, 1, 2, '#121524');
    }
  });

  // ---------- the room: frame, sill, wall, lamp light, desk and things on it ----------
  const room = layer(g => {
    const WOOD = '#3a2a20', WOOD_HI = '#54402f', WOOD_LO = '#24190f';
    px(g, 0, 0, S, 4, WOOD); px(g, 0, 0, 4, 83, WOOD); px(g, 124, 0, 4, 83, WOOD); px(g, 62, 4, 4, 79, WOOD);
    px(g, 0, 0, S, 1, WOOD_HI); px(g, 62, 4, 1, 79, WOOD_HI); px(g, 0, 0, 1, 83, WOOD_HI); px(g, 124, 4, 1, 79, WOOD_HI);
    px(g, 4, 3, 120, 1, WOOD_LO); px(g, 3, 4, 1, 79, WOOD_LO); px(g, 65, 4, 1, 79, WOOD_LO); px(g, 127, 0, 1, 83, WOOD_LO);
    px(g, 0, 83, S, 1, '#6b4f39'); px(g, 0, 84, S, 3, '#4b3727'); px(g, 0, 87, S, 1, '#1f160f');
    px(g, 0, 88, S, 16, '#1a1411'); px(g, 0, 88, S, 1, '#120d0b');
    // desk
    px(g, 0, 104, S, 3, '#5a4030'); px(g, 0, 104, S, 1, '#77573f'); px(g, 0, 106, S, 1, '#2e2118');
    px(g, 0, 107, S, 21, '#33251b');
    for (let i = 0; i < 16; i++) px(g, rnd() * 120, 108 + rnd() * 16 | 0, 6 + rnd() * 18 | 0, 1, '#2b1f16');
    px(g, 0, 125, S, 3, '#1b130d');
    // warm light from the lamp on sill, wall and desk
    for (let y = 82; y < 107; y++) for (let x = 84; x < S; x++) {
      const spread = 4 + (y - 82) * 0.75, d = Math.abs(x - 109) / spread;
      if (d > 1) continue;
      const a = (1 - d) * (1 - (y - 82) / 40) * 0.75;
      if (y >= 88 && y < 104) continue; // keep the wall calm; light lands on sill and desk
      // solid pool, not dithered: dots on the desk read as a watermark
      if (a > 0.22) px(g, x, y, 1, 1, y >= 104 ? (y === 104 ? '#8f6c4c' : '#664934') : y >= 83 && y < 88 ? '#5e4636' : '#221915');
    }
    // screen glow on the desk
    px(g, 70, 104, 27, 1, '#86705c'); px(g, 74, 105, 19, 1, '#64503f');
    // plant
    px(g, 3, 97, 10, 1, '#9a5236'); px(g, 4, 98, 8, 6, '#7a3e2a'); px(g, 4, 98, 1, 6, '#8e4a32'); px(g, 11, 98, 1, 6, '#5e2e1f');
    for (const [tx, ty] of [[4, 87], [8, 84], [12, 88], [2, 92], [13, 93], [7, 90]]) {
      line(g, 8, 97, tx, ty, '#2d4c2b');
      px(g, tx - 1, ty - 1, 3, 2, '#3f6b3a'); px(g, tx - 1, ty - 1, 1, 1, '#6a9a52'); px(g, tx + 1, ty, 1, 1, '#2d4c2b');
    }
    // mug
    px(g, 16, 98, 5, 6, '#cbbba3'); px(g, 16, 98, 5, 1, '#e6d8c0'); px(g, 17, 98, 3, 1, '#3a2418'); px(g, 20, 99, 1, 5, '#a8977f');
    px(g, 21, 99, 2, 1, '#cbbba3'); px(g, 22, 100, 1, 2, '#cbbba3'); px(g, 21, 102, 2, 1, '#a8977f');
    // monitor
    px(g, 66, 79, 35, 21, '#0b0b0d'); px(g, 66, 79, 35, 1, '#1c1c20'); px(g, 82, 98, 3, 1, '#2a2a2e');
    px(g, 81, 100, 4, 3, '#0b0b0d'); px(g, 77, 103, 12, 1, '#1d1d21');
    px(g, 69, 102, 24, 2, '#141110'); for (let x = 70; x < 92; x += 2) px(g, x, 102, 1, 1, '#3b332c');
    // speaker
    px(g, 102, 89, 8, 15, '#16130f'); px(g, 102, 89, 8, 1, '#2a2420'); px(g, 109, 89, 1, 15, '#2a2420'); px(g, 105, 91, 2, 2, '#34302c');
    // lamp
    px(g, 113, 101, 10, 3, '#2a2420'); px(g, 113, 101, 10, 1, '#3d342e');
    line(g, 118, 100, 116, 86, '#3a302a'); px(g, 115, 85, 2, 2, '#4a3e36'); line(g, 115, 85, 111, 80, '#3a302a');
    [[107, 4], [106, 6], [105, 8], [104, 10]].forEach(([x, w], i) => px(g, x, 77 + i, w, 1, i ? '#b8742c' : '#d99a4c'));
    px(g, 105, 81, 8, 1, '#fff1c8');
  });

  // ---------- moving things ----------
  const stars = [];
  while (stars.length < 46) {
    const x = 5 + rnd() * 118 | 0, y = 5 + rnd() * 50 | 0;
    if (y < skyTop[x] - 3 && Math.hypot(x - MX, y - MY) > 13 && (x < 61 || x > 66)) stars.push({ x, y, p: rnd() * 9, big: rnd() < 0.12 });
  }
  const farRain = Array.from({ length: 70 }, () => ({ x: rnd() * 150, y: rnd() * 84, v: 2 + rnd() }));
  const nearRain = Array.from({ length: 26 }, () => ({ x: rnd() * 150, y: rnd() * 84, v: 5 + rnd() * 2 }));
  const pane = () => (rnd() < 0.5 ? 5 + rnd() * 55 : 67 + rnd() * 55) | 0;
  const drops = Array.from({ length: 8 }, () => ({ x: pane(), y: 5 + rnd() * 70, v: 0.4 + rnd() * 0.6, wait: rnd() * 30 | 0 }));
  const clouds = [{ y: 17, speed: 1.4, off: 0, parts: [[0, 1, 30, 2], [4, 0, 12, 1], [18, 0, 8, 1], [8, 3, 15, 1]] },
                  { y: 31, speed: 0.8, off: 90, parts: [[0, 1, 22, 2], [6, 0, 9, 1], [3, 3, 12, 1]] }];
  const CLIPS = [[0, 69, 77, ACC], [0, 80, 92, ACC], [1, 68, 98, shade(ACC2, 0.7)], [2, 72, 79, '#e0705a'], [2, 84, 95, '#e0705a'], [3, 69, 74, '#a38bd0'], [3, 77, 82, '#a38bd0'], [3, 86, 97, '#a38bd0']];
  const BULBS = ['#ffcf7a', '#ff9a5a', '#fff0c0', '#ffd27a', '#ffb070'];
  let shoot = null, mouse = 0;

  function step() {
    for (const d of farRain) { d.y += d.v; d.x -= 0.5; if (d.y > 84) { d.y = -2; d.x = rnd() * 150; } }
    for (const d of nearRain) { d.y += d.v; d.x -= 1.2; if (d.y > 84) { d.y = -3; d.x = rnd() * 150; } }
    for (const d of drops) {
      if (d.wait > 0) d.wait--; else { d.y += d.v; if (rnd() < 0.08) d.wait = rnd() * 24 | 0; }
      if (d.y > 80) { d.y = 5 + rnd() * 30; d.x = pane(); }
    }
    for (let i = 0; i < 2; i++) if (rnd() < 0.3) { const w = wins[rnd() * wins.length | 0]; w.on = !w.on; }
    if (!shoot && rnd() < 0.006) shoot = { x: 10 + rnd() * 50, y: 6 + rnd() * 12, life: 9 };
    if (shoot) { shoot.x += 2.5; shoot.y += 1; if (--shoot.life <= 0) shoot = null; }
    if (rnd() < 0.03) mouse = rnd() < 0.5 ? 0 : 1;
  }

  function draw(t) {
    const f = t / 1000, beats = f * 92 / 60, ph = beats % 1, kick = ph < 0.18, bob = ph < 0.35 ? 1 : 0;
    ctx.drawImage(sky, 0, 0);
    for (const s of stars) {
      const tw = Math.sin(f * 1.7 + s.p * 5);
      if (tw < -0.75) continue;
      const c = tw > 0.55 ? '#fff6dc' : '#8d88aa';
      px(ctx, s.x, s.y, 1, 1, c);
      if (s.big && tw > 0.55) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) px(ctx, s.x + dx, s.y + dy, 1, 1, '#6d6890');
    }
    if (shoot) { px(ctx, shoot.x, shoot.y, 1, 1, '#fff6dc'); px(ctx, shoot.x - 2, shoot.y - 1, 2, 1, '#fff6dc88'); px(ctx, shoot.x - 5, shoot.y - 2, 3, 1, '#fff6dc33'); }
    ctx.globalAlpha = 0.85;
    for (const c of clouds) {
      const x = ((f * c.speed + c.off) % 190) - 50;
      for (const [dx, dy, w, h] of c.parts) px(ctx, x + dx, c.y + dy, w, h, '#2a2747');
    }
    ctx.globalAlpha = 1;
    ctx.drawImage(mid, 0, 0);
    const tt = f % 17;
    if (tt < 4.4) {
      const x = 132 - tt * 45;
      for (let i = 0; i < 3; i++) {
        const cx = x + i * 15;
        px(ctx, cx, 68, 14, 4, '#1f2438'); px(ctx, cx, 68, 14, 1, '#2f3654');
        for (let k = 1; k < 13; k += 3) px(ctx, cx + k, 69, 2, 1, '#ffd890');
      }
      px(ctx, x - 1, 70, 1, 1, '#fff6d0'); px(ctx, x - 4, 70, 3, 1, '#fff6d044');
    }
    ctx.drawImage(nearL, 0, 0);
    for (const w of wins) {
      if (w.tv) px(ctx, w.x, w.y, 1, 2, ['#5f8fd0', '#3a5a9a', '#8fb0e0', '#4a6ab0'][(f * 9 + Math.sin(f * 31) * 2) & 3]);
      else if (w.on) px(ctx, w.x, w.y, 1, 2, w.col);
    }
    const ax = tallest.x + (tallest.w >> 1);
    if (f % 2 < 0.3) { px(ctx, ax, tallest.top - 12, 1, 1, '#ff4a3a'); px(ctx, ax - 1, tallest.top - 12, 3, 1, '#ff4a3a33'); }
    const sx = sign.x + 2, sy = sign.top + 3;
    const neonOn = !(Math.sin(f * 23) > 0.94 || f % 7 < 0.15);
    px(ctx, sx, sy, 4, 11, '#1a0b10');
    if (neonOn) {
      px(ctx, sx - 1, sy - 1, 6, 13, '#ff6b5a1a');
      for (const [dx, dy] of [[1, 1], [2, 1], [1, 2], [1, 3], [2, 3], [1, 5], [2, 5], [2, 6], [1, 7], [2, 7], [1, 9], [1, 8], [2, 9]]) px(ctx, sx + dx, sy + dy, 1, 1, '#ff7a5e');
    }
    for (const d of farRain) px(ctx, d.x, d.y, 1, 1, '#6878a055');
    for (const d of nearRain) px(ctx, d.x, d.y, 1, 3, '#a8b8e066');
    for (const d of drops) { px(ctx, d.x, d.y - 4, 1, 3, '#b8c8f01c'); px(ctx, d.x, d.y, 1, 2, '#c8d8ff55'); px(ctx, d.x, d.y, 1, 1, '#eef4ff99'); }

    ctx.drawImage(room, 0, 0);

    // fairy lights along the top of the window
    const anchors = [4, 34, 63, 93, 123];
    for (let x = 4; x < 124; x++) {
      const a = anchors.findLast(v => v <= x), b = anchors.find(v => v > x) ?? 124;
      const y = 5 + Math.round(3.5 * Math.sin(Math.PI * (x - a) / (b - a)));
      px(ctx, x, y, 1, 1, '#2a2018');
      if ((x - 2) % 6 === 0) {
        const i = (x - 2) / 6, on = Math.sin(f * (1.1 + (i % 3) * 0.4) + i * 1.7) > -0.6;
        px(ctx, x, y + 1, 1, 1, on ? BULBS[i % BULBS.length] : '#5a3e26');
        if (on) { ctx.globalAlpha = 0.18; px(ctx, x - 1, y, 3, 3, BULBS[i % BULBS.length]); ctx.globalAlpha = 1; }
      }
    }

    // cat asleep on the sill: breathing, ear twitch, tail flick, little z's
    const breathe = Math.sin(f * 1.8) > 0.3 ? 1 : 0, ctop = 76 - breathe;
    const CAT = '#3a2d27', CAT_HI = '#5d4a3f', CAT_LO = '#2a201b';
    for (let y = ctop; y <= 82; y++) { const ins = y === ctop ? 3 : y === ctop + 1 ? 1 : 0; px(ctx, 8 + ins, y, 15 - 2 * ins, 1, CAT); }
    px(ctx, 11, ctop, 9, 1, CAT_HI); px(ctx, 9, ctop + 1, 3, 1, CAT_HI);
    px(ctx, 12, ctop + 2, 1, 3, CAT_LO); px(ctx, 15, ctop + 2, 1, 3, CAT_LO); px(ctx, 18, ctop + 2, 1, 2, CAT_LO);
    const flick = Math.sin(f * 0.9) > 0.9;
    px(ctx, 4, 81, 5, 2, CAT); px(ctx, 3, flick ? 78 : 80, 2, flick ? 4 : 2, CAT_LO);
    px(ctx, 19, 74, 8, 6, CAT); px(ctx, 20, 73, 6, 1, CAT_HI); px(ctx, 20, 80, 6, 1, CAT);
    const twitch = f % 6 < 0.25;
    px(ctx, 19, 72, 2, 1, CAT); px(ctx, 19, 71, 1, 1, CAT); px(ctx, 20, 72, 1, 1, '#7a4e46');
    px(ctx, 25, 72, 2, 1, CAT); px(ctx, twitch ? 27 : 26, 71, 1, 1, CAT); px(ctx, 25, 72, 1, 1, '#7a4e46');
    px(ctx, 20, 77, 2, 1, '#140e0c'); px(ctx, 24, 77, 2, 1, '#140e0c'); px(ctx, 22, 78, 2, 1, '#9a5a56');
    px(ctx, 19, 81, 3, 2, '#4a3a32'); px(ctx, 23, 81, 3, 2, '#4a3a32');
    const zp = (f / 3) % 1;
    if (zp < 0.7) {
      ctx.globalAlpha = 1 - zp / 0.7;
      const zx = 28 + zp * 6, zy = 69 - zp * 10;
      for (const [dx, dy] of [[0, 0], [1, 0], [2, 0], [1, 1], [0, 2], [1, 2], [2, 2]]) px(ctx, zx + dx, zy + dy, 1, 1, '#cfc6e0');
      ctx.globalAlpha = 1;
    }

    // person from behind, headphones on, head bobbing to the beat
    const cx = 42, HOOD = '#1b2131', RIM = '#2f4a55';
    for (let y = 92; y <= 103; y++) { const h = y < 93 ? 10 : y < 95 ? 12 : 13; px(ctx, cx - h, y, h * 2 + 1, 1, HOOD); px(ctx, cx + h, y, 1, 1, RIM); }
    px(ctx, cx + 4, 92, 7, 1, '#2a3d48'); px(ctx, cx, 96, 1, 8, '#151a27');
    for (let i = 0; i <= 8; i++) px(ctx, 53 + i, 94 + (i * 7 / 8 | 0), 3, 3, HOOD);
    // chair back against the lower back, so the person sits in it
    px(ctx, cx - 10, 97, 21, 7, '#2b201b'); px(ctx, cx - 9, 96, 19, 1, '#2b201b'); px(ctx, cx - 9, 96, 19, 1, '#4a382d');
    px(ctx, cx - 10, 97, 1, 7, '#3a2b23'); px(ctx, cx + 10, 97, 1, 7, '#1d1512');
    for (let x = cx - 7; x <= cx + 7; x += 3) px(ctx, x, 98, 1, 5, '#241a16');
    px(ctx, 63 + mouse, 102, 3, 2, '#2b2724'); px(ctx, 62 + mouse, 100, 3, 2, '#6a4634');
    px(ctx, cx - 6, 90, 13, 3, '#222a3b'); px(ctx, cx + 3, 90, 4, 1, '#2c3a4a');
    px(ctx, cx - 3, 87 + bob, 7, 3, '#3a2a22');
    for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) {
      const d2 = dx * dx + dy * dy;
      if (d2 > 50) continue;
      px(ctx, cx + dx, 81 + dy + bob, 1, 1, dx >= 4 && d2 >= 30 ? '#2c3a40' : (dx * 3 + dy * 5) % 7 === 0 && dy < 0 ? '#211814' : '#140f0d');
    }
    for (let a = 195; a <= 345; a += 3) {
      const r = a * Math.PI / 180;
      px(ctx, cx + Math.round(8.5 * Math.cos(r)), 81 + bob + Math.round(8.5 * Math.sin(r)), 1, 1, ACC);
      px(ctx, cx + Math.round(7.5 * Math.cos(r)), 81 + bob + Math.round(7.5 * Math.sin(r)), 1, 1, shade(ACC, 0.66));
    }
    px(ctx, cx - 10, 79 + bob, 3, 7, ACC); px(ctx, cx - 10, 79 + bob, 1, 7, shade(ACC, 0.78));
    px(ctx, cx + 8, 79 + bob, 3, 7, ACC); px(ctx, cx + 10, 79 + bob, 1, 7, shade(ACC, 1.15));
    px(ctx, cx + 9, 84 + bob, 1, 1, kick ? ACC2 : shade(ACC2, 0.35));

    // the screen: a tiny DAW with a moving playhead and level meters
    px(ctx, 68, 81, 31, 17, '#0f1719'); px(ctx, 68, 81, 31, 1, '#1b2729');
    px(ctx, 69, 81, 1, 1, ACC); px(ctx, 71, 81, 1, 1, ACC2);
    for (const [lane, x0, x1, col] of CLIPS) { px(ctx, x0, 83 + lane * 3, x1 - x0, 2, col); ctx.globalAlpha = 0.35; px(ctx, x0, 84 + lane * 3, x1 - x0, 1, '#000'); ctx.globalAlpha = 1; }
    px(ctx, 68 + Math.floor((beats % 16) / 16 * 31), 82, 1, 12, '#f4efe6');
    for (let i = 0; i < 15; i++) {
      const h = 1 + (Math.abs(Math.sin(f * 3 + i * 0.9) * Math.sin(f * 1.3 + i * 2.3)) * 2.5 + (kick && i < 5 ? 1 : 0)) | 0;
      px(ctx, 69 + i * 2, 98 - h, 1, h, i % 4 ? ACC : ACC2);
    }

    // speaker cone thumps on the kick
    const r2 = kick ? 7 : 4;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (dx * dx + dy * dy <= r2) px(ctx, 105 + dx, 98 + dy, 1, 1, dx * dx + dy * dy <= 1 ? '#0c0a09' : '#2b2622');
    px(ctx, 103, 102, 1, 1, ACC2);

    // steam from the mug
    for (let k = 0; k < 3; k++) {
      const p = (f * 0.5 + k / 3) % 1;
      ctx.globalAlpha = (1 - p) * 0.45;
      px(ctx, 18 + Math.round(Math.sin(f * 2 + k * 2) * 1.5) + (k - 1), 96 - p * 11, 1, 2, '#e8e0d0');
    }
    ctx.globalAlpha = 1;
  }

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return draw(2600);
  let visible = true, last = -1e9;
  new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(cv);
  (function loop(t) {
    if (visible && t - last > 83) { last = t; step(); draw(t); } // ~12 fps for a pixel feel
    requestAnimationFrame(loop);
  })(0);
})();
