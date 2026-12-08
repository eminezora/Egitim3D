import { NextResponse } from 'next/server';
import { member } from '@/lib/supabase';
import { actionSchemas } from '@/lib/validation';
import { checkOrigin, checked, failure } from '@/lib/http';
export async function POST(req: Request) {
  try {
    checkOrigin(req);
    const { client } = await member();
    const { op, payload } = await req.json();
    if (!(op in actionSchemas)) throw new Error('Geçersiz işlem');
    const parsed = actionSchemas[op as keyof typeof actionSchemas].parse(payload);
    const { data } = checked(await client.rpc('perform_action', { op, payload: parsed }));
    return NextResponse.json(data);
  } catch (e) {
    return failure(e);
  }
}
