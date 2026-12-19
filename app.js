/* ==========================================================================
   kampüsle — Uygulama Mantığı, Demo Verileri ve localStorage Yönetimi
   ========================================================================== */

(() => {
  "use strict";

  const STORAGE_KEY = "kampusle_state_v3";
  const LEGACY_STORAGE_KEYS = ["kampusle_state_v2", "kampusspor_state_v1"];
  const SUPABASE_CONFIG_KEY = "kampusle_supabase_config_v1";
  const LEGACY_SUPABASE_CONFIG_KEY = "kampusspor_supabase_config_v1";

  const CATEGORIES = ["Tümü", "Spor", "Ders", "Müzik"];

  const TAXONOMY = {
    Spor: {
      subLabel: "Alt Kategori",
      subCategories: ["Voleybol", "Tenis", "Futbol", "Basketbol", "Badminton"],
      levels: ["Keyfine / Başlangıç", "Orta Seviye", "Maç"],
    },
    Ders: {
      subLabel: "Ders",
      subCategories: ["Fizik", "Matematik", "Lineer Cebir", "Programlama", "Temel Mühendislik"],
      classes: ["1. Sınıf", "2. Sınıf", "3. Sınıf", "4. Sınıf"],
      modes: ["Çalışma Arkadaşı", "Üst Dönem Destek"],
    },
    Müzik: {
      subLabel: "Enstrüman",
      subCategories: ["Gitar", "Piyano", "Keman", "Vokal", "Ritim"],
      levels: ["Başlangıç", "Orta", "İleri"],
      modes: ["Birlikte Çalışma", "Mentorluk / Destek"],
    },
  };

  const NON_UNI_EMAIL_ERROR =
    "Bu platform yalnızca üniversite öğrencilerine özeldir. Lütfen geçerli bir üniversite/öğrenci e-posta adresi girin.";

  let supabaseClient = null;
  let activeSupabaseConfig = null;
  let authSubscription = null;
  let resendTimerId = null;
  let resendCooldownSec = 0;

  /* ---------- Kategori & Branş İkonları (Temiz Satır İçi SVG) ---------- */
  const CATEGORY_ICONS = {
    Tümü: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/></svg>`,
    Spor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M4.2 10.2c4.4 0 8.5 2.4 10.8 10.4"/><path d="M19.8 10.5c-4.2.5-9.2 3.2-11.8 10.1"/><path d="M9.6 3.3c1.5 3.8 4.6 7.4 11.1 10.2"/></svg>`,
    Ders: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
    Müzik: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`,
  };

  const SPORT_ICONS = {
    Voleybol: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M4.2 10.2c4.4 0 8.5 2.4 10.8 10.4"/><path d="M19.8 10.5c-4.2.5-9.2 3.2-11.8 10.1"/><path d="M9.6 3.3c1.5 3.8 4.6 7.4 11.1 10.2"/></svg>`,
    Tenis: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6c2.6 2.6 2.6 10.2 0 12.8"/><path d="M18.4 5.6c-2.6 2.6-2.6 10.2 0 12.8"/></svg>`,
    Futbol: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="12 7.5 15.8 10.3 14.3 14.8 9.7 14.8 8.2 10.3"/><path d="M12 3v4.5M15.8 10.3l4.6-1.4M14.3 14.8l2.7 3.9M9.7 14.8l-2.7 3.9M8.2 10.3L3.6 8.9"/></svg>`,
    Basketbol: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18"/><path d="M5.6 5.6c3.2 3.2 3.2 9.6 0 12.8"/><path d="M18.4 5.6c-3.2 3.2-3.2 9.6 0 12.8"/></svg>`,
    Badminton: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 16.5l10-10"/><path d="M5 19a2.5 2.5 0 0 1 3.5-3.5A2.5 2.5 0 0 1 5 19z"/><path d="M12.5 6.5l5 5 3-3.5-4.5-4.5-3.5 3z"/></svg>`,
  };

  /* ---------- Başlangıç (Seed) Verileri ---------- */
  function createSeedState() {
    return {
      currentUser: null,
      pendingVerification: null,
      activeView: "rooms",
      nextComplaintNum: 104,
      notifications: [],
      rooms: [
        {
          id: "oda-ders-1",
          category: "Ders",
          subCategory: "FİZ 101",
          department: "Endüstri Mühendisliği",
          course: "FİZ 101 - Fizik",
          title: "Endüstri Mühendisliği • FİZ 101 • Çalışma Odası",
          classLevel: "1. Sınıf",
          mode: "Çalışma Arkadaşı",
          level: "",
          status: "Aktif",
          cancelledAt: "",
          cancelReason: "",
          dateTime: "Salı, 16:00 - 18:00",
          location: "Merkez Kütüphane Grup Çalışma Odası 2",
          capacity: 5,
          note: "Vektörler, kuvvet ve enerji soruları çözeceğiz. Çıkmış vize sorularını getireceğim.",
          host: { name: "Ayşe Yılmaz", email: "ayse.yilmaz@ogr.cbu.edu.tr" },
          participants: [
            { name: "Ayşe Yılmaz", email: "ayse.yilmaz@ogr.cbu.edu.tr" },
            { name: "Efe Kaya", email: "efe.kaya@ogr.cbu.edu.tr" },
            { name: "Zehra Demir", email: "zehra.demir@ogr.cbu.edu.tr" },
          ],
          waitlist: [],
          createdAt: "2026-12-19T08:15:00Z",
        },
        {
          id: "oda-muzik-1",
          category: "Müzik",
          subCategory: "Gitar",
          title: "Başlangıç • Gitar Çalışma Odası",
          level: "Başlangıç",
          mode: "Birlikte Çalışma",
          classLevel: "",
          dateTime: "Çarşamba, 17:30 - 19:00",
          location: "Öğrenci Yaşam Merkezi Müzik Odası 1",
          capacity: 4,
          note: "Temel akor geçişleri ve ritim çalışması yapacağız. Kendi akustik gitarınızı getirmeniz yeterli.",
          host: { name: "Deniz Aksoy", email: "deniz.aksoy@ogr.cbu.edu.tr" },
          participants: [
            { name: "Deniz Aksoy", email: "deniz.aksoy@ogr.cbu.edu.tr" },
            { name: "Nilay Şahin", email: "nilay.sahin@ogr.cbu.edu.tr" },
          ],
          waitlist: [],
          createdAt: "2026-12-19T07:50:00Z",
        },
        {
          id: "oda-voleybol-1",
          category: "Spor",
          subCategory: "Voleybol",
          sport: "Voleybol",
          title: "Pazartesi 17.00 Voleybol Maçı",
          dateTime: "Pazartesi, 17:00 - 18:30",
          location: "Kampüs Açık Spor Sahası",
          level: "Maç",
          classLevel: "",
          mode: "",
          capacity: 6,
          note: "3'er kişilik rotasyonlu maç yapacağız. File ve maç topu hazır.",
          host: { name: "Elif Demir", email: "elif.demir@ogr.cbu.edu.tr" },
          participants: [
            { name: "Elif Demir", email: "elif.demir@ogr.cbu.edu.tr" },
            { name: "Mert Aydın", email: "mert.aydin@ogr.cbu.edu.tr" },
            { name: "Selin Arslan", email: "selin.arslan@ogr.cbu.edu.tr" },
            { name: "Caner Öztürk", email: "caner.ozturk@ogr.cbu.edu.tr" },
            { name: "Ece Yıldız", email: "ece.yildiz@ogr.cbu.edu.tr" },
            { name: "Kaan Şahin", email: "kaan.sahin@ogr.cbu.edu.tr" },
          ],
          waitlist: [
            { name: "Buse Çelik", email: "buse.celik@ogr.cbu.edu.tr" },
          ],
          createdAt: "2026-12-18T11:30:00Z",
        },
        {
          id: "oda-ders-2",
          category: "Ders",
          subCategory: "BİL 201",
          department: "Bilgisayar Mühendisliği",
          course: "BİL 201 - Programlama",
          title: "Bilgisayar Mühendisliği • BİL 201 • Üst Dönem Destek",
          classLevel: "2. Sınıf",
          mode: "Üst Dönem Destek",
          level: "",
          status: "Aktif",
          cancelledAt: "",
          cancelReason: "",
          dateTime: "Perşembe, 13:30 - 15:00",
          location: "Mühendislik Fakültesi Etüt Alanı",
          capacity: 6,
          note: "Algoritma, döngüler ve temel veri yapıları üzerine soru-cevap oturumu.",
          host: { name: "Kerem Yalçın", email: "kerem.yalcin@ogr.cbu.edu.tr" },
          participants: [
            { name: "Kerem Yalçın", email: "kerem.yalcin@ogr.cbu.edu.tr" },
            { name: "Aslı Güler", email: "asli.guler@ogr.cbu.edu.tr" },
            { name: "Yusuf Öz", email: "yusuf.oz@ogr.cbu.edu.tr" },
            { name: "Sinem Kurt", email: "sinem.kurt@ogr.cbu.edu.tr" },
          ],
          waitlist: [],
          createdAt: "2026-12-18T15:20:00Z",
        },
        {
          id: "oda-muzik-2",
          category: "Müzik",
          subCategory: "Vokal",
          title: "Orta • Vokal Mentorluk Odası",
          level: "Orta",
          mode: "Mentorluk / Destek",
          classLevel: "",
          dateTime: "Cuma, 16:00 - 17:30",
          location: "Kültür Merkezi Akustik Prova Salonu",
          capacity: 4,
          note: "Nefes kontrolü, diyafram kullanımı ve iki sesli uyum egzersizleri yapacağız.",
          host: { name: "İrem Tunç", email: "irem.tunc@ogr.cbu.edu.tr" },
          participants: [
            { name: "İrem Tunç", email: "irem.tunc@ogr.cbu.edu.tr" },
            { name: "Cemre Kılıç", email: "cemre.kilic@ogr.cbu.edu.tr" },
            { name: "Doruk Arslan", email: "doruk.arslan@ogr.cbu.edu.tr" },
            { name: "Melike Koç", email: "melike.koc@ogr.cbu.edu.tr" },
          ],
          waitlist: [
            { name: "Oğuzhan Er", email: "oguzhan.er@ogr.cbu.edu.tr" },
          ],
          createdAt: "2026-12-18T17:10:00Z",
        },
        {
          id: "oda-basketbol-1",
          category: "Spor",
          subCategory: "Basketbol",
          sport: "Basketbol",
          title: "Akşam 3x3 Potada Kapışma",
          dateTime: "Salı, 19:00 - 20:30",
          location: "Merkez Kapalı Spor Salonu",
          level: "Orta Seviye",
          classLevel: "",
          mode: "",
          capacity: 6,
          note: "Saha rezervasyonu alındı. Salon ayakkabısı zorunludur.",
          host: { name: "Emre Koç", email: "emre.koc@ogr.cbu.edu.tr" },
          participants: [
            { name: "Emre Koç", email: "emre.koc@ogr.cbu.edu.tr" },
            { name: "Kerem Polat", email: "kerem.polat@ogr.cbu.edu.tr" },
            { name: "Berk Aksoy", email: "berk.aksoy@ogr.cbu.edu.tr" },
            { name: "Arda Doğan", email: "arda.dogan@ogr.cbu.edu.tr" },
            { name: "Tuna Erdem", email: "tuna.erdem@ogr.cbu.edu.tr" },
            { name: "Umut Kurt", email: "umut.kurt@ogr.cbu.edu.tr" },
          ],
          waitlist: [],
          createdAt: "2026-12-18T13:15:00Z",
        },
        {
          id: "oda-tenis-1",
          category: "Spor",
          subCategory: "Tenis",
          sport: "Tenis",
          title: "Sabah Çiftler Tenis Antrenmanı",
          dateTime: "Çarşamba, 08:30 - 10:00",
          location: "Kuzey Kampüs Tenis Kortu 2",
          level: "Orta Seviye",
          classLevel: "",
          mode: "",
          capacity: 4,
          note: "30 dakika ısınma ve ralli, ardından çiftler seti oynayacağız. Toplar benden.",
          host: { name: "Deniz Karaca", email: "deniz.karaca@cbu.edu.tr" },
          participants: [
            { name: "Deniz Karaca", email: "deniz.karaca@cbu.edu.tr" },
            { name: "Ozan Güneş", email: "ozan.gunes@ogr.cbu.edu.tr" },
          ],
          waitlist: [],
          createdAt: "2026-12-18T14:40:00Z",
        },
        {
          id: "oda-futbol-1",
          category: "Spor",
          subCategory: "Futbol",
          sport: "Futbol",
          title: "Fakülte Arası Halı Saha Buluşması",
          dateTime: "Perşembe, 20:00 - 21:30",
          location: "Kampüs Halı Saha A",
          level: "Maç",
          classLevel: "",
          mode: "",
          capacity: 12,
          note: "6'ya 6 dostluk maçı. Kaleci eldiveni ve yedek yeleklerimiz mevcut.",
          host: { name: "Burak Yavuz", email: "burak.yavuz@ogr.cbu.edu.tr" },
          participants: [
            { name: "Burak Yavuz", email: "burak.yavuz@ogr.cbu.edu.tr" },
            { name: "Furkan Özkan", email: "furkan.ozkan@ogr.cbu.edu.tr" },
            { name: "Yiğit Kılıç", email: "yigit.kilic@ogr.cbu.edu.tr" },
            { name: "Onur Yalçın", email: "onur.yalcin@ogr.cbu.edu.tr" },
            { name: "Barış Çetin", email: "baris.cetin@ogr.cbu.edu.tr" },
            { name: "Eren Taş", email: "eren.tas@ogr.cbu.edu.tr" },
            { name: "Alper Şen", email: "alper.sen@ogr.cbu.edu.tr" },
            { name: "Sarp Bulut", email: "sarp.bulut@ogr.cbu.edu.tr" },
            { name: "Tolga Acar", email: "tolga.acar@ogr.cbu.edu.tr" },
          ],
          waitlist: [],
          createdAt: "2026-12-18T16:10:00Z",
        },
        {
          id: "oda-badminton-1",
          category: "Spor",
          subCategory: "Badminton",
          sport: "Badminton",
          title: "Yeni Başlayanlar İçin Badminton",
          dateTime: "Cuma, 15:00 - 16:30",
          location: "Öğrenci Yaşam Merkezi Salonu",
          level: "Keyfine / Başlangıç",
          classLevel: "",
          mode: "",
          capacity: 4,
          note: "Ders çıkışı stres atmalık! 2 adet yedek raket getireceğim.",
          host: { name: "Melis Avcı", email: "melis.avci@ogr.cbu.edu.tr" },
          participants: [
            { name: "Melis Avcı", email: "melis.avci@ogr.cbu.edu.tr" },
            { name: "İlayda Özdemir", email: "ilayda.ozdemir@ogr.cbu.edu.tr" },
          ],
          waitlist: [],
          createdAt: "2026-12-18T18:00:00Z",
        },
        {
          id: "oda-voleybol-2",
          category: "Spor",
          subCategory: "Voleybol",
          sport: "Voleybol",
          title: "Hafta Sonu Keyfine Plaj Voleybolu",
          dateTime: "Cumartesi, 14:00 - 16:00",
          location: "Çim Etkinlik Alanı Kum Sahası",
          level: "Keyfine / Başlangıç",
          classLevel: "",
          mode: "",
          capacity: 8,
          note: "Her seviyeden öğrenci gelebilir. Bol su ve güneş kremi almayı unutmayın!",
          host: { name: "Ceren Tekin", email: "ceren.tekin@ogr.cbu.edu.tr" },
          participants: [
            { name: "Ceren Tekin", email: "ceren.tekin@ogr.cbu.edu.tr" },
            { name: "Duru Korkmaz", email: "duru.korkmaz@ogr.cbu.edu.tr" },
            { name: "Batuhan Er", email: "batuhan.er@ogr.cbu.edu.tr" },
            { name: "Nisa Güler", email: "nisa.guler@ogr.cbu.edu.tr" },
          ],
          waitlist: [],
          createdAt: "2026-12-18T19:20:00Z",
        },
        {
          id: "oda-tenis-2",
          category: "Spor",
          subCategory: "Tenis",
          sport: "Tenis",
          title: "Tekler Ralli & Servis Çalışması",
          dateTime: "Pazar, 10:30 - 12:00",
          location: "Kuzey Kampüs Tenis Kortu 1",
          level: "Keyfine / Başlangıç",
          classLevel: "",
          mode: "",
          capacity: 2,
          note: "Düzenli hafta sonu partneri arıyorum. Yeni başlayanlar da katılabilir.",
          host: { name: "Sude Akın", email: "sude.akin@ogr.cbu.edu.tr" },
          participants: [
            { name: "Sude Akın", email: "sude.akin@ogr.cbu.edu.tr" },
          ],
          waitlist: [],
          createdAt: "2026-12-19T06:45:00Z",
        },
      ],
      complaints: [
        {
          id: "BLD-101",
          category: "Spor",
          target: "Perşembe Halı Saha Maçı — Salih Eren",
          type: "Odaya kayıt olup etkinliğe katılmama",
          description:
            "Odaya ilk gün katılıp yer ayırttı ancak maç saatinden önce bilgi vermeden gelmedi. Yedek sıradaki bir arkadaşımız boş yere bekledi.",
          status: "İnceleniyor",
          resolutionNote: "",
          reviewedBy: "",
          reviewedAt: "",
          reporterName: "Burak Yavuz",
          reporterEmail: "burak.yavuz@ogr.cbu.edu.tr",
          date: "17 Aralık 2026, 22:10",
        },
        {
          id: "BLD-102",
          category: "Ders",
          target: "Endüstri Mühendisliği • FİZ 101 • Çalışma Odası",
          type: "Konu dışı kullanım / amacından sapma",
          description:
            "Çalışma odasına kayıt olan bir katılımcı ders yerine alakasız konular açarak diğer öğrencilerin odaklanmasını engelledi.",
          status: "Doğrulandı",
          resolutionNote:
            "Oda kurucusu ve diğer katılımcılarla görüşülerek durum doğrulandı. İlgili öğrenciye topluluk ilkeleri hatırlatıldı ve uyarı kaydı oluşturuldu.",
          reviewedBy: "kampüsle Moderasyon",
          reviewedAt: "17 Aralık 2026, 09:40",
          reporterName: "Ayşe Yılmaz",
          reporterEmail: "ayse.yilmaz@ogr.cbu.edu.tr",
          date: "16 Aralık 2026, 17:20",
        },
        {
          id: "BLD-103",
          category: "Müzik",
          target: "Kültür Merkezi Prova Salonu Grubu",
          type: "Taşkınlık veya rahatsız edici davranış",
          description:
            "Ortak prova saatinde yan odadaki çalışmayı rahatsız edecek seviyede gürültü yapıldı ve uyarılar dikkate alınmadı.",
          status: "Hatalı Bildirim",
          resolutionNote:
            "Kültür Merkezi sorumlusu ile yapılan kontrolde prova saatinin ve ses seviyesinin izin verilen sınırlar içinde olduğu belirlendi.",
          reviewedBy: "kampüsle Moderasyon",
          reviewedAt: "16 Aralık 2026, 11:15",
          reporterName: "Deniz Aksoy",
          reporterEmail: "deniz.aksoy@ogr.cbu.edu.tr",
          date: "15 Aralık 2026, 18:45",
        },
      ],
    };
  }

  /* ---------- Uygulama Durumu ---------- */
  let state = loadState();
  let selectedCategory = "Tümü";
  let selectedSubCategory = "Tümü";
  let statusFilter = "all"; // all | open | joined
  let searchQuery = "";
  let openDetailRoomId = null;
  let complaintsMode = "user"; // user | moderator
  let complaintStatusFilter = "all";
  let moderatorStatusFilter = "all";
  let cancelTargetRoomId = null;

  /* ---------- Yardımcı Fonksiyonlar ---------- */
  function isRoomCancelled(room) {
    return Boolean(room && room.status === "İptal");
  }

  function extractCourseTitleToken(course) {
    const cleaned = String(course || "").trim();
    if (!cleaned) return "";
    const parts = cleaned.split(/\s+[-–]\s+/);
    if (parts.length >= 2 && parts[0].trim().length <= 18) {
      return parts[0].trim();
    }
    return cleaned;
  }

  function normalizeRoom(room) {
    if (!room || typeof room !== "object") return null;
    const category = TAXONOMY[room.category] ? room.category : "Spor";
    const course = room.course || (category === "Ders" ? room.subCategory || "" : "");
    const department = room.department || "";
    const subCategory =
      category === "Ders"
        ? extractCourseTitleToken(course || room.subCategory || TAXONOMY.Ders.subCategories[0])
        : room.subCategory || room.sport || TAXONOMY[category].subCategories[0];
    return {
      ...room,
      category,
      subCategory,
      department,
      course,
      sport: category === "Spor" ? subCategory : "",
      level: room.level || "",
      classLevel: room.classLevel || "",
      mode: room.mode || "",
      status: room.status === "İptal" ? "İptal" : "Aktif",
      cancelledAt: room.cancelledAt || "",
      cancelReason: room.cancelReason || "",
      participants: Array.isArray(room.participants) ? room.participants : [],
      waitlist: Array.isArray(room.waitlist) ? room.waitlist : [],
    };
  }

  function normalizeComplaint(item) {
    if (!item || typeof item !== "object") return null;
    const validCats = ["Genel", "Spor", "Ders", "Müzik"];
    const validStatuses = ["İnceleniyor", "Doğrulandı", "Hatalı Bildirim", "Kayda Alındı"];
    const category = validCats.includes(item.category) ? item.category : "Genel";
    const status = validStatuses.includes(item.status) ? item.status : "İnceleniyor";
    return {
      ...item,
      category,
      status,
      resolutionNote: item.resolutionNote || "",
      reviewedBy: item.reviewedBy || "",
      reviewedAt: item.reviewedAt || "",
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.rooms) && Array.isArray(parsed.complaints)) {
          return {
            ...parsed,
            rooms: parsed.rooms.map(normalizeRoom).filter(Boolean),
            complaints: parsed.complaints.map(normalizeComplaint).filter(Boolean),
            notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
            currentUser: null,
            pendingVerification: parsed.pendingVerification || null,
          };
        }
      }

      // Eski v2 / KampüsSpor v1 verisi varsa güvenli biçimde göç et
      for (const legacyKey of LEGACY_STORAGE_KEYS) {
        const legacyRaw = localStorage.getItem(legacyKey);
        if (!legacyRaw) continue;
        const legacy = JSON.parse(legacyRaw);
        const seed = createSeedState();
        if (legacy && Array.isArray(legacy.rooms)) {
          const migratedRooms = legacy.rooms.map(normalizeRoom).filter(Boolean);
          const hasDers = migratedRooms.some((r) => r.category === "Ders");
          const hasMuzik = migratedRooms.some((r) => r.category === "Müzik");
          const extraSeedRooms = seed.rooms.filter(
            (r) => (!hasDers && r.category === "Ders") || (!hasMuzik && r.category === "Müzik")
          );
          return {
            ...seed,
            rooms: [...extraSeedRooms, ...migratedRooms],
            complaints:
              Array.isArray(legacy.complaints) && legacy.complaints.length > 0
                ? legacy.complaints.map(normalizeComplaint).filter(Boolean)
                : seed.complaints,
            notifications: Array.isArray(legacy.notifications) ? legacy.notifications : [],
            nextComplaintNum: legacy.nextComplaintNum || seed.nextComplaintNum,
            currentUser: null,
            pendingVerification: legacy.pendingVerification || null,
          };
        }
      }

      return createSeedState();
    } catch {
      return createSeedState();
    }
  }

  function saveState() {
    try {
      // Güvenlik: currentUser localStorage'da oturum kanıtı olarak saklanmaz.
      const toStore = {
        ...state,
        currentUser: null,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
    } catch {
      // Depolama kotası dolu veya erişilemiyor
    }
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function getInitials(name) {
    const parts = String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length === 0) return "ÖĞ";
    if (parts.length === 1) return parts[0].slice(0, 2).toLocaleUpperCase("tr-TR");
    return (parts[0][0] + parts[parts.length - 1][0]).toLocaleUpperCase("tr-TR");
  }

  function getAvatarTone(text) {
    let hash = 0;
    const str = String(text || "");
    for (let i = 0; i < str.length; i += 1) {
      hash = (hash * 31 + str.charCodeAt(i)) | 0;
    }
    return Math.abs(hash) % 5;
  }

  function isValidUniversityEmail(email) {
    const cleaned = String(email || "").trim().toLowerCase();
    // Temel e-posta format kontrolü
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) {
      return false;
    }
    const domain = cleaned.split("@")[1];
    // Üniversite / akademik uzantı kuralları
    if (
      domain.endsWith(".edu.tr") ||
      domain.endsWith(".edu") ||
      domain.endsWith(".ac.tr") ||
      domain.endsWith(".ac.uk") ||
      /\.edu\.[a-z]{2}$/.test(domain) ||
      domain === "ogr.cbu.edu.tr" ||
      domain === "cbu.edu.tr"
    ) {
      return true;
    }
    return false;
  }

  function getCategorySlug(category) {
    if (category === "Müzik") return "muzik";
    return String(category || "spor")
      .toLocaleLowerCase("tr-TR")
      .replaceAll(" ", "-");
  }

  function getSportSlug(sport) {
    return String(sport || "")
      .toLocaleLowerCase("tr-TR")
      .replaceAll(" ", "-");
  }

  function getLevelClass(level) {
    if (level === "Keyfine / Başlangıç" || level === "Başlangıç") return "level-beginner";
    if (level === "Orta Seviye" || level === "Orta") return "level-intermediate";
    return "level-match";
  }

  function generateRoomTitle({ category, subCategory, level, classLevel, mode, department, course }) {
    if (category === "Spor") {
      if (level === "Maç") return `${subCategory} Maç Odası`;
      if (level === "Orta Seviye") return `Orta Seviye • ${subCategory} Çalışması`;
      return `Başlangıç • ${subCategory} Buluşması`;
    }
    if (category === "Ders") {
      const deptLabel = String(department || "").trim() || "Bölüm / Program";
      const courseToken = extractCourseTitleToken(course || subCategory) || "Ders";
      const modeSuffix = mode === "Üst Dönem Destek" ? "Üst Dönem Destek" : "Çalışma Odası";
      return `${deptLabel} • ${courseToken} • ${modeSuffix}`;
    }
    if (category === "Müzik") {
      if (mode === "Mentorluk / Destek") return `${level} • ${subCategory} Mentorluk Odası`;
      return `${level} • ${subCategory} Çalışma Odası`;
    }
    return subCategory || "Kampüs Odası";
  }

  function renderRoomMetaTags(room) {
    const pills = [];
    if (room.category === "Spor" && room.level) {
      pills.push(`<span class="level-tag ${getLevelClass(room.level)}">${escapeHtml(room.level)}</span>`);
    } else if (room.category === "Ders") {
      if (room.department) {
        pills.push(`<span class="meta-tag meta-department">${escapeHtml(room.department)}</span>`);
      }
      if (room.classLevel) {
        pills.push(`<span class="meta-tag meta-class">${escapeHtml(room.classLevel)}</span>`);
      }
      if (room.mode) {
        const supportCls = room.mode === "Üst Dönem Destek" ? "meta-mode-support" : "meta-mode";
        pills.push(`<span class="meta-tag ${supportCls}">${escapeHtml(room.mode)}</span>`);
      }
    } else if (room.category === "Müzik") {
      if (room.level) {
        pills.push(`<span class="level-tag ${getLevelClass(room.level)}">${escapeHtml(room.level)}</span>`);
      }
      if (room.mode) {
        const supportCls = room.mode === "Mentorluk / Destek" ? "meta-mode-support" : "meta-mode";
        pills.push(`<span class="meta-tag ${supportCls}">${escapeHtml(room.mode)}</span>`);
      }
    }
    return pills.join("");
  }

  function getComplaintStatusClass(status) {
    if (status === "Doğrulandı") return "status-verified";
    if (status === "Hatalı Bildirim") return "status-invalid";
    if (status === "Kayda Alındı") return "status-recorded";
    return "status-reviewing";
  }

  function pushNotification({ recipientEmail, type, title, message, roomId = "", complaintId = "" }) {
    if (!recipientEmail) return;
    if (!Array.isArray(state.notifications)) state.notifications = [];
    state.notifications.unshift({
      id: `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      recipientEmail: String(recipientEmail).trim().toLowerCase(),
      type,
      title,
      message,
      roomId,
      complaintId,
      createdAt: formatTurkishNow(),
      read: false,
    });
  }

  function getUserNotifications() {
    if (!state.currentUser || !Array.isArray(state.notifications)) return [];
    const email = state.currentUser.email.toLowerCase();
    return state.notifications.filter((n) => n.recipientEmail === email);
  }

  function formatTurkishNow() {
    return new Intl.DateTimeFormat("tr-TR", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date());
  }

  function isUserInList(list, user) {
    if (!user || !Array.isArray(list)) return false;
    const target = user.email.toLowerCase();
    return list.some((p) => p.email.toLowerCase() === target);
  }

  function isHost(room, user) {
    if (!user || !room || !room.host) return false;
    return room.host.email.toLowerCase() === user.email.toLowerCase();
  }

  function getRoomById(roomId) {
    return state.rooms.find((r) => r.id === roomId) || null;
  }

  /* ---------- Toast Bildirimleri ---------- */
  function showToast(message, variant = "success") {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.className = "toast";
    if (variant === "orange") toast.classList.add("toast-orange");
    if (variant === "danger") toast.classList.add("toast-danger");

    const icon =
      variant === "danger"
        ? `<svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clip-rule="evenodd"/></svg>`
        : `<svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clip-rule="evenodd"/></svg>`;

    toast.innerHTML = `${icon}<span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);

    window.setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(8px)";
      toast.style.transition = "opacity 220ms ease, transform 220ms ease";
      window.setTimeout(() => toast.remove(), 240);
    }, 3400);
  }

  /* ---------- Modal Kontrolü ---------- */
  function openModal(modalId) {
    const el = document.getElementById(modalId);
    if (!el) return;
    el.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (!el) return;
    el.classList.add("hidden");
    if (modalId === "room-detail-modal") {
      openDetailRoomId = null;
    }
    const anyOpen = document.querySelector(".modal-backdrop:not(.hidden)");
    if (!anyOpen) {
      document.body.style.overflow = "";
    }
  }

  /* ---------- Supabase Yapılandırması ve Doğrulama Yardımcıları ---------- */
  function readSavedSupabaseConfig() {
    try {
      const raw =
        localStorage.getItem(SUPABASE_CONFIG_KEY) ||
        localStorage.getItem(LEGACY_SUPABASE_CONFIG_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.url && parsed.anonKey) {
        return { url: String(parsed.url).trim(), anonKey: String(parsed.anonKey).trim() };
      }
      return null;
    } catch {
      return null;
    }
  }

  function resolveSupabaseConfig() {
    const fileCfg = window.KAMPUSLE_CONFIG || window.KAMPUSSPOR_CONFIG || {};
    const fileUrl = String(fileCfg.SUPABASE_URL || "").trim();
    const fileKey = String(fileCfg.SUPABASE_ANON_KEY || "").trim();
    if (fileUrl && fileKey && !fileUrl.includes("PROJE-ID")) {
      return { url: fileUrl, anonKey: fileKey, source: "file" };
    }
    const saved = readSavedSupabaseConfig();
    if (saved) {
      return { ...saved, source: "localStorage" };
    }
    return null;
  }

  function isServiceRoleKey(key) {
    try {
      const parts = String(key || "").split(".");
      if (parts.length !== 3) return false;
      const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
      return payload && payload.role === "service_role";
    } catch {
      return false;
    }
  }

  function isSupabaseUserVerified(user) {
    return Boolean(user && (user.email_confirmed_at || user.confirmed_at));
  }

  function translateAuthError(error) {
    const msg = String(error?.message || error || "").toLowerCase();
    if (msg.includes("token has expired") || msg.includes("otp expired") || msg.includes("expired")) {
      return "Doğrulama kodunun veya bağlantının süresi dolmuş. Lütfen yeni bir kod isteyin.";
    }
    if (msg.includes("invalid") && (msg.includes("token") || msg.includes("otp") || msg.includes("code"))) {
      return "Girilen doğrulama kodu geçersiz. E-postanızdaki en güncel kodu kontrol edin.";
    }
    if (msg.includes("rate limit") || msg.includes("too many requests") || msg.includes("security purposes")) {
      return "Çok sık istek gönderildi. Lütfen kısa bir süre bekleyip tekrar deneyin.";
    }
    if (msg.includes("signups not allowed") || msg.includes("signup is disabled")) {
      return "Supabase panelinde yeni kullanıcı kaydı kapalı görünüyor. Authentication → Providers → Email ayarlarını kontrol edin.";
    }
    if (msg.includes("email not confirmed")) {
      return "E-posta adresiniz henüz doğrulanmadı. Lütfen gelen kutunuzdaki kodu girin veya bağlantıya tıklayın.";
    }
    if (msg.includes("failed to fetch") || msg.includes("networkerror")) {
      return "Supabase sunucusuna ulaşılamadı. İnternet bağlantınızı ve Proje URL bilgisini kontrol edin.";
    }
    if (msg.includes("invalid api key") || msg.includes("invalid jwt")) {
      return "Supabase Anon / Publishable Key geçersiz görünüyor. Lütfen Supabase Ayarları bölümünü kontrol edin.";
    }
    if (msg.includes("redirect") && msg.includes("not allowed")) {
      return "Yönlendirme adresi (Redirect URL) Supabase panelinde izinli değil. Authentication → URL Configuration ayarını kontrol edin.";
    }
    return error?.message || "Kimlik doğrulama sırasında beklenmeyen bir hata oluştu.";
  }

  function getRedirectUrl() {
    if (window.location.protocol === "http:" || window.location.protocol === "https:") {
      return `${window.location.origin}${window.location.pathname}`;
    }
    return undefined;
  }

  function showLoginError(message) {
    const box = document.getElementById("login-error");
    const text = document.getElementById("login-error-text");
    text.textContent = message;
    box.classList.remove("hidden");
  }

  function hideLoginError() {
    document.getElementById("login-error").classList.add("hidden");
  }

  function showVerifyError(message) {
    document.getElementById("verify-success").classList.add("hidden");
    const box = document.getElementById("verify-error");
    const text = document.getElementById("verify-error-text");
    text.textContent = message;
    box.classList.remove("hidden");
  }

  function showVerifySuccess(message) {
    document.getElementById("verify-error").classList.add("hidden");
    const box = document.getElementById("verify-success");
    const text = document.getElementById("verify-success-text");
    text.textContent = message;
    box.classList.remove("hidden");
  }

  function clearVerifyAlerts() {
    document.getElementById("verify-error").classList.add("hidden");
    document.getElementById("verify-success").classList.add("hidden");
  }

  function startResendCooldown(seconds = 60) {
    const btn = document.getElementById("resend-otp-btn");
    if (resendTimerId) window.clearInterval(resendTimerId);
    resendCooldownSec = seconds;

    const updateLabel = () => {
      if (resendCooldownSec > 0) {
        btn.disabled = true;
        btn.textContent = `Tekrar gönder (${resendCooldownSec} sn)`;
      } else {
        btn.disabled = false;
        btn.textContent = "Kodu / Bağlantıyı Tekrar Gönder";
        if (resendTimerId) {
          window.clearInterval(resendTimerId);
          resendTimerId = null;
        }
      }
    };

    updateLabel();
    resendTimerId = window.setInterval(() => {
      resendCooldownSec -= 1;
      updateLabel();
    }, 1000);
  }

  function renderSupabaseStatusUI() {
    const pill = document.getElementById("supabase-status-pill");
    const pillText = document.getElementById("supabase-status-text");
    const unconfNotice = document.getElementById("supabase-unconfigured-notice");
    const fileNotice = document.getElementById("file-protocol-notice");
    const sendBtn = document.getElementById("send-otp-btn");

    const connected = Boolean(supabaseClient);
    pill.classList.toggle("sb-pill-ok", connected);
    pill.classList.toggle("sb-pill-warn", !connected);
    pillText.textContent = connected
      ? "Supabase E-posta Doğrulaması Aktif"
      : "Supabase Bağlantısı Bekleniyor";

    unconfNotice.classList.toggle("hidden", connected);
    fileNotice.classList.toggle("hidden", window.location.protocol !== "file:");
    sendBtn.disabled = !connected;
  }

  function renderAuthStepUI() {
    const loginStep = document.getElementById("login-step");
    const verifyStep = document.getElementById("verify-step");
    const hasPending = Boolean(state.pendingVerification && state.pendingVerification.email);

    loginStep.classList.toggle("hidden", hasPending);
    verifyStep.classList.toggle("hidden", !hasPending);

    if (hasPending) {
      document.getElementById("verify-email-display").textContent = state.pendingVerification.email;
    }
    renderSupabaseStatusUI();
  }

  async function applySupabaseSession(session, showWelcomeToast = false) {
    if (!session || !session.user) {
      state.currentUser = null;
      renderApp();
      return false;
    }

    const user = session.user;
    const email = String(user.email || "").trim().toLowerCase();

    // 1. Üniversite e-postası zorunluluğunu sunucu dönüşünde de kontrol et
    if (!isValidUniversityEmail(email)) {
      if (supabaseClient) {
        await supabaseClient.auth.signOut();
      }
      state.currentUser = null;
      state.pendingVerification = null;
      saveState();
      renderApp();
      showLoginError(NON_UNI_EMAIL_ERROR);
      return false;
    }

    // 2. Supabase e-posta doğrulaması onaylanmadıysa ana panele erişim verme
    if (!isSupabaseUserVerified(user)) {
      const pendingName =
        user.user_metadata?.full_name ||
        state.pendingVerification?.name ||
        email.split("@")[0];
      state.currentUser = null;
      state.pendingVerification = { name: pendingName, email };
      saveState();
      renderApp();
      showVerifyError(
        "E-posta adresiniz henüz Supabase tarafından doğrulanmadı. Lütfen gelen kutunuzdaki kodu girin veya bağlantıya tıklayın."
      );
      return false;
    }

    // Doğrulanmış üniversite öğrencisi — ana panele giriş izni ver
    const displayName =
      String(
        user.user_metadata?.full_name ||
          state.pendingVerification?.name ||
          email.split("@")[0]
      ).trim() || email.split("@")[0];

    state.currentUser = {
      id: user.id,
      name: displayName,
      email,
      emailConfirmedAt: user.email_confirmed_at || user.confirmed_at,
    };
    state.pendingVerification = null;
    state.activeView = state.activeView || "rooms";
    saveState();
    renderApp();

    if (showWelcomeToast) {
      showToast(`E-posta doğrulandı! Hoş geldin, ${displayName}.`);
    }
    return true;
  }

  function consumeUrlAuthErrors() {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const queryParams = new URLSearchParams(window.location.search);
    const errDesc =
      queryParams.get("error_description") || hashParams.get("error_description");
    const errCode = queryParams.get("error") || hashParams.get("error");

    if (errDesc || errCode) {
      const translated = translateAuthError(decodeURIComponent((errDesc || errCode).replace(/\+/g, " ")));
      if (state.pendingVerification) {
        showVerifyError(translated);
      } else {
        showLoginError(translated);
      }
      if (
        window.history &&
        window.history.replaceState &&
        (window.location.protocol === "http:" || window.location.protocol === "https:")
      ) {
        window.history.replaceState({}, document.title, `${window.location.origin}${window.location.pathname}`);
      }
    }
  }

  async function initSupabaseClient() {
    if (authSubscription) {
      authSubscription.unsubscribe();
      authSubscription = null;
    }
    supabaseClient = null;
    activeSupabaseConfig = resolveSupabaseConfig();

    if (!activeSupabaseConfig) {
      renderApp();
      return false;
    }

    if (!window.supabase || typeof window.supabase.createClient !== "function") {
      showLoginError(
        "Supabase istemci kütüphanesi yüklenemedi. İnternet bağlantınızı kontrol edip sayfayı yenileyin."
      );
      renderApp();
      return false;
    }

    if (isServiceRoleKey(activeSupabaseConfig.anonKey)) {
      showLoginError(
        "Güvenlik uyarısı: service_role anahtarı tarayıcıda kullanılamaz. Lütfen Anon / Publishable Key girin."
      );
      renderApp();
      return false;
    }

    try {
      supabaseClient = window.supabase.createClient(
        activeSupabaseConfig.url,
        activeSupabaseConfig.anonKey,
        {
          auth: {
            detectSessionInUrl: true,
            persistSession: true,
            autoRefreshToken: true,
          },
        }
      );
    } catch (err) {
      supabaseClient = null;
      showLoginError(`Supabase bağlantısı kurulamadı: ${translateAuthError(err)}`);
      renderApp();
      return false;
    }

    const { data: listenerData } = supabaseClient.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        state.currentUser = null;
        renderApp();
        return;
      }
      if (event === "SIGNED_IN" || event === "USER_UPDATED" || event === "TOKEN_REFRESHED") {
        const shouldToast = event === "SIGNED_IN" && !state.currentUser;
        // Asenkron çağrıyı güvenli şekilde tetikle
        window.setTimeout(() => {
          applySupabaseSession(session, shouldToast);
        }, 0);
      }
    });
    authSubscription = listenerData?.subscription || null;

    consumeUrlAuthErrors();

    try {
      const { data: sessionData, error: sessionErr } = await supabaseClient.auth.getSession();
      if (sessionErr) {
        showLoginError(translateAuthError(sessionErr));
        renderApp();
        return true;
      }

      if (sessionData?.session) {
        // Sunucudan en güncel doğrulama durumunu çek (önbellekteki veriye körü körüne güvenme)
        const { data: userData, error: userErr } = await supabaseClient.auth.getUser();
        if (!userErr && userData?.user) {
          await applySupabaseSession(
            { ...sessionData.session, user: userData.user },
            false
          );
        } else {
          state.currentUser = null;
          renderApp();
        }
      } else {
        state.currentUser = null;
        renderApp();
      }
    } catch (err) {
      showLoginError(translateAuthError(err));
      renderApp();
    }

    // URL'de magic link parametreleri temizlenmediyse sadece başarılı dönüşten sonra temizle
    if (
      window.history &&
      window.history.replaceState &&
      (window.location.protocol === "http:" || window.location.protocol === "https:") &&
      (window.location.search.includes("code=") || window.location.hash.includes("access_token="))
    ) {
      window.history.replaceState({}, document.title, `${window.location.origin}${window.location.pathname}`);
    }

    return true;
  }

  async function sendVerificationEmail(name, email) {
    if (!supabaseClient) {
      showLoginError(
        "Supabase bağlantısı yapılandırılmamış. Lütfen üstteki \"Supabase Ayarları\" bağlantısından Proje URL ve Anon Key girin."
      );
      return false;
    }

    const redirectTo = getRedirectUrl();
    const options = {
      shouldCreateUser: true,
      data: { full_name: name },
    };
    if (redirectTo) {
      options.emailRedirectTo = redirectTo;
    }

    const { error } = await supabaseClient.auth.signInWithOtp({
      email,
      options,
    });

    if (error) {
      throw error;
    }
    return true;
  }

  /* ---------- Ekran ve Görünüm Geçişleri ---------- */
  function renderAuthStats() {
    const totalRooms = state.rooms.length;
    const openRooms = state.rooms.filter(
      (r) => !isRoomCancelled(r) && r.participants.length < r.capacity
    ).length;
    const totalPlayers = state.rooms.reduce((sum, r) => sum + r.participants.length, 0);

    document.getElementById("auth-stat-rooms").textContent = String(totalRooms);
    document.getElementById("auth-stat-open").textContent = String(openRooms);
    document.getElementById("auth-stat-players").textContent = String(totalPlayers);
  }

  function renderApp() {
    const authScreen = document.getElementById("auth-screen");
    const appShell = document.getElementById("app-shell");

    if (!state.currentUser) {
      authScreen.classList.remove("hidden");
      appShell.classList.add("hidden");
      renderAuthStepUI();
      renderAuthStats();
      return;
    }

    authScreen.classList.add("hidden");
    appShell.classList.remove("hidden");

    // Aktif öğrenci rozeti
    document.getElementById("student-avatar").textContent = getInitials(state.currentUser.name);
    document.getElementById("student-name").textContent = state.currentUser.name;
    document.getElementById("student-email").textContent = state.currentUser.email;

    // Sekme görünürlüğü
    const viewRooms = document.getElementById("view-rooms");
    const viewComplaints = document.getElementById("view-complaints");
    const tabRooms = document.getElementById("tab-rooms");
    const tabComplaints = document.getElementById("tab-complaints");

    const showingComplaints = state.activeView === "complaints";
    viewRooms.classList.toggle("hidden", showingComplaints);
    viewComplaints.classList.toggle("hidden", !showingComplaints);
    tabRooms.classList.toggle("active", !showingComplaints);
    tabComplaints.classList.toggle("active", showingComplaints);

    document.getElementById("complaints-nav-count").textContent = String(state.complaints.length);

    renderDashboardStats();
    renderNotifications();
    renderCancellationBanner();
    renderCategoryFilters();
    renderSubCategoryFilters();
    renderRooms();
    renderComplaintsModeUI();
    renderComplaints();
    renderModeratorPanel();
    renderComplaintSuggestions();

    if (openDetailRoomId) {
      const currentRoom = getRoomById(openDetailRoomId);
      if (currentRoom) {
        renderRoomDetailModal(currentRoom);
      } else {
        closeModal("room-detail-modal");
      }
    }
  }

  function renderNotifications() {
    const list = document.getElementById("notifications-list");
    const badge = document.getElementById("notifications-badge");
    const items = getUserNotifications();
    const unreadCount = items.filter((n) => !n.read).length;

    badge.textContent = String(unreadCount > 99 ? "99+" : unreadCount);
    badge.classList.toggle("hidden", unreadCount === 0);

    if (items.length === 0) {
      list.innerHTML = `<div class="notif-empty">Henüz bir bildiriminiz yok.</div>`;
      return;
    }

    list.innerHTML = items
      .map((item) => {
        const cls = item.type === "complaint_resolved" ? "notif-feedback" : "notif-cancel";
        return `
          <div class="notif-item ${item.read ? "" : "unread"} ${cls}">
            <div class="notif-item-top">
              <span class="notif-item-title">${escapeHtml(item.title)}</span>
              <span class="notif-item-time">${escapeHtml(item.createdAt)}</span>
            </div>
            <div class="notif-item-msg">${escapeHtml(item.message)}</div>
          </div>
        `;
      })
      .join("");
  }

  function renderCancellationBanner() {
    const banner = document.getElementById("cancellation-alert-banner");
    const body = document.getElementById("cancellation-alert-body");
    const unreadCancels = getUserNotifications().filter(
      (n) => !n.read && n.type === "room_cancelled"
    );

    if (unreadCancels.length === 0) {
      banner.classList.add("hidden");
      return;
    }

    if (unreadCancels.length === 1) {
      body.innerHTML = `<strong>${escapeHtml(unreadCancels[0].title)}:</strong> ${escapeHtml(unreadCancels[0].message)}`;
    } else {
      body.innerHTML = `<strong>${unreadCancels.length} yeni oda iptal bildiriminiz var.</strong> Detayları görmek için sağ üstteki bildirim zilini açabilirsiniz.`;
    }
    banner.classList.remove("hidden");
  }

  function renderDashboardStats() {
    const total = state.rooms.length;
    const open = state.rooms.filter(
      (r) => !isRoomCancelled(r) && r.participants.length < r.capacity
    ).length;
    const joined = state.rooms.filter((r) => isUserInList(r.participants, state.currentUser)).length;
    const totalPlayers = state.rooms.reduce((acc, r) => acc + r.participants.length, 0);

    document.getElementById("stat-total-rooms").textContent = String(total);
    document.getElementById("stat-open-rooms").textContent = String(open);
    document.getElementById("stat-joined-rooms").textContent = String(joined);
    document.getElementById("stat-total-players").textContent = String(totalPlayers);
  }

  function renderCategoryFilters() {
    const container = document.getElementById("category-filters");
    container.innerHTML = CATEGORIES.map((category) => {
      const count =
        category === "Tümü"
          ? state.rooms.length
          : state.rooms.filter((r) => r.category === category).length;
      const isActive = selectedCategory === category;
      const catSlug = category === "Tümü" ? "all" : getCategorySlug(category);
      return `
        <button
          type="button"
          class="filter-pill cat-pill-${escapeHtml(catSlug)} ${isActive ? "active" : ""}"
          data-category="${escapeHtml(category)}"
          role="tab"
          aria-selected="${isActive ? "true" : "false"}"
        >
          ${CATEGORY_ICONS[category] || ""}
          <span>${escapeHtml(category)}</span>
          <span class="filter-count">${count}</span>
        </button>
      `;
    }).join("");
  }

  function renderSubCategoryFilters() {
    const container = document.getElementById("subcategory-filters");
    if (selectedCategory === "Tümü" || !TAXONOMY[selectedCategory]) {
      container.classList.add("hidden");
      container.innerHTML = "";
      return;
    }

    const catConfig = TAXONOMY[selectedCategory];
    const catSlug = getCategorySlug(selectedCategory);
    const catRooms = state.rooms.filter((r) => r.category === selectedCategory);

    // Ders kategorisinde özel yazılan ders kodlarını da alt filtrelerde göster
    const dynamicSubs =
      selectedCategory === "Ders"
        ? Array.from(new Set(catRooms.map((r) => r.subCategory).filter(Boolean)))
        : catConfig.subCategories;

    const pills = ["Tümü", ...dynamicSubs].map((sub) => {
      const count =
        sub === "Tümü"
          ? catRooms.length
          : catRooms.filter((r) => r.subCategory === sub).length;
      const isActive = selectedSubCategory === sub;
      return `
        <button
          type="button"
          class="subfilter-pill subcat-${escapeHtml(catSlug)} ${isActive ? "active" : ""}"
          data-subcategory="${escapeHtml(sub)}"
        >
          <span>${escapeHtml(sub)}</span>
          <span class="filter-count">${count}</span>
        </button>
      `;
    });

    const labelText = selectedCategory === "Ders" ? "Ders / Kod" : catConfig.subLabel;
    container.innerHTML = `<span class="subfilter-label">${escapeHtml(labelText)}:</span>${pills.join("")}`;
    container.classList.remove("hidden");
  }

  function getFilteredRooms() {
    const q = searchQuery.trim().toLocaleLowerCase("tr-TR");
    return state.rooms.filter((room) => {
      if (selectedCategory !== "Tümü" && room.category !== selectedCategory) return false;
      if (selectedSubCategory !== "Tümü" && room.subCategory !== selectedSubCategory) return false;

      const isCancelled = isRoomCancelled(room);
      const isFull = room.participants.length >= room.capacity;
      const joined = isUserInList(room.participants, state.currentUser);
      if (statusFilter === "open" && (isFull || isCancelled)) return false;
      if (statusFilter === "joined" && !joined) return false;

      if (q) {
        const haystack = [
          room.title,
          room.category,
          room.subCategory,
          room.department,
          room.course,
          room.location,
          room.dateTime,
          room.level,
          room.classLevel,
          room.mode,
          room.status,
          room.host.name,
          room.host.email,
        ]
          .join(" ")
          .toLocaleLowerCase("tr-TR");
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }

  function renderAvatarStack(participants) {
    const maxVisible = 4;
    const shown = participants.slice(0, maxVisible);
    const extra = participants.length - maxVisible;

    const avatarsHtml = shown
      .map(
        (person) =>
          `<span class="mini-avatar tone-${getAvatarTone(person.email)}" title="${escapeHtml(person.name)}">${escapeHtml(getInitials(person.name))}</span>`
      )
      .join("");

    const moreHtml =
      extra > 0 ? `<span class="mini-avatar mini-avatar-more">+${extra}</span>` : "";

    return `<div class="avatar-stack" aria-label="Katılımcılar">${avatarsHtml}${moreHtml}</div>`;
  }

  function renderRooms() {
    const grid = document.getElementById("rooms-grid");
    const emptyState = document.getElementById("rooms-empty");
    const resultsText = document.getElementById("results-count-text");
    const clearBtn = document.getElementById("clear-filters-btn");

    const filtered = getFilteredRooms();
    const hasFilter =
      selectedCategory !== "Tümü" ||
      selectedSubCategory !== "Tümü" ||
      statusFilter !== "all" ||
      searchQuery.trim() !== "";

    clearBtn.classList.toggle("hidden", !hasFilter);
    resultsText.textContent = hasFilter
      ? `${filtered.length} / ${state.rooms.length} oda gösteriliyor`
      : `Toplam ${filtered.length} oda listeleniyor`;

    if (filtered.length === 0) {
      grid.innerHTML = "";
      emptyState.classList.remove("hidden");
      return;
    }

    emptyState.classList.add("hidden");

    grid.innerHTML = filtered
      .map((room) => {
        const isCancelled = isRoomCancelled(room);
        const count = room.participants.length;
        const isFull = count >= room.capacity;
        const remaining = Math.max(0, room.capacity - count);
        const pct = Math.min(100, Math.round((count / room.capacity) * 100));
        const joined = isUserInList(room.participants, state.currentUser);
        const waitIndex = room.waitlist.findIndex(
          (p) => p.email.toLowerCase() === state.currentUser.email.toLowerCase()
        );
        const isWaitlisted = waitIndex !== -1;
        const hostUser = isHost(room, state.currentUser);

        let actionHtml = "";
        if (isCancelled) {
          actionHtml = `
            <div class="room-actions">
              <button type="button" class="btn btn-full-disabled btn-sm" disabled>
                Oda İptal Edildi
              </button>
              <button type="button" class="btn btn-outline btn-sm" data-action="detail" data-room-id="${escapeHtml(room.id)}">
                Detaylar
              </button>
            </div>
          `;
        } else if (joined) {
          actionHtml = `
            <div class="room-actions">
              <button type="button" class="btn btn-soft-danger btn-sm" data-action="leave" data-room-id="${escapeHtml(room.id)}">
                Odadan Ayrıl
              </button>
              <button type="button" class="btn btn-outline btn-sm" data-action="detail" data-room-id="${escapeHtml(room.id)}">
                Detaylar
              </button>
            </div>
          `;
        } else if (isFull) {
          actionHtml = `
            <div class="room-actions room-actions-full">
              <div class="full-action-row">
                <button type="button" class="btn btn-full-disabled btn-sm" disabled>
                  Odaya Katıl
                </button>
                ${
                  isWaitlisted
                    ? `<button type="button" class="btn btn-soft-orange btn-sm" data-action="leave-waitlist" data-room-id="${escapeHtml(room.id)}">Yedek Sıradan Çık (#${waitIndex + 1})</button>`
                    : `<button type="button" class="btn btn-soft-emerald btn-sm" data-action="join-waitlist" data-room-id="${escapeHtml(room.id)}">Yedek Sıraya Gir</button>`
                }
              </div>
              <button type="button" class="btn btn-outline btn-sm" data-action="detail" data-room-id="${escapeHtml(room.id)}">
                Katılımcıları & Detayları Gör
              </button>
            </div>
          `;
        } else {
          actionHtml = `
            <div class="room-actions">
              <button type="button" class="btn btn-emerald btn-sm" data-action="join" data-room-id="${escapeHtml(room.id)}">
                Odaya Katıl
              </button>
              <button type="button" class="btn btn-outline btn-sm" data-action="detail" data-room-id="${escapeHtml(room.id)}">
                Detaylar
              </button>
            </div>
          `;
        }

        const catSlug = getCategorySlug(room.category);
        const subBadgeHtml =
          room.category === "Spor" && SPORT_ICONS[room.subCategory]
            ? `<span class="sport-badge sport-${escapeHtml(getSportSlug(room.subCategory))}">${SPORT_ICONS[room.subCategory]}<span>${escapeHtml(room.subCategory)}</span></span>`
            : `<span class="subcategory-badge">${escapeHtml(room.subCategory)}</span>`;

        return `
          <article class="room-card cat-card-${escapeHtml(catSlug)} ${isCancelled ? "is-cancelled" : isFull ? "is-full" : ""} ${joined && !isCancelled ? "is-joined" : ""}">
            <div class="room-card-top">
              <div class="room-badge-group">
                <span class="category-badge category-${escapeHtml(catSlug)}">
                  ${CATEGORY_ICONS[room.category] || ""}
                  <span>${escapeHtml(room.category)}</span>
                </span>
                ${subBadgeHtml}
              </div>

              <div class="status-badges">
                ${isCancelled ? `<span class="badge-cancelled">İPTAL</span>` : ""}
                ${!isCancelled && isFull ? `<span class="badge-full">ODA DOLU</span>` : ""}
                ${joined ? `<span class="badge-joined">Katıldın</span>` : ""}
                ${!isCancelled && isWaitlisted ? `<span class="badge-waitlist">Yedek #${waitIndex + 1}</span>` : ""}
                ${hostUser ? `<span class="badge-host">Kurucu</span>` : ""}
              </div>
            </div>

            <h3 class="room-title">${escapeHtml(room.title)}</h3>

            ${
              isCancelled
                ? `<div class="cancel-meta-note">İptal edildi${room.cancelReason ? `: ${escapeHtml(room.cancelReason)}` : ""}</div>`
                : ""
            }

            <div class="room-meta-list">
              <div class="room-meta-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="16" y1="2" x2="16" y2="6"></line>
                  <line x1="8" y1="2" x2="8" y2="6"></line>
                  <line x1="3" y1="10" x2="21" y2="10"></line>
                </svg>
                <span>${escapeHtml(room.dateTime)}</span>
              </div>
              <div class="room-meta-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
                <span>${escapeHtml(room.location)}</span>
              </div>
            </div>

            <div class="room-tags-row">
              <div class="room-meta-pills">
                ${renderRoomMetaTags(room)}
              </div>
              ${
                room.waitlist.length > 0
                  ? `<span class="waitlist-hint">${room.waitlist.length} yedek bekliyor</span>`
                  : ""
              }
            </div>

            <div class="capacity-block">
              <div class="capacity-header">
                <span class="capacity-text">${count} / ${room.capacity} Katılımcı</span>
                <span class="capacity-remaining">
                  ${isCancelled ? "İşleme kapatıldı" : isFull ? "Kontenjan doldu" : `${remaining} kişilik yer var`}
                </span>
              </div>
              <div class="progress-track" aria-hidden="true">
                <div class="progress-fill" style="width: ${pct}%"></div>
              </div>
            </div>

            <div class="room-host-row">
              <div class="host-info">
                <div class="host-label">Oda Kurucusu</div>
                <div class="host-name">${escapeHtml(room.host.name)}</div>
                <div class="host-email">${escapeHtml(room.host.email)}</div>
              </div>
              ${renderAvatarStack(room.participants)}
            </div>

            ${actionHtml}
          </article>
        `;
      })
      .join("");
  }

  function renderRoomDetailModal(room) {
    const isCancelled = isRoomCancelled(room);
    const count = room.participants.length;
    const isFull = count >= room.capacity;
    const joined = isUserInList(room.participants, state.currentUser);
    const waitIndex = room.waitlist.findIndex(
      (p) => p.email.toLowerCase() === state.currentUser.email.toLowerCase()
    );
    const isWaitlisted = waitIndex !== -1;
    const hostUser = isHost(room, state.currentUser);

    const catSlug = getCategorySlug(room.category);
    const detailSubBadge =
      room.category === "Spor" && SPORT_ICONS[room.subCategory]
        ? `<span class="sport-badge sport-${escapeHtml(getSportSlug(room.subCategory))}">${SPORT_ICONS[room.subCategory]}<span>${escapeHtml(room.subCategory)}</span></span>`
        : `<span class="subcategory-badge">${escapeHtml(room.subCategory)}</span>`;

    document.getElementById("detail-modal-head").innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
        <span class="category-badge category-${escapeHtml(catSlug)}">
          ${CATEGORY_ICONS[room.category] || ""}
          <span>${escapeHtml(room.category)}</span>
        </span>
        ${detailSubBadge}
        ${renderRoomMetaTags(room)}
        ${isCancelled ? `<span class="badge-cancelled">İPTAL</span>` : isFull ? `<span class="badge-full">ODA DOLU</span>` : ""}
      </div>
      <h2 id="detail-modal-title">${escapeHtml(room.title)}</h2>
    `;

    const participantsHtml = room.participants
      .map((person) => {
        const personIsHost = person.email.toLowerCase() === room.host.email.toLowerCase();
        const personIsYou = person.email.toLowerCase() === state.currentUser.email.toLowerCase();
        return `
          <div class="roster-item">
            <div class="roster-person">
              <span class="roster-avatar tone-${getAvatarTone(person.email)}">${escapeHtml(getInitials(person.name))}</span>
              <div>
                <div class="roster-name">${escapeHtml(person.name)}</div>
                <div class="roster-email">${escapeHtml(person.email)}</div>
              </div>
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end;">
              ${personIsHost ? `<span class="roster-tag roster-tag-host">Kurucu</span>` : ""}
              ${personIsYou ? `<span class="roster-tag roster-tag-you">Sen</span>` : ""}
            </div>
          </div>
        `;
      })
      .join("");

    const waitlistHtml =
      room.waitlist.length > 0
        ? `
          <div class="roster-section">
            <div class="roster-title">
              <span>Yedek Sıra</span>
              <span>${room.waitlist.length} Öğrenci</span>
            </div>
            <div class="roster-list">
              ${room.waitlist
                .map((person, index) => {
                  const personIsYou =
                    person.email.toLowerCase() === state.currentUser.email.toLowerCase();
                  return `
                    <div class="roster-item">
                      <div class="roster-person">
                        <span class="roster-avatar tone-${getAvatarTone(person.email)}">${escapeHtml(getInitials(person.name))}</span>
                        <div>
                          <div class="roster-name">${escapeHtml(person.name)}</div>
                          <div class="roster-email">${escapeHtml(person.email)}</div>
                        </div>
                      </div>
                      <div style="display:flex;gap:5px;">
                        <span class="roster-tag roster-tag-wait">Sıra #${index + 1}</span>
                        ${personIsYou ? `<span class="roster-tag roster-tag-you">Sen</span>` : ""}
                      </div>
                    </div>
                  `;
                })
                .join("")}
            </div>
          </div>
        `
        : "";

    document.getElementById("detail-modal-body").innerHTML = `
      ${
        isCancelled
          ? `
            <div class="detail-cancelled-banner">
              <strong>Bu oda kurucu tarafından iptal edildi (Durum: İptal).</strong>
              ${room.cancelReason ? `<span><strong>İptal Nedeni:</strong> ${escapeHtml(room.cancelReason)}</span>` : ""}
              ${room.cancelledAt ? `<span class="resolution-meta">İptal Tarihi: ${escapeHtml(room.cancelledAt)}</span>` : ""}
              <span>Yeni katılım, ayrılma ve yedek sıra işlemleri devre dışı bırakılmıştır.</span>
            </div>
          `
          : ""
      }
      <div class="detail-grid">
        <div class="detail-box">
          <span class="detail-box-label">Gün ve Saat</span>
          <span class="detail-box-value">${escapeHtml(room.dateTime)}</span>
        </div>
        <div class="detail-box">
          <span class="detail-box-label">Konum / Kampüs Alanı</span>
          <span class="detail-box-value">${escapeHtml(room.location)}</span>
        </div>
        <div class="detail-box">
          <span class="detail-box-label">Kontenjan</span>
          <span class="detail-box-value">${count} / ${room.capacity} Katılımcı</span>
        </div>
        <div class="detail-box">
          <span class="detail-box-label">Kurucu</span>
          <span class="detail-box-value">${escapeHtml(room.host.name)}</span>
        </div>
      </div>

      ${
        room.note
          ? `<div class="detail-note"><strong>Kurucu Notu:</strong> ${escapeHtml(room.note)}</div>`
          : ""
      }

      <div class="roster-section">
        <div class="roster-title">
          <span>Katılımcı Listesi</span>
          <span>${count} / ${room.capacity} Katılımcı</span>
        </div>
        <div class="roster-list">
          ${participantsHtml || `<p class="field-hint">Henüz katılımcı yok.</p>`}
        </div>
      </div>

      ${waitlistHtml}
    `;

    let primaryBtn = "";
    if (isCancelled) {
      primaryBtn = `<button type="button" class="btn btn-full-disabled" disabled>Oda İptal Edildi</button>`;
    } else if (joined) {
      primaryBtn = `<button type="button" class="btn btn-soft-danger" data-action="leave" data-room-id="${escapeHtml(room.id)}">Odadan Ayrıl</button>`;
    } else if (isFull) {
      primaryBtn = isWaitlisted
        ? `<button type="button" class="btn btn-soft-orange" data-action="leave-waitlist" data-room-id="${escapeHtml(room.id)}">Yedek Sıradan Çık (#${waitIndex + 1})</button>`
        : `<button type="button" class="btn btn-soft-emerald" data-action="join-waitlist" data-room-id="${escapeHtml(room.id)}">Yedek Sıraya Gir</button>`;
    } else {
      primaryBtn = `<button type="button" class="btn btn-emerald" data-action="join" data-room-id="${escapeHtml(room.id)}">Odaya Katıl</button>`;
    }

    document.getElementById("detail-modal-footer").innerHTML = `
      <button type="button" class="btn btn-ghost btn-sm" style="margin-right:auto;" data-action="report-room" data-room-id="${escapeHtml(room.id)}">
        Bu Odayı Bildir
      </button>
      ${
        hostUser && !isCancelled
          ? `<button type="button" class="btn btn-soft-danger btn-sm" data-action="cancel-room" data-room-id="${escapeHtml(room.id)}">Odayı İptal Et</button>`
          : ""
      }
      <button type="button" class="btn btn-outline" data-close-modal="room-detail-modal">Kapat</button>
      ${primaryBtn}
    `;
  }

  function renderComplaintSuggestions() {
    const datalist = document.getElementById("complaint-target-suggestions");
    const items = new Set();
    state.rooms.forEach((room) => {
      items.add(room.title);
      items.add(`${room.title} — ${room.host.name}`);
    });
    datalist.innerHTML = Array.from(items)
      .map((val) => `<option value="${escapeHtml(val)}"></option>`)
      .join("");
  }

  function renderComplaintsModeUI() {
    const userPanel = document.getElementById("complaints-user-panel");
    const modPanel = document.getElementById("complaints-moderator-panel");
    const pendingCount = state.complaints.filter((c) => c.status === "İnceleniyor").length;

    document.getElementById("moderator-pending-count").textContent = String(pendingCount);
    const showingMod = complaintsMode === "moderator";
    userPanel.classList.toggle("hidden", showingMod);
    modPanel.classList.toggle("hidden", !showingMod);

    document.querySelectorAll("#complaints-mode-switch .mode-tab").forEach((tab) => {
      const isActive = tab.dataset.complaintsMode === complaintsMode;
      tab.classList.toggle("active", isActive);
      tab.setAttribute("aria-selected", isActive ? "true" : "false");
    });

    document.querySelectorAll("#complaint-status-filters [data-complaint-filter]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.complaintFilter === complaintStatusFilter);
    });

    document.querySelectorAll("#moderator-status-filters [data-mod-filter]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.modFilter === moderatorStatusFilter);
    });
  }

  function renderComplaints() {
    const list = document.getElementById("complaints-list");
    const badge = document.getElementById("complaints-total-badge");
    const filtered = state.complaints.filter((item) => {
      if (complaintStatusFilter === "all") return true;
      return item.status === complaintStatusFilter;
    });

    badge.textContent =
      complaintStatusFilter === "all"
        ? `${state.complaints.length} Kayıt`
        : `${filtered.length} / ${state.complaints.length} Kayıt`;

    if (filtered.length === 0) {
      list.innerHTML = `<p class="field-hint">Bu filtreye uygun bir bildirim bulunmuyor.</p>`;
      return;
    }

    list.innerHTML = filtered
      .map((item) => {
        const statusCls = getComplaintStatusClass(item.status);
        const cat = item.category || "Genel";
        const catSlug = getCategorySlug(cat);
        const hasFeedback =
          item.status === "Doğrulandı" ||
          item.status === "Hatalı Bildirim" ||
          Boolean(item.resolutionNote);
        const resBoxCls =
          item.status === "Doğrulandı"
            ? "resolution-verified"
            : item.status === "Hatalı Bildirim"
              ? "resolution-invalid"
              : "";
        const feedbackHtml = hasFeedback
          ? `
            <div class="complaint-resolution-box ${resBoxCls}">
              <div class="resolution-head">
                <span>Moderatör Kararı & Geri Bildirim</span>
                <span>${escapeHtml(item.status)}</span>
              </div>
              <p class="resolution-note-text">${escapeHtml(item.resolutionNote || "İnceleme tamamlandı.")}</p>
              ${
                item.reviewedBy || item.reviewedAt
                  ? `<div class="resolution-meta">${escapeHtml(item.reviewedBy || "kampüsle Moderasyon")}${item.reviewedAt ? ` • ${escapeHtml(item.reviewedAt)}` : ""}</div>`
                  : ""
              }
            </div>
          `
          : `<div class="complaint-pending-note">Moderasyon ekibi tarafından inceleniyor; karar ve çözüm notu burada görüntülenecek.</div>`;

        return `
          <article class="complaint-item">
            <div class="complaint-item-top">
              <div>
                <div class="complaint-id">${escapeHtml(item.id)}</div>
                <div class="complaint-target">${escapeHtml(item.target)}</div>
              </div>
              <span class="complaint-status ${statusCls}">
                ${escapeHtml(item.status)}
              </span>
            </div>

            <div class="complaint-pill-row">
              <span class="complaint-cat-pill complaint-cat-${escapeHtml(catSlug)}">${escapeHtml(cat)}</span>
              <span class="complaint-type-pill">${escapeHtml(item.type)}</span>
            </div>
            <p class="complaint-desc">${escapeHtml(item.description)}</p>

            ${feedbackHtml}

            <div class="complaint-meta">
              <span>Bildiren: <strong>${escapeHtml(item.reporterName)}</strong></span>
              <span>${escapeHtml(item.date)}</span>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderModeratorPanel() {
    const total = state.complaints.length;
    const pending = state.complaints.filter((c) => c.status === "İnceleniyor").length;
    const verified = state.complaints.filter((c) => c.status === "Doğrulandı").length;
    const invalid = state.complaints.filter((c) => c.status === "Hatalı Bildirim").length;

    document.getElementById("mod-stat-total").textContent = String(total);
    document.getElementById("mod-stat-pending").textContent = String(pending);
    document.getElementById("mod-stat-verified").textContent = String(verified);
    document.getElementById("mod-stat-invalid").textContent = String(invalid);

    const list = document.getElementById("moderator-complaints-list");
    const filtered = state.complaints.filter((item) => {
      if (moderatorStatusFilter === "all") return true;
      return item.status === moderatorStatusFilter;
    });

    if (filtered.length === 0) {
      list.innerHTML = `<p class="field-hint">Bu filtreye uygun incelenecek bildirim bulunmuyor.</p>`;
      return;
    }

    list.innerHTML = filtered
      .map((item) => {
        const statusCls = getComplaintStatusClass(item.status);
        const cat = item.category || "Genel";
        const catSlug = getCategorySlug(cat);
        return `
          <article class="mod-item">
            <div class="mod-item-details">
              <div class="complaint-item-top">
                <div>
                  <div class="complaint-id">${escapeHtml(item.id)} • Bildiren: ${escapeHtml(item.reporterName)} (${escapeHtml(item.date)})</div>
                  <div class="complaint-target">${escapeHtml(item.target)}</div>
                </div>
                <span class="complaint-status ${statusCls}">${escapeHtml(item.status)}</span>
              </div>
              <div class="complaint-pill-row">
                <span class="complaint-cat-pill complaint-cat-${escapeHtml(catSlug)}">${escapeHtml(cat)}</span>
                <span class="complaint-type-pill">${escapeHtml(item.type)}</span>
              </div>
              <p class="complaint-desc">${escapeHtml(item.description)}</p>
            </div>

            <form class="mod-controls mod-form" data-complaint-id="${escapeHtml(item.id)}" novalidate>
              <div class="mod-controls-row">
                <div class="form-group" style="margin-bottom:0;">
                  <label>Karar / Durum</label>
                  <select name="decision">
                    <option value="İnceleniyor" ${item.status === "İnceleniyor" ? "selected" : ""}>İnceleniyor</option>
                    <option value="Doğrulandı" ${item.status === "Doğrulandı" ? "selected" : ""}>Doğrulandı</option>
                    <option value="Hatalı Bildirim" ${item.status === "Hatalı Bildirim" ? "selected" : ""}>Hatalı Bildirim</option>
                  </select>
                </div>

                <div class="form-group" style="margin-bottom:0;">
                  <label>Çözüm / Geri Bildirim Notu (Bildirene Gösterilir)</label>
                  <textarea
                    name="resolutionNote"
                    rows="2"
                    maxlength="400"
                    placeholder="Örn: İnceleme sonucu durum doğrulandı, gerekli uyarı kaydı oluşturuldu..."
                  >${escapeHtml(item.resolutionNote || "")}</textarea>
                </div>
              </div>

              <div class="mod-actions-row">
                <span class="mod-error-inline" data-mod-error></span>
                <button type="submit" class="btn btn-emerald btn-sm">
                  Kararı Kaydet ve Bildirene İlet
                </button>
              </div>
            </form>
          </article>
        `;
      })
      .join("");
  }

  /* ---------- Eylemler (Odaya Katılma / Ayrılma / Yedek / İptal) ---------- */
  function joinRoom(roomId) {
    const room = getRoomById(roomId);
    if (!room || !state.currentUser) return;
    if (isRoomCancelled(room)) {
      showToast("İptal edilen bir odaya katılınamaz.", "danger");
      return;
    }

    if (isUserInList(room.participants, state.currentUser)) return;
    if (room.participants.length >= room.capacity) {
      showToast("Bu odanın kontenjanı doldu. Dilerseniz yedek sıraya girebilirsiniz.", "orange");
      return;
    }

    // Yedek sıradaysa çıkar
    room.waitlist = room.waitlist.filter(
      (p) => p.email.toLowerCase() !== state.currentUser.email.toLowerCase()
    );

    room.participants.push({
      name: state.currentUser.name,
      email: state.currentUser.email,
    });

    saveState();
    renderApp();
    showToast(`"${room.title}" odasına katıldınız!`);
  }

  function leaveRoom(roomId) {
    const room = getRoomById(roomId);
    if (!room || !state.currentUser) return;
    if (isRoomCancelled(room)) {
      showToast("İptal edilen odada işlem yapılamaz.", "danger");
      return;
    }

    const beforeCount = room.participants.length;
    const wasFull = beforeCount >= room.capacity;

    room.participants = room.participants.filter(
      (p) => p.email.toLowerCase() !== state.currentUser.email.toLowerCase()
    );

    if (room.participants.length === beforeCount) return;

    let promotedStudent = null;
    if (wasFull && room.waitlist.length > 0 && room.participants.length < room.capacity) {
      promotedStudent = room.waitlist.shift();
      room.participants.push(promotedStudent);
    }

    saveState();
    renderApp();

    if (promotedStudent) {
      showToast(
        `Odadan ayrıldınız. Yedek sıradan ${promotedStudent.name} otomatik olarak odaya eklendi.`,
        "orange"
      );
    } else {
      showToast(`"${room.title}" odasından ayrıldınız.`, "orange");
    }
  }

  function joinWaitlist(roomId) {
    const room = getRoomById(roomId);
    if (!room || !state.currentUser) return;
    if (isRoomCancelled(room)) {
      showToast("İptal edilen odada yedek sıraya girilemez.", "danger");
      return;
    }
    if (isUserInList(room.participants, state.currentUser)) return;
    if (isUserInList(room.waitlist, state.currentUser)) return;

    room.waitlist.push({
      name: state.currentUser.name,
      email: state.currentUser.email,
    });

    saveState();
    renderApp();
    showToast(`"${room.title}" için yedek sıraya (#${room.waitlist.length}) eklendiniz.`, "orange");
  }

  function leaveWaitlist(roomId) {
    const room = getRoomById(roomId);
    if (!room || !state.currentUser) return;
    if (isRoomCancelled(room)) {
      showToast("İptal edilen odada işlem yapılamaz.", "danger");
      return;
    }

    room.waitlist = room.waitlist.filter(
      (p) => p.email.toLowerCase() !== state.currentUser.email.toLowerCase()
    );

    saveState();
    renderApp();
    showToast(`"${room.title}" yedek sırasından çıktınız.`, "orange");
  }

  function openCancelRoomModal(roomId) {
    const room = getRoomById(roomId);
    if (!room || !isHost(room, state.currentUser) || isRoomCancelled(room)) return;
    cancelTargetRoomId = roomId;
    const otherParticipantsCount = room.participants.filter(
      (p) => p.email.toLowerCase() !== state.currentUser.email.toLowerCase()
    ).length;
    const summaryEl = document.getElementById("cancel-room-summary");
    summaryEl.innerHTML = `<strong>"${escapeHtml(room.title)}"</strong> odasını iptal etmek üzeresiniz. Oda durumu <strong>İptal</strong> olarak güncellenecek ve kayıtlı <strong>${otherParticipantsCount} katılımcıya</strong>${room.waitlist.length > 0 ? ` (ve ${room.waitlist.length} yedek öğrenciye)` : ""} uygulama içi bildirim gönderilecektir.`;
    document.getElementById("cancel-reason-input").value = "";
    openModal("cancel-room-modal");
  }

  function executeCancelRoom(roomId, reason) {
    const room = getRoomById(roomId);
    if (!room || !state.currentUser || !isHost(room, state.currentUser) || isRoomCancelled(room)) {
      return;
    }

    const cleanedReason = String(reason || "").trim().slice(0, 200);
    room.status = "İptal";
    room.cancelledAt = formatTurkishNow();
    room.cancelReason = cleanedReason;

    const reasonSuffix = cleanedReason ? ` Neden: ${cleanedReason}` : "";
    const hostEmail = state.currentUser.email.toLowerCase();
    const notifiedEmails = new Set();

    // Kayıtlı tüm katılımcılara bildirim gönder
    room.participants.forEach((person) => {
      const email = person.email.toLowerCase();
      if (notifiedEmails.has(email)) return;
      notifiedEmails.add(email);
      if (email === hostEmail) {
        return;
      }
      pushNotification({
        recipientEmail: email,
        type: "room_cancelled",
        title: "Oda İptal Edildi",
        message: `"${room.title}" odası kurucu (${room.host.name}) tarafından iptal edildi.${reasonSuffix}`,
        roomId: room.id,
      });
    });

    // Yedek sıradaki öğrencileri de bilgilendir
    room.waitlist.forEach((person) => {
      const email = person.email.toLowerCase();
      if (notifiedEmails.has(email)) return;
      notifiedEmails.add(email);
      pushNotification({
        recipientEmail: email,
        type: "room_cancelled",
        title: "Yedek Sıradaki Oda İptal Edildi",
        message: `Yedek sırada olduğunuz "${room.title}" odası kurucu (${room.host.name}) tarafından iptal edildi.${reasonSuffix}`,
        roomId: room.id,
      });
    });

    // Kurucunun kendi bildirim zilinde de iptal özet kaydı göster
    const participantNotifCount = Math.max(0, notifiedEmails.size - 1);
    pushNotification({
      recipientEmail: hostEmail,
      type: "room_cancelled",
      title: "Oda İptal Bildirimi Gönderildi",
      message: `"${room.title}" odası "İptal" durumuna alındı ve ${participantNotifCount} katılımcıya bildirim iletildi.${reasonSuffix}`,
      roomId: room.id,
    });

    saveState();
    cancelTargetRoomId = null;
    closeModal("cancel-room-modal");
    renderApp();
    showToast(`Oda iptal edildi ve ${participantNotifCount} katılımcıya bildirim gönderildi.`, "danger");
  }

  function saveModerationDecision(complaintId, decision, resolutionNote, errorEl) {
    const complaint = state.complaints.find((c) => c.id === complaintId);
    if (!complaint || !state.currentUser) return;

    const note = String(resolutionNote || "").trim();
    if (errorEl) errorEl.textContent = "";

    if ((decision === "Doğrulandı" || decision === "Hatalı Bildirim") && note.length < 5) {
      if (errorEl) {
        errorEl.textContent = "Lütfen bildirene iletilecek en az 5 karakterlik bir çözüm/geri bildirim notu girin.";
      }
      return;
    }

    complaint.status = decision;
    complaint.resolutionNote = note;
    complaint.reviewedBy = `${state.currentUser.name} (Moderasyon)`;
    complaint.reviewedAt = formatTurkishNow();

    // Bildirimi gönderen öğrenciye otomatik geri bildirim bildirimi ilet
    pushNotification({
      recipientEmail: complaint.reporterEmail,
      type: "complaint_resolved",
      title: `Bildirim Sonucu: ${decision}`,
      message: `${complaint.id} numaralı bildiriminiz değerlendirildi. ${note ? `Not: ${note}` : ""}`,
      complaintId: complaint.id,
    });

    saveState();
    renderApp();
    showToast(`${complaint.id} için "${decision}" kararı kaydedildi ve ${complaint.reporterName} adlı öğrenciye iletildi.`);
  }

  function reportRoom(roomId) {
    const room = getRoomById(roomId);
    if (!room) return;
    closeModal("room-detail-modal");
    state.activeView = "complaints";
    saveState();
    renderApp();
    const catSelect = document.getElementById("complaint-category");
    if (catSelect && ["Spor", "Ders", "Müzik"].includes(room.category)) {
      catSelect.value = room.category;
    }
    const targetInput = document.getElementById("complaint-target");
    targetInput.value = `${room.title} (${room.host.name})`;
    targetInput.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleRoomAction(action, roomId) {
    if (action === "join") joinRoom(roomId);
    else if (action === "leave") leaveRoom(roomId);
    else if (action === "join-waitlist") joinWaitlist(roomId);
    else if (action === "leave-waitlist") leaveWaitlist(roomId);
    else if (action === "cancel-room") openCancelRoomModal(roomId);
    else if (action === "report-room") reportRoom(roomId);
    else if (action === "detail") {
      const room = getRoomById(roomId);
      if (!room) return;
      openDetailRoomId = roomId;
      renderRoomDetailModal(room);
      openModal("room-detail-modal");
    }
  }

  /* ---------- Olay Dinleyicileri ---------- */
  function bindEvents() {
    // Giriş / Kayıt Formu (Supabase Auth OTP + Sihirli Bağlantı Gönderimi)
    const loginForm = document.getElementById("login-form");
    const sendOtpBtn = document.getElementById("send-otp-btn");

    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      hideLoginError();

      const name = document.getElementById("login-name").value.trim();
      const email = document.getElementById("login-email").value.trim().toLowerCase();

      if (name.length < 2) {
        showLoginError("Lütfen ad ve soyadınızı eksiksiz girin.");
        return;
      }

      if (!isValidUniversityEmail(email)) {
        showLoginError(NON_UNI_EMAIL_ERROR);
        return;
      }

      if (!supabaseClient) {
        showLoginError(
          "Supabase bağlantısı kurulmadı. Lütfen \"Supabase Ayarları\" penceresinden Proje URL ve Anon Key girin."
        );
        return;
      }

      const originalLabel = sendOtpBtn.innerHTML;
      sendOtpBtn.disabled = true;
      sendOtpBtn.innerHTML = `<span>Gönderiliyor...</span>`;

      try {
        await sendVerificationEmail(name, email);
        state.currentUser = null;
        state.pendingVerification = { name, email };
        saveState();
        clearVerifyAlerts();
        document.getElementById("otp-code-input").value = "";
        renderApp();
        showVerifySuccess(
          "Doğrulama kodu ve/veya sihirli bağlantı e-postanıza gönderildi. Lütfen gelen kutunuzu kontrol edin."
        );
        startResendCooldown(60);
        window.setTimeout(() => document.getElementById("otp-code-input").focus(), 60);
      } catch (err) {
        showLoginError(translateAuthError(err));
      } finally {
        sendOtpBtn.innerHTML = originalLabel;
        renderSupabaseStatusUI();
      }
    });

    // OTP Doğrulama Formu
    const verifyOtpForm = document.getElementById("verify-otp-form");
    const verifyOtpBtn = document.getElementById("verify-otp-btn");
    const otpInput = document.getElementById("otp-code-input");

    otpInput.addEventListener("input", () => {
      otpInput.value = otpInput.value.replace(/\D/g, "").slice(0, 8);
    });

    verifyOtpForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      clearVerifyAlerts();

      if (!supabaseClient || !state.pendingVerification?.email) {
        showVerifyError("Doğrulama oturumu bulunamadı. Lütfen e-posta adresinizi yeniden girin.");
        return;
      }

      const token = otpInput.value.replace(/\D/g, "");
      if (token.length < 6 || token.length > 8) {
        showVerifyError("Lütfen e-postanıza gelen 6–8 haneli doğrulama kodunu girin.");
        return;
      }

      const originalText = verifyOtpBtn.innerHTML;
      verifyOtpBtn.disabled = true;
      verifyOtpBtn.innerHTML = `<span>Doğrulanıyor...</span>`;

      try {
        const { data, error } = await supabaseClient.auth.verifyOtp({
          email: state.pendingVerification.email,
          token,
          type: "email",
        });

        if (error) {
          showVerifyError(translateAuthError(error));
          return;
        }

        const verifiedSession = data?.session;
        let verifiedUser = data?.user || verifiedSession?.user;

        // Sunucudan taze kullanıcı bilgisini alıp e-posta onay zamanını doğrula
        const { data: freshUserData } = await supabaseClient.auth.getUser();
        if (freshUserData?.user) {
          verifiedUser = freshUserData.user;
        }

        if (!verifiedSession || !isSupabaseUserVerified(verifiedUser)) {
          showVerifyError(
            "Doğrulama henüz Supabase tarafından onaylanmadı. Lütfen kodu kontrol edin veya e-postadaki bağlantıya tıklayın."
          );
          return;
        }

        await applySupabaseSession({ ...verifiedSession, user: verifiedUser }, true);
      } catch (err) {
        showVerifyError(translateAuthError(err));
      } finally {
        verifyOtpBtn.disabled = false;
        verifyOtpBtn.innerHTML = originalText;
      }
    });

    // Sihirli Bağlantı Sonrası Manuel Kontrol
    const checkBtn = document.getElementById("check-verification-btn");
    checkBtn.addEventListener("click", async () => {
      clearVerifyAlerts();
      if (!supabaseClient) {
        showVerifyError("Supabase bağlantısı bulunamadı.");
        return;
      }
      checkBtn.disabled = true;
      const originalText = checkBtn.textContent;
      checkBtn.textContent = "Kontrol ediliyor...";
      try {
        const { data: sessionData, error: sessionErr } = await supabaseClient.auth.getSession();
        if (sessionErr || !sessionData?.session) {
          showVerifyError(
            "Henüz doğrulanmış bir oturum bulunamadı. E-postanızdaki bağlantıya tıklayın veya 6–8 haneli kodu yukarıya girin."
          );
          return;
        }
        const { data: userData, error: userErr } = await supabaseClient.auth.getUser();
        if (userErr || !userData?.user || !isSupabaseUserVerified(userData.user)) {
          showVerifyError(
            "E-posta adresiniz henüz doğrulanmadı. Lütfen bağlantıyı onayladıktan sonra tekrar deneyin."
          );
          return;
        }
        await applySupabaseSession({ ...sessionData.session, user: userData.user }, true);
      } catch (err) {
        showVerifyError(translateAuthError(err));
      } finally {
        checkBtn.disabled = false;
        checkBtn.textContent = originalText;
      }
    });

    // Kodu / Bağlantıyı Tekrar Gönder
    document.getElementById("resend-otp-btn").addEventListener("click", async () => {
      if (resendCooldownSec > 0 || !state.pendingVerification) return;
      clearVerifyAlerts();
      try {
        await sendVerificationEmail(
          state.pendingVerification.name,
          state.pendingVerification.email
        );
        showVerifySuccess("Yeni doğrulama kodu / bağlantı gönderildi.");
        startResendCooldown(60);
      } catch (err) {
        showVerifyError(translateAuthError(err));
      }
    });

    // Farklı E-posta Kullan
    document.getElementById("change-email-btn").addEventListener("click", async () => {
      if (supabaseClient) {
        try {
          await supabaseClient.auth.signOut();
        } catch {
          // Oturum zaten yoksa yoksay
        }
      }
      if (resendTimerId) {
        window.clearInterval(resendTimerId);
        resendTimerId = null;
      }
      resendCooldownSec = 0;
      const resendBtn = document.getElementById("resend-otp-btn");
      resendBtn.disabled = false;
      resendBtn.textContent = "Kodu / Bağlantıyı Tekrar Gönder";

      state.currentUser = null;
      state.pendingVerification = null;
      saveState();
      clearVerifyAlerts();
      hideLoginError();
      renderApp();
    });

    // Supabase Ayarları Modalı
    document.getElementById("open-supabase-config-btn").addEventListener("click", () => {
      const cfg = resolveSupabaseConfig();
      document.getElementById("sb-url-input").value = cfg?.url || "";
      document.getElementById("sb-anon-key-input").value = cfg?.anonKey || "";
      document.getElementById("sb-config-error").classList.add("hidden");
      openModal("supabase-config-modal");
    });

    document.getElementById("supabase-config-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const errBox = document.getElementById("sb-config-error");
      const errText = document.getElementById("sb-config-error-text");

      const url = document.getElementById("sb-url-input").value.trim().replace(/\/+$/, "");
      const anonKey = document.getElementById("sb-anon-key-input").value.trim();

      if (!/^https:\/\/[a-z0-9.-]+/i.test(url)) {
        errText.textContent = "Lütfen https:// ile başlayan geçerli bir Supabase Proje URL girin.";
        errBox.classList.remove("hidden");
        return;
      }

      if (anonKey.length < 20) {
        errText.textContent = "Lütfen geçerli bir Supabase Anon / Publishable Key girin.";
        errBox.classList.remove("hidden");
        return;
      }

      if (isServiceRoleKey(anonKey)) {
        errText.textContent =
          "Güvenlik uyarısı: service_role anahtarını tarayıcıya girmeyin. Yalnızca Anon / Publishable Key kullanın.";
        errBox.classList.remove("hidden");
        return;
      }

      errBox.classList.add("hidden");
      try {
        localStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify({ url, anonKey }));
      } catch {
        errText.textContent = "Ayarlar tarayıcıya kaydedilemedi.";
        errBox.classList.remove("hidden");
        return;
      }

      closeModal("supabase-config-modal");
      hideLoginError();
      const ok = await initSupabaseClient();
      if (ok) {
        showToast("Supabase bağlantısı etkinleştirildi.");
      }
    });

    document.getElementById("sb-clear-config-btn").addEventListener("click", async () => {
      try {
        localStorage.removeItem(SUPABASE_CONFIG_KEY);
      } catch {
        // yoksay
      }
      if (supabaseClient) {
        try {
          await supabaseClient.auth.signOut();
        } catch {
          // yoksay
        }
      }
      state.currentUser = null;
      state.pendingVerification = null;
      saveState();
      closeModal("supabase-config-modal");
      await initSupabaseClient();
      showToast("Kayıtlı Supabase ayarı temizlendi.", "orange");
    });

    // Çıkış Yap
    document.getElementById("logout-btn").addEventListener("click", async () => {
      if (supabaseClient) {
        try {
          await supabaseClient.auth.signOut();
        } catch {
          // yoksay
        }
      }
      state.currentUser = null;
      state.pendingVerification = null;
      saveState();
      renderApp();
      showToast("Oturumunuz kapatıldı.", "orange");
    });

    // Ana Sayfa / Sekme Geçişleri
    document.getElementById("brand-home-btn").addEventListener("click", () => {
      state.activeView = "rooms";
      saveState();
      renderApp();
    });

    document.querySelectorAll(".nav-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        state.activeView = tab.dataset.view;
        saveState();
        renderApp();
      });
    });

    // Ana Kategori Filtreleri (Tümü, Spor, Ders, Müzik)
    document.getElementById("category-filters").addEventListener("click", (event) => {
      const btn = event.target.closest(".filter-pill");
      if (!btn) return;
      selectedCategory = btn.dataset.category;
      selectedSubCategory = "Tümü";
      renderCategoryFilters();
      renderSubCategoryFilters();
      renderRooms();
    });

    // Alt Kategori Filtreleri (Branş / Ders / Enstrüman)
    document.getElementById("subcategory-filters").addEventListener("click", (event) => {
      const btn = event.target.closest(".subfilter-pill");
      if (!btn) return;
      selectedSubCategory = btn.dataset.subcategory;
      renderSubCategoryFilters();
      renderRooms();
    });

    // Durum Filtreleri
    document.querySelectorAll(".status-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        statusFilter = chip.dataset.statusFilter;
        document.querySelectorAll(".status-chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        renderRooms();
      });
    });

    // Arama
    document.getElementById("room-search-input").addEventListener("input", (event) => {
      searchQuery = event.target.value;
      renderRooms();
    });

    // Filtreleri Temizle
    const clearAllFilters = () => {
      selectedCategory = "Tümü";
      selectedSubCategory = "Tümü";
      statusFilter = "all";
      searchQuery = "";
      document.getElementById("room-search-input").value = "";
      document.querySelectorAll(".status-chip").forEach((c) => {
        c.classList.toggle("active", c.dataset.statusFilter === "all");
      });
      renderCategoryFilters();
      renderSubCategoryFilters();
      renderRooms();
    };

    document.getElementById("clear-filters-btn").addEventListener("click", clearAllFilters);
    document.getElementById("empty-reset-btn").addEventListener("click", clearAllFilters);

    // Oda Kartı ve Detay Modal Eylemleri
    document.getElementById("rooms-grid").addEventListener("click", (event) => {
      const btn = event.target.closest("[data-action]");
      if (!btn) return;
      handleRoomAction(btn.dataset.action, btn.dataset.roomId);
    });

    document.getElementById("room-detail-modal").addEventListener("click", (event) => {
      const btn = event.target.closest("[data-action]");
      if (!btn) return;
      handleRoomAction(btn.dataset.action, btn.dataset.roomId);
    });

    // Bildirim Zili & Paneli
    const notifBtn = document.getElementById("notifications-btn");
    const notifPanel = document.getElementById("notifications-panel");
    notifBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      const willOpen = notifPanel.classList.contains("hidden");
      notifPanel.classList.toggle("hidden", !willOpen);
      notifBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
    });

    document.addEventListener("click", (event) => {
      if (!notifPanel.classList.contains("hidden") && !event.target.closest(".notif-wrap")) {
        notifPanel.classList.add("hidden");
        notifBtn.setAttribute("aria-expanded", "false");
      }
    });

    document.getElementById("notifications-mark-all-btn").addEventListener("click", () => {
      if (!state.currentUser) return;
      const email = state.currentUser.email.toLowerCase();
      state.notifications.forEach((n) => {
        if (n.recipientEmail === email) n.read = true;
      });
      saveState();
      renderNotifications();
      renderCancellationBanner();
    });

    document.getElementById("dismiss-cancel-alert-btn").addEventListener("click", () => {
      if (!state.currentUser) return;
      const email = state.currentUser.email.toLowerCase();
      state.notifications.forEach((n) => {
        if (n.recipientEmail === email && n.type === "room_cancelled") n.read = true;
      });
      saveState();
      renderNotifications();
      renderCancellationBanner();
    });

    // Oda İptal Formu
    document.getElementById("cancel-room-form").addEventListener("submit", (event) => {
      event.preventDefault();
      if (!cancelTargetRoomId) return;
      const reason = document.getElementById("cancel-reason-input").value;
      executeCancelRoom(cancelTargetRoomId, reason);
    });

    // Şikayet Mod Anahtarı & Filtreler
    document.getElementById("complaints-mode-switch").addEventListener("click", (event) => {
      const btn = event.target.closest("[data-complaints-mode]");
      if (!btn) return;
      complaintsMode = btn.dataset.complaintsMode;
      renderComplaintsModeUI();
    });

    document.getElementById("complaint-status-filters").addEventListener("click", (event) => {
      const btn = event.target.closest("[data-complaint-filter]");
      if (!btn) return;
      complaintStatusFilter = btn.dataset.complaintFilter;
      renderComplaintsModeUI();
      renderComplaints();
    });

    document.getElementById("moderator-status-filters").addEventListener("click", (event) => {
      const btn = event.target.closest("[data-mod-filter]");
      if (!btn) return;
      moderatorStatusFilter = btn.dataset.modFilter;
      renderComplaintsModeUI();
      renderModeratorPanel();
    });

    document.getElementById("moderator-complaints-list").addEventListener("submit", (event) => {
      const form = event.target.closest(".mod-form");
      if (!form) return;
      event.preventDefault();
      const complaintId = form.dataset.complaintId;
      const decision = form.elements.decision.value;
      const note = form.elements.resolutionNote.value;
      const errEl = form.querySelector("[data-mod-error]");
      saveModerationDecision(complaintId, decision, note, errEl);
    });

    // Yeni Oda Modalı Taksonomi & Otomatik Başlık Yönetimi
    const readCreateTaxonomy = () => {
      const category = document.getElementById("room-category").value;
      if (category === "Ders") {
        const department = document.getElementById("ders-department").value.trim();
        const course = document.getElementById("ders-course").value.trim();
        return {
          category: "Ders",
          department,
          course,
          subCategory: extractCourseTitleToken(course),
          classLevel: document.getElementById("ders-class").value,
          mode: document.getElementById("ders-mode").value,
          level: "",
        };
      }
      if (category === "Müzik") {
        return {
          category: "Müzik",
          department: "",
          course: "",
          subCategory: document.getElementById("muzik-subcategory").value,
          level: document.getElementById("muzik-level").value,
          mode: document.getElementById("muzik-mode").value,
          classLevel: "",
        };
      }
      return {
        category: "Spor",
        department: "",
        course: "",
        subCategory: document.getElementById("spor-subcategory").value,
        level: document.getElementById("spor-level").value,
        classLevel: "",
        mode: "",
      };
    };

    const syncQuickCourseChips = () => {
      const val = document.getElementById("ders-course").value.trim();
      document.querySelectorAll("#ders-course-chips .quick-chip").forEach((chip) => {
        chip.classList.toggle("active", chip.dataset.courseChip === val);
      });
    };

    const updateAutoTitlePreview = () => {
      const preview = document.getElementById("auto-room-title-preview");
      if (!preview) return;
      preview.textContent = generateRoomTitle(readCreateTaxonomy());
      syncQuickCourseChips();
    };

    const setCreateCategory = (category) => {
      const safeCat = TAXONOMY[category] ? category : "Spor";
      document.getElementById("room-category").value = safeCat;

      document.querySelectorAll("#room-category-chips .category-choice").forEach((btn) => {
        const active = btn.dataset.categoryChoice === safeCat;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-checked", active ? "true" : "false");
      });

      document.getElementById("taxonomy-fields-spor").classList.toggle("hidden", safeCat !== "Spor");
      document.getElementById("taxonomy-fields-ders").classList.toggle("hidden", safeCat !== "Ders");
      document.getElementById("taxonomy-fields-muzik").classList.toggle("hidden", safeCat !== "Müzik");

      updateAutoTitlePreview();
    };

    document.getElementById("room-category-chips").addEventListener("click", (event) => {
      const btn = event.target.closest("[data-category-choice]");
      if (!btn) return;
      setCreateCategory(btn.dataset.categoryChoice);
    });

    document.getElementById("ders-course-chips").addEventListener("click", (event) => {
      const chip = event.target.closest("[data-course-chip]");
      if (!chip) return;
      document.getElementById("ders-course").value = chip.dataset.courseChip;
      updateAutoTitlePreview();
    });

    [
      "spor-subcategory",
      "spor-level",
      "ders-class",
      "ders-mode",
      "muzik-subcategory",
      "muzik-level",
      "muzik-mode",
    ].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("change", updateAutoTitlePreview);
    });

    ["ders-department", "ders-course"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", updateAutoTitlePreview);
        el.addEventListener("change", updateAutoTitlePreview);
      }
    });

    // Yeni Oda Modalı Açma
    const openCreateModal = () => {
      document.getElementById("create-room-error").classList.add("hidden");
      if (selectedCategory !== "Tümü" && TAXONOMY[selectedCategory]) {
        setCreateCategory(selectedCategory);
      } else {
        setCreateCategory(document.getElementById("room-category").value || "Spor");
      }
      openModal("create-room-modal");
      window.setTimeout(() => {
        const focusId =
          document.getElementById("room-category").value === "Ders"
            ? "ders-department"
            : "room-datetime";
        document.getElementById(focusId).focus();
      }, 40);
    };

    document.getElementById("open-create-modal-btn").addEventListener("click", openCreateModal);
    document.getElementById("empty-create-btn").addEventListener("click", openCreateModal);

    // Yeni Oda Oluşturma Formu (Katı Taksonomi + Esnek Ders Alanları + Otomatik Başlık)
    document.getElementById("create-room-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const errBox = document.getElementById("create-room-error");
      const errText = document.getElementById("create-room-error-text");

      const tax = readCreateTaxonomy();
      const catConfig = TAXONOMY[tax.category];
      const dateTime = document.getElementById("room-datetime").value.trim();
      const location = document.getElementById("room-location").value.trim();
      const capacity = Number(document.getElementById("room-capacity").value);
      const note = document.getElementById("room-note").value.trim().slice(0, 160);

      if (!catConfig) {
        errText.textContent = "Lütfen geçerli bir kategori seçin.";
        errBox.classList.remove("hidden");
        return;
      }

      if (tax.category === "Spor") {
        if (!catConfig.subCategories.includes(tax.subCategory) || !catConfig.levels.includes(tax.level)) {
          errText.textContent = "Lütfen geçerli bir spor alt kategorisi ve seviye seçin.";
          errBox.classList.remove("hidden");
          return;
        }
      }

      if (tax.category === "Ders") {
        if (tax.department.length < 2) {
          errText.textContent = "Lütfen zorunlu Bölüm / Program alanını girin (Örn: Endüstri Mühendisliği).";
          errBox.classList.remove("hidden");
          document.getElementById("ders-department").focus();
          return;
        }
        if (tax.course.length < 2) {
          errText.textContent = "Lütfen bir ders seçin veya özel ders adı/kodu yazın (Örn: FİZ 101 - Fizik).";
          errBox.classList.remove("hidden");
          document.getElementById("ders-course").focus();
          return;
        }
        if (!catConfig.classes.includes(tax.classLevel) || !catConfig.modes.includes(tax.mode)) {
          errText.textContent = "Lütfen geçerli bir sınıf ve çalışma modu seçin.";
          errBox.classList.remove("hidden");
          return;
        }
      }

      if (tax.category === "Müzik") {
        if (
          !catConfig.subCategories.includes(tax.subCategory) ||
          !catConfig.levels.includes(tax.level) ||
          !catConfig.modes.includes(tax.mode)
        ) {
          errText.textContent = "Lütfen geçerli bir enstrüman, seviye ve mod seçin.";
          errBox.classList.remove("hidden");
          return;
        }
      }

      if (!dateTime || !location) {
        errText.textContent = "Lütfen gün/saat ve konum/kampüs alanı bilgilerini doldurun.";
        errBox.classList.remove("hidden");
        return;
      }

      if (!Number.isFinite(capacity) || capacity < 2 || capacity > 14) {
        errText.textContent = "Kontenjan 2 ile 14 arasında olmalıdır.";
        errBox.classList.remove("hidden");
        return;
      }

      errBox.classList.add("hidden");

      const title = generateRoomTitle(tax);
      const newRoom = {
        id: `oda-${getCategorySlug(tax.category)}-${Date.now()}`,
        category: tax.category,
        subCategory: tax.subCategory,
        department: tax.department,
        course: tax.course,
        sport: tax.category === "Spor" ? tax.subCategory : "",
        title,
        dateTime,
        location,
        level: tax.level,
        classLevel: tax.classLevel,
        mode: tax.mode,
        status: "Aktif",
        cancelledAt: "",
        cancelReason: "",
        capacity,
        note,
        host: {
          name: state.currentUser.name,
          email: state.currentUser.email,
        },
        participants: [
          {
            name: state.currentUser.name,
            email: state.currentUser.email,
          },
        ],
        waitlist: [],
        createdAt: new Date().toISOString(),
      };

      state.rooms.unshift(newRoom);
      state.activeView = "rooms";
      selectedCategory = "Tümü";
      selectedSubCategory = "Tümü";
      statusFilter = "all";
      searchQuery = "";
      document.getElementById("room-search-input").value = "";
      document.querySelectorAll(".status-chip").forEach((c) => {
        c.classList.toggle("active", c.dataset.statusFilter === "all");
      });

      event.target.reset();
      document.getElementById("room-capacity").value = "6";
      setCreateCategory("Spor");

      saveState();
      closeModal("create-room-modal");
      renderApp();
      showToast(`"${newRoom.title}" açıldı ve 1. katılımcı olarak eklendiniz!`);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    // Şikayet Formu
    document.getElementById("complaint-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const errBox = document.getElementById("complaint-error");
      const errText = document.getElementById("complaint-error-text");

      const category = document.getElementById("complaint-category").value || "Genel";
      const target = document.getElementById("complaint-target").value.trim();
      const type = document.getElementById("complaint-type").value;
      const description = document.getElementById("complaint-description").value.trim();

      if (!target || description.length < 10) {
        errText.textContent =
          "Lütfen şikayet edilen kişi/oda bilgisini ve en az 10 karakterlik bir açıklama girin.";
        errBox.classList.remove("hidden");
        return;
      }

      errBox.classList.add("hidden");

      const nextNum = state.nextComplaintNum || state.complaints.length + 101;
      const newComplaint = {
        id: `BLD-${nextNum}`,
        category,
        target,
        type,
        description,
        status: "İnceleniyor",
        resolutionNote: "",
        reviewedBy: "",
        reviewedAt: "",
        reporterName: state.currentUser.name,
        reporterEmail: state.currentUser.email,
        date: formatTurkishNow(),
      };

      state.nextComplaintNum = nextNum + 1;
      state.complaints.unshift(newComplaint);
      event.target.reset();
      saveState();
      renderApp();
      showToast(`Bildiriminiz (${newComplaint.id}) başarıyla kayda alındı.`);
    });

    // Demo Verilerini Sıfırla
    document.getElementById("reset-demo-btn").addEventListener("click", () => {
      const ok = window.confirm(
        "Tüm odalar, üyelikler ve şikayet kayıtları başlangıç demo verilerine sıfırlansın mı?"
      );
      if (!ok) return;
      const currentUser = state.currentUser;
      state = createSeedState();
      state.currentUser = currentUser;
      clearAllFilters();
      saveState();
      renderApp();
      showToast("Demo verileri başlangıç durumuna döndürüldü.", "orange");
    });

    // Modal Kapatma (Buton + Arka Plan + Escape Tuşu)
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    });

    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (event) => {
        if (event.target === backdrop) {
          closeModal(backdrop.id);
        }
      });
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      document.querySelectorAll(".modal-backdrop:not(.hidden)").forEach((m) => closeModal(m.id));
    });
  }

  /* ---------- Başlat ---------- */
  bindEvents();
  renderApp();
  initSupabaseClient();
})();
