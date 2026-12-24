'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useArchive } from '../components/Providers';
import { PoemCard, MediaCard } from '../components/Cards';
import { matches } from '../lib/arabic';
export default function Home() {
  const { poems, media, diwans } = useArchive();
  const [q, setQ] = useState('');
  const text = p => [p.title_ar, p.full_text, p.theme_tags?.join(' '), diwans.find(d => d.id === p.diwan_id)?.title_ar].join('\n');
  const found = q.trim() ? poems.filter(p => matches(text(p), q)) : poems.slice(0, 3);
  const songs = q.trim() ? media.filter(m => matches(`${m.title_ar} ${m.performer_ar} ${m.composer_ar}`, q) || found.some(p => p.id === m.poem_id)) : [];
  return <>
    <h1>محجوب شريف</h1>
    <p>(1948–2014) شاعر ومعلّم سوداني، لُقّب بشاعر الشعب. هنا قصائده ودواوينه وتسجيلاتها في مكان واحد.</p>
    <input id="search" className="wide" type="search" placeholder="ابحث في القصائد والدواوين والفنانين" value={q} onChange={e => setQ(e.target.value)} />
    <h2>{q.trim() ? 'القصائد' : 'قصائد مختارة'}</h2>
    <div className="grid">{found.map(p => <PoemCard key={p.id} poem={p} q={q} />)}</div>
    {!found.length && !songs.length && <p>لا نتائج. جرّب كلمة أخرى.</p>}
    {songs.length > 0 && <><h2>التسجيلات والأغاني</h2><div className="grid">{songs.map(m => <MediaCard key={m.id} m={m} />)}</div></>}
    <h2>الدواوين</h2>
    <div className="bar">{diwans.map(d => <Link key={d.id} className="card" href={'/poems?diwan=' + d.id}>{d.title_ar}</Link>)}</div>
    <Link href="/media">كل التسجيلات والأغاني</Link>
  </>;
}
