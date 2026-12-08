import { rateLimit } from '@/lib/rate-limit';
import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/supabase';
import { applicationSchema } from '@/lib/validation';
import { checkOrigin, checked, failure } from '@/lib/http';
export async function POST(req: Request) {
  try {
    checkOrigin(req);
    const data = applicationSchema.parse(await req.json());
    await rateLimit(req, 'application', data.email, 5, 3600);
    const db = adminDb();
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
    checked(await db.from('applications').insert({ ...row, email: row.email.toLowerCase() }));
    return NextResponse.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
