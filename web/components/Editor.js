'use client';
import { useState } from 'react';
import { useArchive } from './Providers';
import { THEMES, FIELDS, platform, validate } from '../lib/validate.mjs';
const NAMES = { youtube: 'YouTube', soundcloud: 'SoundCloud', drive: 'Google Drive', archive: 'Archive.org', audio_url: 'رابط مباشر' };

export default function Editor({ kind, initial = {}, pub, label, onSubmit }) {
  const { diwans, poems } = useArchive();
  const [x, setX] = useState(() => ({ type: 'recording', field: FIELDS[0], theme_tags: [], ...initial, gloss: (initial.glossary || []).map(g => g.join(': ')).join('\n') }));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [find, setFind] = useState('');
  const set = (k, v) => setX(o => ({ ...o, [k]: v }));
  const field = (k, title, control) => <label key={k}>{title}{control}{errors[k] && <em role="alert">{errors[k]}</em>}</label>;
  const input = (k, title, props) => field(k, title, <input value={x[k] ?? ''} onChange={e => set(k, e.target.value)} {...props} />);
  const area = (k, title, rows = 4) => field(k, title, <textarea dir="rtl" rows={rows} value={x[k] ?? ''} onChange={e => set(k, e.target.value)} />);
  const select = (k, title, options) => field(k, title, <select value={x[k] ?? ''} onChange={e => set(k, e.target.value)}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>);
  const poemPicker = () => <>
    <label>ابحث عن القصيدة<input value={find} onChange={e => setFind(e.target.value)} placeholder="جزء من العنوان" /></label>
    {select('poem_id', 'القصيدة', [['', 'اختر قصيدة'], ...poems.filter(p => p.id === x.poem_id || p.title_ar.includes(find)).map(p => [p.id, p.title_ar])])}
  </>;
  async function submit(e) {
    e.preventDefault();
    const item = { ...x, glossary: x.gloss.split('\n').filter(l => l.trim()).map(l => { const [w, ...m] = l.split(':'); return [w.trim(), m.join(':').trim()]; }) };
    delete item.gloss;
    let err = validate(kind, item, pub);
    setErrors(err);
    if (Object.keys(err).length) return;
    setBusy(true);
    try { await onSubmit(item); }
    catch (f) { setErrors(f.errors || { form: f.message }); }
    setBusy(false);
  }
  return <form onSubmit={submit} className="editor card" noValidate>
    {kind === 'diwans' && <>{input('title_ar', 'اسم الديوان')}{input('year', 'السنة (اختياري)', { inputMode: 'numeric' })}{area('description', 'الوصف')}</>}
    {kind === 'poems' && <>
      {input('title_ar', 'عنوان القصيدة')}
      {select('diwan_id', 'الديوان', [['', 'اختر الديوان'], ...diwans.map(d => [d.id, d.title_ar]), ['__new', 'ديوان آخر (اقتراح)']])}
      {x.diwan_id === '__new' && input('new_diwan', 'اسم الديوان المقترح')}
      <fieldset><legend>الموضوعات</legend>{[...new Set([...THEMES, ...x.theme_tags])].map(t => <label key={t} className="chip"><input type="checkbox" checked={x.theme_tags.includes(t)} onChange={e => set('theme_tags', e.target.checked ? [...x.theme_tags, t] : x.theme_tags.filter(v => v !== t))} />{t}</label>)}</fieldset>
      {input('year', 'السنة (اختياري)', { inputMode: 'numeric' })}
      {area('full_text', 'نص القصيدة (سطر لكل شطر أو بيت، وسطر فارغ بين المقاطع)', 12)}
      {x.full_text && <div className="preview"><small>معاينة، {x.full_text.split('\n').filter(l => l.trim()).length} سطرًا</small><div className="verse">{x.full_text}</div></div>}
      {area('context_story', 'قصة القصيدة (اختياري)')}
      {area('gloss', 'معاني الكلمات (سطر لكل كلمة بصيغة: الكلمة: المعنى)')}
    </>}
    {kind === 'media' && <>
      {poemPicker()}
      {select('type', 'النوع', [['recording', 'إلقاء شعري'], ['song', 'أغنية']])}
      {input('title_ar', 'العنوان')}{input('performer_ar', 'المؤدي / الفنان')}{input('composer_ar', 'الملحن (اختياري)')}
      {input('year', 'السنة (اختياري)', { inputMode: 'numeric' })}
      {input('media_url', 'الرابط', { dir: 'ltr', type: 'url', placeholder: 'https://' })}
      {x.media_url && <small>{platform(x.media_url) ? 'المنصة: ' + NAMES[platform(x.media_url)] : 'الرابط غير صالح بعد'}</small>}
    </>}
    {kind === 'correction' && <>
      {poemPicker()}
      {select('field', 'ما الذي تريد تصحيحه؟', FIELDS.map(f => [f, f]))}
      {area('note', 'التصحيح المقترح أو المعلومة', 6)}
      {input('source', 'المصدر (اختياري)')}
    </>}
    {pub && <>{input('name', 'اسمك (اختياري)')}{input('email', 'بريدك (اختياري)', { type: 'email', dir: 'ltr' })}</>}
    {Object.keys(errors).length > 0 && <em role="alert">{errors.form || 'راجع الحقول المشار إليها.'}</em>}
    <button className="primary" disabled={busy}>{busy ? 'جارٍ الحفظ…' : label}</button>
  </form>;
}
