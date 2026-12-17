# Üyelik başvurusu: yönetici bildirimi ve tek onay

Öğretmen başvuruda parola belirlemez. Başvuru kaydedildiğinde aktif yöneticilere e-posta bildirimi ve panel bildirimi hazırlanır. Yönetici, başvurunun kendi kartındaki **Onayla ve aktivasyon daveti gönder** düğmesiyle tek işlem yapar. Sistem sadece okul temsilcisi rolünde hesap açar, kişisel kullanıcı adını otomatik üretir, onay ve daveti kaydeder, ardından öğretmenin e-postasına tek kullanımlık parola belirleme bağlantısını gönderir. Öğretmen bundan sonra kendi parolasını belirler ve giriş yapar.

E-postadaki yönetici bağlantısı korumalı yönetim panelini açar; e-postaya tıklamak başvuruyu otomatik onaylamaz. Alıcı, rol, okul ve hesap kimliği sunucuda doğrulanır; tarayıcıdan gönderilen rol veya kullanıcı kimliği kullanılmaz.

## Bir defalık canlı kurulum

1. Supabase SQL Editor’da **yalnız** `supabase/migrations/004_membership_workflow.sql` dosyasını çalıştırın. Önceki migration’lar zaten kurulu olmalıdır. Bu dosya transaction içindedir; bir hata olursa kısmi şema bırakmaz. Başarılı çalıştırmadan sonra tekrar çalıştırmayın.
2. Vercel → proje → Settings → Environment Variables → Production ortamına aşağıdaki SMTP değişkenlerini ekleyin. Yerel geliştirme için aynılarını `.env.local` içine yazın.
3. `NEXT_PUBLIC_SITE_URL=https://egitim3d.vercel.app` olmalıdır. Supabase Auth Site URL ve izin verilen `/auth/callback?next=/aktivasyon` yönlendirmesi de canlı adresle uyumlu olmalıdır.
4. Değişkenleri kaydettikten sonra Vercel’de yeniden deploy edin.

| Değişken          | Gmail örneği                                          | Vercel türü |
| ----------------- | ----------------------------------------------------- | ----------- |
| `SMTP_HOST`       | `smtp.gmail.com`                                      | Config      |
| `SMTP_PORT`       | `465`                                                 | Config      |
| `SMTP_USER`       | Gönderici olarak kullanacağınız tam Gmail adresi      | Secret      |
| `SMTP_PASS`       | O Gmail hesabında oluşturulan Google uygulama şifresi | Secret      |
| `SMTP_FROM_EMAIL` | `SMTP_USER` ile aynı e-posta                          | Config      |
| `SMTP_FROM_NAME`  | `EĞİTİM3D`                                            | Config      |

Gmail’in normal parolasını kullanmayın; uygulama şifresini sohbete, kaynak koda veya GitHub’a yazmayın. `SMTP_FROM_EMAIL` boşsa `SMTP_USER` kullanılır. Başka bir SMTP sağlayıcısında gerçek kullanıcı ve gönderici adresi sağlayıcınızdan alınır; port 587 için STARTTLS zorunludur, port 465 için baştan TLS kullanılır. Sertifika kontrolü kapatılmaz.

**Supabase panelindeki SMTP ayarları uygulamaya otomatik aktarılmaz.** Yeni başvuru bildirimleri ve bu akışın öğretmen davetleri uygulamanın SMTP bağlantısıyla gönderilir. Mevcut parola sıfırlama ve manuel proje üyesi davetleri Supabase Auth e-postalarını kullanmaya devam eder. Dolayısıyla Supabase SMTP ayarını da koruyun.

Bu akış, Supabase Auth `generateLink` ile tek kullanımlık doğrulama bağlantısı üretir ve uygulamanın SMTP sunucusuyla gönderir. Bu, Supabase’in varsayılan gönderim hizmetinin saatlik kotasını kullanmaz; SMTP sağlayıcınızın limitleri yine geçerlidir. Token veya aktivasyon bağlantısının tamamı veritabanındaki posta kuyruğuna, işlem geçmişine veya hata kayıtlarına yazılmaz.

## Panelde ne görünür?

- Yeni başvuru: İncelenmeyi bekliyor; yönetici e-postası kuyrukta/gönderildi/gönderilemedi.
- Onay: Kimlik, e-posta ve temsil yetkisi teyit kutusu; tek onay düğmesi. Okul henüz doğrulanmadıysa resmî kaynak aynı formda girilir.
- Yeni okul: Önce yönetici doğrulanmış okul kaydını oluşturur; başvuru kartında bu okul seçilir. Var olan okulun başvurusu başka okula taşınamaz.
- Onay sonrası: Hesap hazır, aktivasyon daveti gönderim kuyruğunda veya gönderildi.
- E-posta hatası: Başvuru ve onay korunur; hata panelde görünür. Hesap tekrar oluşturulmaz.
- SMTP yok: Başvurular yine alınır; yanlış bir “e-posta gönderildi” mesajı verilmez. SMTP kurulmadan onay düğmesi hesap hazırlığını başlatmaz.
- Aynı e-posta başka bir hesaba bağlıysa mevcut rol ve okul değiştirilmez. Yönetici ayrı doğru e-postayı teyit etmelidir.

## Kuyruk, tekrar deneme ve zamanlayıcı

Başvuru alındığında ve onay verildiğinde Next.js `after()` ile gönderim başlatılır; HTTP yanıtının kapanması gönderim işini iptal etmez. İşler PostgreSQL kuyruğunda kalıcıdır. Bir işlem en fazla iki e-postayı işler. Gönderim hatalarında artan bekleme ve en fazla sekiz deneme vardır. Bir sonraki uygun başvuru/onay isteği veya yönetim sayfası açılışı bekleyen kuyruğu işler. Panelde hatalı gönderim için **Gönderilemeyen e-postayı yeniden dene** seçeneği de vardır; bu ikinci bir üyelik onayı değildir.

**Trafik yokken arka planda kendiliğinden sürekli çalışan bir işçi yoktur.** Kesintiden sonra kullanıcı trafiğini beklemeden teslimat isteniyorsa kurumun zamanlayıcısını aşağıdaki POST uç noktasına bağlayın:

```text
POST https://egitim3d.vercel.app/api/mail/process
Authorization: Bearer <MAIL_JOB_SECRET>
```

`MAIL_JOB_SECRET` sunucuda tanımlanmış uzun rastgele bir Secret olmalıdır; URL’ye koymayın. Uç nokta gövde veya alıcı bilgisi kabul etmez; yalnız kayıtlı kuyruğu işler. Zamanlayıcı aralığı trafik ve sağlayıcı limitlerine göre seçilmelidir. Varsayılan kurulum ücretli bir zamanlayıcı oluşturmaz veya abonelik açmaz.

SMTP sunucusunun kabul yanıtından hemen sonra süreç kesilirse yeniden denemede aynı e-posta bir kez daha gelebilir. Veritabanındaki kilitler çift hesap ve normal çift tıklamada çift davet kaydını önler; SMTP teslimatına “tam olarak bir kez” garantisi verilmez. E-posta sunucusunun kabulü, kişinin gelen kutusuna kesin teslim garantisi değildir.

## Doğrulama

- Gerçek PostgreSQL motorunda dört migration birlikte çalıştırılır.
- Başvurudan önce öğretmen profili yoktur; onay sonrası yalnız bağlı okulun temsilcisi profili vardır.
- Sadece aktif yöneticilere bildirim hazırlanır; anonim/temsilci gönderim ve onay RPC’lerini çağıramaz.
- Aynı başvurunun eşzamanlı onayı engellenir, eski işlem kilidi geçersiz olur.
- Mevcut yönetici hesabı okul temsilcisine dönüştürülemez.
- Tekrar onayda yeni hesap, yeni davet kaydı veya yeni aktivasyon kuyruğu oluşmaz.
- Gönderim başarısızlığında onay ve hesap korunur; yeniden deneme kaydı gönderildi durumuna geçebilir.
- E-posta metinleri HTML enjeksiyonuna karşı kaçışlıdır; kullanıcı adı ve okul doğru alıcıyla eşleştirilir.

Gerçek SMTP şifresi bu çalışma ortamına verilmediğinden gerçek e-posta teslimi test edilmemiştir. Canlı kabul testi için gerçek öğretmen başvurusu, yöneticinin bildirim e-postası, tek onay, öğretmenin aktivasyon e-postası, parola belirleme ve yalnız kendi okuluna erişim sırasıyla kontrol edilmelidir. Üretim veritabanına sahte test başvurusu eklenmemiştir.
