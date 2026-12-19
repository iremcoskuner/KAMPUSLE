# kampüsle

**kampüsle**, üniversite öğrencilerinin kampüste **Spor**, **Ders** ve **Müzik** odalarında hızlıca buluşmasını, partner veya çalışma arkadaşı bulmasını ve güvenli topluluk ortamında etkinlik düzenlemesini sağlayan mobil uyumlu bir kampüs platformudur.

## Öne Çıkan Özellikler

- **Çift Giriş Ekranı ve Hızlı Demo Erişimi:** Giriş ekranında **`Öğrenci Girişi`** ve **`Moderatör Girişi`** sekmeleri bulunur. Gerçek hesaplarda Supabase Auth ile zorunlu üniversite e-posta doğrulaması (`.edu.tr`, `@ibu.edu.tr`, `@mcbu.edu.tr`, `@ogr.cbu.edu.tr`) ve moderatör tarafında şifre veya e-posta kodu ile giriş desteklenir. Hızlı tanıtım için tek tıkla **`Demo Öğrenci Olarak Gir`** (`zeynep.kaya@mcbu.edu.tr`) ve **`Demo Moderatör Olarak Gir`** (`selim.yilmaz@ibu.edu.tr`) butonları mevcuttur.
- **Mavi-Mor Kampüs Tasarımı:** İndigo, kraliyet mavisi ve mor gradyanlar, cam efektli kartlar ve kategori bazlı renkli rozetlerle modern mobil uyumlu arayüz.
- **Oda Yaşam Döngüsü, Süresi Doldu Kontrolü ve İptal Bildirimleri:** Her oda kartında kategori rozeti, otomatik başlık, `X/Y Kişi` kontenjan göstergesi ve durum rozeti (`Açık`, `ODA DOLU`, `İptal Edildi`, `Süresi Doldu`) yer alır. Etkinlik tarih/saati geçmiş odalar otomatik olarak **`Süresi Doldu`** durumuna geçer, **`Katıl`** butonu devre dışı bırakılır ve *Geçmiş / Süresi Dolmuş Odalar* bölümüne taşınır.
- **Hibrit Oda Oluşturma (Spor / Ders / Müzik):** Açık uçlu spam yerine her üç kategoride de hızlı seçim çipleri veya özel branş/ders/enstrüman yazma desteği sunulur; oda başlığı otomatik üretilir ve tarih/saat `datetime-local` ile alınır.
- **Öğrenci Profili (`Profilim`):** Öğrenciler kişisel bilgilerini, **`Katıldığım Odalar`** (hızlı `Ayrıl` / `Detay`) ve **`Açtığım Odalar`** (hızlı `Odayı İptal Et`) listelerini tek ekrandan yönetebilir.
- **Şikayet Sayısı Görünürlüğü ve Moderatör Paneli:** **Şikayet Yönetimi** sekmesinde bildirilen kullanıcıların yanında **`Toplam X Şikayet`** rozeti, **Tüm Kullanıcılar** tablosunda ise **`Şikayet Sayısı`** sütunu ve tek tıkla **`Banla`** / **`Banı Kaldır`** butonları yer alır.
- **Üç Katı Kategori ve Filtreleme:** Üst filtreler `Tümü`, `Spor`, `Ders` ve `Müzik` olarak düzenlenmiştir. Seçili kategoriye göre alt filtreler (branş, ders/kod veya enstrüman), arama kutusu, durum filtreleri (`Tümü`, `Müsait`, `Katıldıklarım`) ve kontenjan çubuklarıyla tüm odalar görüntülenir.
- **Oda Yaşam Döngüsü, Kontenjan ve İptal Bildirimleri:** Her oda kartında kategori rozeti, otomatik başlık, `X/Y Kişi` kontenjan göstergesi ve durum rozeti (`Açık`, `ODA DOLU`, `İptal Edildi`) yer alır. Öğrenciler **`Katıl`** / **`Ayrıl`** butonlarını kullanabilir. Ev sahibi **`Odayı İptal Et`** dediğinde oda durumu **`İptal Edildi`** olur, katılma/ayrılma devre dışı bırakılır ve katılımcılara otomatik bildirim gönderilir: *"Katıldığınız '[Oda Adı]' odası ev sahibi tarafından iptal edildi."*
- **Katı Taksonomi & Esnek Ders Oluşturma:** Açık uçlu konu alanı yerine kategoriye bağlı seçimler kullanılır; oda başlığı otomatik oluşturulur:
  - **Spor:** Alt kategori (`Voleybol`, `Tenis`, `Futbol`, `Basketbol`, `Badminton`), seviye (`Keyfine / Başlangıç`, `Orta Seviye`, `Maç`), kontenjan (2–12), tarih/saat ve buluşma noktası.
  - **Ders:** Zorunlu **Bölüm / Program** alanı (ör. `Endüstri Mühendisliği`), hızlı seçim **veya** özel yazılabilen **Ders Adı / Kodu** (ör. `FİZ 101 - Fizik 1`), sınıf (`1. Sınıf`–`4. Sınıf`), mod (`Çalışma Arkadaşı`, `Üst Dönem Destek`), kontenjan (2–12). Başlık otomatik üretilir (ör. `Endüstri Mühendisliği • FİZ 101 • Çalışma Odası`).
  - **Müzik:** Enstrüman (`Gitar`, `Piyano`, `Keman`, `Vokal`, `Ritim`), seviye (`Başlangıç`, `Orta`, `İleri`), mod (`Birlikte Çalışma`, `Mentorluk / Destek`), kontenjan (2–12).
- **Katı Rol Ayrımı:**
  - **Öğrenci:** `Odalar`, `Yeni Oda Aç`, `Bildirimlerim`, `Şikayetlerim` ve `Hakkımızda` görünümlerine erişir; `Moderatör Paneli` tamamen gizlidir.
  - **Moderatör:** `Moderatör Paneli` (`Şikayet Yönetimi` ve `Tüm Kullanıcılar`) ve `Hakkımızda` sekmelerine erişir.
- **Şikayetlerim, Moderatör Kararı ve Otomatik Geri Bildirim:** Her oda kartındaki **`Şikayet Et`** butonuyla bildirim oluşturulabilir. Moderatörler **`Kullanıcıyı Banla ve Sonuçlandır`** veya **`Banlamadan Sonuçlandır`** butonlarıyla kararı ve **Çözüm Notu**'nu kaydeder. Bildiren öğrenciye otomatik bildirim gider:
  - Ban uygulandığında: *"Değerlendirme sonucu: şikayet ettiğiniz kişi banlandı."*
  - Ban uygulanmadığında / doğrulanmadığında: *"Değerlendirme sonucu: şikayetiniz incelendi ve gerçek olmadığı için banlama işlemi yapılmadı."*
- **Kullanıcı Yönetimi (`Tüm Kullanıcılar`):** Kayıtlı öğrenciler (`Ad Soyad`, `Üniversite E-postası`, `Bölüm`, `Durum`: `Aktif` / `Banlandı`) listelenir; tek tıkla **`Banla`** ve **`Banı Kaldır`** uygulanır. Banlanan hesaplar kısıtlama ekranına (*"Hesabınız moderasyon kararıyla askıya alınmıştır."*) yönlendirilir.
- **Hakkımızda Sayfası:** Platformun amacını (**Spor**, **Ders**, **Müzik**), güvenlik önlemlerini ve **Topluluk ve Adil Oyun Kuralları** bölümünü Türkçe olarak sunar.
- **Kalıcı Depolama (`localStorage`):** `kampusle_state_v5` altında tüm veriler korunur; eski sürümler otomatik göç ettirilir.

## Başlangıç Verileri

Uygulama ilk açıldığında aşağıdaki Türkçe örnek verileriyle hazır gelir:

- **9 oda** (`4 Spor`, `3 Ders`, `2 Müzik` — `1` adet geçmiş tarihli **`Süresi Doldu`** örnek oda dahil, `6` açık, `2 ODA DOLU`, toplam `33` katılımcı)
- **10 kayıtlı kullanıcı** (`1 Moderatör`: `selim.yilmaz@ibu.edu.tr`, `8 Aktif` öğrenci — Demo Öğrenci `zeynep.kaya@mcbu.edu.tr` dahil, `1 Banlandı` öğrenci: `okan.demir@mcbu.edu.tr`)
- **2 örnek şikayet kaydı** (`BLD-101` — *Spor / İnceleniyor* — bildiren `Zeynep Kaya`, `BLD-102` — *Ders / Çözümlendi — Doğrulandı (Banlandı)* — bildiren `Ayşe Yılmaz`)
- **3 örnek uygulama içi bildirim** (`2` adet `Zeynep Kaya`, `1` adet `Ayşe Yılmaz`)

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
