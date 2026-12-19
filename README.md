# kampüsle

# kampüsle

**kampüsle**, üniversite öğrencilerinin kampüste **Spor**, **Ders** ve **Müzik** odalarında hızlıca buluşmasını, partner veya çalışma arkadaşı bulmasını ve güvenli bir topluluk ortamında etkinlik düzenlemesini sağlayan mobil uyumlu bir kampüs platformudur.

## Hızlı Demo & Jüri Notu

- **Canlı inceleme:** `python -m http.server 8000` komutuyla açıp `http://localhost:8000` adresinden test edebilirsiniz.
- **Demo hesaplar (örnek veriler):**
  - Öğrenci: `zeynep.kaya@mcbu.edu.tr`
  - Moderatör: `selim.yilmaz@mcbu.edu.tr`
- **Mimari notu (Mock vs. Canlı):** Oda, şikayet ve bildirim verileri varsayılan olarak tarayıcıda `localStorage` (`kampusle_state_v5`) üzerinde tutulur; kimlik doğrulama ise yapılandırıldığında Supabase Auth ile çalışır.

## Öne Çıkan Özellikler

- **Çift Giriş ve E-posta Doğrulaması:** `Öğrenci Girişi` ve `Moderatör Girişi` sekmeleri; `.edu.tr` / `@mcbu.edu.tr` doğrulama akışı ve tek tıkla demo erişimi.
- **Üç Kategori ve Akıllı Filtreleme:** `Spor`, `Ders` ve `Müzik` odaları için kategori/alt kategori filtreleri, arama ve `Açık`, `ODA DOLU`, `İptal Edildi`, `Süresi Doldu` durum rozetleri.
- **Hibrit Oda Oluşturma:** Serbest spam yerine hazır çipler veya özel girişle otomatik oda başlığı üretimi (Spor branş/seviye, Ders bölüm/ders kodu/sınıf/mod, Müzik enstrüman/seviye/mod) ve `datetime-local` zamanlama.
- **Oda Yaşam Döngüsü ve Profilim:** Katıl/ayrıl, kontenjan takibi, süresi dolan odaların otomatik arşive taşınması ve ev sahibi iptalinde katılımcılara bildirim.
- **Moderasyon ve Şikayet Akışı:** Şikayet oluşturma, `Toplam X Şikayet` görünürlüğü, banla/banı kaldır işlemleri, çözüm notu ve şikayet sahibine otomatik sonuç bildirimi.
- **Mavi-Mor Tasarım ve Hakkımızda:** İndigo/mor gradyanlı arayüz, topluluk kuralları ve kalıcı `localStorage` göç desteği.

## Başlangıç Verileri

Uygulama ilk açılışta aşağıdaki örnek veri setiyle yüklenir:

- **Odalar:** 9 oda (4 Spor, 3 Ders, 2 Müzik; 6 açık, 2 dolu, 1 süresi doldu — toplam 33 katılımcı)
- **Kullanıcılar:** 10 kullanıcı (1 moderatör, 8 aktif öğrenci, 1 banlı öğrenci — tüm örnek adresler `@mcbu.edu.tr` kurgusundadır)
- **Şikayetler:** 2 kayıt (`BLD-101` incelemede, `BLD-102` çözümlendi)
- **Bildirimler:** 3 örnek uygulama içi bildirim

## Supabase Auth Kurulumu

1. Supabase panelinde **Project Settings → API** altından **Project URL** ve **Anon / Publishable Key** değerlerini alın (`service_role` anahtarını istemciye eklemeyin).
2. Bu bilgileri uygulama içindeki **Supabase Ayarları** modalından (`localStorage`) veya `supabase-config.js` dosyasından tanımlayın.
3. **Authentication → Providers → Email** altında e-posta ve **Confirm email** ayarlarını açın.
4. **Authentication → Email Templates → Magic Link** şablonunda `{{ .Token }}` ve `{{ .ConfirmationURL }}` değişkenlerinin bulunduğunu doğrulayın.
5. **Authentication → URL Configuration → Redirect URLs** listesine `http://localhost:8000` ve canlı alan adınızı ekleyin.

## Çalıştırma

```bash
python -m http.server 8000
