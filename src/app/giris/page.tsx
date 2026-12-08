import { AuthForm } from '@/components/Forms';
import { configured } from '@/lib/supabase';
import Link from 'next/link';
export default function Page() {
  return (
    <div className="auth-card">
      <div className="eyebrow">OKULUNUZUN ÜRETİM ALANI</div>
      <h1>Yeniden merhaba.</h1>
      <p className="muted">Davetinizle etkinleştirdiğiniz kişisel hesabınızla giriş yapın.</p>
      {!configured() && (
        <div className="alert">
          Supabase henüz yapılandırılmadı. Gerçek hesaplarla giriş için kurulum tamamlanmalıdır.
        </div>
      )}
      <AuthForm />
      <p className="muted spacer">
        Henüz hesabınız yok mu?{' '}
        <Link className="teal" href="/okullar">
          Okulunuzu bulun ve üyelik başvurusu yapın.
        </Link>
      </p>
    </div>
  );
}
