// Real-looking surfaces for the Sculta models, matched by material name.
import * as THREE from 'three';

let seed = 7;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };

// draws a tile that covers metresW x metresH of real surface
function tex(w, h, metresW, metresH, draw, color = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / metresW, 1 / metresH); t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function grain(x, x0, y0, w, h, dark, n, alpha) {
  x.save(); x.beginPath(); x.rect(x0, y0, w, h); x.clip(); x.strokeStyle = dark;
  for (let i = 0; i < n; i++) {
    const y = y0 + rnd(0, h), a = rnd(0, 6);
    x.globalAlpha = rnd(0.02, alpha); x.lineWidth = rnd(0.6, 3);
    x.beginPath(); x.moveTo(x0, y); x.bezierCurveTo(x0 + w * 0.3, y + a, x0 + w * 0.6, y - a, x0 + w, y); x.stroke();
  }
  x.restore();
}
const wood = (base, dark, alpha) => tex(1024, 1024, 1.6, 0.8, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); grain(x, 0, 0, w, h, dark, 420, alpha); });
const planks = () => tex(2048, 2048, 3.6, 1.8, (x, w, h) => {
  const tones = ['#c49a6b', '#cda577', '#ba8f61', '#d2ae84', '#c0955f'], rows = 10, rh = h / rows;
  for (let r = 0; r < rows; r++) {
    const off = rnd(0, w / 2);
    for (let k = -1; k < 3; k++) {
      const px = off + k * w / 2;
      x.globalAlpha = 1; x.fillStyle = tones[(r * 3 + ((k + 2) % 2) * 2) % 5]; x.fillRect(px, r * rh, w / 2, rh);
      x.fillStyle = 'rgba(70,40,15,.55)'; x.fillRect(px, r * rh, 3, rh);
    }
    grain(x, 0, r * rh, w, rh, '#6b4522', 60, 0.24);
    x.globalAlpha = 1; x.fillStyle = 'rgba(70,40,15,.5)'; x.fillRect(0, r * rh, w, 3);
  }
});
const stone = (base, vein, a) => tex(1024, 1024, 1.8, 1.8, (x, w) => {
  x.fillStyle = base; x.fillRect(0, 0, w, w); x.strokeStyle = vein;
  for (let i = 0; i < 70; i++) { x.globalAlpha = rnd(0.03, a); x.lineWidth = rnd(1, 10); const y = rnd(0, w); x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * 0.3, y + rnd(-60, 60), w * 0.7, y + rnd(-60, 60), w, y); x.stroke(); }
});
const tiles = () => tex(1024, 1024, 1.2, 1.2, (x, w) => {
  x.fillStyle = '#d3cfc5'; x.fillRect(0, 0, w, w);
  for (let i = 0; i < 1800; i++) { x.fillStyle = ['#8d8778', '#fff', '#a0694b'][i % 3]; x.globalAlpha = rnd(0.05, 0.3); x.beginPath(); x.arc(rnd(0, w), rnd(0, w), rnd(0.5, 4), 0, 7); x.fill(); }
  x.globalAlpha = 1; x.strokeStyle = '#b3aea2'; x.lineWidth = 6; x.strokeRect(0, 0, w / 2, w / 2); x.strokeRect(w / 2, w / 2, w / 2, w / 2);
});
const limewash = (base) => tex(1024, 1024, 3, 3, (x, w) => {
  x.fillStyle = base; x.fillRect(0, 0, w, w);
  for (let i = 0; i < 420; i++) {
    const r = rnd(40, 170), px = rnd(0, w), py = rnd(0, w), c = i % 2 ? '255,255,235' : '25,30,10', g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(${c},.075)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g;
    for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) { x.save(); x.translate(ox, oy); x.fillRect(px - r, py - r, r * 2, r * 2); x.restore(); }
  }
});
const cloth = (hex) => tex(512, 512, 0.32, 0.32, (x, w) => {
  x.fillStyle = hex; x.fillRect(0, 0, w, w);
  for (let i = 0; i < 128; i++) for (let j = 0; j < 128; j++) { const d = (i + j) % 2; x.fillStyle = d ? `rgba(255,255,255,${rnd(0.02, 0.13)})` : `rgba(0,0,0,${rnd(0.04, 0.2)})`; x.fillRect(i * 4, j * 4, 4, 4); }
});
const speckle = (x, w, h, n) => { for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? 'rgba(90,70,45,.1)' : 'rgba(255,255,255,.14)'; x.fillRect(rnd(0, w), rnd(0, h), 8, 2); } };
const rugDash = () => tex(1024, 1024, 1.6, 1.6, (x, w) => {
  x.fillStyle = '#efe6d6'; x.fillRect(0, 0, w, w); speckle(x, w, w, 9000); x.fillStyle = '#48433a';
  for (let r = 0; r < 16; r++) for (let c = 0; c < 10; c++) { x.globalAlpha = rnd(0.6, 0.95); x.beginPath(); x.ellipse(30 + c * 102.4 + (r % 2) * 51 % 1024, 32 + r * 64, rnd(17, 25), rnd(8, 12), rnd(-0.15, 0.15), 0, 7); x.fill(); }
});
const rugPlain = (hex) => tex(1024, 1024, 1.5, 1.5, (x, w) => { x.fillStyle = hex; x.fillRect(0, 0, w, w); speckle(x, w, w, 14000); for (let i = 0; i < 64; i++) { x.fillStyle = `rgba(90,60,35,${i % 2 ? 0.07 : 0.02})`; x.fillRect(0, i * 16, w, 8); } });
const mats = () => tex(512, 512, 0.5, 0.5, (x, w) => { x.fillStyle = '#434340'; x.fillRect(0, 0, w, w); for (let i = 0; i < 1500; i++) { x.fillStyle = ['#8f9075', '#77756f', '#2c2c2a'][i % 3]; x.globalAlpha = rnd(0.2, 0.7); x.fillRect(rnd(0, w), rnd(0, w), rnd(1, 5), rnd(1, 5)); } });
const sunset = () => tex(1024, 576, 1, 1, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2f3b46'); g.addColorStop(0.45, '#c98757'); g.addColorStop(0.65, '#f1c888');
  x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff0cf'; x.beginPath(); x.arc(w * 0.64, h * 0.5, 44, 0, 7); x.fill();
  [['#8a5a45', 0.55, 70], ['#59503a', 0.68, 60], ['#2c3220', 0.82, 45]].forEach(([c, y, a], k) => {
    x.fillStyle = c; x.beginPath(); x.moveTo(0, h);
    for (let i = 0; i <= 64; i++) x.lineTo(i * w / 64, h * y + Math.sin(i * 0.31 + k * 2) * a * 0.6 + Math.sin(i * 0.83 + k) * a * 0.3);
    x.lineTo(w, h); x.fill();
  });
});

// stacked wall tiles: tw x th metres each, with a slightly uneven glaze
const stacked = (base, grout, tw, th, lift) => tex(1024, 1024, tw * 8, th * 2, (x, w) => {
  const a = w / 8, b = w / 2; x.fillStyle = grout; x.fillRect(0, 0, w, w);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) {
    x.fillStyle = base; x.fillRect(i * a + 2, j * b + 2, a - 4, b - 4);
    for (let k = 0; k < 9; k++) { const y = j * b + rnd(0, b); x.fillStyle = k % 2 ? `rgba(255,255,255,${rnd(0.01, lift)})` : `rgba(0,0,0,${rnd(0.01, lift * 1.4)})`; x.fillRect(i * a + 2, y, a - 4, Math.min(rnd(20, 160), j * b + b - 2 - y)); }
  }
});
const terrazzo = () => tex(1024, 1024, 0.9, 0.9, (x, w) => {
  x.fillStyle = '#e6ddcf'; x.fillRect(0, 0, w, w);
  for (let i = 0; i < 620; i++) {
    const r = rnd(4, 19), cx = rnd(0, w), cy = rnd(0, w), n = 5 + i % 3, t = rnd(0, 6); x.fillStyle = ['#2f4a3c', '#b9795a', '#c9a77f', '#6d7d5f', '#8d8474', '#f7f2e8'][i % 6];
    for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) { x.beginPath(); for (let k = 0; k < n; k++) { const q = t + k * 6.283 / n, R = r * (0.65 + 0.35 * Math.sin(k * 7.3 + i)); x.lineTo(cx + ox + Math.cos(q) * R, cy + oy + Math.sin(q) * R * 0.75); } x.fill(); }
  }
});
const veined = (base, vein, m, joint, streak) => tex(2048, 2048, m, m, (x, w) => {
  x.fillStyle = base; x.fillRect(0, 0, w, w); x.strokeStyle = vein; x.lineCap = 'round';
  if (streak) for (let i = 0; i < 130; i++) { x.strokeStyle = i % 2 ? vein : '#f3e4cc'; x.globalAlpha = rnd(0.02, 0.075); x.lineWidth = rnd(12, 90); const y = rnd(0, w); x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * 0.3, y + rnd(-90, 90), w * 0.7, y + rnd(-90, 90), w, y); x.stroke(); }
  else for (let i = 0; i < 26; i++) {
    let px = rnd(-0.2, 1) * w, py = rnd(-0.1, 1.1) * w; const wide = rnd(1, 9), al = rnd(0.3, 0.8);
    for (let k = 0; k < 26; k++) { const nx = px + rnd(20, 90), ny = py + rnd(-60, 32); x.globalAlpha = al * rnd(0.4, 1); x.lineWidth = wide * rnd(0.4, 1.3); x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); px = nx; py = ny; }
  }
  if (joint) { x.strokeStyle = vein; x.globalAlpha = 0.5; x.lineWidth = 5; for (let i = 0; i < 2; i++) { x.beginPath(); x.moveTo(0, i * w / 2); x.lineTo(w, i * w / 2); x.moveTo(i * w / 2, 0); x.lineTo(i * w / 2, w); x.stroke(); } }
});
const knit = (hex, step) => tex(1024, 1024, step * 16, step * 16, (x, w) => {
  x.fillStyle = hex; x.fillRect(0, 0, w, w); const c = w / 16;
  for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const cx = (i + 0.5) * c, cy = (j + 0.5) * c, g = x.createRadialGradient(cx - 6, cy - 8, 2, cx, cy, c * 0.62); g.addColorStop(0, 'rgba(255,255,255,.4)'); g.addColorStop(0.6, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(70,45,20,.55)'); x.fillStyle = g; x.fillRect(i * c, j * c, c, c); }
});

// cinema carpet: fine broken lines running towards the screen
const ribs = (base, dark, light) => tex(1024, 1024, 1.2, 1.2, (x, w) => {
  x.fillStyle = base; x.fillRect(0, 0, w, w);
  for (let i = 0; i < 1500; i++) { x.globalAlpha = rnd(0.12, 0.5); x.fillStyle = i % 3 ? dark : light; x.fillRect(Math.floor(rnd(0, 128)) * 8, rnd(-0.2, 1) * w, 3, rnd(60, 420)); }
});
const RECIPES = {
  rug_loop: () => ({ map: knit('#d0b897', 0.05) }), grey_stone: () => ({ map: veined('#918b82', '#625d56', 1.8), roughness: 0.45 }),
  carpet_rib: () => ({ map: ribs('#5c4c3f', '#33281f', '#8a735c') }), carpet_sand: () => ({ map: ribs('#ab8d6c', '#7d6145', '#c9ad8a') }), lime_taupe: () => ({ map: limewash('#a08a72') }),
  taupe: () => ({ map: cloth('#6f6156') }), throw_brown: () => ({ map: knit('#6a5241', 0.014) }),
  lime_sand: () => ({ color: '#dcc8b2' }), rug_worn: () => ({ map: limewash('#c4ae92') }),
  tile_green: () => ({ map: stacked('#2c4a3b', '#8f9a86', 0.075, 0.3, 0.13), roughness: 0.16 }), tile_cream: () => ({ map: stacked('#e8dcc7', '#c7b89f', 0.065, 0.2, 0.035), roughness: 0.2 }),
  terrazzo: () => ({ map: terrazzo() }), marble: () => ({ map: veined('#e6dccd', '#8c755a', 2.4, true), roughness: 0.2 }),
  travertine: () => ({ map: veined('#cfb48f', '#94704a', 1.6, true, true), roughness: 0.32 }), dark_stone: () => ({ map: veined('#2f2a26', '#7a6a5a', 1.6), roughness: 0.35 }),
  wicker: () => ({ map: knit('#b98a55', 0.018) }), rug_knit: () => ({ map: knit('#e9dfce', 0.045) }), rug_jute: () => ({ map: knit('#c7a679', 0.022) }), rug_taupe: () => ({ map: knit('#7c6b5b', 0.02) }),
  lime_clay: () => ({ map: limewash('#b98d6f') }), towel_grey: () => ({ map: cloth('#5f5a53') }), cream_leather: () => ({ color: '#dcc6ab' }),
  art_sand: () => ({ map: limewash('#ccb08c') }), art_pale: () => ({ map: limewash('#e6d6ba') }), art_olive: () => ({ map: limewash('#575f30') }), art_red: () => ({ map: limewash('#ad5031') }),
  floor_oak: () => ({ map: planks(), roughness: 0.42 }), floor_stone: () => ({ map: tiles(), roughness: 0.4 }),
  oak: () => ({ map: wood('#ad8157', '#603c1f', 0.28), roughness: 0.45 }), walnut: () => ({ map: wood('#7b4f34', '#331b0d', 0.38), roughness: 0.45 }),
  stone: () => ({ map: stone('#d9cab3', '#8f7655', 0.22) }), lime_olive: () => ({ map: limewash('#7d8060') }),
  rug_dash: () => ({ map: rugDash() }), rug_plain: () => ({ map: rugPlain('#d6c5ad') }), rug_olive: () => ({ map: rugPlain('#8a8c62') }),
  gym_mat: () => ({ map: mats() }), film: () => ({ color: '#000000', emissive: '#ffffff', emissiveMap: sunset(), emissiveIntensity: 1.6, roughness: 0.4 }),
  olive: () => ({ map: cloth('#6d7038') }), terracotta: () => ({ map: cloth('#ad6c4c') }), clay: () => ({ map: cloth('#c58a68') }), sage: () => ({ map: cloth('#99a07d') }),
  cream: () => ({ map: cloth('#eee4d3') }), beige: () => ({ map: cloth('#cdbba7') }), linen: () => ({ map: cloth('#f4efe5') }), mustard: () => ({ map: cloth('#c9963c') }),
};
const cache = new Map();
export function surface(src) {
  const name = src.name.replace(/\.\d+$/, ''), key = name.replace(/_v$/, '');
  if (cache.has(key)) return cache.get(key);
  const m = src.clone(), r = RECIPES[key]?.();
  if (r) { if (r.map) m.color.set('#fff'); for (const [k, v] of Object.entries(r)) m[k]?.isColor ? m[k].set(v) : (m[k] = v); }
  if (['glass', 'smoke_glass', 'sheer'].includes(key)) m.depthWrite = false;
  if (key === 'sheer') m.side = THREE.DoubleSide;
  if (key.startsWith('leaf')) m.side = THREE.DoubleSide;
  cache.set(key, m);
  return m;
}

// Turns a loaded Sculta scene into plain meshes in world space, with texture
// coordinates in metres and wood grain along each part's longest side.
export function dress(root) {
  root.updateMatrixWorld(true);
  const out = new THREE.Group(), box = new THREE.Box3(), size = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    if (!g.attributes.normal) g.computeVertexNormals();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
    const name = o.material.name.replace(/\.\d+$/, ''), p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
    box.setFromBufferAttribute(p).getSize(size);
    const v = [0, 0, 0], long = name.endsWith('_v') ? 1 : name === 'floor_oak' ? 0 : size.x >= size.z ? 0 : 2;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      if (i % 3 === 0) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c); }
      const N = [Math.abs(b.x), Math.abs(b.y), Math.abs(b.z)], k = N[1] >= N[0] && N[1] >= N[2] ? 1 : N[0] > N[2] ? 0 : 2;
      v[0] = p.getX(i); v[1] = p.getY(i); v[2] = p.getZ(i);
      if (name === 'film') { uv[i * 2] = (v[0] - box.min.x) / size.x; uv[i * 2 + 1] = (v[1] - box.min.y) / size.y; continue; }
      let ax = [0, 1, 2].filter((q) => q !== k);
      if (ax[1] === long) ax.reverse();
      if (ax[0] === 1 && long !== 1) ax.reverse();
      uv[i * 2] = v[ax[0]]; uv[i * 2 + 1] = v[ax[1]];
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, surface(o.material));
    m.name = o.name || o.parent?.name; m.castShadow = m.receiveShadow = true;
    out.add(m);
  });
  return out;
}
// a soft garden to see through the windows
export function garden() {
  const t = tex(2048, 768, 1, 1, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#dfeaf0'); g.addColorStop(0.55, '#f3eedd'); g.addColorStop(1, '#a9b77c');
    x.fillStyle = g; x.fillRect(0, 0, w, h); x.filter = 'blur(9px)';
    for (let i = 0; i < 900; i++) { const y = rnd(0.22, 1) ** 0.8 * h; x.globalAlpha = rnd(0.15, 0.5); x.fillStyle = ['#5f7d3e', '#7f9a55', '#a9ba78', '#46632f', '#c9d09a'][i % 5]; x.beginPath(); x.ellipse(rnd(0, w), y, rnd(15, 75), rnd(12, 50), rnd(0, 3), 0, 7); x.fill(); }
  });
  return t;
}
