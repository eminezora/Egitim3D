'use client';
import { useState } from 'react';
import { post } from './Forms';
export function Assistant({ enabled }: { enabled: boolean }) {
  const [message, setMessage] = useState('');
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="panel-card">
      <h2>EĞİTİM3D Yardımcısı</h2>
      <p className="muted">
        Talep metni, tasarım ölçütleri, açık kaynak önerileri ve pilot değerlendirme taslakları için
        destek alın. Öğretmen onayı ve yayın kararları insan sorumluluğundadır.
      </p>
      {!enabled ? (
        <div className="alert">Yardımcı henüz yapılandırılmadı</div>
      ) : (
        <form
          className="form-stack"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              const result = await post('/api/assistant', { message });
              setAnswer(result.message);
            } catch (e) {
              setAnswer((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Nasıl yardımcı olabilirim?
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              maxLength={4000}
              placeholder="Örneğin: 6. sınıf alan konusu için talebimde hangi ölçüleri belirtmeliyim?"
            />
          </label>
          <p className="muted">
            Yalnızca yazdığınız metin ve açık katalog bilgileri YZ sağlayıcısına gönderilir. Özel
            okul dosyaları, görseller veya öğrenci bilgileri otomatik eklenmez. Mesajınıza kişisel
            bilgi yazmayın.
          </p>
          <button className="button" disabled={busy}>
            {busy ? 'Taslak hazırlanıyor…' : 'Yardım iste'}
          </button>
        </form>
      )}
      {answer && (
        <div className="chat spacer" aria-live="polite">
          {answer}
        </div>
      )}
    </div>
  );
}
