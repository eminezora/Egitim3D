import { NextResponse } from 'next/server';
import { publicPackage } from '@/lib/public-package';
import { member } from '@/lib/supabase';
import { sourcePackage, scormPackage } from '@/lib/packages';
import { failure, checked } from '@/lib/http';
export async function GET(req: Request) {
  try {
    const { profile } = await member();
    if (!['admin', 'teacher'].includes(profile.role))
      throw new Error('Paket hazırlamak için öğretmen veya yönetici yetkisi gerekir.');
    const url = new URL(req.url);
    const slug = url.searchParams.get('slug') || '';
    const { admin, f, info, assets } = await publicPackage(slug);
    let bytes: Uint8Array;
    if (url.searchParams.get('type') === 'scorm') bytes = scormPackage(info);
    else {
      const { data } = checked(await admin.storage.from('private').download(f.path));
      const files: Record<string, Uint8Array> = {
        [f.name.replace(/[^a-zA-Z0-9._-]/g, '_')]: new Uint8Array(await data!.arrayBuffer()),
      };
      let total = f.bytes;
      for (const a of assets) {
        if (a.file_id === f.id) continue;
        const { data: af } = checked(
          await admin.from('files').select('*').eq('id', a.file_id).eq('verified', true).single(),
        );
        if (!af) continue;
        total += af.bytes;
        if (total > 100 * 1024 * 1024)
          throw new Error('Arşiv 100 MB sınırını aşıyor; dosyaları ayrı indirin.');
        const { data: blob } = checked(await admin.storage.from('private').download(af.path));
        files[a.file_id + '-' + af.name.replace(/[^a-zA-Z0-9._-]/g, '_')] = new Uint8Array(
          await blob!.arrayBuffer(),
        );
      }
      bytes = sourcePackage(info, files);
    }
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="egitim3d-${url.searchParams.get('type') === 'scorm' ? 'scorm' : 'kaynak'}.zip"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (e) {
    return failure(e);
  }
}
