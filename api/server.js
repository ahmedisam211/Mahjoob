import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { validate, platform } from '../web/lib/validate.mjs';
const { PORT = 3001, ADMIN_TOKEN = '', TURNSTILE_SECRET } = process.env;
const ORIGIN = (process.env.WEB_ORIGIN || 'http://localhost:3000').replace(/\/$/, '');
if (ADMIN_TOKEN.length < 24) throw new Error('ADMIN_TOKEN must be at least 24 characters');
const db = new DatabaseSync(process.env.DB_PATH || 'archive.db');
const TABLES = { diwans: 'diwans', poems: 'poems', media: 'media_items' };
db.exec(`CREATE TABLE IF NOT EXISTS submissions(id TEXT PRIMARY KEY, status TEXT, data TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS published(id TEXT PRIMARY KEY, kind TEXT, data TEXT);
CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY);
${Object.values(TABLES).map(t => `CREATE TABLE IF NOT EXISTS ${t}(id TEXT PRIMARY KEY, data TEXT)`).join(';')}`);

const all = k => db.prepare(`SELECT data FROM ${TABLES[k]}`).all().map(r => JSON.parse(r.data));
const get = (k, id) => { const r = db.prepare(`SELECT data FROM ${TABLES[k]} WHERE id=?`).get(String(id)); return r && JSON.parse(r.data); };
const put = (k, x) => db.prepare(`INSERT OR REPLACE INTO ${TABLES[k]} VALUES(?,?)`).run(x.id, JSON.stringify(x));

// one-time migration: earlier approvals first, then the sample data. published is left untouched.
if (!db.prepare("SELECT 1 FROM meta WHERE key='v2'").get()) {
  const seed = JSON.parse(readFileSync(new URL('../web/data/seed.json', import.meta.url)));
  db.exec('BEGIN');
  for (const r of db.prepare('SELECT kind,data FROM published').all()) put(r.kind === 'poem' ? 'poems' : 'media', JSON.parse(r.data));
  for (const k of Object.keys(TABLES)) for (const x of seed[k]) if (!get(k, x.id)) put(k, x);
  db.exec("INSERT INTO meta VALUES('v2'); COMMIT");
}

const clean = (v, n = 300) => String(v ?? '').replace(/[\u0000-\u0008\u000B-\u001F]/g, '').trim().slice(0, n);
const long = { full_text: 30000, context_story: 10000, note: 10000, description: 2000 };
const KEYS = {
  diwans: ['title_ar', 'description', 'year'],
  poems: ['title_ar', 'diwan_id', 'new_diwan', 'year', 'full_text', 'context_story'],
  media: ['title_ar', 'poem_id', 'type', 'performer_ar', 'composer_ar', 'year', 'media_url'],
  correction: ['poem_id', 'field', 'note', 'source']
};
function shape(kind, raw = {}) {
  const x = Object.fromEntries(KEYS[kind].map(k => [k, clean(raw[k], long[k])]));
  if (kind === 'poems') {
    x.theme_tags = (Array.isArray(raw.theme_tags) ? raw.theme_tags : []).slice(0, 10).map(t => clean(t, 40));
    x.glossary = (Array.isArray(raw.glossary) ? raw.glossary : []).slice(0, 100).map(g => [clean(g?.[0], 100), clean(g?.[1], 500)]).filter(g => g[0]);
  }
  if (kind === 'media') x.type = x.type === 'song' ? 'song' : 'recording';
  return x;
}
const fail = (code, body) => { throw Object.assign(new Error(), { code, body }); };
function save(kind, raw, id) {
  const x = shape(kind, raw), errors = validate(kind, x);
  if (x.poem_id && !get('poems', x.poem_id)) errors.poem_id = 'القصيدة غير موجودة';
  if (kind === 'poems' && x.diwan_id !== '__new' && !get('diwans', x.diwan_id)) errors.diwan_id = 'اختر الديوان';
  if (Object.keys(errors).length) fail(400, { errors });
  x.id = id || randomUUID();
  if ('year' in x) x.year = Number(x.year) || null;
  if (kind === 'poems') {
    if (x.diwan_id === '__new') { x.diwan_id = randomUUID(); put('diwans', { id: x.diwan_id, title_ar: x.new_diwan }); }
    delete x.new_diwan;
    x.slug = get('poems', x.id)?.slug || x.id;
  }
  if (kind === 'media') x.source_type = platform(x.media_url);
  put(kind, x);
  return x;
}
const hits = new Map();
setInterval(() => hits.clear(), 3600_000);
const limited = (key, max) => { hits.set(key, (hits.get(key) || 0) + 1); return hits.get(key) > max; };
const isAdmin = req => {
  const a = Buffer.from(req.headers.authorization || ''), b = Buffer.from('Bearer ' + ADMIN_TOKEN);
  return a.length === b.length && timingSafeEqual(a, b);
};
async function readBody(req) {
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > 200_000) fail(413, { error: 'large' }); chunks.push(c); }
  return JSON.parse(Buffer.concat(chunks).toString() || '{}');
}
async function human(token) {
  if (!TURNSTILE_SECRET) return true;
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret: TURNSTILE_SECRET, response: token || '' }) });
  return (await r.json()).success;
}
async function handle(req) {
  const [, a, b, id, action] = new URL(req.url, 'http://x').pathname.split('/');
  const m = req.method, ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',').pop().trim();
  if (m === 'GET' && a === 'content') return { diwans: all('diwans'), poems: all('poems'), media: all('media') };
  if (m === 'POST' && a === 'submissions') {
    const raw = await readBody(req), type = raw.type;
    if (!['poems', 'media', 'correction'].includes(type)) fail(400, { error: 'type' });
    const item = shape(type, raw.item), name = clean(raw.name, 100), email = clean(raw.email, 200);
    const errors = validate(type, { ...item, email }, true);
    if (Object.keys(errors).length) fail(400, { errors });
    if (!(await human(raw.captcha))) fail(403, { error: 'captcha' });
    if (limited(ip, 10)) fail(429, { error: 'rate' });
    const sid = randomUUID();
    db.prepare('INSERT INTO submissions VALUES(?,?,?,?)').run(sid, 'pending', JSON.stringify({ type, item, name, email }), new Date().toISOString());
    return { ref: sid.slice(0, 8) };
  }
  if (a !== 'admin') fail(404, {});
  if (!isAdmin(req)) fail(limited('a' + ip, 30) ? 429 : 401, { error: 'auth' });
  if (b === 'me') return { ok: true };
  if (b === 'submissions') {
    if (m === 'GET') return db.prepare("SELECT * FROM submissions WHERE status='pending' ORDER BY created_at").all().map(r => ({ ...r, data: JSON.parse(r.data) }));
    if (m === 'DELETE') { db.prepare('DELETE FROM submissions WHERE id=?').run(id); return { ok: true }; }
    const body = await readBody(req);
    const row = db.prepare("SELECT 1 FROM submissions WHERE id=? AND status='pending'").get(id);
    if (!row) fail(404, { error: 'gone' });
    if (!['approve', 'reject'].includes(action)) fail(404, {});
    if (action === 'approve' && ['poems', 'media'].includes(body.kind)) save(body.kind, body.item);
    db.prepare('UPDATE submissions SET status=? WHERE id=?').run(action === 'approve' ? 'approved' : 'rejected', id);
    return { ok: true };
  }
  if (!Object.hasOwn(TABLES, b)) fail(404, {});
  if (m === 'POST' && !id) return save(b, await readBody(req));
  if (!get(b, id)) fail(404, { error: 'gone' });
  if (m === 'PUT') return save(b, await readBody(req), id);
  if (m === 'DELETE') {
    if (b === 'diwans' && all('poems').some(p => p.diwan_id === id)) fail(409, { error: 'انقل قصائد هذا الديوان أو احذفها أولًا.' });
    if (b === 'poems') for (const x of all('media').filter(x => x.poem_id === id)) put('media', { ...x, poem_id: '' });
    db.prepare(`DELETE FROM ${TABLES[b]} WHERE id=?`).run(id);
    return { ok: true };
  }
  fail(404, {});
}
http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', ORIGIN);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  if (req.method === 'OPTIONS') return res.writeHead(204).end();
  let code = 200, out;
  try { out = await handle(req); }
  catch (e) { code = e.code >= 400 ? e.code : 400; out = e.body || { error: 'bad request' }; if (!e.body) console.error(e); }
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(out));
}).listen(PORT);
