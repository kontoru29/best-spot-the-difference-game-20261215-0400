// The four twin pictures, painted entirely with canvas paths: no image files,
// no fonts to load, nothing over the network. Each painter receives the same
// scene space (600x580) for both panels and an `alt(id)` probe that is true
// only on the right-hand twin, so a difference is one deliberate branch in
// the drawing code and everything else is bit-for-bit the same painting.
// Scatter (stars, cobbles, fruit) comes from a seeded generator that resets
// on every paint, which keeps the twins identical apart from the listed
// differences. Props are packed dense on purpose: a changed stripe or a
// missing jar hides among its neighbours instead of shouting.

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}
function circ(g, x, y, r) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
}
function ell(g, x, y, rx, ry) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}
function poly(g, pts) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
}
// Path only: every caller strokes with its own style via stroke() below.
// (Stroking here too would paint a first line in whatever style the previous
// prop left behind — on the right twin that leaked a gold bar into the
// market stall counter, an unlisted difference.)
function seg(g, x1, y1, x2, y2) {
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
}
function fill(g, color) {
  g.fillStyle = color;
  g.fill();
}
function stroke(g, color, width) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.stroke();
}

function skyGradient(g, top, mid, bottom, height) {
  const grad = g.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, top);
  grad.addColorStop(0.55, mid);
  grad.addColorStop(1, bottom);
  g.fillStyle = grad;
  g.fillRect(0, 0, 600, height);
}

function starField(g, seed, count, maxY, alpha = 0.9) {
  const rand = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const x = rand() * 600;
    const y = rand() * maxY;
    const r = 0.8 + rand() * 1.7;
    g.globalAlpha = alpha * (0.35 + rand() * 0.65);
    circ(g, x, y, r);
    fill(g, '#fff3cf');
  }
  g.globalAlpha = 1;
}

function sparkleStar(g, x, y, r, color = '#ffe9a8') {
  poly(g, [[x, y - r], [x + r * 0.28, y - r * 0.28], [x + r, y], [x + r * 0.28, y + r * 0.28],
    [x, y + r], [x - r * 0.28, y + r * 0.28], [x - r, y], [x - r * 0.28, y - r * 0.28]]);
  fill(g, color);
}

function crescentMoon(g, x, y, r, flipped) {
  circ(g, x, y, r);
  fill(g, '#ffeec2');
  circ(g, x + (flipped ? -r * 0.45 : r * 0.45), y - r * 0.18, r * 0.86);
  fill(g, '#2c2154');
  circ(g, x - r * 0.35, y + r * 0.3, r * 0.12);
  fill(g, '#f2d894');
}

function cloudPuff(g, x, y, s, color) {
  g.globalAlpha = 0.85;
  ell(g, x, y, 46 * s, 15 * s); fill(g, color);
  ell(g, x - 30 * s, y + 5 * s, 30 * s, 11 * s); fill(g, color);
  ell(g, x + 32 * s, y + 5 * s, 32 * s, 12 * s); fill(g, color);
  ell(g, x + 4 * s, y - 9 * s, 28 * s, 13 * s); fill(g, color);
  g.globalAlpha = 1;
}

function lanternGlow(g, x, y, r, color, t) {
  const flicker = 0.85 + 0.15 * Math.sin(t * 3.1 + x * 0.7 + y);
  const grad = g.createRadialGradient(x, y, 2, x, y, r * flicker);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(255,180,80,0)');
  g.globalAlpha = 0.55;
  g.fillStyle = grad;
  circ(g, x, y, r * flicker);
  g.fill();
  g.globalAlpha = 1;
}

// A paper lantern: ribbed oval with caps, hanging from a short string.
function paperLantern(g, x, y, r, color, t, lit = true) {
  if (lit) lanternGlow(g, x, y, r * 2.6, 'rgba(255,190,90,0.8)', t);
  seg(g, x, y - r - 12, x, y - r + 2); stroke(g, 'rgba(20,12,36,0.8)', 2);
  ell(g, x, y, r * 0.82, r);
  fill(g, lit ? color : '#5a5170');
  g.save();
  ell(g, x, y, r * 0.82, r);
  g.clip();
  g.globalAlpha = 0.25;
  for (const f of [-0.5, -0.25, 0, 0.25, 0.5]) {
    ell(g, x + f * r, y, r * 0.3, r);
    stroke(g, '#3a2440', 1.6);
  }
  g.globalAlpha = 1;
  ell(g, x - r * 0.3, y - r * 0.35, r * 0.22, r * 0.4);
  fill(g, lit ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.08)');
  g.restore();
  rr(g, x - r * 0.34, y - r - 4, r * 0.68, 6, 2); fill(g, '#3a2440');
  rr(g, x - r * 0.34, y + r - 2, r * 0.68, 6, 2); fill(g, '#3a2440');
  seg(g, x, y + r + 4, x, y + r + 13); stroke(g, 'rgba(20,12,36,0.8)', 2);
  circ(g, x, y + r + 16, 3); fill(g, lit ? '#ffd166' : '#5a5170');
}

function litWindow(g, x, y, w, h, lit, frame = '#2e2148') {
  rr(g, x - 3, y - 3, w + 6, h + 6, 3); fill(g, frame);
  rr(g, x, y, w, h, 2); fill(g, lit ? '#ffd166' : '#241a3d');
  if (lit) {
    g.globalAlpha = 0.5;
    rr(g, x, y, w, h * 0.45, 2); fill(g, '#ffe9a8');
    g.globalAlpha = 1;
  }
  seg(g, x + w / 2, y, x + w / 2, y + h);
  stroke(g, frame, 2.4);
  seg(g, x, y + h / 2, x + w, y + h / 2);
  stroke(g, frame, 2.4);
}

function woodenCrate(g, x, y, s, tone = '#8a5a34') {
  rr(g, x, y, s, s, 3); fill(g, tone);
  rr(g, x, y, s, s, 3); stroke(g, '#5d3a1f', 3);
  seg(g, x, y, x + s, y + s); stroke(g, 'rgba(93,58,31,0.7)', 3);
  seg(g, x + s, y, x, y + s); stroke(g, 'rgba(93,58,31,0.7)', 3);
  rr(g, x + 4, y + 4, s - 8, 7, 2); fill(g, 'rgba(255,220,170,0.25)');
}

function barrel(g, x, y, w, h, tone = '#7c4f2a') {
  poly(g, [[x + 4, y], [x + w - 4, y], [x + w, y + h * 0.5], [x + w - 4, y + h],
    [x + 4, y + h], [x, y + h * 0.5]]);
  fill(g, tone);
  for (const f of [0.18, 0.5, 0.82]) {
    seg(g, x + 1, y + h * f, x + w - 1, y + h * f);
    stroke(g, '#4a2e16', 4);
  }
  ell(g, x + w / 2, y + 2, w / 2 - 4, 5); fill(g, '#96683c');
}

function sittingCat(g, x, y, s, coat = '#2c2140', scarf = null) {
  // Haunches, chest, head, ears, curled tail: a harbour cat silhouette.
  ell(g, x, y, 20 * s, 15 * s); fill(g, coat);
  ell(g, x + 4 * s, y - 16 * s, 13 * s, 17 * s); fill(g, coat);
  circ(g, x + 7 * s, y - 36 * s, 11 * s); fill(g, coat);
  poly(g, [[x - 2 * s, y - 43 * s], [x + 1 * s, y - 54 * s], [x + 6 * s, y - 45 * s]]);
  fill(g, coat);
  poly(g, [[x + 10 * s, y - 45 * s], [x + 15 * s, y - 54 * s], [x + 17 * s, y - 42 * s]]);
  fill(g, coat);
  g.beginPath();
  g.arc(x - 14 * s, y + 4 * s, 13 * s, Math.PI * 0.9, Math.PI * 1.9);
  stroke(g, coat, 6 * s);
  circ(g, x + 11 * s, y - 37 * s, 1.8 * s); fill(g, '#ffd166');
  if (scarf) {
    rr(g, x - 3 * s, y - 27 * s, 21 * s, 7 * s, 3 * s); fill(g, scarf);
    poly(g, [[x + 12 * s, y - 21 * s], [x + 19 * s, y - 21 * s], [x + 16 * s, y - 8 * s]]);
    fill(g, scarf);
  }
}

function gull(g, x, y, s, color = '#e8e4f5') {
  g.beginPath();
  g.arc(x - 9 * s, y, 9 * s, Math.PI * 1.15, Math.PI * 1.95);
  stroke(g, color, 2.6 * s);
  g.beginPath();
  g.arc(x + 9 * s, y, 9 * s, Math.PI * 1.05, Math.PI * 1.85);
  stroke(g, color, 2.6 * s);
}

function roofHouse(g, x, y, w, h, wall, roof) {
  rr(g, x, y, w, h, 2); fill(g, wall);
  poly(g, [[x - 7, y + 4], [x + w / 2, y - h * 0.42], [x + w + 7, y + 4]]);
  fill(g, roof);
  seg(g, x - 7, y + 4, x + w + 7, y + 4);
  stroke(g, 'rgba(0,0,0,0.25)', 3);
}

function smokePuffs(g, x, y, count, t) {
  for (let i = 0; i < count; i++) {
    const drift = Math.sin(t * 0.8 + i * 1.7) * 3;
    g.globalAlpha = 0.5 - i * 0.1;
    circ(g, x + drift + i * 7, y - i * 17, 8 + i * 4);
    fill(g, '#cfc8e8');
  }
  g.globalAlpha = 1;
}

function stringOfLanterns(g, x1, y1, x2, y2, sag, spots, t) {
  // spots: [{f: 0..1 along the string, color, r, lit}] — the wire sags as a
  // parabola and each lantern hangs from its point on the wire.
  g.beginPath();
  for (let i = 0; i <= 24; i++) {
    const f = i / 24;
    const x = x1 + (x2 - x1) * f;
    const y = y1 + (y2 - y1) * f + sag * 4 * f * (1 - f);
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  stroke(g, 'rgba(20,12,36,0.8)', 2.2);
  for (const s of spots) {
    const x = x1 + (x2 - x1) * s.f;
    const y = y1 + (y2 - y1) * s.f + sag * 4 * s.f * (1 - s.f);
    paperLantern(g, x, y + 16 + (s.r || 15), s.r || 15, s.color, t, s.lit !== false);
  }
}

// ---------------------------------------------------------------- Lantern Row
function paintLanternRow(g, alt, t) {
  skyGradient(g, '#1d1440', '#3b2766', '#7a4a72', 400);
  starField(g, 11, 90, 290);
  sparkleStar(g, 96, 60, 7);
  sparkleStar(g, 352, 40, 6);
  crescentMoon(g, 505, 78, 34, alt('moon'));
  cloudPuff(g, 128, 74, 1, '#4a3577');
  cloudPuff(g, 318, 46, 0.8, '#43306e');
  cloudPuff(g, 438, 128, 0.7, '#4a3577');
  gull(g, 210, 108, 1);
  gull(g, 252, 88, 0.75);
  gull(g, 408, 66, 0.85);

  // Far hills, then the rooftop row with its patchwork of lit windows.
  poly(g, [[0, 330], [90, 282], [190, 318], [300, 276], [420, 320], [520, 288], [600, 322], [600, 400], [0, 400]]);
  fill(g, '#2c1e52');
  const houses = [
    { x: -8, y: 300, w: 92, h: 104, wall: '#4b3266', roof: '#2e2148' },
    { x: 88, y: 282, w: 104, h: 122, wall: '#5d3a5e', roof: '#33234f' },
    { x: 196, y: 306, w: 88, h: 98, wall: '#463064', roof: '#2a1d44' },
    { x: 288, y: 276, w: 110, h: 128, wall: '#64406a', roof: '#372757' },
    { x: 402, y: 300, w: 92, h: 104, wall: '#4e3468', roof: '#2e2148' },
    { x: 498, y: 286, w: 110, h: 118, wall: '#573a62', roof: '#33234f' },
  ];
  const rand = mulberry32(23);
  for (const hse of houses) {
    roofHouse(g, hse.x, hse.y, hse.w, hse.h, hse.wall, hse.roof);
    rr(g, hse.x + hse.w - 26, hse.y - hse.h * 0.42 - 12, 13, 30, 2);
    fill(g, '#3a2a55');
    smokePuffs(g, hse.x + hse.w - 19, hse.y - hse.h * 0.42 - 18, 2, t);
    for (let wy = hse.y + 16; wy < hse.y + hse.h - 24; wy += 34) {
      for (let wx = hse.x + 14; wx < hse.x + hse.w - 20; wx += 32) {
        litWindow(g, wx, wy, 16, 22, rand() > 0.32);
      }
    }
  }
  // The one window that goes dark on the right twin (drawn over the grid).
  litWindow(g, 196 + 14, 306 + 16, 16, 22, !alt('window'));

  // Two strings of paper lanterns sagging across the harbour sky. The middle
  // lantern of the lower string changes colour on the right twin.
  stringOfLanterns(g, -10, 138, 610, 118, 42, [
    { f: 0.08, color: '#ffd166' }, { f: 0.24, color: '#ff8fa3' },
    { f: 0.4, color: '#7fe0c3' }, { f: 0.56, color: '#ffb35c' },
    { f: 0.72, color: '#ff8fa3' }, { f: 0.88, color: '#ffd166' },
  ], t);
  stringOfLanterns(g, -10, 196, 610, 210, 34, [
    { f: 0.1, color: '#7fe0c3', r: 17 }, { f: 0.28, color: '#ffd166', r: 17 },
    { f: 0.5, color: alt('lantern') ? '#2ec4b6' : '#ff6b5e', r: 19 },
    { f: 0.72, color: '#ff8fa3', r: 17 }, { f: 0.9, color: '#ffb35c', r: 17 },
  ], t);

  // Harbour water with lantern reflections.
  const water = g.createLinearGradient(0, 400, 0, 580);
  water.addColorStop(0, '#33245e');
  water.addColorStop(1, '#1d1440');
  g.fillStyle = water;
  g.fillRect(0, 400, 600, 180);
  const wrand = mulberry32(37);
  for (let i = 0; i < 70; i++) {
    const x = wrand() * 600;
    const y = 408 + wrand() * 104;
    const w = 8 + wrand() * 30;
    g.globalAlpha = 0.1 + wrand() * 0.3;
    rr(g, x + Math.sin(t * 1.4 + y) * 3, y, w, 3, 2);
    fill(g, wrand() > 0.5 ? '#ffd166' : '#9d8fe8');
  }
  g.globalAlpha = 1;
  for (const lx of [52, 168, 300, 436, 548]) {
    g.globalAlpha = 0.16;
    poly(g, [[lx - 7, 404], [lx + 7, 404], [lx + 15, 512], [lx - 15, 512]]);
    fill(g, '#ffb35c');
    g.globalAlpha = 1;
  }

  // The big fishing boat, sail striped; the stripe changes colour.
  seg(g, 152, 452, 152, 322); stroke(g, '#4a2e16', 5);
  poly(g, [[158, 330], [158, 442], [226, 442]]);
  fill(g, '#f5e6c8');
  g.save();
  poly(g, [[158, 330], [158, 442], [226, 442]]);
  g.clip();
  rr(g, 150, 381, 90, 16, 0);
  fill(g, alt('sail') ? '#46618c' : '#e4572e');
  rr(g, 150, 416, 90, 12, 0);
  fill(g, '#c9a86a');
  g.restore();
  poly(g, [[146, 344], [146, 442], [96, 442]]);
  fill(g, '#e8d5ae');
  poly(g, [[152, 322], [178, 330], [152, 340]]);
  fill(g, '#ff6b5e');
  poly(g, [[78, 442], [240, 442], [218, 478], [104, 478]]);
  fill(g, '#6e4525');
  seg(g, 78, 442, 240, 442); stroke(g, '#4a2e16', 5);
  for (const px of [116, 152, 188]) { circ(g, px, 460, 6); fill(g, '#ffd166'); }
  paperLantern(g, 152, 300, 11, '#ffd166', t);

  // The small boat to the right, its own lantern and crates aboard.
  seg(g, 452, 470, 452, 382); stroke(g, '#4a2e16', 4);
  poly(g, [[457, 390], [457, 462], [508, 462]]);
  fill(g, '#efe0bd');
  poly(g, [[447, 402], [447, 462], [408, 462]]);
  fill(g, '#e0cda2');
  poly(g, [[392, 462], [524, 462], [504, 490], [412, 490]]);
  fill(g, '#5d3a5e');
  seg(g, 392, 462, 524, 462); stroke(g, '#3a2440', 4);
  paperLantern(g, 452, 366, 10, '#ff8fa3', t);
  woodenCrate(g, 470, 438, 24, '#7c4f2a');

  // Buoys bobbing between the boats.
  for (const [bx, by, tone] of [[320, 486, '#e4572e'], [556, 512, '#2ec4b6'], [44, 500, '#ffd166']]) {
    const bob = Math.sin(t * 1.6 + bx) * 2.5;
    poly(g, [[bx - 13, by + bob], [bx + 13, by + bob], [bx + 8, by + 20 + bob], [bx - 8, by + 20 + bob]]);
    fill(g, tone);
    rr(g, bx - 11, by + 6 + bob, 22, 6, 2); fill(g, '#fff6e3');
    circ(g, bx, by - 5 + bob, 4); fill(g, '#fff6e3');
    ell(g, bx, by + 24 + bob, 20, 4); fill(g, 'rgba(157,143,232,0.35)');
  }

  // Dock planks in the foreground, posts, crates, barrels, rope, the cat.
  g.fillStyle = '#4a3049';
  g.fillRect(0, 518, 600, 62);
  for (let x = 0; x < 600; x += 46) {
    seg(g, x, 518, x - 10, 580); stroke(g, 'rgba(0,0,0,0.3)', 3);
  }
  seg(g, 0, 518, 600, 518); stroke(g, '#2e1c33', 5);
  for (const px of [36, 300, 564]) {
    rr(g, px - 5, 462, 10, 62, 3); fill(g, '#3a2440');
    paperLantern(g, px, 448, 14, '#ffb35c', t);
  }
  woodenCrate(g, 96, 528, 44);
  woodenCrate(g, 104, 488, 36, '#96683c');
  sittingCat(g, 122, 482, 0.95);
  barrel(g, 196, 522, 40, 56);
  barrel(g, 402, 526, 38, 52, '#6e4525');
  woodenCrate(g, 452, 534, 42);
  g.beginPath(); g.arc(338, 552, 17, 0, Math.PI * 2); stroke(g, '#c9a86a', 5);
  g.beginPath(); g.arc(338, 552, 9, 0, Math.PI * 2); stroke(g, '#a98a52', 4);
  ell(g, 250, 562, 15, 9); fill(g, '#5d7a8a');
  rr(g, 236, 544, 28, 20, 3); fill(g, '#6e8fa3');

  // The harbour signpost; its arrow points the other way on the right twin.
  rr(g, 80, 388, 9, 132, 3); fill(g, '#4a2e16');
  circ(g, 84, 384, 7); fill(g, '#ffd166');
  const dir = alt('sign') ? -1 : 1;
  poly(g, [[84, 392], [84 + dir * 46, 392], [84 + dir * 60, 406], [84 + dir * 46, 420], [84, 420]]);
  fill(g, '#8a5a34');
  poly(g, [[84, 392], [84 + dir * 46, 392], [84 + dir * 60, 406], [84 + dir * 46, 420], [84, 420]]);
  stroke(g, '#5d3a1f', 3);
  g.fillStyle = '#fff6e3';
  g.font = '700 10px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('LANTERN', 84 + dir * 22, 410);
  poly(g, [[84, 428], [30, 428], [18, 440], [30, 452], [84, 452]]);
  fill(g, '#6e4525');
  g.fillText('ROW', 54, 445);
  paperLantern(g, 84, 362, 12, '#7fe0c3', t);
}

// ------------------------------------------------------- The Keeper's Cottage
function paintCottage(g, alt, t) {
  g.fillStyle = '#5e3a4a';
  g.fillRect(0, 0, 600, 580);
  const rand = mulberry32(41);
  g.globalAlpha = 0.16;
  for (let y = 18; y < 470; y += 34) {
    for (let x = 18 + ((y / 34) % 2) * 17; x < 600; x += 34) {
      circ(g, x, y, 3.2); fill(g, '#ffd9a8');
    }
  }
  g.globalAlpha = 1;
  // Floorboards and the big braided rug.
  g.fillStyle = '#6e4525';
  g.fillRect(0, 472, 600, 108);
  for (let x = 0; x < 600; x += 52) { seg(g, x, 472, x - 14, 580); stroke(g, 'rgba(0,0,0,0.28)', 3); }
  seg(g, 0, 472, 600, 472); stroke(g, '#4a2e16', 5);
  for (const [rx, tone] of [[210, '#a63d40'], [176, '#c96f4a'], [142, '#e0a458'], [108, '#7a9e7e'], [74, '#c96f4a']]) {
    ell(g, 300, 534, rx, rx * 0.21); fill(g, tone);
  }

  // Window with the night outside, curtains, and the sill plant whose
  // leaves thin out on the right twin.
  rr(g, 52, 52, 168, 206, 8); fill(g, '#3a2440');
  skyGradient(g, '#1d1440', '#2c2154', '#43306e', 258);
  g.save();
  rr(g, 62, 62, 148, 186, 5); g.clip();
  starField(g, 53, 40, 240, 0.8);
  crescentMoon(g, 168, 104, 21, false);
  poly(g, [[62, 248], [110, 206], [158, 232], [210, 200], [210, 248]]);
  fill(g, '#241a45');
  g.restore();
  seg(g, 136, 62, 136, 248); stroke(g, '#3a2440', 7);
  seg(g, 62, 155, 210, 155); stroke(g, '#3a2440', 7);
  for (const sideX of [52, 196]) {
    poly(g, [[sideX, 48], [sideX + 26, 48], [sideX + 20, 196], [sideX + 30, 262], [sideX + 2, 262], [sideX + 8, 150]]);
    fill(g, '#a63d40');
    for (let i = 0; i < 5; i++) {
      seg(g, sideX + 6 + i * 5, 60, sideX + 8 + i * 4, 250);
      stroke(g, 'rgba(0,0,0,0.22)', 2.4);
    }
    rr(g, sideX + 2, 196, 26, 9, 4); fill(g, '#ffd166');
  }
  seg(g, 40, 44, 232, 44); stroke(g, '#c9a86a', 6);
  circ(g, 38, 44, 7); fill(g, '#c9a86a');
  circ(g, 234, 44, 7); fill(g, '#c9a86a');
  rr(g, 44, 256, 184, 12, 3); fill(g, '#4a2e16');
  // Sill plant: pot plus a fan of leaves.
  poly(g, [[84, 232], [112, 232], [107, 258], [89, 258]]);
  fill(g, '#c96f4a');
  const leaves = alt('plant') ? 3 : 6;
  for (let i = 0; i < leaves; i++) {
    const ang = -Math.PI / 2 + (i - (leaves - 1) / 2) * 0.42;
    const lx = 98 + Math.cos(ang) * 30;
    const ly = 232 + Math.sin(ang) * 30;
    ell(g, lx, ly, 7, 13);
    g.save();
    g.translate(lx, ly); g.rotate(ang + Math.PI / 2); g.translate(-lx, -ly);
    ell(g, lx, ly, 7, 13); fill(g, i % 2 ? '#5e8c5a' : '#7a9e7e');
    g.restore();
  }
  paperLantern(g, 186, 238, 11, '#ffd166', t);

  // Shelves of jars and books; one book changes colour, one jar vanishes.
  for (const shelfY of [168, 238]) {
    rr(g, 248, shelfY, 138, 10, 3); fill(g, '#4a2e16');
    poly(g, [[256, shelfY + 10], [268, shelfY + 10], [256, shelfY + 26]]); fill(g, '#3a2440');
    poly(g, [[378, shelfY + 10], [366, shelfY + 10], [378, shelfY + 26]]); fill(g, '#3a2440');
  }
  const bookTones = ['#a63d40', '#2e6e6a', '#e0a458', '#5d4a8a', '#7a9e7e', '#c96f4a', '#46618c', '#a63d40'];
  bookTones.forEach((tone, i) => {
    const bx = 256 + i * 15;
    const bh = 44 + ((i * 7) % 12);
    rr(g, bx, 168 - bh, 13, bh, 2);
    fill(g, i === 3 && alt('book') ? '#2ec4b6' : tone);
    rr(g, bx + 2, 168 - bh + 6, 9, 4, 1); fill(g, 'rgba(255,246,227,0.7)');
  });
  for (const [jx, tone, hgt] of [[262, '#e0a458', 40], [292, '#a63d40', 34], [322, '#7a9e7e', 44]]) {
    rr(g, jx, 238 - hgt, 24, hgt, 5); fill(g, 'rgba(232,228,245,0.28)');
    rr(g, jx + 2, 238 - hgt * 0.62, 20, hgt * 0.6, 4); fill(g, tone);
    rr(g, jx + 3, 238 - hgt - 6, 18, 8, 2); fill(g, '#c9a86a');
  }
  if (!alt('jar')) {
    rr(g, 352, 196, 24, 42, 5); fill(g, 'rgba(232,228,245,0.28)');
    rr(g, 354, 212, 20, 24, 4); fill(g, '#5d4a8a');
    rr(g, 355, 190, 18, 8, 2); fill(g, '#c9a86a');
  } else {
    ell(g, 364, 236, 15, 3); fill(g, 'rgba(0,0,0,0.25)');
  }
  // Hanging herb bundles beside the shelves.
  for (const hx of [404, 428]) {
    seg(g, hx, 60, hx, 92); stroke(g, '#c9a86a', 2.4);
    for (let i = 0; i < 5; i++) {
      ell(g, hx - 8 + i * 4, 108 + (i % 2) * 8, 5, 15);
      fill(g, i % 2 ? '#5e8c5a' : '#7a9e7e');
    }
    rr(g, hx - 7, 90, 14, 7, 2); fill(g, '#a63d40');
  }

  // The framed picture over the mantel: its little boat sails the other way.
  rr(g, 424, 64, 116, 92, 5); fill(g, '#c9a86a');
  rr(g, 432, 72, 100, 76, 3); fill(g, '#8fb8c9');
  circ(g, 512, 90, 11); fill(g, '#ffeec2');
  poly(g, [[432, 148], [470, 118], [506, 136], [532, 122], [532, 148]]);
  fill(g, '#5d7a8a');
  const boatDir = alt('picture') ? -1 : 1;
  const bx = 482;
  poly(g, [[bx - 20, 132], [bx + 20, 132], [bx + 13, 142], [bx - 13, 142]]);
  fill(g, '#6e4525');
  seg(g, bx, 132, bx, 102); stroke(g, '#4a2e16', 3);
  poly(g, [[bx, 104], [bx, 130], [bx + boatDir * 19, 130]]);
  fill(g, '#fff6e3');
  poly(g, [[bx, 110], [bx, 130], [bx - boatDir * 13, 130]]);
  fill(g, '#e4572e');

  // Fireplace: brick, mantel clock (its hands jump), fire, logs, kettle.
  rr(g, 404, 300, 168, 196, 6); fill(g, '#8a4a42');
  for (let y = 312; y < 490; y += 22) {
    seg(g, 404, y, 572, y); stroke(g, 'rgba(0,0,0,0.2)', 2.4);
    for (let x = 404 + ((y / 22) % 2) * 24; x < 572; x += 48) {
      seg(g, x, y, x, y + 22); stroke(g, 'rgba(0,0,0,0.2)', 2.4);
    }
  }
  rr(g, 392, 288, 192, 16, 4); fill(g, '#4a2e16');
  poly(g, [[440, 496], [440, 392], [488, 356], [536, 392], [536, 496]]);
  fill(g, '#2a1626');
  lanternGlow(g, 488, 446, 92, 'rgba(255,150,60,0.9)', t);
  for (let i = 0; i < 5; i++) {
    const fx = 462 + i * 14;
    const fh = 34 + Math.sin(t * 6 + i * 1.9) * 7 + (i % 2) * 12;
    poly(g, [[fx - 9, 472], [fx, 472 - fh], [fx + 9, 472]]);
    fill(g, i % 2 ? '#ff9e45' : '#ffc94d');
    poly(g, [[fx - 4.5, 472], [fx, 472 - fh * 0.6], [fx + 4.5, 472]]);
    fill(g, '#fff3cf');
  }
  // Logs in front of the flame bases so their count can actually be read.
  const logCount = alt('logs') ? 2 : 3;
  for (let i = 0; i < logCount; i++) {
    rr(g, 450 + i * 7, 476 - i * 12, 76 - i * 11, 13, 6);
    fill(g, i % 2 ? '#5d3a1f' : '#7c4f2a');
    circ(g, 526 - i * 4, 482 - i * 12, 6); fill(g, '#e0c08a');
    circ(g, 526 - i * 4, 482 - i * 12, 2.6); fill(g, '#a98a52');
  }
  // Mantel clock.
  rr(g, 456, 232, 52, 58, 8); fill(g, '#4a2e16');
  circ(g, 482, 258, 21); fill(g, '#fff6e3');
  circ(g, 482, 258, 21); stroke(g, '#c9a86a', 3.4);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    circ(g, 482 + Math.sin(a) * 16.5, 258 - Math.cos(a) * 16.5, 1.6);
    fill(g, '#3a2440');
  }
  const minuteAngle = alt('clock') ? (35 / 60) * Math.PI * 2 : 0;
  seg(g, 482, 258, 482 + Math.sin(3.65) * 11, 258 - Math.cos(3.65) * 11);
  stroke(g, '#3a2440', 3.6);
  seg(g, 482, 258, 482 + Math.sin(minuteAngle) * 16, 258 - Math.cos(minuteAngle) * 16);
  stroke(g, '#a63d40', 2.6);
  circ(g, 482, 258, 2.6); fill(g, '#3a2440');
  paperLantern(g, 424, 262, 12, '#ff8fa3', t);
  paperLantern(g, 544, 262, 12, '#7fe0c3', t);
  // Kettle and boots by the hearth, log basket.
  ell(g, 420, 478, 17, 14); fill(g, '#3a3f4a');
  poly(g, [[404, 472], [392, 460], [404, 458]]); fill(g, '#3a3f4a');
  g.beginPath(); g.arc(420, 466, 11, Math.PI, 0); stroke(g, '#3a3f4a', 3.4);
  for (const bx2 of [548, 568]) {
    rr(g, bx2, 452, 13, 34, 3); fill(g, '#4a2e16');
    poly(g, [[bx2, 486], [bx2 + 22, 486], [bx2 + 22, 496], [bx2, 496]]);
    fill(g, '#3a2440');
  }
  poly(g, [[330, 470], [386, 470], [378, 504], [338, 504]]);
  fill(g, '#8a5a34');
  for (let i = 0; i < 3; i++) {
    rr(g, 338 + i * 4, 452 - i * 4, 42, 11, 5);
    fill(g, '#6e4525');
    circ(g, 380 + i * 4, 457 - i * 4, 5); fill(g, '#c9a86a');
  }

  // Armchair with cushion, side lamp, sleeping cat on the rug.
  rr(g, 36, 336, 118, 128, 22); fill(g, '#46618c');
  rr(g, 52, 356, 86, 74, 16); fill(g, '#55739e');
  rr(g, 28, 420, 40, 66, 16); fill(g, '#3d5578');
  rr(g, 122, 420, 40, 66, 16); fill(g, '#3d5578');
  rr(g, 62, 428, 66, 42, 12); fill(g, '#5d7fae');
  rr(g, 74, 388, 42, 42, 9); fill(g, '#e0a458');
  poly(g, [[95, 396], [108, 409], [95, 422], [82, 409]]); fill(g, '#a63d40');
  rr(g, 44, 484, 12, 20, 3); fill(g, '#4a2e16');
  rr(g, 134, 484, 12, 20, 3); fill(g, '#4a2e16');
  seg(g, 186, 496, 186, 392); stroke(g, '#3a2440', 5);
  poly(g, [[162, 392], [210, 392], [198, 348], [174, 348]]);
  fill(g, '#ffd166');
  lanternGlow(g, 186, 380, 66, 'rgba(255,200,100,0.85)', t);
  ell(g, 300, 540, 34, 15); fill(g, '#2c2140');
  circ(g, 330, 532, 13); fill(g, '#2c2140');
  poly(g, [[322, 524], [325, 513], [331, 522]]); fill(g, '#2c2140');
  poly(g, [[334, 522], [339, 512], [342, 523]]); fill(g, '#2c2140');
  g.beginPath(); g.arc(268, 540, 15, Math.PI * 0.7, Math.PI * 1.7);
  stroke(g, '#2c2140', 7);
  g.fillStyle = '#cfc8e8';
  g.font = 'italic 700 17px Georgia, serif';
  g.textAlign = 'left';
  g.fillText('z', 348, 522);
  g.font = 'italic 700 13px Georgia, serif';
  g.fillText('z', 360, 508);

  // Tea table: cloth, teapot, candle, and the cups — one is missing.
  ell(g, 300, 402, 104, 22); fill(g, '#fff6e3');
  ell(g, 300, 398, 104, 22); fill(g, '#f7ead0');
  for (let i = 0; i < 9; i++) {
    circ(g, 212 + i * 22, 406 + Math.sin(i * 1.4) * 5, 3);
    fill(g, '#c96f4a');
  }
  poly(g, [[252, 412], [348, 412], [336, 470], [264, 470]]);
  fill(g, '#8a5a34');
  seg(g, 268, 470, 258, 512); stroke(g, '#5d3a1f', 8);
  seg(g, 332, 470, 342, 512); stroke(g, '#5d3a1f', 8);
  ell(g, 262, 376, 27, 21); fill(g, '#2e6e6a');
  poly(g, [[238, 372], [218, 360], [236, 356]]); fill(g, '#2e6e6a');
  g.beginPath(); g.arc(290, 374, 13, -1.1, 1.1); stroke(g, '#2e6e6a', 6);
  circ(g, 262, 353, 6); fill(g, '#ffd166');
  const cupSpots = [[316, 388], [348, 396], [300, 404]];
  const cups = alt('cups') ? cupSpots.slice(0, 2) : cupSpots;
  for (const [cx, cy] of cups) {
    ell(g, cx, cy + 9, 15, 4.5); fill(g, '#e8dcc2');
    poly(g, [[cx - 11, cy - 6], [cx + 11, cy - 6], [cx + 8, cy + 8], [cx - 8, cy + 8]]);
    fill(g, '#fff6e3');
    ell(g, cx, cy - 6, 11, 3.6); fill(g, '#8a5a34');
    g.beginPath(); g.arc(cx + 13, cy + 1, 5.5, -1.2, 1.2); stroke(g, '#fff6e3', 3);
  }
  rr(g, 366, 362, 9, 34, 3); fill(g, '#fff6e3');
  lanternGlow(g, 370, 352, 40, 'rgba(255,190,90,0.9)', t);
  poly(g, [[364, 362], [370, 342 + Math.sin(t * 7) * 2], [376, 362]]);
  fill(g, '#ffc94d');
  // Broom in the corner and a wall sconce for density.
  seg(g, 576, 330, 560, 452); stroke(g, '#8a5a34', 5);
  poly(g, [[548, 452], [574, 452], [582, 502], [540, 502]]);
  fill(g, '#e0a458');
  for (let i = 0; i < 5; i++) {
    seg(g, 552 + i * 5, 456, 546 + i * 8, 498);
    stroke(g, 'rgba(120,80,30,0.6)', 2.4);
  }
  void rand;
}

// -------------------------------------------------------------- Night Market
function marketStall(g, x, awningA, awningB, t, oddStripe = -1) {
  // Posts, striped awning with a scalloped hem, counter, hanging goods.
  rr(g, x + 6, 238, 9, 238, 3); fill(g, '#4a2e16');
  rr(g, x + 165, 238, 9, 238, 3); fill(g, '#4a2e16');
  poly(g, [[x - 8, 252], [x + 24, 196], [x + 156, 196], [x + 188, 252]]);
  fill(g, awningB);
  g.save();
  poly(g, [[x - 8, 252], [x + 24, 196], [x + 156, 196], [x + 188, 252]]);
  g.clip();
  for (let i = 0; i < 7; i++) {
    if (i % 2 === 0) continue;
    poly(g, [[x - 8 + i * 28, 252], [x + 24 + i * 19, 196], [x + 43 + i * 19, 196], [x + 20 + i * 28, 252]]);
    fill(g, i === oddStripe ? '#2ec4b6' : awningA);
  }
  g.restore();
  for (let i = 0; i < 8; i++) {
    circ(g, x + 4 + i * 24.5, 252, 12);
    fill(g, i % 2 ? awningA : awningB);
  }
  rr(g, x + 2, 392, 176, 16, 4); fill(g, '#6e4525');
  rr(g, x + 10, 408, 160, 66, 4); fill(g, '#54341e');
  for (let i = 0; i < 5; i++) {
    seg(g, x + 26 + i * 34, 408, x + 26 + i * 34, 474);
    stroke(g, 'rgba(0,0,0,0.3)', 3);
  }
  paperLantern(g, x + 26, 292, 12, '#ffd166', t);
  paperLantern(g, x + 154, 292, 12, '#ff8fa3', t);
}

function fruitPile(g, x, y, tone, rows, missingTop) {
  // A pyramid of round fruit; missingTop drops the crowning piece.
  for (let row = 0; row < rows; row++) {
    const count = rows - row;
    for (let i = 0; i < count; i++) {
      if (missingTop && row === rows - 1) continue;
      const fx = x + (i - (count - 1) / 2) * 21;
      const fy = y - row * 17;
      circ(g, fx, fy, 11); fill(g, tone);
      circ(g, fx - 3.5, fy - 3.5, 3.4); fill(g, 'rgba(255,255,255,0.45)');
      seg(g, fx, fy - 10, fx + 2, fy - 15); stroke(g, '#4a2e16', 2.2);
    }
  }
}

function paintNightMarket(g, alt, t) {
  skyGradient(g, '#1a1238', '#33235e', '#5e3a63', 300);
  starField(g, 61, 80, 200);
  crescentMoon(g, 82, 66, 27, false);
  sparkleStar(g, 250, 44, 6);
  sparkleStar(g, 470, 150, 5);
  // Rooftops behind the stalls.
  const rand = mulberry32(67);
  for (const [rx, rw, rh] of [[-10, 150, 120], [150, 130, 96], [300, 150, 128], [460, 150, 104]]) {
    roofHouse(g, rx, 300 - rh + 60, rw, rh, '#3d2a58', '#281c44');
    for (let i = 0; i < 4; i++) {
      litWindow(g, rx + 16 + rand() * (rw - 48), 300 - rh + 84 + rand() * (rh - 60), 13, 17, rand() > 0.4);
    }
  }
  // Kite drifting top-right; its tail loses a bow on the right twin.
  const kx = 522 + Math.sin(t * 0.9) * 5;
  const ky = 74 + Math.cos(t * 1.1) * 4;
  poly(g, [[kx, ky - 30], [kx + 24, ky], [kx, ky + 38], [kx - 24, ky]]);
  fill(g, '#e4572e');
  poly(g, [[kx, ky - 30], [kx + 24, ky], [kx, ky]]);
  fill(g, '#ffc94d');
  poly(g, [[kx, ky], [kx - 24, ky], [kx, ky + 38]]);
  fill(g, '#2ec4b6');
  seg(g, kx, ky + 38, kx - 14, ky + 96); stroke(g, 'rgba(255,246,227,0.7)', 1.8);
  const bows = alt('kite') ? 3 : 4;
  for (let i = 0; i < bows; i++) {
    const bx = kx - 4 - i * 3.4;
    const by = ky + 50 + i * 15;
    poly(g, [[bx, by], [bx - 12, by - 7], [bx - 12, by + 7]]);
    fill(g, i % 2 ? '#ff8fa3' : '#ffd166');
    poly(g, [[bx, by], [bx + 12, by - 7], [bx + 12, by + 7]]);
    fill(g, i % 2 ? '#ffd166' : '#ff8fa3');
  }

  // Lantern strings; one lantern is star-shaped on the right twin, and the
  // pole banner swaps its diamond for a ring.
  stringOfLanterns(g, -10, 128, 610, 108, 36, [
    { f: 0.07, color: '#ffd166' }, { f: 0.22, color: '#ff8fa3' },
    { f: 0.37, color: '#7fe0c3' }, { f: 0.52, color: '#ffb35c' },
    { f: 0.67, color: '#ff8fa3' }, { f: 0.82, color: '#ffd166' },
    { f: 0.95, color: '#7fe0c3' },
  ], t);
  stringOfLanterns(g, -10, 168, 610, 182, 30, [
    { f: 0.12, color: '#ffb35c', r: 14 },
    { f: 0.35, color: '#ff6b5e', r: 15 },
    { f: 0.58, color: '#ffd166', r: 14 },
    { f: 0.8, color: '#7fe0c3', r: 15 },
  ], t);
  if (alt('starlamp')) {
    lanternGlow(g, 219, 185, 38, 'rgba(255,210,110,0.9)', t);
    sparkleStar(g, 219, 185, 19, '#ffd166');
    sparkleStar(g, 219, 185, 11, '#fff3cf');
  }
  rr(g, 402, 96, 7, 150, 3); fill(g, '#3a2440');
  poly(g, [[409, 104], [441, 104], [441, 196], [425, 182], [409, 196]]);
  fill(g, '#5d4a8a');
  if (alt('banner')) {
    circ(g, 425, 140, 13); stroke(g, '#ffd166', 5);
    circ(g, 425, 140, 4); fill(g, '#ffd166');
  } else {
    poly(g, [[425, 122], [439, 140], [425, 158], [411, 140]]);
    fill(g, '#ffd166');
    poly(g, [[425, 132], [432, 140], [425, 148], [418, 140]]);
    fill(g, '#5d4a8a');
  }

  // The three stalls. Left awning stripes change colour; the centre fruit
  // pile loses its crown; the right hanging sign flips its arrow.
  marketStall(g, 14, '#e4572e', '#f5e6c8', t, alt('awning') ? 3 : -1);
  marketStall(g, 210, '#46618c', '#f5e6c8', t);
  marketStall(g, 406, '#7a9e7e', '#f5e6c8', t);
  sittingCat(g, 300, 194, 1.02, '#2c2140', alt('cat') ? '#2ec4b6' : '#e4572e');

  // Left stall: hanging scarves and a spice pyramid row.
  const scarfTones = ['#ff8fa3', '#ffd166', '#7fe0c3', '#9d8fe8', '#ffb35c'];
  scarfTones.forEach((tone, i) => {
    const sx = 44 + i * 30;
    poly(g, [[sx, 268], [sx + 20, 268], [sx + 16, 340 + (i % 2) * 14], [sx + 4, 340 + (i % 2) * 14]]);
    fill(g, tone);
    rr(g, sx + 2, 300, 16, 6, 2); fill(g, 'rgba(255,255,255,0.4)');
  });
  for (const [px, tone] of [[52, '#e4572e'], [96, '#e0a458'], [140, '#a63d40']]) {
    poly(g, [[px - 19, 392], [px, 348], [px + 19, 392]]);
    fill(g, tone);
    ell(g, px, 392, 21, 6); fill(g, '#8a5a34');
  }
  // Centre stall: fruit piles and jars.
  fruitPile(g, 262, 380, '#e4572e', 4, false);
  fruitPile(g, 330, 380, '#ffb35c', 4, alt('fruit'));
  fruitPile(g, 296, 392, '#a63d40', 3, false);
  for (const [jx, tone] of [[228, '#7a9e7e'], [368, '#5d4a8a']]) {
    rr(g, jx, 344, 22, 48, 5); fill(g, 'rgba(232,228,245,0.3)');
    rr(g, jx + 2, 362, 18, 28, 4); fill(g, tone);
    rr(g, jx + 3, 338, 16, 8, 2); fill(g, '#c9a86a');
  }
  // Right stall: bread, cheese wheels, and the hanging sign.
  for (let i = 0; i < 4; i++) {
    ell(g, 448 + i * 34, 378 - (i % 2) * 12, 17, 11);
    fill(g, '#e0a458');
    seg(g, 440 + i * 34, 372 - (i % 2) * 12, 452 + i * 34, 378 - (i % 2) * 12);
    stroke(g, '#b97f36', 2.6);
  }
  for (const [cx, cy] of [[462, 352], [512, 346], [556, 356]]) {
    circ(g, cx, cy, 17); fill(g, '#ffd166');
    circ(g, cx - 5, cy - 4, 4); fill(g, '#e0a458');
    circ(g, cx + 6, cy + 5, 3); fill(g, '#e0a458');
  }
  seg(g, 496, 252, 496, 282); stroke(g, '#3a2440', 3);
  seg(g, 540, 252, 540, 282); stroke(g, '#3a2440', 3);
  rr(g, 484, 282, 68, 40, 6); fill(g, '#8a5a34');
  rr(g, 484, 282, 68, 40, 6); stroke(g, '#5d3a1f', 3);
  const signDir = alt('sign') ? -1 : 1;
  poly(g, [[518 - signDir * 20, 296], [518 + signDir * 8, 296], [518 + signDir * 8, 288],
    [518 + signDir * 24, 302], [518 + signDir * 8, 316], [518 + signDir * 8, 308],
    [518 - signDir * 20, 308]]);
  fill(g, '#fff6e3');

  // Cobblestones, crates, spice sacks (one changes colour), barrels.
  g.fillStyle = '#3a2a52';
  g.fillRect(0, 476, 600, 104);
  const crand = mulberry32(71);
  for (let i = 0; i < 90; i++) {
    ell(g, crand() * 600, 482 + crand() * 92, 13 + crand() * 12, 6 + crand() * 4);
    fill(g, crand() > 0.5 ? '#463463' : '#33254d');
  }
  woodenCrate(g, 24, 512, 46);
  woodenCrate(g, 34, 474, 36, '#96683c');
  fruitPile(g, 52, 470, '#ffb35c', 3, false);
  barrel(g, 196, 510, 42, 60);
  barrel(g, 556, 514, 40, 56, '#6e4525');
  const sackTones = ['#c96f4a', '#7a9e7e', alt('sack') ? '#2e6e6a' : '#5d4a8a', '#e0a458'];
  sackTones.forEach((tone, i) => {
    const sx = 404 + i * 40;
    poly(g, [[sx, 548], [sx + 6, 506], [sx + 30, 506], [sx + 36, 548]]);
    fill(g, tone);
    ell(g, sx + 18, 508, 15, 6); fill(g, 'rgba(255,246,227,0.55)');
    rr(g, sx + 8, 502, 20, 7, 3); fill(g, '#8a5a34');
  });

  // Shoppers: hooded silhouettes with baskets; one hat loses its pompom
  // colour to the night (it turns teal on the right twin).
  const shopper = (x, y, s, coat, hat, pompom) => {
    poly(g, [[x - 20 * s, y], [x - 13 * s, y - 62 * s], [x + 13 * s, y - 62 * s], [x + 20 * s, y]]);
    fill(g, coat);
    circ(g, x, y - 72 * s, 13 * s); fill(g, '#e8b48c');
    poly(g, [[x - 16 * s, y - 78 * s], [x + 16 * s, y - 78 * s], [x + 9 * s, y - 96 * s], [x - 9 * s, y - 96 * s]]);
    fill(g, hat);
    if (pompom) { circ(g, x, y - 99 * s, 6 * s); fill(g, pompom); }
    poly(g, [[x + 16 * s, y - 44 * s], [x + 38 * s, y - 44 * s], [x + 33 * s, y - 18 * s], [x + 20 * s, y - 18 * s]]);
    fill(g, '#8a5a34');
    circ(g, x + 24 * s, y - 46 * s, 6 * s); fill(g, '#e4572e');
    circ(g, x + 33 * s, y - 46 * s, 6 * s); fill(g, '#ffb35c');
  };
  shopper(150, 566, 1.05, '#46618c', '#a63d40', alt('hat') ? '#2ec4b6' : '#ffd166');
  shopper(322, 574, 0.92, '#5d4a8a', '#2e6e6a', '#ff8fa3');
  shopper(560, 500, 0.7, '#7a4a5e', '#e0a458', null);
  sittingCat(g, 250, 556, 0.8, '#241a38', null);
}

// --------------------------------------------------------- The Twin Lighthouse
function paintLighthouse(g, alt, t) {
  skyGradient(g, '#141033', '#2c2154', '#4a3577', 440);
  starField(g, 83, 150, 340);
  if (!alt('star')) sparkleStar(g, 420, 90, 10);
  sparkleStar(g, 140, 210, 6);
  sparkleStar(g, 540, 180, 7);
  crescentMoon(g, 90, 80, 30, false);
  cloudPuff(g, 250, 64, 0.9, '#3d2a63');
  cloudPuff(g, 500, 130, 0.75, '#372757');
  cloudPuff(g, 120, 160, 0.65, '#372757');
  gull(g, 150, 150, 1);
  gull(g, 196, 124, 0.8);
  if (!alt('gull')) gull(g, 108, 196, 0.9);
  gull(g, 470, 220, 0.85);
  gull(g, 516, 196, 0.7);

  // Sea on the left with wave foam, distant headland.
  poly(g, [[0, 392], [120, 368], [240, 392], [240, 520], [0, 520]]);
  fill(g, '#241a4d');
  const wrand = mulberry32(89);
  for (let i = 0; i < 42; i++) {
    const x = wrand() * 232;
    const y = 396 + wrand() * 112;
    g.globalAlpha = 0.14 + wrand() * 0.3;
    rr(g, x + Math.sin(t * 1.3 + y * 0.4) * 4, y, 10 + wrand() * 26, 3, 2);
    fill(g, '#9d8fe8');
  }
  g.globalAlpha = 1;
  poly(g, [[0, 392], [70, 352], [150, 378], [210, 362], [240, 392]]);
  fill(g, '#2c1e52');

  // The lighthouse beam sweeping slowly over the water.
  const beamSwing = Math.sin(t * 0.35) * 26;
  g.globalAlpha = 0.16;
  poly(g, [[268, 128], [10, 300 + beamSwing], [10, 392 + beamSwing], [268, 146]]);
  fill(g, '#ffe9a8');
  poly(g, [[292, 128], [596, 240 - beamSwing], [596, 316 - beamSwing], [292, 146]]);
  fill(g, '#ffe9a8');
  g.globalAlpha = 1;

  // Tower: tapered, banded; one band changes colour, the lamp pane darkens,
  // and the pennant flips.
  const tower = [[238, 476], [254, 168], [306, 168], [322, 476]];
  poly(g, tower); fill(g, '#f5e6c8');
  g.save();
  poly(g, tower); g.clip();
  const bands = [[196, '#e4572e'], [252, '#f5e6c8'], [308, alt('band') ? '#a63d40' : '#e4572e'],
    [364, '#f5e6c8'], [420, '#e4572e']];
  for (const [by, tone] of bands) {
    rr(g, 230, by, 100, 56, 0); fill(g, tone);
  }
  rr(g, 292, 168, 40, 308, 0); fill(g, 'rgba(60,30,80,0.18)');
  g.restore();
  poly(g, tower); stroke(g, 'rgba(40,20,60,0.45)', 3);
  litWindow(g, 272, 222, 16, 24, true);
  litWindow(g, 272, 336, 16, 24, true);
  rr(g, 264, 420, 32, 56, 12); fill(g, '#4a2e16');
  circ(g, 289, 450, 3.4); fill(g, '#ffd166');
  // Gallery and lamp room.
  rr(g, 244, 156, 72, 12, 3); fill(g, '#2e2148');
  for (let i = 0; i < 7; i++) {
    seg(g, 250 + i * 10, 156, 250 + i * 10, 140);
    stroke(g, '#2e2148', 3);
  }
  seg(g, 246, 140, 314, 140); stroke(g, '#2e2148', 3.4);
  rr(g, 258, 104, 44, 38, 4); fill(g, '#2e2148');
  rr(g, 264, 110, 32, 26, 3);
  fill(g, alt('lamp') ? '#8a7a9a' : '#ffd166');
  if (alt('lamp')) lanternGlow(g, 280, 123, 36, 'rgba(190,170,220,0.55)', t);
  else lanternGlow(g, 280, 123, 74, 'rgba(255,210,110,0.95)', t);
  seg(g, 280, 110, 280, 136); stroke(g, '#2e2148', 3);
  poly(g, [[252, 106], [280, 78], [308, 106]]);
  fill(g, '#a63d40');
  seg(g, 280, 78, 280, 48); stroke(g, '#2e2148', 3.4);
  const flagDir = alt('flag') ? -1 : 1;
  poly(g, [[280, 48], [280 + flagDir * 34, 55], [280, 63]]);
  fill(g, '#ff6b5e');

  // Keeper's house: door colour, curtained window, chimney smoke.
  roofHouse(g, 404, 356, 168, 118, '#6e4a5e', '#372757');
  rr(g, 520, 300, 20, 44, 3); fill(g, '#4a3550');
  smokePuffs(g, 530, 292, alt('smoke') ? 2 : 3, t);
  litWindow(g, 424, 378, 30, 40, true);
  if (!alt('curtain')) {
    poly(g, [[424, 378], [439, 378], [436, 418], [424, 418]]);
    fill(g, '#a63d40');
    poly(g, [[454, 378], [439, 378], [442, 418], [454, 418]]);
    fill(g, '#a63d40');
  }
  litWindow(g, 520, 378, 30, 40, true);
  rr(g, 472, 396, 34, 78, 5);
  fill(g, alt('door') ? '#e4572e' : '#2e6e6a');
  circ(g, 499, 438, 3.6); fill(g, '#ffd166');
  rr(g, 480, 406, 18, 20, 3); fill(g, '#ffd166');
  paperLantern(g, 462, 388, 10, '#ffb35c', t);
  paperLantern(g, 516, 388, 10, '#ff8fa3', t);
  for (let i = 0; i < 6; i++) {
    circ(g, 416 + i * 28, 482, 5);
    fill(g, i % 2 ? '#ff8fa3' : '#ffd166');
    seg(g, 416 + i * 28, 487, 416 + i * 28, 498);
    stroke(g, '#5e8c5a', 2.6);
  }

  // Rocky shore, stepping-stone path, lantern posts (the middle one dies).
  poly(g, [[0, 520], [90, 486], [210, 506], [330, 482], [460, 504], [600, 488], [600, 580], [0, 580]]);
  fill(g, '#3d2a52');
  const rrand = mulberry32(97);
  for (let i = 0; i < 46; i++) {
    const x = rrand() * 600;
    const y = 496 + rrand() * 76;
    poly(g, [[x, y], [x + 16 + rrand() * 22, y - 6 - rrand() * 8], [x + 34 + rrand() * 20, y + 4], [x + 14, y + 10]]);
    fill(g, rrand() > 0.5 ? '#463463' : '#33254d');
  }
  for (let i = 0; i < 7; i++) {
    ell(g, 316 + i * 26, 500 + Math.sin(i * 1.2) * 7 + i * 3, 15, 6);
    fill(g, '#5d4a7a');
  }
  const posts = [[330, 486, true], [392, 500, !alt('post')], [452, 514, true]];
  for (const [px, py, lit] of posts) {
    rr(g, px - 4, py - 44, 8, 48, 3); fill(g, '#2e2148');
    paperLantern(g, px, py - 56, 12, '#ffb35c', t, lit);
  }
  // Fence along the cliff edge.
  for (let i = 0; i < 6; i++) {
    rr(g, 24 + i * 30, 452 - i * 2, 7, 40, 2); fill(g, '#4a3550');
  }
  seg(g, 20, 464, 178, 454); stroke(g, '#4a3550', 5);
  seg(g, 20, 480, 178, 470); stroke(g, '#4a3550', 5);

  // Small boat on the water; its sail stripe changes colour.
  seg(g, 110, 462, 110, 396); stroke(g, '#4a2e16', 4);
  poly(g, [[115, 404], [115, 456], [158, 456]]);
  fill(g, '#f5e6c8');
  g.save();
  poly(g, [[115, 404], [115, 456], [158, 456]]);
  g.clip();
  rr(g, 110, 428, 54, 13, 0);
  fill(g, alt('boat') ? '#e4572e' : '#2e6e6a');
  g.restore();
  poly(g, [[105, 414], [105, 456], [74, 456]]);
  fill(g, '#e8d5ae');
  poly(g, [[62, 456], [172, 456], [154, 480], [82, 480]]);
  fill(g, '#6e4525');
  paperLantern(g, 110, 384, 9, '#ffd166', t);
  ell(g, 116, 488, 52, 6); fill(g, 'rgba(157,143,232,0.3)');

  // Telescope on the rocks (it swings around), crates and barrels.
  const teleDir = alt('telescope') ? -1 : 1;
  seg(g, 120, 540, 104, 572); stroke(g, '#2e2148', 5);
  seg(g, 120, 540, 138, 572); stroke(g, '#2e2148', 5);
  seg(g, 120, 540, 120, 574); stroke(g, '#2e2148', 5);
  g.save();
  g.translate(120, 536);
  g.rotate(teleDir * -0.5);
  rr(g, -8, -8, 58, 15, 6); fill(g, '#c9a86a');
  rr(g, 38, -10, 14, 19, 4); fill(g, '#8a6a34');
  rr(g, -16, -5, 10, 9, 3); fill(g, '#5d4a2a');
  g.restore();
  woodenCrate(g, 512, 520, 44);
  woodenCrate(g, 522, 484, 34, '#96683c');
  barrel(g, 560, 516, 38, 54);
  if (!alt('barrel')) barrel(g, 486, 528, 34, 46, '#6e4525');
  sittingCat(g, 240, 528, 0.9);
  for (let i = 0; i < 9; i++) {
    const gx = 30 + i * 64 + (i % 3) * 9;
    seg(g, gx, 566, gx - 5, 548); stroke(g, '#5e8c5a', 3);
    seg(g, gx + 6, 566, gx + 11, 550); stroke(g, '#7a9e7e', 3);
  }
}

export const SCENES = [
  {
    paint: paintLanternRow,
    diffs: [
      { id: 'moon', x: 505, y: 78, r: 46, label: 'the moon turned around' },
      { id: 'lantern', x: 300, y: 272, r: 42, label: 'a lantern changed colour' },
      { id: 'window', x: 218, y: 333, r: 38, label: 'a window went dark' },
      { id: 'sail', x: 190, y: 389, r: 48, label: 'the sail stripe changed colour' },
      { id: 'sign', x: 84, y: 406, r: 62, label: 'the signpost arrow flipped' },
    ],
  },
  {
    paint: paintCottage,
    diffs: [
      { id: 'plant', x: 98, y: 222, r: 40, label: 'the sill plant lost leaves' },
      { id: 'book', x: 308, y: 140, r: 38, label: 'a book changed colour' },
      { id: 'jar', x: 364, y: 216, r: 38, label: 'a jar vanished from the shelf' },
      { id: 'picture', x: 482, y: 116, r: 46, label: 'the pictured boat turned' },
      { id: 'clock', x: 482, y: 258, r: 40, label: 'the clock hands jumped' },
      { id: 'cups', x: 304, y: 398, r: 42, label: 'a teacup is missing' },
      { id: 'logs', x: 488, y: 458, r: 44, label: 'a fire log is gone' },
    ],
  },
  {
    paint: paintNightMarket,
    diffs: [
      { id: 'starlamp', x: 219, y: 185, r: 40, label: 'a lantern became a star' },
      { id: 'banner', x: 425, y: 142, r: 40, label: 'the banner emblem changed' },
      { id: 'kite', x: 514, y: 140, r: 48, label: 'the kite lost a bow' },
      { id: 'cat', x: 306, y: 172, r: 40, label: "the cat's scarf changed colour" },
      { id: 'awning', x: 104, y: 224, r: 48, label: 'one awning stripe changed' },
      { id: 'fruit', x: 330, y: 336, r: 42, label: 'the fruit pile lost its crown' },
      { id: 'sign', x: 518, y: 302, r: 42, label: 'the stall sign flipped' },
      { id: 'hat', x: 150, y: 458, r: 42, label: 'a hat pompom changed colour' },
      { id: 'sack', x: 502, y: 528, r: 42, label: 'a spice sack changed colour' },
    ],
  },
  {
    paint: paintLighthouse,
    diffs: [
      { id: 'flag', x: 280, y: 56, r: 42, label: 'the pennant flipped' },
      { id: 'star', x: 420, y: 90, r: 38, label: 'a bright star vanished' },
      { id: 'lamp', x: 280, y: 123, r: 44, label: 'the lamp dimmed' },
      { id: 'gull', x: 108, y: 196, r: 40, label: 'a gull flew away' },
      { id: 'smoke', x: 542, y: 272, r: 42, label: 'a smoke puff is missing' },
      { id: 'band', x: 280, y: 336, r: 48, label: 'a lighthouse band changed colour' },
      { id: 'curtain', x: 439, y: 398, r: 40, label: 'the curtains opened' },
      { id: 'door', x: 489, y: 434, r: 42, label: 'the cottage door changed colour' },
      { id: 'boat', x: 132, y: 434, r: 44, label: 'the boat sail stripe changed' },
      { id: 'post', x: 392, y: 444, r: 40, label: 'a path lantern went out' },
      { id: 'telescope', x: 128, y: 536, r: 54, label: 'the telescope swung around' },
      { id: 'barrel', x: 503, y: 550, r: 42, label: 'a barrel vanished' },
    ],
  },
];
