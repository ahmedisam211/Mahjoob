import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID, timingSafeEqual } from 'node:crypto';
const { PORT = 3001, ADMIN_TOKEN = '', WEB_ORIGIN = 'http://localhost:3000', TURNSTILE_SECRET } = process.env;
if (ADMIN_TOKEN.length < 24) throw new Error('ADMIN_TOKEN must be at least 24 characters');
const db = new DatabaseSync(process.env.DB_PATH || 'archive.db');
db.exec(`CREATE TABLE IF NOT EXISTS submissions(id TEXT PRIMARY KEY, status TEXT, data TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS published(id TEXT PRIMARY KEY, kind TEXT, data TEXT)`);
const hits = new Map();
setInterval(() => hits.clear(), 3600_000);
const limited = (key, max) => { hits.set(key, (hits.get(key) || 0) + 1); return hits.get(key) > max; };
const clean = (v, n) => String(v ?? '').replace(/[<>\u0000-\u0008\u000B-\u001F]/g, '').trim().slice(0, n);
const admin = req => {
  const a = Buffer.from(req.headers.authorization || ''), b = Buffer.from('Bearer ' + ADMIN_TOKEN);
  return a.length === b.length && timingSafeEqual(a, b);
};
async function body(req) {
  let s = '';
  for await (const c of req) { s += c; if (s.length > 100_000) throw new Error('large'); }
  return JSON.parse(s);
}
async function human(token) {
  if (!TURNSTILE_SECRET) return true;
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret: TURNSTILE_SECRET, response: token || '' }) });
  return (await r.json()).success;
}
http.createServer(async (req, res) => {
  const send = (code, data) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff' }); res.end(JSON.stringify(data)); };
  res.setHeader('Access-Control-Allow-Origin', WEB_ORIGIN);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return send(204);
  try {
    const route = `${req.method} ${req.url}`;
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',').pop().trim();
    if (route === 'GET /content') return send(200, db.prepare('SELECT kind,data FROM published').all().map(r => ({ kind: r.kind, item: JSON.parse(r.data) })));
    if (route === 'POST /submissions') {
      if (limited(ip, 5)) return send(429, { error: 'rate' });
      const b = await body(req);
      if (!(await human(b.captcha))) return send(403, { error: 'captcha' });
      const d = { type: clean(b.type, 20), title: clean(b.title, 200), source: clean(b.source, 200), url: clean(b.url, 500), text: clean(b.text, 20000), name: clean(b.name, 100), email: clean(b.email, 200) };
      if (!['poem', 'media', 'correction'].includes(d.type) || !d.title || !(d.url || d.text)) return send(400, { error: 'invalid' });
      if (d.url && !/^https:\/\/((www\.|m\.)?youtube\.com|youtu\.be|soundcloud\.com|archive\.org|drive\.google\.com)\//.test(d.url)) return send(400, { error: 'url' });
      db.prepare('INSERT INTO submissions VALUES(?,?,?,?)').run(randomUUID(), 'pending', JSON.stringify(d), new Date().toISOString());
      return send(201, { ok: true });
    }
    if (!admin(req)) return send(limited('a' + ip, 30) ? 429 : 401, { error: 'auth' });
    if (route === 'GET /admin/submissions') return send(200, db.prepare("SELECT * FROM submissions WHERE status='pending' ORDER BY created_at").all().map(r => ({ ...r, data: JSON.parse(r.data) })));
    if (route === 'POST /admin/review') {
      const { id, action, kind, item } = await body(req);
      if (!['approve', 'reject'].includes(action)) return send(400, {});
      if (action === 'approve' && item) {
        if (!['poem', 'media'].includes(kind) || !item.title_ar || (kind === 'poem' ? !(item.slug && item.full_text) : !item.poem_id)) return send(400, { error: 'item' });
        db.prepare('INSERT OR REPLACE INTO published VALUES(?,?,?)').run(String(item.id || id), kind, JSON.stringify({ ...item, id: item.id || id }));
      }
      db.prepare('UPDATE submissions SET status=? WHERE id=?').run(action === 'approve' ? 'approved' : 'rejected', id);
      return send(200, { ok: true });
    }
    send(404, {});
  } catch { send(400, { error: 'bad request' }); }
}).listen(PORT);
