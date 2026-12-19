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
- **Şikayet Kutusu ve Moderasyon Geri Bildirim Döngüsü:** Her üç kategoride de erişilebilir. **Moderatör Paneli** sekmesinden bildirimler değerlendirilip karar (`İnceleniyor`, `Doğrulandı`, `Hatalı Bildirim`) ve **Çözüm / Geri Bildirim Notu** kaydedilebilir. Kaydedilen karar ve yanıt hem bildirenin takip kartında hem de bildirim zilinde anında gösterilir.
- **Kalıcı Depolama (`localStorage`):** Sayfa yenilense bile oluşturulan odalar, iptal kayıtları, bildirimler, katılımlar, yedek sıralar ve şikayet/moderasyon kayıtları korunur. Eski `v2`/`KampüsSpor` verisi varsa otomatik olarak yeni şemaya aktarılır. İstenildiğinde alt bilgideki **Demo Verilerini Sıfırla** bağlantısıyla başlangıç verilerine dönülebilir.

## Başlangıç Verileri

Uygulama ilk açıldığında aşağıdaki demo verileriyle hazır gelir:

- **11 oda** (`7 Spor`, `2 Ders`, `2 Müzik` — toplam **43 katılımcı**, **8 açık**, **3 ODA DOLU** oda)
- **3 örnek şikayet kaydı** (`BLD-101` — *Spor / İnceleniyor*, `BLD-102` — *Ders / Doğrulandı*, `BLD-103` — *Müzik / Hatalı Bildirim*)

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
