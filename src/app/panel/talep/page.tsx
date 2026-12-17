import { member, configured } from '@/lib/supabase';
import { RequestForm } from '@/components/RequestForm';
export default async function Page() {
  if (!configured()) return null;
  const { client, profile } = await member();
  if (profile.role === 'student')
    return (
      <div className="alert">
        Talep oluşturma yetkiniz yok. Size atanan görevleri panelden görebilirsiniz.
      </div>
    );
  const { data: schools } = await client.from('schools').select('id,name').order('name');
  return (
    <>
      <div className="eyebrow">SINIFINIZDAN BİR İHTİYAÇ</div>
      <h1>Materyal talebi oluştur</h1>
      <p className="muted">
        İhtiyacınızı yazın veya YZ ile alan önerileri hazırlayın. Daha sonra devam etmek için taslak
        kaydedebilir, hazır olduğunuzda doğrudan incelemeye gönderebilirsiniz.
      </p>
      <div className="panel-card">
        <RequestForm schools={profile.role === 'representative' ? [] : schools || []} />
      </div>
    </>
  );
}
