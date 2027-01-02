// Nijer character: chobi theke mukh, chul, dari, rong, poshak. Game e-o eta-i banay.
import * as THREE from 'three';

export const HAIR = { none: 'Taak', short: 'Chhoto', side: 'Side part', curly: 'Kokra', long: 'Lomba', bun: 'Khopa' };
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
const PW = 288, PH = 360; // save kora chobir map
function headPoint(v, c) { // ek maper golok theke mathar akar
  const { x, y, z } = v;
  let px = x * 0.88 * c.faceW, pz = z * 0.98;
  if (y < 0) {
    const d = Math.pow(-y, 1.6);
    px *= 1 - d * (0.32 - 0.24 * (c.jaw - 0.8) / 0.4); // chowal
    if (z > 0) pz += d * z * 0.08;
  }
  const bump = (cx, cy, sx, sy) => (z > 0 ? Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2) : 0);
  pz += 0.17 * c.nose * bump(0, -0.2, 0.1, 0.13) + 0.06 * c.nose * bump(0, 0, 0.07, 0.2);
  pz -= 0.05 * (bump(-0.36, 0.08, 0.15, 0.1) + bump(0.36, 0.08, 0.15, 0.1));
  return v.set(px, y * 1.09, pz).multiplyScalar(R);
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

const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const grain = (x, y, z) => Math.sin(x * 61 + Math.sin(y * 37) * 3) * Math.sin(y * 53 + z * 29) * Math.sin(z * 71 + x * 17); // chuler dana
// chul kothay shuru: samne kopal, pashe kan er upor, pechone ghar
const hairline = (x, z) => 0.18 + sm(0.1, 0.65, z) * (0.46 - 0.4 * x * x) - sm(0.05, 0.6, -z) * 0.62;

// golok er chari dik er texture; paint(nx, ny, nz) -> [r, g, b, a]
function around(W, H, paint) {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), out = g.createImageData(W, H);
  for (let j = 0; j < H; j++) {
    const theta = (j / (H - 1)) * Math.PI, ny = Math.cos(theta), ring = Math.sin(theta);
    for (let i = 0; i < W; i++) {
      const phi = (i / W) * Math.PI * 2 - Math.PI / 2;
      out.data.set(paint(-Math.cos(phi) * ring, ny, Math.sin(phi) * ring), (j * W + i) * 4);
    }
  }
  g.putImageData(out, 0, 0);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
// chobi gulo: pixel pora, ar pash/pechoner alo samner sathe milano
function readShots(c, shots) {
  const data = {}, skin = rgb(c.skin);
  for (const key of Object.keys(VIEWS)) {
    if (!shots[key]) continue;
    const t = document.createElement('canvas');
    t.width = PW; t.height = PH;
    const x = t.getContext('2d');
    x.drawImage(shots[key], 0, 0, PW, PH);
    x.scale(PW / 192, PH / 240);
    if (key === 'face' && c.eye !== 'photo') for (const e of [61, 131]) { x.globalAlpha = 0.45; x.fillStyle = c.eye; x.beginPath(); x.arc(e, 110, 5.5, 0, 7); x.fill(); }
    const d = x.getImageData(0, 0, PW, PH).data, gain = [1, 1, 1];
    if (key === 'faceR' || key === 'faceL') { // gal er rong samner moto
      const m = x.getImageData(120, 210, 48, 42).data, sum = [0, 0, 0];
      for (let i = 0; i < m.length; i += 4) for (let k = 0; k < 3; k++) sum[k] += m[i + k] / (m.length / 4);
      for (let k = 0; k < 3; k++) gain[k] = Math.min(1.25, Math.max(0.8, skin[k] / Math.max(1, sum[k])));
    }
    data[key] = { d, gain };
  }
  return data;
}
// u: chobir 0..1 (baam theke), dim er bhetore thaklei nibo (bahirer background bad)
function sample(shot, u, ny) {
  const v = 0.5 - ny * 0.5, r = Math.hypot((u - 0.5) / 0.45, (v - 0.5) / 0.47);
  const mask = 1 - sm(0.78, 0.95, r);
  if (!shot || mask <= 0) return null;
  const i = (Math.min(PH - 1, Math.max(0, Math.round(v * (PH - 1)))) * PW + Math.min(PW - 1, Math.max(0, Math.round(u * (PW - 1))))) * 4;
  return { color: [0, 1, 2].map((k) => Math.min(255, shot.d[i + k] * shot.gain[k])), mask };
}
const mix = (out, hit, w) => { if (hit) for (let k = 0; k < 3; k++) out[k] += (hit.color[k] - out[k]) * w * hit.mask; };

// mukh o gayer chamra
function skinMap(c, data) {
  const skin = rgb(c.skin), hair = rgb(c.hairColor);
  return around(1024, 512, (x, y, z) => {
    const out = skin.slice(), bald = c.hair === 'none', under = bald ? 0 : sm(-0.03, 0.05, y - hairline(x, z));
    const side = x < 0 ? sample(data.faceR, 0.5 + z * 0.5, y) : sample(data.faceL, 0.5 - z * 0.5, y);
    mix(out, side, sm(0.55, 0.85, Math.abs(x)));
    mix(out, sample(data.faceB, 0.5 - x * 0.5, y), sm(0.35, 0.75, -z));
    // samner chobi shudhu mukh er dim e, jate background na lage
    const front = sample(data.face, 0.5 + x * 0.5, y);
    if (front) {
      const oval = Math.hypot(x / 0.8, (y + 0.1) / 0.76);
      mix(out, front, sm(0.1, 0.6, z) * (1 - sm(0.68, 1.08, oval)));
    }
    for (let k = 0; k < 3; k++) out[k] += (hair[k] - out[k]) * under;
    return [...out, 255];
  });
}
// chul: nijer rong e dana, pash/pechoner chobi thakle oi khan theke
function hairMap(c, data) {
  const hair = rgb(c.hairColor);
  return around(768, 384, (x, y, z) => {
    const shade = 1 + grain(x, y, z) * 0.45, out = hair.map((v) => Math.min(255, v * shade + 6 * Math.max(0, shade - 1)));
    const high = 1 - sm(0.6, 0.85, y); // mathar chandi te chobi na
    const side = x < 0 ? sample(data.faceR, 0.5 + z * 0.5, y) : sample(data.faceL, 0.5 - z * 0.5, y);
    mix(out, side, sm(0.65, 0.9, Math.abs(x)) * (1 - sm(0.1, 0.45, z)) * high);
    mix(out, sample(data.faceB, 0.5 - x * 0.5, y), sm(0.4, 0.75, -z) * high);
    return [...out, y + grain(z, x, y) * 0.025 > hairline(x, z) ? 255 : 0];
  });
}
function beardMap(c) {
  const hair = rgb(c.hairColor);
  return around(768, 384, (x, y, z) => {
    const ax = Math.abs(x), front = sm(0.45, 0.62, z);
    const mouth = (1 - sm(0.24, 0.3, ax)) * (1 - sm(0.08, 0.12, Math.abs(y + 0.5))) * front;
    const gof = front * (1 - sm(0.28, 0.36, ax)) * (1 - sm(0.035, 0.06, Math.abs(y + 0.36)));
    const jaw = sm(-0.12, 0.05, z) * sm(-0.03, 0.04, (c.beard === 'full' ? -0.36 : -0.4) - (c.beard === 'full' ? 0.18 : 0.12) * (1 - ax) - y) * (1 - mouth);
    const chin = sm(0.2, 0.35, z) * (1 - sm(0.26, 0.34, ax)) * sm(-0.03, 0.03, -0.62 - y);
    const a = { mustache: gof, goatee: Math.max(gof, chin), stubble: Math.max(gof, jaw), full: Math.max(gof, jaw) }[c.beard];
    const shade = 1 + grain(x * 1.7, y * 1.7, z * 1.7) * 0.5;
    return [...hair.map((v) => Math.min(255, v * shade)), a * (c.beard === 'stubble' ? 105 + grain(z, y, x) * 90 : 255)];
  });
}

function buildHead(c, shots) {
  const head = new THREE.Group();
  const skin = lambert(c.skin), hair = lambert(c.hairColor, { roughness: 0.65 });
  const data = readShots(c, shots), real = Object.keys(data).length > 0;
  add(head, shell(c, () => 1, () => true), lambert('#ffffff', { map: skinMap(c, data) }));
  // chobi na thakle chokh-mukh aka
  if (!data.face) {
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
  // kan
  for (const s of [-1, 1]) {
    const ear = add(head, new THREE.TorusGeometry(0.024, 0.009, 8, 20), skin, s * (R * 0.88 * c.faceW + 0.002), -0.005, -0.012);
    ear.rotation.y = s * 1.35;
    ear.scale.set(0.8, 1.3, 1);
    add(head, new THREE.SphereGeometry(0.022, 10, 10), skin, s * R * 0.87 * c.faceW, -0.008, -0.012).scale.set(0.35, 1.2, 0.8);
  }
  // chul
  const style = c.hair === 'photo' ? 'short' : c.hair;
  if (style !== 'none') {
    const thick = { short: (x, y) => 1.035 + Math.max(0, y) * 0.05, side: (x, y) => 1.04 + Math.max(0, y) * (x > -0.35 ? 0.11 : 0.03), curly: (x, y) => 1.1 + Math.max(0, y) * 0.06, long: () => 1.09, bun: () => 1.04 }[style];
    const map = hairMap(c, data);
    add(head, shell(c, thick, () => true, style === 'curly' ? 0.09 : 0), lambert('#ffffff', { map, alphaTest: 0.5, roughness: 0.7 }));
    if (style === 'long') {
      const back = add(head, new THREE.CylinderGeometry(0.17 * c.faceW, 0.21, 0.46, 24, 1, true, Math.PI / 2, Math.PI), lambert(c.hairColor, { side: THREE.DoubleSide }), 0, -0.19, -0.015);
      back.scale.z = 0.95;
    }
    if (style === 'bun') add(head, new THREE.SphereGeometry(0.095, 20, 16), hair, 0, 0.09, -0.2);
  }
  // dari
  if (c.beard !== 'none') {
    const grow = c.beard === 'full' ? 1.045 : c.beard === 'stubble' ? 1.012 : 1.028;
    add(head, shell(c, () => grow, () => true), lambert('#ffffff', { map: beardMap(c), transparent: true, depthWrite: false }));
  }
  // kotha bolar mukh
  const mouth = add(head, new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: '#2a0d0d' }), 0, -0.48 * 1.09 * R, R * (real ? 0.9 : 0.93));
  mouth.scale.set(0.035, 0.012, 0.012);
  mouth.visible = false;
  return { head, mouth };
}

// asol 3D manusher body (opurbo.glb): tar matha sorie nijer matha boshai
async function buildReal(p, c, shots, realBody) {
  if (!(await realBody(p, c.sex))) return null;
  const rig = p.userData.rig, body = rig.body;
  let outfit = null, headBone = null, neckBone = null;
  body.traverse((o) => {
    if (o.isBone && /^Head_/.test(o.name)) headBone ||= o;
    if (o.isBone && /^Neck_/.test(o.name)) neckBone ||= o;
    if (!o.isMesh) return;
    const name = o.material.name;
    if (/AvatarHead/i.test(name)) { // matha bad, kintu ghar ar buk er chamra thakbe
      const geo = o.geometry.clone(), at = geo.attributes.position, ix = geo.index.array, keep = [];
      for (let i = 0; i < ix.length; i += 3) if ([0, 1, 2].every((k) => at.getY(ix[i + k]) < 1.548 && !(at.getZ(ix[i + k]) > 0.08 && at.getY(ix[i + k]) > 1.52))) keep.push(ix[i], ix[i + 1], ix[i + 2]);
      geo.setIndex(keep);
      const nr = geo.attributes.normal, inner = at.clone(); // collar fure jate na beroy
      for (let i = 0; i < at.count; i++) inner.setXYZ(i, at.getX(i) - nr.getX(i) * 0.004, at.getY(i), at.getZ(i) - nr.getZ(i) * 0.004);
      geo.setAttribute('position', inner);
      o.geometry = geo;
      o.material = lambert(c.skin, { side: THREE.DoubleSide });
      o.userData.mine = true;
    } else if (/Eye|Cornea|Teeth|haircut/i.test(name)) o.visible = false;
    else if (name === 'outfit') outfit = o;
    else if (/^body_(face|hair|eyes)$/.test(name)) o.visible = false; // meye body (nila.glb)
    else if (/^body_(top|pants|hands|shoes)$/.test(name)) {
      const part = name.slice(5), color = { top: c.topColor, pants: c.pants, hands: c.skin, shoes: '#1c1c20' }[part];
      o.material = lambert(color, { normalMap: o.material.normalMap, side: THREE.DoubleSide });
      o.userData.mine = true;
    }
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
  const neck = add(body, new THREE.CylinderGeometry(0.04 * S, 0.044 * S, 0.09 * S, 20), lambert(c.skin), 0, 1.565 * S, 0.008);
  const { head, mouth } = buildHead(c, shots);
  head.scale.setScalar(0.7);
  head.position.set(0, 1.7 * S, 0.03);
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
  if (realBody && (await buildReal(p, c, shots, realBody))) return p;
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

function skinFrom(canvas) { // mukher majher gor rong (khub gaaro/ujjol pixel bad)
  const d = canvas.getContext('2d').getImageData(84, 120, 120, 165).data, px = [];
  for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2]]);
  px.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
  const mid = px.slice(px.length * 0.45, px.length * 0.75);
  return hex([0, 1, 2].map((k) => mid.reduce((t, p) => t + p[k], 0) / mid.length));
}

// chuler rong: majh borabor upore'r gaaro pixel gulo
function hairFrom(canvas, key) {
  const d = canvas.getContext('2d').getImageData(99, key === 'faceB' ? 75 : 24, 90, key === 'faceB' ? 90 : 66).data, px = [];
  for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2]]);
  px.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
  const dark = px.slice(px.length * 0.1, px.length * 0.4);
  return hex([0, 1, 2].map((k) => dark.reduce((t, p) => t + p[k], 0) / dark.length));
}

function jpeg(canvas) { // server er seemar moddhe
  let q = 0.86, data = canvas.toDataURL('image/jpeg', q);
  while (data.length > 58000 && q > 0.3) data = canvas.toDataURL('image/jpeg', (q -= 0.12));
  return data;
}

// locomote = game er hata/dour function; save(cfg) server e pathay
export function openCreator({ saved, locomote, save, close, realBody }) {
  const c = { ...DEFAULT, ...saved };
  if (c.hair === 'photo') c.hair = 'short';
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
  const face = el('canvas', { width: PW, height: PH });
  const paintFace = (key) => { // oi dik er chobi 'face' canvas e
    const g = face.getContext('2d'), { img, px, py, zoom: z } = shots[key];
    g.setTransform(PW / 192, 0, 0, PH / 240, 0, 0); // hisab 192x240 er, aka boro kore
    g.fillStyle = c.skin;
    g.fillRect(0, 0, 192, 240);
    const k = Math.max(192 / img.width, 240 / img.height) * z;
    g.drawImage(img, 96 - (img.width * k) / 2 + px, 120 - (img.height * k) / 2 + py, img.width * k, img.height * k);
  };
  function paint(apply) {
    const g = crop.getContext('2d'), shot = shots[view4];
    g.clearRect(0, 0, 192, 240);
    if (shot) { paintFace(view4); g.drawImage(face, 0, 0, 192, 240); }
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
    timer = setTimeout(() => { c[view4] = jpeg(face); rebuild(); }, 150);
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
      if (key === 'face' || key === 'faceB') { const col = hairFrom(face, key); if (col) c.hairColor = col; }
      if (c.hair === 'none') c.hair = 'short';
      paintFace(key);
      c[key] = jpeg(face);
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
    if (!Object.keys(VIEWS).some((k) => c[k])) { c.eye = '#3b2314'; }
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
