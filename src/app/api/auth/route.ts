import { rateLimit } from '@/lib/rate-limit';
import { NextResponse } from 'next/server';
import { db, adminDb, member } from '@/lib/supabase';
import { checkOrigin, checked, failure } from '@/lib/http';
import { z } from 'zod';
import { passwordSchema } from '@/lib/validation';
export async function POST(req: Request) {
  try {
    checkOrigin(req);
    const input = await req.json();
    const client = await db();
    if (input.op === 'logout') {
      checked(await client.auth.signOut());
      return NextResponse.json({ ok: true });
    }
    if (input.op === 'password') {
      await member();
      const password = passwordSchema.parse(input.password);
      checked(await client.auth.updateUser({ password }));
      return NextResponse.json({ ok: true });
    }
    if (input.op === 'reset') {
      const email = z.email().parse(input.email);
      await rateLimit(req, 'reset', email, 3, 3600);
      checked(
        await client.auth.resetPasswordForEmail(email, {
          redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback?next=/aktivasyon`,
        }),
      );
      return NextResponse.json({ ok: true });
    }
    const identifier = z.string().min(3).max(254).parse(input.identifier).toLowerCase();
    const password = z.string().min(1).max(128).parse(input.password);
    await rateLimit(req, 'login', identifier);
    let email = identifier;
    if (!identifier.includes('@')) {
      const { data } = await adminDb()
        .from('profiles')
        .select('email')
        .eq('username', identifier)
        .eq('active', true)
        .single();
      email = data?.email || 'invalid@example.invalid';
    }
    const result = await client.auth.signInWithPassword({ email, password });
    if (result.error) throw new Error('Kullanıcı adı/e-posta veya parola hatalı.');
    const { data: profile } = await client
      .from('profiles')
      .select('active')
      .eq('id', result.data.user.id)
      .single();
    if (!profile?.active) {
      await client.auth.signOut();
      throw new Error('Aktif üyelik bulunamadı.');
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
