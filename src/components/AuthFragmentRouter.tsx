'use client';
import { useEffect } from 'react';
import { readAuthFragment } from '@/lib/auth-fragment';

/** Handle a Supabase Site URL fallback as well as explicit callback redirects. */
export function AuthFragmentRouter() {
  useEffect(() => {
    if (window.location.pathname === '/auth/session') return;
    const hash = window.location.hash;
    const params = new URLSearchParams(hash.replace(/^#/, ''));
    if (!readAuthFragment(hash) && !params.has('error_code')) return;
    window.location.replace('/auth/session' + hash);
  }, []);
  return null;
}
