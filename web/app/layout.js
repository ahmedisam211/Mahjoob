import './globals.css';
import Providers from '../components/Providers';
import Header from '../components/Header';
export const metadata = { title: 'أرشيف محجوب شريف', description: 'قصائد محجوب شريف وتسجيلاتها وأغانيها' };
export default function Layout({ children }) {
  return <html lang="ar" dir="rtl" suppressHydrationWarning>
    <head>
      <script dangerouslySetInnerHTML={{ __html: "try{document.documentElement.dataset.theme=localStorage.theme||'light'}catch(e){}" }} />
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Tajawal:wght@400;700&display=swap" />
    </head>
    <body><Providers><Header /><main>{children}</main></Providers></body>
  </html>;
}
