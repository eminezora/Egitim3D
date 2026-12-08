import { NextResponse } from 'next/server';
import { member, adminDb } from '@/lib/supabase';
import { checkOrigin, checked, failure } from '@/lib/http';
import { z } from 'zod';
export async function POST(req: Request) {
  try {
    checkOrigin(req);
    const { profile } = await member();
    if (profile.role !== 'admin') throw new Error('Yönetici yetkisi gerekiyor.');
    const input = z
      .object({
        email: z.email(),
        username: z.string().regex(/^[a-z0-9._-]{3,40}$/),
        full_name: z.string().min(3).max(200),
        role: z.enum(['admin', 'teacher', 'student', 'representative']),
        school_id: z.uuid().optional(),
        application_id: z.uuid().optional(),
        resend: z.boolean().optional(),
        verified: z.literal(true),
      })
      .parse(await req.json());
    const db = adminDb();
    if (input.role === 'representative' && !input.school_id)
      throw new Error('Temsilci için okul seçin.');
    if (input.school_id) {
      const { data } = checked(
        await db.from('schools').select('verification').eq('id', input.school_id).single(),
      );
      if (data?.verification !== 'Doğrulandı')
        throw new Error('Önce okulun güncel durumunu doğrulayın.');
    }
    const { data: existing } = await db
      .from('profiles')
      .select('*')
      .eq('email', input.email.toLowerCase())
      .maybeSingle();
    if (existing && !input.resend)
      throw new Error('Üye zaten mevcut. Daveti yenile seçeneğini kullanın.');
    if (existing && (!existing.active || existing.username !== input.username))
      throw new Error('Mevcut üyelik bilgileri uyuşmuyor.');
    if (!existing) {
      const { data: duplicate } = await db
        .from('profiles')
        .select('id')
        .eq('username', input.username)
        .maybeSingle();
      if (duplicate) throw new Error('Bu kullanıcı adı kullanılıyor.');
    }
    const redirectTo = `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback?next=/aktivasyon`;
    if (existing) {
      checked(await db.auth.resetPasswordForEmail(input.email, { redirectTo }));
    } else {
      const { data } = checked(await db.auth.admin.inviteUserByEmail(input.email, { redirectTo }));
      if (!data.user) throw new Error('Davet oluşturulamadı');
      const result = await db
        .from('profiles')
        .insert({
          id: data.user.id,
          email: input.email.toLowerCase(),
          username: input.username,
          full_name: input.full_name,
          role: input.role,
          school_id: input.school_id,
        });
      if (result.error) {
        await db.auth.admin.deleteUser(data.user.id);
        throw new Error(result.error.message);
      }
      checked(
        await db.from('invitations').insert({ user_id: data.user.id, invited_by: profile.id }),
      );
    }
    if (input.application_id)
      checked(
        await db.from('applications').update({ status: 'approved' }).eq('id', input.application_id),
      );
    checked(
      await db
        .from('history')
        .insert({
          actor: profile.id,
          action: `Davet ${input.resend ? 'yenilendi' : 'gönderildi'}: ${input.username}`,
        }),
    );
    return NextResponse.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
