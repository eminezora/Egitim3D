import { NextResponse } from 'next/server';
import { member } from '@/lib/supabase';
import { checked, checkOrigin, failure } from '@/lib/http';
import { z } from 'zod';
export async function POST(req: Request) {
  try {
    checkOrigin(req);
    const { client, profile } = await member();
    if (profile.role !== 'admin') throw new Error('Yetkisiz');
    const input = z
      .object({
        id: z.uuid(),
        role: z.enum(['admin', 'teacher', 'student', 'representative']),
        school_id: z.uuid().nullable(),
        confirmed: z.literal(true),
      })
      .parse(await req.json());
    checked(
      await client.rpc('change_membership', {
        target: input.id,
        new_role: input.role,
        new_school: input.school_id,
      }),
    );
    return NextResponse.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
