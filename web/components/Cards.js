'use client';
import Link from 'next/link';
import { useArchive } from './Providers';
import { snippet } from '../lib/arabic';
export function PoemCard({ poem, q }) {
  const { diwans, media } = useArchive();
  const hit = q && snippet(poem.full_text, q);
  const mine = media.filter(m => m.poem_id === poem.id);
  return <Link href={'/poems/' + poem.slug} className="card">
    <h3>{poem.title_ar}</h3>
    <p className="verse">{hit ? <>{hit[0]}<mark>{hit[1]}</mark>{hit[2]}</> : poem.full_text.split('\n').slice(0, 2).join('\n')}</p>
    <small><span>{diwans.find(d => d.id === poem.diwan_id)?.title_ar}</span><span>{poem.theme_tags?.join('، ')}</span>
      {mine.some(m => m.type === 'recording') && <span>🎙 تسجيل</span>}{mine.some(m => m.type === 'song') && <span>🎵 أغنية</span>}</small>
  </Link>;
}
export function MediaCard({ m }) {
  const { poems, play } = useArchive();
  const poem = poems.find(p => p.id === m.poem_id);
  return <div className="card">
    <h3>{m.title_ar}</h3>
    <p>{m.type === 'song' ? 'أغنية' : 'إلقاء'}، {m.performer_ar} {m.composer_ar && `، ألحان ${m.composer_ar}`} {m.year}</p>
    <button onClick={() => play(m)}>تشغيل</button> {poem && <Link href={'/poems/' + poem.slug}>قراءة القصيدة</Link>}
  </div>;
}
