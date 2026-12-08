import { NextResponse } from 'next/server';
import { z } from 'zod';
z.config(z.locales.tr());
export function failure(e: unknown) {
  const message = e instanceof Error ? e.message : 'İşlem tamamlanamadı';
  return NextResponse.json(
    { error: message },
    {
      status:
        message === 'UNAUTHORIZED'
          ? 401
          : message.includes('henüz yapılandırılmadı')
            ? 503
            : message.includes('Aktif üyelik') || message.includes('kaynağı doğrulanamadı')
              ? 403
              : 400,
    },
  );
}
export function checkOrigin(req: Request) {
  const origin = req.headers.get('origin');
  if (!origin) throw new Error('İstek kaynağı doğrulanamadı.');
  const actual = new URL(origin);
  const expected = process.env.NEXT_PUBLIC_SITE_URL
    ? new URL(process.env.NEXT_PUBLIC_SITE_URL).origin
    : new URL(req.url).protocol + '//' + req.headers.get('host');
  if (actual.origin !== expected) throw new Error('İstek kaynağı doğrulanamadı.');
}
export function checked<T extends { error: unknown }>(result: T): T {
  if (result.error) throw new Error((result.error as { message: string }).message);
  return result;
}
