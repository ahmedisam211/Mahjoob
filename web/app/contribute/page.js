'use client';
import { useState } from 'react';
import { API } from '../../components/Providers';
import Editor from '../../components/Editor';
import '../upgrade.css';
const TYPES = [['poems', 'قصيدة جديدة'], ['media', 'تسجيل أو أغنية'], ['correction', 'تصحيح أو معلومة']];
export default function Contribute() {
  const [type, setType] = useState('poems');
  const [ref, setRef] = useState('');
  async function send({ name, email, ...item }) {
    const r = await fetch(API + '/submissions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, item, name, email }) })
      .catch(() => { throw new Error('تعذّر الاتصال بالخادم. نصك ما زال هنا، حاول مرة أخرى.'); });
    const data = await r.json().catch(() => ({}));
    if (r.status === 429) throw new Error('وصلتنا مساهمات كثيرة منك. حاول بعد ساعة.');
    if (!r.ok) throw Object.assign(new Error('تعذّر الإرسال.'), data);
    setRef(data.ref); scrollTo(0, 0);
  }
  if (ref) return <section className="card done">
    <h1>شكرًا لك</h1><p>وصلت مساهمتك وهي الآن قيد المراجعة.</p>
    <p>رقم المرجع: <b dir="ltr">{ref}</b></p>
    <button onClick={() => setRef('')}>إرسال مساهمة أخرى</button>
  </section>;
  return <div className="narrow">
    <h1>ساهم في الأرشيف</h1>
    <p>قد تكون عندك قصيدة محفوظة، أو تسجيل قديم، أو حكاية لا يعرفها غيرك. أرسلها لنا. يراجع المشرف كل مساهمة قبل نشرها، ولا يظهر شيء في الموقع مباشرة.</p>
    <div className="bar">{TYPES.map(([v, t]) => <button key={v} aria-pressed={type === v} onClick={() => setType(v)}>{t}</button>)}</div>
    <Editor key={type} kind={type} pub label="إرسال للمراجعة" onSubmit={send} />
  </div>;
}
