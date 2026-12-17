import Link from 'next/link';
import { member, configured } from '@/lib/supabase';
import { roles, type Role } from '@/lib/workflow';
import { Logout } from '@/components/Forms';
import { redirect } from 'next/navigation';
export const dynamic = 'force-dynamic';
export default async function Layout({ children }: { children: React.ReactNode }) {
  if (!configured())
    return (
      <div className="container">
        <div className="panel-card">
          <h1>Üretim alanınız hazırlanıyor.</h1>
          <p>
            Talep, okul hesabı ve özel dosya işlemleri için Supabase bağlantısı gereklidir. Kurulum
            tamamlandığında kişisel davetinizle giriş yapabilirsiniz.
          </p>
          <div className="actions">
            <Link className="button" href="/katalog">
              Açık kataloğu incele
            </Link>
            <Link className="button secondary" href="/okullar">
              Okul rehberini incele
            </Link>
          </div>
        </div>
      </div>
    );
  let profile;
  try {
    ({ profile } = await member());
  } catch {
    redirect('/giris');
  }
  return (
    <div className="panel-layout">
      <aside className="sidebar">
        <strong>{profile.full_name}</strong>
        <small>{roles[profile.role as Role]}</small>
        <Link href="/panel">Genel bakış</Link>
        {profile.role !== 'student' && (
          <Link href="/panel/talep" className="button">
            Yeni materyal talebi
          </Link>
        )}
        <Link href="/panel/yardimci">EĞİTİM3D Yardımcısı</Link>
        {profile.role === 'admin' && <Link href="/panel/yonetim">Yönetim</Link>}
        <Link href="/aktivasyon">Parola değiştir</Link>
        <Logout />
      </aside>
      <div className="panel-main">{children}</div>
    </div>
  );
}
