import { member, configured } from '@/lib/supabase';
import { notFound } from 'next/navigation';
import { RequestForm } from '@/components/RequestForm';
import { RequestActions } from '@/components/RequestActions';
import { FileButton, Upload } from '@/components/Upload';
import type { Role } from '@/lib/workflow';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  if (!configured()) return null;
  const { id } = await params;
  const { client, profile } = await member();
  const { data: r, error } = await client.from('requests').select('*').eq('id', id).maybeSingle();
  if (error || !r) notFound();
  const results = await Promise.all([
    client.from('files').select('*').eq('request_id', id),
    client.from('versions').select('*').eq('request_id', id).order('number', { ascending: false }),
    client.from('reviews').select('*').eq('request_id', id).order('created_at'),
    client.from('tasks').select('*').eq('request_id', id),
    client.from('comments').select('*').eq('request_id', id).order('created_at'),
    client
      .from('history')
      .select('*')
      .eq('request_id', id)
      .order('created_at', { ascending: false }),
    client.from('profiles').select('id,full_name,role').eq('active', true),
  ]);
  for (const x of results) if (x.error) throw new Error(x.error.message);
  const [files, versions, reviews, tasks, comments, history, people] = results.map(
    (x) => x.data || [],
  );
  return (
    <>
      <div className="eyebrow">{r.tracking}</div>
      <h1>{r.title}</h1>
      <span className="tag">{r.status}</span>
      {r.status === 'Taslak' && profile.role !== 'student' && (
        <div className="alert spacer">
          Bu talep henüz gönderilmedi. Taslağı tamamlayıp “İncelemeye gönder” düğmesine basın.
          <p>
            <a className="button small" href="#talep-duzenle">
              Taslağı tamamla ve gönder
            </a>
          </p>
        </div>
      )}
      {r.delivered_sets && (
        <p>
          Teslim: {r.delivered_sets} set · {r.delivered_on}
        </p>
      )}
      <div className="split spacer">
        <div>
          <section className="panel-card">
            <h2>İhtiyaç ve öğrenme hedefi</h2>
            <dl>
              {Object.entries(r.details as Record<string, string>).map(([k, v]) => (
                <div key={k}>
                  <dt className="muted">
                    {(
                      {
                        level: 'Kademe',
                        grade: 'Sınıf',
                        subject: 'Ders',
                        outcome: 'Öğrenme çıktısı',
                        difficulty: 'İhtiyaç açıklaması',
                        activity: 'Sınıf etkinliği',
                        quantity: 'Set / adet',
                        size: 'Boyut',
                        color: 'Renk',
                        accessibility: 'Erişilebilirlik',
                        needed_on: 'İstenen tarih',
                        conditions: 'Kullanım koşulları',
                      } as Record<string, string>
                    )[k] || k}
                  </dt>
                  <dd style={{ margin: '0 0 16px', fontSize: 14 }}>{String(v)}</dd>
                </div>
              ))}
            </dl>
          </section>
          {r.status === 'Taslak' && profile.role !== 'student' && (
            <section className="panel-card" id="talep-duzenle">
              <h2>Taslağı düzenle</h2>
              <RequestForm schools={[]} initial={r} />
            </section>
          )}
          <section className="panel-card">
            <h2>Referanslar ve dosyalar</h2>
            <div className="download-list">
              {files.map((f) => (
                <div key={f.id} className="inline">
                  <FileButton id={f.id} requestId={id} name={f.name} />
                  <span className="tag">{f.verified ? 'Doğrulandı' : 'Yükleme bekleniyor'}</span>
                  {(f.uploaded_by === profile.id ||
                    ['teacher', 'admin'].includes(profile.role)) && (
                    <FileButton id={f.id} requestId={id} name={f.name} remove />
                  )}
                </div>
              ))}
            </div>
            {profile.role !== 'student' && (
              <div className="spacer">
                <Upload requestId={id} />
              </div>
            )}
            {profile.role !== 'representative' && (
              <div className="spacer">
                <Upload requestId={id} kind="model" />
              </div>
            )}
            {['admin', 'teacher'].includes(profile.role) && (
              <div className="spacer">
                <Upload requestId={id} kind="h5p" />
              </div>
            )}
          </section>
          <section className="panel-card">
            <h2>Model sürümleri</h2>
            {versions.length ? (
              versions.map((v) => (
                <div key={v.id}>
                  <h3>Sürüm {v.number}</h3>
                  <p className="muted">
                    {v.notes}
                    <br />
                    {v.print_settings}
                    <br />
                    {v.duration_minutes} dk · {v.filament_grams} g
                  </p>
                </div>
              ))
            ) : (
              <p className="muted">Henüz sürüm eklenmedi.</p>
            )}
          </section>
          <section className="panel-card">
            <h2>Atanmış görevler</h2>
            {tasks.map((t) => (
              <div key={t.id}>
                <strong>
                  {people.find((p) => p.id === t.assigned_to)?.full_name || 'Atanmış tasarımcı'}
                </strong>
                <p className="muted">{t.brief}</p>
              </div>
            ))}
            {!tasks.length && <p className="muted">Görev ataması bekleniyor.</p>}
          </section>
          <section className="panel-card">
            <h2>Değerlendirmeler</h2>
            {reviews.map((v) => (
              <div key={v.id}>
                <span className="tag">
                  {v.kind === 'safety' ? 'Güvenlik / uygunluk' : 'Pilot geri bildirimi'}
                </span>
                <p>{v.content}</p>
                <p className="muted">
                  {Object.entries(v.checks || {})
                    .map(([k, value]) => k + ': ' + (value ? '✓' : '—'))
                    .join(' · ')}
                </p>
              </div>
            ))}
            {!reviews.length && <p className="muted">Henüz değerlendirme yok.</p>}
          </section>
          <section className="panel-card">
            <h2>Yorumlar</h2>
            {comments.map((c) => (
              <div key={c.id}>
                <span className="tag">{c.internal ? 'Kurum içi' : 'Talep sahibine açık'}</span>
                <p>{c.content}</p>
                <small>
                  {new Date(c.created_at).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })}
                </small>
              </div>
            ))}
            {!comments.length && <p className="muted">Henüz yorum yok.</p>}
          </section>
          <section className="panel-card">
            <h2>İşlem geçmişi</h2>
            <ul className="timeline">
              {history.map((h) => (
                <li key={h.id}>
                  {h.action}
                  <time>
                    {new Date(h.created_at).toLocaleString('tr-TR', {
                      timeZone: 'Europe/Istanbul',
                    })}
                  </time>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <div>
          <RequestActions
            id={id}
            status={r.status}
            role={profile.role as Role}
            people={people.filter((p) => ['teacher', 'student'].includes(p.role))}
            versions={versions}
            files={files}
          />
        </div>
      </div>
    </>
  );
}
