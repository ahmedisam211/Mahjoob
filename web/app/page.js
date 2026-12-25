'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useArchive } from '../components/Providers';
import { PoemCard, MediaCard } from '../components/Cards';
import Photo from '../components/Photo';
import Gallery from '../components/Gallery';
import { matches } from '../lib/arabic';
import { hero, bio, timeline, quotes, featured, gallery } from '../data/profile';
import './home.css';

export default function Home() {
  const { poems, media, diwans, offline } = useArchive();
  const [q, setQ] = useState('');
  const [n, setN] = useState(0);
  const searching = q.trim();
  const text = p => [p.title_ar, p.full_text, p.theme_tags?.join(' '), diwans.find(d => d.id === p.diwan_id)?.title_ar].join('\n');
  const found = searching ? poems.filter(p => matches(text(p), q)) : [];
  const songs = searching ? media.filter(m => matches(`${m.title_ar} ${m.performer_ar} ${m.composer_ar}`, q) || found.some(p => p.id === m.poem_id)) : [];
  const picks = featured.map(s => poems.find(p => p.slug === s)).filter(Boolean);
  const best = picks.length ? picks : poems.slice(0, 3);
  const chosen = quotes.length ? quotes : best.map(p => ({ slug: p.slug }));
  const verses = chosen.map(v => { const p = poems.find(x => x.slug === v.slug); return p && { p, text: v.text || p.full_text.split('\n').filter(l => l.trim()).slice(0, 2).join('\n') }; }).filter(Boolean);
  const verse = verses[n % verses.length];
  const grid = list => <div className="grid">{list}</div>;
  return <div className="home">
    <section className="hero">
      <div className="portrait"><Photo src={hero.portrait} alt={'صورة ' + hero.name} /></div>
      <div>
        <p className="epithet">{hero.epithet}</p>
        <h1>{hero.name}</h1>
        <p>{hero.intro}</p>
        <input id="search" className="wide" type="search" aria-label="بحث" placeholder="ابحث في القصائد والدواوين والفنانين" value={q} onChange={e => setQ(e.target.value)} />
        <div className="bar"><Link className="btn solid" href="/poems">تصفح القصائد</Link><Link className="btn" href="/media">الاستماع للتسجيلات والأغاني</Link><Link className="btn" href="/contribute">ساهم في الأرشيف</Link></div>
      </div>
    </section>

    {searching ? <section aria-live="polite">
      {found.length > 0 && <><h2>القصائد</h2>{grid(found.map(p => <PoemCard key={p.id} poem={p} q={q} />))}</>}
      {songs.length > 0 && <><h2>التسجيلات والأغاني</h2>{grid(songs.map(m => <MediaCard key={m.id} m={m} />))}</>}
      {!found.length && !songs.length && <p>لا نتائج. جرّب كلمة أخرى.</p>}
    </section> : <>
      <section>
        <h2>نبذة عن محجوب شريف</h2>
        <div className="two">{bio.map(b => <div key={b.title}><h3>{b.title}</h3><p>{b.text}</p></div>)}</div>
        <dl className="stats">{[['قصيدة', poems], ['ديوان', diwans], ['تسجيل وأغنية', media]].map(([label, list]) => <div key={label}><dt>{label}</dt><dd>{offline ? '—' : list.length}</dd></div>)}</dl>
      </section>

      <section>
        <h2>محطات في حياته</h2>
        <ol className="timeline">{timeline.map(t => <li key={t.title}><b>{t.year}</b><h3>{t.title}</h3><p>{t.text}</p></li>)}</ol>
      </section>

      {verse && <section className="quote card">
        <h2>أبيات مختارة</h2>
        <blockquote className="verse">{verse.text}</blockquote>
        <Link href={'/poems/' + verse.p.slug}>من قصيدة {verse.p.title_ar}</Link>
        {verses.length > 1 && <div className="bar"><button onClick={() => setN((n + verses.length - 1) % verses.length)}>السابق</button><button onClick={() => setN(n + 1)}>التالي</button></div>}
      </section>}

      <section><h2>معرض الصور</h2><Gallery items={gallery} /></section>

      <section>
        <h2>استكشف الأرشيف</h2>
        <h3>القصائد المميزة</h3>{grid(best.map(p => <PoemCard key={p.id} poem={p} />))}
        <h3>الدواوين</h3>{grid(diwans.map(d => <Link key={d.id} className="card" href={'/poems?diwan=' + d.id}><h3>{d.title_ar}</h3><small>{poems.filter(p => p.diwan_id === d.id).length} قصيدة</small></Link>))}
        <h3>أحدث التسجيلات والأغاني</h3>{grid(media.slice(-3).reverse().map(m => <MediaCard key={m.id} m={m} />))}
      </section>
    </>}
  </div>;
}
