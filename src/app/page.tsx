import Link from 'next/link';
import {
  Box,
  BookOpen,
  Users,
  Download,
  PencilRuler,
  ClipboardList,
  ShieldCheck,
  Sparkles,
  MapPin,
  MoveUpRight,
} from 'lucide-react';
import { Art } from '@/components/Art';
import { examples } from '@/lib/catalog';
export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <span /> FİKİRDEN SINIFA, BİRLİKTE
          </div>
          <h1>
            Ders ihtiyacından
            <br />
            <span>3B eğitim</span>
            <br />
            materyaline<span className="period">.</span>
          </h1>
          <p>
            Öğretmenler ihtiyaçlarını bildirir. Meslek lisesi öğrencileri materyali tasarlar,
            prototipini üretir ve sınıf geri bildirimiyle geliştirir.
          </p>
          <div className="actions">
            <Link href="/panel/talep" className="button">
              Materyal Talep Et <Box size={17} />
            </Link>
            <Link href="/katalog" className="button secondary">
              Açık Kataloğu İncele
            </Link>
          </div>
          <div className="hero-foot">
            <span className="avatar-stack">
              <i>Ö</i>
              <i>T</i>
              <i>3D</i>
            </span>
            <span>
              Öğretmenin deneyimi, öğrencinin üretimi.
              <br />
              <strong>Aynı öğrenme yolculuğunda.</strong>
            </span>
          </div>
        </div>
        <div className="hero-visual">
          <div className="visual-grid" />
          <div className="visual-label">
            <span className="status-dot" /> BİR FİKİR, PEK ÇOK KEŞİF
          </div>
          <Art />
          <div className="floating-card top">
            <span className="square-icon">
              <PencilRuler size={20} />
            </span>
            <div>
              Dokunarak öğren<strong>Somutlaştır. Keşfet. Anla.</strong>
            </div>
          </div>
          <div className="floating-card bottom">
            <div className="mini-bars">
              <i />
              <i />
              <i />
            </div>
            <div>
              Sınıf için tasarlandı
              <strong>
                Parçalı alan seti <span>6. sınıf</span>
              </strong>
            </div>
          </div>
          <span className="visual-caption">
            Bir parçayı hareket ettir.
            <br />
            Yeni bir bakış açısı kazan.
          </span>
          <span className="visual-index">EĞİTİM3D / MATEMATİK</span>
        </div>
      </section>
      <section className="principles">
        <div>
          <BookOpen />
          <p>
            <strong>Müfredata bağlı</strong>
            <span>Gerçek sınıf ihtiyaçlarından doğar</span>
          </p>
        </div>
        <div>
          <Users />
          <p>
            <strong>Birlikte üretilen</strong>
            <span>Öğretmen ve öğrenci iş birliği</span>
          </p>
        </div>
        <div>
          <Download />
          <p>
            <strong>Herkese açık</strong>
            <span>Paylaşıldıkça çoğalan materyaller</span>
          </p>
        </div>
        <div>
          <ShieldCheck />
          <p>
            <strong>Öğretmen onaylı yayın</strong>
            <span>Kontrol edilen sürümler paylaşılır</span>
          </p>
        </div>
      </section>
      <section className="section catalog-section">
        <div className="section-head">
          <div>
            <div className="eyebrow">AÇIK MATERYAL KATALOĞU</div>
            <h2>Öğrenmeye yeni bir boyut.</h2>
            <p>Sınıfınız için keşfedin, uyarlayın, birlikte geliştirin.</p>
          </div>
          <Link href="/katalog" className="text-link">
            Tüm materyalleri incele <MoveUpRight size={18} />
          </Link>
        </div>
        <div className="cards">
          {examples.slice(0, 3).map((r) => (
            <Link href={'/katalog/' + r.slug} className="resource-card" key={r.slug}>
              <div className="card-image">
                <Art kind={r.kind} />
                <span className="card-badge">{r.ready ? 'Açık kaynak' : 'Geliştirme fikri'}</span>
                <span className="card-corner">
                  <Box size={18} />
                </span>
              </div>
              <div className="card-content">
                <div className="card-meta">
                  {r.level} <span>·</span> {r.subject}
                </div>
                <h3>{r.title}</h3>
                <p>{r.description}</p>
                <div className="card-bottom">
                  <span>{r.grade}</span>
                  <span>
                    {r.ready ? 'Dosyaları keşfet' : 'Örnek fikri incele'} <MoveUpRight size={14} />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className="process section" id="nasil-calisir">
        <div className="section-head">
          <div>
            <div className="eyebrow">İHTİYAÇTAN ÜRETİME</div>
            <h2>İyi bir fikir, birlikte hayat bulur.</h2>
          </div>
          <p>
            Her adımda öğretmen rehberliği,
            <br />
            her parçada öğrencinin emeği.
          </p>
        </div>
        <div className="steps">
          {[
            [
              ClipboardList,
              'İhtiyacı paylaş',
              'Dersinizi, öğrenme hedefinizi ve sınıfınızın ihtiyacını anlatın.',
            ],
            [
              PencilRuler,
              'Birlikte tasarla',
              'Proje öğretmeni ve öğrenciler fikri bir 3B modele dönüştürsün.',
            ],
            [Box, 'Dene ve geliştir', 'Prototipi sınıfta deneyin, geri bildiriminizle geliştirin.'],
            [
              BookOpen,
              'Öğrenmeyi paylaş',
              'Onaylanan materyaller açık katalogla daha çok sınıfa ulaşsın.',
            ],
          ].map(([Icon, title, copy], i) => (
            <div className="step" key={i}>
              <div className="step-top">
                <span className="square-icon">
                  {typeof Icon !== 'string' && <Icon size={23} />}
                </span>
                <span>0{i + 1}</span>
              </div>
              <h3>{String(title)}</h3>
              <p>{String(copy)}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="community">
        <div>
          <div className="eyebrow">
            <MapPin size={15} /> AHMETLİ’DEN BAŞLIYORUZ
          </div>
          <h2>
            Bir sınıfta başlayan fikir,
            <br />
            başka bir sınıfa ilham olsun.
          </h2>
          <p>
            Okulların ihtiyaçlarını, mesleki eğitimin üretim gücüyle buluşturuyoruz.
            <br />
            Siz de okulunuz adına bu iş birliğinin parçası olun.
          </p>
          <Link href="/okullar" className="button">
            Okulumu Bul <Users size={17} />
          </Link>
        </div>
        <div className="community-mark">
          <Sparkles size={30} />
          <strong>
            Birlikte
            <br />
            daha somut.
          </strong>
          <span>17 okul · Başlangıç rehberi</span>
        </div>
      </section>
      <section className="notice">
        <ShieldCheck size={19} />
        <p>
          Projemiz hazırlık ve geliştirme aşamasındadır. Üretim, destek ve teslim bilgileri
          doğrulanmış kayıtlar oluştukça paylaşılacaktır.
        </p>
      </section>
    </>
  );
}
