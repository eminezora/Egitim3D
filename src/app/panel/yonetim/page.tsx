import { member, configured } from '@/lib/supabase';
import Link from 'next/link';
import { SubmitForm } from '@/components/Forms';
import { Admin } from '@/components/Admin';
import { notFound } from 'next/navigation';
import { after } from 'next/server';
import { adminDb } from '@/lib/supabase';
import { membershipWorkflowReady } from '@/lib/membership-db';
import { mailConfigured } from '@/lib/mail';
import { processMembershipMail } from '@/lib/mail-jobs';
export default async function Page() {
  if (!configured()) return null;
  const { client, profile } = await member();
  if (profile.role !== 'admin') notFound();
  const workflowReady = await membershipWorkflowReady(client);
  const mailReady = mailConfigured();
  if (workflowReady && mailReady)
    after(async () => {
      try {
        await processMembershipMail(adminDb());
      } catch {
        console.error('Başvuru e-posta kuyruğu işlenemedi.');
      }
    });
  const applicationFields =
    'id,school_id,school_name,full_name,email,status,website,code' +
    (workflowReady ? ',invitation_state,invitation_error,invite_username' : '');
  const results = await Promise.all([
    client.from('schools').select('*').order('name'),
    client.from('profiles').select('*').order('created_at', { ascending: false }),
    client.from('applications').select(applicationFields).order('created_at', { ascending: false }),
    client.from('school_checks').select('*'),
    client.from('history').select('*').order('created_at', { ascending: false }).limit(100),
    client
      .from('resources')
      .select('id,title,slug,published')
      .order('created_at', { ascending: false }),
  ]);
  for (const r of results) if (r.error) throw new Error(r.error.message);
  const { data: noticeJobs, error: noticeError } = workflowReady
    ? await client
        .from('mail_jobs')
        .select('application_id,status,last_error')
        .eq('kind', 'admin_application')
        .eq('recipient', profile.email)
    : { data: [], error: null };
  if (noticeError) throw new Error(noticeError.message);
  const applicationRows = (
    (results[2].data ||
      []) as unknown as import('@/components/ApplicationReview').ReviewApplication[]
  ).map((a) => {
    const job = noticeJobs?.find((j) => j.application_id === a.id);
    return { ...a, notice_status: job?.status, notice_error: job?.last_error };
  });
  return (
    <>
      <h1>Yönetim</h1>
      <section className="panel-card">
        <h2>E-posta gönderim kontrolü</h2>
        <p className="muted">Test yalnızca yönetici hesabınızın e-posta adresine gönderilir.</p>
        <SubmitForm
          endpoint="/api/mail/test"
          button="Kendime test e-postası gönder"
          success="E-posta sunucusu test iletisini kabul etti. Gelen kutunuzu ve spam klasörünüzü kontrol edin."
        >
          <input type="hidden" name="test" value="smtp" />
        </SubmitForm>
      </section>
      <section className="panel-card">
        <h2>Açık yayın ayarları ve Veducampus</h2>
        {results[5].data?.map((r) => (
          <div className="panel-card" key={r.id}>
            <h3>{r.title}</h3>
            <span className="tag">{r.published ? 'Yayında' : 'Yayından kaldırıldı'}</span>
            {r.published && (
              <>
                <p>
                  <Link className="text-link" href={'/katalog/' + r.slug}>
                    Veducampus paketi hazırla
                  </Link>
                </p>
                <SubmitForm op="unpublish" button="Açık yayından kaldır">
                  <input type="hidden" name="id" value={r.id} />
                </SubmitForm>
              </>
            )}
          </div>
        ))}
        {!results[5].data?.length && (
          <p className="muted">
            Henüz gerçek kayıttan onaylanmış açık yayın yok. Örnek paket katalogda bulunur.
          </p>
        )}
      </section>
      <Admin
        schools={results[0].data || []}
        profiles={results[1].data || []}
        applications={applicationRows}
        checks={results[3].data || []}
        workflowReady={workflowReady}
        mailReady={mailReady}
      />
      <section className="panel-card">
        <h2>Son 100 işlem</h2>
        <ul className="timeline">
          {results[4].data?.map((h) => (
            <li key={h.id}>
              {h.action}
              <time>
                {new Date(h.created_at).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })}
              </time>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
