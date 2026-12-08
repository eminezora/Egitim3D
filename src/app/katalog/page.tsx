import { Catalog } from '@/components/Catalog';
import { resources } from '@/lib/resources';
export const dynamic = 'force-dynamic';
export default async function Page() {
  return (
    <>
      <div className="page-intro">
        <div className="eyebrow">PAYLAŞILDIKÇA ÇOĞALAN ÖĞRENME</div>
        <h1>Açık materyal kataloğu</h1>
        <p>
          Sınıfınız için bir başlangıç noktası bulun. Hazır dosyaları indirin; geliştirme
          fikirlerini okulunuzun ihtiyacına uyarlayın.
        </p>
      </div>
      <div className="container">
        <Catalog resources={await resources()} />
      </div>
    </>
  );
}
