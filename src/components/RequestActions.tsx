'use client';
import { Field, SubmitForm } from './Forms';
import { statuses, canTransition, type Role } from '@/lib/workflow';
type Version = { id: string; number: number };
type Profile = { id: string; full_name: string };
type FileRow = { id: string; name: string; kind: string; verified: boolean };
export function RequestActions({
  id,
  status,
  role,
  people,
  versions,
  files,
}: {
  id: string;
  status: string;
  role: Role;
  people: Profile[];
  versions: Version[];
  files: FileRow[];
}) {
  const staff = ['admin', 'teacher'].includes(role);
  const hidden = <input type="hidden" name="request_id" value={id} />;
  const opts = versions.map((v) => ({ value: v.id, label: 'Sürüm ' + v.number }));
  return (
    <>
      {status !== 'Taslak' && (staff || role === 'student') && (
        <section className="panel-card">
          <h2>Durum ve teslim</h2>
          <SubmitForm
            op="status"
            transform={(raw) => ({
              ...raw,
              sets: raw.sets || undefined,
              date: raw.date || undefined,
            })}
          >
            {hidden}
            <Field
              name="status"
              label="Sonraki aşama"
              options={statuses
                .filter(
                  (s) =>
                    canTransition(status, s, role) ||
                    (staff && status === 'Taslak' && s === 'Gönderildi'),
                )
                .map((s) => ({ value: s, label: s }))}
            />
            {staff && status === 'Teslime hazır' && (
              <>
                <Field name="sets" type="number" label="Teslim edilen set sayısı" />
                <Field name="date" type="date" label="Teslim tarihi" />
              </>
            )}
          </SubmitForm>
        </section>
      )}
      {staff && (
        <section className="panel-card">
          <h2>Tasarım görevi ata</h2>
          <SubmitForm op="assign" button="Görevi ata">
            {hidden}
            <Field
              name="assigned_to"
              label="Öğrenci / öğretmen"
              options={people.map((p) => ({ value: p.id, label: p.full_name }))}
            />
            <Field name="brief" area label="Ölçü, işlev, kullanım koşulları ve tasarım ölçütleri" />
          </SubmitForm>
        </section>
      )}
      {['student', 'teacher', 'admin'].includes(role) && (
        <section className="panel-card">
          <h2>Yeni model sürümü</h2>
          <p className="muted">
            Önce model dosyasını yükleyin, ardından bu sürüme bağlayın. Ek CAD/3MF dosyalarını
            değişiklik notunda belirtin.
          </p>
          <SubmitForm op="version" button="Sürümü kaydet">
            {hidden}
            <Field
              name="file_id"
              label="Doğrulanmış model dosyası"
              options={files
                .filter((f) => f.kind === 'model' && f.verified)
                .map((f) => ({ value: f.id, label: f.name }))}
            />
            <Field name="notes" area label="Değişiklik notu ve ek dosyalar" />
            <Field name="print_settings" area label="Baskı ayarı / renk eşleştirme bilgisi" />
            <Field name="duration_minutes" type="number" label="Baskı süresi (dakika)" />
            <Field name="filament_grams" type="number" label="Filament tüketimi (gram)" />
          </SubmitForm>
        </section>
      )}
      {role !== 'student' && (
        <section className="panel-card">
          <h2>
            {staff ? 'Sürüm değerlendirmesi / pilot geri bildirimi' : 'Pilot sınıf geri bildirimi'}
          </h2>
          <SubmitForm
            op="review"
            transform={(raw) => ({
              ...raw,
              version_id: raw.version_id || undefined,
              checks: {
                safe: raw.safe === 'on',
                age: raw.age === 'on',
                dimensions: raw.dimensions === 'on',
                function: raw.function === 'on',
              },
            })}
          >
            {hidden}
            <Field
              name="kind"
              label="Değerlendirme türü"
              defaultValue={staff ? 'safety' : 'pilot'}
              options={(staff ? ['safety', 'pilot'] : ['pilot']).map((v) => ({
                value: v,
                label: v === 'safety' ? 'Güvenlik ve uygunluk kontrolü' : 'Pilot geri bildirimi',
              }))}
            />
            <Field name="version_id" label="İncelenen sürüm" options={opts} />
            <Field name="content" area label="Gözlem, öğrenme çıktısı, sorunlar ve öneriler" />
            {staff && (
              <div>
                {[
                  ['safe', 'Güvenli kullanım'],
                  ['age', 'Yaşa uygunluk'],
                  ['dimensions', 'Ölçü kontrolü'],
                  ['function', 'İşlev kontrolü'],
                ].map(([name, label]) => (
                  <label className="checkbox" key={name}>
                    <input type="checkbox" name={name} />
                    {label}
                  </label>
                ))}
              </div>
            )}
          </SubmitForm>
        </section>
      )}
      {staff && (
        <section className="panel-card">
          <h2>Açık yayın onayı</h2>
          <p className="muted">
            Onaylı talepten, güvenlik kontrolü yapılmış sürümü seçin. Yayın üretim onayından
            ayrıdır.
          </p>
          <SubmitForm
            op="publish"
            button="Onayla ve açık kataloğa yayımla"
            transform={(raw) => ({
              ...raw,
              rights_confirmed: raw.rights_confirmed === 'on',
              assets: Object.keys(raw)
                .filter((k) => k.startsWith('asset_'))
                .map((k) => k.slice(6)),
            })}
          >
            {hidden}
            <Field name="version_id" label="Yayımlanacak sürüm" options={opts} />
            <div>
              <h3>Yayımlanacak ek dosyalar</h3>
              {files
                .filter((f) => f.verified && ['model', 'h5p'].includes(f.kind))
                .map((f) => (
                  <label className="checkbox" key={f.id}>
                    <input type="checkbox" name={'asset_' + f.id} />
                    {f.name} (
                    {f.kind === 'h5p'
                      ? 'H5P: Moodle çalışması ve lisansını ayrıca teyit ettim'
                      : 'Ek model / CAD / 3MF'}
                    )
                  </label>
                ))}
            </div>
            <Field
              name="license"
              label="Lisans"
              options={['CC BY 4.0', 'CC BY-SA 4.0', 'CC0 1.0'].map((s) => ({
                value: s,
                label: s,
              }))}
            />
            <Field name="attribution" label="Kaynak ve atıf" />
            <Field name="teacher_guide" area label="Öğretmen yönergesi" />
            <Field name="student_task" area label="Öğrenci görevi" />
            <Field name="rubric" area label="Değerlendirme rubriği" />
            <label className="checkbox">
              <input name="rights_confirmed" type="checkbox" required />
              Bu sürümün uygunluğunu ve açık yayın haklarını teyit ettim.
            </label>
          </SubmitForm>
        </section>
      )}
      <section className="panel-card">
        <h2>Yorum / açıklama isteme</h2>
        <SubmitForm
          op="comment"
          button="Yorumu gönder"
          transform={(raw) => ({ ...raw, internal: raw.internal === 'on' })}
        >
          {hidden}
          <Field name="content" area label="Mesajınız" />
          {role !== 'representative' && (
            <label className="checkbox">
              <input type="checkbox" name="internal" />
              Yalnızca tasarım ekibi ve proje yetkilileri görebilsin
            </label>
          )}
        </SubmitForm>
      </section>
    </>
  );
}
