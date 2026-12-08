// Kurbel – "Noch heute" (2.5D Pixel Art)
import * as THREE from 'three';
import { makePost } from './post_ts.js';
import { DUR, SHOTS, shotAt } from './story.js';
import { buildKiez } from './kiez.js';
import { drawOverlay, overlayReady } from './ui.js';

const W = 1920, H = 1080, Q = new URLSearchParams(location.search);
const SS = +(Q.get('ss') ?? 2);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const camera = new THREE.PerspectiveCamera(34, W / H, .3, 2500);
const S = buildKiez();
const post = makePost(renderer, S.scene, camera, W, H, { ssaa: SS });
const V = post.vig.uniforms;
if (Q.has('nobloom')) post.bloom.enabled = false;
renderer.domElement.style.width = W + 'px'; renderer.domElement.style.height = H + 'px';
await overlayReady();

// tilt-shift: always on in this film (the toy-city look is the point); the band follows the hero, wide shots use fixed heights
const TILT = !Q.has('notilt'), TILT_C = { map: .5, city: null, title: .42 };
const _v = new THREE.Vector3();
function tiltCenter(shot) {
  if (TILT_C[shot.id] != null) return TILT_C[shot.id];
  let w = null; S.scene.traverse(o => { if (o.visible && o.userData.char && (o.userData.char === 'courier' || o.userData.char === 'bike') && !w) w = o; });
  if (shot.id === 'city' || !w) return .45;
  camera.updateMatrixWorld(); w.getWorldPosition(_v); _v.y += .8; _v.project(camera);
  return Math.min(.8, Math.max(.2, _v.y * .5 + .5));
}
// test cut: ?test=1 plays shot 3 (9–17 s) then the title (39–45 s) as a 14-s film
const TEST = Q.has('test');
window.DUR = TEST ? 14 : DUR;
window.render = tt => {
  const t = TEST ? (tt < 8 ? 9 + tt : 39 + (tt - 8)) : tt;
  const shot = shotAt(t);
  post.vig.uniforms.fade.value = 1; post.bloom.strength = .5; post.bloom.threshold = .88; post.bloom.radius = .7;
  V.warm.value = 0; V.sat.value = 1.08; V.amt.value = .6; V.contrast.value = .2;
  S.update(t, shot, camera, post, renderer);
  if (TILT) { post.dof.tiltAmt = shot.id === 'map' ? 22 : 17; post.dof.tiltC = tiltCenter(shot); post.dof.tiltW = shot.id === 'map' ? .12 : .08; post.dof.tiltF = .3; post.dof.maxCoc = Math.max(post.dof.maxCoc, 24); V.sat.value *= 1.12; V.contrast.value = .26; }
  if (Q.has('nodof')) post.dof.maxCoc = 0;
  post.composer.render();
  drawOverlay(t, shot);
};
window.READY = true;
