import { examples, type Resource } from './catalog';
import { configured, db } from './supabase';
export async function resources() {
  if (!configured()) return examples;
  const client = await db();
  const { data, error } = await client.from('resources').select('*').eq('published', true);
  if (error) throw new Error('Katalog okunamadı: ' + error.message);
  return [
    ...examples,
    ...(data || []).map((r) => ({ ...r, ready: true, tags: r.tags || [] }) as Resource),
  ];
}
