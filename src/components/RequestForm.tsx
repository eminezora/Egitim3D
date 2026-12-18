'use client';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { post } from './Forms';
import { detailsSchema } from '@/lib/validation';
import {
  fillEmptyRequestFields,
  requestFieldLabels,
  requestSuggestionSchema,
  type RequestSuggestion,
} from '@/lib/request-draft';
type School = { id: string; name: string };
export function RequestForm({
  schools,
  initial,
  preset,
}: {
  schools: School[];
  initial?: { id: string; title: string; details: Record<string, string> };
  preset?: { title: string; details: Record<string, string> };
}) {
  const router = useRouter();
  const [id, setId] = useState(initial?.id);
  const [values, setValues] = useState<Record<string, string>>({
    quantity: '1',
    ...preset?.details,
    ...initial?.details,
    title: initial?.title || preset?.title || '',
  });
  const [school, setSchool] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  const [missing, setMissing] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiMessage, setAiMessage] = useState('');
  const [suggestions, setSuggestions] = useState<RequestSuggestion | null>(null);
  function field(name: string, area = false, type = 'text') {
    const props = {
      name,
      disabled: busy,
      value: values[name] || '',
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
      ) => setValues((old) => ({ ...old, [name]: e.target.value })),
      'aria-invalid': missing.includes(name) || undefined,
      'aria-describedby': missing.includes(name) ? 'talep-hata' : undefined,
    };
    return (
      <label key={name}>
        {requestFieldLabels[name]}
        {['title', 'grade', 'subject', 'difficulty', 'quantity'].includes(name)
          ? ' *'
          : ' (isteğe bağlı)'}
        {name === 'level' ? (
          <select {...props}>
            <option value="">Seçin</option>
            {['Okul öncesi', 'İlkokul', 'Ortaokul', 'Lise'].map((level) => (
              <option key={level}>{level}</option>
            ))}
          </select>
        ) : area ? (
          <textarea {...props} maxLength={6000} />
        ) : (
          <input
            {...props}
            type={type}
            min={type === 'number' ? 1 : undefined}
            max={type === 'number' ? 10000 : undefined}
            maxLength={name === 'title' ? 200 : 6000}
          />
        )}
      </label>
    );
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || aiBusy) return;
    const send = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'send';
    setError(false);
    setMessage('');
    setMissing([]);
    const { title = '', ...details } = values;
    const issues: string[] = [];
    if (title.trim().length < 5) issues.push('title');
    if (send) {
      const validation = detailsSchema.safeParse(details);
      if (!validation.success)
        issues.push(...validation.error.issues.map((i) => String(i.path[0])));
    }
    if (issues.length) {
      const keys = [...new Set(issues)];
      setMissing(keys);
      setError(true);
      setMessage(
        'Lütfen şu alanları tamamlayın veya düzeltin: ' +
          keys.map((k) => requestFieldLabels[k] || k).join(', ') +
          (issues.includes('title') ? '. Talep başlığı en az 5 karakter olmalıdır.' : '.'),
      );
      return;
    }
    setBusy(true);
    let savedId = id;
    try {
      if (schools.length && !savedId && !school) throw new Error('Talep sahibi okulu seçin.');
      const saved = await post('/api/actions', {
        op: savedId ? 'save' : 'request',
        payload: {
          title,
          details,
          ...(savedId ? { request_id: savedId } : school ? { school_id: school } : {}),
        },
      });
      if (typeof saved.id !== 'string') throw new Error('Taslak kaydı doğrulanamadı.');
      savedId = saved.id;
      setId(savedId);
      if (send)
        await post('/api/actions', {
          op: 'status',
          payload: { request_id: savedId, status: 'Gönderildi' },
        });
      setMessage(
        send
          ? 'Talebiniz incelemeye gönderildi.'
          : 'Taslak kaydedildi. Hazır olduğunuzda İncelemeye gönder düğmesini kullanın.',
      );
      router.push('/panel/talepler/' + savedId);
      router.refresh();
    } catch (err) {
      setError(true);
      setMessage(
        (savedId ? 'Taslağınız korundu. ' : '') +
          (err instanceof Error ? err.message : 'İşlem tamamlanamadı.'),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      <section className="panel-card">
        <h3>Kısaca anlatın, YZ ile öneri hazırlayalım</h3>
        <p className="muted">
          Yaş grubunu, konuyu ve istediğiniz materyali birkaç cümleyle anlatın. Önerileri kontrol
          edip boş alanlara aktarabilirsiniz.
        </p>
        <label>
          İhtiyacınız
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={3000}
            placeholder="Örneğin: 5 yaş grubunda geometrik şekilleri eşleştirmek için büyük, dokunarak ayırt edilebilen parçalar istiyorum."
          />
        </label>
        <p className="muted">
          Bu açıklama YZ sağlayıcısına gönderilir. Öğrenci adı veya kişisel bilgi yazmayın. YZ
          önerileri resmî kazanım ya da güvenlik onayı değildir.
        </p>
        <button
          className="button secondary"
          type="button"
          disabled={busy || aiBusy || description.trim().length < 10}
          onClick={async () => {
            setAiBusy(true);
            setAiMessage('');
            setSuggestions(null);
            try {
              const r = await post('/api/assistant/request', { description });
              setSuggestions(requestSuggestionSchema.parse(r.suggestions));
            } catch (e) {
              setAiMessage(e instanceof Error ? e.message : 'Öneri hazırlanamadı.');
            } finally {
              setAiBusy(false);
            }
          }}
        >
          {aiBusy ? 'Öneriler hazırlanıyor…' : 'YZ ile alan önerileri hazırla'}
        </button>
        {aiMessage && (
          <p className="alert" role="status">
            {aiMessage}
          </p>
        )}
        {suggestions && (
          <div className="spacer" aria-live="polite">
            <h3>Önerileri inceleyin</h3>
            <dl>
              {Object.entries(suggestions)
                .filter(([, value]) => value)
                .map(([key, value]) => (
                  <div key={key}>
                    <dt>
                      <strong>{requestFieldLabels[key]}</strong>
                    </dt>
                    <dd>{value}</dd>
                  </div>
                ))}
            </dl>
            <button
              type="button"
              className="button secondary"
              disabled={busy}
              onClick={() => {
                setValues((current) => fillEmptyRequestFields(current, suggestions));
                setSuggestions(null);
                setAiMessage(
                  'Öneriler yalnızca boş alanlara aktarıldı. Yazdıklarınız korundu. Göndermeden önce düzenleyip doğrulayın.',
                );
              }}
            >
              Önerileri onayla ve boş alanlara aktar
            </button>
          </div>
        )}
      </section>
      <p className="muted">
        Taslak için yalnızca başlık yeterlidir. İncelemeye göndermek için * işaretli alanları
        tamamlayın: başlık, sınıf / yaş grubu, ders veya konu, ihtiyaç açıklaması ve adet. Diğer
        alanlar isteğe bağlıdır. Bilmediğiniz ölçüler için “Tasarım ekibiyle belirlenecek”, renk
        için “Fark etmez” yazabilirsiniz.
      </p>
      <div className="form-grid">
        <div className="full">{field('title')}</div>
        {schools.length > 0 && !id && (
          <label className="full">
            Talep sahibi okul
            <select value={school} onChange={(e) => setSchool(e.target.value)}>
              <option value="">Seçin</option>
              {schools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {field('level')}
        {field('grade')}
        {field('subject')}
        {field('outcome')}
        {field('difficulty', true)}
        {field('activity', true)}
      </div>
      <h3>Üretim ve kullanım bilgileri</h3>
      <p className="muted">Adet, tarih ve sınıfınıza özel gereksinimleri siz belirleyin.</p>
      <div className="form-grid">
        {field('quantity', false, 'number')}
        {field('size')}
        {field('color')}
        {field('accessibility')}
        {field('needed_on', false, 'date')}
        {field('conditions')}
      </div>
      <div className="alert">
        Referans görsellerini taslağı kaydettikten sonra ekleyebilirsiniz; gönderim için görsel
        zorunlu değildir. Kişisel bilgi veya öğrenci yüzü içeren görseller yüklemeyin.
      </div>
      {message && (
        <div id="talep-hata" role="status" className={'alert' + (error ? ' error' : '')}>
          {message}
        </div>
      )}
      <div className="actions">
        <button className="button secondary" type="submit" value="save" disabled={busy || aiBusy}>
          {busy ? 'İşleniyor…' : 'Taslak olarak kaydet'}
        </button>
        <button className="button" type="submit" value="send" disabled={busy || aiBusy}>
          {busy ? 'İşleniyor…' : 'İncelemeye gönder'}
        </button>
      </div>
    </form>
  );
}
