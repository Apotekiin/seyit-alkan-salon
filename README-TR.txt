SEYİT ALKAN HAIR SALON — WEB SÜRÜMÜ

Bu klasör, Android projesinden ayrı çalışan web arayüzüdür. Firestore koleksiyon adları ve belge kimlikleri Android uygulamasındaki yapı ile eşleştirilmiştir:
- saatler/{yyyy-MM-dd}_{Berber}_{saat}
- randevular/{yyyy-MM-dd}_{Berber}_{saat}

ÖNEMLİ: Firebase web uygulaması yapılandırması eklenmeden site veritabanına bağlanmaz.
1) https://console.firebase.google.com/ adresinde seyit-alkan-salon projesini açın.
2) Project settings (dişli) > General > Your apps > Add app > Web (</>) seçin.
3) Uygulama adı olarak Seyit Alkan Web yazın. Hosting'i şimdilik seçmek zorunda değilsiniz.
4) Firebase size firebaseConfig kodu verecek. app.js dosyasındaki firebaseConfig alanına kendi web config değerlerinizi yapıştırın.
   - apiKey: WEB_APP_CONFIG_GEREKLI yerine
   - appId: WEB_APP_APP_ID_GEREKLI yerine
   - authDomain, projectId, storageBucket, messagingSenderId alanlarını da Firebase'in verdiği değerlerle kontrol edin.
5) Authentication > Sign-in method bölümünde Anonymous ve Email/Password yöntemlerini etkinleştirin.
6) Firestore Rules kurallarını kontrol edin. Web istemcisi kullanıcının yalnızca kendi randevusunu oluşturup iptal edebilmesini; personelin ise yönetici yetkisiyle işlem yapabilmesini sağlayacak güvenli kurallara ihtiyaç duyar. Mevcut Android kurallarını görmeden güvenlik kurallarını otomatik değiştirmeyin.
7) Önce yerel test, sonra Firebase Hosting yayını yapılmalı.

ÇALIŞMA SAATİ:
Salon çalışma saatleri 09:00–23:00. Saatlik randevu başlangıçları 09:00–22:00 arasındadır; son randevu 22:00'de başlar ve 23:00'te biter.

İLETİŞİM:
+90 501 201 63 04
https://maps.app.goo.gl/24hURWUDpVT8g4G96?g_st=ac

GÜVENLİK NOTU:
Firebase web apiKey istemci yapılandırmasının parçasıdır; tek başına veritabanı güvenliği değildir. Asıl koruma Firestore Security Rules ve Authentication ile sağlanır. Yayına çıkmadan önce kurallar denetlenmelidir.
