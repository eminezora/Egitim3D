# EĞİTİM3D

Ahmetli Şehit Hakkı Erdoğan Mesleki ve Teknik Anadolu Lisesi için Türkçe, mobil uyumlu materyal talep ve üretim uygulaması. Next.js App Router / TypeScript / Supabase Auth, PostgreSQL ve özel Storage. Dağıtım hedefi Vercel; bu çalışma canlıya yayımlanmaz.

## Yerelde çalıştırma

Node.js 22.12 veya üzeri (Vercel için Node 24 LTS önerilen proje ayarı), npm gerekir.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

http://localhost:3000 adresini açın. Anahtar olmadan ana sayfa, 17 okul içeren rehber, filtreli örnek katalog, STL, kaynak ZIP ve etkileşimli SCORM örneği çalışır. Özel paneller “Supabase henüz yapılandırılmadı” mesajı gösterir; sahte oturum veya tarayıcıda saklanan sahte üretim verisi yoktur.

```sh
npm run packages
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

`npm run packages` özgün, iki kapalı parçalı alan modelini ve ders paketlerini yeniden üretir. Lint, TypeScript ve üretim build’i ayrı kontrollerdir. Test ayrıntıları `docs/DOGRULAMA.md` içindedir.

## Supabase kurulum sırası

1. Yeni Supabase projesi açın. Proje URL’sini ve publishable/legacy anon anahtarını `.env.local` içindeki `NEXT_PUBLIC_SUPABASE_URL` ve `NEXT_PUBLIC_SUPABASE_ANON_KEY` alanlarına yazın. `SUPABASE_SERVICE_ROLE_KEY` yalnızca sunucuya ait service role / secret key olmalıdır. Bu anahtara `NEXT_PUBLIC_` öneki vermeyin.
2. SQL Editor’da sırasıyla `supabase/migrations/001_core.sql` , `002_resource_assets.sql` ve `003_service_role_grants.sql` ve `004_membership_workflow.sql` dosyalarını çalıştırın. 003 dosyası sunucu rolüne gerekli tablo izinlerini açıkça verir ve tekrar çalıştırılabilir. Diğerleri tek seferlik migration’lardır; sıfırdan yeniden kurulum dışında tekrar çalıştırmayın. Supabase CLI kullanıyorsanız migration geçmişini onunla yönetin.
3. `supabase/seed.sql` çalıştırın veya `npm run seed` kullanın. Seed idempotenttir; kurum koduna göre ekler, mevcut okul ve üyelikleri değiştirmez. 17 okul başlangıçta “Teyit bekliyor” durumundadır. Gökkaya adları ayrı teyit listesine yazılır; kurum kodu uydurulmaz.
4. Migration model/H5P için özel `private` (50 MB) ve görseller için özel `private-images` (10 MB) Storage kovalarını oluşturur. Genel erişim ve doğrudan istemci yazma politikası yoktur. İmzalı yükleme bağlantılarını yalnız yetki denetiminden geçen sunucu üretir. Görseller en fazla 5 adet, her biri 10 MB; model/H5P dosyaları 50 MB. Dosyalar doğrudan tarayıcıdan Storage’a PUT edilir. Yükleme sonrası sunucu boyut ve içerik imzasını kontrol eder; doğrulanmamış dosyalar indirilemez veya sürüme bağlanamaz. Görsel ön izlemesi tarayıcıda yereldir.
5. Authentication → URL Configuration: Site URL alanını `NEXT_PUBLIC_SITE_URL` ile aynı yapın. Redirect allow list’e `http://localhost:3000/auth/callback` ve üretim alan adınızın `/auth/callback` adresini ekleyin. Production ve preview adreslerini karıştırmayın.
6. Authentication → Providers → Email: e-posta doğrulamayı açın, genel kullanıcı kaydını kapatın. Hesaplar yalnız yönetici davetiyle açılır. Parola alt sınırını 12 karakter yapın. Production için özel SMTP göndericisi, doğrulanmış alan adı, SPF/DKIM ve makul Auth rate limit’lerini yapılandırın.
7. E-posta şablonlarını aşağıdaki gibi düzenleyin. Davet ve kurtarma bağlantısını test e-posta kutunuzla doğrulayın.
8. İlk yönetici davetini aşağıdaki komutla bir kez gönderin. Ardından yönetici okulları ve temsil yetkilerini doğrulayabilir; kullanıcı adı, okul ve rol seçerek kişisel davet gönderebilir.

### Aktivasyon ve kurtarma e-postaları

Davet şablonunda tek kullanımlık token hash bağlantısı kullanın:

```html
<a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=invite&next=/aktivasyon"
  >Hesabımı etkinleştir</a
>
```

Parola kurtarma şablonunda:

```html
<a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=/aktivasyon"
  >Parolamı belirle</a
>
```

Bu şablonlar e-postanın başka bir tarayıcıda açılmasını destekler; PKCE code callback de desteklenir. Supabase’in link süresini kurum politikasına göre belirleyin. Yenilenen davet, var olan aktif üyeye tek kullanımlık kurtarma bağlantısı gönderir. Üyelik iptal edilince sunucu ve RLS aktif profil kontrolüyle sonraki özel işlemleri reddeder; önceden üretilen 60 saniyelik indirme URL’si kalan süresince geçerlidir. Yükleme URL’lerinin Supabase geçerlilik süresi iki saattir; iptal sonrasında eski URL ile yüklenen dosya doğrulama/yayın yetkisi vermez.

### İlk yönetici

`.env.local` içine yalnız kurulum süresince aşağıdaki alanları ekleyin; gerçek bilgileri siz girin:

```dotenv
ADMIN_EMAIL=kurumsal-adresiniz
ADMIN_USERNAME=kisisel.kullanici.adiniz
ADMIN_NAME=Adınız Soyadınız
```

```sh
npm run admin:init
```

Komut davet e-postası gönderir; parola üretmez. Aktif yönetici zaten varsa çalışmayı reddeder. İşlemden sonra ADMIN alanlarını ortamdan kaldırabilirsiniz. Davet alan kişi bağlantıdan kendi parolasını belirler.

## Başvuru bildirimi ve tek onayla üyelik

Yeni başvuru aktif yöneticilere e-posta ve panel bildirimi oluşturur. Yönetici **Onayla ve aktivasyon daveti gönder** ile tek işlem yapar; okul temsilcisi hesabı ve kişisel kullanıcı adı otomatik hazırlanır, öğretmen kendi parolasını tek kullanımlık bağlantıdan belirler. Başvuruda parola istenmez.

Bu özellik için **004_membership_workflow.sql** ve uygulamanın **SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS / SMTP_FROM_EMAIL** ayarları gerekir. Supabase panelindeki SMTP bilgileri uygulamadan okunamaz; aynı gönderici bilgilerinin Vercel ortamına eklenmesi gerekir. Yeni akışın ayrıntılı kurulum ve hata/yeniden deneme açıklaması: [Üyelik akışı](docs/UYELIK-AKISI.md).

Kurulum sırasında mevcut üyeler ve başvurular korunur; migration eksikse yönetim ekranı kurulum mesajı gösterir ve kamuya açık başvurular alınmaya devam eder. SMTP yokken e-posta gönderildiği iddia edilmez.

## İşlevler ve yetkiler

- Ziyaretçi: açık katalog, kademe/ders/öğrenme çıktısı/anahtar kelime araması, yayımlanan dosyaların indirilmesi.
- Okul temsilcisi: yalnız kendi okuluna talep/taslak, referans görseli, yorum ve pilot geri bildirimi.
- Öğrenci: yalnız atanmış talepleri ve kurum içi tasarım yorumlarını görür, model yükler ve sürüm oluşturur. Değerlendirme, teslim veya yayın onayı veremez.
- Proje öğretmeni: tasarım görevi, sürüm güvenlik kontrolü, durum geçişleri, yayın ve paket hazırlama.
- Yönetici: okul/başvuru doğrulaması, alternatif adlar, kişisel davet/yenileme, rol/okul değişikliği, üyelik iptali ve işlem geçmişi.

İş kimliği istemciden alınmaz. Temsilcinin okul kimliği aktif profilinden türetilir. İş mutasyonları oturumlu PostgreSQL RPC içinde yetki ve geçiş kontrolleriyle tek transaction’da kaydedilir. RLS tüm özel tablolarda açıktır. Doğrudan tablo yazma politikası yoktur. İç yorumlar temsilciden gizlenir. Referans görselleri açık kataloğa aktarılmaz; yalnız seçilmiş ve hakları teyit edilmiş model/H5P ekleri yayımlanır.

Talep akışı: Taslak → Gönderildi → İncelemede → Tasarım ekibine atandı → Model hazırlanıyor → Prototip hazır → Sınıfta deneniyor → Revizyonda / Onaylandı → Teslime hazır → Teslim edildi. Görev ataması olmadan ekibe geçiş, model sürümü olmadan prototip, güvenlik ve pilot kaydı olmadan onay, adet/tarih olmadan teslim engellenir. Açık yayında seçilen sürüm için ayrı kontrol ve lisans teyidi gerekir. Bildirimler panel içinde kayıtlıdır.

Yükleme başarısız olduğunda “Tekrar dene” veya “Kaldır” kullanılabilir. Yarım kalmış dosya rezervasyonu beş görsel sınırını tüketir; kaydı panelden kaldırın. Model sürümlerine bağlanan dosyalar silinemez. STL/CAD/3MF dosyaları ayrı yüklenebilir ve açık yayında ekler seçilebilir. Sürüm değişiklik notunda ilişkili CAD/3MF dosyalarını belirtin.

## Açık katalog, SCORM ve H5P

Özgün örnek: **6. sınıf Matematik – Parçalı Alan Seti**. `public/resources/parcali-alan/` altında gerçek STL, metadata, öğretmen yönergesi, öğrenci görevi, rubrik, lisans ve atıf içeren `kaynak.zip`; ayrı `scorm.zip` ve yerelde açılabilen `ders.html` vardır. CC BY 4.0. Bu dijital örnek fiziksel pilot veya teslim kaydı değildir.

SCORM 1.2 paketi kökte `imsmanifest.xml` taşır. Tek SCO içinde görsel dönüşüm, karar etkinliği, açıklama ve puanlanan soru bulunur; LMSInitialize, LMSSetValue, LMSCommit ve LMSFinish çağrılarını yapar. LMS yoksa ders yerelde açılır. Açıklama metni dış hizmete gönderilmez. Şema konumları standart SCORM namespace’lerini kullanır; Moodle XML şema doğrulaması ve LMS içe aktarma sonucu henüz teyit edilmemiştir.

Moodle: derste düzenlemeyi açın → Etkinlik/kaynak ekle → SCORM paketi → ZIP’i **açmadan** yükleyin → azami puan 100, en yüksek puan → öğrenciyle tamamlayın → not defterinde puan ve geçme durumunu kontrol edin. Başarısız yanıt sonrası yeniden deneme mümkündür.

Öğretmen/yönetici, yayımlanmış gerçek kaynak sayfasından “Kaynak arşivi” veya “SCORM paketi” ile sunucuda ZIP hazırlayabilir. Kaynak arşivi seçilen ek CAD/3MF/H5P dosyalarını da içerir; toplam sınır 100 MB. Kaynağa özgü yönerge, görev ve rubrik ders içeriğine aktarılır; genel karar ve değerlendirme öğretmen kontrolü/pilot süreci üzerine kuruludur. Matematik örneği ayrıca alan korunumu etkileşimi içerir.

H5P: hazır `.h5p` dosyasını öğretmen/yönetici talep detayına yükler. Sunucu arşiv yapısını, `h5p.json`, `content/content.json` ve ana kitaplık bağımlılığını kontrol eder. Öğretmen **Moodle’da çalıştığını ve lisansını** teyit ederek açık yayın ekleri arasından seçer. Böylece ayrıca indirilebilir ve kaynak arşivine dahil edilir. Uygulama H5P üreticisi veya H5P oynatıcısı değildir. Henüz dışarıdan temin edilmiş/çalışması teyit edilmiş H5P örneği eklenmemiştir.

Yetkili Veducampus/Moodle hesabı sağlanmadığı için doğrudan platform yayını veya gerçek LMS doğrulaması yapılmadı. CEVHER rehberi PDF’si erişilemedi; Teknik Uygunluk Ek 1’e tam uyum kurumca teyit edilmelidir. Bu bir destek onayı değildir.

## Yapay zekâ yardımcısı

`LLM_BASE_URL` (OpenAI uyumlu Chat Completions taban URL’si), `LLM_MODEL`, `LLM_API_KEY`, `LLM_DAILY_LIMIT` sunucu ortam değişkenleridir. Varsayılan günlük sınır 20 istek/aktif üye; beş saniyede en fazla bir istek ve veritabanında atomik kota. API anahtarı ve model yoksa “Yardımcı henüz yapılandırılmadı” görünür; diğer modüller çalışır.

API oturumu ve aktif üyeliği doğrular. Yalnız kullanıcı mesajı ile açık katalog başlık/çıktı/link bilgileri sağlayıcıya gider. Özel dosya, görsel ve öğrenci verisi otomatik eklenmez. Araç/işlem çağrısı yoktur; yardımcı onay/yayın/teslim değiştiremez. Günlük kotada sağlayıcı hatasına uğrayan girişimler de sayılır. Yanıt düz metin olarak gösterilir.

## Vercel’e yayın

1. Bu klasörü kendi Git reponuza aktarın; `.env.local` veya service role anahtarını commit etmeyin.
2. Vercel → Add New Project → Next.js. Node 24, install `npm ci`, build `npm run build`, output varsayılan.
3. Production ortamına `.env.example` değişkenlerinin gerçek değerlerini ekleyin. `NEXT_PUBLIC_SITE_URL=https://alan-adiniz` olmalı. LLM değişkenleri isteğe bağlıdır.
4. Supabase migration/seed ve SMTP/URL ayarlarını tamamlayın. Vercel preview alanı için ayrı Supabase test projesi kullanın.
5. İlk yönetici aktivasyonu, iki farklı okul, gerçek görsel yükleme ve öğrenci görevi testlerini `docs/DOGRULAMA.md` üzerinden yapın. Üretim veritabanına test talepleri veya sahte üyeler seed etmeyin.
6. Supabase yedekleme, kurum veri saklama süresi ve SMTP gönderim limitlerini kendi kurumunuz için belirleyin. Vercel’de yayınlama işlemini başvuru sahibi yapacaktır.

## Marka ve kaynaklar

Düzenlenebilir SVG kaynaklar ve web varlıkları `public/brand/` altında: yatay logo, açık kitap + 3B katman simgesi, tek renk sürüm ve favicon. Tasarım lacivert/turkuaz/açık zemin kullanır. Web fontları yüklenmezse sistem Arial’a düşer.

Okul listesinin kaynağı kullanıcının verdiği 17 kurumdur; kaynak bağlantıları `src/lib/schools.json`, `supabase/seed.sql` ve Hakkında sayfasındadır. MEB ve Ahmetli MEM sayfalarına erişildi; bu, tek tek tüm kurumların güncel durumunun doğrulandığı anlamına gelmez. Gökkaya kayıtlarında kod üretilmedi.
