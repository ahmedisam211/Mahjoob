'use client';
import { useState } from 'react';
import { useArchive } from '../../components/Providers';
import { MediaCard } from '../../components/Cards';
export default function Media() {
  const { media, poems, diwans } = useArchive();
  const [f, set] = useState({});
  const diwanOf = m => diwans.find(d => d.id === poems.find(p => p.id === m.poem_id)?.diwan_id)?.title_ar;
  const fields = [['النوع', m => m.type === 'song' ? 'أغنية' : 'إلقاء شعري'], ['المؤدي', m => m.performer_ar], ['الملحن', m => m.composer_ar], ['الديوان', diwanOf]];
  const list = media.filter(m => fields.every(([k, get]) => !f[k] || get(m) === f[k]));
  return <>
    <h1>التسجيلات والأغاني</h1>
    <div className="bar">{fields.map(([k, get]) => <select key={k} aria-label={k} onChange={e => set({ ...f, [k]: e.target.value })}>
      <option value="">{k}: الكل</option>{[...new Set(media.map(get).filter(Boolean))].map(v => <option key={v}>{v}</option>)}</select>)}</div>
    <div className="grid">{list.map(m => <MediaCard key={m.id} m={m} />)}</div>
    {!list.length && <p>لا تسجيلات بهذه الاختيارات.</p>}
  </>;
}
