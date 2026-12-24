'use client';
import { useState } from 'react';
import { API } from '../../components/Providers';
const draft = s => JSON.stringify(s.data.type === 'poem'
  ? { kind: 'poem', item: { slug: s.id.slice(0, 8), title_ar: s.data.title, diwan_id: 'nafaj', theme_tags: [], year: null, full_text: s.data.text } }
  : s.data.type === 'media' ? { kind: 'media', item: { type: 'song', title_ar: s.data.title, poem_id: '', performer_ar: s.data.source, composer_ar: '', source_type: 'youtube', media_url: s.data.url } } : {}, null, 2);
export default function Admin() {
  const [token, setToken] = useState('');
  const [rows, setRows] = useState([]);
  const [msg, setMsg] = useState('');
  const call = (path, body) => fetch(API + path, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + token }, body: body && JSON.stringify(body) })
    .then(r => { if (!r.ok) throw r; return r.json(); });
  const load = () => call('/admin/submissions').then(r => { setRows(r); setMsg(r.length ? '' : 'لا توجد مساهمات معلّقة.'); }).catch(() => setMsg('تعذّر الدخول. تحقق من الرمز.'));
  const review = (e, id, action) => {
    try {
      const extra = action === 'approve' ? JSON.parse(e.target.closest('.card').querySelector('textarea').value) : {};
      call('/admin/review', { id, action, ...extra }).then(load).catch(() => setMsg('بيانات ناقصة.'));
    } catch { setMsg('صيغة JSON غير صحيحة.'); }
  };
  return <>
    <h1>مراجعة المساهمات</h1>
    <div className="bar"><input type="password" placeholder="رمز المشرف" value={token} onChange={e => setToken(e.target.value)} /><button onClick={load}>دخول</button></div>
    <p role="status">{msg}</p>
    {rows.map(s => <div className="card" key={s.id}>
      <pre dir="auto" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{Object.entries(s.data).map(([k, v]) => `${k}: ${v}`).join('\n')}</pre>
      <textarea className="wide" dir="ltr" rows="10" defaultValue={draft(s)} />
      <button onClick={e => review(e, s.id, 'approve')}>اعتماد ونشر</button> <button onClick={e => review(e, s.id, 'reject')}>رفض</button>
    </div>)}
  </>;
}
