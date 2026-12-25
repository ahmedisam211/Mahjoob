'use client';
import { useState } from 'react';
export default function Photo({ src, alt }) {
  const [broken, setBroken] = useState(false);
  return broken ? <span className="noimg" role="img" aria-label={alt}>صورة قريبًا</span>
    : <img src={src} alt={alt} loading="lazy" onError={() => setBroken(true)} />;
}
