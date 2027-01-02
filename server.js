const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer, WebSocket } = require('ws');

const PORT = process.env.PORT || 3000;
const { DATABASE_URL, GOOGLE_CLIENT_ID, FACEBOOK_APP_ID, FACEBOOK_APP_SECRET } = process.env;
const MAX_PLAYERS = 20;

// ---------- Storage ----------
// DATABASE_URL thakle Postgres. Na thakle file (shudhu test er jonno, Render e muche jay).
let db = null;
const FILE = path.join(__dirname, 'users.json');
let memory = {};
async function initStore() {
  if (DATABASE_URL) {
    const { Pool } = require('pg');
    db = new Pool({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: true } });
    await db.query(`CREATE TABLE IF NOT EXISTS users (
      id CHAR(8) PRIMARY KEY, login TEXT UNIQUE, token TEXT UNIQUE, data JSONB NOT NULL)`);
  } else if (fs.existsSync(FILE)) memory = JSON.parse(fs.readFileSync(FILE));
}
const saveFile = () => fs.writeFileSync(FILE, JSON.stringify(memory));
async function find(field, value) { // field: id | login | token
  if (!value) return null;
  if (db) {
    const r = await db.query(`SELECT id, login, token, data FROM users WHERE ${field} = $1`, [value]);
    return r.rows[0] || null;
  }
  return Object.values(memory).find((u) => u[field] === value) || null;
}
async function insert(u) { // false mane ID age theke ache
  if (db) {
    const r = await db.query('INSERT INTO users VALUES ($1,$2,$3,$4) ON CONFLICT (id) DO NOTHING',
      [u.id, u.login, u.token, u.data]);
    return r.rowCount === 1;
  }
  if (memory[u.id]) return false;
  memory[u.id] = u; saveFile(); return true;
}
async function update(u) {
  if (db) await db.query('UPDATE users SET token = $2, data = $3 WHERE id = $1', [u.id, u.token, u.data]);
  else { memory[u.id] = u; saveFile(); }
}

// ---------- Login ----------
const hash = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');
const cleanName = (n) => String(n || '').trim().slice(0, 16) || 'Player';
async function getJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('Login verify holo na');
  return r.json();
}
async function identify(provider, credential, name) {
  if (provider === 'guest') return { login: null, name };
  const c = encodeURIComponent(String(credential));
  if (provider === 'google' && GOOGLE_CLIENT_ID) {
    const g = await getJson('https://oauth2.googleapis.com/tokeninfo?id_token=' + c);
    if (g.aud !== GOOGLE_CLIENT_ID) throw new Error('Login verify holo na');
    return { login: 'google:' + g.sub, name: name || g.name };
  }
  if (provider === 'facebook' && FACEBOOK_APP_ID && FACEBOOK_APP_SECRET) {
    const d = await getJson(`https://graph.facebook.com/debug_token?input_token=${c}&access_token=${FACEBOOK_APP_ID}|${FACEBOOK_APP_SECRET}`);
    if (!d.data?.is_valid || d.data.app_id !== FACEBOOK_APP_ID) throw new Error('Login verify holo na');
    const me = await getJson('https://graph.facebook.com/me?fields=name&access_token=' + c);
    return { login: 'facebook:' + d.data.user_id, name: name || me.name };
  }
  throw new Error('Ei login ekhono chalu na');
}
async function profile(u) {
  const requests = [];
  for (const id of fill(u.data).requests) {
    const f = await find('id', id);
    if (f) requests.push({ id, name: f.data.name });
  }
  const friends = [];
  for (const id of u.data.friends) {
    const f = await find('id', id);
    if (f) friends.push({ id, name: f.data.name, level: f.data.level, online: isOnline(id) });
  }
  const { name, level, coins, outfit, owned, daily } = fill(u.data);
  const char = charOf(u), hasLook = Boolean(u.data.look);
  const partner = u.data.duo ? await find('id', u.data.duo) : null;
  const duo = partner && { id: partner.id, name: partner.data.name, online: isOnline(partner.id) };
  const inv = invites.get(u.id);
  const sender = inv && inv.until > Date.now() ? await find('id', inv.from) : null;
  const invite = sender && { from: sender.id, name: sender.data.name };
  const wait = Math.max(0, Math.ceil(((u.data.cooldown || 0) - Date.now()) / 1000));
  return { requests, hasLook, id: u.id, name, level, coins, char, outfit, owned, dailyReady: daily !== today(), friends, duo, invite, wait };
}
const SHOP = { classic: 0, red: 200, green: 200, white: 300, black: 400, jacket: 0, dress: 0 }; // outfit: dam
const charOf = (u) => (u.data.char === 'custom' && u.data.look ? `custom-${u.id}-${u.data.look.v}` : u.data.char);
// nijer banano chorittro: shudhu jana field gulo-i rakhi
function cleanLook(x) {
  const pick = (v, list) => { if (!list.includes(v)) throw new Error('Character er data thik na'); return v; };
  const color = (v) => { if (!/^#[0-9a-f]{6}$/.test(v)) throw new Error('Rong thik na'); return v; };
  const num = (v) => { if (!Number.isFinite(v)) throw new Error('Map thik na'); return Math.max(0.6, Math.min(1.6, v)); };
  const photo = (key) => {
    const v = x?.[key] || '';
    if (typeof v !== 'string' || v.length > 60000 || (v && !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v))) throw new Error('Chobi thik na');
    return v;
  };
  return { face: photo('face'), faceR: photo('faceR'), faceL: photo('faceL'), faceB: photo('faceB'), sex: pick(x.sex, ['male', 'female']), hair: pick(x.hair, ['none', 'short', 'side', 'curly', 'long', 'bun', 'photo']),
    beard: pick(x.beard, ['none', 'stubble', 'mustache', 'goatee', 'full']), top: pick(x.top, ['shirt', 'tshirt', 'panjabi', 'kameez']),
    skin: color(x.skin), eye: x.eye === 'photo' ? 'photo' : color(x.eye), hairColor: color(x.hairColor), topColor: color(x.topColor), pants: color(x.pants),
    ...Object.fromEntries(['faceW', 'jaw', 'nose', 'lips', 'eyeSize', 'height', 'build'].map((k) => [k, num(x[k])])) };
}
const today = () => new Date().toISOString().slice(0, 10);
function fill(d) {
  d.requests ||= []; d.char ||= 'male'; d.outfit ||= 'classic'; d.owned ||= ['classic'];
  for (const item of ['jacket', 'dress']) if (!d.owned.includes(item)) d.owned.push(item); // free
  return d;
}
async function auth(b) {
  const u = await find('token', hash(b.token));
  if (!u) throw new Error('Abar login koro');
  fill(u.data);
  return u;
}
async function save(u) {
  await update(u);
  return { profile: await profile(u) };
}

async function accept(u, f) {
  for (const [me, other] of [[u, f], [f, u]]) {
    me.data.requests = me.data.requests.filter((x) => x !== other.id);
    if (!me.data.friends.includes(other.id)) me.data.friends.push(other.id);
    await update(me);
  }
}
const SNACKS = { cola: 10, coffee: 50, cha: 10, cigarette: 20 };
const routes = {
  async '/api/login'(b) {
    const who = await identify(b.provider, b.credential, b.name && cleanName(b.name));
    const token = crypto.randomBytes(32).toString('hex');
    let u = await find('login', who.login);
    if (u) { u.token = hash(token); await update(u); }
    else {
      do { // 8 digit, karo sathe milbe na
        u = { id: String(crypto.randomInt(0, 1e8)).padStart(8, '0'), login: who.login, token: hash(token),
          data: { name: cleanName(who.name), level: 1, coins: 500, friends: [] } };
      } while (!(await insert(u)));
    }
    return { token, profile: await profile(u) };
  },
  async '/api/char'(b) {
    const u = await auth(b);
    if (!['male', 'female', 'opurbo', 'scarlet', 'nila'].includes(b.char) && !(b.char === 'custom' && u.data.look)) throw new Error('Character nai');
    u.data.char = b.char;
    return save(u);
  },
  async '/api/savelook'(b) {
    const u = await auth(b);
    u.data.look = { ...cleanLook(b.look), v: Date.now() };
    u.data.char = 'custom';
    return save(u);
  },
  async '/api/getlook'(b) {
    await auth(b);
    const u = await find('id', String(b.id));
    if (!u?.data.look) throw new Error('Character nai');
    return { look: u.data.look };
  },
  async '/api/buy'(b) {
    const u = await auth(b);
    if (!Object.hasOwn(SHOP, b.item)) throw new Error('Item nai');
    if (u.data.owned.includes(b.item)) throw new Error('Age theke kena ache');
    if (u.data.coins < SHOP[b.item]) throw new Error('Coin kom');
    u.data.coins -= SHOP[b.item];
    u.data.owned.push(b.item);
    return save(u);
  },
  async '/api/snack'(b) { // dokan theke khabar
    const { id } = await auth(b);
    if (!Object.hasOwn(SNACKS, b.item)) throw new Error('Item nai');
    let u;
    await queue(async () => {
      u = await find('id', id);
      if (fill(u.data).coins < SNACKS[b.item]) throw new Error('Taka kom');
      u.data.coins -= SNACKS[b.item];
      await update(u);
    });
    const p = players.get(id);
    if (p) { // 30 second hate thakbe, move er sathe sobai pabe
      const until = Date.now() + 30000;
      Object.assign(p, { item: b.item, until });
      setTimeout(() => { const q = players.get(id); if (q?.until === until) q.item = null; }, 30000);
    }
    return { profile: await profile(u) };
  },
  async '/api/equip'(b) {
    const u = await auth(b);
    if (!u.data.owned.includes(b.item)) throw new Error('Age kino');
    u.data.outfit = b.item;
    return save(u);
  },
  async '/api/daily'(b) {
    const u = await auth(b);
    if (u.data.daily === today()) throw new Error('Ajker bonus neya shesh');
    u.data.daily = today();
    u.data.coins += 100;
    return save(u);
  },
  async '/api/duo'(b) {
    const { id } = await auth(b);
    seen.set(id, Date.now());
    lastNote.delete(id);
    if (b.action === 'invite') await queue(() => duoInvite(id, String(b.id)));
    else if (b.action === 'reply') await queue(() => duoReply(id, String(b.id), b.ok === true));
    else if (b.action === 'unlink') await queue(() => duoUnlink(id));
    return { profile: await profile(await find('id', id)), note: lastNote.get(id) || '' };
  },
  async '/api/me'(b) {
    const u = await find('token', hash(b.token));
    if (!u) throw new Error('Abar login koro');
    seen.set(u.id, Date.now());
    return { profile: await profile(u) };
  },
  async '/api/friend'(b) {
    const { id } = await auth(b);
    let text = '';
    await queue(async () => {
      const u = await find('id', id), f = await find('id', String(b.id));
      if (!f || f.id === id) return (text = 'Ei ID pawa jay nai');
      fill(u.data); fill(f.data);
      if (u.data.friends.includes(f.id) && f.data.friends.includes(id)) return (text = 'Age theke bondhu');
      if (u.data.requests.includes(f.id)) return accept(u, f);
      if (!f.data.requests.includes(id) && f.data.requests.length < 30) {
        f.data.requests.push(id);
        await update(f);
        sendTo(f.id, { t: 'note', text: u.data.name + ' friend request pathiyeche' });
      }
      text = 'Request gelo';
    });
    return { profile: await profile(await find('id', id)), note: text };
  },
  async '/api/friendReply'(b) {
    const { id } = await auth(b);
    await queue(async () => {
      const u = await find('id', id), f = await find('id', String(b.id));
      if (!f || !fill(u.data).requests.includes(f.id)) return;
      if (b.ok === true) { fill(f.data); return accept(u, f); }
      u.data.requests = u.data.requests.filter((x) => x !== f.id);
      await update(u);
    });
    return { profile: await profile(await find('id', id)) };
  },
};

// ---------- HTTP ----------
const files = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/sitlaugh.json': ['sitlaugh.json', 'application/json'],
  '/creator.js': ['creator.js', 'text/javascript; charset=utf-8'],
  '/dismiss.json': ['dismiss.json', 'application/json'],
  '/mocap.json': ['mocap.json', 'application/json'],
  '/flower-card.png': ['flower-card.png', 'image/png'],
};
function reply(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
}
// repo root er .glb file gulo (naam choto hater, space chara)
const models = fs.readdirSync(__dirname).filter((f) => /^[a-z0-9-]+\.glb$/.test(f));
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/api/config') return reply(res, 200, { google: GOOGLE_CLIENT_ID || null, facebook: FACEBOOK_APP_ID || null, models });
  if (models.includes(url.slice(1))) {
    res.writeHead(200, { 'Content-Type': 'model/gltf-binary' });
    return fs.createReadStream(path.join(__dirname, url.slice(1))).pipe(res);
  }
  if (req.method === 'POST' && Object.hasOwn(routes, url)) {
    let body = '';
    req.on('data', (d) => { body += d; if (body.length > (url === '/api/savelook' ? 250000 : 8000)) req.destroy(); });
    req.on('end', async () => {
      try { reply(res, 200, await routes[url](JSON.parse(body))); }
      catch (e) { console.error(e.message); reply(res, 400, { error: e.message }); }
    });
    return;
  }
  if (!Object.hasOwn(files, url)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': files[url][1] });
  fs.createReadStream(path.join(__dirname, files[url][0])).pipe(res);
});

// ---------- Multiplayer ----------
const players = new Map(); // id -> {x, z, name, char, outfit, duo}
const sockets = new Map(); // id -> ws

// ---------- Duo: Unlinked -> Pending -> Active_Duo -> Cooldown_Unlink ----------
const invites = new Map(); // jake invite kora hoyeche -> {from, until}
// Hug / Kiss: onno jon Accept na korle kichui hoy na
const asks = new Map(); // jake chawa hoyeche -> {from, kind, until}
const near = (a, b) => a && b && !a.pose && !b.pose && Math.hypot(a.x - b.x, a.z - b.z) <= 6;
function pairAsk(from, to, kind) {
  if (from === to || !near(players.get(from), players.get(to))) return note(from, 'Aro kache jao');
  const old = asks.get(to);
  if (old && old.until > Date.now()) return note(from, 'Oi player er ekta request pending ache');
  asks.set(to, { from, kind, until: Date.now() + 15000 });
  sendTo(to, { t: 'pair_ask', from, kind, name: players.get(from).name });
  note(from, 'Request gelo');
}
function pairReply(id, from, ok) {
  const ask = asks.get(id);
  if (!ask || ask.from !== from || ask.until < Date.now()) return;
  asks.delete(id);
  if (!ok) return note(from, 'Na bolse');
  const a = players.get(from), b = players.get(id);
  if (!near(a, b)) return note(from, 'Dure chole gecho'), note(id, 'Dure chole gecho');
  let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
  if (d < 0.01) { dx = 0; dz = 1; d = 1; }
  // mota (code e banano) chorittro hole ektu dure, na hole ekjon arek joner bhitor dhuke jay
  const depth = (p) => (['male', 'female'].includes(p.char) ? [0.43, 0.43] : [0.28, 0.22])[ask.kind === 'hug' ? 0 : 1];
  const half = (depth(a) + depth(b)) / 2, mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
  const pa = { x: mx - (dx / d) * half, z: mz - (dz / d) * half }, pb = { x: mx + (dx / d) * half, z: mz + (dz / d) * half };
  Object.assign(a, pa);
  Object.assign(b, pb);
  broadcast({ t: 'pair', kind: ask.kind, a: from, b: id, pa, pb });
}
const INVITE_MS = 30000, COOLDOWN_MS = 60000;
let duoQueue = Promise.resolve(); // ek shathe duita accept jeno na hoy
const queue = (job) => (duoQueue = duoQueue.then(job).catch((e) => console.error(e.message)));
const sendTo = (id, msg) => {
  const s = sockets.get(id);
  if (s?.readyState === WebSocket.OPEN) s.send(JSON.stringify(msg));
};
async function duoState(id) {
  const u = await find('id', id);
  if (!u) return;
  const partner = u.data.duo ? await find('id', u.data.duo) : null;
  sendTo(id, { t: 'duo', partner: partner && { id: partner.id, name: partner.data.name, online: players.has(partner.id) },
    wait: Math.max(0, Math.ceil(((u.data.cooldown || 0) - Date.now()) / 1000)) });
}
function setBadge(id, duo) {
  const p = players.get(id);
  if (!p) return;
  p.duo = duo;
  broadcast({ t: 'move', id, ...p }, sockets.get(id));
}
const lastNote = new Map(), seen = new Map(); // seen: home page e shesh kokhon chilo
const note = (id, text) => { lastNote.set(id, text); sendTo(id, { t: 'note', text }); };
const isOnline = (id) => players.has(id) || Date.now() - (seen.get(id) || 0) < 15000;
async function blocked(u) {
  if (u.data.duo) return 'Age theke duo ache';
  if ((u.data.cooldown || 0) > Date.now()) return 'Cooldown cholche, ektu pore';
  return null;
}
async function duoInvite(from, to) {
  if (from === to || !isOnline(to)) return note(from, 'Player online nai');
  const a = await find('id', from), b = await find('id', to);
  const why = await blocked(a) || (await blocked(b) && 'Oi player ekhon free na');
  if (why) return note(from, why);
  const old = invites.get(to);
  if (old && old.until > Date.now()) return note(from, 'Oi player er ekta invite pending ache');
  invites.set(to, { from, until: Date.now() + INVITE_MS });
  sendTo(to, { t: 'invite', from, name: a.data.name });
  note(from, 'Invite gelo (Pending)');
}
async function duoReply(to, from, ok) {
  const inv = invites.get(to);
  if (!inv || inv.from !== from || inv.until < Date.now()) return note(to, 'Invite ar nai');
  invites.delete(to);
  if (!ok) return note(from, 'Invite accept hoy nai');
  const a = await find('id', from), b = await find('id', to);
  if (await blocked(a) || await blocked(b)) return note(to, 'Ekhon duo hobe na');
  a.data.duo = to;
  b.data.duo = from;
  await update(a);
  await update(b);
  setBadge(from, to);
  setBadge(to, from);
  note(from, 'Duo hoye gelo!');
  note(to, 'Duo hoye gelo!');
  await duoState(from);
  await duoState(to);
}
async function duoUnlink(id) {
  const a = await find('id', id);
  if (!a?.data.duo) return;
  const b = await find('id', a.data.duo);
  for (const u of [a, b]) {
    if (!u) continue;
    u.data.duo = null;
    u.data.cooldown = Date.now() + COOLDOWN_MS;
    await update(u);
    setBadge(u.id, null);
    await duoState(u.id);
  }
}
const wss = new WebSocketServer({ server, maxPayload: 16384 });
function broadcast(msg, except) {
  const text = JSON.stringify(msg);
  for (const c of wss.clients) if (c !== except && c.readyState === WebSocket.OPEN) c.send(text);
}
const clamp = (v) => Math.max(-100, Math.min(100, v));
// football
const score = [0, 0];
let ball = { x: -52, y: 0.45, z: 52, vx: 0, vy: 0, vz: 0 }, ballOwner = null, goalAt = 0;

// ---------- Gari: ek garite ek driver ----------
const vehicles = [
  { id: 'r1', type: 'rickshaw', x: -24, z: 2.2, r: 1.57 }, { id: 'r2', type: 'rickshaw', x: 2.2, z: -28, r: 3.14 },
  { id: 'c1', type: 'cng', x: 26, z: -2.2, r: -1.57 }, { id: 'c2', type: 'cng', x: -2.2, z: 30, r: 0 },
].map((v) => ({ ...v, driver: null }));
const sendVehicles = () => broadcast({ t: 'veh', list: vehicles });
function leaveVehicle(id) {
  for (const v of vehicles) {
    if (v.driver !== id) continue;
    const f = v.type === 'cng' ? 0.9 : 0.7; // driver er theke gari ektu samne
    v.x += Math.sin(v.r) * f;
    v.z += Math.cos(v.r) * f;
    v.driver = null;
  }
}

wss.on('connection', async (ws, req) => {
  ws.on('error', () => {});
  const token = new URL(req.url, 'http://x').searchParams.get('token');
  const u = await find('token', hash(token)).catch(() => null);
  if (!u) return ws.close(1008, 'login');
  const id = u.id;
  if (ws.readyState !== WebSocket.OPEN) return;
  if (players.has(id) || players.size >= MAX_PLAYERS) return ws.close(1013, 'busy');
  const { outfit } = fill(u.data), char = charOf(u);
  players.set(id, { x: 0, z: 0, char, outfit, name: u.data.name, duo: u.data.duo || null });
  sockets.set(id, ws);
  const ice = [{ urls: 'stun:stun.l.google.com:19302' }];
  if (process.env.TURN_URL) ice.push({ urls: process.env.TURN_URL, username: process.env.TURN_USER, credential: process.env.TURN_PASS });
  ws.send(JSON.stringify({ t: 'welcome', id, players: Object.fromEntries(players), vehicles, ice, score, ball }));
  broadcast({ t: 'move', id, ...players.get(id) }, ws);
  queue(() => duoState(id));

  let count = 0, signals = 0;
  const timer = setInterval(() => (count = signals = 0), 1000);
  ws.on('message', (data) => {
    let m;
    try { m = JSON.parse(data); } catch { return; }
    if (!m) return;
    // voice er signal: shudhu jara mic join koreche tader moddhe
    if (m.t === 'rtc') {
      const to = String(m.to);
      if (++signals <= 200 && players.get(id)?.voice && players.get(to)?.voice) sendTo(to, { t: 'rtc', from: id, data: m.data });
      return;
    }
    if (++count > 30) return;
    if (m.t === 'voice') {
      const p = players.get(id);
      if (!p || p.voice) return;
      const peers = [...players].filter(([, o]) => o.voice).map(([k]) => k);
      p.voice = true;
      return sendTo(id, { t: 'voice', peers }); // notun jon-i call shuru kore
    }
    if (m.t === 'board') {
      const v = vehicles.find((x) => x.id === m.v), p = players.get(id);
      if (!v || v.driver || !p || Math.hypot(v.x - p.x, v.z - p.z) > 8) return;
      leaveVehicle(id);
      v.driver = id;
      return sendVehicles();
    }
    if (m.t === 'unboard') { leaveVehicle(id); return sendVehicles(); }
    if (m.t === 'ball' && [m.x, m.y, m.z, m.vx, m.vy, m.vz].every(Number.isFinite)) {
      const speed = (v) => Math.max(-40, Math.min(40, v));
      ball = { x: clamp(m.x), y: Math.max(0.45, Math.min(20, m.y)), z: clamp(m.z), vx: speed(m.vx), vy: speed(m.vy), vz: speed(m.vz) };
      ballOwner = id;
      return broadcast({ t: 'ball', ...ball }, ws);
    }
    if (m.t === 'goal' && (m.side === 0 || m.side === 1)) { // je sheshe ball chuyeche tar, 5 second por por
      if (ballOwner !== id || Date.now() - goalAt < 5000) return;
      goalAt = Date.now();
      score[m.side]++;
      ballOwner = null;
      ball = { x: -52, y: 0.45, z: 52, vx: 0, vy: 0, vz: 0 };
      return broadcast({ t: 'goal', score, name: players.get(id)?.name || '' });
    }
    if (m.t === 'move' && Number.isFinite(m.x) && Number.isFinite(m.z)) {
      const p = { ...players.get(id), x: clamp(m.x), z: clamp(m.z),
        r: Number.isFinite(m.r) ? m.r : 0, pose: ['sit', 'swing', 'ride'].includes(m.pose) ? m.pose : null };
      players.set(id, p);
      const v = vehicles.find((x) => x.driver === id);
      if (v) { v.x = p.x; v.z = p.z; v.r = p.r; }
      broadcast({ t: 'move', id, ...p }, ws);
    } else if (m.t === 'emote' && ['smile', 'laugh', 'wink', 'wave', 'cheer', 'dance', 'jump', 'dismiss', 'macarena', 'shrug', 'bow', 'stretch', 'fight'].includes(m.e)) {
      broadcast({ t: 'emote', id, e: m.e }, ws);
    } else if (m.t === 'chat' && [0, 1, 2, 3, 4].includes(m.i)) {
      broadcast({ t: 'chat', id, i: m.i }, ws); // shudhu ready message, tai spam/gali nai
    } else if (m.t === 'look') {
      queue(async () => {
        const fresh = await find('id', id);
        const p = players.get(id);
        if (!fresh || !p) return;
        p.outfit = fill(fresh.data).outfit;
        p.char = charOf(fresh);
        broadcast({ t: 'move', id, ...p }, ws);
      });
    }
    else if (m.t === 'pair_req' && ['hug', 'kiss'].includes(m.kind)) pairAsk(id, String(m.to), m.kind);
    else if (m.t === 'pair_reply') pairReply(id, String(m.from), m.ok === true);
    else if (m.t === 'duo_invite') queue(() => duoInvite(id, String(m.to)));
    else if (m.t === 'duo_reply') queue(() => duoReply(id, String(m.from), m.ok === true));
    else if (m.t === 'duo_unlink') queue(() => duoUnlink(id));
  });
  ws.on('close', () => {
    clearInterval(timer);
    leaveVehicle(id);
    sendVehicles();
    players.delete(id);
    sockets.delete(id);
    invites.delete(id);
    asks.delete(id);
    broadcast({ t: 'leave', id });
  });
});

initStore().then(() => server.listen(PORT, () => console.log('Listening on ' + PORT)));
