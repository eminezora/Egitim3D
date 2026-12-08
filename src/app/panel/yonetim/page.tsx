import { member, configured } from '@/lib/supabase';
import Link from 'next/link';
import { SubmitForm } from '@/components/Forms';
import { Admin } from '@/components/Admin';
import { notFound } from 'next/navigation';
export default async function Page() {
  if (!configured()) return null;
  const { client, profile } = await member();
  if (profile.role !== 'admin') notFound();
  const results = await Promise.all([
    client.from('schools').select('*').order('name'),
    client.from('profiles').select('*').order('created_at', { ascending: false }),
    client.from('applications').select('*').order('created_at', { ascending: false }),
    client.from('school_checks').select('*'),
    client.from('history').select('*').order('created_at', { ascending: false }).limit(100),
    client
      .from('resources')
      .select('id,title,slug,published')
      .order('created_at', { ascending: false }),
  ]);
  for (const r of results) if (r.error) throw new Error(r.error.message);
  return (
    <>
      <h1>Yönetim</h1>
      <section className="panel-card">
        <h2>Açık yayın ayarları ve Veducampus</h2>
        {results[5].data?.map((r) => (
          <div className="panel-card" key={r.id}>
            <h3>{r.title}</h3>
            <span className="tag">{r.published ? 'Yayında' : 'Yayından kaldırıldı'}</span>
            {r.published && (
              <>
                <p>
                  <Link className="text-link" href={'/katalog/' + r.slug}>
                    Veducampus paketi hazırla
                  </Link>
                </p>
                <SubmitForm op="unpublish" button="Açık yayından kaldır">
                  <input type="hidden" name="id" value={r.id} />
                </SubmitForm>
              </>
            )}
          </div>
        ))}
        {!results[5].data?.length && (
          <p className="muted">
            Henüz gerçek kayıttan onaylanmış açık yayın yok. Örnek paket katalogda bulunur.
          </p>
        )}
      </section>
      <Admin
        schools={results[0].data || []}
        profiles={results[1].data || []}
        applications={results[2].data || []}
        checks={results[3].data || []}
      />
      <section className="panel-card">
        <h2>Son 100 işlem</h2>
        <ul className="timeline">
          {results[4].data?.map((h) => (
            <li key={h.id}>
              {h.action}
              <time>
                {new Date(h.created_at).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })}
              </time>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
