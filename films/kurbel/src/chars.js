// Kurbel cast: procedural pixel sprites (3/4 side view facing right), one frame per pose, packed into atlases
// Courier (Kurbel coral jacket), cargo bike with rider, pharmacist, Frau Ahrens, small props
import * as THREE from 'three';
import { PX, ramp, hex, texOf, billboard, blob } from './px.js';

export const SPX = 1 / 30;   // sprite pixel → metres
const D = .22;
const C = {
  coral: ramp(['#5a1a12', '#a3301f', '#e0502f', '#ff6b4a', '#ff9a7c'], D),
  pants: ramp(['#0f1218', '#1c222c', '#2b3442', '#3d4858'], D),
  skin: ramp(['#9c6a52', '#c98e6e', '#e8b494', '#f8d6bc'], D),
  hair: ramp(['#1e1310', '#3a2418', '#5a3a24', '#7a5434'], D),
  helmet: ramp(['#16181e', '#2a2e38', '#424856', '#5c6474'], D),
  boot: ramp(['#120d0b', '#241a15', '#3a2b22'], D),
  white: ramp(['#7d8790', '#b4bec6', '#dfe6ea', '#f6f9fa'], D),
  mint: ramp(['#2a6a52', '#4aa483', '#7fd2b0', '#9fe3c1', '#d4f7e6'], D),
  plum: ramp(['#2c1626', '#4a2440', '#6a3a5c', '#8a5478'], D),
  grey: ramp(['#5a5a62', '#8e8e96', '#c0c0c6', '#e8e8ec'], D),
  skirt: ramp(['#1c1a24', '#2e2c3a', '#454356', '#5e5c70'], D),
  metal: ramp(['#101216', '#262a32', '#40464f', '#69717c', '#a0a8b2'], D),
  card: ramp(['#5a3e22', '#8a643a', '#b38a58', '#d4b07a'], D),
  lamp: ramp(['#ffd27a', '#fff0c0', '#ffffff'], D),
};
const INK = hex('#1a1016');

// —— standing courier (34×50): helmet, coral jacket, dark trousers ——
function drawCourier(P, E, p) {
  const by = p.bob || 0, top = 18 + by, bot = 37;
  const st = p.step ?? -1;
  const legs = st < 0 ? [[12, 0], [17, 0]] : [[[10, 0], [19, -1]], [[13, -1], [16, 0]], [[19, -1], [10, 0]], [[16, 0], [13, -1]]][st];
  legs.forEach(([lx, ly], i) => {
    for (let y = bot; y < 47 + ly; y++) for (let x = lx; x < lx + 5; x++) P.set(x, y, C.pants((i ? .55 : .8) - (x === lx ? .3 : 0) - (y > 44 ? .2 : 0), x, y));
    P.rect(lx, 46 + ly, 6, 2, C.boot(.5, 0, 0)); P.rect(lx + 1, 46 + ly, 5, 1, C.boot(.9, 0, 0));
  });
  // jacket
  P.poly([[10, top], [22, top], [24, bot + 1], [9, bot + 1]], (x, y) => {
    const u = (y - top) / (bot - top), s = (x - 9) / 15; let v = .78 - s * .38 + (1 - u) * .1;
    if (y === bot || y === bot - 1) v -= .25; if (x === 20 && y > top + 2) v -= .2;   // zip
    return C.coral(v, x, y);
  });
  // reflective stripe
  P.rect(10, top + 11, 13, 1, C.white(.85, 0, 0)); E && E.set(22, top + 11, C.white(.5, 0, 0));
  // head + helmet
  const hx = 17, hy = 12 + by;
  P.ellipse(hx + 1, hy + 1.5, 4.6, 4.8, (x, y, dx, dy) => C.skin(.62 - dx * .12 - dy * .28 + (dx > .55 ? -.2 : 0), x, y));
  P.ellipse(hx, hy - 2.5, 6.2, 4.2, (x, y, dx, dy) => { if (y > hy - 1) return null; return C.helmet(.7 - dx * .3 - dy * .3, x, y); });
  P.rect(hx - 5, hy - 2, 11, 1, C.helmet(.25, 0, 0)); P.rect(hx - 2, hy - 6, 6, 1, C.coral(.8, 0, 0));
  P.rect(hx - 5, hy - 1, 2, 4, C.hair(.4, 0, 0));
  const ey = hy + 1;
  if (p.blink) { P.set(hx + 3, ey, C.skin(.2, 0, 0)); P.set(hx, ey, C.skin(.2, 0, 0)); }
  else { P.set(hx + 3, ey, INK); P.set(hx + 3, ey - 1, INK); P.set(hx, ey, INK); P.set(hx, ey - 1, INK); }
  if (p.smile) { P.set(hx + 2, ey + 3, INK); P.set(hx + 3, ey + 3, INK); P.set(hx + 4, ey + 2, INK); }
  P.set(hx + 5, ey + 1, C.skin(.4, 0, 0)); P.set(hx - 1, ey + 2, hex('#e8907a'));
  // arms
  const sl = pts => pts.forEach(([x, y]) => { P.set(x, y, C.coral(.65, x, y)); P.set(x, y + 1, C.coral(.4, x, y)); });
  const arm = p.arm || 'low';
  if (arm === 'low') { sl([[22, top + 2], [23, top + 4], [23, top + 6], [23, top + 8], [23, top + 10]]); P.rect(23, top + 12, 2, 2, C.skin(.6, 0, 0)); }
  if (arm === 'give' || arm === 'hold') {
    sl([[22, top + 3], [24, top + 4], [25, top + 5], [26, top + 6]]); P.rect(27, top + 6, 2, 2, C.skin(.6, 0, 0));
    if (arm === 'hold' || p.bag) bag(P, 26, top + 1);
  }
  if (arm === 'ring') { sl([[22, top + 2], [23, top], [24, top - 2], [25, top - 4]]); P.rect(26, top - 6, 2, 2, C.skin(.6, 0, 0)); bag(P, 6, top + 9, true); }
  if (arm === 'wave') { sl([[22, top + 1], [23, top - 1], [23, top - 3], [24, top - 5]]); P.rect(23 + (p.w || 0), top - 8, 3, 3, C.skin(.6, 0, 0)); }
}
// pharmacy paper bag with a mint cross
function bag(P, x, y, small) {
  const w = small ? 6 : 7, h = small ? 7 : 8;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P.set(x + i, y + j, C.white(j === 0 ? .55 : .85 - i * .05, x + i, y + j));
  const cx = x + (w >> 1), cy = y + (h >> 1) + 1; P.set(cx, cy, C.mint(.7, 0, 0)); P.set(cx - 1, cy, C.mint(.7, 0, 0)); P.set(cx + 1, cy, C.mint(.7, 0, 0)); P.set(cx, cy - 1, C.mint(.7, 0, 0)); P.set(cx, cy + 1, C.mint(.7, 0, 0));
}

// —— pharmacist (34×50): white coat, mint lanyard, dark bun ——
function drawPharm(P, E, p) {
  const by = p.bob || 0, top = 19 + by, bot = 44;
  for (const [lx, sh] of [[12, .5], [17, .8]]) { for (let y = 42; y < 48; y++) for (let x = lx; x < lx + 4; x++) P.set(x, y, C.pants(sh * .6, x, y)); P.rect(lx, 47, 5, 2, C.boot(.6, 0, 0)); }
  P.poly([[10, top], [22, top], [24, bot], [8, bot]], (x, y) => { const s = (x - 8) / 16; let v = .8 - s * .35; if (x === 20) v -= .25; if ((y - top) % 7 === 3 && x === 21) v = .2; return C.white(v, x, y); });
  P.line(14, top, 19, top + 8, C.mint(.6, 0, 0)); P.rect(18, top + 8, 3, 3, C.mint(.9, 0, 0));
  const hx = 16, hy = 13 + by;
  P.ellipse(hx + 1, hy, 4.8, 5.2, (x, y, dx, dy) => C.skin(.58 - dx * .12 - dy * .28, x, y));
  P.ellipse(hx - 1, hy - 3, 5.2, 3.6, (x, y, dx, dy) => C.hair(.55 - dy * .3, x, y)); P.ellipse(hx - 5, hy - 4, 2.4, 2.4, (x, y) => C.hair(.4, x, y));
  P.rect(hx - 4, hy - 2, 2, 5, C.hair(.35, 0, 0));
  const ey = hy;
  if (p.blink) { P.set(hx + 3, ey, C.skin(.2, 0, 0)); } else { P.set(hx + 3, ey, INK); P.set(hx, ey, INK); }
  P.rect(hx - 1, ey - 1, 3, 1, C.metal(.3, 0, 0)); P.rect(hx + 2, ey - 1, 3, 1, C.metal(.3, 0, 0));   // glasses
  if (p.talk) { P.set(hx + 3, ey + 3, INK); P.set(hx + 2, ey + 3, INK); }
  P.set(hx + 5, ey + 1, C.skin(.4, 0, 0));
  const sl = pts => pts.forEach(([x, y]) => { P.set(x, y, C.white(.75, x, y)); P.set(x, y + 1, C.white(.5, x, y)); });
  if (p.arm === 'give') { sl([[22, top + 3], [24, top + 4], [25, top + 5], [26, top + 6]]); P.rect(27, top + 6, 2, 2, C.skin(.6, 0, 0)); if (p.bag) bag(P, 26, top + 1); }
  else { sl([[22, top + 2], [23, top + 4], [23, top + 6], [23, top + 8], [23, top + 10]]); P.rect(23, top + 12, 2, 2, C.skin(.6, 0, 0)); }
}

// —— Frau Ahrens (34×50): grey hair, plum cardigan, slightly stooped ——
function drawLady(P, E, p) {
  const by = p.bob || 0, top = 21 + by, bot = 44;
  for (const [lx, sh] of [[13, .5], [17, .8]]) { for (let y = 42; y < 48; y++) for (let x = lx; x < lx + 3; x++) P.set(x, y, C.skin(sh * .5, x, y)); P.rect(lx, 47, 4, 2, C.boot(.5, 0, 0)); }
  P.poly([[10, top + 9], [22, top + 9], [24, bot], [9, bot]], (x, y) => C.skirt(.6 - (x - 9) / 15 * .4, x, y));
  P.poly([[10, top], [21, top], [23, top + 13], [9, top + 13]], (x, y) => { let v = .75 - (x - 9) / 14 * .4; if (x === 19 && (y - top) % 3 === 1) v = .95; return C.plum(v, x, y); });
  const hx = 16, hy = 15 + by;
  P.ellipse(hx + 1, hy, 4.8, 5, (x, y, dx, dy) => C.skin(.62 - dx * .12 - dy * .25, x, y));
  P.ellipse(hx - 1, hy - 2.5, 5.4, 4, (x, y, dx, dy) => { if (dx > .4 && dy > -.2) return null; return C.grey(.75 - dy * .3 + ((x + y) % 3 === 0 ? -.15 : 0), x, y); });
  const ey = hy;
  if (p.blink) P.set(hx + 3, ey, C.skin(.2, 0, 0)); else { P.set(hx + 3, ey, INK); P.set(hx, ey, INK); }
  if (p.smile) { P.set(hx + 2, ey + 3, INK); P.set(hx + 3, ey + 3, INK); P.set(hx + 4, ey + 2, INK); P.set(hx + 4, ey + 1, hex('#e8907a')); }
  P.set(hx + 5, ey + 1, C.skin(.4, 0, 0));
  const sl = pts => pts.forEach(([x, y]) => { P.set(x, y, C.plum(.7, x, y)); P.set(x, y + 1, C.plum(.45, x, y)); });
  if (p.arm === 'take') { sl([[21, top + 3], [23, top + 4], [24, top + 5], [25, top + 6]]); P.rect(26, top + 6, 2, 2, C.skin(.6, 0, 0)); if (p.bag) bag(P, 25, top + 1); }
  else if (p.arm === 'hug') { sl([[21, top + 3], [22, top + 5], [21, top + 7]]); bag(P, 18, top + 4); }
  else { sl([[21, top + 2], [22, top + 4], [22, top + 6], [22, top + 8]]); P.rect(22, top + 10, 2, 2, C.skin(.6, 0, 0)); }
}

// —— cargo bike with rider (84×56): long-john box in front, rider pedalling, wheels with spokes ——
function drawBike(P, E, p) {
  const ph = p.ph ?? 0, by = p.bob || 0;
  const wheel = (cx, cy, r) => {
    P.ellipse(cx, cy, r, r, (x, y, dx, dy) => { const d = Math.hypot(dx, dy); if (d > .78) return C.metal(.25 + (dy < 0 ? .1 : 0), x, y); if (d > .68) return C.metal(.6, x, y); return null; });
    for (let k = 0; k < 3; k++) { const a = ph * Math.PI / 6 + k * Math.PI / 3; P.line(cx - Math.cos(a) * (r - 2), cy - Math.sin(a) * (r - 2), cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2), C.metal(.75, 0, 0)); }
    P.set(cx, cy, C.metal(.9, 0, 0));
  };
  wheel(14, 47, 8); wheel(68, 49, 6);
  // frame
  P.line(14, 47, 30, 47, C.metal(.5, 0, 0)); P.line(30, 47, 70, 47, C.metal(.45, 0, 0)); P.line(14, 47, 24, 34, C.metal(.55, 0, 0)); P.line(30, 47, 25, 33, C.metal(.6, 0, 0)); P.line(25, 33, 38, 33, C.metal(.6, 0, 0));
  P.line(38, 33, 40, 24, C.metal(.65, 0, 0)); P.rect(37, 23, 6, 2, C.metal(.4, 0, 0)); P.line(68, 49, 64, 40, C.metal(.5, 0, 0)); P.line(64, 40, 40, 30, C.metal(.4, 0, 0));
  // cargo box (coral, logo stripe)
  for (let y = 33; y < 45; y++) for (let x = 44; x < 74; x++) { let v = .62 - (y - 33) * .02 - (x > 71 ? .2 : 0); if (y === 33) v = .9; if (x === 44) v = .35; P.set(x, y, C.coral(v, x, y)); }
  // logo on the box: bike mark in white (two dots + frame)
  for (const [x, y] of [[52, 40], [60, 40]]) { P.set(x, y, C.white(.95, 0, 0)); P.set(x + 1, y, C.white(.95, 0, 0)); P.set(x, y - 1, C.white(.95, 0, 0)); P.set(x + 1, y - 1, C.white(.95, 0, 0)); }
  P.line(53, 39, 55, 36, C.white(.95, 0, 0)); P.line(55, 36, 58, 36, C.white(.95, 0, 0)); P.line(58, 36, 60, 39, C.white(.95, 0, 0));
  P.rect(63, 36, 8, 1, C.white(.85, 0, 0)); P.rect(63, 38, 6, 1, C.white(.7, 0, 0));
  // headlamp
  P.rect(74, 35, 2, 3, C.lamp(.9, 0, 0)); E && E.rect(74, 35, 2, 3, C.lamp(.9, 0, 0));
  // rear light
  P.set(6, 41, hex('#ff3a2a')); E && E.set(6, 41, hex('#ff3a2a')); P.line(7, 41, 14, 39, C.metal(.4, 0, 0));
  if (p.empty) { P.rect(26, 31, 7, 2, C.helmet(.4, 0, 0)); return; }
  // rider: legs pedalling around crank at (30,45)
  const a = ph * Math.PI / 2, kx = 30 + Math.cos(a) * 4, ky = 45 + Math.sin(a) * 4, kx2 = 30 - Math.cos(a) * 4, ky2 = 45 - Math.sin(a) * 4;
  const leg = (fx, fy, sh) => { const hipx = 26, hipy = 30 + by, knx = (hipx + fx) / 2 + 5, kny = (hipy + fy) / 2 - 3; for (let w = 0; w < 3; w++) { P.line(hipx, hipy + w, knx, kny + w, C.pants(sh, 0, 0)); P.line(knx, kny + w, fx, fy - 2 + w, C.pants(sh - .1, 0, 0)); } P.rect(fx - 1, fy, 5, 2, C.boot(.5, 0, 0)); };
  leg(kx2, ky2, .35); leg(kx, ky, .7);
  // torso leaning forward
  P.poly([[21, 30 + by], [28, 30 + by], [36, 17 + by], [29, 14 + by], [22, 20 + by]], (x, y) => { let v = .75 - (x - 21) / 15 * .3; if (Math.abs((y - 14 - by) * .7 + (x - 29) * -.55) < .6) v -= .2; return C.coral(v, x, y); });
  P.line(24, 26 + by, 34, 18 + by, C.white(.85, 0, 0));
  // arms to the bar
  for (let w = 0; w < 2; w++) P.line(33, 18 + by + w, 40, 24 + w, C.coral(.55, 0, 0)); P.rect(40, 23, 2, 2, C.skin(.6, 0, 0));
  // head + helmet
  const hx = 35, hy = 10 + by;
  P.ellipse(hx + 1, hy + 1, 4.4, 4.6, (x, y, dx, dy) => C.skin(.62 - dx * .1 - dy * .28, x, y));
  P.ellipse(hx, hy - 2, 5.8, 4, (x, y, dx, dy) => (y > hy ? null : C.helmet(.7 - dx * .3 - dy * .3, x, y)));
  P.rect(hx - 4, hy - 1, 10, 1, C.helmet(.25, 0, 0)); P.rect(hx - 1, hy - 5, 5, 1, C.coral(.8, 0, 0));
  P.set(hx + 3, hy + 1, INK); P.set(hx + 3, hy, INK); P.set(hx + 5, hy + 2, C.skin(.4, 0, 0));
}

function atlas(table, draw, FW, FH) {
  const names = Object.keys(table), n = names.length;
  const P = new PX(FW * n, FH), E = new PX(FW * n, FH);
  names.forEach((k, i) => {
    const p1 = new PX(FW, FH), e1 = new PX(FW, FH);
    draw(p1, e1, table[k]); p1.outline(.3);
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const c = p1.get(x, y); if (c) P.set(i * FW + x, y, c); const e = e1.get(x, y); if (e) E.set(i * FW + x, y, e); }
  });
  const tex = texOf(P.done()), em = texOf(E.done());
  for (const t of [tex, em]) t.repeat.set(1 / n, 1);
  return { tex, em, names, n, canvas: P.c };
}

const COURIER = {
  idle0: {}, idle1: { bob: 1 }, blink: { blink: 1 }, smile: { smile: 1 },
  w0: { step: 0 }, w1: { step: 1, bob: -1 }, w2: { step: 2 }, w3: { step: 3, bob: -1 },
  hold: { arm: 'hold' }, give: { arm: 'give', bag: 1 }, giveE: { arm: 'give' }, ring: { arm: 'ring' }, wave0: { arm: 'wave', smile: 1 }, wave1: { arm: 'wave', w: 1, smile: 1 },
};
const PHARM = { idle0: {}, idle1: { bob: 1 }, blink: { blink: 1 }, talk: { talk: 1 }, give: { arm: 'give', bag: 1, talk: 1 }, giveE: { arm: 'give' } };
const LADY = { idle0: {}, idle1: { bob: 1 }, blink: { blink: 1 }, take: { arm: 'take', smile: 1 }, takeB: { arm: 'take', bag: 1, smile: 1 }, hug: { arm: 'hug', smile: 1 }, hug1: { arm: 'hug', smile: 1, bob: 1 } };
const BIKE = { r0: { ph: 0 }, r1: { ph: 1, bob: -1 }, r2: { ph: 2 }, r3: { ph: 3, bob: -1 }, stop: { ph: 0 }, parked: { ph: 0, empty: 1 } };
const KIND = {
  courier: [COURIER, drawCourier, 34, 50], pharm: [PHARM, drawPharm, 34, 50], lady: [LADY, drawLady, 34, 50], bike: [BIKE, drawBike, 84, 56],
};

export function makeChar(kind) {
  const [TB, draw, FW, FH] = KIND[kind];
  const A = atlas(TB, draw, FW, FH);
  const mesh = billboard(A.tex, FW * SPX, FH * SPX, { em: A.em, emCol: '#ffffff', emI: 2.4 });
  const root = new THREE.Group(); root.add(mesh); root.userData.char = kind;
  const sh = blob(kind === 'bike' ? 1.3 : .42, .55); sh.position.y = .015; root.add(sh);
  return {
    root, mesh, atlas: A,
    frame(name) { const i = A.names.indexOf(name); if (i < 0) throw new Error(kind + ' frame ' + name); A.tex.offset.x = A.em.offset.x = i / A.n; },
    face(cam, flip = false) { root.rotation.y = Math.atan2(cam.position.x - root.position.x, cam.position.z - root.position.z); mesh.scale.x = flip ? -1 : 1; },
  };
}
export { atlas, drawCourier, drawBike, drawPharm, drawLady, COURIER, BIKE, PHARM, LADY };
