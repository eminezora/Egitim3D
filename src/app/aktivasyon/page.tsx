import { AuthForm } from '@/components/Forms';
import { member } from '@/lib/supabase';
import { redirect } from 'next/navigation';
export default async function Page() {
  try {
    await member();
  } catch {
    redirect('/giris');
  }
  return (
    <div className="auth-card">
      <h1>Kişisel parolanızı belirleyin</h1>
      <p className="muted">
        Paylaşılan okul parolası kullanılmaz. En az 12 karakterlik kişisel bir parola seçin.
      </p>
      <AuthForm mode="password" />
    </div>
  );
}
