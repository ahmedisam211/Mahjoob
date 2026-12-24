const skip = /[\u064B-\u065F\u0670\u0640]/;
const map = { أ: 'ا', إ: 'ا', آ: 'ا', ٱ: 'ا', ة: 'ه', ى: 'ي' };
export const normalize = s => [...(s || '')].filter(c => !skip.test(c)).map(c => map[c] || c.toLowerCase()).join('');
export const matches = (text, q) => normalize(text).includes(normalize(q.trim()));
// returns [before, hit, after] in the original text, diacritics intact
export function snippet(text, q) {
  const n = normalize(q.trim());
  for (const line of text.split('\n')) {
    let plain = ''; const at = [];
    for (let i = 0; i < line.length; i++) if (!skip.test(line[i])) { at.push(i); plain += normalize(line[i]); }
    const s = plain.indexOf(n);
    if (n && s >= 0) { const a = at[s], b = at[s + n.length] ?? line.length; return [line.slice(0, a), line.slice(a, b), line.slice(b)]; }
  }
}
