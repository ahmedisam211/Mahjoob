'use client';
import { useRef, useState } from 'react';
import Photo from './Photo';
export default function Gallery({ items }) {
  const box = useRef(null);
  const [active, setActive] = useState(null);
  const open = item => { setActive(item); box.current.showModal(); };
  return <>
    <div className="masonry">{items.map(g => <button key={g.src} onClick={() => open(g)}><Photo src={g.src} alt={g.caption} /><span>{g.caption}</span></button>)}</div>
    <dialog ref={box} className="lightbox" aria-label="عرض الصورة" onClose={() => setActive(null)} onClick={e => e.target === box.current && box.current.close()}>
      {active && <figure><Photo key={active.src} src={active.src} alt={active.caption} /><figcaption>{active.caption}</figcaption><button onClick={() => box.current.close()}>إغلاق</button></figure>}
    </dialog>
  </>;
}
