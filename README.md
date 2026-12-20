# kampüsle

**kampüsle**, doğrulanmış üniversite e-posta adresine (`.edu.tr`) sahip öğrencilerin kampüs içinde **Spor**, **Ders** ve **Müzik** odalarında güvenle bir araya gelmesini sağlayan tam yığın (full-stack) web uygulamasıdır.

---

## Projenin Özeti

Üniversite öğrencileri aynı kampüsü paylaşmalarına rağmen spor yapacak takım arkadaşı, vize/final dönemlerinde çalışma partneri veya müzik grubu kuracak enstrüman arkadaşı bulmakta zorlanır. **kampüsle**, yalnızca kurumsal üniversite e-postasıyla doğrulanan öğrencilerin girebildiği kapalı ve güvenli bir kampüs ağı sunarak bu buluşmaları yapılandırılmış "odalar" üzerinden kolaylaştırır.

### Temel Özellikler
- **Kurumsal E-posta Doğrulaması (`.edu.tr` + 6 Haneli OTP):** Kayıt ve giriş yalnızca üniversite e-posta uzantılarıyla sınırlandırılmıştır.
- **Kategori Bazlı Oda Sistemi:**
  - **Spor:** Voleybol, Tenis, Futbol, Basketbol, Badminton (seviye ve kontenjan seçimi).
  - **Ders:** Bölüm, sınıf düzeyi, ders adı ve çalışma modu (*Çalışma Arkadaşı*, *Üst Dönem Destek*).
  - **Müzik:** Enstrüman, seviye ve çalışma/jam modu.
- **Atomik Kontenjan & Otomatik Süre Dolumu:** Eşzamanlı katılımlarda kontenjan taşmasını önleyen veritabanı işlemi (transaction) ve tarihi geçen odaların otomatik olarak `suresi_doldu` durumuna alınması.
- **Bildirim & Şikayet Yönetimi:** Odaya katılım, oda iptali ve moderasyon kararları için anlık bildirim akışı; kullanıcı şikayet bildirimleri.
- **Rol Bazlı Moderasyon Paneli:** Öğrenci ve Moderatör rolleri; şikayet inceleme, karar verme, kullanıcı askıya alma (ban) ve yasak kaldırma ekranları.
- **1 Tık Demo Girişi:** Kurulum sonrası hızlı inceleme için hazır **Demo Öğrenci** ve **Demo Moderatör** hesapları.

---

## Çözülen Problem

1. **Dağınık İletişim Kanalları:** WhatsApp grupları veya sosyal medya duyurularında kaybolan etkinlik çağrılarını tek bir aranabilir, filtrelenebilir oda akışında toplar.
2. **Güven ve Kimlik Sorunu:** Herkese açık platformlardaki anonim hesaplar yerine doğrulanmış `.edu.tr` e-postası zorunluluğu ile gerçek kampüs öğrencilerini buluşturur.
3. **Kontenjan ve Düzen Takibi:** Oda kapasitesi dolduğunda katılımı otomatik kapatır, etkinlik saati geçtiğinde geçmiş odaları aktif akıştan ayırır ve moderasyon süreciyle topluluk güvenliğini korur.

---

## Kullanılan Teknolojiler

| Katman | Teknoloji |
| --- | --- |
| **Önyüz (Frontend)** | React 19, Vite 8, Tailwind CSS, Radix UI / shadcn/ui, Lucide React |
| **Yönlendirme & Veri** | TanStack Start, TanStack Router (dosya tabanlı), TanStack Query |
| **Sunucu & Doğrulama** | TanStack Server Functions (`createServerFn`), Zod şema doğrulaması |
| **Veritabanı** | Yerel SQLite (`node:sqlite` / `DatabaseSync`, WAL modu) |
| **Kimlik Doğrulama** | Yerel `scrypt` parola özetleme, 6 haneli OTP doğrulama, Token tabanlı oturum |
| **Kod Kalitesi** | ESLint 9 (`eslint-plugin-react-hooks`) |

---

## Sistem Mimarisi

Uygulama, TanStack Start'ın dosya tabanlı yönlendirme ve sunucu fonksiyonları (RPC) mimarisi üzerine kuruludur. Veriler yerel SQLite veritabanında (`data/kampusle.db`) saklanır ve ilk açılışta örnek verilerle otomatik olarak başlatılır.

```text
kampüsle/
├── src/
│   ├── routes/                  # Sayfa ve layout rotaları
│   │   ├── __root.jsx           # Kök HTML belgesi, fontlar ve AuthProvider
│   │   ├── login.jsx            # Giriş sayfası (Öğrenci / Moderatör / Demo)
│   │   ├── register.jsx         # Kurumsal e-posta ile kayıt ve OTP doğrulama
│   │   ├── forgot-password.jsx  # Şifre sıfırlama talebi
│   │   ├── reset-password.jsx   # Şifre sıfırlama onayı
│   │   └── _authed/             # Oturum korumalı uygulama sayfaları
│   │       ├── index.jsx        # Ana oda akışı, arama ve kategori filtreleri
│   │       ├── yeni-oda.jsx     # Yeni oda oluşturma sihirbazı
│   │       ├── profilim.jsx     # Açılan ve katılınan odalar
│   │       ├── bildirimler.jsx  # Bildirim merkezi
│   │       ├── sikayetlerim.jsx # Kullanıcının gönderdiği şikayetler
│   │       ├── hakkimizda.jsx   # Platform hakkında sayfası
│   │       └── moderator/       # Moderatör paneli (şikayetler & kullanıcılar)
│   ├── lib/
│   │   ├── db.server.js         # SQLite şema oluşturma, seed verisi ve CRUD/transaction katmanı
│   │   ├── local-auth.server.js # Parola hashleme (scrypt), OTP ve oturum yönetimi
│   │   ├── local-auth-fns.js    # Kimlik doğrulama sunucu fonksiyonları
│   │   ├── auth-middleware.js   # İstek ve fonksiyon bazlı oturum/Bearer token ara yazılımı
│   │   ├── server-fns.js        # Oda, katılım, profil, şikayet ve bildirim sunucu fonksiyonları
│   │   ├── moderasyon-fns.js    # Moderatör inceleme ve ban işlemleri
│   │   ├── kampusle.js          # Kategori, ders, kurumsal e-posta doğrulama kuralları
│   │   └── kampusle.server.js   # Profil çözümleme ve rol yetkilendirme yardımcıları
│   ├── components/              # Yeniden kullanılabilir UI ve alan bileşenleri
│   └── api/base44Client.js      # Yerel kimlik doğrulama istemci adaptörü
└── package.json
```

### Veri Modeli (`data/kampusle.db`)
- **`users` & `sessions`:** Doğrulanmış kullanıcı hesapları, 6 haneli OTP kodları ve oturum token'ları.
- **`kampus_kullanicilar`:** Öğrenci/moderatör profilleri, üniversite/bölüm bilgileri, hesap durumu (`aktif` / `banlandi`).
- **`odalar`:** Kategori, alt kategori, kontenjan, tarih, buluşma noktası, katılımcı listesi ve oda durumu (`acik`, `dolu`, `iptal`, `suresi_doldu`).
- **`sikayetler` & `bildirimler`:** Moderasyon kayıtları ve kullanıcı bildirimleri.

---

## Kurulum ve Çalıştırma Adımları

### Gereksinimler
- **Node.js `v22.5.0` veya üzeri** (yerleşik `node:sqlite` modülü için gereklidir)
- **npm**

### 1. Depoyu Klonlayın ve Bağımlılıkları Kurun
```bash
git clone https://github.com/iremcoskuner/KAMPUSLE.git
cd KAMPUSLE
npm install
```

### 2. Geliştirme Sunucusunu Başlatın
```bash
npm run dev
```
Uygulama varsayılan olarak **`https://kampusle-sosyal-ag.base44.app/login`** adresinde açılır. İlk çalıştırmada `data/kampusle.db` veritabanı ve demo verileri otomatik oluşturulur.

### 3. Diğer Komutlar
```bash
# Kod kalitesi / lint kontrolü
npm run lint

# Üretim derlemesi (dist/client ve dist/server)
npm run build
```

---

## Demo & Ekran Görüntüleri

- **Yerel Demo Adresi:** `https://kampusle-sosyal-ag.base44.app/login`
- **Hızlı Test:** Giriş ekranında **Demo Öğrenci** veya **Demo Moderatör** butonlarıyla tek tıkla giriş yapabilir ya da `.edu.tr` uzantılı bir adresle kayıt olup ekranda gösterilen 6 haneli doğrulama kodunu girerek yeni hesap oluşturabilirsiniz.

### Ekran Görüntüleri
> *Proje ekran görüntülerini `docs/screenshots/` altına ekleyip aşağıdaki bağlantıları güncelleyebilirsiniz.*

| Ekran | Açıklama |
| --- | --- |
| Giriş & Kayıt | Öğrenci / Moderatör sekmeleri, `.edu.tr` doğrulaması ve demo girişi |
| Ana Oda Akışı | Spor, Ders ve Müzik odalarını listeleme, arama ve tek tıkla katılım |
| Yeni Oda Oluşturma | Kategoriye göre özelleşmiş form ve kontenjan/tarih doğrulaması |
| Moderasyon Paneli | Şikayet inceleme, çözüm notu ekleme ve kullanıcı askıya alma |

---

## Ekip Üyeleri ve Rolleri

| Üye | Rol / Sorumluluk |
| --- | --- |
| **İrem Coşkuner** (`@iremcoskuner`) | Proje Geliştirici — Sistem tasarımı, önyüz ve sunucu geliştirme,sunum|
| **Melis Sude Yıltırak** | Ürün kurgusu, geliştirme, raporlama, sunum |
| **Seher Dağ** | Ürün kurgusu, geliştirme, veri analizi, arayüz testi, sunum |
