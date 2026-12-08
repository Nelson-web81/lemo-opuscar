// 2D overlay: clock plate, chapter card, dialogue box, subtitles, delivered banner, counter, title with the Kurbel mark
import { VO, T, DUR } from './story.js';

const cv = document.getElementById('ov'), g = cv.getContext('2d');
const W = 1920, H = 1080;
let DURS = {};
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const CU = '#d9a27a', CU2 = 'rgba(217,162,122,', PAPER = '#f6efe4', CORAL = '#ff6b4a';
const Q = new URLSearchParams(location.search);

export async function overlayReady() {
  await Promise.all(['500 40px Cinzel', '700 40px Cinzel', 'italic 500 40px "Cormorant Garamond"', '600 40px "Cormorant Garamond"', '500 40px "Cormorant Garamond"'].map(f => document.fonts.load(f)));
  try { DURS = await (await fetch('voices/dur.json')).json(); } catch (e) { DURS = {}; }
}

function ornament(cx, y, w, a) {
  g.save(); g.globalAlpha = a; g.fillStyle = '#ecc09a'; g.lineWidth = 1.5;
  for (const s of [-1, 1]) { const gr = g.createLinearGradient(cx, 0, cx + s * w, 0); gr.addColorStop(0, CU2 + '1)'); gr.addColorStop(1, CU2 + '0)'); g.strokeStyle = gr; g.beginPath(); g.moveTo(cx + s * 16, y); g.lineTo(cx + s * w, y); g.stroke(); g.beginPath(); g.arc(cx + s * 26, y, 2.5, 0, 7); g.fill(); }
  g.strokeStyle = CU; g.beginPath(); g.moveTo(cx, y - 8); g.lineTo(cx + 8, y); g.lineTo(cx, y + 8); g.lineTo(cx - 8, y); g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(cx, y - 3.5); g.lineTo(cx + 3.5, y); g.lineTo(cx, y + 3.5); g.lineTo(cx - 3.5, y); g.closePath(); g.fill();
  g.restore();
}
function spaced(text, x, y, sp) { const ws = [...text].map(c => g.measureText(c).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1); let cx = x - tot / 2; [...text].forEach((c, i) => { g.fillText(c, cx + ws[i] / 2, y); cx += ws[i] + sp; }); return tot; }
function glowText(fn, col, blur) { g.save(); g.shadowColor = col; g.shadowBlur = blur; fn(); g.restore(); fn(); }
function plate(x, y, w, h, a = 1) {
  g.save(); g.globalAlpha = a;
  const bg = g.createLinearGradient(0, y, 0, y + h); bg.addColorStop(0, 'rgba(22,18,24,.86)'); bg.addColorStop(1, 'rgba(10,8,14,.9)'); g.fillStyle = bg; g.fillRect(x, y, w, h);
  g.strokeStyle = CU2 + '.95)'; g.lineWidth = 2; g.strokeRect(x + .5, y + .5, w - 1, h - 1);
  g.strokeStyle = CU2 + '.35)'; g.lineWidth = 1; g.strokeRect(x + 7.5, y + 7.5, w - 15, h - 15);
  for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { g.fillStyle = '#ecc09a'; g.beginPath(); g.moveTo(cx, cy - 7); g.lineTo(cx + 7, cy); g.lineTo(cx, cy + 7); g.lineTo(cx - 7, cy); g.fill(); }
  g.restore();
}

// —— the Kurbel mark, drawn as pixels from the landing page's 24×24 icon ——
const markC = document.createElement('canvas'); markC.width = markC.height = 24;
{ const m = markC.getContext('2d'); m.strokeStyle = '#fff'; m.lineWidth = 2; m.lineCap = 'square'; m.lineJoin = 'miter';
  m.beginPath(); m.arc(6, 17, 3.5, 0, 7); m.stroke(); m.beginPath(); m.arc(18, 17, 3.5, 0, 7); m.stroke();
  m.beginPath(); m.moveTo(6, 17); m.lineTo(10, 9); m.lineTo(15, 9); m.lineTo(18, 17); m.moveTo(10, 9); m.lineTo(8, 5); m.lineTo(6, 5); m.moveTo(15, 9); m.lineTo(12, 17); m.stroke();
  const d = m.getImageData(0, 0, 24, 24); for (let i = 0; i < d.data.length; i += 4) { const a = d.data[i + 3] > 110 ? 255 : 0; d.data[i + 3] = a; } m.putImageData(d, 0, 0); }
function mark(x, y, s, col, a = 1) {   // s = size of one pixel
  const t = document.createElement('canvas'); t.width = t.height = 24; const tx = t.getContext('2d'); tx.drawImage(markC, 0, 0); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = col; tx.fillRect(0, 0, 24, 24);
  g.save(); g.globalAlpha = a; g.imageSmoothingEnabled = false; g.drawImage(t, x, y, 24 * s, 24 * s); g.restore();
}

// —— clock plate (top left): the promise counts down in real minutes ——
function clock(t) {
  if (t < 5.2 || t > 31.2) return;
  const a = ss(seg(t, 5.2, 5.8)) * (1 - ss(seg(t, 30.6, 31.2)));
  // 13:40 → 14:32 over the ride (story time, not real time)
  const k = t < 9 ? 0 : t < T.delivered ? (t - 9) / (T.delivered - 9) : 1, min = 40 + Math.round(k * 52), hh = 13 + Math.floor(min / 60), mm = min % 60;
  const txt = `${hh}:${String(mm).padStart(2, '0')}`, done = t >= T.delivered;
  plate(64, 56, 300, 96, a);
  g.save(); g.globalAlpha = a; g.textBaseline = 'middle'; g.textAlign = 'left';
  mark(88, 80, 2, CORAL, 1);
  g.font = '500 22px Cinzel'; g.fillStyle = CU; g.fillText(done ? 'ZUGESTELLT' : 'UNTERWEGS', 150, 84);
  g.font = '700 40px Cinzel'; g.fillStyle = done ? '#9fe3c1' : PAPER; g.fillText(txt, 150, 122);
  g.restore();
}

// —— chapter card (over the map) ——
function chapter(t) {
  const a = ss(seg(t, T.chapter, T.chapter + .6)) * (1 - ss(seg(t, 8.4, 8.95)));
  if (a <= 0) return;
  g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
  const bg = g.createLinearGradient(0, 380, 0, 640); bg.addColorStop(0, 'rgba(10,8,14,0)'); bg.addColorStop(.5, 'rgba(10,8,14,.55)'); bg.addColorStop(1, 'rgba(10,8,14,0)'); g.fillStyle = bg; g.fillRect(0, 380, W, 260);
  g.font = '500 30px Cinzel'; g.fillStyle = CU; spaced('KAPITEL  I', W / 2, 462, 10);
  ornament(W / 2, 500, 240, a);
  g.font = 'italic 500 74px "Cormorant Garamond"'; g.fillStyle = PAPER; glowText(() => g.fillText('13:40 · Abholung', W / 2, 566), 'rgba(255,140,100,.35)', 24);
  g.restore();
}

// —— dialogue box ——
function wrap(text, maxW) { const words = text.split(' '), lines = []; let cur = ''; for (const w of words) { const n = cur ? cur + ' ' + w : w; if (g.measureText(n).width > maxW && cur) { lines.push(cur); cur = w; } else cur = n; } if (cur) lines.push(cur); return lines; }
function dialog(t, v) {
  const d = DURS[v.id] || 2, t0 = v.t - .35, t1 = v.t + Math.max(d + .9, 2.1);
  const a = ss(seg(t, t0, t0 + .3)) * (1 - ss(seg(t, t1 - .3, t1)));
  if (a <= 0) return;
  const bw = 1180, bh = 190, x = (W - bw) / 2, y = H - bh - 58 + (1 - a) * 14;
  plate(x, y, bw, bh, a);
  g.save(); g.globalAlpha = a;
  g.font = '600 34px "Cormorant Garamond"'; const nw = g.measureText(v.who).width + 56;
  g.fillStyle = 'rgba(14,10,16,.96)'; g.fillRect(x + 36, y - 26, nw, 50); g.strokeStyle = CU2 + '.95)'; g.lineWidth = 1.5; g.strokeRect(x + 36.5, y - 25.5, nw - 1, 49);
  g.fillStyle = v.who === 'Kurbel' ? '#ff9a7c' : '#f0d2b4'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(v.who, x + 64, y - 1);
  g.font = '500 46px "Cormorant Garamond"'; g.fillStyle = PAPER;
  const n = v.sub.length, shown = Math.floor(n * clamp((t - v.t + .05) / (d * .9)));
  const lines = wrap(v.sub, bw - 150); let k = shown;
  lines.forEach((L, i) => { const s = L.slice(0, Math.max(0, k)); k -= L.length + 1; g.fillText(s, x + 72, y + 82 + i * 58); });
  if (shown >= n && Math.floor(t * 2.5) % 2 === 0) { g.fillStyle = '#ecc09a'; const tx = x + bw - 56, ty = y + bh - 38; g.beginPath(); g.moveTo(tx - 9, ty - 5); g.lineTo(tx + 9, ty - 5); g.lineTo(tx, ty + 6); g.fill(); }
  g.restore();
}

// —— narration subtitles ——
function subtitle(t, v) {
  const d = DURS[v.id] || 2.5, a = ss(seg(t, v.t - .35, v.t - .05)) * (1 - ss(seg(t, v.t + Math.max(d + .6, 1.8), v.t + Math.max(d + .6, 1.8) + .35)));
  if (a <= 0) return;
  g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = 'italic 500 52px "Cormorant Garamond"';
  const y = H - 88, tw = g.measureText(v.sub).width;
  const sh = g.createLinearGradient(0, y - 70, 0, y + 40); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(.5, 'rgba(0,0,0,.4)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sh; g.fillRect(W / 2 - tw / 2 - 160, y - 70, tw + 320, 110);
  g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 10; g.shadowOffsetY = 2; g.fillStyle = PAPER; g.fillText(v.sub, W / 2, y);
  g.restore();
}

// —— delivered banner (a save line) ——
function delivered(t) {
  const a = ss(seg(t, T.delivered, T.delivered + .4)) * (1 - ss(seg(t, 30.4, 30.9)));
  if (a <= 0) return;
  const w = 560, h = 92, x = W - w - 72, y = 64 + (1 - a) * -10;
  plate(x, y, w, h, a);
  g.save(); g.globalAlpha = a; g.textBaseline = 'middle'; g.textAlign = 'left';
  // check mark in pixels
  g.fillStyle = '#9fe3c1'; [[0, 3], [1, 4], [2, 5], [3, 4], [4, 3], [5, 2], [6, 1], [7, 0]].forEach(([i, j]) => g.fillRect(x + 34 + i * 5, y + 34 + j * 5, 5, 5));
  g.font = '500 24px Cinzel'; g.fillStyle = CU; g.fillText('ZUGESTELLT IM ZEITFENSTER', x + 96, y + 34);
  g.font = 'italic 500 34px "Cormorant Garamond"'; g.fillStyle = PAPER; g.fillText('14:32 · Same-Day · ohne Stau', x + 96, y + 66);
  g.restore();
}

// —— the numbers (city pull-back) ——
function counter(t) {
  const a = ss(seg(t, T.counter, T.counter + .5)) * (1 - ss(seg(t, 38.6, 39.1)));
  if (a <= 0) return;
  const k = ss(seg(t, T.counter, T.counter + 2.2)), n = Math.round(38000 * k);
  g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
  plate(W / 2 - 430, 92, 860, 150, a);
  g.font = '700 68px Cinzel'; g.fillStyle = PAPER; glowText(() => g.fillText(n.toLocaleString('de-DE'), W / 2 - 170, 150), 'rgba(255,170,110,.45)', 24);
  g.font = 'italic 500 30px "Cormorant Garamond"'; g.fillStyle = CU; g.fillText('Lieferungen im Oktober', W / 2 - 170, 204);
  g.fillStyle = CU2 + '.6)'; g.fillRect(W / 2 + 40, 118, 2, 100);
  g.font = '700 68px Cinzel'; g.fillStyle = '#9fe3c1'; g.fillText('94 %', W / 2 + 230, 150);
  g.font = 'italic 500 30px "Cormorant Garamond"'; g.fillStyle = CU; g.fillText('pünktlich im Zeitfenster', W / 2 + 230, 204);
  g.restore();
}

// —— title ——
function title(t) {
  const a = ss(seg(t, T.logo, T.logo + 1.0)), out = 1 - ss(seg(t, DUR - .7, DUR));
  if (a <= 0) return;
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.globalAlpha = a * .55; g.fillStyle = '#0a0810'; g.fillRect(0, 0, W, H);
  // the mark lands with a pixel "pop": scale steps 0.6 → 1.1 → 1
  const pk = seg(t, T.logo, T.logo + .45), s = pk < .5 ? 6 : pk < 1 ? 9 : 8;
  g.globalAlpha = a * out; mark(W / 2 - 12 * s, 330 - 12 * s, s, CORAL);
  g.font = '700 124px Cinzel'; const gr = g.createLinearGradient(0, 430, 0, 530); gr.addColorStop(0, '#fff2e8'); gr.addColorStop(.6, '#ffc2a8'); gr.addColorStop(1, '#ff8a68');
  g.fillStyle = gr; glowText(() => spaced('KURBEL', W / 2, 488, 18), 'rgba(255,120,80,.5)', 40);
  ornament(W / 2, 560, 330 * (.3 + .7 * a), a * out);
  const b = ss(seg(t, 40.4, 41.2)); g.globalAlpha = b * out; g.font = 'italic 500 54px "Cormorant Garamond"'; g.fillStyle = PAPER; g.fillText('Berlin liefert schneller mit dem Rad.', W / 2, 628);
  const c = ss(seg(t, T.cta, T.cta + .5));
  if (c > 0) { g.globalAlpha = c * out; plate(W / 2 - 230, 712, 460, 78, c * out); g.globalAlpha = c * out; g.font = '600 26px Cinzel'; g.fillStyle = '#ffb49a'; spaced('ANGEBOT ANFRAGEN', W / 2, 752, 4); }
  g.restore();
}

// —— black: short dips at a few cuts, and the very end ——
const FADES = [[17.0, .12, .2], [23.0, .25, .35], [26.0, .1, .15]];
function blackout(t) {
  let a = 0;
  for (const [c, o, i] of FADES) { if (t < c && t > c - o) a = Math.max(a, ss((t - (c - o)) / o)); if (t >= c && t < c + i) a = Math.max(a, 1 - ss((t - c) / i)); }
  a = Math.max(a, 1 - ss(seg(t, 0, .35)), ss(seg(t, DUR - .5, DUR)));
  if (a > 0) { g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(0, 0, W, H); }
}

export function drawOverlay(t, shot) {
  g.clearRect(0, 0, W, H);
  if (Q.has('clean')) return;
  clock(t); chapter(t);
  for (const v of VO) { if (v.title) continue; if (v.dlg) dialog(t, v); else subtitle(t, v); }
  delivered(t); counter(t); title(t);
  blackout(t);
}
