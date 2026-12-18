'use client';
import { useState } from 'react';
import { Field, SubmitForm } from './Forms';
import { schoolLink } from '@/lib/school-links';
type School = {
  id?: string;
  code: string;
  name: string;
  level: string;
  province: string;
  district: string;
  verification: string;
  source_url: string;
};
export function Schools({ schools }: { schools: School[] }) {
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<School | null>(null);
  const [apply, setApply] = useState(false);
  const [candidate, setCandidate] = useState('');
  const shown = schools.filter((s) =>
    (s.name + ' ' + s.code).toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr')),
  );
  return (
    <>
      <div className="filters">
        <label>
          Okul adı veya kurum kodu
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Okulunuzu arayın" />
        </label>
        <button
          className="button secondary"
          onClick={() => {
            setSelected(null);
            setApply(true);
          }}
        >
          Okulum listede yok
        </button>
      </div>
      <p className="count">{shown.length} okul · Rehber kaydı, aktif üyelik anlamına gelmez.</p>
      <div className="school-list">
        {shown.map((s) => (
          <div className="school-item" key={s.code}>
            <div>
              <span className="tag">{s.level}</span>
              <h3>{s.name}</h3>
              <small>
                {s.code} · {s.district}, {s.province}
                <br />
                {s.verification} ·{' '}
                <a href={schoolLink(s.code, s.source_url).href} target="_blank" rel="noreferrer">
                  {schoolLink(s.code, s.source_url).label}
                </a>
              </small>
            </div>
            <button
              className="button secondary small"
              onClick={() => {
                setSelected(s);
                setApply(true);
                document.getElementById('basvuru')?.scrollIntoView();
              }}
            >
              Üyelik başvurusu
            </button>
          </div>
        ))}
      </div>
      {apply && (
        <section className="panel-card spacer" id="basvuru" key={selected?.code || 'new'}>
          <h2>{selected ? selected.name : 'Yeni okul başvurusu'}</h2>
          <p className="muted">
            Yetkili temsilci ve okul bilgileri yönetici tarafından doğrulanır. Onay öncesinde talep
            oluşturma yetkisi verilmez.
          </p>
          <SubmitForm
            endpoint="/api/applications"
            button="Başvuruyu gönder"
            success="Başvurunuz alındı. Yetki doğrulaması sonrası kişisel davet gönderilecektir."
            transform={(raw) => ({
              ...raw,
              school_id: selected?.id,
              consent: raw.consent === 'on',
            })}
          >
            <div className="form-grid">
              <label>
                Okul adı
                <input
                  name="school_name"
                  required
                  defaultValue={selected?.name}
                  onChange={(e) => setCandidate(e.target.value)}
                />
              </label>
              {!selected && candidate.length > 3 && (
                <div className="full alert">
                  Benzer kayıtlar:{' '}
                  {schools
                    .filter(
                      (s) =>
                        s.name
                          .toLocaleLowerCase('tr')
                          .includes(candidate.toLocaleLowerCase('tr')) ||
                        candidate
                          .toLocaleLowerCase('tr')
                          .split(/\s+/)
                          .filter((t) => t.length > 4)
                          .some((t) => s.name.toLocaleLowerCase('tr').includes(t)),
                    )
                    .slice(0, 4)
                    .map((s) => (
                      <button
                        type="button"
                        className="button secondary small"
                        key={s.code}
                        onClick={() => setSelected(s)}
                      >
                        {s.name}
                      </button>
                    ))}
                </div>
              )}
              <Field
                name="code"
                label="Kurum kodu (biliniyorsa)"
                required={false}
                defaultValue={selected?.code}
              />
              <Field name="province" label="İl" defaultValue={selected?.province || 'Manisa'} />
              <Field name="district" label="İlçe" defaultValue={selected?.district || 'Ahmetli'} />
              <Field
                name="level"
                label="Kademe"
                defaultValue={selected?.level}
                options={['Okul öncesi', 'İlkokul', 'Ortaokul', 'Lise'].map((x) => ({
                  value: x,
                  label: x,
                }))}
              />
              <Field name="website" label="Resmî okul sitesi (https://)" type="url" />
              <Field name="full_name" label="Yetkili temsilcinin adı soyadı" />
              <Field name="email" label="Kurumsal iletişim e-postası" type="email" />
            </div>
            <label className="checkbox">
              <input type="checkbox" name="consent" required />
              Bu bilgilerin üyelik doğrulaması için işlenmesini kabul ediyorum. Öğrenci bilgisi
              paylaşmıyorum.
            </label>
          </SubmitForm>
          <p className="muted spacer">
            Benzer okul olasılıkları için yukarıdaki aramaya adın bir bölümünü yazın. Mevcut kayıt
            varsa o okula üyelik başvurusu yapın.
          </p>
        </section>
      )}
    </>
  );
}
