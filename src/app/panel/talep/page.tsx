import { member, configured } from '@/lib/supabase';
import { RequestForm } from '@/components/RequestForm';
import { examples } from '@/lib/catalog';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ materyal?: string | string[] }>;
}) {
  if (!configured()) return null;
  const { client, profile } = await member();
  if (profile.role === 'student')
    return (
      <div className="alert">
        Talep oluşturma yetkiniz yok. Size atanan görevleri panelden görebilirsiniz.
      </div>
    );
  const { data: schools } = await client.from('schools').select('id,name').order('name');
  const { materyal } = await searchParams;
  const example = examples.find((r) => r.slug === materyal);
  return (
    <>
      <div className="eyebrow">SINIFINIZDAN BİR İHTİYAÇ</div>
      <h1>Materyal talebi oluştur</h1>
      <p className="muted">
        İhtiyacınızı yazın veya YZ ile alan önerileri hazırlayın. Daha sonra devam etmek için taslak
        kaydedebilir, hazır olduğunuzda doğrudan incelemeye gönderebilirsiniz.
      </p>
      <div className="panel-card">
        <RequestForm
          key={example?.slug || 'new'}
          schools={profile.role === 'representative' ? [] : schools || []}
          preset={
            example
              ? {
                  title: example.title,
                  details: {
                    level: example.level,
                    grade: example.grade,
                    subject: example.subject,
                    outcome: example.outcome,
                  },
                }
              : undefined
          }
        />
      </div>
    </>
  );
}
