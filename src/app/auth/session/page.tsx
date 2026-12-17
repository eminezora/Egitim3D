'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { createBrowserClient } from '@supabase/ssr';
import { readAuthFragment } from '@/lib/auth-fragment';

export default function SessionPage() {
  const started = useRef(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    async function complete() {
      const session = readAuthFragment(window.location.hash);
      // Remove credentials from browser history before doing asynchronous work.
      window.history.replaceState(null, '', window.location.pathname);
      if (!session) throw new Error('Geçersiz bağlantı');
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (!url || !key) throw new Error('Yapılandırma eksik');
      const client = createBrowserClient(url, key, {
        auth: { detectSessionInUrl: false },
      });
      const { error } = await client.auth.setSession(session);
      if (error) throw error;
      const { data, error: userError } = await client.auth.getUser();
      if (userError || !data.user) throw new Error('Oturum doğrulanamadı');
      // A full navigation starts server rendering after session cookies are written.
      window.location.replace('/aktivasyon');
    }
    void complete().catch(() => setFailed(true));
  }, []);

  return (
    <div className="auth-card">
      <h1>{failed ? 'Bağlantıyı yenileyelim.' : 'Hesabınız doğrulanıyor…'}</h1>
      {failed ? (
        <>
          <p role="alert">
            Bağlantı geçersiz veya süresi dolmuş olabilir. Yeni parola belirleme bağlantısı isteyin
            ve en son gelen e-postayı açın.
          </p>
          <Link className="button" href="/giris">
            Giriş ekranına dön
          </Link>
          <p className="muted spacer">
            Giriş ekranında “Parolamı unuttum” seçeneğini kullanabilirsiniz.
          </p>
        </>
      ) : (
        <p role="status">Parolanızı belirleyeceğiniz ekran hazırlanıyor.</p>
      )}
    </div>
  );
}
