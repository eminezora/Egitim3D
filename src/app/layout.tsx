import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { Menu, MapPin } from 'lucide-react';
import './globals.css';
import { AuthFragmentRouter } from '@/components/AuthFragmentRouter';
import { HeaderAccount } from '@/components/HeaderAccount';
import { HeaderRequestLink } from '@/components/HeaderRequestLink';
import { Suspense } from 'react';
export const metadata: Metadata = {
  title: { default: 'EĞİTİM3D | Birlikte tasarla, öğrenmeye dokun', template: '%s | EĞİTİM3D' },
  description:
    'Ahmetli’de öğretmen ihtiyacını meslek lisesi öğrencilerinin tasarım becerisiyle buluşturan açık eğitim materyali platformu.',
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" data-scroll-behavior="smooth">
      <body>
        <AuthFragmentRouter />
        <header className="header">
          <Link href="/" className="brand">
            <Image src="/brand/icon.svg" width={34} height={34} alt="" />
            <span>
              EĞİTİM<span className="teal">3D</span>
            </span>
          </Link>
          <nav aria-label="Ana menü">
            <Link href="/katalog">Açık katalog</Link>
            <Link href="/#nasil-calisir">Nasıl çalışır?</Link>
            <Link href="/okullar">Okullarımız</Link>
            <Link href="/hakkinda">Proje hakkında</Link>
          </nav>
          <div className="header-actions">
            <Suspense
              fallback={
                <Link href="/panel" className="login-link">
                  Hesabım
                </Link>
              }
            >
              <HeaderAccount className="login-link" />
            </Suspense>
            <HeaderRequestLink className="button small" />
          </div>
          <details className="mobile-menu">
            <summary aria-label="Menüyü aç">
              <Menu />
            </summary>
            <div>
              <Link href="/katalog">Açık katalog</Link>
              <Link href="/#nasil-calisir">Nasıl çalışır?</Link>
              <Link href="/okullar">Okullarımız</Link>
              <Link href="/hakkinda">Proje hakkında</Link>
              <Suspense fallback={<Link href="/panel">Hesabım</Link>}>
                <HeaderAccount />
              </Suspense>
              <HeaderRequestLink />
            </div>
          </details>
        </header>
        <main>{children}</main>
        <footer>
          <div>
            <Link href="/" className="brand">
              <Image src="/brand/icon.svg" width={28} height={28} alt="" />
              <span>
                EĞİTİM<span className="teal">3D</span>
              </span>
            </Link>
            <p>Birlikte tasarla. Öğrenmeye dokun.</p>
            <small>Ahmetli Şehit Hakkı Erdoğan Mesleki ve Teknik Anadolu Lisesi</small>
          </div>
          <div>
            <strong>Öğrenmek için, birlikte.</strong>
            <p>
              <MapPin size={15} /> Ahmetli, Manisa
            </p>
            <Link href="/hakkinda#gizlilik">Gizlilik ve kullanım koşulları</Link>
            <p>
              <Link href="/hakkinda#iletisim">Okul ve iletişim</Link>
            </p>
          </div>
          <div className="footer-note">
            Açık eğitim, ortak gelecek.
            <br />© {new Date().getFullYear()} EĞİTİM3D
          </div>
        </footer>
      </body>
    </html>
  );
}
