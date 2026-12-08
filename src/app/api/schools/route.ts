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
      .object({ id: z.uuid(), source: z.url(), confirmed: z.literal('on') })
      .parse(await req.json());
    checked(await client.rpc('verify_school', { sid: input.id, source: input.source }));
    return NextResponse.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
