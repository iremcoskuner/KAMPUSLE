# KampüsSpor

**KampüsSpor**, üniversite öğrencilerinin spor partneri bulamadığı için egzersizi erteleme sorununu çözen; enerjik, sade ve mobil uyumlu bir kampüs spor topluluğu uygulamasıdır.

## Öne Çıkan Özellikler

- **Supabase Auth ile Zorunlu E-posta Doğrulaması:** `.edu.tr`, `@ogr.cbu.edu.tr`, `@cbu.edu.tr`, `.edu` gibi geçerli üniversite uzantılarıyla kayıt/giriş yapıldığında **doğrudan uygulamaya erişim verilmez**. Supabase Auth üzerinden e-postaya doğrulama kodu ve/veya sihirli bağlantı (magic link) gönderilir; yalnızca Supabase `email_confirmed_at` bilgisini onayladığında ana panel açılır.
- **Spor Odaları ve Filtreleme:** `Tümü`, `Voleybol`, `Tenis`, `Futbol`, `Basketbol` ve `Badminton` filtreleri, arama kutusu, durum filtreleri (`Tümü`, `Müsait`, `Katıldıklarım`) ve kontenjan çubuklarıyla tüm aktif odalar görüntülenir.
- **Oda Katılımı ve Yedek Sıra:** Açık odalara tek tıkla katılıp **Odadan Ayrıl** ile çıkılabilir. Kontenjan dolduğunda **ODA DOLU** rozeti gösterilir ve **Yedek Sıraya Gir** seçeneği sunulur. Dolu odadan biri ayrıldığında yedek sıradaki ilk öğrenci otomatik olarak odaya alınır.
- **Yeni Oda Aç:** Spor türü, oda başlığı, gün/saat, saha/konum, kontenjan (2–14) ve seviye etiketi (`Keyfine / Başlangıç`, `Orta Seviye`, `Maç`) seçilerek yeni oda açılır. Kurucu otomatik olarak 1. katılımcı sayılır.
- **Şikayet Kutusu (Güvenlik ve Fair Play):** Spor amacından sapma, rahatsız edici davranış veya maça katılmama gibi durumlar bildirilebilir. Kayıtlar `İnceleniyor` / `Kayda Alındı` rozetleriyle listelenir.
- **Kalıcı Depolama (`localStorage`):** Sayfa yenilense bile oluşturulan odalar, katılımlar, yedek sıralar ve şikayet kayıtları korunur. İstenildiğinde alt bilgideki **Demo Verilerini Sıfırla** bağlantısıyla başlangıç verilerine dönülebilir.

## Başlangıç Verileri

Uygulama ilk açıldığında aşağıdaki demo verileriyle hazır gelir:

- **7 spor odası** (5 spor türünün tamamı; 2 oda **ODA DOLU** durumunda: Voleybol `6/6` ve Basketbol `6/6`)
- **2 örnek şikayet kaydı** (`BLD-101` — *İnceleniyor*, `BLD-102` — *Kayda Alındı*)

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
