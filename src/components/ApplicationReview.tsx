'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { post, SubmitForm } from './Forms';
import { applicationUsername } from '@/lib/membership';
export type ReviewApplication = {
  id: string;
  school_id: string | null;
  school_name: string;
  full_name: string;
  email: string;
  status: string;
  website: string;
  code: string | null;
  invitation_state?: string;
  invitation_error?: string | null;
  invite_username?: string | null;
  notice_status?: string;
  notice_error?: string | null;
};
type School = { id: string; name: string; verification: string; source_url: string };
export function ApplicationReview({
  applications,
  schools,
  enabled,
  mailReady,
}: {
  applications: ReviewApplication[];
  schools: School[];
  enabled: boolean;
  mailReady: boolean;
}) {
  const router = useRouter();
  const waiting = applications.some(
    (a) =>
      a.invitation_state === 'pending' ||
      a.invitation_state === 'preparing' ||
      a.notice_status === 'pending' ||
      a.notice_status === 'processing',
  );
  useEffect(() => {
    if (!waiting) return;
    let n = 0;
    const timer = setInterval(() => {
      router.refresh();
      if (++n >= 12) clearInterval(timer);
    }, 5000);
    return () => clearInterval(timer);
  }, [waiting, router]);
  return (
    <section className="panel-card" id="basvurular">
      <h2>Üyelik başvuruları</h2>
      <p className="muted">
        Başvuruyu inceleyin. Tek onayınızla kişisel okul temsilcisi hesabı açılır ve öğretmene
        parola belirleme daveti gönderilir.
      </p>
      {!enabled && (
        <div className="alert">
          Yeni akışın kurulumu bekleniyor: 004_membership_workflow.sql dosyasını Supabase SQL
          Editor’da çalıştırın. Mevcut başvurular korunur.
        </div>
      )}
      {enabled && !mailReady && (
        <div className="alert">
          E-posta gönderimi henüz yapılandırılmadı. Başvurular kaydediliyor; bildirim ve aktivasyon
          davetleri için uygulamanın SMTP ayarlarını tamamlayın.
        </div>
      )}
      {applications.length ? (
        applications.map((a) => (
          <ApplicationCard
            key={a.id}
            application={a}
            schools={schools}
            enabled={enabled}
            mailReady={mailReady}
          />
        ))
      ) : (
        <p className="muted">Henüz başvuru yok.</p>
      )}
    </section>
  );
}
function ApplicationCard({
  application: a,
  schools,
  enabled,
  mailReady,
}: {
  application: ReviewApplication;
  schools: School[];
  enabled: boolean;
  mailReady: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  const router = useRouter();
  const [school, setSchool] = useState(a.school_id || '');
  const selected = schools.find((s) => s.id === school);
  const labels: Record<string, string> = {
    none: 'Başvuru incelenmeyi bekliyor',
    preparing: 'Hesap hazırlanıyor',
    pending: 'Aktivasyon daveti gönderim kuyruğunda',
    failed:
      a.status === 'approved'
        ? 'Onaylandı; e-posta gönderimi bekliyor'
        : 'Hesap hazırlığı tamamlanamadı',
    sent: 'Aktivasyon daveti gönderildi',
  };
  return (
    <div className="panel-card" id={'basvuru-' + a.id}>
      <h3>{a.school_name}</h3>
      <p>
        {a.full_name} · {a.email}
      </p>
      <p className="muted">
        {a.code || 'Kurum kodu bilinmiyor'} ·{' '}
        <a href={a.website} target="_blank" rel="noreferrer">
          Okul sitesi
        </a>
      </p>
      <span className="tag">
        {a.status === 'rejected' ? 'Reddedildi' : labels[a.invitation_state || 'none'] || a.status}
      </span>
      {a.notice_status && (
        <p className="muted">
          Size e-posta bildirimi:{' '}
          {
            (
              {
                pending: 'Kuyrukta',
                processing: 'Gönderiliyor',
                sent: 'Gönderildi',
                failed: 'Gönderilemedi',
              } as Record<string, string>
            )[a.notice_status]
          }
        </p>
      )}
      {a.notice_error && <p className="alert error">{a.notice_error}</p>}
      {a.invitation_error && <p className="alert error">{a.invitation_error}</p>}
      {a.invite_username && <p className="muted">Kullanıcı adı: {a.invite_username}</p>}
      {enabled && a.status !== 'rejected' && (a.status === 'pending' || !a.invite_username) && (
        <form
          className="form-stack spacer"
          onSubmit={async (e) => {
            e.preventDefault();
            const raw = Object.fromEntries(new FormData(e.currentTarget));
            setBusy(true);
            setMessage('');
            setError(false);
            try {
              await post('/api/applications/review', {
                id: a.id,
                decision: 'approve',
                school_id: school,
                source: raw.source || undefined,
                verified: raw.verified === 'on',
              });
              setMessage(
                'Başvuru onaylandı. Aktivasyon daveti otomatik gönderiliyor. Gönderim durumunu bu karttan takip edebilirsiniz.',
              );
              router.refresh();
            } catch (e) {
              setError(true);
              setMessage((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {a.school_id ? (
            <p className="muted">Bağlı okul: {selected?.name || a.school_name}</p>
          ) : (
            <label>
              Başvuruyu eşleştireceğiniz okul
              <select value={school} onChange={(e) => setSchool(e.target.value)} required>
                <option value="">Okul seçin</option>
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {selected && selected.verification !== 'Doğrulandı' && (
            <label>
              Kontrol ettiğiniz resmî okul kaynağı
              <input
                key={school}
                type="url"
                name="source"
                required
                defaultValue={a.website || selected.source_url}
              />
            </label>
          )}
          <p className="muted">
            Rol: Okul temsilcisi · Kullanıcı adı önerisi: {applicationUsername(a.full_name)} (Aynı
            ad varsa kısa bir sayı eklenir.)
          </p>
          <label className="checkbox">
            <input name="verified" type="checkbox" required />
            Kimliği, e-posta adresini, okul bilgilerini ve okul adına temsil yetkisini doğruladım.
          </label>
          <button className="button" disabled={busy || !mailReady}>
            {busy ? 'Hesap hazırlanıyor…' : 'Onayla ve aktivasyon daveti gönder'}
          </button>
          <button
            className="button secondary"
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError(false);
              try {
                await post('/api/applications/review', { id: a.id, decision: 'reject' });
                setMessage('Başvuru reddedildi.');
                router.refresh();
              } catch (e) {
                setError(true);
                setMessage((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            Başvuruyu reddet
          </button>
          {message && (
            <p role="status" className={'alert' + (error ? ' error' : '')}>
              {message}
            </p>
          )}
        </form>
      )}
      {enabled &&
        (a.notice_status === 'failed' ||
          (a.status === 'approved' && a.invitation_state === 'failed')) && (
          <div className="spacer">
            <SubmitForm
              endpoint="/api/mail/retry"
              button="Gönderilemeyen e-postayı yeniden dene"
              success="E-posta yeniden gönderim kuyruğuna alındı."
            >
              <input name="id" type="hidden" value={a.id} />
            </SubmitForm>
          </div>
        )}
    </div>
  );
}
