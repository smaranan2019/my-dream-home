// Path-traced photos of the Sculta rooms: stills.html?shot=kitchen&samples=400
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { WebGLPathTracer, GradientEquirectTexture, DenoiseMaterial } from 'three-gpu-pathtracer';
import { dress, garden } from './surfaces.js';

// `hide` removes the walls behind the camera so light and lens have room
const sliders = ['slider_laundry', 'slider_laundry_a', 'slider_laundry_b', 'slider_laundry_c', 'slider_glass_a', 'slider_glass_b', 'slider_glass_c', 'slider_hall', 'slider_hall_a', 'slider_hall_glass'];
const back = ['wall_s', 'lime_music', 'door_front', 'frames_s'], left = ['wall_w', 'frames_w', 'wall_wet', 'wall_guest', 'wall_kit', 'wall_laundry', ...sliders];
const cinema = [5.8, 7.4].flatMap((z) => [8.5, 9.95, 11.4].map((x) => [x, 2.46, z, 14, 0.85])).concat([5.03, 5.63, 6.23, 6.83].map((z) => [7.29, 1.53, z, 0.9, 1.0])).concat([[14.2, 2.67, 7.28, 12, 0.8], [14.8, 0.84, 6.19, 0.8, 1.2]]);
const bedside = [8.72, 9.94, 11.26, 12.48].map((x) => [x, 2.47, 4.15, 9, 0.8]);
const feature = [9.44, 10.6, 11.85, 13.1].map((x) => [x, 2.48, 15.62, 10, 0.8]).concat([[11.3, 2.0, 13.75, 8, 1.2]]);
const SHOTS = {
  entry: { ev: 1.35, rooms: ['entry', 'art'], tank: true, eye: [6.1, 1.5, 12.6], at: [3.0, 1.02, 15.9], fov: 46, hide: ['wall_e', 'frames_e'], sun: [-3, 6, 9], fills: [[4, 14], [8, 13]] },
  kitchen: { rooms: ['kitchen', 'alley'], eye: [9.7, 1.75, 14.7], at: [5.0, 0.98, 11.25], fov: 42, hide: [...back, 'wall_e', 'frames_e'], sun: [9, 9, 9], fills: [[7, 12], [4.6, 11.6], [5, 7.4], [10, 10]] },
  living: { ev: 1.4, tone: '#ffe2c0', warm: true, spots: feature, rooms: ['living', 'gym', 'art'], eye: [6.9, 1.62, 15.05], at: [12.4, 0.86, 12.75], fov: 50, hide: left, sun: [7, 6, -3], fills: [[11.7, 13.7], [11, 10.2], [6.6, 13]] },
  music: { ev: 1.4, tone: '#ffe2c0', warm: true, spots: feature, rooms: ['living', 'art'], eye: [9.0, 1.5, 12.0], at: [11.5, 1.16, 16], fov: 56, hide: ['wall_gym', 'wall_beds', 'lime_bed'], sun: [7, 6, -4], fills: [[11.7, 13.7], [10, 10]] },
  gym: { rooms: ['gym'], eye: [17.3, 1.45, 11.3], at: [12.5, 1.13, 9.5], fov: 36, hide: [...back, 'wall_e', 'frames_e'], sun: [8, 7, 3], fills: [[13.4, 10.2], [10, 10.2], [5, 9]] },
  gymwindow: { rooms: ['gym'], eye: [8.6, 1.6, 12.2], at: [13.0, 1.05, 9.3], fov: 46, hide: [...back, ...left], sun: [9, 6, 3], fills: [[11, 10.6]] },
  alley: { rooms: ['alley'], eye: [3.9, 1.5, 8.9], at: [6.1, 1.0, 5.6], fov: 44, hide: [...back, ...left], sun: [-5, 9, 9], fills: [[5, 8], [5.2, 6.6], [2, 2.5], [9.5, 6.5]] },
  office: { rooms: ['office'], eye: [3.75, 1.7, 6.3], at: [1.65, 0.92, 2.1], fov: 50, hide: ['wall_hall', 'lime_office', ...left.slice(2)], sun: [4, 6, -6], fills: [[2, 2.6], [2.6, 5]] },
  master: { ev: 1.15, rooms: ['master', 'art'], spots: bedside, eye: [10.3, 1.5, -0.6], at: [11.0, 1.05, 4.2], fov: 54, hide: ['wall_n', 'frames_n', 'drapes_n', 'sheer_n'], sun: [8, 5, -1], warm: true, fills: [[11, 2.3]] },
  closet: { ev: 1.7, rooms: ['closet'], eye: [8.1, 1.45, 3.98], at: [4.0, 1.24, 3.96], fov: 50, hide: ['wall_mid', 'wall_beds', 'lime_bed'], sun: [6, 6, 1], warm: true, low: 2.6, fills: [[7.9, 3.98], [5.7, 3.98]] },
  lounge: { spots: bedside, rooms: ['master', 'art'], eye: [14.7, 1.75, 2.95], at: [9.2, 0.72, 1.75], fov: 54, hide: ['wall_e', 'frames_e'], sun: [6, 7, -8], fills: [[12.5, 2.4], [9, 2.4]] },
  massage: { ev: 1.2, rooms: ['master', 'art'], eye: [11.1, 1.3, 1.75], at: [8.4, 0.78, 1.12], fov: 40, hide: ['wall_e', 'frames_e'], sun: [5, 7, -8], fills: [[10, 2.4]] },
  bath: { ev: 1.2, rooms: ['bath'], eye: [5.42, 1.55, 4.75], at: [5.42, 1.0, 0.5], fov: 49, hide: ['wall_bath', 'wall_hall'], sun: [1, 6, -8], warm: true, fills: [[5.2, 1.6], [5.4, 3.6]] },
  guest: { ev: 1.25, rooms: ['guest'], eye: [2.62, 1.5, 15.0], at: [1.25, 1.02, 11.4], fov: 45, hide: ['wall_guest'], sun: [-8, 5, 1], warm: true, fills: [[1.7, 12.4], [2, 14.4]] },
  wet: { ev: 1.2, rooms: ['wet'], eye: [2.45, 1.6, 6.9], at: [0.95, 1.04, 10.3], fov: 52, hide: ['wall_laundry', ...sliders.slice(0, 7)], sun: [-8, 5, 1], fills: [[1.4, 9.2], [1.6, 7]] },
  laundry: { rooms: ['laundry'], eye: [2.35, 1.52, 8.35], at: [1.25, 1.12, 5.2], fov: 60, hide: [], sun: [-8, 5, 1], fills: [[1.5, 6.5], [1.5, 8.8]] },
  partner: { ev: 1.3, rooms: ['partner'], eye: [11.75, 1.5, 9.0], at: [9.1, 1.12, 5.2], fov: 54, hide: ['wall_gym', 'walls_lime'], sun: [9, 6, 1], warm: true, low: 2.45, spots: cinema, fills: [[12.9, 6.6]] },
  partnerbed: { ev: 1.3, rooms: ['partner', 'art'], eye: [7.6, 1.6, 7.75], at: [12.6, 0.85, 6.1], fov: 56, hide: ['wall_w', 'wall_wet', 'wall_hall'], sun: [9, 6, 1], warm: true, low: 2.45, spots: cinema, fills: [[12.9, 6.6]] },
};
const q = new URLSearchParams(location.search), name = q.get('shot') || 'kitchen', shot = SHOTS[name];
const N = +(q.get('samples') || 300), W = +(q.get('w') || 1600), H = Math.round(W * 0.625), note = document.getElementById('s');

const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = +(q.get('ev') || shot.ev || 1.08);
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene(), loader = new GLTFLoader();
for (const r of ['shell', 'doors', ...shot.rooms]) {
  const room = dress((await loader.loadAsync(`glb/${r}.glb`)).scene);
  room.children.filter((m) => shot.hide.includes(m.name)).forEach((m) => room.remove(m));
  // leave out doors that stand in a wall this shot removes
  if (r === 'doors' && (name === 'guest' || ['wall_hall', 'wall_mid', 'wall_bath'].some((w) => shot.hide.includes(w)))) continue;
  scene.add(room);
}
if (shot.tank) {
  const t = (await loader.loadAsync('fishtank.glb')).scene;
  t.position.set(6.6, 0, 15.6); t.rotation.y = Math.PI; scene.add(t);
}
const ceiling = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.1, 16.4), new THREE.MeshStandardMaterial({ color: '#f3eee4', roughness: 1 }));
ceiling.position.set(7.5, 2.75, 8); scene.add(ceiling);
const view = new THREE.MeshBasicMaterial({ map: garden() });
const outside = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: view.map, emissiveIntensity: 1.9 });
const north = new THREE.Mesh(new THREE.PlaneGeometry(26, 9), outside); north.position.set(8, 2, -5);
const east = new THREE.Mesh(new THREE.PlaneGeometry(26, 9), outside); east.position.set(20, 2, 6); east.rotation.y = -Math.PI / 2;
const south = north.clone(); south.position.set(5, 2, 21); south.rotation.y = Math.PI; if (!shot.hide.includes('wall_s')) scene.add(south);
const west = north.clone(); west.position.set(-5, 2, 8); west.rotation.y = Math.PI / 2; if (!shot.hide.includes('wall_w')) scene.add(west);
scene.add(north); if (!shot.hide.includes('wall_e')) scene.add(east);

const sky = new GradientEquirectTexture(); sky.topColor.set('#dfeaf5'); sky.bottomColor.set('#fbf7f0'); sky.update();
scene.environment = sky; scene.background = sky; scene.environmentIntensity = +(q.get('env') || 1.7);
const sun = new THREE.DirectionalLight('#ffecd2', +(q.get('sun') || 4.5));
const at = new THREE.Vector3(...shot.at);
sun.position.copy(at).add(new THREE.Vector3(...shot.sun)); sun.target.position.copy(at); scene.add(sun, sun.target);
// ceiling fill so rooms read bright, like a photographer's softbox
const fills = shot.fills || [[(shot.eye[0] + at.x) / 2, (shot.eye[2] + at.z) / 2]];
for (const [x, z] of fills) { const f = new THREE.RectAreaLight(shot.warm ? '#ffdfb4' : '#fffaf2', 4 / Math.sqrt(fills.length) + 0.6, shot.warm ? 1.6 : 2.6, 1.6); f.position.set(x, shot.low || 2.68, z); f.lookAt(x, 0, z); scene.add(f); }

// ceiling spots and niche lights: [x, height, depth, strength, cone]
for (const [x, y, z, power, cone] of shot.spots || []) { const l = new THREE.SpotLight(shot.tone || '#ffd29a', power, 0, cone, 0.9, 2); l.position.set(x, y, z); l.target.position.set(x, 0, z); scene.add(l, l.target); }

const camera = new THREE.PerspectiveCamera(shot.fov, W / H, 0.05, 60);
camera.position.set(...shot.eye); camera.lookAt(at); camera.updateMatrixWorld();
scene.updateMatrixWorld(true);

if (q.get('fast')) { renderer.render(scene, camera); note.textContent = 'done'; await save(); }
else {
  const pt = new WebGLPathTracer(renderer);
  pt.bounces = 6; pt.transmissiveBounces = 4; pt.filterGlossyFactor = 0.6; pt.tiles.set(3, 3); pt.minSamples = 1; pt.fadeDuration = 0; pt.renderDelay = 0; pt.textureSize.set(2048, 2048); pt.rasterizeScene = false;
  pt._pathTracer.material.setDefine('RANDOM_TYPE', +(q.get('rng') || 0)); // plain random numbers: the default pattern never averaged out
  pt.setScene(scene, camera);
  // one small tile at a time, waiting for the graphics chip, so the computer stays responsive
  const gl = renderer.getContext(), px = new Float32Array(4), chan = new MessageChannel();
  const breathe = () => new Promise((r) => { chan.port1.onmessage = r; chan.port2.postMessage(0); });
  while (pt.samples < N) {
    pt.renderSample();
    renderer.readRenderTargetPixels(pt.target, 0, 0, 1, 1, px);
    if (gl.isContextLost()) { note.textContent = 'graphics chip reset, nothing saved'; throw new Error('context lost'); }
    note.textContent = `${name}: ${Math.floor(pt.samples)} / ${N}`;
    await breathe();
  }
  const clean = new DenoiseMaterial({ map: pt.target.texture, sigma: 2.6, threshold: 0.07, kSigma: 1 });
  renderer.setRenderTarget(null); new FullScreenQuad(clean).render(renderer);
  await save();
}
async function save() {
  const blob = await new Promise((r) => renderer.domElement.toBlob(r, 'image/png'));
  const res = await fetch(`/save/${name}.png`, { method: 'POST', body: blob });
  note.textContent = res.ok ? `saved ${name}` : 'save failed';
  const next = (q.get('then') || '').split(',').filter(Boolean);
  if (next.length) { q.set('shot', next.shift()); q.set('then', next.join(',')); location.search = q; }
}
