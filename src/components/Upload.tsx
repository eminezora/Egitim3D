'use client';
import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { post } from './Forms';
type Item = {
  file: File;
  preview: string;
  progress: number;
  error: string;
  id?: string;
  done: boolean;
  uploading?: boolean;
};
export function Upload({
  requestId,
  kind = 'image',
}: {
  requestId: string;
  kind?: 'image' | 'model' | 'h5p';
}) {
  const [items, setItems] = useState<Item[]>([]);
  const router = useRouter();
  function update(index: number, change: Partial<Item>) {
    setItems((old) => old.map((v, i) => (i === index ? { ...v, ...change } : v)));
  }
  async function send(item: Item, index: number) {
    update(index, { error: '', progress: 0, uploading: true });
    try {
      let id = item.id;
      let url = '';
      if (id) {
        await post('/api/upload', { op: 'remove', request_id: requestId, file_id: id });
      }
      const sign = await post('/api/upload', {
        op: 'sign',
        request_id: requestId,
        name: item.file.name,
        mime: item.file.type || 'application/octet-stream',
        bytes: item.file.size,
        kind,
      });
      id = sign.id;
      url = sign.url;
      update(index, { id });
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', url);
        xhr.setRequestHeader(
          'Content-Type',
          kind === 'image' ? item.file.type : 'application/octet-stream',
        );
        xhr.setRequestHeader('x-upsert', 'false');
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable)
            update(index, { progress: Math.round((e.loaded / e.total) * 100) });
        };
        xhr.onload = () =>
          xhr.status >= 200 && xhr.status < 300
            ? resolve()
            : reject(new Error('Yükleme başarısız. Tekrar deneyin.'));
        xhr.onerror = () => reject(new Error('Ağ bağlantısı kesildi.'));
        xhr.send(item.file);
      });
      await post('/api/upload', { op: 'complete', request_id: requestId, file_id: id });
      update(index, { done: true, progress: 100, uploading: false });
      router.refresh();
    } catch (e) {
      update(index, {
        uploading: false,
        error: e instanceof Error ? e.message : 'Yükleme başarısız',
      });
    }
  }
  return (
    <div className="upload-zone">
      <label>
        {kind === 'image'
          ? 'Referans görseli ekle (en fazla 5 × 10 MB)'
          : kind === 'h5p'
            ? 'Doğrulanmış H5P dosyası ekle (50 MB)'
            : 'Model dosyası ekle (STL / STEP / 3MF, 50 MB)'}
        <input
          type="file"
          accept={
            kind === 'image'
              ? '.jpg,.jpeg,.png,.webp'
              : kind === 'h5p'
                ? '.h5p'
                : '.stl,.step,.stp,.3mf'
          }
          multiple={kind === 'image'}
          onChange={(e) => {
            const selected = Array.from(e.target.files || []);
            items.forEach((i) => {
              if (i.preview) URL.revokeObjectURL(i.preview);
            });
            setItems(
              selected.map((file) => ({
                file,
                preview: kind === 'image' ? URL.createObjectURL(file) : '',
                progress: 0,
                error:
                  file.size > (kind === 'image' ? 10 : 50) * 1024 * 1024
                    ? 'Dosya boyutu sınırı aşıldı.'
                    : '',
                done: false,
              })),
            );
          }}
        />
      </label>
      <p className="muted">
        {kind === 'image'
          ? 'Öğrenci yüzü veya kişisel bilgi yüklemeyin. Dosyalar özel depoda saklanır.'
          : 'Yalnızca paylaşma hakkınız olan dosyaları ekleyin. H5P içeriğinin kaynağını ve pedagojik uygunluğunu öğretmen doğrulamalıdır.'}
      </p>
      {items.map((item, i) => (
        <div className="upload-item" key={i}>
          {item.preview && (
            <Image src={item.preview} alt={item.file.name} width={100} height={65} unoptimized />
          )}
          <div>
            {item.file.name} · {(item.file.size / 1024 / 1024).toFixed(2)} MB
          </div>
          <progress value={item.progress} max={100} />
          {item.error && (
            <p role="alert" className="alert error">
              {item.error}
            </p>
          )}
          {item.done ? (
            <span className="tag">Yüklendi ve içerik doğrulandı</span>
          ) : (
            <button type="button" disabled={item.uploading} onClick={() => send(item, i)}>
              {item.error ? 'Tekrar dene' : 'Yükle'}
            </button>
          )}
          <button
            type="button"
            disabled={item.uploading}
            onClick={async () => {
              try {
                if (item.id)
                  await post('/api/upload', {
                    op: 'remove',
                    request_id: requestId,
                    file_id: item.id,
                  });
                if (item.preview) URL.revokeObjectURL(item.preview);
                setItems((old) => old.filter((_, idx) => idx !== i));
                router.refresh();
              } catch (e) {
                update(i, { error: (e as Error).message });
              }
            }}
          >
            Kaldır
          </button>
        </div>
      ))}
    </div>
  );
}
export function FileButton({
  id,
  requestId,
  name,
  remove = false,
}: {
  id: string;
  requestId: string;
  name: string;
  remove?: boolean;
}) {
  const [error, setError] = useState('');
  const router = useRouter();
  return (
    <div>
      <button
        className="button secondary small"
        onClick={async () => {
          try {
            const data = await post('/api/upload', {
              op: remove ? 'remove' : 'download',
              request_id: requestId,
              file_id: id,
            });
            if (data.url) window.location.assign(data.url);
            else router.refresh();
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      >
        {remove ? 'Kaldır' : name}
      </button>
      {error && <p className="alert error">{error}</p>}
    </div>
  );
}
