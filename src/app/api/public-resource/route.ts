import { NextResponse } from 'next/server';
import { publicPackage } from '@/lib/public-package';
import { failure, checked } from '@/lib/http';
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const pack = await publicPackage(url.searchParams.get('slug') || '');
    const { admin } = pack;
    let f = pack.f;
    const fileId = url.searchParams.get('file');
    if (fileId) {
      if (!pack.assets.some((a) => a.file_id === fileId))
        throw new Error('Bu dosya açık kaynağa bağlı değil.');
      const { data: asset } = checked(
        await admin.from('files').select('*').eq('id', fileId).eq('verified', true).single(),
      );
      if (!asset) throw new Error('Dosya bulunamadı');
      f = asset;
    }
    const { data } = checked(
      await admin.storage.from('private').createSignedUrl(f.path, 60, { download: f.name }),
    );
    return NextResponse.redirect(data!.signedUrl);
  } catch (e) {
    return failure(e);
  }
}
