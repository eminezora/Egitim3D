import type { SupabaseClient } from '@supabase/supabase-js';
import { checked } from './http';
import {
  activationMail,
  activationUrl,
  applicationMail,
  mailConfigured,
  publicSiteUrl,
  sendMail,
  requestStatusMail,
} from './mail';
type MailJob = {
  id: string;
  application_id: string | null;
  request_id?: string;
  target_user_id?: string;
  kind: 'admin_application' | 'member_activation' | 'request_received' | 'request_review';
  recipient: string;
  lock_token: string;
};
export type MailJobDependencies = { send: typeof sendMail };
export async function processMembershipMail(
  db: SupabaseClient,
  applicationId?: string,
  deps: MailJobDependencies = { send: sendMail },
  requestId?: string,
) {
  if (!mailConfigured()) return { configured: false, sent: 0, failed: 0 };
  const origin = publicSiteUrl();
  const { data } = checked(
    requestId
      ? await db.rpc('claim_request_mail_jobs', { rid: requestId, batch_size: 2 })
      : await db.rpc('claim_mail_jobs', { batch_size: 2, only_application: applicationId || null }),
  );
  let sent = 0,
    failed = 0;
  for (const job of (data || []) as MailJob[]) {
    try {
      if (job.kind === 'request_received' || job.kind === 'request_review') {
        const { data: request } = checked(
          await db
            .from('requests')
            .select('id,title,tracking,status,created_by,school_id')
            .eq('id', job.request_id)
            .single(),
        );
        const { data: owner } = checked(
          await db
            .from('profiles')
            .select('id,email,role,school_id')
            .eq('id', job.target_user_id)
            .eq('active', true)
            .single(),
        );
        if (
          !request ||
          !owner ||
          request.created_by !== owner.id ||
          owner.email.toLowerCase() !== job.recipient.toLowerCase() ||
          request.status === 'Taslak' ||
          (owner.role === 'representative' && owner.school_id !== request.school_id)
        )
          throw new Error('Talep sahibi doğrulanamadı.');
        await deps.send(requestStatusMail(job.recipient, request, job.kind, origin));
      } else {
        const { data: a } = checked(
          await db
            .from('applications')
            .select('id,full_name,email,school_name,status,invite_user_id,invite_username')
            .eq('id', job.application_id)
            .single(),
        );
        if (!a) throw new Error('Başvuru yok');
        if (job.kind === 'admin_application') {
          const { data: admin } = checked(
            await db
              .from('profiles')
              .select('id')
              .eq('role', 'admin')
              .eq('active', true)
              .eq('email', job.recipient)
              .maybeSingle(),
          );
          if (!admin) throw new Error('Alıcı artık aktif yönetici değil.');
          await deps.send(applicationMail(job.recipient, a, origin));
        } else {
          if (
            a.status !== 'approved' ||
            !a.invite_user_id ||
            !a.invite_username ||
            a.email.toLowerCase() !== job.recipient.toLowerCase()
          )
            throw new Error('Onaylı üyelik yok');
          const { data: profile } = checked(
            await db
              .from('profiles')
              .select('id')
              .eq('id', a.invite_user_id)
              .eq('application_id', a.id)
              .eq('role', 'representative')
              .eq('active', true)
              .maybeSingle(),
          );
          if (!profile) throw new Error('Aktif okul üyeliği yok');
          const { data: auth } = checked(await db.auth.admin.getUserById(a.invite_user_id));
          if (!auth.user || auth.user.email?.toLowerCase() !== job.recipient.toLowerCase())
            throw new Error('Hesap e-postası uyuşmuyor');
          const type = auth.user.email_confirmed_at ? 'recovery' : 'invite';
          const { data: link } = checked(
            await db.auth.admin.generateLink({
              type,
              email: job.recipient,
              options: {
                redirectTo: new URL('/auth/callback?next=/aktivasyon', origin).toString(),
              },
            }),
          );
          if (!link.user || link.user.id !== a.invite_user_id || !link.properties?.hashed_token)
            throw new Error('Aktivasyon bağlantısı hazırlanamadı');
          await deps.send(
            activationMail(
              job.recipient,
              a,
              activationUrl(origin, link.properties.hashed_token, type),
            ),
          );
        }
      }
      checked(
        await db.rpc('finish_mail_job', { job_id: job.id, token: job.lock_token, delivered: true }),
      );
      sent++;
    } catch {
      // Never persist SMTP credentials, authentication tokens or provider response bodies.
      checked(
        await db.rpc('finish_mail_job', {
          job_id: job.id,
          token: job.lock_token,
          delivered: false,
          error_text:
            'E-posta gönderilemedi. SMTP ayarlarını ve gönderim limitlerini kontrol edin.',
        }),
      );
      failed++;
    }
  }
  return { configured: true, sent, failed };
}
