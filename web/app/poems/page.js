'use client';
import { useEffect, useState } from 'react';
import { useArchive } from '../../components/Providers';
import { PoemCard } from '../../components/Cards';
export default function Poems() {
  const { poems, diwans, media } = useArchive();
  const [f, set] = useState({ diwan: '', theme: '', sort: 'title' });
  useEffect(() => { const d = new URLSearchParams(location.search).get('diwan'); if (d) set(x => ({ ...x, diwan: d })); }, []);
  const has = p => media.some(m => m.poem_id === p.id);
  const by = { title: (a, b) => a.title_ar.localeCompare(b.title_ar, 'ar'), diwan: (a, b) => a.diwan_id.localeCompare(b.diwan_id), year: (a, b) => (a.year || 9999) - (b.year || 9999), media: (a, b) => has(b) - has(a) };
  const list = poems.filter(p => (!f.diwan || p.diwan_id === f.diwan) && (!f.theme || p.theme_tags?.includes(f.theme))).sort(by[f.sort]);
  const select = (key, label, options) => <select aria-label={label} value={f[key]} onChange={e => set({ ...f, [key]: e.target.value })}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>;
  return <>
    <h1>القصائد</h1>
    <div className="bar">
      {select('diwan', 'الديوان', [['', 'كل الدواوين'], ...diwans.map(d => [d.id, d.title_ar])])}
      {select('theme', 'الموضوع', [['', 'كل الموضوعات'], ...['وطنيات', 'أطفال', 'وجدانيات', 'سيرة', 'اجتماعية'].map(t => [t, t])])}
      {select('sort', 'الترتيب', [['title', 'أبجدي'], ['diwan', 'حسب الديوان'], ['year', 'حسب السنة'], ['media', 'المسجّلة أولًا']])}
    </div>
    <div className="grid">{list.map(p => <PoemCard key={p.id} poem={p} />)}</div>
    {!list.length && <p>لا قصائد بهذا التصنيف بعد.</p>}
  </>;
}
