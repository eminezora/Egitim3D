import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/supabase';
import { processMembershipMail } from '@/lib/mail-jobs';
export const runtime = 'nodejs';
export const maxDuration = 60;
export async function POST(req: Request) {
  const secret = process.env.MAIL_JOB_SECRET;
  const provided = req.headers.get('authorization') || '';
  const expected = 'Bearer ' + (secret || '');
  if (
    !secret ||
    Buffer.byteLength(provided) !== Buffer.byteLength(expected) ||
    !timingSafeEqual(Buffer.from(provided), Buffer.from(expected))
  )
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  try {
    return NextResponse.json(await processMembershipMail(adminDb()));
  } catch {
    return NextResponse.json({ error: 'E-posta kuyruğu işlenemedi.' }, { status: 503 });
  }
}
