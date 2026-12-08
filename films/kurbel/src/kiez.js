// The one set: a Berlin Kiez as a tabletop diorama. Main street with a traffic jam, bike lane, the pharmacy (cut-away ground floor),
// an elevated railway viaduct over a canal, Frau Ahrens' building with its hallway, and a whole city around it for the pull-back.
import * as THREE from 'three';
import { PX, PPM, ramp, hex, h2, fbm, texOf, cobbles, woodPlanks, billboard, glow, blob, mulberry, radialTex } from './px.js';
import { mat, mesh, box } from './kit.js';
import { sky, particles, rain, sea, flick } from './fx.js';
import { makeChar, SPX } from './chars.js';
import { T } from './story.js';
import { clamp, seg, ss, eio, eo, lerp, track } from '/core/lib.js';

const BAY = 3;   // facade bay (m): one window per bay per floor
// —— textures ——
function asphalt() {
  const P = new PX(96, 96), R = ramp(['#1c1e24', '#262930', '#30343c', '#3b3f48', '#474c56']);
  P.fill((x, y) => { let v = .42 + (fbm(x * .12, y * .12, 3) - .5) * .5 + (h2(x, y, 4) - .5) * .25; if (h2(x >> 1, y >> 1, 9) > .985) v -= .3; return R(v, x, y); });
  return P.done();
}
function sidewalk() {   // Berlin pavement: big granite slabs in the middle, small mosaic stones either side
  const P = new PX(72, 72), S = ramp(['#4a4a52', '#62626a', '#7a7a82', '#909098']), M = ramp(['#2e2e36', '#44444c', '#5a5a62', '#6e6e76']);
  P.fill((x, y) => {
    if (y >= 18 && y < 54) { const yy = (y - 18) % 18, xx = x % 24; let v = .5 + (h2(x >> 3, (y - 18) / 18 | 0, 7) - .5) * .3 + (fbm(x * .2, y * .2, 2) - .5) * .25; if (yy === 0 || xx === 0) v = .08; return S(v, x, y); }
    const c = 3, cx = Math.floor(x / c), cy = Math.floor(y / c); let v = .45 + (h2(cx, cy, 5) - .5) * .5; if (x % c === 0 || y % c === 0) v = .12; return M(v, x, y);
  });
  return P.done();
}
function bikeLane() {
  const P = new PX(48, 48), R = ramp(['#5a1e18', '#7a2a20', '#94382a', '#a8463a']);
  P.fill((x, y) => R(.45 + (fbm(x * .2, y * .2, 8) - .5) * .5, x, y)); return P.done();
}
const FAC = [['#5c5248', '#786b5c', '#948470', '#ab9a82'], ['#4c5458', '#626c70', '#7a8488', '#929a9c'], ['#5e5a44', '#7a7558', '#958f6e', '#aca582'], ['#5a4a46', '#76625c', '#927a72', '#a99088'], ['#48524a', '#5e6a60', '#768478', '#8c9a8e']];
function facade(cols, seed, o = {}) {   // one bay × one floor = 72 × 84 px (3 m × 3.5 m); dark glass, sill, cornice line
  const P = new PX(72, 84), W = ramp(cols), G = ramp(['#10141c', '#1a2230', '#263244', '#3a4a60']), F = ramp(['#d8d4cc', '#f0ece4']);
  P.fill((x, y) => {
    const wx = x >= 22 && x < 50, wy = y >= 16 && y < 64;
    if (wx && wy) { if (x === 22 || x === 49 || y === 16 || y === 63 || x === 35 || x === 36 || y === 34) return F(y === 16 ? .9 : .4, x, y); return G(.35 + (1 - (y - 16) / 48) * .35 + (x > 37 && y > 36 ? -.15 : 0) + (h2(x, y, seed) - .5) * .1, x, y); }
    if (y >= 64 && y < 67 && x >= 19 && x < 53) return W(.95, x, y);
    if (y < 3) return W(y === 0 ? .9 : .3, x, y);
    if (o.orn && wx && y >= 8 && y < 13) return W(((x >> 1) % 2 ? .85 : .55), x, y);
    let v = .55 + (fbm(x * .1, y * .1, seed) - .5) * .5 + (h2(x, y, seed) - .5) * .15; if (o.dirty && y > 70) v -= (y - 70) * .02;
    return W(v, x, y);
  });
  return P.done();
}
function roofTex() { const P = new PX(48, 48), R = ramp(['#22252c', '#2e323a', '#3a3f48', '#484e58']); P.fill((x, y) => R(.45 + (h2(x >> 2, y >> 1, 3) - .5) * .5 - (y % 6 === 0 ? .2 : 0), x, y)); return P.done(); }
function brick() { const P = new PX(48, 48), R = ramp(['#3a1c16', '#5a2a1e', '#7a3a26', '#94502e']); P.fill((x, y) => { const row = y >> 2, xx = (x + (row % 2) * 4) % 8; if (y % 4 === 0 || xx === 0) return [56, 48, 46]; return R(.5 + (h2((x + (row % 2) * 4) >> 3, row, 2) - .5) * .5, x, y); }); return P.done(); }
function carTex(col) { const P = new PX(32, 24), R = ramp(col); P.fill((x, y) => R(.6 - y / 24 * .35 + (h2(x, y, 3) - .5) * .1, x, y)); return P.done(); }

export function buildKiez() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#8d9aac', .0052);
  const SK = sky({ top: '#5f7290', mid: '#8a9ab0', hor: '#b5bcc4', moonI: 0 }); scene.add(SK.mesh);
  // —— lights: cold overcast key + hemisphere; practicals carry the warmth ——
  const sun = new THREE.DirectionalLight('#c9d6ea', 1.25); sun.position.set(-30, 50, 40); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 200 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .03;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#a4b4cc', '#3a3634', 1.35); scene.add(hemi);
  const front = new THREE.PointLight('#b8c8e8', 4, 9, 2); scene.add(front);   // cool front fill that follows the hero

  // —— ground: road, bike lane, sidewalks ——
  const mA = mat(asphalt()), mS = mat(sidewalk()), mB = mat(bikeLane()), mBr = mat(brick());
  scene.add(mesh(new THREE.BoxGeometry(400, .3, 8).translate(0, -.15, 0), mA, { cast: false }));
  scene.add(mesh(new THREE.BoxGeometry(400, .3, 1.6).translate(0, -.12, 3.8), mB, { cast: false }));
  for (const z of [-5.75, 6.1]) scene.add(mesh(new THREE.BoxGeometry(400, .4, z < 0 ? 3.5 : 3.2).translate(0, -.05, z), mS, { cast: false }));
  const yardC = new PX(96, 96), YR = ramp(['#1c1e22', '#262a2e', '#30363a', '#3a4246']); yardC.fill((x, y) => YR(.45 + (fbm(x * .08, y * .08, 12) - .5) * .6 + (h2(x, y, 3) - .5) * .2, x, y));
  const yard = mesh(new THREE.BoxGeometry(1400, .3, 1400).translate(0, -.42, 0), mat(yardC.done()), { cast: false }); scene.add(yard);
  // a small park on the canal side, south of the street (reads as a green patch on the map)
  const grassC = new PX(96, 96), GR = ramp(['#1e2618', '#2a3420', '#38442a', '#4a5634', '#5e6a3e']), PA = ramp(['#4a4038', '#5e544a', '#72685c']);
  grassC.fill((x, y) => { let v = .45 + (fbm(x * .1, y * .1, 21) - .5) * .7 + (h2(x, y, 4) - .5) * .25; if (h2(x >> 1, y >> 1, 8) > .97) return [150, 96, 40]; return GR(v, x, y); });
  const park = mesh(new THREE.BoxGeometry(119, .3, 22.4).translate(-30.5, -.3, 18.9), mat(grassC.done()), { cast: false }); scene.add(park);
  const pathC = new PX(48, 48); pathC.fill((x, y) => PA(.5 + (h2(x, y, 5) - .5) * .5, x, y)); const pathM = mat(pathC.done());
  [[-60, 16, 40, 2.2, .2], [-20, 20, 50, 2.2, -.12], [12, 16, 24, 2.0, .5]].forEach(([x, z, L, w, r]) => { const p = mesh(new THREE.BoxGeometry(L, .3, w).translate(0, -.12, 0), pathM, { cast: false }); p.position.set(x, 0, z); p.rotation.y = r; scene.add(p); });
  const sand = mesh(new THREE.BoxGeometry(8, .3, 6).translate(-44, -.1, 22), mat((() => { const P = new PX(48, 48), R = ramp(['#8a7450', '#a48c64', '#bca47a']); P.fill((x, y) => R(.5 + (h2(x, y, 2) - .5) * .6, x, y)); return P.done(); })()), { cast: false }); scene.add(sand);
  const benchM = mat(woodPlanks(48, 48, { pw: 6, len: 48, seed: 3 }));
  [[-58, 12], [-30, 24], [-4, 26], [16, 11]].forEach(([x, z]) => { const b = box(1.8, .5, .5, benchM); b.position.set(x, 0, z); scene.add(b); });
  // lane markings: dashed centre line + bike-lane edge
  const lm = new THREE.MeshBasicMaterial({ color: '#c8c8c0' });
  for (let x = -200; x < 200; x += 6) { const d = new THREE.Mesh(new THREE.PlaneGeometry(3, .14), lm); d.rotation.x = -Math.PI / 2; d.position.set(x, .012, -.1); scene.add(d); }
  { const d = new THREE.Mesh(new THREE.PlaneGeometry(400, .12), lm); d.rotation.x = -Math.PI / 2; d.position.set(0, .03, 2.95); scene.add(d); }
  // bike symbols on the lane
  const bs = new PX(24, 16); [[5, 11], [18, 11]].forEach(([cx, cy]) => bs.ellipse(cx, cy, 4, 4, (x, y, dx, dy) => (Math.hypot(dx, dy) > .6 ? [220, 220, 214] : null))); bs.line(5, 11, 10, 5, [220, 220, 214]); bs.line(10, 5, 16, 5, [220, 220, 214]); bs.line(16, 5, 18, 11, [220, 220, 214]);
  const bsT = texOf(bs.done());
  for (let x = -60; x < 80; x += 18) { const q = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .75), new THREE.MeshBasicMaterial({ map: bsT, transparent: true, alphaTest: .5 })); q.rotation.x = -Math.PI / 2; q.position.set(x, .035, 3.8); scene.add(q); }

  // —— facades (north side row, Ahrens block on the south side) ——
  const facM = FAC.map((c, i) => mat(facade(c, i + 1, { orn: i % 2 === 0, dirty: true })));
  const rM = mat(roofTex());
  const blocks = [];
  function block(x0, x1, z0, depth, floors, k, o = {}) {   // a row house: facade on its street side
    const w = x1 - x0, h = floors * 3.5 + .6, g = new THREE.Group();
    const geo = new THREE.BoxGeometry(w, h, depth); geo.translate(0, h / 2, 0);
    const b = mesh(geo, facM[k % facM.length], { ou: -x0 % BAY + .0, ov: -.6 }); g.add(b);
    const cor = box(w + .3, .35, depth + .3, rM); cor.position.y = h; g.add(cor);
    g.position.set((x0 + x1) / 2, o.y ?? 0, z0 + (o.south ? depth / 2 : -depth / 2)); scene.add(g); blocks.push({ x0, x1, z: z0, h, south: !!o.south }); return g;
  }
  // north row (street-facing at z = -7.5): gaps for the pharmacy and the viaduct
  const northRow = [[-80, -64, 5], [-64, -52, 4], [-52, -42, 5], [-30, -20, 5], [-20, -8, 4], [-8, 4, 5], [4, 16, 5], [30, 42, 4], [42, 54, 5], [54, 66, 5], [66, 80, 4]];
  northRow.forEach(([a, b, f], i) => block(a, b, -7.5, 12, f, i));
  // pharmacy building: upper floors on top of a cut-away shop
  const PH = { x0: -42, x1: -30, z: -7.5 };
  block(PH.x0, PH.x1, -7.5, 12, 4, 2, { y: 3.8 });
  const shop = new THREE.Group(); scene.add(shop);
  {
    const fl = mesh(new THREE.BoxGeometry(12, .1, 8).translate(-36, .05, -11.5), mat(woodPlanks(96, 96, { pw: 6, len: 48, seed: 5, cols: ['#4a3a2c', '#6a5440', '#8a7056', '#a48a6c', '#bca282'] })), { cast: false }); shop.add(fl);
    const wallM = mat((() => { const P = new PX(48, 48), R = ramp(['#9aa49c', '#b4beb6', '#ccd4cc', '#e2e8e2']); P.fill((x, y) => R(.55 + (fbm(x * .1, y * .1, 4) - .5) * .3, x, y)); return P.done(); })());
    shop.add(mesh(new THREE.BoxGeometry(12, 3.8, .3).translate(-36, 1.9, -15.4), wallM));
    for (const x of [-41.85, -30.15]) shop.add(mesh(new THREE.BoxGeometry(.3, 3.8, 8).translate(x, 1.9, -11.5), wallM));
    shop.add(mesh(new THREE.BoxGeometry(12, .25, 8).translate(-36, 3.7, -11.5), wallM));
    // front: pillars + lintel only (cut-away), mint sign
    for (const x of [-41.7, -30.3]) shop.add(mesh(new THREE.BoxGeometry(.6, 3.8, .6).translate(x, 1.9, -7.8), mBr));
    shop.add(mesh(new THREE.BoxGeometry(12, .7, .6).translate(-36, 3.45, -7.8), mBr));
    // shelves with pixel packages along the back wall
    const shelfC = new PX(96, 48), SR = ramp(['#2a3a34', '#3e5a4e', '#5a7a6c']), cols = [['#e8e4da', '#ffffff'], ['#9fe3c1', '#d4f7e6'], ['#a9d8ff', '#dff0ff'], ['#f0c8a0', '#ffe6cc'], ['#d8a0b8', '#f4d0de']];
    shelfC.fill((x, y) => { if (y % 12 >= 10) return SR(y % 12 === 10 ? .9 : .3, x, y); const k = Math.floor(h2(x >> 2, y / 12 | 0, 4) * cols.length), c = cols[k]; if (x % 4 === 3 || y % 12 < 2) return [40, 50, 46]; return hex(c[(y % 12 < 5) ? 1 : 0]); });
    const shelf = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.6), new THREE.MeshStandardMaterial({ map: texOf(shelfC.done()), roughness: .8 })); shelf.position.set(-36, 1.6, -15.2); shop.add(shelf);
    // counter (along z, between pharmacist and courier)
    const cM = mat((() => { const P = new PX(48, 24), R = ramp(['#2a5a48', '#3e7a62', '#5a9a80', '#9fe3c1']); P.fill((x, y) => R(y < 3 ? .95 : .5 + (x % 12 === 0 ? -.3 : 0), x, y)); return P.done(); })());
    const counter = box(1.1, 1.05, 4.2, cM); counter.position.set(-36.2, 0, -11.6); shop.add(counter);
    const reg = box(.5, .35, .4, mat(cobbles(24, 24, { seed: 2 }))); reg.position.set(-36.2, 1.05, -12.6); shop.add(reg);
  }
  const shopL = new THREE.PointLight('#ffe2b0', 22, 16, 2); shopL.position.set(-36, 3.2, -10); shopL.castShadow = true; shopL.shadow.mapSize.set(1024, 1024); shopL.shadow.bias = -.003; scene.add(shopL);
  const shopL2 = new THREE.PointLight('#ffd49a', 8, 10, 2); shopL2.position.set(-36, 2.4, -8); scene.add(shopL2);
  // green pharmacy cross sign on the pillar (glows)
  const crossC = new PX(16, 16); crossC.fill((x, y) => ((x >= 5 && x < 11) || (y >= 5 && y < 11) ? (x === 5 || y === 5 ? [190, 255, 220] : [120, 230, 180]) : null));
  const crossM = new THREE.MeshBasicMaterial({ map: texOf(crossC.done()), transparent: true, alphaTest: .5, color: new THREE.Color(2.2, 2.2, 2.2) });
  const cross = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), crossM); cross.position.set(-30.3, 3.0, -7.45); scene.add(cross);
  const crossG = glow('#7fffc0', 2.2, .9); crossG.position.copy(cross.position).add(new THREE.Vector3(0, 0, .2)); scene.add(crossG);
  const crossL = new THREE.PointLight('#7fe8b8', 4, 7, 2); crossL.position.set(-30.3, 3, -6.6); scene.add(crossL);

  // —— shop windows: warm practicals along the north row ——
  const shopWins = [];
  const swC = new PX(36, 24), swE = new PX(36, 24), SWR = ramp(['#6a3a18', '#c07a34', '#ffc070', '#ffe4b0']);
  swC.fill((x, y) => { if (x < 2 || x > 33 || y < 2 || y > 21) return [30, 26, 24]; const c = SWR(.55 + (1 - y / 24) * .3 + (h2(x >> 2, y >> 2, 6) - .5) * .4, x, y); swE.set(x, y, c); return c; });
  const swM = new THREE.MeshStandardMaterial({ map: texOf(swC.done()), emissiveMap: texOf(swE.done()), emissive: '#ffffff', emissiveIntensity: 1.6 });
  [-58, -47, -25, -14, -2, 10, 36, 48, 60, 72].forEach((x, i) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.6), swM); q.position.set(x, 1.6, -7.48); scene.add(q); shopWins.push(q); if (i % 2 === 0) { const L = new THREE.PointLight('#ffb870', 6, 8, 2); L.position.set(x, 1.8, -6.2); scene.add(L); } });

  // —— viaduct (elevated railway across the street) + canal + bridge ——
  const VX = 23;
  const via = new THREE.Group(); scene.add(via);
  { const deck = mesh(new THREE.BoxGeometry(6, 1.2, 120).translate(VX, 7.2, -20), mBr); via.add(deck);
    for (let z = -78; z <= 40; z += 9) { if (Math.abs(z - .5) < 6) continue; via.add(mesh(new THREE.BoxGeometry(5.6, 6.6, 1.4).translate(VX, 3.3, z), mBr)); }
    // steel span over the street
    const steel = mat((() => { const P = new PX(48, 24), R = ramp(['#1e2a2a', '#2e4040', '#40585a', '#567476']); P.fill((x, y) => R(.5 + ((x % 8 < 2) ? .3 : 0) - (y > 20 ? .3 : 0), x, y)); return P.done(); })());
    via.add(mesh(new THREE.BoxGeometry(6.4, 1.4, 14).translate(VX, 7.0, 0), steel));
    for (const x of [VX - 3.1, VX + 3.1]) via.add(mesh(new THREE.BoxGeometry(.2, 1.2, 120).translate(x, 8.3, -20), steel));
  }
  const train = new THREE.Group(); scene.add(train);
  const trainM = mat((() => { const P = new PX(96, 24), R = ramp(['#6a4a08', '#b88a14', '#f0c020', '#ffd84a']), G = ramp(['#141820', '#22303e', '#36485e']); P.fill((x, y) => { if (y > 6 && y < 14 && x % 16 > 2 && x % 16 < 14) return G(.5 + (y < 9 ? .3 : 0), x, y); return R(.55 + (y < 3 ? .3 : 0) - (y > 20 ? .3 : 0), x, y); }); return P.done(); })());
  const trainWin = [];
  for (let i = 0; i < 4; i++) { const c = mesh(new THREE.BoxGeometry(2.6, 3.0, 12).translate(VX, 9.4, i * 12.6), trainM); train.add(c);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(.1, .1), new THREE.MeshBasicMaterial()); trainWin.push(w); }
  const trainG = glow('#fff2c8', 3, .8); train.add(trainG);
  // canal: water strip under a small bridge, granite walls
  const CX0 = 30, CX1 = 36;
  const W = sea(200, { ppm: 9, deep: '#22323e', shallow: '#3a5060', crest: '#7890a4' }); W.mesh.scale.set(.03, 1, 1); W.mesh.position.set(33, -2.4, -20); scene.add(W.mesh);
  const granite = mat(cobbles(64, 64, { seed: 6, cell: 10, cols: ['#2a2a30', '#3c3c44', '#50505a', '#66666e', '#7a7a82'] }));
  for (const x of [CX0, CX1]) scene.add(mesh(new THREE.BoxGeometry(.6, 2.6, 200).translate(x, -1.3, -20), granite));
  // the street deck over the canal is already the road box; railings on the bridge
  const railM = new THREE.MeshStandardMaterial({ color: '#2a3a3a', roughness: .5, metalness: .4 });
  for (const z of [-7.2, 7.4]) { const r = new THREE.Mesh(new THREE.BoxGeometry(6.4, .08, .08), railM); r.position.set(33, 1.05, z); scene.add(r); for (let x = 30; x <= 36; x += .5) { const p = new THREE.Mesh(new THREE.BoxGeometry(.05, 1.05, .05), railM); p.position.set(x, .52, z); scene.add(p); } }
  // cut the road/sidewalk over the canal visually: dark gap either side of the bridge (canal banks)
  for (const [z0, z1] of [[-200, -7.6], [7.7, 200]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(5.4, .6, z1 - z0), new THREE.MeshStandardMaterial({ color: '#1a2228' })); m.position.set(33, -2.6, (z0 + z1) / 2); scene.add(m); }

  // —— Frau Ahrens' building on the south side, with a door and a hallway behind it ——
  const AX = 56, AZ = 7.7;
  block(46, 52, AZ, 12, 5, 3, { south: true }); block(60, 70, AZ, 12, 4, 1, { south: true });
  const ah = new THREE.Group(); scene.add(ah);
  {
    const fM = facM[4];
    // front wall with a door opening (x 55.3..56.7, h 2.7)
    const fw = (x0, x1, y0, y1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, .5); g.translate((x0 + x1) / 2, (y0 + y1) / 2, AZ + .25); ah.add(mesh(g, fM, { ov: 0 })); };
    fw(52, 55.3, 0, 17.6); fw(56.7, 60, 0, 17.6); fw(55.3, 56.7, 2.7, 17.6);
    const cor = box(8.3, .35, 12.3, rM); cor.position.set(56, 17.6, AZ + 6); ah.add(cor);
    // side and back walls (closed volume behind)
    ah.add(mesh(new THREE.BoxGeometry(8, 17.6, 11.5).translate(56, 8.8, AZ + 6.25), fM));
    // stone step + door frame
    const st = box(2.2, .18, .7, granite); st.position.set(AZ ? 56 : 0, 0, AZ - .25); ah.add(st);
    const frM = mat(woodPlanks(48, 48, { pw: 48, nails: false, seed: 3, cols: ['#1e140e', '#34241a', '#4a3424'] }));
    for (const x of [55.2, 56.8]) { const f = box(.2, 2.8, .2, frM); f.position.set(x, 0, AZ - .05); ah.add(f); }
    const lt = box(1.8, .2, .2, frM); lt.position.set(56, 2.7, AZ - .05); ah.add(lt);
    // transom window above the door, lit when the hall light goes on
    // bell plate
    const bp = new THREE.Mesh(new THREE.PlaneGeometry(.22, .4), new THREE.MeshStandardMaterial({ color: '#b8a070', metalness: .7, roughness: .4 })); bp.position.set(57.1, 1.35, AZ - .02); bp.rotation.y = Math.PI; ah.add(bp);
  }
  // hallway interior (inside the closed volume, visible through the doorway)
  const hallM = mat((() => { const P = new PX(48, 48), R = ramp(['#4a3a2e', '#6a5444', '#8a7058', '#a88c70']); P.fill((x, y) => R(.55 + (y > 30 ? -.15 : 0) + (fbm(x * .1, y * .1, 5) - .5) * .3, x, y)); return P.done(); })());
  const hall = new THREE.Group(); scene.add(hall);
  hall.add(mesh(new THREE.BoxGeometry(2.6, .1, 6).translate(56, .05, AZ + 3.4), mat(cobbles(48, 48, { seed: 8, cell: 4, cols: ['#3a2a22', '#5a3e30', '#7a5644', '#9a7258'] })), { cast: false }));
  for (const x of [54.75, 57.25]) hall.add(mesh(new THREE.BoxGeometry(.1, 3.2, 6).translate(x, 1.6, AZ + 3.4), hallM));
  hall.add(mesh(new THREE.BoxGeometry(2.6, 3.2, .1).translate(56, 1.6, AZ + 6.4), hallM));
  hall.add(mesh(new THREE.BoxGeometry(2.6, .1, 6).translate(56, 3.2, AZ + 3.4), hallM));
  const door = new THREE.Group(); { const d = box(1.35, 2.6, .1, frM2()); d.position.set(.675, 0, 0); door.add(d); } door.position.set(55.32, 0, AZ + .3); scene.add(door);
  function frM2() { return mat(woodPlanks(48, 48, { pw: 8, len: 96, nails: false, seed: 9, cols: ['#2a1810', '#4a2c1c', '#6a4028', '#7e5032'] })); }
  const hallL = new THREE.PointLight('#ffd08a', 0, 14, 1.6); hallL.position.set(56, 2.7, AZ + 2.0); hallL.castShadow = true; hallL.shadow.mapSize.set(1024, 1024); hallL.shadow.bias = -.003; hallL.shadow.camera.near = .1; scene.add(hallL);
  const hallBulb = glow('#ffd8a0', 1.2, 1); hallBulb.position.set(56, 3.0, AZ + 2.5); scene.add(hallBulb);
  const doorSpill = new THREE.PointLight('#ffcc88', 0, 9, 2); doorSpill.position.set(56, 2.2, AZ - .9); scene.add(doorSpill);

  // —— street furniture: bare trees, street lamps, bike racks (south sidewalk) ——
  const treeC = new PX(72, 110), TR = ramp(['#141012', '#241c1a', '#3a2e28', '#4e4036']);
  (function branch(x, y, a, len, w, d) { if (d > 6 || len < 3) return; const x2 = x + Math.cos(a) * len, y2 = y - Math.sin(a) * len; for (let k = 0; k < w; k++) treeC.line(x + k, y, x2 + k * .5, y2, TR(.3 + d * .08, x, y)); const R2 = mulberry(d * 31 + (x | 0)); branch(x2, y2, a + .35 + R2() * .3, len * .72, Math.max(1, w - 1), d + 1); branch(x2, y2, a - .35 - R2() * .3, len * .7, Math.max(1, w - 1), d + 1); if (R2() > .5) branch(x2, y2, a + (R2() - .5) * .3, len * .6, 1, d + 2); })(34, 110, Math.PI / 2, 30, 4, 0);
  // a few last leaves (ochre)
  const RL = mulberry(4); for (let i = 0; i < 70; i++) { const x = 8 + RL() * 56 | 0, y = 8 + RL() * 60 | 0; if (treeC.get(x, y) || RL() > .5) treeC.set(x, y, RL() > .5 ? [176, 120, 40] : [140, 84, 30]); }
  const treeT = texOf(treeC.done());
  const trees = [];
  for (let x = -76; x < 80; x += 10.5) { if (x > 28 && x < 38) continue; if (x > 45 && x < 71) continue; const t = billboard(treeT, 72 * .1, 110 * .1, { shadow: true }); t.position.set(x, 0, 6.6); scene.add(t); trees.push(t); }
  const lampM = new THREE.MeshStandardMaterial({ color: '#1e2426', roughness: .6, metalness: .4 });
  const streetLamps = [];
  for (let x = -71; x < 80; x += 15) { if (x > 28 && x < 38) continue; const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(.07, .1, 5, 6).translate(0, 2.5, 0), lampM); p.castShadow = true; g.add(p);
    const head = new THREE.Mesh(new THREE.BoxGeometry(.5, .3, .5), new THREE.MeshStandardMaterial({ color: '#2a2a20', emissive: '#ffd28a', emissiveIntensity: 0 })); head.position.y = 5.1; g.add(head);
    const gl = glow('#ffcc80', 1.6, 1); gl.position.y = 4.9; gl.material.opacity = 0; g.add(gl);
    g.position.set(x, 0, 7.4); scene.add(g); streetLamps.push({ head, gl }); }

  // —— cars: a jam on both lanes ——
  const CARC = [['#1a1e26', '#2a3240', '#3e4a5c', '#56647a'], ['#2a2a2c', '#44444a', '#62626a', '#86868e'], ['#3a1a1a', '#5a2626', '#7a3434', '#9a4848'], ['#1a2a22', '#284036', '#3a5a4c', '#527a66'], ['#3a3a3e', '#5a5a60', '#7e7e86', '#a8a8b0'], ['#2a2416', '#4a3e26', '#6a5a3a', '#8a7a54']];
  const carMs = CARC.map(c => mat(carTex(c))), glassM = new THREE.MeshStandardMaterial({ color: '#202a36', roughness: .2, metalness: .3 });
  const tailM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, .35, .25) }), headM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.4, 2.0) });
  const cars = [], RC = mulberry(77);
  function car(x, z, dir, k) {
    const g = new THREE.Group(), L = 4.2 + RC() * .6, isVan = RC() > .78, Hh = isVan ? 2.2 : 1.45;
    const body = box(L, isVan ? 1.9 : .9, 1.8, carMs[k % carMs.length]); body.position.y = .28; g.add(body);
    if (!isVan) { const cab = box(L * .52, .62, 1.6, glassM); cab.position.set(-L * .05, 1.18, 0); g.add(cab); const rf = box(L * .5, .08, 1.62, carMs[k % carMs.length]); rf.position.set(-L * .05, 1.8, 0); g.add(rf); }
    for (const zz of [-.68, .68]) { const tl = new THREE.Mesh(new THREE.BoxGeometry(.06, .16, .3), tailM); tl.position.set(-L / 2 - .02, .9, zz); g.add(tl); const hl = new THREE.Mesh(new THREE.BoxGeometry(.06, .14, .3), headM); hl.position.set(L / 2 + .02, .82, zz); g.add(hl); }
    const wM = new THREE.MeshStandardMaterial({ color: '#111114' }); for (const xx of [-L * .32, L * .32]) for (const zz of [-.86, .86]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .22, 10).rotateX(Math.PI / 2), wM); w.position.set(xx, .34, zz); g.add(w); }
    const tg = glow('#ff3a2a', 1.4, .9); tg.position.set(-L / 2 - .3, .95, 0); g.add(tg);
    g.rotation.y = dir > 0 ? 0 : Math.PI; g.position.set(x, 0, z); scene.add(g); cars.push({ g, x, z, dir, L, ph: RC() * 6, tg }); return g;
  }
  for (let x = -70, k = 0; x < 28; x += 5.4 + RC() * 1.6, k++) car(x, 1.25, 1, k);
  for (let x = -66, k = 3; x < 28; x += 5.6 + RC() * 1.8, k++) car(x, -2.0, -1, k);
  for (let x = 40, k = 1; x < 80; x += 6 + RC() * 2, k++) { if (x > 44 && x < 66) continue; car(x, 1.25, 1, k); if (RC() > .4) car(x + 2.5, -2.0, -1, k + 2); }

  // —— the city around (for the pull-back): blocks on a grid, windows as instances that light up one by one ——
  const city = new THREE.Group(); scene.add(city);
  const RCity = mulberry(91), winPos = [];
  for (let gx = -6; gx <= 6; gx++) for (let gz = -6; gz <= 6; gz++) {
    const cx = gx * 34, cz = gz * 34 - 30;
    if (Math.abs(cx) < 85 && cz > -40 && cz < 30) continue;   // leave the Kiez itself free
    if (gx === 1 && Math.abs(gz) < 3) continue;   // the canal corridor
    const w = 22 + RCity() * 6, d = 22 + RCity() * 6, f = 4 + Math.floor(RCity() * 3), h = f * 3.5 + .6;
    const b = mesh(new THREE.BoxGeometry(w, h, d).translate(cx, h / 2, cz), facM[(gx + gz + 20) % 5], { cast: false, recv: false }); city.add(b);
    const cr = mesh(new THREE.BoxGeometry(w + .3, .35, d + .3).translate(cx, h, cz), rM, { cast: false, recv: false }); city.add(cr);
    for (const s of [-1, 1]) for (let fl = 0; fl < f; fl++) for (let bx = -w / 2 + 1.5; bx < w / 2 - 1; bx += BAY) winPos.push([cx + bx, fl * 3.5 + 1.85, cz + s * (d / 2 + .05), s]);
  }
  // windows of the Kiez rows too
  blocks.forEach(B => { const f = Math.round((B.h - .6) / 3.5); for (let fl = 1; fl < f; fl++) for (let bx = B.x0 + 1.5; bx < B.x1 - 1; bx += BAY) winPos.push([bx, fl * 3.5 + 1.85, B.z + (B.south ? -.06 : .06), B.south ? -1 : 1]); });
  const NW = winPos.length;
  const wGeo = new THREE.PlaneGeometry(1.1, 1.6), wMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 1, fog: true });
  const wins = new THREE.InstancedMesh(wGeo, wMat, NW); wins.frustumCulled = false;
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S1 = new THREE.Vector3(1, 1, 1), P1 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const winOn = new Float32Array(NW), winCol = [];
  winPos.forEach(([x, y, z, s], i) => { Q.setFromAxisAngle(up, s > 0 ? 0 : Math.PI); P1.set(x, y, z); M4.compose(P1, Q, S1); wins.setMatrixAt(i, M4);
    const dist = Math.hypot(x - AX, z - AZ); winOn[i] = T.windows + dist / 34 * .5 + h2(i, 3, 5) * 1.6;   // waves outward from Frau Ahrens' door
    winCol.push(new THREE.Color().setHSL(.08 + h2(i, 1, 2) * .05, .85, .55 + h2(i, 2, 2) * .15)); wins.setColorAt(i, new THREE.Color(0, 0, 0)); });
  scene.add(wins);
  // TV tower silhouette, far away to the south (the pull-back looks that way)
  const tower = new THREE.Group(); { const tm = new THREE.MeshStandardMaterial({ color: '#5a6270', roughness: .9 }); tower.add(new THREE.Mesh(new THREE.CylinderGeometry(3, 6, 200, 12).translate(0, 100, 0), tm)); const ball = new THREE.Mesh(new THREE.SphereGeometry(16, 16, 12), new THREE.MeshStandardMaterial({ color: '#8a929c', metalness: .5, roughness: .4 })); ball.position.y = 210; tower.add(ball); tower.add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1.5, 70, 8).translate(0, 260, 0), tm)); const tip = glow('#ff4a3a', 14, 1); tip.position.y = 296; tower.add(tip); tower.userData.tip = tip; }
  tower.position.set(-120, 0, 520); scene.add(tower);

  // —— map overlay: the route as a coral ribbon on the ground ——
  const routePts = [[-36, -7], [-36, 3.8], [54.5, 3.8], [56, 6.9]].map(([x, z]) => new THREE.Vector3(x, .25, z));
  const curve = new THREE.CatmullRomCurve3(routePts, false, 'catmullrom', .05);
  const rGeo = new THREE.TubeGeometry(curve, 200, .55, 6, false), rMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff6b4a').multiplyScalar(1.6), fog: false });
  const route = new THREE.Mesh(rGeo, rMat); route.renderOrder = 4; scene.add(route);
  const pins = routePts.filter((_, i) => i === 0 || i === 3).map(p => { const g = glow(new THREE.Color('#ff6b4a'), 6, 1.4); g.position.copy(p).setY(1.2); scene.add(g); return g; });
  const dotG = glow('#ffe2d8', 3.5, 1.6); scene.add(dotG);

  // —— cast ——
  const courier = makeChar('courier'), bike = makeChar('bike'), pharm = makeChar('pharm'), lady = makeChar('lady');
  [courier, bike, pharm, lady].forEach(c => scene.add(c.root));
  const bikeLamp = new THREE.PointLight('#fff0c8', 3, 7, 2); scene.add(bikeLamp); const bikeG = glow('#fff0c8', .7, 1); scene.add(bikeG);

  // —— weather ——
  const R = rain(1600, [-30, 0, -14, 30, 22, 16], { speed: 20, len: .8, opacity: .32, color: '#c4d2e4' }); scene.add(R);
  const splash = particles(260, (i, t, o) => { const k = h2(i, 7, 1), ph = (t * 2.2 + k * 9) % 1; o.x = (h2(i, 2, 3) - .5) * 60; o.z = (h2(i, 3, 3) - .5) * 20; o.y = .05 + ph * .15; o.a = (1 - ph) * .5; o.s = .06; o.r = .8; o.g = .85; o.b = .95; }, { soft: 1 }); scene.add(splash);

  // —— cameras per shot (local time from shot start) ——
  const cams = {
    pharmacy: { p: track([[0, [-31.6, 4.6, -1.8]], [5, [-32.4, 4.3, -2.6]]]), l: track([[0, [-36, 1.0, -10.8]], [5, [-36.2, 1.0, -10.6]]]), fov: 34 },
    map: { p: track([[0, [-32.4, 4.3, -2.6]], [1.2, [-18, 40, 18]], [2.6, [8, 118, 16]], [4, [9, 124, 15]]]), l: track([[0, [-36.2, 1.0, -10.6]], [1.2, [-22, 0, -4]], [2.6, [8, 0, 14]], [4, [9, 0, 13.5]]]), fov: 34 },
    jam: null, viaduct: null, door: null, hall: null,
    city: { p: track([[0, [59.4, 4.0, -1.4]], [2.2, [58, 26, -5]], [5.5, [66, 80, -70]], [8, [74, 108, -150]]]), l: track([[0, [56, 1.2, 6.4]], [2.2, [56, 3, 10]], [5.5, [40, 0, 60]], [8, [30, 0, 110]]]), fov: 34 },
    title: { p: track([[0, [74, 108, -150]], [6, [78, 112, -160]]]), l: track([[0, [30, 0, 110]], [6, [28, 0, 116]]]), fov: 34 },
  };
  const bikeX = t => {   // bike x over time (shots 3–5)
    if (t < T.ride0) return -33;
    if (t < 17) return lerp(-28, 14, (t - 9) / 8);
    if (t < 23) return lerp(14, 40, (t - 17) / 6);
    return lerp(40, 54.5, eo(seg(t, 23, T.stop)) * .9 + seg(t, 23, T.stop) * .1);
  };

  const _v = new THREE.Vector3();
  function update(t, shot, cam, post, renderer) {
    const lt = t - shot.a, id = shot.id;
    // camera
    let p, l, fov = 34;
    if (cams[id]) { p = cams[id].p(lt); l = cams[id].l(lt); fov = cams[id].fov; }
    else if (id === 'jam') { const bx = bikeX(t); p = [bx + 5.5, 7.2, 17.5]; l = [bx + 2.6, .6, 1.5]; fov = 32; }
    else if (id === 'viaduct') { const a = lerp(-1.05, .65, ss(lt / 6)); p = [VX + 2 + Math.sin(a) * 24, 10.5 - lt * .3, 3 + Math.cos(a) * 24]; l = [VX + 4 + lt * 1.2, 2.2, 1.5]; fov = 34; }
    else if (id === 'door') { const k = eio(seg(lt, 0, 2.6)); p = [lerp(51, 57.6, k), lerp(6.5, 2.3, k), lerp(-5, .6, k)]; l = [lerp(52, 56.1, k), lerp(.8, 1.25, k), lerp(4, 6.6, k)]; fov = 34; }
    else if (id === 'hall') { p = [59.6 - lt * .08, 4.1, -1.2 - lt * .05]; l = [56, 1.15, 6.4]; fov = 34; }
    cam.up.set(0, 1, 0); if (id === 'map' && lt > 1.4) cam.up.set(0, 0, -1); else if (id === 'map') cam.up.set(0, 1, -ss(seg(lt, .4, 1.4))).normalize();
    cam.position.set(...p); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(...l);
    // light key follows the area we look at
    sun.target.position.set(l[0], 0, l[2]); sun.position.set(l[0] - 30, 50, l[2] + 40);

    // —— time of day: overcast afternoon → dusk in the pull-back ——
    const dusk = id === 'city' ? ss(seg(lt, 0, 6)) : id === 'title' ? 1 : 0;
    hemi.intensity = lerp(1.35, .38, dusk); sun.intensity = lerp(1.25, .12, dusk);
    hemi.color.set('#a4b4cc').lerp(new THREE.Color('#6a6aa8'), dusk);
    SK.u.top.value.set('#5f7290').lerp(new THREE.Color('#1a2048'), dusk); SK.u.mid.value.set('#8a9ab0').lerp(new THREE.Color('#5a4a7a'), dusk); SK.u.hor.value.set('#b5bcc4').lerp(new THREE.Color('#e88a60'), dusk);
    scene.fog.color.set('#8d9aac').lerp(new THREE.Color('#4a4462'), dusk); scene.fog.density = id === 'city' || id === 'title' ? lerp(.0052, .0024, ss(seg(lt + (id === 'title' ? 8 : 0), 0, 5))) : .0052;
    renderer.toneMappingExposure = lerp(id === 'door' ? 1.4 : id === 'hall' ? 1.22 : 1.12, 1.25, dusk);
    if (id === 'map') { scene.fog.density = .0014; renderer.toneMappingExposure = 1.32; }
    streetLamps.forEach((L, i) => { const on = id === 'city' || id === 'title' ? ss(seg(t, 32 + i * .25, 32.6 + i * .25)) : 0; L.head.material.emissiveIntensity = on * 4; L.gl.material.opacity = on; });
    // window lights: on one by one (city shot); during the day only a few warm ones
    const wk = (id === 'city' || id === 'title');
    for (let i = 0; i < NW; i++) { const on = wk ? ss(seg(t, winOn[i], winOn[i] + .25)) : (h2(i, 9, 9) > .9 ? .35 : 0); const c = winCol[i]; wins.setColorAt(i, _v.set(c.r * on * 2.2, c.g * on * 2.2, c.b * on * 2.2)); }
    wins.instanceColor.needsUpdate = true;
    tower.userData.tip.material.opacity = .5 + .5 * Math.sin(t * 3);

    // practicals
    const fk = flick(t, 2) * .3 + .7;
    shopL.intensity = 22 * (1 - dusk * .2); crossG.material.opacity = .8 + .2 * Math.sin(t * 2);
    // cars creep in the jam (2-s stop-and-go), tail lights brighten when braking
    cars.forEach(c => { const creep = c.x < 28 ? Math.max(0, Math.sin(t * .8 + c.ph)) * .25 : (t * 3 + c.ph * 10) % 3 * 0; c.g.position.x = c.x + c.dir * creep; c.tg.material.opacity = .7 + .3 * (creep < .05 ? 1 : 0); });
    // train crosses the viaduct (shot 4)
    const tz = lerp(-80, 70, seg(t, T.train - 3, T.train + 4.5)); train.position.set(0, 0, tz); trainG.position.set(VX, 9.4, 50); train.visible = t > 13 && t < 23;
    // canal water
    W.u.t.value = t; W.u.camPos.value.copy(cam.position); W.u.fogColor.value.copy(scene.fog.color); W.u.fogDensity.value = scene.fog.density;
    // rain: from T.rain until the hall shot, then a drizzle that stops
    const rainK = clamp((t - T.rain) / 2) * (t < 31 ? 1 : 1 - seg(t, 31, 34));
    R.visible = rainK > .01; R.material.opacity = .32 * rainK; splash.visible = rainK > .2;
    const rc = cam.position.clone().add(new THREE.Vector3(0, 0, 0)); R.position.set(l[0], 0, l[2]); R.userData.update(t, [-4, 0]); splash.position.set(l[0], 0, l[2]); splash.userData.update(t);

    // map route ribbon
    const mapK = id === 'map' ? 1 : 0; route.visible = pins[0].visible = pins[1].visible = dotG.visible = id === 'map';
    if (mapK) { const k = ss(seg(t, T.route0, T.route1)); rGeo.setDrawRange(0, Math.floor(rGeo.index.count * k / 3) * 3); pins[1].material.opacity = ss(seg(t, T.route1 - .3, T.route1)); const pp = curve.getPointAt(Math.min(.999, k)); dotG.position.copy(pp).setY(1.4); pins.forEach(g => g.scale.setScalar(6 + Math.sin(t * 6) * .6)); }

    // —— blocking ——
    hall.visible = door.visible = true;
    courier.root.visible = bike.root.visible = pharm.root.visible = lady.root.visible = false;
    const step = Math.floor(t * 8) % 4, ride = Math.floor(t * 9) % 4;
    if (id === 'pharmacy') {
      pharm.root.visible = courier.root.visible = true;
      pharm.root.position.set(-37.3, 0, -11.2); pharm.face(cam);
      const pf = t < T.give - .4 ? (Math.floor(t * 8) % 2 ? 'talk' : 'idle0') : t < T.take ? 'give' : (Math.floor(t * 1.5) % 2 ? 'idle1' : 'giveE');
      pharm.frame(t > 4.2 ? 'idle0' : pf);
      let cx = -35.1, cz = -11.0, cf = t < T.give ? (Math.floor(t * 1.5) % 2 ? 'idle1' : 'idle0') : t < T.walkOut ? 'give' : 'w' + step, flip = true;
      if (t > 4.6 && t < 4.7) cf = 'blink';
      if (t >= T.walkOut) { const k = (t - T.walkOut); cx = -35.1 + k * .5; cz = -11.0 + k * 1.6; flip = false; cf = 'w' + step; }
      courier.root.position.set(cx, 0, cz); courier.face(cam, flip); courier.frame(cf);
      front.position.set(-35.6, 1.6, -8.6); front.intensity = 3;
    } else if (id === 'map') {
      bike.root.visible = true; bike.root.position.set(-36 + seg(t, T.route0, T.route1) * 4, 0, 3.8); bike.face(cam); bike.frame('r' + ride);
      front.intensity = 0;
    } else if (id === 'jam' || id === 'viaduct' || (id === 'door' && t < T.stop)) {
      bike.root.visible = true; const bx = bikeX(t); bike.root.position.set(bx, 0, 3.8); bike.face(cam); bike.frame(t < T.stop - .3 || id !== 'door' ? 'r' + ride : 'stop');
      front.position.set(bx + .5, 1.8, 6.5); front.intensity = 3.5;
    } else if (id === 'door' || id === 'hall' || id === 'city') {
      bike.root.visible = true; bike.root.position.set(54.2, 0, 3.8); bike.face(cam, false); bike.frame('parked');
      courier.root.visible = true;
      let cx, cz, cf, flip = false;
      if (t < 24.0) { cx = 55.0; cz = 4.4; cf = 'idle0'; }
      else if (t < 24.8) { const k = seg(t, 24.0, 24.8); cx = lerp(55, 55.6, k); cz = lerp(4.4, 6.2, k); cf = 'w' + step; }
      else if (t < 26.0) { cx = 55.6; cz = 6.2; cf = t > 24.95 && t < 25.5 ? 'ring' : 'idle0'; }
      else if (t < T.handover) { cx = 55.4; cz = 6.3; cf = t > 27.3 ? 'give' : (Math.floor(t * 1.5) % 2 ? 'idle1' : 'idle0'); }
      else { cx = 55.4; cz = 6.3; cf = t < 28.6 ? 'giveE' : t < 29.6 ? 'smile' : (Math.floor(t * 4) % 2 ? 'wave0' : 'wave1'); }
      if (id === 'city') { cx = 55.4; cz = 6.3; cf = Math.floor(t * 4) % 2 ? 'wave0' : 'wave1'; }
      courier.root.position.set(cx, 0, cz); courier.face(cam, flip); courier.frame(cf);
      if (t >= T.open - .1) { lady.root.visible = true; lady.root.position.set(56.5, .18, 7.25); lady.face(cam, true);
        const lf = t < T.handover - .6 ? (Math.floor(t * 1.5) % 2 ? 'idle1' : 'idle0') : t < T.handover ? 'take' : t < 28.6 ? 'takeB' : (Math.floor(t * 1.2) % 2 ? 'hug' : 'hug1'); lady.frame(lf); }
      front.position.set(cx + 1.2, 1.7, cz - 2.4); front.intensity = 2.6;
    }
    // bike headlamp
    bikeLamp.visible = bikeG.visible = bike.root.visible && !(id === 'door' && t > T.stop) && id !== 'hall' && id !== 'city';
    if (bikeLamp.visible) { const bp = bike.root.position; bikeLamp.position.set(bp.x + 1.4, .9, bp.z + .5); bikeG.position.set(bp.x + 1.25, 1.12, bp.z + .1); }

    // door + hall light: the shadows jump
    const open = ss(seg(t, T.open, T.open + .7)); door.rotation.y = -open * 1.6;
    const hl = t < T.hallLight ? 0 : t < T.hallLight + .08 ? .6 : t < T.hallLight + .14 ? .15 : 1;
    hallL.intensity = 26 * hl; hallBulb.material.opacity = hl; doorSpill.intensity = 10 * hl * open;
    if (id === 'city' || id === 'title') { hallL.intensity = 26; doorSpill.intensity = 10; hallBulb.material.opacity = 1; }

    // focus: on the hero (or a fixed distance for map/city)
    const subj = id === 'pharmacy' ? new THREE.Vector3(-36.2, 1, -11.1) : bike.root.visible && (id === 'jam' || id === 'viaduct') ? bike.root.position.clone().setY(1) : id === 'map' ? new THREE.Vector3(9, 0, 0) : courier.root.visible && id !== 'city' ? courier.root.position.clone().setY(1) : new THREE.Vector3(l[0], l[1], l[2]);
    post.dof.focus = cam.position.distanceTo(subj); post.dof.aper = id === 'map' ? 120 : id === 'city' || id === 'title' ? 200 : 330; post.dof.maxCoc = 22;
    post.bloom.strength = .5 + dusk * .35; post.bloom.threshold = lerp(.9, .72, dusk);
    post.vig.uniforms.warm.value = lerp(-.04, .12, dusk);
  }
  return { scene, update, bikeX };
}
