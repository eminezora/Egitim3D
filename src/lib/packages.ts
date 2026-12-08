import { zipSync, strToU8 } from 'fflate';
export type PackageInfo = {
  title: string;
  outcome: string;
  teacher_guide: string;
  student_task: string;
  rubric: string;
  license: string;
  attribution: string;
  version: string;
  print_settings: string;
};
export const sampleInfo: PackageInfo = {
  title: '6. sınıf Matematik – Parçalı Alan Seti',
  outcome: 'Paralelkenarı dikdörtgene dönüştürerek alanın neden korunduğunu açıklar.',
  teacher_guide:
    'Taban ve dik yüksekliği belirleyin. Sol üçgeni sağa taşımadan önce tahmin isteyin. Parçaların eksilmediğini veya üst üste binmediğini kontrol edin.',
  student_task:
    'Üçgeni taşıyarak dikdörtgen oluştur. Taban ve yükseklik nasıl değişti? Alanın neden korunduğunu açıkla.',
  rubric: 'Dönüştürme 0–2; taban-yükseklik 0–2; alan korunumu gerekçesi 0–2. Başarı en az 4/6.',
  license: 'CC BY 4.0',
  attribution: 'EĞİTİM3D, 2026. Özgün dijital örnek; fiziksel pilot bekliyor.',
  version: '1.0',
  print_settings:
    'PLA; 0,2 mm katman; %15 dolgu; 3 mm kalınlık; desteksiz. Birim mm. Kenar ve küçük parça kontrolü öğretmene aittir.',
};
const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
export function manifest(title: string) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="EGITIM3D-SCO" version="1.0" xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2" xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.imsproject.org/xsd/imscp_rootv1p1p2 imscp_rootv1p1p2.xsd http://www.adlnet.org/xsd/adlcp_rootv1p2 adlcp_rootv1p2.xsd"><metadata><schema>ADL SCORM</schema><schemaversion>1.2</schemaversion></metadata><organizations default="ORG"><organization identifier="ORG"><title>${escape(title)}</title><item identifier="ITEM" identifierref="SCO"><title>${escape(title)}</title><adlcp:masteryscore>70</adlcp:masteryscore></item></organization></organizations><resources><resource identifier="SCO" type="webcontent" adlcp:scormtype="sco" href="ders.html"><file href="ders.html"/></resource></resources></manifest>`;
}
export function lesson(info: PackageInfo, area = false) {
  const safe = Object.fromEntries(Object.entries(info).map(([k, v]) => [k, escape(v)]));
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${safe.title}</title><style>body{font:17px/1.7 system-ui;margin:0;background:#f3f8f5;color:#152c43}main{max-width:800px;padding:32px;margin:auto}h1{line-height:1.2}section{background:white;padding:25px;border-radius:12px;margin:20px 0;border:1px solid #dbe5df}button{font:inherit;padding:12px 18px;border:0;border-radius:6px;background:#087f82;color:#fff;cursor:pointer;margin:6px 5px 6px 0}label{display:block;margin:10px 0}svg{width:100%;height:auto}#triangle{transition:transform 1s}textarea{width:95%;min-height:90px;font:inherit;border:1px solid #abc3b8;padding:10px}#feedback,#decisionFeedback{white-space:pre-wrap;font-weight:600}small{color:#567167}</style></head><body><main><small>EĞİTİM3D / AÇIK DERS / ${safe.version}</small><h1>${safe.title}</h1><p>${safe.outcome}</p><section><h2>Önce keşfet</h2><p>${safe.teacher_guide}</p>${area ? `<svg viewBox="0 0 380 250" role="img" aria-label="Üçgeni taşınabilen paralelkenar"><defs><pattern id="g" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#dce9e1"/></pattern></defs><rect width="380" height="250" fill="url(#g)"/><polygon points="80,80 320,80 260,200 80,200" fill="#158d8b"/><polygon id="triangle" points="20,200 80,80 80,200" fill="#e4ad70"/><path d="M80 80V200" stroke="#153e41" stroke-dasharray="5"/><text x="90" y="145" fill="white">h</text><text x="180" y="225" fill="#153e41">a</text></svg><button id="move">Üçgeni sağa taşı</button><p id="explanation">Paralelkenarın solundaki üçgeni sağa taşırsak ne değişir?</p>` : ''}</section><section><h2>Karar ver</h2><p>${area ? 'Şeklin bir parçası kesilip boşluk veya üst üste binme olmadan diğer yana taşınırsa alan ne olur?' : 'Materyali sınıfta kullanmadan önce nasıl bir yol izlemelisiniz?'}</p><button data-choice="correct">${area ? 'Alan korunur' : 'Öğretmen kontrolü ve pilot uygulama yapılır'}</button><button data-choice="wrong">${area ? 'Alan artar' : 'Kontrol etmeden sınıfa dağıtılır'}</button><p id="decisionFeedback" role="status"></p></section><section><h2>Kendi açıklamanı oluştur</h2><p>${safe.student_task}</p><label>Açıklaman<textarea id="reflection" placeholder="Gerekçeni buraya yaz. Yanıt yalnızca bu tarayıcıda kalır."></textarea></label><p><small>Rubrik: ${safe.rubric}</small></p></section><section><h2>Öğrenmeni değerlendir</h2><form id="quiz"><p>${area ? 'Taban 6 cm ve dik yükseklik 4 cm. Alan kaç cm²?' : 'Pilot kullanımın temel amacı nedir?'}</p><label><input type="radio" name="answer" value="0" required> ${area ? '10 cm²' : 'Materyali hemen yayımlamak'}</label><label><input type="radio" name="answer" value="1"> ${area ? '24 cm²' : 'Güvenliği ve öğrenmeye katkıyı gözlemlemek'}</label><label><input type="radio" name="answer" value="0"> ${area ? '48 cm²' : 'Öğretmen değerlendirmesini atlamak'}</label><button type="submit">Değerlendirmeyi tamamla</button></form><p id="feedback" role="status"></p></section><small>${safe.license} · ${safe.attribution}<br/>${safe.print_settings}</small></main><script>
(function(){var api=null,initialized=false,finished=false,decision=false,moved=false;function find(w){for(var i=0;i<10;i++){try{if(w.API)return w.API;if(w.parent===w)break;w=w.parent;}catch(e){break;}}return null;}try{api=find(window);if(!api&&window.opener)api=find(window.opener);if(api){initialized=api.LMSInitialize('')==='true';if(initialized){var s=api.LMSGetValue('cmi.core.lesson_status');if(s==='not attempted'||!s)api.LMSSetValue('cmi.core.lesson_status','incomplete');api.LMSCommit('');}}}catch(e){api=null;}var move=document.getElementById('move');if(move)move.onclick=function(){moved=!moved;document.getElementById('triangle').style.transform=moved?'translateX(240px)':'';move.textContent=moved?'Paralelkenara geri dön':'Üçgeni sağa taşı';document.getElementById('explanation').textContent=moved?'Parçalar eksilmedi, eklenmedi ve üst üste binmedi. Alan aynı kaldı. Dikdörtgenin alanı a × h.':'Üçgeni sağa taşıyarak bir dikdörtgen oluştur.';};document.querySelectorAll('[data-choice]').forEach(function(b){b.onclick=function(){decision=b.dataset.choice==='correct';document.getElementById('decisionFeedback').textContent=decision?'Doğru. ${area ? 'Parçalar korunur; taban ve dik yükseklik aynı kalır.' : 'Pilot geri bildirim geliştirme sürecine kanıt sağlar.'}':'Bir daha düşün. ${area ? 'Parçaların sayısı ve büyüklüğü değişiyor mu?' : 'Öğretmen kontrolü neden gerekli?'}';};});document.getElementById('quiz').onsubmit=function(e){e.preventDefault();var correct=new FormData(e.target).get('answer')==='1';var reflection=document.getElementById('reflection').value.trim();if(!decision||reflection.length<20){document.getElementById('feedback').textContent='Önce karar etkinliğini doğru tamamla ve en az 20 karakterlik bir gerekçe yaz.';return;}var score=correct?100:50;document.getElementById('feedback').textContent=correct?'Doğru. Puan: 100/100. Gerekçeni rubrikle değerlendirmesi için öğretmeninle paylaş.':'Puan: 50/100. ${area ? 'Alan taban × dik yüksekliktir: 6 × 4 = 24 cm².' : 'Pilot kullanım güvenliği ve öğrenmeye katkıyı gözlemlemek içindir.'} Tekrar deneyebilirsin.';if(api&&initialized){api.LMSSetValue('cmi.core.score.min','0');api.LMSSetValue('cmi.core.score.max','100');api.LMSSetValue('cmi.core.score.raw',String(score));api.LMSSetValue('cmi.core.lesson_status',correct?'passed':'failed');api.LMSCommit('');}};function finish(){if(api&&initialized&&!finished){api.LMSFinish('');finished=true;}}window.addEventListener('pagehide',finish);window.addEventListener('beforeunload',finish);})();</script></body></html>`;
}
export function sourcePackage(info: PackageInfo, files: Record<string, Uint8Array>) {
  return zipSync(
    {
      ...files,
      'metadata.json': strToU8(JSON.stringify(info, null, 2)),
      'LISANS.txt': strToU8(
        info.license +
          '\n' +
          (info.license === 'CC0 1.0'
            ? 'https://creativecommons.org/publicdomain/zero/1.0/'
            : info.license === 'CC BY-SA 4.0'
              ? 'https://creativecommons.org/licenses/by-sa/4.0/'
              : 'https://creativecommons.org/licenses/by/4.0/') +
          '\n' +
          info.attribution,
      ),
      'ATIF.txt': strToU8(info.attribution),
      'ogretmen-yonergesi.txt': strToU8(info.teacher_guide),
      'ogrenci-gorevi.txt': strToU8(info.student_task),
      'rubrik.txt': strToU8(info.rubric),
      'baski-ayarlari.txt': strToU8(info.print_settings),
    },
    { level: 6 },
  );
}
export function scormPackage(info: PackageInfo, area = false) {
  return zipSync(
    { 'imsmanifest.xml': strToU8(manifest(info.title)), 'ders.html': strToU8(lesson(info, area)) },
    { level: 6 },
  );
}
