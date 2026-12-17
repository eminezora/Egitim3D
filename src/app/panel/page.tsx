import Link from 'next/link';
import { member, configured } from '@/lib/supabase';
import { SubmitForm } from '@/components/Forms';
import { Box } from 'lucide-react';
export default async function Page() {
  if (!configured()) return null;
  const { client, profile } = await member();
  const { data: requests, error } = await client
    .from('requests')
    .select('id,title,tracking,status,updated_at')
    .order('updated_at', { ascending: false });
  if (error) throw new Error(error.message);
  const { data: notifications } = await client
    .from('notifications')
    .select('*')
    .is('read_at', null)
    .order('created_at', { ascending: false })
    .limit(20);
  return (
    <>
      <div className="section-head">
        <div>
          <div className="eyebrow">BİRLİKTE ÜRETİM ALANI</div>
          <h1>Merhaba, {profile.full_name.split(' ')[0]}.</h1>
          <p>İhtiyaçları takip edin, öğrenme araçlarını birlikte geliştirin.</p>
        </div>
        {profile.role !== 'student' && (
          <Link className="button" href="/panel/talep">
            Yeni talep oluştur
          </Link>
        )}
      </div>
      <div className="stats">
        <div className="stat">
          <strong>{requests?.length || 0}</strong>
          <span>Erişebildiğiniz talepler</span>
        </div>
        <div className="stat">
          <strong>
            {requests?.filter((r) => r.status !== 'Taslak' && r.status !== 'Teslim edildi')
              .length || 0}
          </strong>
          <span>Devam eden</span>
        </div>
        <div className="stat">
          <strong>{requests?.filter((r) => r.status === 'Teslim edildi').length || 0}</strong>
          <span>Teslim edilen</span>
        </div>
      </div>
      <section className="panel-card">
        <h2>{profile.role === 'student' ? 'Görevlerim ve talepler' : 'Materyal talepleri'}</h2>
        {requests?.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Takip no.</th>
                  <th>Talep</th>
                  <th>Durum</th>
                  <th>Son güncelleme</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td>{r.tracking}</td>
                    <td>
                      <Link href={'/panel/talepler/' + r.id}>{r.title}</Link>
                    </td>
                    <td>
                      <span className="tag">{r.status}</span>
                    </td>
                    <td>
                      {new Date(r.updated_at).toLocaleDateString('tr-TR', {
                        timeZone: 'Europe/Istanbul',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty">
            <Box size={30} />
            <h3>Yeni bir fikre yer var.</h3>
            <p>
              {profile.role === 'student'
                ? 'Öğretmeniniz bir görev atadığında burada görünecek.'
                : 'Henüz talep yok. Sınıfınızın ihtiyacını paylaşarak başlayın.'}
            </p>
          </div>
        )}
      </section>
      <section className="panel-card">
        <h2>Bildirimler</h2>
        {notifications?.length ? (
          notifications.map((n) => (
            <div className="inline" key={n.id}>
              <p>
                <Link
                  href={
                    n.request_id
                      ? '/panel/talepler/' + n.request_id
                      : profile.role === 'admin'
                        ? '/panel/yonetim#basvurular'
                        : '/panel'
                  }
                >
                  {n.content}
                </Link>
              </p>
              <SubmitForm op="notify_read" button="Okundu">
                <input type="hidden" name="id" value={n.id} />
              </SubmitForm>
            </div>
          ))
        ) : (
          <p className="muted">Yeni bildirim yok.</p>
        )}
      </section>
    </>
  );
}
