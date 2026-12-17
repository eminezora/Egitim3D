# Talep gönderimi ve YZ alan önerileri

Taslak kaydı kullanıcıyı doğrudan talep detayına açar. Taslak formunda hem **Taslak olarak kaydet** hem **İncelemeye gönder** bulunur. Gönderim, mevcut `perform_action` yetki/okul kontrolleri üzerinden önce kaydeder, ardından `Gönderildi` durumuna geçirir. Gönderim başarısızsa kaydedilen taslak korunur. Eksik alanlar adlarıyla gösterilir. Görsel zorunlu değildir. Taslak detayındaki üst açıklama düzenleme/gönderim formuna bağlanır.

YZ yalnız öğretmenin açıkça yazdığı kısa açıklamayı alır. Başlık, kademe, yaş/sınıf, ders, öğrenme hedefi, olası zorlanma ve etkinlik için öneri hazırlar. Önizleme öğretmen tarafından onaylandığında yalnız boş alanlar doldurulur. Mevcut yazılar değiştirilmez. Tarih, adet, ölçü, okul/üyelik, erişilebilirlik ve talep durumu YZ çıktısından alınmaz. YZ resmî kazanım kodu veya güvenlik onayı vermez. Talepleri otomatik kaydetmez/göndermez.

## Evren ile Vercel kurulumu

Production ortamına ekleyin:

| Değişken          | Değer                                 | Tür    |
| ----------------- | ------------------------------------- | ------ |
| `LLM_BASE_URL`    | `https://evren-llmapi.ssyz.org.tr/v1` | Config |
| `LLM_MODEL`       | `gemma-4-31b`                         | Config |
| `LLM_API_KEY`     | Hesap sahibinin Evren LLM anahtarı    | Secret |
| `LLM_DAILY_LIMIT` | `20`                                  | Config |

Ardından yeniden deploy edin. `LLM_API_KEY` adının başına `NEXT_PUBLIC_` eklemeyin. Anahtarı GitHub veya sohbette paylaşmayın. Anahtarın `gemma-4-31b` modeline erişimi olmalıdır. Evren anahtarı yanlış OpenAI adresine gönderilmeden önce yapılandırma hatası döndürülür.

[Evren Modeller ve API belgesi](https://evren.ssyz.org.tr/llm/models) 17 Aralık 2026 tarihinde tarayıcıda kontrol edildi. Evren OpenAI uyumlu sohbet, Bearer kimlik doğrulama, JSON çıktı ve `max_tokens` destekliyor. Çıktı/düşünme bütçesi 4096 ile sınırlandı. API çağrısı 45 saniyede zaman aşımına uğrar. Sağlayıcı yoğunluğu veya kullanım sınırı formu değiştirmez.

Evren `terms_not_accepted` döndürürse kullanım şartlarını hesap sahibi Evren Test Alanı'nda inceleyip kabul etmelidir. Uygulama şartları otomatik kabul etmez. Kredi ve model izinleri hesap sahibine aittir; günlük uygulama limiti ayrıca aktif üye bazında uygulanır.

## Kontroller

- Lint, TypeScript ve üretim derlemesi.
- Öneri şeması, yetkisiz alanların ayıklanması, uzunluk/kademe sınırları, öğretmen yazısının korunması ve sağlayıcı eşleşmesi otomatik testleri.
- Oturumlu yerel tarayıcıda iki düğme, eksik alan bildirimi ve eksik YZ yapılandırması yanıtı kontrol edildi; üretime test talebi eklenmedi.
- Gerçek Evren yanıtı ancak Vercel anahtarı eklendikten sonra doğrulanabilir.
