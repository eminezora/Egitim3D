import { NextResponse, after } from 'next/server';
import { member, adminDb } from '@/lib/supabase';
import { processMembershipMail } from '@/lib/mail-jobs';
import { actionSchemas } from '@/lib/validation';
import { checkOrigin, checked, failure } from '@/lib/http';
export const runtime = 'nodejs';
export const maxDuration = 60;
export async function POST(req: Request) {
  try {
    checkOrigin(req);
    const { client } = await member();
    const { op, payload } = await req.json();
    if (!(op in actionSchemas)) throw new Error('Geçersiz işlem');
    const parsed = actionSchemas[op as keyof typeof actionSchemas].parse(payload);
    const { data } = checked(await client.rpc('perform_action', { op, payload: parsed }));
    if (op === 'status' && data?.id)
      after(async () => {
        try {
          await processMembershipMail(adminDb(), undefined, undefined, data.id);
        } catch {
          console.error('Talep bildirim kuyruğu işlenemedi.');
        }
      });
    return NextResponse.json(data);
  } catch (e) {
    return failure(e);
  }
}
