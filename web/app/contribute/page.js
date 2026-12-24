'use client';
import { useState } from 'react';
import { API } from '../../components/Providers';
export default function Contribute() {
  const [msg, setMsg] = useState('');
  async function send(e) {
    e.preventDefault(); const form = e.target;
    try {
      const r = await fetch(API + '/submissions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      if (r.ok) form.reset();
      setMsg(r.ok ? 'وصلت مساهمتك وهي قيد المراجعة.' : r.status === 429 ? 'محاولات كثيرة. حاول بعد ساعة.' : 'تعذّر الإرسال. أضف نصًا أو رابط https من YouTube أو SoundCloud أو archive.org أو Drive.');
    } catch { setMsg('تعذّر الاتصال بالخادم. حاول لاحقًا.'); }
  }
  return <>
    <h1>ساهم في الأرشيف</h1>
    <form onSubmit={send} className="grid">
      <select name="type" aria-label="نوع المساهمة"><option value="poem">نص قصيدة</option><option value="media">تسجيل أو أغنية</option><option value="correction">تصحيح أو معلومة</option></select>
      <input name="title" required placeholder="العنوان أو القصيدة المعنية" />
      <input name="source" placeholder="المؤدي أو المصدر" />
      <input name="url" type="url" placeholder="رابط خارجي" />
      <textarea name="text" rows="8" placeholder="أو اكتب النص هنا" />
      <input name="name" placeholder="اسمك (اختياري)" />
      <input name="email" type="email" placeholder="بريدك (اختياري)" />
      {/* Turnstile: render the widget here and send its token as "captcha" */}
      <button>إرسال للمراجعة</button>
    </form>
    <p role="status">{msg}</p>
  </>;
}
