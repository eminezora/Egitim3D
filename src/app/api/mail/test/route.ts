import { NextResponse } from 'next/server';
import { member } from '@/lib/supabase';
import { checkOrigin, failure } from '@/lib/http';
import { mailConfigured, sendMail } from '@/lib/mail';
import { rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    checkOrigin(req);
    const { profile } = await member();
    if (profile.role !== 'admin')
      return NextResponse.json({ error: 'Yönetici yetkisi gerekiyor.' }, { status: 403 });
    if (!mailConfigured()) throw new Error('SMTP henüz yapılandırılmadı.');
    await rateLimit(req, 'smtp-test', profile.id, 3, 900);
    try {
      await sendMail({
        to: profile.email,
        subject: 'EĞİTİM3D — E-posta gönderim testi',
        text: 'Bu bir EĞİTİM3D e-posta gönderim testidir. SMTP bağlantısı üzerinden gönderildi. Bu işlem üyelik başvurusu veya yeni hesap oluşturmaz.',
        html: '<h2>E-posta gönderim testi</h2><p>Bu ileti EĞİTİM3D uygulamasının SMTP bağlantısı üzerinden gönderildi.</p><p>Bu işlem üyelik başvurusu veya yeni hesap oluşturmaz.</p>',
      });
    } catch (e) {
      const code = (e as { code?: string }).code;
      const message =
        code === 'EAUTH'
          ? 'Gmail oturumu açılamadı. SMTP_USER adresini ve SMTP_PASS uygulama şifresini kontrol edin.'
          : code === 'ETIMEDOUT' || code === 'ECONNECTION' || code === 'ESOCKET'
            ? 'SMTP bağlantısı kurulamadı. SMTP_HOST ve SMTP_PORT ayarlarını kontrol edin.'
            : 'E-posta gönderilemedi. SMTP ayarlarını ve Gmail gönderim limitlerini kontrol edin.';
      return NextResponse.json({ error: message }, { status: 502 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
