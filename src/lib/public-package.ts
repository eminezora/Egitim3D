import { adminDb, db } from './supabase';
import type { PackageInfo } from './packages';
export async function publicPackage(slug: string) {
  const client = await db();
  const { data: r, error } = await client
    .from('resources')
    .select('*')
    .eq('slug', slug)
    .eq('published', true)
    .single();
  if (error || !r) throw new Error('Yayımlanmış kaynak bulunamadı.');
  const admin = adminDb();
  const { data: v } = await admin.from('versions').select('*').eq('id', r.version_id).single();
  if (!v) throw new Error('Sürüm bulunamadı.');
  const { data: f } = await admin
    .from('files')
    .select('*')
    .eq('id', v.file_id)
    .eq('verified', true)
    .single();
  if (!f) throw new Error('Dosya bulunamadı.');
  const info: PackageInfo = {
    title: r.title,
    outcome: r.outcome,
    teacher_guide: r.metadata.teacher_guide,
    student_task: r.metadata.student_task,
    rubric: r.metadata.rubric,
    license: r.metadata.license,
    attribution: r.metadata.attribution,
    version: String(v.number),
    print_settings: v.print_settings,
  };
  const { data: assets, error: assetError } = await client
    .from('resource_assets')
    .select('*')
    .eq('resource_id', r.id);
  if (assetError) throw new Error(assetError.message);
  return { admin, r, v, f, info, assets: assets || [] };
}
