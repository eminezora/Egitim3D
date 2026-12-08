'use client';
import { Field, SubmitForm } from './Forms';
type School = { id: string; name: string };
export function RequestForm({
  schools,
  initial,
}: {
  schools: School[];
  initial?: { id: string; title: string; details: Record<string, string> };
}) {
  const d = initial?.details || {};
  return (
    <SubmitForm
      op={initial ? 'save' : 'request'}
      button={initial ? 'Taslağı güncelle' : 'Taslak olarak kaydet'}
      redirect={initial ? undefined : '/panel'}
      success="Taslak kaydedildi. Talep detayından görselleri ekleyip gönderebilirsiniz."
      transform={(raw) => {
        const { title, school_id, request_id, ...details } = raw;
        return {
          title,
          school_id: school_id || undefined,
          request_id: request_id || undefined,
          details,
        };
      }}
    >
      {initial && <input type="hidden" name="request_id" value={initial.id} />}
      <div className="form-grid">
        <div className="full">
          <Field name="title" label="Talep başlığı" defaultValue={initial?.title} />
        </div>
        {schools.length > 0 && !initial && (
          <div className="full">
            <Field
              name="school_id"
              label="Talep sahibi okul"
              options={schools.map((s) => ({ value: s.id, label: s.name }))}
            />
          </div>
        )}
        <Field
          required={false}
          name="level"
          label="Kademe"
          defaultValue={d.level}
          options={['Okul öncesi', 'İlkokul', 'Ortaokul', 'Lise'].map((l) => ({
            value: l,
            label: l,
          }))}
        />
        <Field required={false} name="grade" label="Sınıf / yaş grubu" defaultValue={d.grade} />
        <Field
          required={false}
          name="subject"
          label="Ders veya öğrenme alanı"
          defaultValue={d.subject}
        />
        <Field
          required={false}
          name="outcome"
          label="Öğrenme çıktısı veya konu"
          defaultValue={d.outcome}
        />
        <Field
          required={false}
          area
          name="difficulty"
          label="Öğrencilerin zorlandığı nokta"
          defaultValue={d.difficulty}
        />
        <Field
          required={false}
          area
          name="activity"
          label="Materyalle yapılacak sınıf etkinliği"
          defaultValue={d.activity}
        />
        <Field
          required={false}
          name="quantity"
          type="number"
          label="Set / adet"
          defaultValue={String(d.quantity || 1)}
        />
        <Field required={false} name="size" label="Yaklaşık boyut (cm)" defaultValue={d.size} />
        <Field required={false} name="color" label="Renk gereksinimi" defaultValue={d.color} />
        <Field
          required={false}
          name="accessibility"
          label="Erişilebilirlik gereksinimi (yoksa belirtin)"
          defaultValue={d.accessibility}
        />
        <Field
          required={false}
          name="needed_on"
          type="date"
          label="İstenen tarih"
          defaultValue={d.needed_on}
        />
        <Field
          required={false}
          name="conditions"
          label="Kullanım koşulları"
          defaultValue={d.conditions}
        />
      </div>
      <div className="alert">
        Referans görsellerini taslağı kaydettikten sonra ekleyin. Kişisel bilgi veya öğrenci yüzü
        içeren görseller yüklemeyin.
      </div>
    </SubmitForm>
  );
}
