# Talep sahibine durum bildirimleri

`Taslak → Gönderildi` geçişinde talep sahibinin paneline **Talebiniz alındı**, `Gönderildi → İncelemede` geçişinde **Talebiniz incelemeye alındı** bildirimi eklenir. Takip numarası ve özel talep bağlantısı bulunur. E-posta alıcısı tarayıcıdan alınmaz; `requests.created_by` ile bağlı aktif üyenin e-postasından belirlenir.

Panel bildirimi ve kalıcı e-posta işi durum değişimiyle aynı veritabanı işlemi içinde oluşur. Talep, olay ve alıcı kimliği birleşimi tekildir. Yeni olaylarda önceki genel durum bildirimi aynı talep sahibine ayrıca eklenmez. Geçişin başarısız olması veya taslak kaydı bildirim üretmez.

Mevcut üyelik e-posta kuyruğu talep olaylarını da destekler. SMTP gönderimi yanıt sonrası başlatılır. Satır kilitleri ve 5 dakikalık işlem kiraları eşzamanlı işleyicilerin aynı işi almasını engeller; başarısızlıklar artan bekleme ile en fazla 8 kez denenebilir. Panel ziyaretleri ve korumalı `/api/mail/process` uç noktası bekleyen işleri işler. Dış zamanlayıcı yoksa tekrar denemeler panel kullanımıyla ilerler. SMTP kabulünden sonra işaretleme öncesinde süreç kesilirse e-posta sağlayıcısında tam bir kez teslim garantisi yoktur.

E-posta gönderimi başarısız olsa da talep gönderilmiş ve panel bildirimi kaydedilmiş kalır. İşleyici, talep sahibinin aktifliğini, alıcı adresini ve temsilcinin okul eşleşmesini yeniden doğrular. Kayıtlara SMTP anahtarı veya özel oturum bağlantısı yazılmaz.

Migration, daha önce gönderilmiş taleplere de uygun iki bildirimi birer kez ekler; talep durumu değiştirilmez. Başlığı `deneem` olan E3D-000001 bu kapsamdadır.

Doğrulama: 27 test, lint, TypeScript ve üretim derlemesi geçti. Yeni PostgreSQL testi taslakta bildirim olmamasını, kendi talebini gönderen temsilcinin bildirim almasını, yönetici incelemesinde tek ek bildirim oluşmasını, tekrarların tekilleştirilmesini ve e-posta kuyruğunun üye/anon erişimine kapalı olmasını kontrol eder.
