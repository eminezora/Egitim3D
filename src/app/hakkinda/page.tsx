import Link from 'next/link';
export default function Page() {
  return (
    <>
      <div className="page-intro">
        <div className="eyebrow">EĞİTİM3D HAKKINDA</div>
        <h1>Öğrenmeye dokunuyoruz.</h1>
        <p>Ahmetli Şehit Hakkı Erdoğan Mesleki ve Teknik Anadolu Lisesi · Ahmetli, Manisa</p>
      </div>
      <article className="container prose">
        <h2>İnsan emeğiyle, öğretmen rehberliğinde</h2>
        <p>
          Öğretmenler pedagojik ihtiyacı tanımlar. Proje öğretmeni bu ihtiyacı ölçü ve kullanım
          koşulları belirli bir tasarım görevine dönüştürür. Öğrenciler Tinkercad, Fusion 360 veya
          uygun bir CAD aracıyla modeli geliştirir. Platform sürümleri, değerlendirmeleri, pilot
          geri bildirimini ve teslimi izler.
        </p>
        <h2>Güncel proje durumu</h2>
        <p>
          Platform hazırlık ve geliştirme aşamasındadır. CEVHER desteği, cihaz alımı veya materyal
          teslimi gerçekleşmiş olarak sunulmaz. Açık katalogdaki dosyasız kartlar, üretim veya
          teslim kaydı değildir.
        </p>
        <h2 id="gizlilik">Gizlilik ve kullanım</h2>
        <p>
          Özel talepler ve referans görselleri okul yetkileri kapsamında erişilir. Kişisel bilgi,
          öğrenci yüzü veya sağlık bilgisi yüklemeyin. Yalnızca paylaşma hakkınız olan dosyaları
          yükleyin. Materyalleri sınıfa taşımadan önce yaşa uygunluk, keskin kenar, küçük parça ve
          mekanik dayanıklılık kontrollerini öğretmen yapmalıdır.
        </p>
        <h2 id="paketler">Moodle ve Veducampus paketleri</h2>
        <ol>
          <li>Açık kaynaktaki SCORM 1.2 ZIP dosyasını indirin ve açmadan saklayın.</li>
          <li>
            Moodle dersinde düzenleme modunu açın. “Etkinlik veya kaynak ekle” üzerinden “SCORM
            paketi” seçin.
          </li>
          <li>
            ZIP dosyasını paket alanına yükleyin. Notlandırmayı en yüksek puan, azami notu 100
            olarak ayarlayın.
          </li>
          <li>Öğrenci görünümünde dersi açın; karar etkinliğini ve değerlendirmeyi tamamlayın.</li>
          <li>Not defterinde puanın ve tamamlanma durumunun kaydedildiğini kontrol edin.</li>
        </ol>
        <p>
          Örnek paket yerel olarak açılabilir. Gerçek Moodle içe aktarma ve Veducampus bağlantısı
          yetkili erişim bekler. Doğrudan yayın bağlantısı bu nedenle gösterilmez. H5P içerikleri
          ancak kaynak ve lisans teyidiyle eklenmelidir; sunucu paket yapısını kontrol eder,
          pedagojik doğrulamayı öğretmen yapar.
        </p>
        <Link className="button" href="/katalog/parcali-alan">
          Örnek paketi incele
        </Link>
        <h2 id="iletisim">Proje ve okul iletişimi</h2>
        <p>Proje okulu: Ahmetli Şehit Hakkı Erdoğan Mesleki ve Teknik Anadolu Lisesi.</p>
        <ul>
          <li>
            <a href="https://ahmetlimeslekiveteknikanadolu.meb.k12.tr/">Okulun resmî web sitesi</a>
          </li>
          <li>
            <a href="https://ahmetlimeslekiveteknikanadolu.meb.k12.tr/tema/iletisim.php">
              Okulun resmî iletişim sayfası
            </a>
          </li>
          <li>
            Telefon: <a href="tel:+902367681040">0236 768 10 40</a>
          </li>
        </ul>
        <p>
          Materyal talepleri için{' '}
          <Link href="/okullar">okulunuzu seçip üyelik başvurusu yapın</Link>. Onaylanan hesabınızla{' '}
          <Link href="/panel/talep">talep oluşturabilir</Link> ve gelişmeleri panelden
          izleyebilirsiniz.
        </p>
        <h2 id="kaynaklar">Doğrulama kaynakları</h2>
        <ul>
          <li>
            <a href="https://www.meb.gov.tr/baglantilar/okullar/">MEB okul rehberi</a>
          </li>
          <li>
            <a href="https://ahmetli.meb.gov.tr/">Ahmetli İlçe Millî Eğitim Müdürlüğü</a>
          </li>
          <li>
            <a href="https://www.ogretmenlerodasinetwork.com/okul-rehberi/manisa/ahmetli/">
              Öğretmenler Odası Network okul rehberi
            </a>
          </li>
          <li>
            <a href="https://ahmetliaihlisesi.meb.k12.tr/icerikler/20252026okultantimi_17578482.html">
              Ahmetli Çancılar AİHL okul tanıtımı
            </a>
          </li>
          <li>
            <a href="https://www.coskunozegitimvakfi.org/tr/burs-ve-destek-programlari/cevher-hibe-programi">
              CEVHER Hibe Programı — resmî program sayfası
            </a>
          </li>
          <li>
            <a href="https://www.coskunozegitimvakfi.org/pdf/CEVHER-Hibe-Programi-2026-Basvuru-Rehberi.pdf">
              CEVHER 2026 Başvuru Rehberi
            </a>
          </li>
        </ul>
        <p className="muted">
          Başlangıç okul bilgileri başvuru sahibinin listesine dayanır; güncel kurum durumu ve
          temsil yetkisi yönetici tarafından ayrıca doğrulanır. Kaynak bağlantıları 18 Aralık 2026
          tarihinde kontrol edilmiştir. CEVHER bağlantıları program hakkında bilgi içindir; bu
          projenin hibe desteği aldığı anlamına gelmez.
        </p>
      </article>
    </>
  );
}
