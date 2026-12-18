import Link from 'next/link';
import { notFound } from 'next/navigation';
import { resources } from '@/lib/resources';
import { examples } from '@/lib/catalog';
import { Art } from '@/components/Art';
import { db, configured } from '@/lib/supabase';
import { Download } from 'lucide-react';
import { resourceGuides } from '@/lib/resource-guides';
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = (await resources()).find((x) => x.slug === slug);
  if (!r) notFound();
  let metadata: Record<string, string> = {};
  let assets: { file_id: string; name: string; kind: string }[] = [];
  if (!examples.some((e) => e.slug === slug) && configured()) {
    const client = await db();
    const { data } = await client
      .from('resources')
      .select('metadata')
      .eq('slug', slug)
      .eq('published', true)
      .single();
    metadata = data?.metadata || {};
    const { data: resource } = await client
      .from('resources')
      .select('id')
      .eq('slug', slug)
      .single();
    if (resource) {
      const { data: rows } = await client
        .from('resource_assets')
        .select('file_id,name,kind')
        .eq('resource_id', resource.id);
      assets = rows || [];
    }
  }
  const sample = slug === 'parcali-alan';
  const guide = resourceGuides[slug];
  return (
    <>
      <div className="page-intro">
        <div className="eyebrow">
          {r.level} / {r.subject} / {r.grade}
        </div>
        <h1>{r.title}</h1>
        <p>{r.description}</p>
        <span className="tag">
          {r.ready ? 'Açık kaynak · v1.0' : 'Örnek fikir · Dosyası hazırlanmadı'}
        </span>
      </div>
      <div className="container">
        <div className="breadcrumb">
          <Link href="/katalog">Açık kataloğa dön</Link>
        </div>
        <div className="resource-detail">
          <article>
            <Art kind={r.kind} />
            <h2>Öğrenme çıktısı</h2>
            <p>{r.outcome}</p>
            <h2>Sınıf içi uygulama</h2>
            <p>
              {sample
                ? 'Öğrenciler paralelkenarın sol üçgenini sağa taşıyarak bir dikdörtgen oluşturur. Taban ve yükseklik sabit kalırken neden alanın korunduğunu tartışır.'
                : guide?.activity || r.description}
            </p>
            <h2>Öğretmen yönergesi</h2>
            <p>
              {metadata.teacher_guide ||
                (sample
                  ? 'Önce parçaları birleştirin. Tabanı ve dik yüksekliği gösterin. Kesilen üçgeni diğer yana taşımadan önce öğrencilerden tahmin isteyin. Parçaların kaybolmadığını, boşluk veya üst üste binme olmadığını kontrol edin.'
                  : guide?.teacher || 'Öğretmen yönergesi kaynak paketinde yer alır.')}
            </p>
            <h2>Öğrenci görevi</h2>
            <p>
              {metadata.student_task ||
                (sample
                  ? 'Parçaları dikdörtgen yapacak şekilde düzenle. Hangi uzunluklar aynı kaldı? Alanın neden değişmediğini bir arkadaşına açıkla.'
                  : guide?.task || 'Öğrenci görevi kaynak paketinde yer alır.')}
            </p>
            <h2>Değerlendirme rubriği</h2>
            <p>
              {metadata.rubric ||
                (sample
                  ? 'Şekli dönüştürme (0–2), taban ve yüksekliği belirleme (0–2), alanın korunmasını gerekçelendirme (0–2). Başarı ölçütü: en az 4/6; gerekçede parçaların korunmasına değinme.'
                  : guide?.assessment || 'Değerlendirme ölçütleri kaynak paketinde yer alır.')}
            </p>
            <h2>Baskı ve güvenlik</h2>
            <p>
              {sample
                ? 'PLA; 0,2 mm katman; %15 dolgu; desteksiz; 3 mm kalınlık. STL milimetre birimindedir. Sınıf kullanımından önce öğretmen kenarları, dayanıklılığı ve yaşa uygunluğu kontrol etmelidir. Bu örnek henüz fiziksel sınıf pilotundan geçmedi.'
                : guide?.design ||
                  'İndirilen paketteki baskı ayarlarını ve onaylı sürüm bilgilerini inceleyin.'}
            </p>
          </article>
          <aside className="panel-card">
            <h2>Kaynak dosyaları</h2>
            {r.ready ? (
              <div className="download-list">
                {sample ? (
                  <>
                    <a href="/resources/parcali-alan/parcali-alan.stl" download>
                      3B baskı modeli · STL <Download size={16} />
                    </a>
                    <a href="/resources/parcali-alan/kaynak.zip" download>
                      Kaynak arşivi · ZIP <Download size={16} />
                    </a>
                    <a href="/resources/parcali-alan/scorm.zip" download>
                      SCORM 1.2 · ZIP <Download size={16} />
                    </a>
                    <Link href="/resources/parcali-alan/ders.html" target="_blank">
                      Etkileşimli dersi aç
                    </Link>
                  </>
                ) : (
                  <>
                    <a href={'/api/public-resource?slug=' + slug}>
                      Onaylı sürümü indir <Download size={16} />
                    </a>
                    {assets.map((a) => (
                      <a
                        key={a.file_id}
                        href={'/api/public-resource?slug=' + slug + '&file=' + a.file_id}
                      >
                        {a.kind === 'h5p' ? 'H5P · ' : ''}
                        {a.name} <Download size={16} />
                      </a>
                    ))}
                    <a href={'/api/packages?slug=' + slug + '&type=source'}>
                      Kaynak arşivi <Download size={16} />
                    </a>
                    <a href={'/api/packages?slug=' + slug + '&type=scorm'}>
                      SCORM 1.2 paketi <Download size={16} />
                    </a>
                  </>
                )}
              </div>
            ) : (
              <>
                <p className="muted">
                  Etkinlik ve tasarım önerisi hazırdır. İndirilebilir 3B model henüz üretilmedi;
                  yukarıdaki içerik öğretmenin uyarlayacağı bir taslaktır.
                </p>
                <Link className="button" href={'/giris?materyal=' + encodeURIComponent(slug)}>
                  Bu materyali talep et
                </Link>
                <p className="muted">
                  Başlık, sınıf ve ders bilgileri talep formuna aktarılır. Öğrenme hedefini güncel
                  ders planınıza göre kontrol edin.
                </p>
              </>
            )}
            <hr />
            <h3>Paylaşım koşulları</h3>
            <p>{metadata.license || 'CC BY 4.0'}</p>
            <p>{metadata.attribution || `EĞİTİM3D — ${r.title}, 2026.`}</p>
            <p className="muted">
              {sample
                ? 'Özgün dijital örnek; model geometrisi ve ders içeriği bu proje için üretildi. Moodle içe aktarma teyidi bekliyor.'
                : !r.ready
                  ? 'Bu sayfadaki özgün etkinlik taslağı, üretilmiş veya güvenlik onayı verilmiş bir model anlamına gelmez.'
                  : 'Yayımlanan dosyaların sürümü öğretmen veya yönetici tarafından onaylanır.'}
            </p>
            <Link href="/hakkinda#paketler" className="text-link">
              Moodle içe aktarma adımları
            </Link>
          </aside>
        </div>
      </div>
    </>
  );
}
