'use client';
import { Field, SubmitForm } from './Forms';
type School = { id: string; name: string; code: string; verification: string; source_url: string };
type Profile = {
  id: string;
  username: string;
  full_name: string;
  email: string;
  role: string;
  active: boolean;
};
type Application = {
  id: string;
  school_name: string;
  full_name: string;
  email: string;
  status: string;
  website: string;
  code: string;
};
type Check = { id: string; name: string; note: string; resolved_school_id: string | null };
export function Admin({
  schools,
  profiles,
  applications,
  checks,
}: {
  schools: School[];
  profiles: Profile[];
  applications: Application[];
  checks: Check[];
}) {
  const opts = schools.map((s) => ({ value: s.id, label: s.name }));
  return (
    <>
      <section className="panel-card">
        <h2>Kişisel hesap ve davet</h2>
        <p className="muted">
          Temsil yetkisini kurumla doğrulayın. Doğrulanmış okul kaydını seçin. Ortak okul şifresi
          oluşturulmaz.
        </p>
        <SubmitForm
          endpoint="/api/invite"
          button="Aktivasyon daveti gönder"
          transform={(raw) => ({
            ...raw,
            school_id: raw.school_id || undefined,
            application_id: raw.application_id || undefined,
            verified: raw.verified === 'on',
            resend: raw.resend === 'on',
          })}
        >
          <div className="form-grid">
            <Field name="full_name" label="Ad soyad" />
            <Field name="email" type="email" label="Doğrulanmış e-posta" />
            <label>
              Kişisel kullanıcı adı
              <input
                name="username"
                required
                pattern="[a-z0-9._-]{3,40}"
                minLength={3}
                maxLength={40}
              />
            </label>
            <Field
              name="role"
              label="Rol"
              options={[
                { value: 'representative', label: 'Okul temsilcisi' },
                { value: 'student', label: 'Öğrenci tasarımcı' },
                { value: 'teacher', label: 'Proje öğretmeni' },
                { value: 'admin', label: 'Yönetici' },
              ]}
            />
            <Field
              name="school_id"
              label="Okul (temsilci için zorunlu)"
              required={false}
              options={opts}
            />
            <Field
              name="application_id"
              label="İlişkili başvuru (varsa)"
              required={false}
              options={applications
                .filter((a) => a.status === 'pending')
                .map((a) => ({ value: a.id, label: a.school_name + ' / ' + a.full_name }))}
            />
          </div>
          <label className="checkbox">
            <input type="checkbox" name="verified" required />
            Kimliği, kurumsal e-postayı ve temsil yetkisini doğruladım.
          </label>
          <label className="checkbox">
            <input type="checkbox" name="resend" />
            Mevcut üyenin davetini tek kullanımlık parola belirleme bağlantısıyla yenile.
          </label>
        </SubmitForm>
      </section>
      <section className="panel-card">
        <h2>Üyelik başvuruları</h2>
        {applications.length ? (
          applications.map((a) => (
            <div className="panel-card" key={a.id}>
              <strong>{a.school_name}</strong>
              <p className="muted">
                {a.full_name} · {a.email} · {a.code || 'Kurum kodu bilinmiyor'}
                <br />
                <a href={a.website} target="_blank" rel="noreferrer">
                  {a.website}
                </a>{' '}
                · {a.status}
              </p>
              <SubmitForm op="approve_application" button="Başvuru kararını kaydet">
                <input type="hidden" name="id" value={a.id} />
                <Field
                  name="status"
                  label="Karar (onay tek başına yetki vermez; ayrıca kişisel davet gönderin)"
                  options={[
                    { value: 'approved', label: 'Doğrulandı' },
                    { value: 'rejected', label: 'Reddedildi' },
                  ]}
                />
              </SubmitForm>
            </div>
          ))
        ) : (
          <p className="muted">Başvuru yok.</p>
        )}
      </section>
      <section className="panel-card">
        <h2>Okul doğrulama</h2>
        <p className="muted">
          Başlangıç listesi kurumla teyit edilene kadar “Teyit bekliyor” durumundadır.
        </p>
        {schools.map((s) => (
          <details key={s.id} className="panel-card">
            <summary>
              {s.name} · {s.code} · {s.verification}
            </summary>
            <div className="spacer">
              <SubmitForm endpoint="/api/schools" button="Okulu doğrula">
                <input type="hidden" name="id" value={s.id} />
                <Field
                  name="source"
                  type="url"
                  label="Kontrol edilen resmî kaynak"
                  defaultValue={s.source_url}
                />
                <label className="checkbox">
                  <input name="confirmed" type="checkbox" required />
                  Kurum kodu, güncel durum ve okul adını doğruladım.
                </label>
              </SubmitForm>
            </div>
          </details>
        ))}
      </section>
      <section className="panel-card">
        <h2>Teyit bekleyen adlar</h2>
        {checks
          .filter((c) => !c.resolved_school_id)
          .map((c) => (
            <div className="panel-card" key={c.id}>
              <h3>{c.name}</h3>
              <p className="muted">{c.note}. Kod üretilmedi.</p>
              <SubmitForm op="resolve_school" button="Mevcut okula alternatif ad olarak bağla">
                <input type="hidden" name="id" value={c.id} />
                <Field name="school_id" label="Doğrulanan mevcut okul" options={opts} />
              </SubmitForm>
            </div>
          ))}
        <h3>Doğrulanmış yeni okul ekle</h3>
        <SubmitForm op="school" button="Yeni okul kaydı oluştur">
          <div className="form-grid">
            <Field name="name" label="Okul adı" />
            <label>
              Kurum kodu
              <input name="code" pattern="[0-9]{6}" required />
            </label>
            <Field
              name="level"
              label="Kademe"
              options={['Okul öncesi', 'İlkokul', 'Ortaokul', 'Lise'].map((x) => ({
                value: x,
                label: x,
              }))}
            />
            <Field name="province" label="İl" />
            <Field name="district" label="İlçe" />
            <Field name="source_url" type="url" label="Doğrulama kaynağı" />
          </div>
          <p className="muted">
            Gökkaya adı için yeni okul oluşturursanız, ardından yukarıdaki kaydı bu okula bağlayın.
          </p>
        </SubmitForm>
      </section>
      <section className="panel-card">
        <h2>Aktif üyelikler</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Üye</th>
                <th>Rol</th>
                <th>Durum</th>
                <th>İşlem</th>
              </tr>
            </thead>
            <tbody>
              {profiles.map((p) => (
                <tr key={p.id}>
                  <td>
                    {p.full_name}
                    <br />
                    {p.username}
                    <br />
                    {p.email}
                  </td>
                  <td>{p.role}</td>
                  <td>{p.active ? 'Aktif' : 'İptal'}</td>
                  <td>
                    {p.active && (
                      <SubmitForm op="revoke" button="Üyeliği iptal et">
                        <input type="hidden" name="id" value={p.id} />
                      </SubmitForm>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3 className="spacer">Rol veya okul değiştir</h3>
        <p className="muted">
          Yeni yetkiyi kurumla doğruladıktan sonra kaydedin. Mevcut oturumun işlemleri güncel üyelik
          kaydına göre değerlendirilir.
        </p>
        <SubmitForm
          endpoint="/api/membership"
          button="Üyelik yetkisini güncelle"
          transform={(raw) => ({
            ...raw,
            school_id: raw.school_id || null,
            confirmed: raw.confirmed === 'on',
          })}
        >
          <Field
            name="id"
            label="Üye"
            options={profiles
              .filter((p) => p.active)
              .map((p) => ({ value: p.id, label: p.full_name + ' / ' + p.username }))}
          />
          <Field
            name="role"
            label="Yeni rol"
            options={['representative', 'student', 'teacher', 'admin'].map((r) => ({
              value: r,
              label: r,
            }))}
          />
          <Field name="school_id" label="Okul" options={opts} required={false} />
          <label className="checkbox">
            <input type="checkbox" name="confirmed" required />
            Yeni rol ve temsil yetkisini doğruladım.
          </label>
        </SubmitForm>
      </section>
    </>
  );
}
