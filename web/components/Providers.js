'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import seed from '../data/seed.json';
export const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const Ctx = createContext();
export const useArchive = () => useContext(Ctx);
const merge = (a, b) => [...new Map([...a, ...b].map(x => [x.id, x])).values()];
const youtube = u => u.match(/(?:v=|youtu\.be\/)([\w-]{11})/)?.[1];
export default function Providers({ children }) {
  const [data, setData] = useState(seed);
  const [track, play] = useState(null);
  useEffect(() => {
    fetch(API + '/content').then(r => r.json()).then(rows => {
      const of = k => rows.filter(r => r.kind === k).map(r => r.item);
      setData({ ...seed, poems: merge(seed.poems, of('poem')), media: merge(seed.media, of('media')) });
    }).catch(() => {});
  }, []);
  const url = track?.media_url;
  return <Ctx.Provider value={{ ...data, play }}>
    {children}
    {track && <aside className="player">
      <b>{track.title_ar}</b>
      {track.source_type === 'youtube' && youtube(url) ? <iframe key={url} src={`https://www.youtube-nocookie.com/embed/${youtube(url)}?autoplay=1`} allow="autoplay" title={track.title_ar} />
        : track.source_type === 'soundcloud' ? <iframe key={url} src={'https://w.soundcloud.com/player/?auto_play=true&url=' + encodeURIComponent(url)} allow="autoplay" title={track.title_ar} />
        : <audio key={url} src={url} controls autoPlay />}
      <button onClick={() => play(null)} aria-label="إغلاق">✕</button>
    </aside>}
  </Ctx.Provider>;
}
