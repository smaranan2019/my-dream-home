// The dream home: walk through it, spin it around, or read it as a floor plan.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { dress, garden } from './surfaces.js';
import { ROOMS, DOORS, SLIDERS, STILLS } from './plan.js';
import { WalkMap } from './walkmap.js';

const $ = (s) => document.querySelector(s), canvas = $('#view');
const touch = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const EYE = 1.6, FULL = 2.75, CUT = 1.25;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#e9dfcd');
const camera = new THREE.PerspectiveCamera(65, 1, 0.05, 120);

// ---- light: a soft room-shaped glow, one sun, and four lamps that follow you around
{
  const s = new THREE.Scene(), shell = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial({ color: '#cdbfa9', side: THREE.BackSide }));
  const panel = (c, k, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(shell); panel('#fff3df', 4, 6, 6, 0, 4.9, 0); panel('#eaf2e0', 3, 5, 5, 4.9, 1, 0); panel('#eaf2e0', 2, 5, 5, 0, 1, -4.9); panel('#8d6b48', 1, 9, 9, 0, -4.9, 0);
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(s, 0.04).texture; pmrem.dispose();
}
const sun = new THREE.DirectionalLight('#ffe9c8', 2.4);
sun.castShadow = true; sun.shadow.mapSize.setScalar(touch ? 2048 : 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 });
sun.target.position.set(7.5, 0, 8); scene.add(sun, sun.target);
const lamps = Array.from({ length: 4 }, () => { const l = new THREE.PointLight('#ffcf96', 0, 7, 1.6); l.userData.goal = 0; scene.add(l); return l; });

// ---- parts: everything that can be cut shares a "height" that flattens whatever is above it
const heights = {}, cutCache = new Map();
const height = (key) => (heights[key] ||= { value: FULL, goal: FULL });
function cuttable(material, key) {
  const id = material.uuid + key;
  if (cutCache.has(id)) return cutCache.get(id);
  const m = material.clone(), trim = key.endsWith('~'), h = height(key.replace('~', '')); // trim sits just under the cut line
  m.onBeforeCompile = (s) => { s.uniforms.cutAt = h; s.vertexShader = 'uniform float cutAt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y = min(transformed.y, cutAt' + (trim ? ' - 0.02' : '') + ');'); };
  m.customProgramCacheKey = () => (trim ? 'cut-trim' : 'cut');
  cutCache.set(id, m); return m;
}
const OUTER = { wall_n: 'north', frames_n: 'north', drapes_n: 'north', sheer_n: 'north', wall_e: 'east', frames_e: 'east', drapes_e: 'east', sheer_e: 'east', drapes: 'east', sheers: 'east', wall_s: 'south', frames_s: 'south', door_front: 'south', wall_w: 'west', frames_w: 'west' };
const CEILING = /^(tray_|tray$|raft|can_|bulb_|bed_can|bed_bulb|ceil_|ch_|cup_|tip_|tracks|spots|pend|rack_top|cove)/;
const LIVING_TRAY = /^tray(_books2?)?$/; // the coffee table tray is not a ceiling
const MOVING = /^(slider_(laundry|glass|hall)_)/;

const house = new THREE.Group(), ceiling = new THREE.Group(), map = new WalkMap(), moving = new Map(), rackParts = [];
scene.add(house, ceiling);
const buckets = new Map();
function put(mesh, group, key) {
  const id = `${group === ceiling ? 'c' : 'h'}|${key || ''}|${mesh.material.uuid}`;
  if (!buckets.has(id)) buckets.set(id, { group, key, material: mesh.material, list: [] });
  buckets.get(id).list.push(mesh.geometry);
}
function sort(room, mesh) {
  const n = mesh.name || '';
  if (room === 'shell') {
    if (MOVING.test(n) && n !== 'slider_laundry_a' && n !== 'slider_glass_a') { moving.set(n, mesh); return; }
    if (/^floor|^lime/.test(n)) { if (/^lime/.test(n)) return put(mesh, house, n === 'lime_music' ? 'south' : 'inner'); return put(mesh, house); }
    map.add(mesh.geometry); return put(mesh, house, OUTER[n] ? OUTER[n] + (/^wall/.test(n) ? '' : '~') : 'inner');
  }
  if (room === 'laundry' && /^(rack_bar|rack_end|rack_rope|hung)/.test(n)) { rackParts.push(mesh); return; }
  if (room === 'partner' && /^arm_/.test(n)) mesh.geometry.translate(0, 0, -0.2); // leaves room to walk past the sofa
  if (OUTER[n]) return put(mesh, house, OUTER[n] + '~');
  if (CEILING.test(n) && !(room === 'living' && LIVING_TRAY.test(n))) return put(mesh, ceiling);
  if (n === 'mirror_wall') return; // a real reflection is added below
  map.add(mesh.geometry);
  if (room === 'art') { mesh.geometry.computeBoundingBox(); return put(mesh, house, mesh.geometry.boundingBox.min.z > 15 ? 'south' : 'inner'); }
  if (n === 'mirror_frame') return put(mesh, house, 'inner');
  if (room === 'entry') { mesh.geometry.computeBoundingBox(); return put(mesh, house, mesh.geometry.boundingBox.max.y > 1.3 && mesh.geometry.boundingBox.max.z > 15.85 ? 'south~' : undefined); }
  if (/^(w_slats|w_dark|w_pads|w_wood|w_stone|w_seam|w_led|wall_dark|walls_lime)$/.test(n)) return put(mesh, house, room === 'living' ? 'south' : 'inner');
  put(mesh, house);
}

const files = ['shell', 'doors', 'entry', 'kitchen', 'living', 'gym', 'alley', 'office', 'closet', 'bath', 'master', 'partner', 'laundry', 'wet', 'guest', 'art'];
const loader = new GLTFLoader(), bar = $('#loading i');
let loaded = 0; const step = () => { bar.style.transform = `scaleX(${++loaded / (files.length + 2)})`; };
const fetchModel = (u, tries = 4) => loader.loadAsync(u).catch((e) => { if (tries <= 1) throw e; return new Promise((r) => setTimeout(r, 700)).then(() => fetchModel(u, tries - 1)); }); // patchy connections get another go
const models = await Promise.all([...files.map((f) => `glb/${f}.glb`), 'fishtank.glb'].map((u) => fetchModel(u).then((g) => { step(); return g.scene; })))
  .catch((e) => { $('#loading span').textContent = 'The home could not load. Please refresh the page.'; throw e; });

const pause = () => new Promise((r) => setTimeout(r));
const leaves = DOORS.map((d) => { const g = new THREE.Group(); g.position.set(d.hinge[0], 0, d.hinge[1]); scene.add(g); return { ...d, group: g, open: 0 }; });
for (let i = 0; i < files.length; i++) {
  for (const mesh of [...dress(models[i]).children]) {
    if (files[i] !== 'doors') { sort(files[i], mesh); continue; }
    mesh.geometry.computeBoundingBox(); const c = mesh.geometry.boundingBox.getCenter(new THREE.Vector3());
    const d = leaves.reduce((a, b) => (Math.hypot(b.at[0] - c.x, b.at[1] - c.z) < Math.hypot(a.at[0] - c.x, a.at[1] - c.z) ? b : a));
    mesh.geometry.translate(-d.hinge[0], 0, -d.hinge[1]); mesh.material = cuttable(mesh.material, 'inner'); d.group.add(mesh);
  }
  await pause();
}
for (const b of buckets.values()) {
  const m = new THREE.Mesh(mergeGeometries(b.list), b.key ? cuttable(b.material, b.key) : b.material), clear = m.material.transparent;
  m.castShadow = !clear && b.group === house; m.receiveShadow = !clear; b.group.add(m);
}
buckets.clear();
// the fish tank stands between the entry and the living room
{ const t = models.at(-1); t.position.set(6.6, 0, 15.6); t.rotation.y = Math.PI; t.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); scene.add(t); for (let x = 5.9; x <= 7.3; x += 0.04) for (let z = 15.25; z < 16; z += 0.04) map.mark(x, z); }
const roof = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.1, 16.4), new THREE.MeshStandardMaterial({ color: '#efe7da', roughness: 1 })); roof.position.set(7.5, 2.75, 8); ceiling.add(roof);
const roofShade = roof.clone(); roofShade.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); roofShade.castShadow = true; ceiling.add(roofShade);

const slides = SLIDERS.map((s) => ({ ...s, open: 0, panels: s.panels.map(([names, x, z]) => {
  const g = new THREE.Group(); for (const n of names) { const m = moving.get(n); m.material = cuttable(m.material, 'inner'); g.add(m); } scene.add(g); return { g, x, z };
}) }));
const rack = new THREE.Group(); rackParts.forEach((m) => rack.add(m)); const rope = rackParts.find((m) => m.name === 'rack_rope'); scene.add(rack); rack.userData = { goal: 0, y: 0 };

// views through the windows, only while you are indoors
const outdoors = new THREE.Group(); scene.add(outdoors);
{ const mat = new THREE.MeshBasicMaterial({ map: garden() });
  for (const [x, z, r] of [[7.5, -6, 0], [7.5, 22, Math.PI], [21, 8, -Math.PI / 2], [-6, 8, Math.PI / 2]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(32, 11), mat); p.position.set(x, 2.4, z); p.rotation.y = r; outdoors.add(p); } }
const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.MeshStandardMaterial({ color: '#d8cbb2', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.12; ground.receiveShadow = true; scene.add(ground);

// mirrors: each one reflects only while you are in a room that can see it
const OPEN = ['entry', 'kitchen', 'living', 'gym', 'library'];
const mirrors = [
  { shape: new THREE.PlaneGeometry(5.35, 2.25), at: [11.695, 1.225, 8.293], turn: 0, rooms: OPEN, px: 1024 },
  { shape: new THREE.CircleGeometry(0.415, 64), at: [2.83, 1.6, 15.922], turn: Math.PI, rooms: ['entry'], px: 512 },
  { shape: new THREE.CircleGeometry(0.335, 64), at: [1.88, 1.62, 10.992], turn: 0, rooms: ['guest'], px: 512 },
  { shape: new THREE.PlaneGeometry(1.06, 1.7), at: [4.006, 1.775, 3.9], turn: Math.PI / 2, rooms: ['closet'], px: 512 },
  { shape: new THREE.PlaneGeometry(1.73, 0.93), at: [4.006, 1.675, 1.8], turn: Math.PI / 2, rooms: ['bath'], px: 512 },
].map((m) => { const px = touch ? m.px / 2 : m.px, r = new Reflector(m.shape, { textureWidth: px, textureHeight: px, color: 0xc4c6c2 }); r.position.set(...m.at); r.rotation.y = m.turn; r.userData.rooms = m.rooms; scene.add(r); return r; });
step();

// ---- picture quality: soft contact shadows on computers, plain rendering on phones
let composer = null, shade = null;
if (!touch) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, target); composer.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, 1, 1); ao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.5, thickness: 1, scale: 1.1, samples: 12 }); ao.blendIntensity = 0.9;
  const full = ao.setSize.bind(ao); ao.setSize = (w, h) => full(Math.ceil(w / 2), Math.ceil(h / 2)); shade = ao; // half size is plenty for soft shadows
  composer.addPass(ao); composer.addPass(new OutputPass());
}
function size() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); composer?.setPixelRatio(renderer.getPixelRatio()); composer?.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', () => { size(); if (mode !== 'walk') frame(room, 0); });

// ---- views
let mode = 'orbit', room = null, yaw = 0, pitch = 0, flight = null, shadowsStale = true;
const orbit = new OrbitControls(camera, canvas); orbit.enableDamping = true; orbit.maxPolarAngle = 1.2; orbit.minDistance = 5; orbit.maxDistance = 45; orbit.enabled = false;
const feet = new THREE.Vector3(1, 0, 15.1);

function fly(eye, target, fov, seconds = 1.1) {
  if (calm) seconds = 0;
  const from = { eye: camera.position.clone(), target: orbit.target.clone(), fov: camera.fov };
  orbit.enabled = false; orbit.enableDamping = false; orbit.update(); orbit.enableDamping = true; // drop any half-finished drag
  flight = { from, eye, target, fov, t: 0, seconds };
  if (!seconds) advance(1);
}
function advance(dt) {
  const f = flight; f.t = f.seconds ? Math.min(1, f.t + dt / f.seconds) : 1; const k = f.t * f.t * (3 - 2 * f.t);
  camera.position.lerpVectors(f.from.eye, f.eye, k); orbit.target.lerpVectors(f.from.target, f.target, k);
  camera.fov = f.from.fov + (f.fov - f.from.fov) * k; camera.updateProjectionMatrix(); camera.lookAt(orbit.target);
  if (f.t === 1) { flight = null; orbit.enabled = mode !== 'walk'; }
}
// frame one room, or the whole home, from above
function frame(r, seconds) {
  const [x0, z0, x1, z1] = r ? r.box : [-0.4, -0.4, 15.4, 16.4], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, plan = mode === 'plan', fov = plan ? 12 : 35;
  const t = Math.tan(THREE.MathUtils.degToRad(fov / 2)), w = (x1 - x0) / 2, d = (z1 - z0) / 2, room = innerWidth < 640 ? 1.25 : 1.2;
  const far = Math.max(d / t, w / (t * camera.aspect)) * room + (plan ? 0 : 1.5);
  const target = new THREE.Vector3(cx, plan ? 0 : 0.4, cz + (r ? 0 : 0.3));
  const eye = plan ? new THREE.Vector3(cx, far, target.z + 0.02) : target.clone().add(new THREE.Vector3(0.28, 1, 0.72).normalize().multiplyScalar(far));
  orbit.maxDistance = Math.max(45, far * 1.3); fly(eye, target, fov, seconds);
}
function hint(text) { const h = $('#hint'); h.textContent = text; h.classList.remove('gone'); clearTimeout(hint.t); hint.t = setTimeout(() => h.classList.add('gone'), 7000); }
function setMode(next, where) {
  mode = next; flight = null;
  const walk = mode === 'walk';
  document.querySelectorAll('.modes button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === mode));
  ceiling.visible = outdoors.visible = rope.visible = walk; ground.visible = !walk;
  orbit.enabled = false; orbit.enableRotate = mode === 'orbit'; orbit.mouseButtons.LEFT = mode === 'plan' ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE; orbit.touches.ONE = mode === 'plan' ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
  $('#stick').hidden = !(walk && touch); $('#labels').hidden = walk;
  sun.position.copy(sun.target.position).add(walk ? new THREE.Vector3(17, 12, -7) : new THREE.Vector3(9, 24, 9)); sun.intensity = walk ? 3.2 : 2.2;
  scene.environmentIntensity = walk ? 0.5 : 0.8; renderer.toneMappingExposure = walk ? 1.0 : 1.0; shadowsStale = true;
  camera.near = walk ? 0.05 : 0.5; camera.far = walk ? 60 : 260;
  if (walk) { stand(where || room || ROOMS[0]); hint(touch ? 'Use the circle to walk and drag to look around' : 'Walk with the arrow keys or W A S D, and drag to look around'); }
  else { camera.up.set(0, 1, 0); if (mode === 'plan') { camera.position.set(orbit.target.x, camera.position.y + 1, orbit.target.z + 0.01); } frame(where || null); if (!where) pick(null); hint(mode === 'plan' ? 'Drag to move, scroll or pinch to zoom, and tap a room to look closer' : 'Drag to spin, scroll or pinch to zoom, and tap a room to look closer'); }
}
function stand(r) {
  const [x, z, lx, lz] = r.stand; feet.set(x, 0, z); yaw = Math.atan2(x - lx, z - lz); pitch = -0.06;
  camera.fov = innerWidth < innerHeight ? 78 : 65; camera.updateProjectionMatrix(); pick(r);
}
function pick(r) {
  room = r;
  document.querySelectorAll('#rooms button').forEach((b) => b.setAttribute('aria-pressed', !!r && b.dataset.id === r.id));
  $('#rooms [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm ? 'auto' : 'smooth' });
  $('#card').hidden = mode === 'walk' || !r; if (r) $('#card h2').textContent = r.name;
  $('#rack').hidden = !(r && r.id === 'laundry');
}
const visit = (r) => { if (mode === 'walk') stand(r); else { pick(r); frame(r); } };

// ---- buttons, labels and pictures
const labels = ROOMS.map((r) => {
  const b = document.createElement('button'); b.textContent = r.name; b.dataset.id = r.id; b.onclick = () => visit(r); $('#rooms').append(b);
  const s = document.createElement('span'); s.textContent = r.name; s.onclick = () => visit(r); $('#labels').append(s);
  return { s, p: new THREE.Vector3((r.box[0] + r.box[2]) / 2, 0.9, (r.box[1] + r.box[3]) / 2) };
});
document.querySelectorAll('.modes button').forEach((b) => { b.onclick = () => { if (b.dataset.mode !== mode) setMode(b.dataset.mode); }; });
$('#enter').onclick = () => setMode('walk', room);
$('#rack').onclick = () => { const u = rack.userData; u.goal = u.goal ? 0 : 1; $('#rack').textContent = u.goal ? 'Lift the laundry rack' : 'Lower the laundry rack'; };
$('#rack').textContent = 'Lower the laundry rack';
let shots = [], shot = 0;
const show = (i) => { shot = (i + shots.length) % shots.length; const id = shots[shot]; $('#viewer img').src = `stills/${id}.png`; $('#viewer img').alt = $('#viewer span').textContent = STILLS[id]; };
$('#photo').onclick = () => { shots = room.stills; $('#prev').hidden = $('#next').hidden = shots.length < 2; show(0); $('#viewer').showModal(); };
$('#prev').onclick = () => show(shot - 1); $('#next').onclick = () => show(shot + 1); $('#close').onclick = () => $('#viewer').close();

// ---- walking
const keys = new Set(), KEYS = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr' };
addEventListener('keydown', (e) => { if (mode === 'walk' && KEYS[e.code] && !e.metaKey && !e.ctrlKey && !$('#viewer').open) { keys.add(KEYS[e.code]); e.preventDefault(); } });
addEventListener('keyup', (e) => keys.delete(KEYS[e.code])); addEventListener('blur', () => keys.clear());
let look = null;
canvas.addEventListener('pointerdown', (e) => { if (mode === 'walk' && !look) { look = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); canvas.focus(); } });
canvas.addEventListener('pointermove', (e) => { if (!look || e.pointerId !== look.id) return; const k = touch ? 0.0055 : 0.0038; yaw += (e.clientX - look.x) * k; pitch = THREE.MathUtils.clamp(pitch + (e.clientY - look.y) * k, -1.2, 1.2); look.x = e.clientX; look.y = e.clientY; });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, (e) => { if (look?.id === e.pointerId) look = null; });
const stick = $('#stick'), push = { x: 0, y: 0 };
const tilt = (e) => { const r = stick.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 42, y = (e.clientY - r.top - r.height / 2) / 42; const l = Math.max(1, Math.hypot(x, y)); push.x = x / l; push.y = y / l; stick.firstElementChild.style.transform = `translate(${push.x * 34}px, ${push.y * 34}px)`; };
stick.addEventListener('pointerdown', (e) => { stick.setPointerCapture(e.pointerId); tilt(e); });
stick.addEventListener('pointermove', (e) => { if (stick.hasPointerCapture(e.pointerId)) tilt(e); });
for (const n of ['pointerup', 'pointercancel']) stick.addEventListener(n, () => { push.x = push.y = 0; stick.firstElementChild.style.transform = ''; });

const speed = new THREE.Vector2();
function walk(dt) {
  yaw += ((keys.has('tl') ? 1 : 0) - (keys.has('tr') ? 1 : 0)) * 1.8 * dt;
  let side = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0) + push.x, ahead = (keys.has('f') ? 1 : 0) - (keys.has('b') ? 1 : 0) - push.y;
  const l = Math.max(1, Math.hypot(side, ahead)); side /= l; ahead /= l;
  const s = Math.sin(yaw), c = Math.cos(yaw), ease = 1 - Math.exp(-dt * 9);
  speed.x += ((side * c - ahead * s) * 2.1 - speed.x) * ease; speed.y += ((-side * s - ahead * c) * 2.1 - speed.y) * ease;
  for (let n = Math.ceil((speed.length() * dt) / 0.04), i = 0; i < n; i++) {
    const nx = feet.x + (speed.x * dt) / n, nz = feet.z + (speed.y * dt) / n;
    if (map.free(nx, feet.z)) feet.x = nx; if (map.free(feet.x, nz)) feet.z = nz;
  }
  camera.position.set(feet.x, EYE, feet.z); camera.rotation.set(pitch, yaw, 0, 'YXZ');
  const now = ROOMS.find(({ box: [a, b, c2, d] }) => feet.x > a && feet.x < c2 && feet.z > b && feet.z < d);
  if (now && now !== room) pick(now);
}

// ---- things that move
const toward = (v, goal, rate, dt) => (Math.abs(goal - v) < 0.002 ? goal : v + (goal - v) * (1 - Math.exp(-rate * dt)));
function moveParts(dt) {
  let moved = false; const near = (p, r) => mode === 'walk' && Math.hypot(feet.x - p[0], feet.z - p[1]) < r;
  for (const d of leaves) { const v = toward(d.open, near(d.at, 1.35) ? 1 : 0, 5, dt); if (v !== d.open) { d.open = v; d.group.rotation.y = d.turn * v; moved = true; } }
  for (const s of slides) { const v = toward(s.open, mode !== 'walk' || near(s.at, s.reach) ? 1 : 0, 4, dt); if (v !== s.open || !s.set) { s.open = v; s.set = 1; for (const p of s.panels) p.g.position.set(p.x * (1 - v), 0, p.z * (1 - v)); moved = true; } }
  const u = rack.userData, y = toward(u.y, u.goal ? -0.42 : 0.38, 3, dt); if (y !== u.y) { u.y = y; rack.position.y = y; rope.scale.y = (2.62 - 1.8 - y) / 0.82; rope.position.y = 2.62 * (1 - rope.scale.y) - y; moved = true; }
  // lower the outside walls that face the camera, and all inside walls, when seen from above
  const dx = camera.position.x - orbit.target.x, dz = camera.position.z - orbit.target.z, on = mode !== 'walk';
  const goal = { inner: on ? CUT : FULL, south: on ? (mode === 'plan' ? CUT : dz > 1 ? 0.12 : FULL) : FULL, north: on ? (mode === 'plan' ? CUT : dz < -1 ? 0.12 : FULL) : FULL, east: on ? (mode === 'plan' ? CUT : dx > 1 ? 0.12 : FULL) : FULL, west: on ? (mode === 'plan' ? CUT : dx < -1 ? 0.12 : FULL) : FULL };
  for (const [k, h] of Object.entries(heights)) h.value = mode === 'walk' ? FULL : toward(h.value, goal[k] ?? FULL, 5, dt);
  return moved;
}
function lightRoom(dt) {
  const list = mode === 'walk' ? ROOMS.flatMap((r) => r.lamps).sort((a, b) => Math.hypot(a[0] - feet.x, a[2] - feet.z) - Math.hypot(b[0] - feet.x, b[2] - feet.z)).slice(0, 4) : [];
  for (const l of lamps) if (l.userData.spot && !list.includes(l.userData.spot)) { l.intensity = toward(l.intensity, 0, 7, dt); if (l.intensity < 0.05) { l.intensity = 0; l.userData.spot = null; } }
  for (const s of list) { let l = lamps.find((q) => q.userData.spot === s) || lamps.find((q) => !q.userData.spot); if (!l) continue; if (l.userData.spot !== s) { l.userData.spot = s; l.position.set(s[0], s[1], s[2]); } l.intensity = toward(l.intensity, s[3], 7, dt); }
}
const v = new THREE.Vector3();
function placeLabels() {
  for (const { s, p } of labels) { v.copy(p).project(camera); s.style.visibility = v.z < 1 ? 'visible' : 'hidden'; s.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px, ${((1 - v.y) / 2) * innerHeight}px) translate(-50%, -50%)`; }
}

// slower devices get a slightly softer picture so that walking stays smooth
const pace = { frames: 0, time: 0, before: null };
function keepSmooth(ms) {
  if (pace.done || ms <= 0 || ms > 250) return;
  pace.time += ms; if (++pace.frames < 45) return;
  const mean = pace.time / pace.frames, ratio = renderer.getPixelRatio(); pace.frames = pace.time = 0;
  if (pace.before && mean > pace.before.mean * 0.92) { renderer.setPixelRatio(pace.before.ratio); size(); pace.done = true; return; } // it did not help, so keep the sharp picture
  pace.before = null;
  if (mean > 26 && shade?.enabled) { shade.enabled = false; return; }
  if (mean > 26 && ratio > 1) { pace.before = { mean, ratio }; renderer.setPixelRatio(Math.max(1, ratio * 0.8)); size(); }
}

let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); keepSmooth(now - last); last = now;
  if (mode === 'walk') walk(dt); else { if (flight) advance(dt); else orbit.update(); }
  if (moveParts(dt) || shadowsStale) { renderer.shadowMap.needsUpdate = true; shadowsStale = false; }
  for (const m of mirrors) m.visible = mode === 'walk' && m.userData.rooms.includes(room?.id);
  lightRoom(dt); camera.updateMatrixWorld(); if (mode !== 'walk') placeLabels();
  if (composer) composer.render(); else renderer.render(scene, camera);
}
orbit.target.set(7.5, 0.4, 8); camera.position.set(24, 46, 52); camera.fov = 35; size(); setMode('orbit'); step();
renderer.setAnimationLoop(tick);
$('#loading').classList.add('gone'); setTimeout(() => $('#loading').remove(), 700);
window.home = { map, shade, feet, setMode, visit, ROOMS, leaves, slides, rack, renderer, tick, get mode() { return mode; }, turn: (y, p = pitch) => { yaw = y; pitch = p; } };
