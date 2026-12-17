import type { SupabaseClient } from '@supabase/supabase-js';
export async function membershipWorkflowReady(db: SupabaseClient) {
  const { error } = await db.from('applications').select('invitation_state').limit(0);
  if (!error) return true;
  if (error.code === '42703' || error.code === 'PGRST204') return false;
  throw new Error('Üyelik altyapısı kontrol edilemedi.');
}
