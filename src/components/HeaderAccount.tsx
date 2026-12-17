import Link from 'next/link';
import { configured, db } from '@/lib/supabase';

export async function HeaderAccount({ className }: { className?: string }) {
  let signedIn = false;
  if (configured()) {
    const client = await db();
    const {
      data: { user },
    } = await client.auth.getUser();
    signedIn = Boolean(user);
  }
  return (
    <Link href={signedIn ? '/panel' : '/giris'} className={className}>
      {signedIn ? 'Panelim' : 'Giriş Yap'}
    </Link>
  );
}
