'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import seed from '../data/seed.json';
import { platform } from '../lib/validate.mjs';
export const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const Ctx = createContext();
export const useArchive = () => useContext(Ctx);
function embed(u) {
  const p = platform(u);
  const yt = p === 'youtube' && u.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/)?.[1];
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1`;
  if (p === 'soundcloud') return 'https://w.soundcloud.com/player/?auto_play=true&url=' + encodeURIComponent(u);
  const drive = p === 'drive' && u.match(/\/d\/([\w-]+)/)?.[1];
  if (drive) return `https://drive.google.com/file/d/${drive}/preview`;
  const ar = p === 'archive' && u.match(/\/details\/([^/?#]+)/)?.[1];
  if (ar) return 'https://archive.org/embed/' + ar;
}
export default function Providers({ children }) {
  const [data, setData] = useState(null);
  const [track, play] = useState(null);
  const reload = () => fetch(API + '/content', { cache: 'no-store' }).then(r => { if (!r.ok) throw r; return r.json(); }).then(setData);
  useEffect(() => { reload().catch(() => setData({ ...seed, offline: true })); }, []);
  const frame = track && embed(track.media_url);
  return <Ctx.Provider value={{ ...data, play, reload }}>
    {data ? children : <><main>جارٍ التحميل…</main></>}
    {track && <aside className="player">
      <b>{track.title_ar}</b>
      {frame ? <iframe key={frame} src={frame} allow="autoplay" title={track.title_ar} /> : <audio key={track.media_url} src={track.media_url} controls autoPlay />}
      <button onClick={() => play(null)} aria-label="إغلاق">✕</button>
    </aside>}
  </Ctx.Provider>;
}
