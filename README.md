# kampüsle

**kampüsle**, üniversite öğrencilerinin kampüste **Spor**, **Ders** ve **Müzik** odalarında hızlıca buluşmasını, partner veya çalışma arkadaşı bulmasını ve güvenli topluluk ortamında etkinlik düzenlemesini sağlayan mobil uyumlu bir kampüs platformudur.

## Öne Çıkan Özellikler

- **Supabase Auth ile Zorunlu E-posta Doğrulaması:** `.edu.tr`, `@ogr.cbu.edu.tr`, `@cbu.edu.tr`, `.edu` gibi geçerli üniversite uzantılarıyla kayıt/giriş yapıldığında **doğrudan uygulamaya erişim verilmez**. Supabase Auth üzerinden e-postaya doğrulama kodu ve/veya sihirli bağlantı (magic link) gönderilir; yalnızca Supabase `email_confirmed_at` bilgisini onayladığında ana panel açılır.
- **Üç Katı Kategori ve Filtreleme:** Üst filtreler `Tümü`, `Spor`, `Ders` ve `Müzik` olarak düzenlenmiştir. Seçili kategoriye göre alt filtreler (branş, ders veya enstrüman), arama kutusu, durum filtreleri (`Tümü`, `Müsait`, `Katıldıklarım`) ve kontenjan çubuklarıyla tüm aktif odalar görüntülenir.
- **Oda Katılımı ve Yedek Sıra:** Açık odalara tek tıkla katılıp **Odadan Ayrıl** ile çıkılabilir. Kontenjan dolduğunda **ODA DOLU** rozeti gösterilir ve **Yedek Sıraya Gir** seçeneği sunulur. Dolu odadan biri ayrıldığında yedek sıradaki ilk öğrenci otomatik olarak odaya alınır.
- **Katı Taksonomi ile Yeni Oda Aç:** Açık uçlu konu alanı yerine kategoriye bağlı seçimler kullanılır; oda başlığı otomatik oluşturulur:
  - **Spor:** Alt kategori (`Voleybol`, `Tenis`, `Futbol`, `Basketbol`, `Badminton`), seviye (`Keyfine / Başlangıç`, `Orta Seviye`, `Maç`), kontenjan (2–14).
  - **Ders:** Ders (`Fizik`, `Matematik`, `Lineer Cebir`, `Programlama`, `Temel Mühendislik`), sınıf (`1. Sınıf`–`4. Sınıf`), mod (`Çalışma Arkadaşı`, `Üst Dönem Destek`), kontenjan (2–14).
  - **Müzik:** Enstrüman (`Gitar`, `Piyano`, `Keman`, `Vokal`, `Ritim`), seviye (`Başlangıç`, `Orta`, `İleri`), mod (`Birlikte Çalışma`, `Mentorluk / Destek`), kontenjan (2–14).
- **Şikayet Kutusu (Güvenlik ve Topluluk İlkeleri):** Her üç kategoride de erişilebilir. Konu dışı kullanım, taşkınlık/rahatsız edici davranış, taciz veya etkinliğe katılmama durumları kategori etiketiyle bildirilebilir. Kayıtlar `İnceleniyor` / `Kayda Alındı` rozetleriyle listelenir.
- **Kalıcı Depolama (`localStorage`):** Sayfa yenilense bile oluşturulan odalar, katılımlar, yedek sıralar ve şikayet kayıtları korunur. Eski `KampüsSpor` verisi varsa otomatik olarak yeni şemaya aktarılır. İstenildiğinde alt bilgideki **Demo Verilerini Sıfırla** bağlantısıyla başlangıç verilerine dönülebilir.

## Başlangıç Verileri

Uygulama ilk açıldığında aşağıdaki demo verileriyle hazır gelir:

- **11 oda** (`7 Spor`, `2 Ders`, `2 Müzik` — toplam **43 katılımcı**, **8 açık**, **3 ODA DOLU** oda)
- **3 örnek şikayet kaydı** (`BLD-101` — *Spor*, `BLD-102` — *Ders*, `BLD-103` — *Müzik*)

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
