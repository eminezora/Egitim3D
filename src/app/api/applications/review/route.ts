import { NextResponse, after } from 'next/server';
import { z } from 'zod';
import { adminDb, member } from '@/lib/supabase';
import { checkOrigin, checked, failure } from '@/lib/http';
import { approveMembership, type ApprovalGateway, type ApprovalClaim } from '@/lib/membership';
import { mailConfigured, publicSiteUrl } from '@/lib/mail';
import { processMembershipMail } from '@/lib/mail-jobs';
export const runtime = 'nodejs';
export const maxDuration = 60;
export async function POST(req: Request) {
  try {
    checkOrigin(req);
    const { profile } = await member();
    if (profile.role !== 'admin')
      return NextResponse.json({ error: 'Yönetici yetkisi gerekiyor.' }, { status: 403 });
    const input = z
      .object({
        id: z.uuid(),
        decision: z.enum(['approve', 'reject']),
        school_id: z.uuid().optional(),
        source: z.url().optional(),
        verified: z.boolean().optional(),
      })
      .parse(await req.json());
    const db = adminDb();
    if (input.decision === 'reject') {
      checked(
        await db.rpc('reject_membership_application', { aid: input.id, actor_id: profile.id }),
      );
      return NextResponse.json({ ok: true, rejected: true });
    }
    if (!input.verified || !input.school_id)
      throw new Error('Okulu seçin; kimlik, e-posta ve temsil yetkisini doğrulayın.');
    if (!mailConfigured())
      return NextResponse.json(
        {
          error:
            'E-posta gönderimi henüz yapılandırılmadı. Önce uygulamanın SMTP ayarlarını tamamlayın.',
        },
        { status: 503 },
      );
    const origin = publicSiteUrl();
    const gateway: ApprovalGateway = {
      async claim(id, actor, school, source) {
        return checked(
          await db.rpc('claim_membership_approval', {
            aid: id,
            actor_id: actor,
            selected_school: school,
            official_source: source,
          }),
        ).data as ApprovalClaim;
      },
      async createUser(a) {
        const { data } = checked(
          await db.auth.admin.generateLink({
            type: 'invite',
            email: a.email,
            options: {
              redirectTo: new URL('/auth/callback?next=/aktivasyon', origin).toString(),
              data: { full_name: a.full_name },
            },
          }),
        );
        if (!data.user) throw new Error('Davet hesabı oluşturulamadı.');
        return data.user.id;
      },
      async remember(id, token, user, username) {
        checked(
          await db.rpc('remember_membership_user', { aid: id, token, uid: user, uname: username }),
        );
      },
      async prepare(id, token, actor) {
        return checked(
          await db.rpc('prepare_membership_account', { aid: id, token, actor_id: actor }),
        ).data;
      },
      async release(id, token, message) {
        checked(
          await db.rpc('release_membership_approval', { aid: id, token, error_text: message }),
        );
      },
    };
    const result = await approveMembership(gateway, {
      id: input.id,
      actor: profile.id,
      school: input.school_id,
      source: input.source || null,
    });
    after(async () => {
      try {
        await processMembershipMail(db, input.id);
      } catch {
        console.error('Üyelik e-posta kuyruğu işlenemedi.');
      }
    });
    return NextResponse.json({ ...result, ok: true });
  } catch (e) {
    return failure(e);
  }
}
