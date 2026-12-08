insert into public.schools(code,name,level,province,district,source_url,verification) values
('971906','Ahmetli Anaokulu','Okul öncesi','Manisa','Ahmetli','https://www.meb.gov.tr/baglantilar/okullar/','Teyit bekliyor'),
('718676','Alahıdır İlkokulu','İlkokul','Manisa','Ahmetli','https://www.meb.gov.tr/baglantilar/okullar/','Teyit bekliyor'),
('737327','Altıeylül İlkokulu','İlkokul','Manisa','Ahmetli','https://www.meb.gov.tr/baglantilar/okullar/','Teyit bekliyor'),
('718810','Barbaros İlkokulu','İlkokul','Manisa','Ahmetli','https://www.meb.gov.tr/baglantilar/okullar/','Teyit bekliyor'),
('718837','Gazi İlkokulu','İlkokul','Manisa','Ahmetli','https://www.meb.gov.tr/baglantilar/okullar/','Teyit bekliyor'),
('435926','Şehit Jandarma Astsubay Başçavuş Halit Zilani Çelik İlkokulu','İlkokul','Manisa','Ahmetli','https://www.meb.gov.tr/baglantilar/okullar/','Teyit bekliyor'),
('377722','Şehit Üsteğmen Murat Yıldız İlkokulu','İlkokul','Manisa','Ahmetli','https://www.meb.gov.tr/baglantilar/okullar/','Teyit bekliyor'),
('749080','Ahmetli Çancılar İmam Hatip Ortaokulu','Ortaokul','Manisa','Ahmetli','https://www.meb.gov.tr/baglantilar/okullar/','Teyit bekliyor'),
('730369','Alahıdır Ortaokulu','Ortaokul','Manisa','Ahmetli','https://www.meb.gov.tr/baglantilar/okullar/','Teyit bekliyor'),
('730367','Altıeylül Ortaokulu','Ortaokul','Manisa','Ahmetli','https://www.meb.gov.tr/baglantilar/okullar/','Teyit bekliyor'),
('730366','Barbaros Ortaokulu','Ortaokul','Manisa','Ahmetli','https://www.meb.gov.tr/baglantilar/okullar/','Teyit bekliyor'),
('730364','Gazi Ortaokulu','Ortaokul','Manisa','Ahmetli','https://www.meb.gov.tr/baglantilar/okullar/','Teyit bekliyor'),
('730360','Şehit Jandarma Astsubay Başçavuş Halit Zilani Çelik Ortaokulu','Ortaokul','Manisa','Ahmetli','https://www.meb.gov.tr/baglantilar/okullar/','Teyit bekliyor'),
('730363','Şehit Üsteğmen Murat Yıldız Ortaokulu','Ortaokul','Manisa','Ahmetli','https://www.meb.gov.tr/baglantilar/okullar/','Teyit bekliyor'),
('967424','Ahmetli Anadolu Lisesi','Lise','Manisa','Ahmetli','https://www.meb.gov.tr/baglantilar/okullar/','Teyit bekliyor'),
('758715','Ahmetli Çancılar Anadolu İmam Hatip Lisesi','Lise','Manisa','Ahmetli','https://www.meb.gov.tr/baglantilar/okullar/','Teyit bekliyor'),
('869688','Ahmetli Şehit Hakkı Erdoğan Mesleki ve Teknik Anadolu Lisesi','Lise','Manisa','Ahmetli','https://www.meb.gov.tr/baglantilar/okullar/','Teyit bekliyor')
on conflict(code) do nothing;
insert into public.school_checks(name) values('Gökkaya İlkokulu'),('Gökkaya Ortaokulu') on conflict(name) do nothing;
