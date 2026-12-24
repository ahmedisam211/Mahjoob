'use client';
import Link from 'next/link';
export default function Header() {
  const toggle = () => {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t; localStorage.theme = t;
  };
  return <header>
    <Link href="/" className="brand">محجوب شريف</Link>
    <nav>{[['/', 'الرئيسية'], ['/poems', 'القصائد'], ['/media', 'التسجيلات والأغاني'], ['/contribute', 'ساهم في الأرشيف']].map(([h, t]) => <Link key={h} href={h}>{t}</Link>)}</nav>
    <Link href="/#search">بحث</Link>
    <button onClick={toggle} aria-label="تبديل المظهر">◐</button>
  </header>;
}
