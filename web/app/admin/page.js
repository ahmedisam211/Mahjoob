'use client';
import { useEffect, useState } from 'react';
import { API, useArchive } from '../../components/Providers';
import Editor from '../../components/Editor';
import '../upgrade.css';
const TABS = { pending: 'الطلبات المعلقة', poems: 'القصائد', media: 'التسجيلات والأغاني', diwans: 'الدواوين' };
const KINDS = { poems: 'قصيدة', media: 'تسجيل', correction: 'تصحيح' };
const LABELS = { poem_id: 'القصيدة', field: 'الحقل', note: 'التصحيح', source: 'المصدر' };
// submissions sent before this update had a flat shape
const upgrade = d => d.item ? d : { ...d, type: d.type === 'poem' ? 'poems' : d.type, item: d.type === 'poem' ? { title_ar: d.title, full_text: d.text } : d.type === 'media' ? { title_ar: d.title, performer_ar: d.source, media_url: d.url } : { note: [d.title, d.text, d.url].filter(Boolean).join('\n'), source: d.source } };

export default function Admin() {
  const { diwans, poems, media, reload, offline } = useArchive();
  const [token, setToken] = useState('');
  const [typed, setTyped] = useState('');
  const [tab, setTab] = useState('pending');
  const [rows, setRows] = useState([]);
  const [edit, setEdit] = useState(null);
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState('');
  async function call(path, method = 'GET', body, t = token) {
    const r = await fetch(API + '/admin/' + path, { method, headers: { Authorization: 'Bearer ' + t, ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body) })
      .catch(() => { throw new Error('تعذّر الاتصال بالخادم.'); });
    const data = await r.json().catch(() => ({}));
    if (r.ok) return data;
    if (r.status === 401) logout();
    const text = r.status === 401 ? 'رمز المشرف غير صحيح.' : r.status === 429 ? 'محاولات كثيرة. حاول لاحقًا.' : data.error || 'تعذّر تنفيذ العملية.';
    throw Object.assign(new Error(text), { errors: data.errors });
  }
  function logout() { sessionStorage.removeItem('admin'); setToken(''); setRows([]); setEdit(null); }
  async function login(t) {
    try {
      await call('me', 'GET', null, t);
      sessionStorage.setItem('admin', t); setToken(t); setTyped(''); setMsg('');
      setRows(await call('submissions', 'GET', null, t));
    } catch (e) { setMsg(e.message); }
  }
  useEffect(() => { const t = sessionStorage.getItem('admin'); if (t) login(t); }, []);
  const refresh = async done => { setEdit(null); setMsg(done); await reload(); setRows(await call('submissions')); };
  const act = async (question, path, method, body, done) => {
    if (!confirm(question)) return;
    try { await call(path, method, body); await refresh(done); } catch (e) { setMsg(e.message); }
  };
  if (!token) return <form className="editor card done" onSubmit={e => { e.preventDefault(); login(typed.trim()); }}>
    <h1>دخول المشرف</h1>
    <label>رمز المشرف<input type="password" autoComplete="current-password" value={typed} onChange={e => setTyped(e.target.value)} required /></label>
    <em role="alert">{msg}</em><button className="primary">دخول</button>
  </form>;
  const list = { poems, media, diwans }[tab];
  return <>
    <div className="bar">
      {Object.entries(TABS).map(([k, t]) => <button key={k} aria-pressed={tab === k} onClick={() => { setTab(k); setEdit(null); setQ(''); setMsg(''); }}>{t}{k === 'pending' && ` (${rows.length})`}</button>)}
      <button onClick={logout}>تسجيل الخروج</button>
    </div>
    <p role="status">{offline ? 'المحتوى المعروض تجريبي لأن الخادم لم يستجب. أعد تحميل الصفحة قبل التعديل.' : msg}</p>
    {tab === 'pending' && rows.map(r => {
      const d = upgrade(r.data), kind = d.type, x = d.item;
      return <article className="card" key={r.id}>
        <h3>{KINDS[kind]}: {x.title_ar || poems.find(p => p.id === x.poem_id)?.title_ar}</h3>
        <p><small>{d.name || 'بلا اسم'} {d.email} {r.created_at.slice(0, 10)}</small></p>
        {x.media_url?.startsWith('https://') && <a href={x.media_url} target="_blank" rel="noopener noreferrer" dir="ltr">{x.media_url}</a>}
        {kind === 'correction' ? <>
          {Object.entries(x).filter(([, v]) => v).map(([k, v]) => <p key={k} className="pre"><b>{LABELS[k] || k}:</b> {k === 'poem_id' ? poems.find(p => p.id === v)?.title_ar : v}</p>)}
          <p>طبّق التصحيح من تبويب القصائد، ثم علّمه منجزًا.</p>
          <button onClick={() => act('تعليم الطلب منجزًا؟', `submissions/${r.id}/approve`, 'POST', {}, 'أُنجز الطلب.')}>تم التنفيذ</button>
        </> : <details><summary>مراجعة وتعديل قبل النشر</summary>
          <Editor kind={kind} initial={x} label="اعتماد ونشر" onSubmit={async item => { await call(`submissions/${r.id}/approve`, 'POST', { kind, item }); await refresh('نُشرت المساهمة.'); }} />
        </details>}
        <div className="bar">
          <button onClick={() => act('رفض هذا الطلب؟', `submissions/${r.id}/reject`, 'POST', {}, 'رُفض الطلب.')}>رفض</button>
          <button onClick={() => act('حذف الطلب نهائيًا؟', `submissions/${r.id}`, 'DELETE', null, 'حُذف الطلب.')}>حذف</button>
        </div>
      </article>;
    })}
    {tab === 'pending' && !rows.length && <p>لا توجد طلبات معلقة.</p>}
    {list && (edit ? <>
      <button onClick={() => setEdit(null)}>إلغاء</button>
      <Editor key={edit.id || 'new'} kind={tab} initial={edit} label="حفظ" onSubmit={async item => { await call(edit.id ? `${tab}/${edit.id}` : tab, edit.id ? 'PUT' : 'POST', item); await refresh('حُفظ.'); }} />
    </> : <>
      <div className="bar"><input type="search" placeholder="ابحث بالعنوان" value={q} onChange={e => setQ(e.target.value)} /><button className="primary" onClick={() => setEdit({})}>إضافة</button></div>
      {list.filter(x => x.title_ar.includes(q)).map(x => <div className="row" key={x.id}>
        <span>{x.title_ar}</span><button onClick={() => setEdit(x)}>تعديل</button>
        <button onClick={() => act(tab === 'poems' ? `حذف «${x.title_ar}»؟ ستبقى تسجيلاتها (${media.filter(m => m.poem_id === x.id).length}) دون ربط.` : `حذف «${x.title_ar}»؟`, `${tab}/${x.id}`, 'DELETE', null, 'حُذف.')}>حذف</button>
      </div>)}
    </>)}
  </>;
}
