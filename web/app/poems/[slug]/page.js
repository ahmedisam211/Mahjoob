'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useArchive } from '../../../components/Providers';
import { MediaCard } from '../../../components/Cards';
export default function Poem() {
  const { slug } = useParams();
  const { poems, diwans, media } = useArchive();
  const [size, setSize] = useState(1.2);
  const [note, setNote] = useState('');
  const p = poems.find(x => x.slug === decodeURIComponent(slug));
  if (!p) return <p>لم نجد هذه القصيدة. <Link href="/poems">كل القصائد</Link></p>;
  const diwan = diwans.find(d => d.id === p.diwan_id);
  const copy = (text, msg) => navigator.clipboard.writeText(text).then(() => setNote(msg));
  const share = () => navigator.share ? navigator.share({ title: p.title_ar, url: location.href }).catch(() => {}) : copy(location.href, 'نُسخ الرابط');
  return <article>
    <Link href={'/poems?diwan=' + p.diwan_id}>ديوان {diwan?.title_ar}</Link>
    <h1>{p.title_ar}</h1>
    <div className="bar">
      <button onClick={() => setSize(s => Math.min(2.4, s + .2))}>A+</button>
      <button onClick={() => setSize(s => Math.max(1, s - .2))}>A-</button>
      <button onClick={() => copy(p.full_text, 'نُسخت القصيدة')}>نسخ القصيدة</button>
      <button onClick={share}>مشاركة</button><span role="status">{note}</span>
    </div>
    <div className="verse" style={{ fontSize: size + 'rem' }}>{p.full_text}</div>
    <div className="grid">{media.filter(m => m.poem_id === p.id).map(m => <MediaCard key={m.id} m={m} />)}</div>
    {p.context_story && <details className="card"><summary>قصة القصيدة</summary><p>{p.context_story}</p></details>}
    {p.glossary?.length > 0 && <details className="card"><summary>معاني الكلمات</summary>{p.glossary.map(([w, m]) => <p key={w}><b>{w}</b>: {m}</p>)}</details>}
  </article>;
}
