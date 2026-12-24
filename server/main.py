import os, json, time, sqlite3, secrets, urllib.request, urllib.parse
from contextlib import contextmanager
from typing import Literal, Optional
from fastapi import FastAPI, Header, HTTPException, Request, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

TOKEN = os.environ["ADMIN_TOKEN"]
SECRET = os.getenv("TURNSTILE_SECRET", "")
HOSTS = {"youtube.com", "youtu.be", "soundcloud.com", "archive.org", "drive.google.com"}
app = FastAPI(docs_url=None, redoc_url=None)
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("ORIGINS", "http://localhost:3000").split(","),
                   allow_methods=["GET", "POST"], allow_headers=["Authorization", "Content-Type"])

@contextmanager
def db():
    c = sqlite3.connect(os.getenv("DB", "archive.db"))
    c.row_factory = sqlite3.Row
    try:
        with c:
            yield c
    finally:
        c.close()

with db() as c:
    c.execute("""CREATE TABLE IF NOT EXISTS submissions(id INTEGER PRIMARY KEY, status TEXT DEFAULT 'pending',
      type TEXT, title TEXT, source TEXT, content_text TEXT, external_url TEXT, submitter_name TEXT,
      submitter_email TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)""")
    c.execute("CREATE TABLE IF NOT EXISTS items(id INTEGER PRIMARY KEY, kind TEXT, data TEXT)")

class Submission(BaseModel):
    type: Literal["poem", "media", "correction"]
    title: str = Field(min_length=1, max_length=200)
    source: str = Field("", max_length=200)
    content_text: str = Field("", max_length=10000)
    external_url: str = Field("", max_length=500)
    submitter_name: str = Field("", max_length=100)
    submitter_email: str = Field("", max_length=200)
    captcha: str = Field("", max_length=3000)

class Poem(BaseModel):
    title_ar: str
    diwan_id: int
    theme_tags: list[str]
    year: Optional[int] = None
    full_text: str = Field(min_length=1)
    context_story: str = ""
    glossary: list[tuple[str, str]] = []

class Media(BaseModel):
    type: Literal["recording", "song"]
    title_ar: str
    poem_id: Optional[int] = None
    performer_ar: str
    composer_ar: str = ""
    year: Optional[int] = None
    source_type: Literal["youtube", "soundcloud", "audio_url"]
    media_url: str = Field(pattern="^https://")

class Review(BaseModel):
    action: Literal["approve", "reject"]
    item: Optional[dict] = None

hits: dict[str, list[float]] = {}
def limit(request: Request):
    ip, now = request.client.host, time.time()
    hits[ip] = [t for t in hits.get(ip, []) if now - t < 600]
    if len(hits[ip]) >= 20:
        raise HTTPException(429)
    hits[ip].append(now)

def admin(request: Request, authorization: str = Header("")):
    if not secrets.compare_digest(authorization.encode(), f"Bearer {TOKEN}".encode()):
        limit(request)
        raise HTTPException(401)

@app.post("/api/submissions", dependencies=[Depends(limit)])
def submit(s: Submission):
    if not (s.content_text.strip() or s.external_url):
        raise HTTPException(422)
    if s.external_url:
        u = urllib.parse.urlparse(s.external_url)
        if u.scheme != "https" or (u.hostname or "").removeprefix("www.") not in HOSTS:
            raise HTTPException(422)
    if SECRET:
        body = urllib.parse.urlencode({"secret": SECRET, "response": s.captcha}).encode()
        with urllib.request.urlopen("https://challenges.cloudflare.com/turnstile/v0/siteverify", body, timeout=10) as r:
            if not json.load(r).get("success"):
                raise HTTPException(403)
    d = s.model_dump(exclude={"captcha"})
    with db() as c:
        c.execute(f"INSERT INTO submissions({','.join(d)}) VALUES({','.join('?' * len(d))})", list(d.values()))
    return {"status": "pending"}

@app.get("/api/content")
def content():
    out = {"poems": [], "media": []}
    with db() as c:
        for r in c.execute("SELECT * FROM items"):
            out[r["kind"]].append({**json.loads(r["data"]), "id": 1000 + r["id"]})
    return out

@app.get("/api/admin/submissions", dependencies=[Depends(admin)])
def pending():
    with db() as c:
        return [dict(r) for r in c.execute("SELECT * FROM submissions WHERE status='pending'")]

@app.post("/api/admin/submissions/{sid}", dependencies=[Depends(admin)])
def review(sid: int, r: Review):
    with db() as c:
        row = c.execute("SELECT type FROM submissions WHERE id=? AND status='pending'", (sid,)).fetchone()
        if not row:
            raise HTTPException(404)
        if r.action == "approve" and row["type"] != "correction":
            model, kind = (Media, "media") if row["type"] == "media" else (Poem, "poems")
            try:
                item = model(**(r.item or {}))
            except ValueError:
                raise HTTPException(422)
            c.execute("INSERT INTO items(kind,data) VALUES(?,?)", (kind, item.model_dump_json()))
        c.execute("UPDATE submissions SET status=? WHERE id=?", ("approved" if r.action == "approve" else "rejected", sid))
    return {"ok": True}
