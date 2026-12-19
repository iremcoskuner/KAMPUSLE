# KampüsSpor

**KampüsSpor**, üniversite öğrencilerinin spor partneri bulamadığı için egzersizi erteleme sorununu çözen; enerjik, sade ve mobil uyumlu bir kampüs spor topluluğu uygulamasıdır.

## Öne Çıkan Özellikler

- **Yalnızca Üniversite E-postasıyla Giriş:** `.edu.tr`, `@ogr.cbu.edu.tr`, `@cbu.edu.tr`, `.edu` gibi geçerli üniversite uzantılarıyla giriş yapılır; farklı e-posta adreslerinde Türkçe uyarı gösterilir. Canlı sunum için tek tıkla **Hızlı Öğrenci Girişi (Demo)** bulunur.
- **Spor Odaları ve Filtreleme:** `Tümü`, `Voleybol`, `Tenis`, `Futbol`, `Basketbol` ve `Badminton` filtreleri, arama kutusu, durum filtreleri (`Tümü`, `Müsait`, `Katıldıklarım`) ve kontenjan çubuklarıyla tüm aktif odalar görüntülenir.
- **Oda Katılımı ve Yedek Sıra:** Açık odalara tek tıkla katılıp **Odadan Ayrıl** ile çıkılabilir. Kontenjan dolduğunda **ODA DOLU** rozeti gösterilir ve **Yedek Sıraya Gir** seçeneği sunulur. Dolu odadan biri ayrıldığında yedek sıradaki ilk öğrenci otomatik olarak odaya alınır.
- **Yeni Oda Aç:** Spor türü, oda başlığı, gün/saat, saha/konum, kontenjan (2–14) ve seviye etiketi (`Keyfine / Başlangıç`, `Orta Seviye`, `Maç`) seçilerek yeni oda açılır. Kurucu otomatik olarak 1. katılımcı sayılır.
- **Şikayet Kutusu (Güvenlik ve Fair Play):** Spor amacından sapma, rahatsız edici davranış veya maça katılmama gibi durumlar bildirilebilir. Kayıtlar `İnceleniyor` / `Kayda Alındı` rozetleriyle listelenir.
- **Kalıcı Depolama (`localStorage`):** Sayfa yenilense bile oluşturulan odalar, katılımlar, yedek sıralar ve şikayet kayıtları korunur. İstenildiğinde alt bilgideki **Demo Verilerini Sıfırla** bağlantısıyla başlangıç verilerine dönülebilir.

## Başlangıç Verileri

Uygulama ilk açıldığında aşağıdaki demo verileriyle hazır gelir:

- **7 spor odası** (5 spor türünün tamamı; 2 oda **ODA DOLU** durumunda: Voleybol `6/6` ve Basketbol `6/6`)
- **2 örnek şikayet kaydı** (`BLD-101` — *İnceleniyor*, `BLD-102` — *Kayda Alındı*)

## Çalıştırma

Herhangi bir kurulum veya derleme adımı gerekmez:

1. [index.html](index.html) dosyasını doğrudan tarayıcınızda açabilir **veya**
2. Yerel bir sunucu ile başlatabilirsiniz:

```bash
python -m http.server 8000
```

Ardından tarayıcıda `http://localhost:8000` adresini açın.

## Dosya Yapısı

- `index.html` — Giriş ekranı, ana panel, Şikayet Kutusu ve modal yapıları
- `styles.css` — Turuncu ve zümrüt yeşili vurgulu responsive tasarım sistemi
- `app.js` — Doğrulama, oda/yedek yönetimi, şikayet akışı, demo verileri ve `localStorage` yönetimi
