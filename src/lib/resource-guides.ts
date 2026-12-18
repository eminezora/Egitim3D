export type ResourceGuide = {
  activity: string;
  teacher: string;
  task: string;
  assessment: string;
  design: string;
};
/** Original activity drafts for material ideas; these are not approved production specifications. */
export const resourceGuides: Record<string, ResourceGuide> = {
  'gunes-dunya-ay': {
    activity:
      'Bir ışık kaynağını Güneş olarak kullanın. Dünya modelini kendi ekseninde döndürüp aydınlık ve karanlık tarafı gözlemleyin; ardından Dünya ile Ayın hareketlerini ayrı ayrı gösterin.',
    teacher:
      'Önce dönme ile dolanmayı ayırın. Modelde cisimlerin büyüklükleri ve aralarındaki uzaklıkların gerçek ölçeği yansıtmadığını açıklayın. Doğrudan Güneşe bakma etkinliği yaptırmayın.',
    task: 'Dünya kendi ekseninde dönerken bir noktanın aydınlıkta ve karanlıkta kalmasını göster. Ayın Dünya çevresindeki hareketini anlat.',
    assessment:
      'Dönme ve dolanmayı ayırma, gündüz/geceyi model üzerinde açıklama ve modelin ölçek sınırlamasını belirtme gözlenir. Her ölçüt: destekle yapıyor / bağımsız yapıyor.',
    design:
      'Dönen parçaların bağlantılarını, hareket açıklığını ve dengeli tabanı tasarım ekibiyle belirleyin. Işık için ısınmayan bir kaynak seçin; hareketli düzeneklerde sıkışma noktalarını kontrol edin.',
  },
  'hece-seti': {
    activity:
      'Öğretmenin seçtiği ve sınıfta öğrenilmiş sesleri içeren hece parçalarını yan yana getirerek anlamlı kelimeler oluşturun. Kurulan kelimeyi okuyup hecelerine ayırın.',
    teacher:
      'Sınıfın ses öğretim sırasına uygun heceler seçin. Yazıyı okunaklı ve yüksek kontrastlı hazırlayın; renk tek başına doğru cevabı göstermesin. Aynı parçalarla farklı kelimeleri karşılaştırın.',
    task: 'Verilen hecelerden bir kelime kur, oku ve hecelerini söyle. Bir heceyi değiştirince yeni bir kelime oluşup oluşmadığını dene.',
    assessment:
      'Heceleri tanıma, anlamlı kelime oluşturma ve kelimeyi sesli okuma ayrı ayrı gözlenir. Öğrencinin okuma hızından önce doğru birleştirme becerisine odaklanılır.',
    design:
      'Parça boyutu, kabartma yazı gereksinimi ve tutma kolaylığını öğretmenle belirleyin. Kopabilen küçük ek parçalar ve mıknatıs yerine güvenli, büyük birleştirme yüzeyleri değerlendirin.',
  },
  oruntu: {
    activity:
      'İki renk ya da iki biçimle AB örüntüsü kurun. Çocuklardan sırayı sürdürmesini ve eksik parçayı bulmasını isteyin; hazır olanlarla AAB veya ABB dizilerine geçin.',
    teacher:
      'Önce tek değişken kullanın. Renk ayrımı güç olan çocuklar için aynı ilişkiyi biçim veya doku ile de gösterin. Örüntünün tekrar eden birimini birlikte adlandırın.',
    task: 'Dizide tekrar eden grubu göster. Sıradaki iki parçayı yerleştir ve neden onları seçtiğini anlat.',
    assessment:
      'Tekrar birimini fark etme, diziyi sürdürme ve kendi örüntüsünü kurma becerileri gözlenir. Bir yanlış seçimde çocuğun düşünme yolunu açıklamasına fırsat verilir.',
    design:
      'Büyük, kavranabilir ve yutulma riski taşımayan parçalar planlayın. Boyut ve yüzey dayanıklılığını öğretmen kontrolünde belirleyin; renklerin yanında ayırt edilebilir biçimler kullanın.',
  },
  kroki: {
    activity:
      'Okulun sınıf, kapı, bahçe ve koridor gibi ortak alanlarını basit sembollerle bir zemin üzerinde gösterin. Bir başlangıç noktasından hedefe giden yolu tarif edin.',
    teacher:
      'Gerçek öğrenci ev adreslerini kullanmayın. Kuş bakışı görünüş ile karşıdan görünüşü örneklerle ayırın. Krokinin ölçeksiz olabileceğini, sembollerin ise bir açıklama anahtarı gerektirdiğini anlatın.',
    task: 'Okulun seçilen ortak alanları için bir kroki kur. Sembollerinin anlamını yaz veya söyle; arkadaşının tarif ettiği yolu krokide göster.',
    assessment:
      'Nesnelerin göreli yerini gösterme, sembol anahtarı kullanma ve anlaşılır yol tarifi yapma değerlendirilir. Kroki ile fotoğrafın farkı sorulur.',
    design:
      'Yüzeyi düz, sembolleri kolay kavranır bir taban planlayın. Görme gereksinimleri için kabartma sınır ve yüksek kontrast değerlendirin. Öğrenciye ait kişisel konum bilgisi eklemeyin.',
  },
  doku: {
    activity:
      'İki veya üç farklı yüzeyi dokunarak karşılaştırın. Çocuklar benzer dokuları eşleştirip pürüzlü, düz, çizgili gibi yüzey özelliklerini kendi sözcükleriyle anlatsın.',
    teacher:
      'Dokunmaya katılımı gönüllü tutun. Yüzeyi önce kendiniz kontrol edin; tahriş edici veya keskin dokular kullanmayın. Etkinliği gözleri kapatma zorunluluğu olmadan da yapın.',
    task: 'İki yüzeyi karşılaştır. Birbirine benzeyenleri eşleştir; farkı dokunarak veya bakarak anlat.',
    assessment:
      'Benzerlik ve farklılık belirtme, seçtiği özelliği açıklama ve eşleştirme süreci gözlenir. Duyusal tercih veya kaçınma bir tanı olarak yorumlanmaz.',
    design:
      'Plakaları temizlenebilir, dayanıklı ve keskin kenarsız tasarlayın. Doku derinliği ile parça büyüklüğünü yaş grubuna göre öğretmen belirlemelidir; yüzeylerin temizliğini kontrol edin.',
  },
  arazi: {
    activity:
      'Aynı araziyi gösteren düz çizim ile katmanlı modeli karşılaştırın. Yüksek ve alçak bölgeleri bulun; renk anahtarını kullanarak vadileri ve sırtları tarif edin.',
    teacher:
      'Katman aralıklarının neyi temsil ettiğini açıklayın. Dikey yüksekliğin yatay uzaklığa göre abartılmış olabileceğini belirtin. Öğrencilerin modele bakarak yön ve yükseklik ilişkisi kurmasını sağlayın.',
    task: 'Modelde iki nokta seçip hangisinin daha yüksek olduğunu gerekçelendir. Yükselti farkını katmanlardan yararlanarak anlat.',
    assessment:
      'Yükseltiyi karşılaştırma, harita anahtarını kullanma ve düz gösterimle üç boyutlu modeli ilişkilendirme değerlendirilir.',
    design:
      'Örnek bir arazi veya açık lisanslı yükseklik verisi kullanın. Veri kaynağı ve ölçek tasarım dosyasında belirtilmelidir. Katman kenarlarını keskin bırakmayın ve parçaların sabitliğini kontrol edin.',
  },
  vektor: {
    activity:
      'Düz bir zemin üzerindeki okları uç uca ekleyin. Başlangıç ve bitiş arasına bileşke oku yerleştirin; aynı vektörleri farklı sırayla ekleyip sonucu karşılaştırın.',
    teacher:
      'Önce aynı doğrultudaki, sonra farklı doğrultudaki vektörlerle çalışın. Ok uzunluğu için ortak bir birim belirleyin. Vektörün yönü ve büyüklüğünü ayrı ayrı tartıştırın.',
    task: 'İki vektörü uç uca ekleyerek bileşkeyi göster. Ekleme sırası değişince sonucun değişip değişmediğini çizimle açıkla.',
    assessment:
      'Başlangıç/uç ayrımı, ortak ölçek kullanımı ve bileşkeyi doğru konumlandırma ölçütleri değerlendirilir. Yalnız okların uzunluklarını toplamakla yetinilmez.',
    design:
      'Uçları sivri olmayan oklar ve kaymayan bir çalışma zemini planlayın. Ölçek birimi okunaklı olmalı; sabitleme yöntemi sınıf koşullarına göre seçilmelidir.',
  },
  molekul: {
    activity:
      'Öğretmenin seçtiği basit molekülleri atom ve bağ parçalarıyla kurun. Atom türünü, sayısını ve modeldeki yerleşimi karşılaştırın; model ile kimyasal formülü ilişkilendirin.',
    teacher:
      'Atom renkleri için bir açıklama anahtarı kullanın. Bağ türü ve molekül geometrisini sınıfta işlenen kapsamla sınırlayın. Topların ve çubukların gerçek atom boyutunu veya bağın fiziksel şeklini temsil etmediğini açıklayın.',
    task: 'Seçilen bir molekülü verilen atom sayılarıyla kur. Hangi parçanın hangi atomu ve bağın hangi ilişkiyi gösterdiğini açıkla.',
    assessment:
      'Formüle uygun atom sayısı, açıklama anahtarını kullanma ve modelin sınırlamalarını ifade etme değerlendirilir. Geometri öğretmenin seçtiği örneğe göre kontrol edilir.',
    design:
      'Bağlantı delikleri ve bağ açıları bilimsel örneğe göre tasarlanmalıdır. Bağ çubuklarını kırılma ve sivri uç açısından kontrol edin. Küçük parçaları öğretmen gözetiminde kullanın.',
  },
  hucre: {
    activity:
      'Bir hücre tipinin parçalarını katmanlı modelde yerleştirin. Her parça için yapı ve işlev kartını eşleştirin; ardından bitki ve hayvan hücresi arasındaki temel farkları tartışın.',
    teacher:
      'Önce bitki veya hayvan hücresi seçin; iki hücre tipinin özelliklerini tek modelde karıştırmayın. Modelin şematik olduğunu, organellerin gerçek sayısını ve ölçeğini göstermediğini belirtin.',
    task: 'Bir organeli seç, modelde göster ve temel işlevini açıkla. Bu yapının hangi hücre tiplerinde bulunduğunu ders kaynağınla karşılaştır.',
    assessment:
      'Yapı-işlev eşleştirmesi, hücre tipini ayırt etme ve modelin şematik niteliğini açıklama değerlendirilir.',
    design:
      'Parçalar üzerinde okunaklı adlar veya numaralar kullanın; eşleştirme anahtarı hazırlayın. Yerleşim ve bilimsel doğruluğu biyoloji öğretmeni kontrol etmelidir. Sökülebilen parçaların dayanıklılığını inceleyin.',
  },
};
