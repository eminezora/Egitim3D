import { NextResponse } from 'next/server';
import { member, adminDb } from '@/lib/supabase';
import { checkOrigin, checked, failure } from '@/lib/http';
import { imageType } from '@/lib/workflow';
import { z } from 'zod';
export const runtime = 'nodejs';
export async function POST(req: Request) {
  try {
    checkOrigin(req);
    const { client, user, profile } = await member();
    const input = z
      .object({
        op: z.enum(['sign', 'complete', 'remove', 'download']),
        request_id: z.uuid(),
        file_id: z.uuid().optional(),
        name: z.string().max(200).optional(),
        mime: z.string().optional(),
        bytes: z.number().int().positive().optional(),
        kind: z.enum(['image', 'model', 'h5p']).optional(),
      })
      .parse(await req.json());
    const { data: allowed } = checked(
      await client.rpc('can_read_request', { rid: input.request_id }),
    );
    if (!allowed) throw new Error('Talebe erişiminiz yok.');
    const admin = adminDb();
    if (input.op === 'sign') {
      if (input.kind !== 'image' && !['teacher', 'student', 'admin'].includes(profile.role))
        throw new Error('Model yükleme yetkisi gerekiyor.');
      if (input.kind === 'image' && profile.role === 'student')
        throw new Error('Referans görsellerini okul temsilcisi veya öğretmen yükler.');
      if (!input.name || !input.mime || !input.bytes || !input.kind)
        throw new Error('Dosya bilgisi eksik.');
      const ext = input.name.split('.').pop()?.toLowerCase();
      const image = input.kind === 'image';
      if (
        image &&
        (!['jpg', 'jpeg', 'png', 'webp'].includes(ext || '') ||
          !['image/jpeg', 'image/png', 'image/webp'].includes(input.mime) ||
          input.bytes > 10 * 1024 * 1024)
      )
        throw new Error('JPEG, PNG veya WebP; en fazla 10 MB.');
      if (
        !image &&
        (!(input.kind === 'h5p' ? ['h5p'] : ['stl', 'step', 'stp', '3mf']).includes(ext || '') ||
          input.bytes > 50 * 1024 * 1024)
      )
        throw new Error('STL, STEP, 3MF veya H5P; en fazla 50 MB.');
      if (input.kind === 'h5p' && (!['teacher', 'admin'].includes(profile.role) || ext !== 'h5p'))
        throw new Error('H5P ekleme yetkisi gerekiyor.');
      const { data: fileId } = checked(
        await client.rpc('reserve_file', {
          rid: input.request_id,
          file_name: input.name,
          mime_type: image ? input.mime : 'application/octet-stream',
          byte_count: input.bytes,
          file_kind: input.kind,
        }),
      );
      const { data: row } = checked(
        await admin.from('files').select('*').eq('id', fileId).single(),
      );
      const { data } = checked(
        await admin.storage
          .from(row.kind === 'image' ? 'private-images' : 'private')
          .createSignedUploadUrl(row.path),
      );
      return NextResponse.json({ id: row.id, url: data!.signedUrl });
    }
    const { data: file } = checked(
      await admin
        .from('files')
        .select('*')
        .eq('id', input.file_id)
        .eq('request_id', input.request_id)
        .single(),
    );
    if (!file) throw new Error('Dosya bulunamadı');
    if (input.op === 'download') {
      if (!file.verified) throw new Error('Dosya henüz doğrulanmadı');
      const { data } = checked(
        await admin.storage
          .from(file.kind === 'image' ? 'private-images' : 'private')
          .createSignedUrl(file.path, 60, { download: file.name }),
      );
      return NextResponse.json({ url: data!.signedUrl });
    }
    if (file.uploaded_by !== user.id && !['admin', 'teacher'].includes(profile.role))
      throw new Error('Dosya değiştirme yetkisi yok.');
    if (input.op === 'remove') {
      const { data: v } = checked(
        await admin.from('versions').select('id').eq('file_id', file.id).limit(1),
      );
      const { data: publishedAssets } = checked(
        await admin.from('resource_assets').select('resource_id').eq('file_id', file.id).limit(1),
      );
      if (v?.length || publishedAssets?.length)
        throw new Error('Sürüme veya açık kaynağa bağlı dosya kaldırılamaz.');
      checked(
        await admin.storage
          .from(file.kind === 'image' ? 'private-images' : 'private')
          .remove([file.path]),
      );
      checked(await admin.from('files').delete().eq('id', file.id));
      checked(
        await admin.from('history').insert({
          request_id: file.request_id,
          actor: user.id,
          action: 'Dosya kaldırıldı: ' + file.name,
        }),
      );
      return NextResponse.json({ ok: true });
    }
    const { data: blob } = checked(
      await admin.storage
        .from(file.kind === 'image' ? 'private-images' : 'private')
        .download(file.path),
    );
    const bytes = new Uint8Array(await blob!.arrayBuffer());
    let valid = bytes.length === file.bytes;
    if (file.kind === 'image') valid = valid && imageType(bytes) === file.mime;
    else {
      const ext = file.name.split('.').pop().toLowerCase();
      const text = new TextDecoder().decode(bytes.slice(0, 1000));
      if (ext === 'stl')
        valid =
          valid &&
          ((bytes.length >= 84 &&
            84 + new DataView(bytes.buffer).getUint32(80, true) * 50 === bytes.length) ||
            (/^\s*solid\s/i.test(text) &&
              new TextDecoder().decode(bytes.slice(-100)).includes('endsolid')));
      else if (ext === 'stp' || ext === 'step') valid = valid && text.includes('ISO-10303-21');
      else {
        const { unzipSync, strFromU8 } = await import('fflate');
        try {
          let expanded = 0;
          const archive = unzipSync(bytes, {
            filter: (entry) => {
              expanded += entry.originalSize;
              if (expanded > 100 * 1024 * 1024 || entry.originalSize > 50 * 1024 * 1024)
                throw new Error('Arşiv açılım sınırı aşıldı');
              return true;
            },
          });
          if (ext === '3mf')
            valid =
              valid &&
              !!archive['[Content_Types].xml'] &&
              Object.keys(archive).some((k) => k.endsWith('.model'));
          else {
            const h = JSON.parse(strFromU8(archive['h5p.json']));
            const content = JSON.parse(strFromU8(archive['content/content.json']));
            valid =
              valid &&
              typeof h.mainLibrary === 'string' &&
              Array.isArray(h.preloadedDependencies) &&
              h.preloadedDependencies.some(
                (d: { machineName: string }) => d.machineName === h.mainLibrary,
              ) &&
              typeof content === 'object';
          }
        } catch {
          valid = false;
        }
      }
    }
    if (!valid) {
      await admin.storage
        .from(file.kind === 'image' ? 'private-images' : 'private')
        .remove([file.path]);
      await admin.from('files').delete().eq('id', file.id);
      throw new Error('Dosyanın içeriği, türü veya boyutu geçersiz.');
    }
    checked(await admin.from('files').update({ verified: true }).eq('id', file.id));
    checked(
      await admin.from('history').insert({
        request_id: file.request_id,
        actor: user.id,
        action: 'Dosya içeriği doğrulandı: ' + file.name,
      }),
    );
    return NextResponse.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
