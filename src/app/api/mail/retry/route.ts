import { NextResponse, after } from 'next/server';
import { z } from 'zod';
import { member, adminDb } from '@/lib/supabase';
import { checkOrigin, checked, failure } from '@/lib/http';
import { processMembershipMail } from '@/lib/mail-jobs';
import { mailConfigured } from '@/lib/mail';
export const runtime = 'nodejs';
export const maxDuration = 60;
export async function POST(req: Request) {
  try {
    checkOrigin(req);
    const { profile } = await member();
    if (profile.role !== 'admin')
      return NextResponse.json({ error: 'Yönetici yetkisi gerekiyor.' }, { status: 403 });
    const { id } = z.object({ id: z.uuid() }).parse(await req.json());
    if (!mailConfigured()) throw new Error('SMTP henüz yapılandırılmadı.');
    const db = adminDb();
    checked(await db.rpc('retry_membership_mail', { aid: id, actor_id: profile.id }));
    after(async () => {
      try {
        await processMembershipMail(db, id);
      } catch {
        console.error('Üyelik e-posta kuyruğu işlenemedi.');
      }
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
