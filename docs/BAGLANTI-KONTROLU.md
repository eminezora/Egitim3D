# Bağlantı ve içerik kontrolü — 18 Aralık 2026

Canlı sitede ana sayfa, hakkında, okul rehberi, katalog, 10 katalog ayrıntısı ve giriş dahil 15 sayfa HTTP GET ile kontrol edildi; hepsi 200 döndürdü. HTML içinde boş href, yalnız # olan hedef veya javascript bağlantısı bulunmadı. Dahili `nasil-calisir` ve `paketler` hedefleri kodda mevcut. STL, kaynak ZIP, SCORM ZIP ve ders HTML bağlantıları HTTP 200 döndürdü. Oturumsuz talep bağlantısı giriş sayfasına yönlendi; bu beklenen davranıştır.

Mevcut MEB rehberi, Ahmetli İlçe MEM, okul tanıtım sayfası, Öğretmenler Odası rehberi ve CEVHER 2026 PDF adresleri sistem curl istemcisinde HTTPS doğrulamasıyla HTTP 200 döndürdü. Arama aracı bazılarını açamadığı için bunlar yanlışlıkla kırık kabul edilmedi. Hakkında sayfasındaki eski “erişilemedi” notu kaldırıldı. Güncel resmî CEVHER program sayfası da eklendi; projenin hibe aldığı ileri sürülmedi.

Resmî okul sitelerinde kurum adı doğrulanan beş okulun bağlantıları, genel rehber yerine doğrudan okula yönlendirildi. Kaynak zaten MEB okul sitesi ise yönetici kaydı önceliklidir. Diğer okullarda hedefin genel rehber olduğu “MEB okul rehberi” etiketiyle açıkça belirtilir; adres tahmin edilmez ve okul temsil yetkisi doğrulanmış sayılmaz.

Resmî kaynaklar:

- https://ahmetlianaokulu.meb.k12.tr/
- https://ahmetliaihlisesi.meb.k12.tr/
- https://ahmetliimamhatip.meb.k12.tr/
- https://ahmetlimeslekiveteknikanadolu.meb.k12.tr/
- https://ahmetlimeslekiveteknikanadolu.meb.k12.tr/tema/iletisim.php
- https://ahmetlialtieylulortaokulu.meb.k12.tr/
- https://www.coskunozegitimvakfi.org/tr/burs-ve-destek-programlari/cevher-hibe-programi

Dokuz dosyasız katalog fikrinin genel yer tutucu metinleri özgün etkinlik taslaklarıyla tamamlandı. İçerikler resmî müfredat kazanımı veya fiziksel ürün güvenlik onayı olarak sunulmaz; hedef yaş ve sınıf uygunluğunu öğretmen kontrol eder. Olmayan model dosyası veya Moodle/Veducampus yayın bağlantısı üretilmedi. Her fikirden üyelik oturumunu dikkate alan talep akışına geçilebilir; materyal başlığı, kademe, sınıf, ders ve öğrenme hedefi forma aktarılır. Oturumsuz kullanıcı giriş yaptıktan sonra aynı materyalle devam eder. Yönlendirme hedefi yalnız katalogdaki bilinen materyallerden oluşturulur.

Masaüstü ve mobil menü bağlantıları eşitlendi. Alt menüde gizlilik/kullanım ve resmî okul iletişimi ilgili sayfa bölümlerine bağlandı.
