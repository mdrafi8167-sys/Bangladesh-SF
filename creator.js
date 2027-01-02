// Nijer character: chobi theke mukh, chul, dari, rong, poshak. Game e-o eta-i banay.
import * as THREE from 'three';

export const HAIR = { none: 'Taak', short: 'Chhoto', side: 'Side part', curly: 'Kokra', long: 'Lomba', bun: 'Khopa', photo: 'Chobir chul' };
// chobir char dik: front, nak daan dike, nak baam dike, pechon
export const VIEWS = { face: 'Samne', faceR: 'Pash: nak daan dike', faceL: 'Pash: nak baam dike', faceB: 'Pechon' };
export const BEARD = { none: 'Nai', stubble: 'Halka', mustache: 'Gof', goatee: 'Goatee', full: 'Full' };
export const TOP = { shirt: 'Shirt', tshirt: 'T-shirt', panjabi: 'Panjabi', kameez: 'Kameez' };
const SKIN = ['#f1c9a5', '#e0ac82', '#c98f63', '#a9724a', '#80512f', '#5a3620'];
const HAIRC = ['#14100d', '#3a2314', '#6b4423', '#a8752f', '#8c1f28', '#b9b9b9'];
const EYE = ['photo', '#3b2314', '#6e4a1f', '#4d6b3a', '#3d6ea8', '#6b7480'];
const CLOTH = ['#f2f2ee', '#222428', '#1f3a63', '#7c2433', '#2f6b48', '#d89a2b', '#b8336a', '#6f8fa8'];

export const DEFAULT = { sex: 'male', face: '', faceR: '', faceL: '', faceB: '', skin: '#c98f63', eye: '#3b2314', hair: 'short', hairColor: '#14100d', beard: 'none',
  faceW: 1, jaw: 1, nose: 1, lips: 1, eyeSize: 1, height: 1, build: 1, top: 'shirt', topColor: '#1f3a63', pants: '#222428' };

const lambert = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0, ...extra });
const add = (parent, geo, material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.userData.no = true;
  m.userData.mine = true; // eta amra banaisi, muche fela jabe
  parent.add(m);
  return m;
};
// upor theke niche [y, radius] diye mosrin ongsho
const lathe = (points, seg = 20) => new THREE.LatheGeometry(points.map(([y, r]) => new THREE.Vector2(r, y)).reverse(), seg);

const R = 0.185;
function headPoint(v, c) { // ek maper golok theke mathar akar
  const { x, y, z } = v;
  let px = x * 0.86 * c.faceW, pz = z * 0.98;
  if (y < 0) {
    const d = Math.pow(-y, 1.6);
    px *= 1 - d * (0.42 - 0.28 * (c.jaw - 0.8) / 0.4); // chowal
    if (z > 0) pz += d * z * 0.08;
  }
  const bump = (cx, cy, sx, sy) => (z > 0 ? Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2) : 0);
  pz += 0.17 * c.nose * bump(0, -0.2, 0.1, 0.13) + 0.06 * c.nose * bump(0, 0, 0.07, 0.2);
  pz -= 0.05 * (bump(-0.36, 0.08, 0.15, 0.1) + bump(0.36, 0.08, 0.15, 0.1));
  return v.set(px, y * 1.16, pz).multiplyScalar(R);
}
// keep(x,y,z) false hole vertex matha'r bhetore dhuke jay
function shell(c, out, keep, wave = 0) {
  const geo = new THREE.SphereGeometry(1, 56, 44, -Math.PI / 2);
  const pos = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const show = keep(v.x, v.y, v.z);
    const s = show ? out(v.x, v.y, v.z) + wave * Math.sin(v.x * 23) * Math.sin(v.y * 19) * Math.sin(v.z * 21) : 0.9;
    headPoint(v, c).multiplyScalar(s);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function faceCanvas(c, photo) { // 192x240 = mukh er samner dik
  const cv = document.createElement('canvas');
  cv.width = 192; cv.height = 240;
  const g = cv.getContext('2d');
  const oval = (x, y, rx, ry, color) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  const eyes = [61, 131];
  if (photo) {
    g.drawImage(photo, 0, 0, 192, 240);
    if (c.eye !== 'photo') for (const x of eyes) { g.globalAlpha = 0.45; oval(x, 110, 5.5, 5.5, c.eye); g.globalAlpha = 1; }
  } else {
    const e = c.eyeSize, iris = c.eye === 'photo' ? '#3b2314' : c.eye;
    for (const x of eyes) {
      oval(x, 110, 14 * e, 7 * e, '#f6f1ec');
      oval(x, 110, 6.2 * e, 6.2 * e, iris);
      oval(x, 110, 2.6 * e, 2.6 * e, '#0c0806');
      oval(x - 2, 108, 1.4, 1.4, '#fff');
      g.strokeStyle = '#2a1a12'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(x, 110, 14 * e, 7 * e, 0, Math.PI, 2 * Math.PI); g.stroke();
      g.strokeStyle = c.hairColor; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x - 16, 95); g.quadraticCurveTo(x, 87, x + 16, 95); g.stroke();
    }
    oval(91, 148, 3.5, 2.5, 'rgba(60,25,15,.4)');
    oval(101, 148, 3.5, 2.5, 'rgba(60,25,15,.4)');
    const lip = c.sex === 'female' ? '#a8424e' : '#8e5148';
    oval(96, 176, 19, 4.5 * c.lips, lip);
    oval(96, 180, 15, 4.5 * c.lips, lip);
    g.strokeStyle = 'rgba(50,15,15,.6)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(78, 177); g.quadraticCurveTo(96, 180, 114, 177); g.stroke();
  }
  // kinar mishe jabe
  g.globalCompositeOperation = 'destination-in';
  g.translate(96, 124); g.scale(1, 1.25);
  const fade = g.createRadialGradient(0, 0, 58, 0, 0, photo ? 88 : 96);
  fade.addColorStop(0, '#000'); fade.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fade;
  g.fillRect(-96, -124, 192, 248);
  return cv;
}
const loadImage = (src) => new Promise((ok) => {
  if (!src) return ok(null);
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = () => ok(null);
  img.src = src;
});

// char chobi theke puro mathar ek ta texture (golok er chari dik)
function bake(c, shots) {
  const W = 768, H = 384, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), out = g.createImageData(W, H);
  const pixels = (img, front) => {
    if (!img) return null;
    const t = document.createElement('canvas');
    t.width = 192; t.height = 240;
    const x = t.getContext('2d');
    x.drawImage(img, 0, 0, 192, 240);
    if (front && c.eye !== 'photo') for (const e of [61, 131]) { x.globalAlpha = 0.45; x.fillStyle = c.eye; x.beginPath(); x.arc(e, 110, 5.5, 0, 7); x.fill(); }
    return x.getImageData(0, 0, 192, 240).data;
  };
  const front = pixels(shots.face, true), right = pixels(shots.faceR), left = pixels(shots.faceL), back = pixels(shots.faceB);
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const skin = rgb(c.skin), hair = rgb(c.hairColor), sum = [0, 0, 0];
  let total = 0;
  const take = (data, u, ny, w) => {
    if (!data || w < 0.002) return;
    const px = Math.min(191, Math.max(0, Math.round(u * 191))), py = Math.min(239, Math.max(0, Math.round((0.5 - ny * 0.5) * 239)));
    const i = (py * 192 + px) * 4;
    for (let k = 0; k < 3; k++) sum[k] += data[i + k] * w;
    total += w;
  };
  for (let j = 0; j < H; j++) {
    const theta = (j / (H - 1)) * Math.PI, ny = Math.cos(theta), ring = Math.sin(theta);
    for (let i = 0; i < W; i++) {
      const phi = (i / W) * Math.PI * 2 - Math.PI / 2, nx = -Math.cos(phi) * ring, nz = Math.sin(phi) * ring;
      sum[0] = sum[1] = sum[2] = total = 0;
      take(front, 0.5 + nx * 0.5, ny, Math.max(0, nz) ** 5);
      take(back, 0.5 - nx * 0.5, ny, Math.max(0, -nz) ** 5);
      take(right, 0.5 + nz * 0.5, ny, Math.max(0, -nx) ** 5);
      take(left, 0.5 - nz * 0.5, ny, Math.max(0, nx) ** 5);
      const base = ny > (nz > 0.35 ? 0.66 - 0.5 * nx * nx : nz > -0.2 ? 0.16 : -0.42) ? hair : skin; // chul er dag er upore chul // chobi nai emon jayga
      const mix = Math.min(1, total * 4), o = (j * W + i) * 4;
      for (let k = 0; k < 3; k++) out.data[o + k] = base[k] * (1 - mix) + (total ? (sum[k] / total) * mix : 0);
      out.data[o + 3] = 255;
    }
  }
  g.putImageData(out, 0, 0);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function buildHead(c, shots) {
  const head = new THREE.Group();
  const skin = lambert(c.skin), hair = lambert(c.hairColor, { roughness: 0.65 });
  const real = Object.values(shots).some(Boolean), wrap = real ? lambert('#ffffff', { map: bake(c, shots) }) : null;
  add(head, shell(c, () => 1, () => true), wrap || skin);
  // mukh (chobi na thakle aka)
  if (!real) {
  const cap = new THREE.SphereGeometry(1, 56, 56, Math.PI / 2 - 1.3, 2.6, 0.35, 2.55);
  const pos = cap.attributes.position, uv = cap.attributes.uv, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    uv.setXY(i, 0.5 + v.x * 0.5, 0.5 + v.y * 0.5);
    headPoint(v, c).multiplyScalar(1.006);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  cap.computeVertexNormals();
  const map = new THREE.CanvasTexture(faceCanvas(c, null));
  map.colorSpace = THREE.SRGBColorSpace;
  add(head, cap, lambert('#ffffff', { map, transparent: true, depthWrite: false }));
  }
  for (const s of [-1, 1]) add(head, new THREE.SphereGeometry(0.04, 10, 10), skin, s * R * 0.86 * c.faceW, 0, -0.01).scale.set(0.45, 1, 0.75);
  // chul
  if (c.hair !== 'none') {
    const line = (x, y, z) => y > (z > 0.35 ? 0.66 - 0.5 * x * x : z > -0.2 ? 0.16 : -0.42);
    const thick = { short: () => 1.06, side: (x, y) => 1.07 + Math.max(0, y) * (x > -0.35 ? 0.09 : 0.02), curly: (x, y) => 1.12 + Math.max(0, y) * 0.06, long: () => 1.1, bun: () => 1.06, photo: (x, y) => 1.05 + Math.max(0, y) * 0.04 }[c.hair];
    add(head, shell(c, thick, line, c.hair === 'curly' ? 0.09 : 0), c.hair === 'photo' && wrap ? wrap : hair);
    if (c.hair === 'long') {
      const back = add(head, new THREE.CylinderGeometry(0.17 * c.faceW, 0.21, 0.46, 24, 1, true, Math.PI / 2, Math.PI), lambert(c.hairColor, { side: THREE.DoubleSide }), 0, -0.19, -0.015);
      back.scale.z = 0.95;
    }
    if (c.hair === 'bun') add(head, new THREE.SphereGeometry(0.095, 20, 16), hair, 0, 0.09, -0.2);
  }
  // dari
  if (c.beard !== 'none') {
    const mouth = (x, y) => Math.abs(x) < 0.27 && y > -0.62 && y < -0.38;
    const gof = (x, y, z) => z > 0.55 && Math.abs(x) < 0.33 && y <= -0.31 && y > -0.42;
    const area = {
      stubble: (x, y, z) => gof(x, y, z) || (z > -0.05 && y < -0.38 - 0.1 * (1 - Math.abs(x)) && !mouth(x, y)),
      full: (x, y, z) => gof(x, y, z) || (z > -0.05 && y < -0.36 - 0.18 * (1 - Math.abs(x)) && !mouth(x, y)),
      mustache: gof,
      goatee: (x, y, z) => gof(x, y, z) || (z > 0.25 && Math.abs(x) < 0.3 && y < -0.62),
    }[c.beard];
    const soft = c.beard === 'stubble';
    add(head, shell(c, () => (soft ? 1.012 : c.beard === 'full' ? 1.07 : 1.04), area), lambert(c.hairColor, soft ? { transparent: true, opacity: 0.38, depthWrite: false } : {}));
  }
  // kotha bolar mukh
  const mouth = add(head, new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: '#2a0d0d' }), 0, -0.48 * 1.16 * R, R * 0.93);
  mouth.scale.set(0.035, 0.012, 0.012);
  mouth.visible = false;
  return { head, mouth };
}

// asol 3D manusher body (opurbo.glb): tar matha sorie nijer matha boshai
async function buildReal(p, c, shots, realBody) {
  if (!(await realBody(p))) return null;
  const rig = p.userData.rig, body = rig.body;
  let outfit = null, headBone = null, neckBone = null;
  body.traverse((o) => {
    if (o.isBone && /^Head_/.test(o.name)) headBone ||= o;
    if (o.isBone && /^Neck_/.test(o.name)) neckBone ||= o;
    if (!o.isMesh) return;
    const name = o.material.name;
    if (/AvatarHead|Eye|Cornea|Teeth|haircut/i.test(name)) o.visible = false;
    else if (name === 'outfit') outfit = o;
    else if (name === 'AvatarBody') {
      o.material = lambert(c.skin, { normalMap: o.material.normalMap });
      o.userData.mine = true;
    }
  });
  if (outfit) { // kapor er bhaj thikbhabe rekhe rong bodlano
    const geo = outfit.geometry.clone(), pos = geo.attributes.position, colors = new Float32Array(pos.count * 3);
    const waist = c.top === 'kameez' ? 0.55 : c.top === 'panjabi' ? 0.68 : 0.98;
    const [top, pants, skin, shoe] = [c.topColor, c.pants, c.skin, '#1c1c20'].map((h) => new THREE.Color(h));
    for (let i = 0; i < pos.count; i++) {
      const x = Math.abs(pos.getX(i)), y = pos.getY(i);
      const color = y < 0.11 ? shoe : c.top === 'tshirt' && x > 0.37 ? skin : y > waist ? top : pants;
      color.toArray(colors, i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    outfit.geometry = geo;
    outfit.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, normalMap: outfit.material.normalMap });
    outfit.userData.mine = true;
  }
  const S = 2.1 / 1.82; // model er mitar -> game er map
  const neck = add(body, new THREE.CylinderGeometry(0.05 * S, 0.062 * S, 0.17 * S, 20), lambert(c.skin), 0, 1.5 * S, 0.005);
  const { head, mouth } = buildHead(c, shots);
  head.scale.setScalar(0.82);
  head.position.set(0, 1.66 * S, 0.025);
  body.add(head);
  body.scale.set(1 + (c.build - 1) * 0.6, c.height, 1 + (c.build - 1) * 0.6);
  p.updateWorldMatrix(true, true);
  headBone?.attach(head); // emote e matha nore
  neckBone?.attach(neck);
  addTalk(rig, mouth);
  return p;
}
function addTalk(rig, mouth) {
  rig.talk = (on, t) => {
    mouth.visible = on;
    if (on) mouth.scale.y = 0.006 + Math.abs(Math.sin(t * 13)) * 0.017;
  };
}

export async function buildCustom(p, cfg, realBody) {
  const c = { ...DEFAULT, ...cfg }, shots = {};
  for (const key of Object.keys(VIEWS)) shots[key] = await loadImage(c[key]);
  if (c.sex === 'male' && realBody && (await buildReal(p, c, shots, realBody))) return p;
  const female = c.sex === 'female', w = c.build;
  const skin = lambert(c.skin), top = lambert(c.topColor), pants = lambert(c.pants), shoe = lambert('#2b2b30');
  const body = new THREE.Group(), tall = new THREE.Group();
  p.add(body);
  body.add(tall);
  tall.scale.y = c.height;
  const rig = { body, legs: [], arms: [], phase: 0, speed: 0 };
  const joint = (parent, x, y, z) => {
    const j = new THREE.Group();
    j.position.set(x, y, z);
    parent.add(j);
    return j;
  };
  const long = c.top === 'panjabi' || c.top === 'kameez', short = c.top === 'tshirt';
  for (const s of [-1, 1]) {
    const hip = joint(tall, s * 0.12, 0.92, 0), knee = joint(hip, 0, -0.43, 0);
    add(hip, lathe([[0.02, 0.01], [0, 0.105 * w], [-0.2, 0.09 * w], [-0.44, 0.066 * w]]), pants);
    add(knee, lathe([[0.02, 0.064 * w], [-0.12, 0.072 * w], [-0.3, 0.052], [-0.41, 0.046]]), pants);
    add(knee, new THREE.SphereGeometry(0.068 * w, 14, 10), pants);
    add(knee, new THREE.CapsuleGeometry(0.062, 0.14, 4, 12), shoe, 0, -0.435, 0.05).rotation.x = Math.PI / 2;
    rig.legs.push({ hip, knee });
    const shoulder = joint(tall, s * (female ? 0.205 : 0.235) * w, 1.6, 0), elbow = joint(shoulder, 0, -0.33, 0);
    shoulder.rotation.z = s * 0.1;
    add(shoulder, new THREE.SphereGeometry(0.083 * w, 14, 12), top);
    if (short) {
      add(shoulder, lathe([[0, 0.08 * w], [-0.18, 0.068 * w]]), top);
      add(shoulder, lathe([[-0.17, 0.058 * w], [-0.34, 0.048 * w]]), skin);
      add(elbow, lathe([[0.01, 0.048 * w], [-0.08, 0.052 * w], [-0.3, 0.033]]), skin);
    } else {
      add(shoulder, lathe([[0, 0.08 * w], [-0.33, 0.056 * w]]), top);
      add(elbow, lathe([[0.01, 0.056 * w], [-0.28, 0.04]]), top);
    }
    add(elbow, new THREE.SphereGeometry(0.056 * w, 10, 10), short ? skin : top);
    const hand = add(elbow, new THREE.SphereGeometry(0.052, 12, 10), skin, 0, -0.34, 0);
    hand.scale.set(0.7, 1.25, 1);
    rig.arms.push({ shoulder, elbow });
  }
  const chest = female ? 0.2 : 0.235, waist = female ? 0.145 : 0.175, hips = female ? 0.22 : 0.19;
  const torso = add(tall, lathe([[1.71, 0.07], [1.66, 0.17 * w], [1.6, chest * w * 1.06], [1.46, chest * w * (female ? 1.08 : 1)], [1.2, waist * w], [1.0, hips * w], [0.9, hips * w * 0.92], [0.84, 0.01]], 28), top);
  torso.scale.z = 0.68;
  add(tall, lathe([[1.06, waist * w * 1.04], [0.97, hips * w * 1.015], [0.88, hips * w * 0.93], [0.83, 0.01]], 28), pants).scale.z = 0.7;
  if (long) { // panjabi / kameez er niche porjonto
    const skirt = add(tall, new THREE.CylinderGeometry(hips * w * 1.04, hips * w * (c.top === 'kameez' ? 1.55 : 1.22), 0.5, 28, 1, true), lambert(c.topColor, { side: THREE.DoubleSide }), 0, 0.82, 0);
    skirt.scale.z = 0.74;
    rig.skirt = skirt;
  }
  if (c.top === 'shirt' || c.top === 'panjabi') {
    const trim = lambert(c.topColor === '#f2f2ee' ? '#c9c9c4' : '#f2f2ee');
    for (let i = 0; i < 4; i++) add(tall, new THREE.SphereGeometry(0.012, 8, 6), trim, 0, 1.56 - i * 0.09, (chest - i * 0.014) * w * 0.7 + 0.004);
    add(tall, new THREE.TorusGeometry(0.076, 0.016, 8, 24), top, 0, 1.69, 0).rotation.x = Math.PI / 2;
  }
  add(tall, lathe([[1.8, 0.062], [1.66, 0.075]]), skin);
  const { head, mouth } = buildHead(c, shots);
  head.position.y = 1.955;
  body.add(head); // lomba hole-o matha er akar thik thake
  head.position.y += (c.height - 1) * 1.75;
  addTalk(rig, mouth);
  p.userData.rig = rig;
  return p;
}

// ---------- Banano'r screen ----------
const CSS = `
#creator{position:fixed;inset:0;z-index:20;display:flex;background:linear-gradient(#9cc4dd,#d9e8c8);color:#fff}
#creator .view{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column}
#creator .view canvas{flex:1 1 0;width:100%;min-height:0;touch-action:none}
#creator .side{width:min(360px,52vw);overflow-y:auto;background:rgba(34,44,54,.93);padding:8px 10px 20px;box-sizing:border-box}
#creator h4{margin:10px 0 4px;font-size:13px;color:#ffe2a0}
#creator .opts{display:flex;flex-wrap:wrap;gap:5px}
#creator button{min-height:34px;padding:4px 10px;font-size:12px}
#creator button.on{outline:3px solid #ffd166}
#creator .dot{width:32px;height:32px;min-height:0;border-radius:50%;padding:0;border:2px solid #fff}
#creator input[type=range]{width:100%}
#creator .moves{display:flex;gap:5px;justify-content:center;padding:6px;flex-wrap:wrap}
#creator .crop{display:block;margin:6px auto;border-radius:10px;touch-action:none;background:#111}
#creator small{display:block;opacity:.85;font-size:11px}
@media (orientation:portrait){#creator{flex-direction:column}#creator .view{flex:0 0 46%}#creator .side{width:100%;flex:1}}`;

const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};

function skinFrom(canvas) { // gal o kopal er gor rong
  const g = canvas.getContext('2d');
  const sum = [0, 0, 0];
  let n = 0;
  for (const [x, y] of [[58, 142], [122, 142], [84, 68]]) {
    const d = g.getImageData(x, y, 14, 12).data;
    for (let i = 0; i < d.length; i += 4) { sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2]; n++; }
  }
  return '#' + sum.map((v) => Math.round(v / n).toString(16).padStart(2, '0')).join('');
}

// locomote = game er hata/dour function; save(cfg) server e pathay
export function openCreator({ saved, locomote, save, close, realBody }) {
  const c = { ...DEFAULT, ...saved };
  const style = el('style', { textContent: CSS });
  const canvas = el('canvas'), side = el('div', { className: 'side' }), bar = el('div', { className: 'moves' });
  const root = el('div', { id: 'creator' }, el('div', { className: 'view' }, canvas, bar), side);
  document.body.append(style, root);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#6b6258', 2.2));
  const sun = new THREE.DirectionalLight('#fff4e0', 1.2);
  sun.position.set(2, 3, 4);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
  let model = null, version = 0, speed = 0, talking = false, closeUp = true, turn = 0.25, alive = true, last = performance.now();

  async function rebuild() {
    const mine = ++version, next = new THREE.Group();
    await buildCustom(next, c, realBody);
    if (mine !== version || !alive) return dispose(next);
    if (model) { scene.remove(model); dispose(model); }
    scene.add(model = next);
  }
  const dispose = (o) => o.traverse((m) => { if (!m.userData.mine) return; m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); });
  function frame(now) {
    if (!alive) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const { clientWidth: w, clientHeight: h } = canvas;
    if (w && h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    camera.position.set(0, closeUp ? 1.92 : 1.35, closeUp ? 1.9 : 5.2);
    camera.lookAt(0, closeUp ? 1.86 : 1.15, 0);
    if (model) {
      model.rotation.y = turn;
      locomote(model, speed, dt);
      model.userData.rig?.talk(talking, now / 1000);
    }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  let from = null;
  canvas.onpointerdown = (e) => { from = e.clientX; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = (e) => { if (from === null) return; turn += (e.clientX - from) * 0.012; from = e.clientX; };
  canvas.onpointerup = canvas.onpointercancel = () => (from = null);

  const view = (label, s, talk, near) => el('button', { textContent: label, onclick: () => { speed = s; talking = talk; closeUp = near; } });
  bar.append(view('Mukh', 0, false, true), view('Full body', 0, false, false), view('Hata', 3.5, false, false), view('Dour', 8, false, false), view('Kotha', 0, true, true));

  // ---- chobi boshano ----
  const crop = el('canvas', { width: 192, height: 240, className: 'crop' });
  const zoom = el('input', { type: 'range', min: 1, max: 4, step: 0.01, value: 1 });
  const shots = {}; // dik -> { img, px, py, zoom }
  let view4 = 'face', drag = null, timer = 0;
  const face = el('canvas', { width: 192, height: 240 });
  const paintFace = (key) => { // oi dik er chobi 'face' canvas e
    const g = face.getContext('2d'), { img, px, py, zoom: z } = shots[key];
    g.fillStyle = c.skin;
    g.fillRect(0, 0, 192, 240);
    const k = Math.max(192 / img.width, 240 / img.height) * z;
    g.drawImage(img, 96 - (img.width * k) / 2 + px, 120 - (img.height * k) / 2 + py, img.width * k, img.height * k);
  };
  function paint(apply) {
    const g = crop.getContext('2d'), shot = shots[view4];
    g.clearRect(0, 0, 192, 240);
    if (shot) { paintFace(view4); g.drawImage(face, 0, 0); }
    g.strokeStyle = '#ffd166'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(96, 122, 88, 116, 0, 0, 7); g.stroke();
    g.setLineDash([5, 5]);
    const side = view4 === 'faceR' ? 1 : view4 === 'faceL' ? -1 : 0;
    const lines = view4 === 'face' ? [[110, 58], [148, 16], [178, 28]] : [[110, 60]];
    for (const [y, half] of lines) { g.beginPath(); g.moveTo(96 - half, y); g.lineTo(96 + half, y); g.stroke(); }
    g.setLineDash([]);
    if (side) { g.beginPath(); g.moveTo(96 + side * 78, 136); g.lineTo(96 + side * 95, 148); g.lineTo(96 + side * 78, 158); g.stroke(); } // nak
    if (!apply || !shot) return;
    clearTimeout(timer);
    timer = setTimeout(() => { c[view4] = face.toDataURL('image/jpeg', 0.82); rebuild(); }, 150);
  }
  crop.onpointerdown = (e) => { drag = [e.clientX, e.clientY]; crop.setPointerCapture(e.pointerId); };
  crop.onpointermove = (e) => {
    const shot = shots[view4];
    if (!drag || !shot) return;
    shot.px += e.clientX - drag[0]; shot.py += e.clientY - drag[1];
    drag = [e.clientX, e.clientY];
    paint(true);
  };
  crop.onpointerup = crop.onpointercancel = () => (drag = null);
  zoom.oninput = () => { if (shots[view4]) { shots[view4].zoom = Number(zoom.value); paint(true); } };
  const show = (key) => { // ei dik er crop box
    view4 = key;
    cropBox.hidden = !shots[key];
    if (shots[key]) zoom.value = shots[key].zoom;
    paint(false);
  };
  const file = el('input', { type: 'file', accept: 'image/*', hidden: true });
  file.onchange = () => {
    const f = file.files[0];
    file.value = '';
    if (!f) return;
    const url = URL.createObjectURL(f), img = new Image(), key = view4;
    img.onload = () => {
      URL.revokeObjectURL(url);
      shots[key] = { img, px: 0, py: 0, zoom: 1.4 };
      paintFace(key);
      if (key === 'face') { c.eye = 'photo'; c.skin = skinFrom(face); }
      else c.hair = 'photo'; // pash/pechon er chobi dile chul o chobi theke
      if (key === 'faceB') { // chul er rong pechon er chobi theke
        const d = face.getContext('2d').getImageData(80, 60, 32, 32).data, sum = [0, 0, 0];
        for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) sum[k] += d[i + k];
        c.hairColor = '#' + sum.map((v) => Math.round(v / (d.length / 4)).toString(16).padStart(2, '0')).join('');
      }
      paintFace(key);
      c[key] = face.toDataURL('image/jpeg', 0.82);
      show(key); draw(); rebuild();
    };
    img.onerror = () => alert('Ei chobi khola gelo na, onno chobi dao');
    img.src = url;
  };
  const cropBox = el('div', { hidden: true }, crop, zoom,
    el('small', { textContent: 'Chobi tene matha ta dag er bhetore boshao. Samner chobi te chokh, nak, mukh dag er upor. Slider diye zoom.' }));
  const drop = (key) => {
    delete shots[key];
    c[key] = '';
    if (!Object.keys(VIEWS).some((k) => c[k])) { if (c.hair === 'photo') c.hair = 'short'; c.eye = '#3b2314'; }
    show(key); draw(); rebuild();
  };

  // ---- option gulo ----
  const set = (key, value) => { c[key] = value; draw(); paint(false); rebuild(); };
  const title = (text) => el('h4', { textContent: text });
  const choose = (key, map) => el('div', { className: 'opts' }, ...Object.entries(map).map(([id, name]) =>
    el('button', { textContent: name, className: c[key] === id ? 'on' : '', onclick: () => set(key, id) })));
  const colors = (key, list) => el('div', { className: 'opts' }, ...list.map((color) => {
    const b = el('button', { className: 'dot' + (c[key] === color ? ' on' : ''), textContent: color === 'photo' ? '📷' : '', onclick: () => set(key, color) });
    b.setAttribute('aria-label', color);
    if (color !== 'photo') b.style.background = color;
    return b;
  }));
  const slider = (key, label, min, max) => {
    const input = el('input', { type: 'range', min, max, step: 0.02, value: c[key] });
    input.oninput = () => { c[key] = Number(input.value); clearTimeout(timer); timer = setTimeout(rebuild, 120); };
    return el('label', {}, el('small', { textContent: label }), input);
  };
  const busy = el('button', { textContent: 'Save kore use koro' });
  busy.onclick = async () => {
    busy.disabled = true;
    try { await save({ ...c }); finish(); }
    catch (e) { alert(e.message); busy.disabled = false; }
  };
  function draw() {
    const y = side.scrollTop;
    side.replaceChildren(
      el('div', { className: 'opts' }, busy, el('button', { textContent: 'Bondho', onclick: () => finish() })),
      title('Nijer 4 ta chobi'),
      el('div', { className: 'opts' }, ...Object.entries(VIEWS).map(([key, name]) =>
        el('button', { textContent: (c[key] ? '✔ ' : '+ ') + name, className: view4 === key ? 'on' : '', onclick: () => { show(key); draw(); if (!c[key]) file.click(); } }))),
      ...(c[view4] ? [el('div', { className: 'opts' }, el('button', { textContent: 'Onno chobi', onclick: () => file.click() }),
        el('button', { textContent: 'Soriye dao', onclick: () => drop(view4) }))] : []),
      el('small', { textContent: 'Shoja, bhalo alo te, matha puro dekha jay emon chobi. Chobi server e save hobe, onno player ra dekhbe. Shudhu nijer chobi dao.' }),
      file, cropBox,
      title('Chele / Meye'), choose('sex', { male: 'Chele', female: 'Meye' }),
      title('Hair style'), choose('hair', HAIR), colors('hairColor', HAIRC),
      title('Beard'), choose('beard', BEARD),
      title('Skin tone'), colors('skin', SKIN),
      title('Eye color'), colors('eye', Object.keys(VIEWS).some((k) => c[k]) ? EYE : EYE.slice(1)),
      title('Mukher gorhon'), slider('faceW', 'Mukh chora', 0.85, 1.15), slider('jaw', 'Chowal', 0.8, 1.2), slider('nose', 'Nak', 0.6, 1.5),
      ...(Object.keys(VIEWS).some((k) => c[k]) ? [] : [slider('eyeSize', 'Chokh', 0.75, 1.3), slider('lips', 'Thot', 0.6, 1.6)]),
      title('Body'), slider('height', 'Uchchota', 0.92, 1.08), slider('build', 'Gorhon (chikon → mota)', 0.85, 1.3),
      title('Poshak'), choose('top', TOP), colors('topColor', CLOTH),
      title('Pant / Salwar'), colors('pants', CLOTH));
    side.scrollTop = y;
  }
  function finish() {
    alive = false;
    clearTimeout(timer);
    if (model) dispose(model);
    renderer.dispose();
    renderer.forceContextLoss();
    root.remove();
    style.remove();
    close?.();
  }
  for (const key of Object.keys(VIEWS)) loadImage(c[key]).then((img) => {
    if (img) shots[key] = { img, px: 0, py: 0, zoom: 1 };
    if (key === view4) show(key);
  });
  draw();
  rebuild();
  requestAnimationFrame(frame);
}
