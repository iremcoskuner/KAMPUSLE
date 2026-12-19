# kampüsle

**kampüsle**, üniversite öğrencilerinin kampüste **Spor**, **Ders** ve **Müzik** odalarında hızlıca buluşmasını, partner veya çalışma arkadaşı bulmasını ve güvenli topluluk ortamında etkinlik düzenlemesini sağlayan mobil uyumlu bir kampüs platformudur.

## Öne Çıkan Özellikler

- **Supabase Auth ile Zorunlu E-posta Doğrulaması:** `.edu.tr`, `@ogr.cbu.edu.tr`, `@cbu.edu.tr`, `.edu` gibi geçerli üniversite uzantılarıyla kayıt/giriş yapıldığında **doğrudan uygulamaya erişim verilmez**. Supabase Auth üzerinden e-postaya doğrulama kodu ve/veya sihirli bağlantı (magic link) gönderilir; yalnızca Supabase `email_confirmed_at` bilgisini onayladığında ana panel açılır.
- **Üç Katı Kategori ve Filtreleme:** Üst filtreler `Tümü`, `Spor`, `Ders` ve `Müzik` olarak düzenlenmiştir. Seçili kategoriye göre alt filtreler (branş, ders veya enstrüman), arama kutusu, durum filtreleri (`Tümü`, `Müsait`, `Katıldıklarım`) ve kontenjan çubuklarıyla tüm aktif odalar görüntülenir.
- **Oda Katılımı, Yedek Sıra ve İptal Bildirimleri:** Açık odalara tek tıkla katılıp **Odadan Ayrıl** ile çıkılabilir. Kontenjan dolduğunda **ODA DOLU** rozeti gösterilir ve **Yedek Sıraya Gir** seçeneği sunulur. Kurucu odayı **Odayı İptal Et** ile iptal ettiğinde oda durumu **`İptal`** olur, katılma/ayrılma/yedek işlemleri devre dışı bırakılır ve kayıtlı tüm katılımcılar (varsa yedek öğrenciler) uygulama içi bildirim zili ve iptal şeridiyle otomatik bilgilendirilir.
- **Katı Taksonomi & Esnek Ders Oluşturma:** Açık uçlu konu alanı yerine kategoriye bağlı seçimler kullanılır; oda başlığı otomatik oluşturulur:
  - **Spor:** Alt kategori (`Voleybol`, `Tenis`, `Futbol`, `Basketbol`, `Badminton`), seviye (`Keyfine / Başlangıç`, `Orta Seviye`, `Maç`), kontenjan (2–14).
  - **Ders:** Zorunlu **Bölüm / Program** alanı (ör. `Endüstri Mühendisliği`), hızlı seçim **veya** özel yazılabilen **Ders Adı / Kodu** (ör. `FİZ 101 - Fizik`), sınıf (`1. Sınıf`–`4. Sınıf`), mod (`Çalışma Arkadaşı`, `Üst Dönem Destek`), kontenjan (2–14). Başlık otomatik üretilir (ör. `Endüstri Mühendisliği • FİZ 101 • Çalışma Odası`).
  - **Müzik:** Enstrüman (`Gitar`, `Piyano`, `Keman`, `Vokal`, `Ritim`), seviye (`Başlangıç`, `Orta`, `İleri`), mod (`Birlikte Çalışma`, `Mentorluk / Destek`), kontenjan (2–14).
- **Rol Ayrımı ve Moderatör Paneli:** Yetkili e-posta alan adları (`@ibu.edu.tr` ve [supabase-config.js](supabase-config.js) içindeki `MODERATOR_DOMAINS` / `MODERATOR_EMAILS` listesi) giriş yaptığında üst menüde özel **Moderatör Paneli** sekmesi açılır. Öğrenci hesaplarında bu panel, genel şikayet kuyruğu ve kullanıcı yönetimi tamamen gizlidir ve erişime kapalıdır.
- **Şikayet Kutusu, Ban Kararı ve Otomatik Geri Bildirim Döngüsü:** Öğrenciler yalnızca kendi gönderdikleri bildirimleri ve sonuçlarını görür. Moderatörler **Şikayet Yönetimi** sekmesinde tüm kayıtları inceleyip sonuç (`Doğrulandı`, `Hatalı Bildirim`), durum (`İnceleniyor`, `Çözümlendi`) ve **Çözüm Notu** kaydedebilir; gerektiğinde bildirilen öğrenciyi doğrudan **Banla ve Sonuçlandır** ile banlayabilir. Bildiren öğrenciye otomatik Türkçe kapanış bildirimi iletilir:
  - Ban uygulandığında: *"Değerlendirme sonucu: şikayet ettiğiniz kişi banlandı."*
  - Doğrulanmadığında / ban uygulanmadığında: *"Değerlendirme sonucu: şikayetiniz incelendi ve gerçek olmadığı için banlama işlemi yapılmadı."*
- **Kullanıcı Yönetimi (`Tüm Kullanıcılar`):** Moderatör Paneli içinde kayıtlı kullanıcılar (`Ad Soyad`, `Üniversite E-postası`, `Rol`, `Durum`: `Aktif` / `Banlandı`) listelenir; tek tıkla **Banla** ve **Banı Kaldır** işlemleri uygulanır. Banlanan hesaplar tüm öğrenci özelliklerinden engellenip kısıtlama ekranına (*"Hesabınız moderasyon kararıyla askıya alınmıştır."*) yönlendirilir.
- **Hakkımızda Sayfası:** Üst menüde yer alan **Hakkımızda** sekmesi; platformun amacını (**Spor**, **Ders**, **Müzik**), güvenlik önlemlerini ve **Topluluk ve Adil Oyun Kuralları** bölümünü Türkçe olarak sunar.
- **Kalıcı Depolama (`localStorage`):** Sayfa yenilense bile oluşturulan odalar, kullanıcı durumları, iptal kayıtları, bildirimler, katılımlar, yedek sıralar ve şikayet/moderasyon kayıtları korunur. Eski `v3`/`v2`/`KampüsSpor` verisi varsa otomatik olarak yeni şemaya aktarılır. İstenildiğinde alt bilgideki **Demo Verilerini Sıfırla** bağlantısıyla başlangıç verilerine dönülebilir.

## Başlangıç Verileri

Uygulama ilk açıldığında aşağıdaki Türkçe örnek verileriyle hazır gelir:

- **11 oda** (`7 Spor`, `2 Ders`, `2 Müzik` — toplam **43 katılımcı**, **8 açık**, **3 ODA DOLU** oda)
- **10 kayıtlı kullanıcı** (`1 Moderatör`: `selim.yilmaz@ibu.edu.tr`, `8 Aktif` öğrenci, `1 Banlandı` öğrenci: `okan.demir@ogr.cbu.edu.tr`)
- **3 örnek şikayet kaydı** (`BLD-101` — *Spor / İnceleniyor*, `BLD-102` — *Ders / Çözümlendi — Doğrulandı (Banlandı)*, `BLD-103` — *Müzik / Çözümlendi — Hatalı Bildirim*)

## Supabase Auth Kurulumu

1. Supabase projenizde **Project Settings → API** bölümünden **Project URL** ve **Anon / Publishable Key** değerlerini alın. *(Asla `service_role` anahtarını istemciye yazmayın.)*
2. Uygulamadaki **Supabase Ayarları** penceresinden bu bilgileri girin *(tarayıcınızda `localStorage`'da saklanır)* **veya** [supabase-config.js](supabase-config.js) dosyasını düzenleyin.
3. Supabase panelinde **Authentication → Providers → Email** sağlayıcısının açık olduğundan ve **Confirm email** seçeneğinin etkin olduğundan emin olun.
4. Hem **6–8 haneli doğrulama kodu** hem de **sihirli bağlantı** kullanmak için **Authentication → Email Templates → Magic Link** şablonuna `{{ .Token }}` ve `{{ .ConfirmationURL }}` ekleyin.
5. Sihirli bağlantı dönüşü için **Authentication → URL Configuration → Redirect URLs** listesine `http://localhost:8000` (ve yayındaki alan adınızı) ekleyin.

## Çalıştırma

Sihirli bağlantı (magic link) yönlendirmesinin çalışması için uygulamayı yerel bir HTTP sunucusu ile başlatmanız önerilir:

```bash
python -m http.server 8000
```

Ardından tarayıcıda `http://localhost:8000` adresini açın.

## Dosya Yapısı

- `index.html` — Giriş ekranı, zorunlu e-posta doğrulama ekranı, Supabase Ayarları modalı, ana panel ve Şikayet Kutusu
- `styles.css` — Turuncu ve zümrüt yeşili vurgulu responsive tasarım sistemi
- `supabase-config.js` — İstemci tarafı Supabase Proje URL ve Anon/Publishable Key yapılandırması
- `app.js` — Supabase Auth (`signInWithOtp`, `verifyOtp`, `onAuthStateChange`), doğrulama kapısı, oda/yedek yönetimi ve `localStorage` verileri
