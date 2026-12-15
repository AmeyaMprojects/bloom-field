// Bloom Field: a loud, packed meadow of glowing flowers swaying in the wind.
// p5.js 1.11.1, instance mode. Heavy drawing goes straight to the 2D context
// with pre-rendered flower sprites (one atlas per LOD) so thousands of blooms
// stay at 60fps. Five colour themes, switched with the dots or keys 1-5.

new p5((p) => {
  'use strict';

  // ---------- config ----------
  const MAX_PIXELS = 1680 * 1050;   // cap render buffer; CSS scales it up
  const SPRITE_R = 64;              // petal radius inside the big sprite
  const LODS = [1, 0.4, 0.16];      // sprite scales for near / mid / far
  const N_SPRITES = 66;
  const FADE_SECS = 0.9;            // theme crossfade

  // The sun slider: angle runs 180deg (dawn, left horizon) over the top to
  // ARC_MIN (below the right horizon = night). u = 0..1 along that path.
  const ARC_MIN = -35;
  const angOf = (uu) => 180 - uu * (180 - ARC_MIN);
  const uOf = (deg) => (180 - deg) / (180 - ARC_MIN);
  // flower theme per stretch of the arc, with the sun's resting spot in each
  const ZONES = [
    { id: 'pastel', until: 0.27, home: 0.12, label: 'Dawn · Candy pastel' },
    { id: 'tropical', until: 0.6, home: 0.42, label: 'Noon · Tropical blaze' },
    { id: 'sunset', until: 0.84, home: 0.72, label: 'Sunset' },
    { id: 'ocean', until: 1.01, home: 0.97, label: 'Night · Ocean bloom' },
  ];
  // continuous sky keyframes along u: [top, middle, horizon], sun rgb, glow, stars
  const SKY_KEYS = [
    { u: 0.0, sky: ['#ff9fd2', '#d4b0ff', '#ffe0c0'], sun: [255, 236, 226], glow: 0.85, stars: 0.2 },
    { u: 0.16, sky: ['#ffa8d8', '#d0b8ff', '#fff0d6'], sun: [255, 250, 236], glow: 1, stars: 0 },
    { u: 0.42, sky: ['#00a6c8', '#2ad6d6', '#bff7ea'], sun: [255, 255, 240], glow: 1, stars: 0 },
    { u: 0.72, sky: ['#ff1f8e', '#ff5a5f', '#ffb347'], sun: [255, 225, 100], glow: 1, stars: 0 },
    { u: 0.86, sky: ['#3a1470', '#b02a6e', '#ff7a4a'], sun: [255, 140, 70], glow: 0.6, stars: 0.45 },
    { u: 1.0, sky: ['#060a32', '#1c2474', '#7046b0'], sun: [255, 150, 200], glow: 0.22, stars: 1 },
  ];

  // palette entries are [petal tip, petal base, centre]
  const THEMES = [
    {
      id: 'sunset', name: 'Sunset',
      ground: [[0, '#ff6a6a'], [0.15, '#d10f6a'], [1, '#5c0640']],
      haze: ['rgba(255,190,120,0.7)', 'rgba(255,120,150,0.25)', 'rgba(255,80,160,0)'],
      stem: { mul: [0.35, 1, 0.42], lo: 70, hi: 150 },
      halo: 'rgba(255,240,200,0.55)',
      pollen: ['rgba(255,252,225,1)', 'rgba(255,245,190,0.9)', 'rgba(255,210,120,0.28)', 'rgba(255,140,120,0)'],
      ui: 'rgba(120,0,70,0.35)',
      palette: [
        ['#ff2d95', '#c8006a', '#ffd400'], ['#ff00b4', '#a1007e', '#ffe83a'],
        ['#ff6a00', '#d93a00', '#ffd400'], ['#ff8c1a', '#ff4d00', '#ffe83a'],
        ['#ff5e62', '#e0254a', '#ffd400'], ['#ff7f6b', '#ff3d5a', '#fff066'],
        ['#ffd400', '#ff9500', '#c2410c'], ['#ff9ec4', '#ff2d95', '#ffd400'],
        ['#ff3d2e', '#c40018', '#ffcc00'], ['#ff4fd8', '#d1009a', '#ffef5a'],
        ['#ffb02e', '#ff5a1f', '#ff1f7a'],
      ],
      weights: [3, 3, 3, 2.5, 2.5, 2, 1.2, 2, 2, 2, 1.8],
    },
    {
      id: 'pastel', name: 'Candy pastel',
      ground: [[0, '#ffb8dc'], [0.2, '#d08ad6'], [1, '#7a4aa8']],
      haze: ['rgba(255,235,245,0.6)', 'rgba(255,200,235,0.18)', 'rgba(255,200,235,0)'],
      stem: { mul: [0.55, 1, 0.75], lo: 120, hi: 195 },
      halo: 'rgba(255,245,250,0.28)',
      pollen: ['rgba(255,255,255,0.9)', 'rgba(255,235,250,0.7)', 'rgba(255,190,235,0.2)', 'rgba(255,190,255,0)'],
      ui: 'rgba(150,80,160,0.32)',
      palette: [
        ['#ff8cc6', '#f0559e', '#fff0a0'], ['#b897ff', '#8a64ec', '#fff0a0'],
        ['#7eedc2', '#3fc897', '#ff8cc6'], ['#ffb489', '#ff8a5c', '#fff0a0'],
        ['#ffe680', '#ffc24d', '#ff8cc6'], ['#ff9fe0', '#e46cc0', '#ffffff'],
        ['#8fc8ff', '#5c9ef0', '#fff0a0'],
      ],
      weights: [3, 2.5, 2, 2, 1.5, 2.5, 1.5],
    },
    {
      id: 'tropical', name: 'Tropical blaze',
      ground: [[0, '#2fbf71'], [0.2, '#0c8a4a'], [1, '#03371f']],
      haze: ['rgba(220,255,240,0.6)', 'rgba(120,230,200,0.2)', 'rgba(80,200,160,0)'],
      stem: { mul: [0.2, 1, 0.35], lo: 90, hi: 190 },
      halo: 'rgba(255,250,210,0.5)',
      pollen: ['rgba(255,255,240,1)', 'rgba(255,250,200,0.9)', 'rgba(255,230,120,0.28)', 'rgba(255,220,100,0)'],
      ui: 'rgba(0,80,80,0.35)',
      palette: [
        ['#ff1e3c', '#b0001e', '#ffd000'], ['#ff7b00', '#d04000', '#5a1a00'],
        ['#ff2d95', '#c0006a', '#ffd000'], ['#ffd000', '#ff9000', '#5a1a00'],
        ['#ff4a1a', '#c01800', '#ffee55'], ['#ff5ec4', '#d0208e', '#ffffff'],
      ],
      weights: [3, 3, 3, 2, 2, 1.5],
    },
    {
      id: 'ocean', name: 'Ocean bloom',
      ground: [[0, '#5a6bff'], [0.2, '#2a2a9a'], [1, '#0a0a3a']],
      haze: ['rgba(210,190,255,0.6)', 'rgba(140,150,255,0.2)', 'rgba(100,120,255,0)'],
      stem: { mul: [0.3, 0.85, 0.9], lo: 60, hi: 130 },
      halo: 'rgba(230,240,255,0.55)',
      pollen: ['rgba(255,255,255,1)', 'rgba(220,235,255,0.9)', 'rgba(150,190,255,0.3)', 'rgba(120,150,255,0)'],
      ui: 'rgba(10,20,90,0.4)',
      palette: [
        ['#3d7bff', '#1a3ac0', '#ffffff'], ['#7b5cff', '#4020c0', '#ffe066'],
        ['#00c9c8', '#007a90', '#ffffff'], ['#ffffff', '#a8c0ff', '#ffd000'],
        ['#9ad0ff', '#4a8ae0', '#ffffff'], ['#ff6fb5', '#c0307a', '#ffffff'],
        ['#b28cff', '#6a3ae0', '#ffffff'],
      ],
      weights: [3, 3, 2.5, 2, 2, 1, 2],
    },
  ];

  // ---------- state ----------
  let ctx, W, H, scaleF = 1;
  let theme = THEMES[0];
  let themeIdx = 0;
  let zoneIdx = 2;
  const themeCache = {};  // id -> { sprites, petalSprites, pollenSprite }
  let fieldBg;            // pre-rendered ground + far meadow + haze (theme-specific)
  let starsC;             // pre-rendered star layer for the sky
  let u = 0.72, uTarget = 0.72;   // sun position along the arc
  let dragging = false;
  let sprites = [];       // [{type, lods:[{img,sx,sy,w,h}]}]
  let petalSprites = [];
  let pollenSprite;
  let rows = [];          // live rows [{flowers:[], lw, depth, y}]
  let farRows = [];       // rows baked into fieldBg
  let pollen = [];
  let petals = [];
  let horizon, baseR;
  let t = 0;
  // prefers-reduced-motion: calm the sway and drift instead of freezing the scene.
  // Pointer gusts still work, since the visitor asks for those.
  const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  let motion = reduceMQ.matches ? 0.35 : 1;
  reduceMQ.addEventListener?.('change', () => { motion = reduceMQ.matches ? 0.35 : 1; });
  let fade = null;        // { img, a } snapshot of the previous theme
  let pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false, last: 0 };
  let hintEl, hintTimer, uiTimer;

  // ---------- helpers ----------
  const rand = (a, b) => a + Math.random() * (b - a);
  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function pickWeighted(weights) {
    let sum = 0;
    for (const w of weights) sum += w;
    let r = Math.random() * sum;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r <= 0) return i;
    }
    return weights.length - 1;
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  }

  function rgbOf(col) {
    if (col.startsWith('#')) {
      const n = parseInt(col.slice(1), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    return col.match(/[\d.]+/g).slice(0, 3).map(Number);
  }

  function shade(col, amt) {
    // amt > 0 lightens toward white, < 0 darkens
    let [r, g, b] = rgbOf(col);
    if (amt >= 0) {
      r = r + (255 - r) * amt; g = g + (255 - g) * amt; b = b + (255 - b) * amt;
    } else {
      r *= 1 + amt; g *= 1 + amt; b *= 1 + amt;
    }
    return `rgb(${r | 0},${g | 0},${b | 0})`;
  }

  function hexA(col, a) {
    const [r, g, b] = rgbOf(col);
    return `rgba(${r},${g},${b},${a})`;
  }

  // ---------- sprite painting ----------
  function petalPath(g, len, wid, tipNotch, pointy) {
    g.beginPath();
    g.moveTo(0, 0);
    if (pointy) {
      g.quadraticCurveTo(wid, -len * 0.45, 0, -len);
      g.quadraticCurveTo(-wid, -len * 0.45, 0, 0);
    } else {
      g.bezierCurveTo(wid * 1.1, -len * 0.25, wid, -len * 0.95, tipNotch ? wid * 0.3 : 0, -len);
      if (tipNotch) {
        g.lineTo(0, -len * 0.9);
        g.lineTo(-wid * 0.3, -len);
      }
      g.bezierCurveTo(-wid, -len * 0.95, -wid * 1.1, -len * 0.25, 0, 0);
    }
    g.closePath();
  }

  function ringOfPetals(g, R, n, len, wid, colTip, colBase, opts = {}) {
    const off = opts.offset || 0;
    for (let i = 0; i < n; i++) {
      const a = off + (i / n) * Math.PI * 2 + rand(-0.06, 0.06);
      const l = len * rand(0.9, 1.06);
      g.save();
      g.rotate(a);
      const grad = g.createLinearGradient(0, 0, 0, -l);
      grad.addColorStop(0, colBase);
      grad.addColorStop(0.55, colTip);
      grad.addColorStop(1, opts.tipLight ? shade(colTip, 0.35) : colTip);
      g.fillStyle = grad;
      petalPath(g, l, wid * rand(0.9, 1.1), opts.notch, opts.pointy);
      g.fill();
      if (opts.vein) {
        g.strokeStyle = 'rgba(255,255,255,0.28)';
        g.lineWidth = R * 0.025;
        g.beginPath();
        g.moveTo(0, -l * 0.12);
        g.lineTo(0, -l * 0.8);
        g.stroke();
      }
      g.restore();
    }
  }

  function center(g, r, col, dotCol) {
    const grad = g.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    grad.addColorStop(0, shade(col, 0.45));
    grad.addColorStop(1, col);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = dotCol;
    const n = Math.round(r * 0.9);
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996;               // golden angle seeds
      const d = Math.sqrt(i / n) * r * 0.85;
      g.beginPath();
      g.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.07, 0, Math.PI * 2);
      g.fill();
    }
  }

  const FLOWER_TYPES = ['daisy', 'cosmos', 'poppy', 'dahlia', 'star', 'gerbera'];

  function paintFlower(type, pal, R, th) {
    const size = R * 2.7;
    const c = makeCanvas(size, size);
    const g = c.getContext('2d');
    g.translate(size / 2, size / 2);
    const [tip, base, mid] = pal;

    // soft glow halo baked into the sprite
    const halo = g.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 1.32);
    halo.addColorStop(0, th.halo);
    halo.addColorStop(0.55, hexA(tip, 0.32));
    halo.addColorStop(1, hexA(tip, 0));
    g.fillStyle = halo;
    g.beginPath();
    g.arc(0, 0, R * 1.32, 0, Math.PI * 2);
    g.fill();

    g.shadowColor = hexA(tip, 0.9);
    g.shadowBlur = R * 0.18;

    switch (type) {
      case 'daisy':
        ringOfPetals(g, R, 20 + (Math.random() * 6 | 0), R, R * 0.13, tip, base, { tipLight: true });
        g.shadowBlur = 0;
        center(g, R * 0.27, mid, 'rgba(120,30,0,0.45)');
        break;
      case 'cosmos':
        ringOfPetals(g, R, 8, R, R * 0.42, tip, base, { notch: true, vein: true, offset: rand(0, 1) });
        g.shadowBlur = 0;
        center(g, R * 0.2, mid, 'rgba(255,90,0,0.6)');
        break;
      case 'poppy':
        ringOfPetals(g, R, 5, R * 0.98, R * 0.72, tip, base, { offset: rand(0, 1), tipLight: true });
        ringOfPetals(g, R, 4, R * 0.7, R * 0.55, shade(tip, 0.12), base, { offset: rand(0, 1) });
        g.shadowBlur = 0;
        center(g, R * 0.2, '#2a0018', hexA(mid, 0.95));
        break;
      case 'dahlia':
        ringOfPetals(g, R, 16, R, R * 0.24, tip, base, { offset: 0 });
        ringOfPetals(g, R, 14, R * 0.76, R * 0.22, shade(tip, 0.15), base, { offset: 0.2 });
        ringOfPetals(g, R, 11, R * 0.52, R * 0.2, shade(tip, 0.3), tip, { offset: 0.4 });
        ringOfPetals(g, R, 8, R * 0.3, R * 0.16, shade(tip, 0.45), tip, { offset: 0.1 });
        g.shadowBlur = 0;
        center(g, R * 0.1, mid, 'rgba(0,0,0,0)');
        break;
      case 'star':
        ringOfPetals(g, R, 6, R, R * 0.36, tip, base, { pointy: true, vein: true, offset: rand(0, 1) });
        ringOfPetals(g, R, 6, R * 0.6, R * 0.24, shade(tip, 0.3), base, { pointy: true, offset: rand(0, 1) });
        g.shadowBlur = 0;
        center(g, R * 0.14, mid, 'rgba(255,255,255,0.6)');
        break;
      case 'gerbera':
        ringOfPetals(g, R, 26, R, R * 0.12, tip, base, { tipLight: true });
        ringOfPetals(g, R, 20, R * 0.64, R * 0.1, shade(tip, 0.25), base, { offset: 0.15 });
        g.shadowBlur = 0;
        center(g, R * 0.24, '#4a1200', hexA(mid, 0.9));
        break;
    }
    return c;
  }

  function downscale(src, k) {
    // step-down resampling keeps small LODs smooth
    let cur = src;
    let curK = 1;
    while (curK * 0.5 > k) {
      const nxt = makeCanvas(cur.width * 0.5, cur.height * 0.5);
      nxt.getContext('2d').drawImage(cur, 0, 0, nxt.width, nxt.height);
      cur = nxt;
      curK *= 0.5;
    }
    const out = makeCanvas(src.width * k, src.height * k);
    out.getContext('2d').drawImage(cur, 0, 0, out.width, out.height);
    return out;
  }

  function buildThemeSprites(th) {
    const sp = [];
    for (let i = 0; i < N_SPRITES; i++) {
      const type = FLOWER_TYPES[i % FLOWER_TYPES.length];
      const pal = th.palette[pickWeighted(th.weights)];
      const big = paintFlower(type, pal, SPRITE_R, th);
      sp.push({ type, lods: LODS.map((k) => (k === 1 ? big : downscale(big, k))) });
    }
    // pack each LOD into one atlas so the GPU can batch every head draw
    const COLS = 9, PAD = 2;
    LODS.forEach((_, li) => {
      const cw = sp[0].lods[li].width, ch = sp[0].lods[li].height;
      const rowsN = Math.ceil(sp.length / COLS);
      const atlas = makeCanvas(COLS * (cw + PAD), rowsN * (ch + PAD));
      const ag = atlas.getContext('2d');
      sp.forEach((s, i) => {
        const sx = (i % COLS) * (cw + PAD), sy = ((i / COLS) | 0) * (ch + PAD);
        ag.drawImage(s.lods[li], sx, sy);
        s.lods[li] = { img: atlas, sx, sy, w: cw, h: ch };
      });
    });

    const pollenC = makeCanvas(32, 32);
    {
      const g = pollenC.getContext('2d');
      const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      [0, 0.16, 0.3, 1].forEach((s, i) => gr.addColorStop(s, th.pollen[i]));
      g.fillStyle = gr;
      g.fillRect(0, 0, 32, 32);
    }

    const petalC = th.palette.map(([tip, base]) => {
      const c = makeCanvas(28, 28);
      const g = c.getContext('2d');
      g.translate(14, 14);
      g.shadowColor = hexA(tip, 0.9);
      g.shadowBlur = 5;
      const grad = g.createLinearGradient(0, -9, 0, 9);
      grad.addColorStop(0, shade(tip, 0.3));
      grad.addColorStop(1, base);
      g.fillStyle = grad;
      g.beginPath();
      g.ellipse(0, 0, 4.2, 9, 0, 0, Math.PI * 2);
      g.fill();
      return c;
    });
    return { sprites: sp, pollenSprite: pollenC, petalSprites: petalC };
  }

  function useThemeSprites(th) {
    if (!themeCache[th.id]) themeCache[th.id] = buildThemeSprites(th);
    ({ sprites, pollenSprite, petalSprites } = themeCache[th.id]);
  }

  // ---------- background ----------
  // ground + baked far meadow + haze; transparent above the horizon so the
  // live sky shows through
  function buildBackground() {
    fieldBg = makeCanvas(W, H);
    const g = fieldBg.getContext('2d');
    const ground = g.createLinearGradient(0, horizon, 0, H);
    for (const [s, c] of theme.ground) ground.addColorStop(s, c);
    g.fillStyle = ground;
    g.fillRect(0, horizon, W, H - horizon);

    // far meadow, frozen in a steady breeze
    g.lineCap = 'round';
    for (const row of farRows) {
      for (const f of row.flowers) {
        f.lean = windAt(f.bx, f.by, 0) * f.flex;
        headPos(f);
      }
      drawStems(g, row);
      drawHeads(g, row);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    const hy = rows.length ? rows[0].y : H;
    const haze = g.createLinearGradient(0, horizon - 10, 0, hy);
    haze.addColorStop(0, theme.haze[0]);
    haze.addColorStop(0.4, theme.haze[1]);
    haze.addColorStop(1, theme.haze[2]);
    g.fillStyle = haze;
    g.fillRect(0, horizon - 10, W, hy - horizon + 10);
  }

  function buildStars() {
    starsC = makeCanvas(W, horizon + 4);
    const g = starsC.getContext('2d');
    const n = Math.round((W * horizon) / 1500);
    for (let i = 0; i < n; i++) {
      const y = Math.pow(Math.random(), 1.3) * horizon * 0.97;
      const a = rand(0.25, 1) * (1 - 0.7 * (y / horizon));
      const sz = rand(0.7, 1.9);
      g.fillStyle = `rgba(255,255,255,${a})`;
      g.fillRect(Math.random() * W, y, sz, sz);
    }
    // a few bright glinting ones
    for (let i = 0; i < n / 25; i++) {
      const x = Math.random() * W, y = Math.random() * horizon * 0.7;
      const gr = g.createRadialGradient(x, y, 0, x, y, 6);
      gr.addColorStop(0, 'rgba(255,255,255,0.95)');
      gr.addColorStop(1, 'rgba(200,220,255,0)');
      g.fillStyle = gr;
      g.fillRect(x - 6, y - 6, 12, 12);
    }
  }

  function mixHex(a, b, k) {
    const A = rgbOf(a), B = rgbOf(b);
    return [0, 1, 2].map((i) => Math.round(lerp(A[i], B[i], k)));
  }

  // interpolated sky state for a sun position
  function skyAt(uu) {
    let i = 0;
    while (i < SKY_KEYS.length - 2 && uu > SKY_KEYS[i + 1].u) i++;
    const a = SKY_KEYS[i], b = SKY_KEYS[i + 1];
    let k = clamp((uu - a.u) / (b.u - a.u), 0, 1);
    k = k * k * (3 - 2 * k);
    return {
      sky: a.sky.map((c, j) => mixHex(c, b.sky[j], k)),
      sun: a.sun.map((c, j) => Math.round(lerp(c, b.sun[j], k))),
      glow: lerp(a.glow, b.glow, k),
      stars: lerp(a.stars, b.stars, k),
    };
  }

  const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  function drawSky(g) {
    const S = skyAt(u);
    const skyH = horizon + 12;
    const grad = g.createLinearGradient(0, 0, 0, horizon);
    grad.addColorStop(0, rgb(S.sky[0]));
    grad.addColorStop(0.55, rgb(S.sky[1]));
    grad.addColorStop(1, rgb(S.sky[2]));
    g.fillStyle = grad;
    g.fillRect(0, 0, W, skyH);

    if (S.stars > 0.01) {
      g.globalAlpha = S.stars * (0.85 + 0.15 * Math.sin(t * 1.7));
      g.drawImage(starsC, 0, 0);
      // moon rises as night falls
      const mx = W * 0.2, my = horizon * lerp(0.75, 0.32, S.stars), mr = Math.min(W, H) * 0.028;
      g.globalAlpha = S.stars;
      const mg = g.createRadialGradient(mx, my, 0, mx, my, mr * 7);
      mg.addColorStop(0, 'rgba(245,248,255,1)');
      mg.addColorStop(0.14, 'rgba(235,240,255,1)');
      mg.addColorStop(0.17, 'rgba(180,170,255,0.35)');
      mg.addColorStop(1, 'rgba(120,100,255,0)');
      g.fillStyle = mg;
      g.fillRect(mx - mr * 7, my - mr * 7, mr * 14, mr * 14);
      g.globalAlpha = 1;
    }

    // the sun itself is the dial: it sits wherever it was dragged
    const [sx, sy] = sunPos(u);
    const sr = Math.max(W, H) * 0.45 * S.glow;
    const sg = g.createRadialGradient(sx, sy, 0, sx, sy, sr);
    sg.addColorStop(0, rgb(S.sun, 1));
    sg.addColorStop(0.07, rgb(S.sun, 0.92));
    sg.addColorStop(0.28, rgb(S.sun, 0.38 * S.glow));
    sg.addColorStop(1, rgb(S.sun, 0));
    g.fillStyle = sg;
    g.fillRect(0, 0, W, skyH);

    // solid disc you can grab; far flowers on the horizon hide it as it sets
    if (sy < horizon + sunRadius()) {
      const r = sunRadius() * (1 + sunHover * 0.18 + (dragging ? 0.1 : 0));
      const dg = g.createRadialGradient(sx - r * 0.25, sy - r * 0.25, r * 0.1, sx, sy, r);
      dg.addColorStop(0, 'rgba(255,255,255,1)');
      dg.addColorStop(0.6, rgb(S.sun.map((c) => Math.min(255, c + 25)), 1));
      dg.addColorStop(1, rgb(S.sun, 0.95));
      g.fillStyle = dg;
      g.beginPath();
      g.arc(sx, sy, r, 0, Math.PI * 2);
      g.fill();
      if (sunHover > 0.01 || dragging) {
        g.strokeStyle = `rgba(255,255,255,${0.7 * Math.max(sunHover, dragging ? 1 : 0)})`;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(sx, sy, r + 6, 0, Math.PI * 2);
        g.stroke();
      }
    }
  }

  // once set, the sun leaves a glowing ember on the horizon to grab it back
  function drawEmber(g) {
    const [sx, sy] = sunPos(u);
    const set = clamp((sy - (horizon - sunRadius() * 0.6)) / (sunRadius() * 1.5), 0, 1);
    if (set <= 0) return;
    const S = skyAt(u);
    const r = sunRadius() * 0.7 * (1 + sunHover * 0.25);
    const ey = horizon - 2;
    const pulse = 0.75 + 0.25 * Math.sin(t * 2.4);
    g.globalCompositeOperation = 'lighter';
    const eg = g.createRadialGradient(sx, ey, 0, sx, ey, r * 3.2);
    eg.addColorStop(0, rgb(S.sun, 0.9 * set * pulse));
    eg.addColorStop(0.3, rgb(S.sun, 0.35 * set * pulse));
    eg.addColorStop(1, rgb(S.sun, 0));
    g.fillStyle = eg;
    g.fillRect(sx - r * 3.2, ey - r * 3.2, r * 6.4, r * 6.4);
    g.globalCompositeOperation = 'source-over';
    // solid half-sun peeking over the horizon
    const hg = g.createRadialGradient(sx, ey, 0, sx, ey, r);
    hg.addColorStop(0, `rgba(255,255,255,${set})`);
    hg.addColorStop(1, rgb(S.sun, set));
    g.fillStyle = hg;
    g.beginPath();
    g.arc(sx, ey, r, Math.PI, Math.PI * 2);
    g.closePath();
    g.fill();
    g.strokeStyle = `rgba(255,255,255,${(0.55 + 0.45 * sunHover) * set * pulse})`;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(sx, ey, r + 5, Math.PI, Math.PI * 2);
    g.stroke();
  }

  // ---------- field generation ----------
  // Far rows are tiny and numerous: they are painted once into the background
  // (with haze over them). Only nearer rows are simulated live each frame.
  function buildField() {
    const field = H - horizon;
    const staticR = baseR * 0.42;
    const budget = Math.round(clamp(2300 * Math.pow((W * H) / (1440 * 810), 0.7), 700, 2600));
    let pack = 1;
    for (let attempt = 0; attempt < 8; attempt++) {
      const n = generate(pack, true);
      if (n <= budget) break;
      pack *= Math.sqrt(n / budget) * 1.01;
    }
    const all = generate(pack, false);
    farRows = all.filter((r) => r.static);
    rows = all.filter((r) => !r.static);

    function generate(pk, dry) {
      let count = 0;
      const out = [];
      let y = horizon + 1;
      const yEnd = H + baseR * 2.6;
      while (y < yEnd) {
        const depth = clamp((y - horizon) / field, 0, 1.4);
        const s = lerp(0.14, 1.3, Math.pow(Math.min(depth, 1.15), 1.15));
        const r = baseR * s;
        const isStatic = r < staticR;
        const k = isStatic ? 1 : pk;
        const stepX = r * 1.05 * k;
        const row = { flowers: [], lw: Math.max(0.6, r * 0.085), depth, y, static: isStatic };
        let x = -r * rand(0, 1.2);
        while (x < W + r) {
          if (!isStatic) count++;
          if (!dry) {
            row.flowers.push({
              bx: x + rand(-0.25, 0.25) * stepX,
              by: y + rand(-0.3, 0.3) * r * 0.35 * k,
              r: r * rand(0.82, 1.15),
              stemLen: r * rand(1.5, 2.6),
              si: (Math.random() * N_SPRITES) | 0,
              spin: rand(0, Math.PI * 2),
              spinV: rand(-0.25, 0.25),
              phase: rand(0, Math.PI * 2),
              flex: rand(0.75, 1.25),
              tilt: rand(0.62, 0.86),
              lean: 0,
              vel: 0,
              hx: 0, hy: 0,
            });
          }
          x += stepX * rand(0.8, 1.15);
        }
        if (!dry) out.push(row);
        y += r * 0.42 * k;
      }
      return dry ? count : out;
    }
  }

  function headPos(f) {
    const L = f.lean;
    f.hx = f.bx + L * f.stemLen * 0.95;
    f.hy = f.by - f.stemLen * (1 - Math.min(0.6, L * L * 0.35));
  }

  function drawStems(g, row) {
    if (row.depth <= 0.12) return;
    const fl = row.flowers;
    const st = theme.stem;
    const c = lerp(st.lo, st.hi, Math.min(1, row.depth));
    g.strokeStyle = `rgb(${Math.round(c * st.mul[0])},${Math.round(c * st.mul[1])},${Math.round(c * st.mul[2])})`;
    g.lineWidth = row.lw;
    g.beginPath();
    for (let i = 0; i < fl.length; i++) {
      const f = fl[i];
      g.moveTo(f.bx, f.by);
      g.quadraticCurveTo(f.bx, f.by - f.stemLen * 0.55, f.hx, f.hy);
    }
    g.stroke();
  }

  function drawHeads(g, row) {
    const fl = row.flowers;
    for (let i = 0; i < fl.length; i++) {
      const f = fl[i];
      const dispR = f.r;
      const lod = dispR > SPRITE_R * 0.55 ? 0 : dispR > SPRITE_R * 0.2 ? 1 : 2;
      const L = sprites[f.si].lods[lod];
      const sc = dispR / (SPRITE_R * LODS[lod]);
      const ang = f.spin + f.lean * 0.5;
      const cs = Math.cos(ang) * sc, sn = Math.sin(ang) * sc;
      const ty = f.tilt + Math.abs(f.lean) * 0.12;
      g.setTransform(cs, sn * ty, -sn, cs * ty, f.hx, f.hy);
      g.drawImage(L.img, L.sx, L.sy, L.w, L.h, -L.w / 2, -L.h / 2, L.w, L.h);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  function buildParticles() {
    const area = (W * H) / (1280 * 800);
    pollen = [];
    const np = Math.round(clamp(220 * area, 90, 380));
    for (let i = 0; i < np; i++) {
      pollen.push({
        x: rand(0, W), y: rand(horizon * 0.4, H),
        z: rand(0.3, 1), tw: rand(0, Math.PI * 2),
      });
    }
    petals = [];
    const nf = Math.round(clamp(70 * area, 30, 120));
    for (let i = 0; i < nf; i++) petals.push(newPetal(true));
  }

  function newPetal(anywhere) {
    return {
      x: anywhere ? rand(0, W) : rand(-60, -10),
      y: rand(horizon, H),
      vy: rand(-0.4, 0.4),
      rot: rand(0, Math.PI * 2),
      rotV: rand(-0.12, 0.12),
      flip: rand(0, Math.PI * 2),
      s: rand(0.6, 1.6),
      pi: (Math.random() * 64) | 0,
    };
  }

  // ---------- wind ----------
  function windAt(x, y, time) {
    // steady lean + travelling gust bands + slow noise turbulence
    const gustBand = Math.sin(x * 0.0055 + y * 0.0032 - time * 1.9);
    const gust2 = Math.sin(x * 0.0021 - y * 0.0047 - time * 0.95 + 1.7);
    const n = p.noise(x * 0.0016 - time * 0.35, y * 0.0024, time * 0.08) - 0.5;
    return 0.16 + gustBand * 0.17 + gust2 * 0.1 + n * 0.55;
  }

  // ---------- themes ----------
  function zoneOf(uu) {
    return ZONES.findIndex((z) => uu < z.until);
  }

  function setTheme(i, animate = true) {
    if (animate && i === themeIdx) return;
    if (animate && ctx) {
      const snap = makeCanvas(W, H);
      snap.getContext('2d').drawImage(p.canvas, 0, 0);
      fade = { img: snap, a: 1 };
    }
    themeIdx = i;
    theme = THEMES[i];
    useThemeSprites(theme);
    if (rows.length) buildBackground();
    document.documentElement.style.setProperty('--ui-bg', theme.ui);
    try { history.replaceState(null, '', '#' + theme.id); } catch (e) { /* file:// */ }
  }

  // follow the sun into a new stretch of the arc
  function syncZone() {
    const z = zoneOf(u);
    if (z === zoneIdx) return;
    zoneIdx = z;
    setTheme(THEMES.findIndex((th) => th.id === ZONES[z].id));
    showLabel(ZONES[z].label);
  }

  // ---------- the sun as a dial ----------
  // The sun travels a wide ellipse over the sky: centre (W/2, horizon).
  let sunHover = 0, hoverTarget = 0;
  const sunRadius = () => clamp(Math.min(W, H) * 0.032, 13, 30);
  const arcRX = () => W * 0.42;
  const arcRY = () => horizon * 0.8;

  function sunPos(uu) {
    const a = angOf(uu) * Math.PI / 180;
    return [W * 0.5 + arcRX() * Math.cos(a), horizon - Math.sin(a) * arcRY()];
  }

  // where to grab: the disc, or the ember once it has set
  function handlePos() {
    const [sx, sy] = sunPos(u);
    return [sx, Math.min(sy, horizon - 2)];
  }

  function hitsSun(x, y) {
    const [hx, hy] = handlePos();
    const reach = sunRadius() * 1.6 + 16 * scaleF;
    return (x - hx) ** 2 + (y - hy) ** 2 < reach * reach;
  }

  function uFromPoint(x, y) {
    const dx = (x - W * 0.5) / arcRX();
    const dy = (horizon - y) / arcRY();
    let deg = Math.atan2(dy, dx) * 180 / Math.PI;
    // below-left snaps to dawn, below-right to deepest night
    if (deg < ARC_MIN) deg = deg < (ARC_MIN - 180) / 2 ? 180 : ARC_MIN;
    return clamp(uOf(deg), 0, 1);
  }

  function initSunDrag() {
    const cv = p.canvas;
    const toCanvas = (ev) => [ev.clientX * scaleF, ev.clientY * scaleF];
    cv.addEventListener('pointerdown', (ev) => {
      const [x, y] = toCanvas(ev);
      if (!hitsSun(x, y)) return;
      dragging = true;
      grabOffset = (() => { const [hx, hy] = handlePos(); return [hx - x, hy - y]; })();
      cv.setPointerCapture(ev.pointerId);
      document.body.classList.add('grabbing');
      pointer.vx = pointer.vy = 0;
      hideHint();
      ev.preventDefault();
    });
    cv.addEventListener('pointermove', (ev) => {
      const [x, y] = toCanvas(ev);
      if (dragging) {
        uTarget = uFromPoint(x + grabOffset[0], y + grabOffset[1]);
      } else if (ev.pointerType === 'mouse') {
        hoverTarget = hitsSun(x, y) ? 1 : 0;
        document.body.classList.toggle('over-sun', hoverTarget === 1);
      }
    });
    const end = (ev) => {
      if (!dragging) return;
      dragging = false;
      document.body.classList.remove('grabbing');
      try { cv.releasePointerCapture(ev.pointerId); } catch (e) { /* not captured */ }
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);

    // keyboard: a visually hidden slider mirrors the sun
    sliderEl = document.getElementById('sun-slider');
    if (sliderEl) {
      sliderEl.addEventListener('keydown', (e) => {
        const step = e.shiftKey ? 0.1 : 0.025;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') uTarget = clamp(uTarget + step, 0, 1);
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') uTarget = clamp(uTarget - step, 0, 1);
        else if (e.key === 'Home') uTarget = 0;
        else if (e.key === 'End') uTarget = 1;
        else return;
        e.preventDefault();
        e.stopPropagation();
      });
    }
  }
  let grabOffset = [0, 0];
  let sliderEl = null;

  let labelTimer;
  function showLabel(text) {
    const el = document.getElementById('sky-label');
    if (!el) return;
    el.textContent = text;
    el.classList.add('on');
    clearTimeout(labelTimer);
    labelTimer = setTimeout(() => el.classList.remove('on'), 1800);
  }

  function hideHint() {
    if (hintEl) hintEl.classList.add('gone');
  }

  let lastAriaU = -1;
  function updateAria() {
    if (!sliderEl || Math.abs(u - lastAriaU) < 0.005) return;
    lastAriaU = u;
    sliderEl.setAttribute('aria-valuenow', Math.round(u * 100));
    sliderEl.setAttribute('aria-valuetext', ZONES[zoneOf(u)].label);
  }

  function wakeUI() {
    document.body.classList.remove('idle');
    clearTimeout(uiTimer);
    uiTimer = setTimeout(() => { if (!dragging) document.body.classList.add('idle'); }, 4000);
  }

  // ---------- p5 lifecycle ----------
  function computeSize() {
    const vw = window.innerWidth, vh = window.innerHeight;
    scaleF = Math.min(1, Math.sqrt(MAX_PIXELS / (vw * vh)));
    W = Math.round(vw * scaleF);
    H = Math.round(vh * scaleF);
    horizon = Math.round(H * (W < H ? 0.3 : 0.34));
    baseR = clamp(Math.min(W, H) * 0.058, 24, 62) * (W < 600 ? 1.15 : 1);
  }

  function rebuild() {
    buildStars();
    buildField();
    buildBackground();
    buildParticles();
  }

  p.setup = () => {
    p.pixelDensity(1);
    computeSize();
    p.createCanvas(W, H);
    ctx = p.drawingContext;
    p.noiseDetail(2, 0.5);
    const fromHash = ZONES.findIndex((z) => '#' + z.id === location.hash);
    zoneIdx = fromHash >= 0 ? fromHash : 2;
    u = uTarget = ZONES[zoneIdx].home;
    setTheme(THEMES.findIndex((th) => th.id === ZONES[zoneIdx].id), false);
    rebuild();
    initSunDrag();
    p.frameRate(60);
    hintEl = document.getElementById('hint');
    hintTimer = setTimeout(() => hintEl && hintEl.classList.add('gone'), 6000);
    wakeUI();
    window.__bloom = {
      p,
      setSun: (v) => { uTarget = clamp(v, 0, 1); },
      sun: () => u,
      sunScreen: () => handlePos().map((v) => v / scaleF),
      themes: ZONES.map((z) => z.id),
      stats: () => ({ W, H, theme: theme.id, flowers: rows.reduce((a, r) => a + r.flowers.length, 0), rows: rows.length, fps: p.frameRate() }),
    };
  };

  let resizeTimer;
  p.windowResized = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      computeSize();
      p.resizeCanvas(W, H);
      ctx = p.drawingContext;
      fade = null;
      rebuild();
    }, 120);
  };

  p.keyPressed = () => {
    if (document.activeElement === sliderEl) return;
    const n = parseInt(p.key, 10);
    if (n >= 1 && n <= ZONES.length) uTarget = ZONES[n - 1].home;
    else if (p.keyCode === p.RIGHT_ARROW) uTarget = clamp(uTarget + 0.05, 0, 1);
    else if (p.keyCode === p.LEFT_ARROW) uTarget = clamp(uTarget - 0.05, 0, 1);
    wakeUI();
  };

  function setPointer(px, py) {
    if (dragging) return;
    const x = px * scaleF, y = py * scaleF;
    const now = performance.now();
    if (pointer.active) {
      const dt = Math.max(8, now - pointer.last);
      pointer.vx = lerp(pointer.vx, ((x - pointer.x) / dt) * 16, 0.5);
      pointer.vy = lerp(pointer.vy, ((y - pointer.y) / dt) * 16, 0.5);
    }
    pointer.x = x; pointer.y = y; pointer.last = now; pointer.active = true;
    wakeUI();
    if (hintEl && !hintEl.classList.contains('gone')) {
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => hintEl.classList.add('gone'), 1500);
    }
  }
  p.mouseMoved = () => { setPointer(p.mouseX / scaleF, p.mouseY / scaleF); };
  p.mouseDragged = p.mouseMoved;
  p.touchMoved = () => {
    if (p.touches.length) setPointer(p.touches[0].x / scaleF, p.touches[0].y / scaleF);
    return false;
  };
  p.touchStarted = () => {
    if (p.touches.length) {
      pointer.active = false;
      setPointer(p.touches[0].x / scaleF, p.touches[0].y / scaleF);
    }
  };

  p.draw = () => {
    const dt = Math.min(p.deltaTime / 1000, 1 / 20);
    t += dt * motion;
    const k = dt * 60;   // frame-rate independence factor
    const km = k * motion;   // k, slowed for motion that runs on its own

    // pointer gust decays when idle
    pointer.vx *= Math.pow(0.9, k);
    pointer.vy *= Math.pow(0.9, k);
    const pSpeed = Math.min(40, Math.hypot(pointer.vx, pointer.vy));
    const gustR = baseR * 4.5;
    const gustR2 = gustR * gustR;
    const damp = Math.pow(0.86, k);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    // ease the sun toward where it was dragged / sent
    u += (uTarget - u) * Math.min(1, dt * (dragging ? 14 : 4));
    if (Math.abs(uTarget - u) < 0.0004) u = uTarget;
    syncZone();
    sunHover += (hoverTarget - sunHover) * Math.min(1, dt * 10);
    updateAria();
    drawSky(ctx);
    ctx.drawImage(fieldBg, 0, 0);
    ctx.lineCap = 'round';

    for (let ri = 0; ri < rows.length; ri++) {
      const row = rows[ri];
      const fl = row.flowers;

      // physics: spring each flower toward the wind
      for (let i = 0; i < fl.length; i++) {
        const f = fl[i];
        let target = windAt(f.bx, f.by, t) * f.flex + Math.sin(t * 2.6 + f.phase) * 0.045;
        if (pSpeed > 0.3) {
          const dx = f.bx - pointer.x, dy = (f.by - f.stemLen * 0.6) - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < gustR2) {
            const fall = 1 - d2 / gustR2;
            target += clamp(pointer.vx * 0.04 + (dx / gustR) * pSpeed * 0.03, -1.1, 1.1) * fall;
          }
        }
        f.vel += (target - f.lean) * 0.06 * k;
        f.vel *= damp;
        f.lean += f.vel * k;
        headPos(f);
        f.spin += (f.spinV + f.lean * 0.15) * dt * motion;
      }

      drawStems(ctx, row);
      drawHeads(ctx, row);
    }

    drawEmber(ctx);

    // flying petals
    for (let i = 0; i < petals.length; i++) {
      const pt = petals[i];
      const w = windAt(pt.x, pt.y, t);
      pt.x += (1.2 + w * 6 + pointer.vx * 0.05) * pt.s * km;
      pt.y += (pt.vy + Math.sin(t * 1.3 + pt.flip) * 0.6) * km;
      pt.rot += pt.rotV * km;
      pt.flip += 0.08 * km;
      if (pt.x > W + 40 || pt.y < horizon - 60 || pt.y > H + 40) Object.assign(pt, newPetal(false));
      const fx = Math.cos(pt.flip) * pt.s, c = Math.cos(pt.rot), s = Math.sin(pt.rot);
      ctx.setTransform(c * fx, s * fx, -s * pt.s, c * pt.s, pt.x, pt.y);
      ctx.drawImage(petalSprites[pt.pi % petalSprites.length], -14, -14);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // glowing pollen / fireflies, additive
    ctx.globalCompositeOperation = 'lighter';
    const firefly = theme.id === 'ocean';
    for (let i = 0; i < pollen.length; i++) {
      const q = pollen[i];
      const w = windAt(q.x, q.y, t);
      q.x += (0.4 + w * 2.2) * q.z * km + pointer.vx * 0.02 * q.z;
      q.y += (Math.sin(t * 0.9 + q.tw) * 0.35 - 0.12) * q.z * km;
      if (q.x > W + 10) { q.x = -10; q.y = rand(horizon * 0.4, H); }
      if (q.x < -10) q.x = W + 10;
      if (q.y < horizon * 0.3) q.y = H;
      let tw = 0.55 + 0.45 * Math.sin(t * 3.2 + q.tw * 5);
      if (firefly) tw = Math.max(0, Math.sin(t * 1.6 + q.tw * 7)) ** 3;
      const r = (1.2 + q.z * 2.6) * (W < 600 ? 0.8 : 1) * (firefly ? 4.4 : 3.4);
      ctx.globalAlpha = tw;
      ctx.drawImage(pollenSprite, q.x - r, q.y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // crossfade from the previous theme
    if (fade) {
      fade.a -= dt / FADE_SECS;
      if (fade.a <= 0) fade = null;
      else {
        const e = fade.a * fade.a * (3 - 2 * fade.a);   // smoothstep
        ctx.globalAlpha = e;
        ctx.drawImage(fade.img, 0, 0);
        ctx.globalAlpha = 1;
      }
    }
  };
});
