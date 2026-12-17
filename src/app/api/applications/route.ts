import { rateLimit } from '@/lib/rate-limit';
import { after, NextResponse } from 'next/server';
import { processMembershipMail } from '@/lib/mail-jobs';
import { membershipWorkflowReady } from '@/lib/membership-db';
import { adminDb } from '@/lib/supabase';
import { applicationSchema } from '@/lib/validation';
import { checkOrigin, checked, failure } from '@/lib/http';
export const runtime = 'nodejs';
export const maxDuration = 60;
export async function POST(req: Request) {
  try {
    checkOrigin(req);
    const data = applicationSchema.parse(await req.json());
    await rateLimit(req, 'application', data.email, 5, 3600);
    const db = adminDb();
    if (data.school_id) {
      const { data: school } = checked(
        await db
          .from('schools')
          .select('name,code,level,province,district')
          .eq('id', data.school_id)
          .single(),
      );
      if (!school) throw new Error('Seçilen okul bulunamadı.');
      Object.assign(data, {
        school_name: school.name,
        code: school.code,
        level: school.level,
        province: school.province,
        district: school.district,
      });
    }
    if (!data.school_id) {
      const { data: schools } = checked(await db.from('schools').select('id,name,code'));
      const norm = (s: string) => s.toLocaleLowerCase('tr').replace(/[^a-zçğıöşü0-9]/g, '');
      const match = schools?.find(
        (s) => (data.code && s.code === data.code) || norm(s.name) === norm(data.school_name),
      );
      if (match)
        throw new Error(
          'Bu okul rehberde var: ' +
            match.name +
            '. Mevcut okulun üyelik başvurusu düğmesini kullanın.',
        );
    }
    const { data: recent } = checked(
      await db
        .from('applications')
        .select('id')
        .eq('email', data.email.toLowerCase())
        .gte('created_at', new Date(Date.now() - 86400000).toISOString())
        .limit(1),
    );
    if (recent?.length) throw new Error('Bu e-posta için son 24 saatte başvuru alındı.');
    const { consent, ...row } = data;
    void consent;
    if (await membershipWorkflowReady(db)) {
      const { data: id } = checked(
        await db.rpc('submit_membership_application', {
          payload: { ...row, email: row.email.toLowerCase() },
        }),
      );
      after(async () => {
        try {
          await processMembershipMail(db, id);
        } catch {
          console.error('Başvuru e-posta kuyruğu işlenemedi.');
        }
      });
    } else {
      // Keep accepting applications while the additive migration is being installed.
      checked(await db.from('applications').insert({ ...row, email: row.email.toLowerCase() }));
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
