# Doğrulama kaydı

Tarih: 8 Aralık 2026 (Europe/Istanbul). Ortam: Node 26, Next.js 16.5.1; temiz `.env` ile yerel geliştirme. Üretim önerisi Node 24 LTS.

## Lint

`npm run lint`: ESLint / Next.js / TypeScript kuralları. **Geçti; hata ve uyarı yok.**

## Tip kontrolü

`npm run typecheck`: TypeScript strict, emit olmadan. **Geçti.**

## Üretim build’i

`npm run build`: Anahtarlar olmadan Next.js production build. **Geçti (18 sayfa/işleyici ön üretimi ve dinamik rotalar).** Özel paneller dinamik, katalog ve okul rehberi yapılandırmaya göre gerçek veritabanını kullanır. Bağlantı yokken özel iş akışı sahte veriyle taklit edilmez.

## Otomatik veri ve paket testleri

`npm test`: **9/9 geçti.** İçerik:

1. 17 okul, benzersiz altı haneli kurum kodları; Gökkaya için uydurma kod olmaması.
2. Rol ve durum geçişleri: öğrenci onay veremez, öğretmen aşama atlayamaz.
3. JPEG/PNG/WebP içerik imzaları; HTML kılığındaki dosyanın reddedilmesi.
4. Tam gönderim şemasının eksik alan/yanlış tarih/negatif adedi reddetmesi.
5. Kaynak arşivinde gerçek model, metadata, lisans, atıf, yönerge, görev ve rubrik.
6. SCORM ZIP kök manifesti, yerel SCO, karar etkinliği ve LMS API çağrıları.
7. STL’nin her kenarının iki yüzle paylaşılması ve pozitif, 7200 mm³ hacim.
8. Aynı kaynak denetimi: localhost normalizasyonu kabulü ve dış origin reddi.
9. **PGlite PostgreSQL motorunda migration ve gerçek RLS testi:**
   - İki migration ve iki kez seed; okul sayısı değişmez.
   - Ayrı iki okul temsilcisi; A kullanıcısının verdiği B okul kimliği dikkate alınmaz.
   - B kullanıcısı A talebini okuyamaz veya yorumlayamaz.
   - Temsilci kendini yönetici yapamaz; doğrudan görev ekleyemez.
   - Öğrenci atama öncesi talebi göremez; atama sonrası görür.
   - Öğretmen görev ataması, model dosyası rezervasyonu, öğrenci sürümü.
   - Öğrenci açık yayın yapamaz.
   - Güvenlik kontrolü ve okul temsilcisinin pilot geri bildirimi olmadan onay verilemez.
   - Kurum içi yorum temsilciye görünmez.
   - Öğretmen onayı/yayın; anonim kullanıcının yayımlanmış kaynağı görmesi.
   - Teslim set sayısı ve tarihinin kaydı.
   - Beş görsel sınırı; altıncı rezervasyon reddi.
   - Atomik YZ kotası; hızlı tekrarın reddi; anonim kota çağrısının reddi.
   - Üyelik iptalinden sonra özel taleplerin görünmemesi ve yeni talebin reddi.

Bu test Supabase taklidi bir JavaScript yetki kontrolü değildir; gerçek PostgreSQL SQL/RLS motorunda çalışır. Ancak Supabase Auth ve Storage servisleri çalıştırılmamıştır. Teste ait kullanıcılar yalnız bellek içindeki motorun `auth.users` test tablosuna eklenir. Test sonunda motor kapanır; üretim seed’ine sahte kullanıcı veya talep yazılmaz. PGlite harness’ı `pgcrypto` extension satırını kaldırır (UUID fonksiyonu motorun kendisinde vardır), Auth UID fonksiyonunu ve Storage bucket şemasını sağlar; migration’ın diğer SQL’ini değiştirmez.

## HTTP doğrulaması

- `GET /` → **200**.
- `GET /panel/talep` (anahtar yok) → **200**, yapılandırma bilgisi; özel form veya sahte oturum yok.
- `POST /api/assistant`, aynı origin, oturumsuz ve anahtar yok → **401**, “Oturum ve aktif üyelik gerekiyor.”
- Dış origin kontrolü birim testinde reddedilir.

## Tarayıcı doğrulaması

- Ana sayfanın ve özgün kitap/katman logosunun mobil görünümü incelendi.
- Katalog “alan” araması 10 kaynaktan tek eşleşmeye düştü.
- Parçalı Alan Seti kaynak detayında STL/kaynak/SCORM bağlantıları görüldü.
- Yerel ders açıldı; üçgen taşındı, “Alan korunur” kararı seçildi, açıklama ve 24 cm² yanıtı girildi; **100/100** geri bildirimi görüldü.
- 390×844 mobil katalogda `document.scrollWidth = innerWidth = 390`; yatay taşma yok.
- Masaüstü 1440 viewport menüsü ve kaynak navigasyonu kontrol edildi. Özel üye panelleri bağlı Supabase olmadan tarayıcıda çalıştırılmadı.

## Gerçek hizmetlerle henüz doğrulanamayanlar

Aşağıdakiler geliştirilmiş kod yollarıdır; **gerçek uçtan uca test geçmiş sayılmaz**:

- SMTP ile kişisel davetin gelmesi, tek kullanımlık link aktivasyonu ve parola sıfırlama.
- Supabase Auth JWT ile iki gerçek okul hesabı ve cookie yenileme.
- Doğrudan Storage PUT, gerçek dosyanın içerik doğrulaması ve 60 saniyelik signed download.
- Gerçek öğretmen/öğrenci tarayıcı oturumları arasında görev/sürüm/pilot/yayın akışı.
- LLM sağlayıcısının gerçek model yanıtı ve sağlayıcı kotası.
- Moodle SCORM içe aktarma, not defterinde LMS puanı/bitirme doğrulaması ve H5P oynatımı.
- Veducampus’a doğrudan yayın ve CEVHER Teknik Uygunluk Ek 1 teyidi.

## Vercel öncesi kurum testi

Ayrı Supabase **test** projesinde:

1. Migration/seed çalıştırın, SMTP ve token-hash şablonlarını yapılandırın.
2. İlk yönetici davetini gerçek e-postanızla gönderin; bağlantıyı ayrı tarayıcıda açıp kişisel parolayı belirleyin.
3. A ve B okullarını kurumla doğrulayın. Birer temsilci, bir öğrenci ve bir proje öğretmeni davet edin.
4. A temsilcisi eksik taslak kaydetsin, tamamlasın; gerçek PNG/JPEG yüklesin. Bozuk içerik ve 10 MB üzeri dosyayı da deneyin. Göndermeyi tamamlasın.
5. B hesabı A detay URL’sini ve API kimliğini denesin; veri almamalı. Öğrenci atama öncesi aynı talebi görmemeli.
6. Öğretmen inceleyip görev atasın; öğrenci STL/3MF yüklesin ve model sürümü oluştursun.
7. Öğretmen prototip ve pilot aşamasını açsın, güvenlik kontrollerini sürüme kaydetsin. A temsilcisi pilot geri bildirimi girsin.
8. Öğretmen onaylayıp seçili sürümü lisansla yayımlasın. Oturumsuz ziyaretçi modeli indirsin; özel görselleri göremesin.
9. Öğretmen Veducampus kaynak ve SCORM ZIP’lerini hazırlasın. Hazır H5P dosyasını Moodle’da test edip hak teyidiyle eklesin; ayrıca indirme bağlantısını deneyin.
10. Moodle öğrenci görünümünde 100 puanı ve geçme durumunu not defterinde kontrol edin. Kurum testi tarihi, LMS sürümü ve sonucu bu dosyaya ekleyin.
11. Üyeliği iptal edin; mevcut oturumda özel API isteğinin ve YZ erişiminin reddedildiğini doğrulayın.
12. Gerçek LLM anahtarıyla yardım isteyin; özel dosya/görsel gönderilmediğini sağlayıcı isteğinde kontrol edin.

Test kayıtlarını üretime taşımayın. Bu dosyadaki yerel doğrulama, kurumsal kabul ve gerçek hizmet testlerinin yerini almaz.

## 17 Aralık 2026: üyelik bildirimi ve tek onay güncellemesi

- Otomatik testler: **20/20 geçti**. Önceki akışlara ek olarak tek onay, tekrarlanan onay, kesilen hazırlığın yeniden başlaması, Türkçe kullanıcı adı, e-posta içeriği/HTML kaçışı ve SMTP ayar denetimi test edildi.
- Gerçek PostgreSQL motorunda 004 migration; aktif yönetici bildirimi, hesap/onay atomik işlemi, işlem kilidi, süresi geçmiş kilit, gönderim başarısızlığı/yeniden deneme, mevcut yönetici hesabının dönüştürülememesi ve eski genel onay yolunun kapatılması doğrulandı.
- Canlı Supabase’e `membership_notifications_and_single_approval` migration’ı uygulandı. `mail_jobs` RLS açık; anon ve authenticated rollerinin ayrıcalıklı onay fonksiyonunu doğrudan çalıştıramadığı kontrol edildi.
- Üretime sahte başvuru veya kullanıcı eklenmedi; mevcut yönetici hesabı korundu.
- Uygulamanın SMTP değişkenleri yerel ortamda tanımlı olmadığı için gerçek bildirim ve aktivasyon e-postası teslimi henüz doğrulanmadı. Sonraki kabul adımları `docs/UYELIK-AKISI.md` içinde.
