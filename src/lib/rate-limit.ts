import { createHash } from 'node:crypto';
import { adminDb } from './supabase';
import { checked } from './http';
export async function rateLimit(
  req: Request,
  category: string,
  identifier: string,
  max = 10,
  seconds = 900,
) {
  const db = adminDb();
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  for (const key of [category + ':ip:' + ip, category + ':identity:' + identifier.toLowerCase()]) {
    const rate_key = createHash('sha256').update(key).digest('hex');
    const { data } = checked(
      await db.rpc('consume_public_limit', { rate_key, max_count: max, seconds }),
    );
    if (!data) throw new Error('Çok fazla deneme. Lütfen daha sonra tekrar deneyin.');
  }
}
