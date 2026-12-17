import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase';
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const token = url.searchParams.get('token_hash');
  // Default invite/recovery emails return tokens in a URL fragment. The server
  // cannot read fragments; redirect to a browser bridge, preserving the fragment.
  if (!code && !token) return NextResponse.redirect(new URL('/auth/session', url.origin));
  const client = await db();
  let ok = false;
  if (code) {
    const r = await client.auth.exchangeCodeForSession(code);
    ok = !r.error;
  } else if (token) {
    const type = url.searchParams.get('type');
    if (type === 'invite' || type === 'recovery') {
      const r = await client.auth.verifyOtp({ token_hash: token, type });
      ok = !r.error;
    }
  }
  const next = url.searchParams.get('next') === '/aktivasyon' ? '/aktivasyon' : '/panel';
  return NextResponse.redirect(new URL(ok ? next : '/giris?error=link', url.origin));
}
