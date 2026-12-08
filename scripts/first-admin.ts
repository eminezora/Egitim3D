import { config } from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
config({ path: '.env.local', quiet: true });
z.config(z.locales.tr());
async function main() {
  const env = z
    .object({
      NEXT_PUBLIC_SUPABASE_URL: z.url(),
      SUPABASE_SERVICE_ROLE_KEY: z.string().min(10),
      NEXT_PUBLIC_SITE_URL: z.url(),
      ADMIN_EMAIL: z.email(),
      ADMIN_USERNAME: z.string().regex(/^[a-z0-9._-]{3,40}$/),
      ADMIN_NAME: z.string().min(3),
    })
    .parse(process.env);
  const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
  const { count, error: countError } = await db
    .from('profiles')
    .select('id', { head: true, count: 'exact' })
    .eq('role', 'admin')
    .eq('active', true);
  if (countError) throw countError;
  if (count) throw new Error('Aktif yönetici zaten var. Yeni üyeyi panelden davet edin.');
  const { data, error } = await db.auth.admin.inviteUserByEmail(env.ADMIN_EMAIL, {
    redirectTo: env.NEXT_PUBLIC_SITE_URL + '/auth/callback?next=/aktivasyon',
  });
  if (error || !data.user) throw error || new Error('Davet oluşturulamadı.');
  const result = await db.from('profiles').insert({
    id: data.user.id,
    username: env.ADMIN_USERNAME,
    email: env.ADMIN_EMAIL.toLowerCase(),
    full_name: env.ADMIN_NAME,
    role: 'admin',
  });
  if (result.error) {
    await db.auth.admin.deleteUser(data.user.id);
    throw result.error;
  }
  console.log(
    'İlk yöneticiye kişisel aktivasyon e-postası gönderildi. Varsayılan parola oluşturulmadı.',
  );
}
void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Kurulum tamamlanamadı');
  process.exitCode = 1;
});
