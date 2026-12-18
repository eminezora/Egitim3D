import { AuthForm } from '@/components/Forms';
import { configured, db } from '@/lib/supabase';
import Link from 'next/link';
import { examples } from '@/lib/catalog';
import { redirect } from 'next/navigation';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ materyal?: string | string[] }>;
}) {
  const { materyal } = await searchParams;
  const example = examples.find((r) => r.slug === materyal);
  const destination = example
    ? '/panel/talep?materyal=' + encodeURIComponent(example.slug)
    : '/panel';
  if (example && configured()) {
    const client = await db();
    const {
      data: { user },
    } = await client.auth.getUser();
    if (user) redirect(destination);
  }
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
      <AuthForm redirectTo={destination} />
      <p className="muted spacer">
        Henüz hesabınız yok mu?{' '}
        <Link className="teal" href="/okullar">
          Okulunuzu bulun ve üyelik başvurusu yapın.
        </Link>
      </p>
    </div>
  );
}
