import { config } from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import schools from '../src/lib/schools.json';
config({ path: '.env.local', quiet: true });
async function main() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY)
    throw new Error('.env.local içindeki Supabase URL ve sunucu anahtarını tanımlayın.');
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } },
  );
  const result = await db
    .from('schools')
    .upsert(schools, { onConflict: 'code', ignoreDuplicates: true });
  if (result.error) throw result.error;
  const checks = await db
    .from('school_checks')
    .upsert([{ name: 'Gökkaya İlkokulu' }, { name: 'Gökkaya Ortaokulu' }], {
      onConflict: 'name',
      ignoreDuplicates: true,
    });
  if (checks.error) throw checks.error;
  console.log(
    '17 okul ve teyit bekleyen adlar eklendi. Mevcut okul/üyelik kayıtları değiştirilmedi.',
  );
}
void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Kurulum tamamlanamadı');
  process.exitCode = 1;
});
