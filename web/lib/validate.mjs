export const THEMES = ['وطنيات', 'أطفال', 'وجدانيات', 'سيرة', 'اجتماعية'];
export const FIELDS = ['النص', 'العنوان', 'الديوان', 'السنة', 'القصة', 'معاني الكلمات'];
export function platform(value) {
  try {
    const u = new URL(value), h = u.hostname.replace(/^(www|m)\./, '');
    if (u.protocol !== 'https:') return null;
    return { 'youtube.com': 'youtube', 'youtu.be': 'youtube', 'soundcloud.com': 'soundcloud', 'drive.google.com': 'drive', 'archive.org': 'archive' }[h] || 'audio_url';
  } catch { return null; }
}
export function validate(kind, x, pub) {
  const e = {}, need = (k, m) => { if (!String(x[k] ?? '').trim()) e[k] = m; };
  if (kind !== 'correction') need('title_ar', 'اكتب العنوان');
  if (x.year && !(Number(x.year) >= 1900 && Number(x.year) <= 2100)) e.year = 'سنة غير صحيحة';
  if (kind === 'poems') {
    need('full_text', 'اكتب نص القصيدة'); need('diwan_id', 'اختر الديوان');
    if (x.diwan_id === '__new') need('new_diwan', 'اكتب اسم الديوان المقترح');
  }
  if (kind === 'media') {
    if (pub) { need('poem_id', 'اختر القصيدة'); need('performer_ar', 'اكتب اسم المؤدي'); }
    const p = platform(x.media_url);
    if (!p) e.media_url = 'أدخل رابطًا صحيحًا يبدأ بـ https://';
    else if (pub && p === 'audio_url') e.media_url = 'المواقع المقبولة: YouTube وSoundCloud وGoogle Drive وArchive.org';
  }
  if (kind === 'correction') { need('poem_id', 'اختر القصيدة'); need('note', 'اكتب التصحيح المقترح'); }
  if (x.email && !/^\S+@\S+\.\S+$/.test(x.email)) e.email = 'بريد غير صحيح';
  return e;
}
