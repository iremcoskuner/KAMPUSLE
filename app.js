/* ==========================================================================
   kampüsle — Uygulama Mantığı, Demo Verileri ve localStorage Yönetimi
   ========================================================================== */

(() => {
  "use strict";

  const STORAGE_KEY = "kampusle_state_v7";
  const LEGACY_STORAGE_KEYS = ["kampusle_state_v6", "kampusle_state_v5", "kampusle_state_v4", "kampusle_state_v3", "kampusle_state_v2", "kampusspor_state_v1"];
  const SUPABASE_CONFIG_KEY = "kampusle_supabase_config_v1";
  const LEGACY_SUPABASE_CONFIG_KEY = "kampusspor_supabase_config_v1";
  const REALTIME_CHANNEL_NAME = "kampusle_realtime_v1";
  const POLLING_INTERVAL_MS = 4000;

  const DEFAULT_MODERATOR_DOMAINS = [];
  const DEFAULT_MODERATOR_EMAILS = ["selim.yilmaz@cbu.edu.tr", "moderator@cbu.edu.tr"];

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
    "Yalnızca @cbu.edu.tr veya @ogr.cbu.edu.tr uzantılı kurumsal e-posta adresleriyle giriş yapabilirsiniz.";

  let supabaseClient = null;
  let activeSupabaseConfig = null;
  let authSubscription = null;
  let supabaseRealtimeChannel = null;
  let realtimeSyncTimerId = null;
  let resendTimerId = null;
  let resendCooldownSec = 0;

  const senderTabId = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const broadcastChannel =
    typeof window.BroadcastChannel === "function"
      ? new window.BroadcastChannel(REALTIME_CHANNEL_NAME)
      : null;
  let lastSyncedUpdatedAt = 0;
  let lastKnownRoomExpiredMap = new Map();
  let knownNotifIdsForCurrentUser = new Set();
  let knownNotifUserEmail = "";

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
      nextComplaintNum: 103,
      notifications: [
        {
          id: "ntf-seed-1",
          recipientEmail: "zeynep.kaya@cbu.edu.tr",
          type: "info",
          title: "kampüsle'ye Hoş Geldin!",
          message: "Doğrulanmış üniversite hesabınla Spor, Ders ve Müzik odalarına katılabilir veya kendi odanı açabilirsin.",
          roomId: "",
          complaintId: "",
          createdAt: "19 Aralık 2026, 09:00",
          read: false,
        },
        {
          id: "ntf-seed-2",
          recipientEmail: "zeynep.kaya@cbu.edu.tr",
          type: "info",
          title: "Şikayet Kaydın Alındı (BLD-101)",
          message: "BLD-101 numaralı bildirimin moderasyon ekibine ulaştı. İnceleme tamamlandığında sonuç burada görüntülenecek.",
          roomId: "oda-spor-3",
          complaintId: "BLD-101",
          createdAt: "18 Aralık 2026, 21:35",
          read: false,
        },
        {
          id: "ntf-seed-3",
          recipientEmail: "ayse.yilmaz@cbu.edu.tr",
          type: "complaint_resolved",
          title: "Bildirim Sonucu (BLD-102)",
          message: "Değerlendirme sonucu: şikayet ettiğiniz kişi banlandı. Çözüm Notu: Oda katılımcılarıyla görüşülerek durum doğrulandı ve hesap askıya alındı.",
          roomId: "oda-ders-1",
          complaintId: "BLD-102",
          createdAt: "17 Aralık 2026, 09:40",
          read: false,
        },
      ],
      rooms: [
        {
          id: "oda-ders-1",
          category: "Ders",
          subCategory: "FİZ 101",
          department: "Endüstri Mühendisliği",
          course: "FİZ 101 - Fizik 1",
          title: "Endüstri Mühendisliği • FİZ 101 • Çalışma Odası",
          classLevel: "1. Sınıf",
          mode: "Çalışma Arkadaşı",
          level: "",
          status: "Aktif",
          cancelledAt: "",
          cancelReason: "",
          dateTime: "22 Aralık 2026, 16:00",
          eventAt: "2026-12-22T16:00:00",
          location: "Merkez Kütüphane 2. Kat",
          capacity: 4,
          note: "Vektörler, kuvvet ve enerji soruları çözeceğiz. Çıkmış vize sorularını getireceğim.",
          host: { name: "Ayşe Yılmaz", email: "ayse.yilmaz@cbu.edu.tr" },
          participants: [
            { name: "Ayşe Yılmaz", email: "ayse.yilmaz@cbu.edu.tr" },
            { name: "Efe Kaya", email: "efe.kaya@cbu.edu.tr" },
            { name: "Zehra Demir", email: "zehra.demir@cbu.edu.tr" },
          ],
          waitlist: [],
          createdAt: "2026-12-19T08:15:00Z",
        },
        {
          id: "oda-ders-2",
          category: "Ders",
          subCategory: "MAT 101",
          department: "Makine Mühendisliği",
          course: "MAT 101 - Matematik 1",
          title: "Makine Mühendisliği • MAT 101 • Çalışma Odası",
          classLevel: "1. Sınıf",
          mode: "Çalışma Arkadaşı",
          level: "",
          status: "Aktif",
          cancelledAt: "",
          cancelReason: "",
          dateTime: "23 Aralık 2026, 14:00",
          eventAt: "2026-12-23T14:00:00",
          location: "Merkez Kütüphane 2. Kat",
          capacity: 4,
          note: "Limit ve türev soru çözümü yapacağız. Ders notları hazır.",
          host: { name: "Zeynep Kaya", email: "zeynep.kaya@cbu.edu.tr" },
          participants: [
            { name: "Zeynep Kaya", email: "zeynep.kaya@cbu.edu.tr" },
            { name: "Mert Aydın", email: "mert.aydin@cbu.edu.tr" },
          ],
          waitlist: [],
          createdAt: "2026-12-19T07:20:00Z",
        },
        {
          id: "oda-ders-3",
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
          dateTime: "24 Aralık 2026, 13:30",
          eventAt: "2026-12-24T13:30:00",
          location: "Mühendislik Fakültesi Etüt Alanı",
          capacity: 6,
          note: "Algoritma, döngüler ve temel veri yapıları üzerine soru-cevap oturumu.",
          host: { name: "Kerem Yalçın", email: "kerem.yalcin@cbu.edu.tr" },
          participants: [
            { name: "Kerem Yalçın", email: "kerem.yalcin@cbu.edu.tr" },
            { name: "Aslı Güler", email: "asli.guler@cbu.edu.tr" },
            { name: "Yusuf Öz", email: "yusuf.oz@cbu.edu.tr" },
            { name: "Zeynep Kaya", email: "zeynep.kaya@cbu.edu.tr" },
          ],
          waitlist: [],
          createdAt: "2026-12-18T15:20:00Z",
        },
        {
          id: "oda-spor-1",
          category: "Spor",
          subCategory: "Voleybol",
          sport: "Voleybol",
          title: "Voleybol • Maç",
          dateTime: "21 Aralık 2026, 17:00",
          eventAt: "2026-12-21T17:00:00",
          location: "Kampüs Açık Spor Sahası",
          level: "Maç",
          classLevel: "",
          mode: "",
          status: "Aktif",
          cancelledAt: "",
          cancelReason: "",
          capacity: 6,
          note: "3'er kişilik rotasyonlu maç yapacağız. File ve maç topu hazır.",
          host: { name: "Elif Demir", email: "elif.demir@cbu.edu.tr" },
          participants: [
            { name: "Elif Demir", email: "elif.demir@cbu.edu.tr" },
            { name: "Mert Aydın", email: "mert.aydin@cbu.edu.tr" },
            { name: "Selin Arslan", email: "selin.arslan@cbu.edu.tr" },
            { name: "Caner Öztürk", email: "caner.ozturk@cbu.edu.tr" },
            { name: "Ece Yıldız", email: "ece.yildiz@cbu.edu.tr" },
            { name: "Kaan Şahin", email: "kaan.sahin@cbu.edu.tr" },
          ],
          waitlist: [
            { name: "Buse Çelik", email: "buse.celik@cbu.edu.tr" },
          ],
          createdAt: "2026-12-18T11:30:00Z",
        },
        {
          id: "oda-spor-2",
          category: "Spor",
          subCategory: "Tenis",
          sport: "Tenis",
          title: "Tenis • Orta Seviye",
          dateTime: "23 Aralık 2026, 08:30",
          eventAt: "2026-12-23T08:30:00",
          location: "Kuzey Kampüs Tenis Kortu 2",
          level: "Orta Seviye",
          classLevel: "",
          mode: "",
          status: "Aktif",
          cancelledAt: "",
          cancelReason: "",
          capacity: 4,
          note: "30 dakika ısınma ve ralli, ardından çiftler seti oynayacağız. Toplar benden.",
          host: { name: "Deniz Karaca", email: "deniz.karaca@cbu.edu.tr" },
          participants: [
            { name: "Deniz Karaca", email: "deniz.karaca@cbu.edu.tr" },
            { name: "Ozan Güneş", email: "ozan.gunes@cbu.edu.tr" },
          ],
          waitlist: [],
          createdAt: "2026-12-18T14:40:00Z",
        },
        {
          id: "oda-spor-3",
          category: "Spor",
          subCategory: "Futbol",
          sport: "Futbol",
          title: "Futbol • Maç",
          dateTime: "24 Aralık 2026, 20:00",
          eventAt: "2026-12-24T20:00:00",
          location: "Kampüs Halı Saha A",
          level: "Maç",
          classLevel: "",
          mode: "",
          status: "Aktif",
          cancelledAt: "",
          cancelReason: "",
          capacity: 12,
          note: "6'ya 6 dostluk maçı. Kaleci eldiveni ve yedek yeleklerimiz mevcut.",
          host: { name: "Burak Yavuz", email: "burak.yavuz@cbu.edu.tr" },
          participants: [
            { name: "Burak Yavuz", email: "burak.yavuz@cbu.edu.tr" },
            { name: "Salih Eren", email: "salih.eren@cbu.edu.tr" },
            { name: "Yiğit Kılıç", email: "yigit.kilic@cbu.edu.tr" },
            { name: "Onur Yalçın", email: "onur.yalcin@cbu.edu.tr" },
            { name: "Barış Çetin", email: "baris.cetin@cbu.edu.tr" },
            { name: "Eren Taş", email: "eren.tas@cbu.edu.tr" },
            { name: "Alper Şen", email: "alper.sen@cbu.edu.tr" },
            { name: "Sarp Bulut", email: "sarp.bulut@cbu.edu.tr" },
          ],
          waitlist: [],
          createdAt: "2026-12-18T16:10:00Z",
        },
        {
          id: "oda-muzik-1",
          category: "Müzik",
          subCategory: "Gitar",
          title: "Başlangıç • Gitar Çalışma Odası",
          level: "Başlangıç",
          mode: "Birlikte Çalışma",
          classLevel: "",
          status: "Aktif",
          cancelledAt: "",
          cancelReason: "",
          dateTime: "23 Aralık 2026, 17:30",
          eventAt: "2026-12-23T17:30:00",
          location: "Öğrenci Yaşam Merkezi Müzik Odası 1",
          capacity: 4,
          note: "Temel akor geçişleri ve ritim çalışması yapacağız. Kendi akustik gitarınızı getirmeniz yeterli.",
          host: { name: "Deniz Aksoy", email: "deniz.aksoy@cbu.edu.tr" },
          participants: [
            { name: "Deniz Aksoy", email: "deniz.aksoy@cbu.edu.tr" },
            { name: "Nilay Şahin", email: "nilay.sahin@cbu.edu.tr" },
          ],
          waitlist: [],
          createdAt: "2026-12-19T07:50:00Z",
        },
        {
          id: "oda-muzik-2",
          category: "Müzik",
          subCategory: "Vokal",
          title: "Orta • Vokal Mentorluk Odası",
          level: "Orta",
          mode: "Mentorluk / Destek",
          classLevel: "",
          status: "Aktif",
          cancelledAt: "",
          cancelReason: "",
          dateTime: "25 Aralık 2026, 16:00",
          eventAt: "2026-12-25T16:00:00",
          location: "Kültür Merkezi Akustik Prova Salonu",
          capacity: 4,
          note: "Nefes kontrolü, diyafram kullanımı ve iki sesli uyum egzersizleri yapacağız.",
          host: { name: "İrem Tunç", email: "irem.tunc@cbu.edu.tr" },
          participants: [
            { name: "İrem Tunç", email: "irem.tunc@cbu.edu.tr" },
            { name: "Cemre Kılıç", email: "cemre.kilic@cbu.edu.tr" },
            { name: "Doruk Arslan", email: "doruk.arslan@cbu.edu.tr" },
            { name: "Melike Koç", email: "melike.koc@cbu.edu.tr" },
          ],
          waitlist: [
            { name: "Oğuzhan Er", email: "oguzhan.er@cbu.edu.tr" },
          ],
          createdAt: "2026-12-18T17:10:00Z",
        },
        {
          id: "oda-spor-gecmis",
          category: "Spor",
          subCategory: "Masa Tenisi",
          sport: "Masa Tenisi",
          title: "Masa Tenisi • Keyfine / Başlangıç",
          level: "Keyfine / Başlangıç",
          classLevel: "",
          mode: "",
          status: "Aktif",
          cancelledAt: "",
          cancelReason: "",
          dateTime: "18 Aralık 2026, 14:00",
          eventAt: "2026-12-18T14:00:00",
          location: "Öğrenci Yaşam Merkezi Masa Tenisi Alanı",
          capacity: 4,
          note: "Ders arası hızlı masa tenisi buluşması.",
          host: { name: "Zeynep Kaya", email: "zeynep.kaya@cbu.edu.tr" },
          participants: [
            { name: "Zeynep Kaya", email: "zeynep.kaya@cbu.edu.tr" },
            { name: "Mert Aydın", email: "mert.aydin@cbu.edu.tr" },
          ],
          waitlist: [],
          createdAt: "2026-12-17T10:00:00Z",
        },
      ],
      users: [
        {
          id: "kln-mod-1",
          name: "Selim Yılmaz",
          email: "selim.yilmaz@cbu.edu.tr",
          department: "Öğrenci İşleri ve Moderasyon",
          role: "Moderatör",
          status: "Aktif",
          banReason: "",
          joinedAt: "01 Eylül 2026",
        },
        {
          id: "kln-ogr-demo",
          name: "Zeynep Kaya",
          email: "zeynep.kaya@cbu.edu.tr",
          department: "Makine Mühendisliği",
          role: "Öğrenci",
          status: "Aktif",
          banReason: "",
          joinedAt: "08 Eylül 2026",
        },
        {
          id: "kln-ogr-1",
          name: "Ayşe Yılmaz",
          email: "ayse.yilmaz@cbu.edu.tr",
          department: "Endüstri Mühendisliği",
          role: "Öğrenci",
          status: "Aktif",
          banReason: "",
          joinedAt: "10 Eylül 2026",
        },
        {
          id: "kln-ogr-2",
          name: "Burak Yavuz",
          email: "burak.yavuz@cbu.edu.tr",
          department: "İnşaat Mühendisliği",
          role: "Öğrenci",
          status: "Aktif",
          banReason: "",
          joinedAt: "12 Eylül 2026",
        },
        {
          id: "kln-ogr-3",
          name: "Deniz Aksoy",
          email: "deniz.aksoy@cbu.edu.tr",
          department: "Mimarlık",
          role: "Öğrenci",
          status: "Aktif",
          banReason: "",
          joinedAt: "14 Eylül 2026",
        },
        {
          id: "kln-ogr-4",
          name: "Elif Demir",
          email: "elif.demir@cbu.edu.tr",
          department: "Elektrik-Elektronik Mühendisliği",
          role: "Öğrenci",
          status: "Aktif",
          banReason: "",
          joinedAt: "18 Eylül 2026",
        },
        {
          id: "kln-ogr-5",
          name: "İrem Tunç",
          email: "irem.tunc@cbu.edu.tr",
          department: "Müzik Bölümü",
          role: "Öğrenci",
          status: "Aktif",
          banReason: "",
          joinedAt: "25 Eylül 2026",
        },
        {
          id: "kln-ogr-6",
          name: "Kerem Yalçın",
          email: "kerem.yalcin@cbu.edu.tr",
          department: "Bilgisayar Mühendisliği",
          role: "Öğrenci",
          status: "Aktif",
          banReason: "",
          joinedAt: "02 Ekim 2026",
        },
        {
          id: "kln-ogr-7",
          name: "Salih Eren",
          email: "salih.eren@cbu.edu.tr",
          department: "İşletme",
          role: "Öğrenci",
          status: "Aktif",
          banReason: "",
          joinedAt: "09 Ekim 2026",
        },
        {
          id: "kln-ogr-8",
          name: "Okan Demir",
          email: "okan.demir@cbu.edu.tr",
          department: "Endüstri Mühendisliği",
          role: "Öğrenci",
          status: "Banlandı",
          banReason: "Tekrarlayan rahatsız edici davranış nedeniyle topluluk erişimi askıya alındı.",
          joinedAt: "15 Ekim 2026",
        },
      ],
      complaints: [
        {
          id: "BLD-101",
          category: "Spor",
          target: "Futbol • Maç — Salih Eren",
          reportedUserEmail: "salih.eren@cbu.edu.tr",
          type: "Buluşmaya Gelmedi",
          description:
            "Perşembe halı saha maçına kayıt olup yer ayırttı ancak maç saatinde bilgi vermeden gelmedi. Yedek sıradaki bir arkadaşımız boş yere bekledi.",
          status: "İnceleniyor",
          outcome: "",
          banApplied: false,
          resolutionNote: "",
          reviewedBy: "",
          reviewedAt: "",
          reporterName: "Zeynep Kaya",
          reporterEmail: "zeynep.kaya@cbu.edu.tr",
          date: "18 Aralık 2026, 21:30",
        },
        {
          id: "BLD-102",
          category: "Ders",
          target: "Endüstri Mühendisliği • FİZ 101 • Çalışma Odası",
          reportedUserEmail: "okan.demir@cbu.edu.tr",
          type: "Konu Dışı / Uygunsuz Oda",
          description:
            "Çalışma odasına kayıt olan bir katılımcı ders yerine alakasız konular açarak diğer öğrencilerin odaklanmasını engelledi.",
          status: "Çözümlendi",
          outcome: "Doğrulandı",
          banApplied: true,
          resolutionNote:
            "Oda kurucusu ve diğer katılımcılarla görüşülerek durum doğrulandı. Tekrarlayan ihlal nedeniyle ilgili hesap askıya alındı.",
          reviewedBy: "Selim Yılmaz (Moderatör)",
          reviewedAt: "17 Aralık 2026, 09:40",
          reporterName: "Ayşe Yılmaz",
          reporterEmail: "ayse.yilmaz@cbu.edu.tr",
          date: "16 Aralık 2026, 17:20",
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
  let moderatorSubTab = "complaints"; // complaints | users
  let complaintStatusFilter = "all";
  let moderatorStatusFilter = "all";
  let usersStatusFilter = "all";
  let usersSearchQuery = "";
  let cancelTargetRoomId = null;
  let loginRoleTab = "student"; // student | moderator

  /* ---------- Rol ve Kullanıcı Yardımcıları ---------- */
  function getConfiguredModeratorDomains() {
    const cfg = window.KAMPUSLE_CONFIG || {};
    const list = Array.isArray(cfg.MODERATOR_DOMAINS) ? cfg.MODERATOR_DOMAINS : DEFAULT_MODERATOR_DOMAINS;
    return list.map((d) => String(d || "").trim().toLowerCase().replace(/^@/, "")).filter(Boolean);
  }

  function getConfiguredModeratorEmails() {
    const cfg = window.KAMPUSLE_CONFIG || {};
    const list = Array.isArray(cfg.MODERATOR_EMAILS) ? cfg.MODERATOR_EMAILS : [];
    const merged = [...DEFAULT_MODERATOR_EMAILS, ...list];
    return Array.from(
      new Set(merged.map((e) => String(e || "").trim().toLowerCase()).filter(Boolean))
    );
  }

  function isModeratorEmail(email) {
    const cleaned = String(email || "").trim().toLowerCase();
    if (!cleaned.includes("@")) return false;
    if (getConfiguredModeratorEmails().includes(cleaned)) return true;
    const domain = cleaned.split("@")[1];
    return getConfiguredModeratorDomains().some(
      (modDomain) => domain === modDomain || domain.endsWith(`.${modDomain}`)
    );
  }

  function normalizeUser(user) {
    if (!user || typeof user !== "object" || !user.email) return null;
    const email = String(user.email).trim().toLowerCase();
    const role = user.role === "Moderatör" || isModeratorEmail(email) ? "Moderatör" : "Öğrenci";
    const status = user.status === "Banlandı" && role !== "Moderatör" ? "Banlandı" : "Aktif";
    return {
      id: user.id || `kln-${email.replace(/[^a-z0-9]/g, "-")}`,
      name: String(user.name || email.split("@")[0]).trim(),
      email,
      department: String(user.department || (role === "Moderatör" ? "Öğrenci İşleri ve Moderasyon" : "Belirtilmedi")).trim(),
      role,
      status,
      banReason: status === "Banlandı" ? String(user.banReason || "") : "",
      joinedAt: user.joinedAt || formatTurkishNow(),
    };
  }

  function getUserByEmail(email) {
    if (!email || !Array.isArray(state.users)) return null;
    const cleaned = String(email).trim().toLowerCase();
    return state.users.find((u) => u.email.toLowerCase() === cleaned) || null;
  }

  function isCurrentUserModerator() {
    if (!state.currentUser) return false;
    return state.currentUser.role === "Moderatör";
  }

  function isCurrentUserBanned() {
    if (!state.currentUser || isCurrentUserModerator()) return false;
    const record = getUserByEmail(state.currentUser.email);
    return Boolean(record && record.status === "Banlandı");
  }

  function upsertCurrentUserRecord(userObj) {
    if (!Array.isArray(state.users)) state.users = [];
    const email = String(userObj.email || "").trim().toLowerCase();
    const existing = getUserByEmail(email);
    const derivedRole = isModeratorEmail(email) ? "Moderatör" : "Öğrenci";

    if (existing) {
      if (userObj.name) existing.name = userObj.name;
      if (derivedRole === "Moderatör") {
        existing.role = "Moderatör";
        existing.status = "Aktif";
        existing.banReason = "";
      }
      return existing;
    }

    const created = normalizeUser({
      id: userObj.id || `kln-${Date.now()}`,
      name: userObj.name,
      email,
      role: derivedRole,
      status: "Aktif",
      banReason: "",
      joinedAt: formatTurkishNow(),
    });
    state.users.unshift(created);
    return created;
  }

  /* ---------- Yardımcı Fonksiyonlar ---------- */
  function isRoomCancelled(room) {
    return Boolean(room && room.status === "İptal");
  }

  function isRoomExpired(room) {
    if (!room || isRoomCancelled(room)) return false;
    if (room.status === "Süresi Doldu") return true;
    if (!room.eventAt) return false;
    const ts = new Date(room.eventAt).getTime();
    return Number.isFinite(ts) && ts <= Date.now();
  }

  function getRoomStatusMeta(room) {
    if (isRoomCancelled(room)) {
      return { label: "İptal Edildi", badgeClass: "badge-cancelled", isClosed: true };
    }
    if (isRoomExpired(room)) {
      return { label: "Süresi Doldu", badgeClass: "badge-expired", isClosed: true };
    }
    if (room.participants.length >= room.capacity) {
      return { label: "ODA DOLU", badgeClass: "badge-full", isClosed: false };
    }
    return { label: "Açık", badgeClass: "badge-open", isClosed: false };
  }

  function formatTurkishEventDateTime(isoVal) {
    const dt = new Date(isoVal);
    if (Number.isNaN(dt.getTime())) return String(isoVal || "");
    return new Intl.DateTimeFormat("tr-TR", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(dt);
  }

  function getDefaultUpcomingDatetimeLocal() {
    const dt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    dt.setMinutes(0, 0, 0);
    const pad = (n) => String(n).padStart(2, "0");
    return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
  }

  function getComplaintCountForUser(email) {
    if (!email || !Array.isArray(state.complaints)) return 0;
    const targetEmail = String(email).trim().toLowerCase();
    const user = getUserByEmail(targetEmail);
    const userName = user ? user.name.toLocaleLowerCase("tr-TR") : "";
    return state.complaints.filter((c) => {
      if (c.reportedUserEmail && c.reportedUserEmail.toLowerCase() === targetEmail) return true;
      if (!c.reportedUserEmail && userName) {
        const t = String(c.target || "").toLocaleLowerCase("tr-TR");
        return t.includes(targetEmail) || t.includes(userName);
      }
      return false;
    }).length;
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
      status: room.status === "İptal" ? "İptal" : room.status === "Süresi Doldu" ? "Süresi Doldu" : "Aktif",
      eventAt: room.eventAt || "",
      cancelledAt: room.cancelledAt || "",
      cancelReason: room.cancelReason || "",
      participants: Array.isArray(room.participants) ? room.participants : [],
      waitlist: Array.isArray(room.waitlist) ? room.waitlist : [],
    };
  }

  function normalizeComplaint(item) {
    if (!item || typeof item !== "object") return null;
    const validCats = ["Genel", "Spor", "Ders", "Müzik"];
    const category = validCats.includes(item.category) ? item.category : "Genel";

    let status = "İnceleniyor";
    let outcome = item.outcome || "";
    if (item.status === "Çözümlendi") {
      status = "Çözümlendi";
    } else if (item.status === "Doğrulandı" || item.status === "Hatalı Bildirim") {
      status = "Çözümlendi";
      if (!outcome) outcome = item.status;
    } else if (item.status === "Kayda Alındı") {
      status = "İnceleniyor";
    }

    if (outcome && outcome !== "Doğrulandı" && outcome !== "Hatalı Bildirim") {
      outcome = "";
    }

    return {
      ...item,
      category,
      reportedUserEmail: item.reportedUserEmail ? String(item.reportedUserEmail).trim().toLowerCase() : "",
      status,
      outcome,
      banApplied: Boolean(item.banApplied),
      resolutionNote: item.resolutionNote || "",
      reviewedBy: item.reviewedBy || "",
      reviewedAt: item.reviewedAt || "",
    };
  }

  function ensureSeedUsersPresent(existingUsers) {
    const seedUsers = createSeedState().users;
    const list = Array.isArray(existingUsers) ? existingUsers.map(normalizeUser).filter(Boolean) : [];
    const seen = new Set(list.map((u) => u.email.toLowerCase()));
    seedUsers.forEach((su) => {
      if (!seen.has(su.email.toLowerCase())) {
        list.push(su);
        seen.add(su.email.toLowerCase());
      }
    });
    return list;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.rooms) && Array.isArray(parsed.complaints)) {
          return {
            ...parsed,
            users: ensureSeedUsersPresent(parsed.users),
            rooms: parsed.rooms.map(normalizeRoom).filter(Boolean),
            complaints: parsed.complaints.map(normalizeComplaint).filter(Boolean),
            notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
            currentUser: null,
            pendingVerification: parsed.pendingVerification || null,
          };
        }
      }

      // Eski v3 / v2 / v1 verisi varsa güvenli biçimde göç et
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
            users: ensureSeedUsersPresent(legacy.users),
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

  function saveState({ broadcast = true } = {}) {
    try {
      state.updatedAt = Date.now();
      lastSyncedUpdatedAt = state.updatedAt;
      refreshRoomExpiredSnapshot();
      syncKnownNotificationIds(false);

      // Güvenlik: currentUser localStorage'da oturum kanıtı olarak saklanmaz.
      const toStore = {
        ...state,
        currentUser: null,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));

      if (broadcast) {
        if (broadcastChannel) {
          broadcastChannel.postMessage({
            type: "state_sync",
            senderTabId,
            updatedAt: state.updatedAt,
            payload: toStore,
          });
        }
        if (supabaseRealtimeChannel) {
          supabaseRealtimeChannel
            .send({
              type: "broadcast",
              event: "state_sync",
              payload: {
                senderTabId,
                updatedAt: state.updatedAt,
                stateSnapshot: toStore,
              },
            })
            .catch(() => {});
        }
      }
    } catch {
      // Depolama kotası dolu veya erişilemiyor
    }
  }

  function syncKnownNotificationIds(reset = false) {
    const currentEmail = state.currentUser ? String(state.currentUser.email || "").toLowerCase() : "";
    if (reset || !currentEmail || currentEmail !== knownNotifUserEmail) {
      knownNotifIdsForCurrentUser = new Set();
      knownNotifUserEmail = currentEmail;
    }
    if (!currentEmail) return;
    getUserNotifications().forEach((n) => {
      if (n && n.id) knownNotifIdsForCurrentUser.add(n.id);
    });
  }

  function refreshRoomExpiredSnapshot() {
    const nextMap = new Map();
    if (Array.isArray(state.rooms)) {
      state.rooms.forEach((room) => {
        if (room && room.id) {
          nextMap.set(room.id, isRoomExpired(room));
        }
      });
    }
    lastKnownRoomExpiredMap = nextMap;
  }

  function checkRoomExpirationsAndRefresh() {
    if (!Array.isArray(state.rooms)) return false;
    let changed = state.rooms.length !== lastKnownRoomExpiredMap.size;
    if (!changed) {
      for (const room of state.rooms) {
        if (!room || !room.id) continue;
        if (lastKnownRoomExpiredMap.get(room.id) !== isRoomExpired(room)) {
          changed = true;
          break;
        }
      }
    }
    if (!changed) return false;
    refreshRoomExpiredSnapshot();
    renderApp();
    return true;
  }

  function applyExternalStateSnapshot(parsed) {
    if (!parsed || !Array.isArray(parsed.rooms) || !Array.isArray(parsed.complaints)) {
      return false;
    }
    const incomingUpdatedAt = Number(parsed.updatedAt || 0);
    if (incomingUpdatedAt && incomingUpdatedAt <= lastSyncedUpdatedAt) {
      return false;
    }
    lastSyncedUpdatedAt = incomingUpdatedAt || Date.now();

    state.users = ensureSeedUsersPresent(parsed.users);
    state.rooms = parsed.rooms.map(normalizeRoom).filter(Boolean);
    state.complaints = parsed.complaints.map(normalizeComplaint).filter(Boolean);
    state.notifications = Array.isArray(parsed.notifications) ? parsed.notifications : [];
    state.nextComplaintNum = parsed.nextComplaintNum || state.nextComplaintNum;
    state.updatedAt = lastSyncedUpdatedAt;

    if (state.currentUser) {
      const currentEmail = String(state.currentUser.email || "").toLowerCase();
      if (currentEmail !== knownNotifUserEmail) {
        syncKnownNotificationIds(true);
      } else {
        const userNotifs = getUserNotifications();
        const newlyArrived = userNotifs.filter((n) => n && n.id && !knownNotifIdsForCurrentUser.has(n.id));
        newlyArrived.slice(0, 3).forEach((n) => {
          const variant =
            n.type === "room_cancelled"
              ? "orange"
              : n.type === "complaint_resolved" && String(n.message || "").includes("banlandı")
                ? "danger"
                : "success";
          showToast(`${n.title}: ${n.message}`, variant);
        });
        syncKnownNotificationIds(false);
      }
    }

    refreshRoomExpiredSnapshot();
    renderApp();
    return true;
  }

  function pollLocalStateForUpdates() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Number(parsed.updatedAt || 0) > lastSyncedUpdatedAt) {
          applyExternalStateSnapshot(parsed);
          return;
        }
      }
    } catch {
      // Yoksay
    }
    checkRoomExpirationsAndRefresh();
  }

  function setupSupabaseRealtime() {
    if (!supabaseClient || typeof supabaseClient.channel !== "function") return;
    if (supabaseRealtimeChannel) {
      try {
        supabaseClient.removeChannel(supabaseRealtimeChannel);
      } catch {
        // Yoksay
      }
      supabaseRealtimeChannel = null;
    }

    try {
      supabaseRealtimeChannel = supabaseClient
        .channel("kampusle-live")
        .on("broadcast", { event: "state_sync" }, ({ payload }) => {
          if (payload?.senderTabId === senderTabId) return;
          if (payload?.stateSnapshot) {
            applyExternalStateSnapshot(payload.stateSnapshot);
          } else {
            pollLocalStateForUpdates();
          }
        })
        .on("postgres_changes", { event: "*", schema: "public", table: "rooms" }, () => {
          pollLocalStateForUpdates();
        })
        .on("postgres_changes", { event: "*", schema: "public", table: "room_participants" }, () => {
          pollLocalStateForUpdates();
        })
        .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, () => {
          pollLocalStateForUpdates();
        })
        .subscribe();
    } catch {
      supabaseRealtimeChannel = null;
    }
  }

  function startRealtimeSync() {
    refreshRoomExpiredSnapshot();
    syncKnownNotificationIds(true);

    if (broadcastChannel) {
      broadcastChannel.addEventListener("message", (event) => {
        const data = event?.data;
        if (!data || data.type !== "state_sync" || data.senderTabId === senderTabId) return;
        applyExternalStateSnapshot(data.payload);
      });
    }

    window.addEventListener("storage", (event) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        applyExternalStateSnapshot(JSON.parse(event.newValue));
      } catch {
        // Yoksay
      }
    });

    if (realtimeSyncTimerId) {
      window.clearInterval(realtimeSyncTimerId);
    }
    realtimeSyncTimerId = window.setInterval(pollLocalStateForUpdates, POLLING_INTERVAL_MS);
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
    return cleaned.endsWith("@cbu.edu.tr") || cleaned.endsWith("@ogr.cbu.edu.tr");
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
      return `${subCategory} • ${level || "Orta Seviye"}`;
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
    if (status === "Çözümlendi") return "status-resolved";
    if (status === "Doğrulandı") return "status-verified";
    if (status === "Hatalı Bildirim") return "status-invalid";
    if (status === "Kayda Alındı") return "status-recorded";
    return "status-reviewing";
  }

  function getOutcomeClass(outcome) {
    if (outcome === "Doğrulandı") return "status-verified";
    if (outcome === "Hatalı Bildirim") return "status-invalid";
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
      return "Supabase Herkese Açık İstemci Anahtarı geçersiz görünüyor. Lütfen Supabase Ayarları bölümünü kontrol edin.";
    }
    if (msg.includes("redirect") && msg.includes("not allowed")) {
      return "Yönlendirme adresi Supabase panelinde izinli değil. Kimlik Doğrulama → Yönlendirme Adresleri ayarını kontrol edin.";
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

  function showModLoginError(message) {
    const box = document.getElementById("mod-login-error");
    const text = document.getElementById("mod-login-error-text");
    text.textContent = message;
    box.classList.remove("hidden");
  }

  function hideModLoginError() {
    document.getElementById("mod-login-error").classList.add("hidden");
  }

  function renderLoginRoleTabsUI() {
    const showingMod = loginRoleTab === "moderator";
    const tabStudent = document.getElementById("login-tab-student");
    const tabMod = document.getElementById("login-tab-moderator");
    const panelStudent = document.getElementById("student-login-panel");
    const panelMod = document.getElementById("moderator-login-panel");

    tabStudent.classList.toggle("active", !showingMod);
    tabStudent.setAttribute("aria-selected", !showingMod ? "true" : "false");
    tabMod.classList.toggle("active", showingMod);
    tabMod.setAttribute("aria-selected", showingMod ? "true" : "false");

    panelStudent.classList.toggle("hidden", showingMod);
    panelMod.classList.toggle("hidden", !showingMod);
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
    const modSendBtn = document.getElementById("mod-send-otp-btn");

    const connected = Boolean(supabaseClient);
    pill.classList.toggle("sb-pill-ok", connected);
    pill.classList.toggle("sb-pill-warn", !connected);
    pillText.textContent = connected
      ? "Supabase E-posta Doğrulaması Aktif"
      : "Supabase Bağlantısı Bekleniyor";

    unconfNotice.classList.toggle("hidden", connected);
    fileNotice.classList.toggle("hidden", window.location.protocol !== "file:");
    sendBtn.disabled = !connected;
    if (modSendBtn) modSendBtn.disabled = !connected;
  }

  function renderAuthStepUI() {
    const loginStep = document.getElementById("login-step");
    const verifyStep = document.getElementById("verify-step");
    const hasPending = Boolean(state.pendingVerification && state.pendingVerification.email);

    loginStep.classList.toggle("hidden", hasPending);
    verifyStep.classList.toggle("hidden", !hasPending);

    if (hasPending) {
      document.getElementById("verify-email-display").textContent = state.pendingVerification.email;
    } else {
      renderLoginRoleTabsUI();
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
    const requestedRole = state.pendingVerification?.loginRole || loginRoleTab;
    if (!isSupabaseUserVerified(user)) {
      const pendingName =
        user.user_metadata?.full_name ||
        state.pendingVerification?.name ||
        email.split("@")[0];
      state.currentUser = null;
      state.pendingVerification = { name: pendingName, email, loginRole: requestedRole };
      saveState();
      renderApp();
      showVerifyError(
        "E-posta adresiniz henüz Supabase tarafından doğrulanmadı. Lütfen gelen kutunuzdaki kodu girin veya bağlantıya tıklayın."
      );
      return false;
    }

    // Doğrulanmış üniversite kullanıcısı — giriş sekmesine göre aktif oturum rolünü belirle
    const displayName =
      String(
        user.user_metadata?.full_name ||
          state.pendingVerification?.name ||
          email.split("@")[0]
      ).trim() || email.split("@")[0];

    const record = upsertCurrentUserRecord({
      id: user.id,
      name: displayName,
      email,
    });

    let activeRole = "Öğrenci";
    if (requestedRole === "moderator") {
      const allowedModerator = isModeratorEmail(email) || record.role === "Moderatör";
      if (!allowedModerator) {
        if (supabaseClient) {
          await supabaseClient.auth.signOut();
        }
        state.currentUser = null;
        state.pendingVerification = null;
        loginRoleTab = "moderator";
        saveState();
        renderApp();
        showModLoginError(
          "Bu e-posta adresi moderatör yetkisine sahip değil. Yetkili bir e-posta (@cbu.edu.tr) kullanın veya Öğrenci Girişi sekmesinden giriş yapın."
        );
        return false;
      }
      activeRole = "Moderatör";
    } else if (!state.pendingVerification && (isModeratorEmail(email) || record.role === "Moderatör") && loginRoleTab === "moderator") {
      activeRole = "Moderatör";
    }

    state.currentUser = {
      id: user.id,
      name: displayName,
      email,
      role: activeRole,
      emailConfirmedAt: user.email_confirmed_at || user.confirmed_at,
    };
    state.pendingVerification = null;
    if (activeRole === "Moderatör") {
      state.activeView = "moderator";
      moderatorSubTab = "complaints";
    } else {
      state.activeView = "rooms";
    }
    saveState();
    renderApp();

    if (showWelcomeToast) {
      if (isCurrentUserBanned()) {
        showToast("Hesabınız moderasyon kararıyla askıya alınmıştır.", "danger");
      } else if (activeRole === "Moderatör") {
        showToast(`Moderatör girişi doğrulandı. Hoş geldiniz, ${displayName}.`);
      } else {
        showToast(`E-posta doğrulandı! Hoş geldin, ${displayName}.`);
      }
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
    if (supabaseRealtimeChannel && supabaseClient && typeof supabaseClient.removeChannel === "function") {
      try {
        supabaseClient.removeChannel(supabaseRealtimeChannel);
      } catch {
        // Yoksay
      }
    }
    supabaseRealtimeChannel = null;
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
        "Güvenlik uyarısı: Gizli yönetici anahtarı tarayıcıda kullanılamaz. Lütfen Herkese Açık İstemci Anahtarını girin."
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
    setupSupabaseRealtime();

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
        "Supabase bağlantısı yapılandırılmamış. Lütfen üstteki \"Supabase Ayarları\" bağlantısından Proje URL ve Herkese Açık İstemci Anahtarı bilgilerini girin."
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
      (r) => !isRoomCancelled(r) && !isRoomExpired(r) && r.participants.length < r.capacity
    ).length;
    const totalPlayers = state.rooms.reduce((sum, r) => sum + r.participants.length, 0);

    document.getElementById("auth-stat-rooms").textContent = String(totalRooms);
    document.getElementById("auth-stat-open").textContent = String(openRooms);
    document.getElementById("auth-stat-players").textContent = String(totalPlayers);
  }

  function renderApp() {
    const authScreen = document.getElementById("auth-screen");
    const bannedScreen = document.getElementById("banned-screen");
    const appShell = document.getElementById("app-shell");

    if (!state.currentUser) {
      authScreen.classList.remove("hidden");
      bannedScreen.classList.add("hidden");
      appShell.classList.add("hidden");
      renderAuthStepUI();
      renderAuthStats();
      return;
    }

    // Zorunlu @cbu.edu.tr kurumsal e-posta doğrulaması (oturum ve profil kontrolü)
    if (!isValidUniversityEmail(state.currentUser.email)) {
      if (supabaseClient) {
        supabaseClient.auth.signOut().catch(() => {});
      }
      state.currentUser = null;
      state.pendingVerification = null;
      authScreen.classList.remove("hidden");
      bannedScreen.classList.add("hidden");
      appShell.classList.add("hidden");
      renderAuthStepUI();
      renderAuthStats();
      showLoginError(NON_UNI_EMAIL_ERROR);
      return;
    }

    // Banlanan öğrenci kontrolü — tüm öğrenci özelliklerini engelle
    if (isCurrentUserBanned()) {
      const userRecord = getUserByEmail(state.currentUser.email);
      authScreen.classList.add("hidden");
      appShell.classList.add("hidden");
      bannedScreen.classList.remove("hidden");
      document.getElementById("banned-user-name").textContent = state.currentUser.name;
      document.getElementById("banned-user-email").textContent = state.currentUser.email;
      document.getElementById("banned-reason-text").textContent =
        userRecord?.banReason
          ? `Gerekçe: ${userRecord.banReason}`
          : "Topluluk ve adil oyun kurallarını ihlal ettiği belirlenen hesaplar moderasyon kararıyla kampüsle özelliklerine erişemez.";
      return;
    }

    authScreen.classList.add("hidden");
    bannedScreen.classList.add("hidden");
    appShell.classList.remove("hidden");

    const isModerator = isCurrentUserModerator();
    const allowedStudentViews = ["rooms", "notifications", "complaints", "profile", "about"];
    const allowedModViews = ["moderator", "about"];
    if (isModerator && !allowedModViews.includes(state.activeView)) {
      state.activeView = "moderator";
    } else if (!isModerator && !allowedStudentViews.includes(state.activeView)) {
      state.activeView = "rooms";
    }

    // Aktif kullanıcı rozeti ve rolü
    document.getElementById("student-avatar").textContent = getInitials(state.currentUser.name);
    document.getElementById("student-name").textContent = state.currentUser.name;
    document.getElementById("student-email").textContent = state.currentUser.email;
    const roleBadge = document.getElementById("student-role-badge");
    roleBadge.textContent = isModerator ? "Moderatör" : "Öğrenci";
    roleBadge.classList.toggle("role-moderator", isModerator);
    roleBadge.classList.toggle("role-student", !isModerator);

    // Sekme görünürlüğü ve katı rol ayrımı
    const viewRooms = document.getElementById("view-rooms");
    const viewProfile = document.getElementById("view-profile");
    const viewNotifications = document.getElementById("view-notifications");
    const viewComplaints = document.getElementById("view-complaints");
    const viewAbout = document.getElementById("view-about");
    const viewModerator = document.getElementById("view-moderator");

    const tabRooms = document.getElementById("tab-rooms");
    const tabProfile = document.getElementById("tab-profile");
    const tabNotifications = document.getElementById("tab-notifications");
    const tabComplaints = document.getElementById("tab-complaints");
    const tabAbout = document.getElementById("tab-about");
    const tabModerator = document.getElementById("tab-moderator");
    const createRoomBtn = document.getElementById("open-create-modal-btn");

    // Öğrenci: Odalar, Yeni Oda Aç, Bildirimlerim, Şikayetlerim, Profilim, Hakkımızda
    // Moderatör: Moderatör Paneli, Hakkımızda
    tabRooms.classList.toggle("hidden", isModerator);
    tabProfile.classList.toggle("hidden", isModerator);
    tabNotifications.classList.toggle("hidden", isModerator);
    tabComplaints.classList.toggle("hidden", isModerator);
    createRoomBtn.classList.toggle("hidden", isModerator);
    tabModerator.classList.toggle("hidden", !isModerator);

    const activeView = state.activeView || (isModerator ? "moderator" : "rooms");
    viewRooms.classList.toggle("hidden", isModerator || activeView !== "rooms");
    viewProfile.classList.toggle("hidden", isModerator || activeView !== "profile");
    viewNotifications.classList.toggle("hidden", isModerator || activeView !== "notifications");
    viewComplaints.classList.toggle("hidden", isModerator || activeView !== "complaints");
    viewAbout.classList.toggle("hidden", activeView !== "about");
    viewModerator.classList.toggle("hidden", !isModerator || activeView !== "moderator");

    tabRooms.classList.toggle("active", !isModerator && activeView === "rooms");
    tabProfile.classList.toggle("active", !isModerator && activeView === "profile");
    tabNotifications.classList.toggle("active", !isModerator && activeView === "notifications");
    tabComplaints.classList.toggle("active", !isModerator && activeView === "complaints");
    tabAbout.classList.toggle("active", activeView === "about");
    tabModerator.classList.toggle("active", isModerator && activeView === "moderator");

    const ownComplaints = state.complaints.filter(
      (c) => c.reporterEmail.toLowerCase() === state.currentUser.email.toLowerCase()
    );
    document.getElementById("complaints-nav-count").textContent = String(ownComplaints.length);

    renderDashboardStats();
    renderNotifications();
    renderCancellationBanner();
    renderCategoryFilters();
    renderSubCategoryFilters();
    renderRooms();
    renderProfileView();
    renderComplaintSuggestions();
    renderComplaints();
    if (isModerator) {
      renderModeratorView();
    } else {
      document.getElementById("moderator-complaints-list").innerHTML = "";
      document.getElementById("moderator-users-tbody").innerHTML = "";
    }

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
    const pageList = document.getElementById("notifications-page-list");
    const badge = document.getElementById("notifications-badge");
    const navCount = document.getElementById("notifications-nav-count");
    const items = getUserNotifications();
    const unreadCount = items.filter((n) => !n.read).length;

    badge.textContent = String(unreadCount > 99 ? "99+" : unreadCount);
    badge.classList.toggle("hidden", unreadCount === 0);
    if (navCount) navCount.textContent = String(unreadCount);

    if (items.length === 0) {
      list.innerHTML = `<div class="notif-empty">Henüz bir bildiriminiz yok.</div>`;
      if (pageList) {
        pageList.innerHTML = `<div class="notif-empty">Henüz bir bildiriminiz yok. Oda iptalleri ve şikayet sonuçları burada görünecektir.</div>`;
      }
      return;
    }

    const resolveCls = (type) => {
      if (type === "complaint_resolved") return "notif-feedback";
      if (type === "info") return "notif-info";
      return "notif-cancel";
    };

    list.innerHTML = items
      .map((item) => `
        <div class="notif-item ${item.read ? "" : "unread"} ${resolveCls(item.type)}">
          <div class="notif-item-top">
            <span class="notif-item-title">${escapeHtml(item.title)}</span>
            <span class="notif-item-time">${escapeHtml(item.createdAt)}</span>
          </div>
          <div class="notif-item-msg">${escapeHtml(item.message)}</div>
        </div>
      `)
      .join("");

    if (pageList) {
      pageList.innerHTML = items
        .map((item) => `
          <article class="notif-page-item ${item.read ? "" : "unread"} ${resolveCls(item.type)}">
            <div class="notif-page-top">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="notif-page-title">${escapeHtml(item.title)}</span>
                ${!item.read ? `<span class="notif-page-badge">Yeni</span>` : ""}
              </div>
              <span class="notif-page-time">${escapeHtml(item.createdAt)}</span>
            </div>
            <p class="notif-page-msg">${escapeHtml(item.message)}</p>
          </article>
        `)
        .join("");
    }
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
    const activeRooms = state.rooms.filter((r) => !isRoomExpired(r));
    const total = activeRooms.length;
    const open = activeRooms.filter(
      (r) => !isRoomCancelled(r) && r.participants.length < r.capacity
    ).length;
    const joined = state.rooms.filter((r) => isUserInList(r.participants, state.currentUser)).length;
    const totalPlayers = activeRooms.reduce((acc, r) => acc + r.participants.length, 0);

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

    // Özel yazılan branş/ders/enstrümanları da alt filtrelerde göster
    const dynamicSubs = Array.from(
      new Set([
        ...(selectedCategory === "Ders" ? [] : catConfig.subCategories),
        ...catRooms.map((r) => r.subCategory).filter(Boolean),
      ])
    );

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
      const isExpired = isRoomExpired(room);
      const isFull = room.participants.length >= room.capacity;
      const joined = isUserInList(room.participants, state.currentUser);
      if (statusFilter === "open" && (isFull || isCancelled || isExpired)) return false;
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

  function buildRoomCardHtml(room) {
    const isCancelled = isRoomCancelled(room);
    const isExpired = isRoomExpired(room);
    const isClosed = isCancelled || isExpired;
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
    if (isClosed) {
      actionHtml = `
        <div class="room-actions">
          <button type="button" class="btn btn-full-disabled btn-sm" disabled>
            Katıl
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
            Ayrıl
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
              Katıl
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
            Katıl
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

    const statusMeta = getRoomStatusMeta(room);

    return `
      <article class="room-card cat-card-${escapeHtml(catSlug)} ${isCancelled ? "is-cancelled" : isExpired ? "is-expired" : isFull ? "is-full" : ""} ${joined && !isClosed ? "is-joined" : ""}">
        <div class="room-card-top">
          <div class="room-badge-group">
            <span class="category-badge category-${escapeHtml(catSlug)}">
              ${CATEGORY_ICONS[room.category] || ""}
              <span>${escapeHtml(room.category)}</span>
            </span>
            ${subBadgeHtml}
          </div>

          <div class="status-badges">
            <span class="${escapeHtml(statusMeta.badgeClass)}">${escapeHtml(statusMeta.label)}</span>
            ${joined ? `<span class="badge-joined">Katıldın</span>` : ""}
            ${!isClosed && isWaitlisted ? `<span class="badge-waitlist">Yedek #${waitIndex + 1}</span>` : ""}
            ${hostUser ? `<span class="badge-host">Ev Sahibi</span>` : ""}
          </div>
        </div>

        <h3 class="room-title">${escapeHtml(room.title)}</h3>

        ${
          isCancelled
            ? `<div class="cancel-meta-note">İptal Edildi${room.cancelReason ? `: ${escapeHtml(room.cancelReason)}` : ""}</div>`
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
            !isClosed && room.waitlist.length > 0
              ? `<span class="waitlist-hint">${room.waitlist.length} yedek bekliyor</span>`
              : ""
          }
        </div>

        <div class="capacity-block">
          <div class="capacity-header">
            <span class="capacity-text">${count}/${room.capacity} Kişi</span>
            <span class="capacity-remaining">
              ${isCancelled ? "İptal Edildi" : isExpired ? "Süresi Doldu" : isFull ? "Kontenjan doldu" : `${remaining} kişilik yer var`}
            </span>
          </div>
          <div class="progress-track" aria-hidden="true">
            <div class="progress-fill" style="width: ${pct}%"></div>
          </div>
        </div>

        <div class="room-host-row">
          <div class="host-info">
            <div class="host-label">Oda Ev Sahibi</div>
            <div class="host-name">${escapeHtml(room.host.name)}</div>
            <div class="host-email">${escapeHtml(room.host.email)}</div>
          </div>
          ${renderAvatarStack(room.participants)}
        </div>

        ${actionHtml}

        <div class="room-card-footer-links">
          <button type="button" class="link-btn room-link-report" data-action="report-room" data-room-id="${escapeHtml(room.id)}">
            Şikayet Et
          </button>
          ${
            hostUser && !isClosed
              ? `<button type="button" class="link-btn room-link-cancel" data-action="cancel-room" data-room-id="${escapeHtml(room.id)}">Odayı İptal Et</button>`
              : ""
          }
        </div>
      </article>
    `;
  }

  function renderRooms() {
    const grid = document.getElementById("rooms-grid");
    const expiredSection = document.getElementById("expired-rooms-section");
    const expiredGrid = document.getElementById("expired-rooms-grid");
    const expiredCountEl = document.getElementById("expired-rooms-count");
    const emptyState = document.getElementById("rooms-empty");
    const resultsText = document.getElementById("results-count-text");
    const clearBtn = document.getElementById("clear-filters-btn");

    const filtered = getFilteredRooms();
    const activeFiltered = filtered.filter((r) => !isRoomExpired(r));
    const expiredFiltered = filtered.filter((r) => isRoomExpired(r));
    const totalActiveCount = state.rooms.filter((r) => !isRoomExpired(r)).length;

    const hasFilter =
      selectedCategory !== "Tümü" ||
      selectedSubCategory !== "Tümü" ||
      statusFilter !== "all" ||
      searchQuery.trim() !== "";

    clearBtn.classList.toggle("hidden", !hasFilter);
    resultsText.textContent = hasFilter
      ? `${activeFiltered.length} / ${totalActiveCount} aktif oda gösteriliyor`
      : `Toplam ${activeFiltered.length} aktif oda listeleniyor`;

    if (activeFiltered.length === 0) {
      grid.innerHTML = "";
      emptyState.classList.remove("hidden");
    } else {
      emptyState.classList.add("hidden");
      grid.innerHTML = activeFiltered.map(buildRoomCardHtml).join("");
    }

    if (expiredFiltered.length === 0) {
      expiredSection.classList.add("hidden");
      expiredGrid.innerHTML = "";
    } else {
      expiredSection.classList.remove("hidden");
      expiredCountEl.textContent = `${expiredFiltered.length} Oda`;
      expiredGrid.innerHTML = expiredFiltered.map(buildRoomCardHtml).join("");
    }
  }

  function renderProfileView() {
    if (!state.currentUser || isCurrentUserModerator()) return;
    const myEmail = state.currentUser.email.toLowerCase();
    const record = getUserByEmail(myEmail);

    document.getElementById("profile-avatar").textContent = getInitials(state.currentUser.name);
    document.getElementById("profile-name").textContent = state.currentUser.name;
    document.getElementById("profile-email").textContent = state.currentUser.email;
    document.getElementById("profile-department").textContent =
      record?.department && record.department !== "Belirtilmedi" ? record.department : "Öğrenci Hesabı";

    const joinedRooms = state.rooms.filter((r) => isUserInList(r.participants, state.currentUser));
    const createdRooms = state.rooms.filter((r) => isHost(r, state.currentUser));

    document.getElementById("profile-joined-count").textContent = String(joinedRooms.length);
    document.getElementById("profile-created-count").textContent = String(createdRooms.length);
    document.getElementById("profile-joined-badge").textContent = `${joinedRooms.length} Oda`;
    document.getElementById("profile-created-badge").textContent = `${createdRooms.length} Oda`;

    const buildProfileRoomItem = (room, mode) => {
      const statusMeta = getRoomStatusMeta(room);
      const isClosed = statusMeta.isClosed;
      const catSlug = getCategorySlug(room.category);
      const actionBtns =
        mode === "created"
          ? `
              <button type="button" class="btn btn-outline btn-sm" data-action="detail" data-room-id="${escapeHtml(room.id)}">Detay</button>
              ${
                !isClosed
                  ? `<button type="button" class="btn btn-soft-danger btn-sm" data-action="cancel-room" data-room-id="${escapeHtml(room.id)}">Odayı İptal Et</button>`
                  : ""
              }
            `
          : `
              <button type="button" class="btn btn-outline btn-sm" data-action="detail" data-room-id="${escapeHtml(room.id)}">Detay</button>
              ${
                !isClosed
                  ? `<button type="button" class="btn btn-soft-danger btn-sm" data-action="leave" data-room-id="${escapeHtml(room.id)}">Ayrıl</button>`
                  : ""
              }
            `;

      return `
        <article class="profile-room-item ${isRoomCancelled(room) ? "is-cancelled" : isRoomExpired(room) ? "is-expired" : ""}">
          <div class="profile-room-top">
            <div>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px;">
                <span class="category-badge category-${escapeHtml(catSlug)}">${escapeHtml(room.category)}</span>
                <span class="subcategory-badge">${escapeHtml(room.subCategory)}</span>
                <span class="${escapeHtml(statusMeta.badgeClass)}">${escapeHtml(statusMeta.label)}</span>
              </div>
              <h3 class="profile-room-title">${escapeHtml(room.title)}</h3>
            </div>
            <span class="pill-count">${room.participants.length}/${room.capacity} Kişi</span>
          </div>
          <div class="profile-room-meta">
            <span>Tarih: ${escapeHtml(room.dateTime)}</span>
            <span>Konum: ${escapeHtml(room.location)}</span>
          </div>
          <div class="profile-room-actions">${actionBtns}</div>
        </article>
      `;
    };

    const joinedContainer = document.getElementById("profile-joined-rooms");
    joinedContainer.innerHTML =
      joinedRooms.length > 0
        ? joinedRooms.map((r) => buildProfileRoomItem(r, "joined")).join("")
        : `<p class="field-hint">Henüz katıldığınız bir oda bulunmuyor. Odalar sekmesinden ilgilendiğiniz bir odaya katılabilirsiniz.</p>`;

    const createdContainer = document.getElementById("profile-created-rooms");
    createdContainer.innerHTML =
      createdRooms.length > 0
        ? createdRooms.map((r) => buildProfileRoomItem(r, "created")).join("")
        : `<p class="field-hint">Henüz açtığınız bir oda bulunmuyor. "Yeni Oda Aç" butonuyla hemen bir oda oluşturabilirsiniz.</p>`;
  }

  function renderRoomDetailModal(room) {
    const isCancelled = isRoomCancelled(room);
    const isExpired = isRoomExpired(room);
    const isClosed = isCancelled || isExpired;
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
        ${isCancelled ? `<span class="badge-cancelled">İptal Edildi</span>` : isExpired ? `<span class="badge-expired">Süresi Doldu</span>` : isFull ? `<span class="badge-full">ODA DOLU</span>` : ""}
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
              <strong>Bu oda ev sahibi tarafından iptal edildi (Durum: İptal Edildi).</strong>
              ${room.cancelReason ? `<span><strong>İptal Nedeni:</strong> ${escapeHtml(room.cancelReason)}</span>` : ""}
              ${room.cancelledAt ? `<span class="resolution-meta">İptal Tarihi: ${escapeHtml(room.cancelledAt)}</span>` : ""}
              <span>Yeni katılım, ayrılma ve yedek sıra işlemleri devre dışı bırakılmıştır.</span>
            </div>
          `
          : isExpired
            ? `
              <div class="detail-cancelled-banner" style="background:var(--slate-100);border-color:var(--slate-300);color:var(--slate-700);">
                <strong style="color:var(--slate-800);">Bu etkinliğin tarih ve saati geçmiştir (Durum: Süresi Doldu).</strong>
                <span>Etkinlik süresi dolduğu için katılım ve düzenleme işlemleri kapatılmıştır.</span>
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
          <span class="detail-box-value">${count}/${room.capacity} Kişi</span>
        </div>
        <div class="detail-box">
          <span class="detail-box-label">Ev Sahibi</span>
          <span class="detail-box-value">${escapeHtml(room.host.name)}</span>
        </div>
      </div>

      ${
        room.note
          ? `<div class="detail-note"><strong>Ev Sahibi Notu:</strong> ${escapeHtml(room.note)}</div>`
          : ""
      }

      <div class="roster-section">
        <div class="roster-title">
          <span>Katılımcı Listesi</span>
          <span>${count}/${room.capacity} Kişi</span>
        </div>
        <div class="roster-list">
          ${participantsHtml || `<p class="field-hint">Henüz katılımcı yok.</p>`}
        </div>
      </div>

      ${waitlistHtml}
    `;

    let primaryBtn = "";
    if (isCancelled) {
      primaryBtn = `<button type="button" class="btn btn-full-disabled" disabled>İptal Edildi</button>`;
    } else if (isExpired) {
      primaryBtn = `<button type="button" class="btn btn-full-disabled" disabled>Süresi Doldu</button>`;
    } else if (joined) {
      primaryBtn = `<button type="button" class="btn btn-soft-danger" data-action="leave" data-room-id="${escapeHtml(room.id)}">Ayrıl</button>`;
    } else if (isFull) {
      primaryBtn = isWaitlisted
        ? `<button type="button" class="btn btn-soft-orange" data-action="leave-waitlist" data-room-id="${escapeHtml(room.id)}">Yedek Sıradan Çık (#${waitIndex + 1})</button>`
        : `<button type="button" class="btn btn-soft-emerald" data-action="join-waitlist" data-room-id="${escapeHtml(room.id)}">Yedek Sıraya Gir</button>`;
    } else {
      primaryBtn = `<button type="button" class="btn btn-emerald" data-action="join" data-room-id="${escapeHtml(room.id)}">Katıl</button>`;
    }

    document.getElementById("detail-modal-footer").innerHTML = `
      <button type="button" class="btn btn-ghost btn-sm" style="margin-right:auto;" data-action="report-room" data-room-id="${escapeHtml(room.id)}">
        Şikayet Et
      </button>
      ${
        hostUser && !isClosed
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

    // Öğrenci seçim listesi (bildirimi ilgili öğrenciyle eşleştirmek için)
    const userSelect = document.getElementById("complaint-reported-user");
    const currentVal = userSelect.value;
    const myEmail = state.currentUser ? state.currentUser.email.toLowerCase() : "";
    const candidates = (state.users || []).filter(
      (u) => u.role === "Öğrenci" && u.email.toLowerCase() !== myEmail
    );
    userSelect.innerHTML =
      `<option value="">Kayıtlı öğrenci seçilmedi</option>` +
      candidates
        .map(
          (u) =>
            `<option value="${escapeHtml(u.email)}">${escapeHtml(u.name)} (${escapeHtml(u.email)})</option>`
        )
        .join("");
    if (currentVal && candidates.some((c) => c.email === currentVal)) {
      userSelect.value = currentVal;
    }
  }

  function renderComplaints() {
    const list = document.getElementById("complaints-list");
    const badge = document.getElementById("complaints-total-badge");
    const myEmail = state.currentUser ? state.currentUser.email.toLowerCase() : "";

    // Gizlilik ve rol ayrımı: Öğrenci sadece kendi gönderdiği bildirimleri görür.
    const ownComplaints = state.complaints.filter(
      (item) => item.reporterEmail.toLowerCase() === myEmail
    );

    const filtered = ownComplaints.filter((item) => {
      if (complaintStatusFilter === "all") return true;
      return item.status === complaintStatusFilter;
    });

    document.querySelectorAll("#complaint-status-filters [data-complaint-filter]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.complaintFilter === complaintStatusFilter);
    });

    badge.textContent =
      complaintStatusFilter === "all"
        ? `${ownComplaints.length} Kayıt`
        : `${filtered.length} / ${ownComplaints.length} Kayıt`;

    if (ownComplaints.length === 0) {
      list.innerHTML = `<p class="field-hint">Henüz oluşturduğunuz bir bildirim bulunmuyor. Soldaki formdan yeni bildirim gönderebilirsiniz.</p>`;
      return;
    }

    if (filtered.length === 0) {
      list.innerHTML = `<p class="field-hint">Bu filtreye uygun bir bildiriminiz bulunmuyor.</p>`;
      return;
    }

    list.innerHTML = filtered
      .map((item) => {
        const statusCls = getComplaintStatusClass(item.status);
        const cat = item.category || "Genel";
        const catSlug = getCategorySlug(cat);
        const isResolved = item.status === "Çözümlendi";
        const hasOutcome = Boolean(item.outcome) || isResolved || Boolean(item.resolutionNote);
        const resBoxCls = item.banApplied
          ? "resolution-invalid"
          : item.outcome === "Doğrulandı"
            ? "resolution-verified"
            : item.outcome === "Hatalı Bildirim"
              ? "resolution-invalid"
              : "";

        let closureSummary = "";
        if (item.banApplied) {
          closureSummary = "Değerlendirme sonucu: şikayet ettiğiniz kişi banlandı.";
        } else if (item.outcome === "Hatalı Bildirim") {
          closureSummary = "Değerlendirme sonucu: şikayetiniz incelendi ve gerçek olmadığı için banlama işlemi yapılmadı.";
        } else if (isResolved && item.outcome === "Doğrulandı") {
          closureSummary = "Değerlendirme sonucu: şikayetiniz doğrulandı; hesap banlama işlemi uygulanmadan inceleme tamamlandı.";
        }

        const feedbackHtml = hasOutcome
          ? `
            <div class="complaint-resolution-box ${resBoxCls}">
              <div class="resolution-head">
                <span>Moderasyon Değerlendirme Sonucu</span>
                <span>${escapeHtml(item.outcome || item.status)}</span>
              </div>
              ${closureSummary ? `<p class="resolution-note-text"><strong>${escapeHtml(closureSummary)}</strong></p>` : ""}
              ${
                item.resolutionNote
                  ? `<p class="resolution-note-text"><strong>Çözüm Notu:</strong> ${escapeHtml(item.resolutionNote)}</p>`
                  : ""
              }
              ${
                item.reviewedBy || item.reviewedAt
                  ? `<div class="resolution-meta">${escapeHtml(item.reviewedBy || "kampüsle Moderatör")}${item.reviewedAt ? ` • ${escapeHtml(item.reviewedAt)}` : ""}</div>`
                  : ""
              }
            </div>
          `
          : `<div class="complaint-pending-note">Moderasyon ekibi tarafından inceleniyor; nihai karar ve çözüm notu burada görüntülenecek.</div>`;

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
              ${
                item.outcome
                  ? `<span class="complaint-status ${getOutcomeClass(item.outcome)}">${escapeHtml(item.outcome)}</span>`
                  : ""
              }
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

  function inferReportedUserEmail(complaint) {
    if (complaint.reportedUserEmail) return complaint.reportedUserEmail;
    const targetLower = String(complaint.target || "").toLocaleLowerCase("tr-TR");
    const match = (state.users || []).find(
      (u) =>
        u.role === "Öğrenci" &&
        (targetLower.includes(u.email.toLowerCase()) ||
          targetLower.includes(u.name.toLocaleLowerCase("tr-TR")))
    );
    return match ? match.email : "";
  }

  function renderModeratorView() {
    if (!isCurrentUserModerator()) return;

    const pendingCount = state.complaints.filter((c) => c.status === "İnceleniyor").length;
    document.getElementById("moderator-pending-count").textContent = String(pendingCount);
    document.getElementById("mod-subtab-pending-count").textContent = String(pendingCount);
    document.getElementById("mod-subtab-users-count").textContent = String((state.users || []).length);

    const showingUsers = moderatorSubTab === "users";
    document.getElementById("mod-section-complaints").classList.toggle("hidden", showingUsers);
    document.getElementById("mod-section-users").classList.toggle("hidden", !showingUsers);

    document.querySelectorAll("#moderator-subtabs .mode-tab").forEach((tab) => {
      const isActive = tab.dataset.moderatorTab === moderatorSubTab;
      tab.classList.toggle("active", isActive);
      tab.setAttribute("aria-selected", isActive ? "true" : "false");
    });

    document.querySelectorAll("#moderator-status-filters [data-mod-filter]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.modFilter === moderatorStatusFilter);
    });

    document.querySelectorAll("#users-status-filters [data-user-filter]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.userFilter === usersStatusFilter);
    });

    renderModeratorComplaints();
    renderModeratorUsers();
  }

  function renderModeratorComplaints() {
    if (!isCurrentUserModerator()) return;

    const total = state.complaints.length;
    const pending = state.complaints.filter((c) => c.status === "İnceleniyor").length;
    const verified = state.complaints.filter((c) => c.outcome === "Doğrulandı").length;
    const invalid = state.complaints.filter((c) => c.outcome === "Hatalı Bildirim").length;

    document.getElementById("mod-stat-total").textContent = String(total);
    document.getElementById("mod-stat-pending").textContent = String(pending);
    document.getElementById("mod-stat-verified").textContent = String(verified);
    document.getElementById("mod-stat-invalid").textContent = String(invalid);

    const list = document.getElementById("moderator-complaints-list");
    const filtered = state.complaints.filter((item) => {
      if (moderatorStatusFilter === "all") return true;
      if (moderatorStatusFilter === "İnceleniyor" || moderatorStatusFilter === "Çözümlendi") {
        return item.status === moderatorStatusFilter;
      }
      return item.outcome === moderatorStatusFilter;
    });

    if (filtered.length === 0) {
      list.innerHTML = `<p class="field-hint">Bu filtreye uygun incelenecek bildirim bulunmuyor.</p>`;
      return;
    }

    const studentUsers = (state.users || []).filter((u) => u.role === "Öğrenci");

    list.innerHTML = filtered
      .map((item) => {
        const statusCls = getComplaintStatusClass(item.status);
        const cat = item.category || "Genel";
        const catSlug = getCategorySlug(cat);
        const guessedEmail = inferReportedUserEmail(item);
        const selectedTargetUser = getUserByEmail(guessedEmail);
        const targetAlreadyBanned = Boolean(selectedTargetUser && selectedTargetUser.status === "Banlandı");
        const targetComplaintTotal = guessedEmail ? getComplaintCountForUser(guessedEmail) : 0;

        const userOptionsHtml =
          `<option value="">Öğrenci seçilmedi</option>` +
          studentUsers
            .map((u) => {
              const isSel = u.email.toLowerCase() === guessedEmail.toLowerCase();
              const statusTxt = u.status === "Banlandı" ? " — Banlandı" : "";
              return `<option value="${escapeHtml(u.email)}" ${isSel ? "selected" : ""}>${escapeHtml(u.name)} (${escapeHtml(u.email)})${statusTxt}</option>`;
            })
            .join("");

        return `
          <article class="mod-item">
            <div class="mod-item-details">
              <div class="complaint-item-top">
                <div>
                  <div class="complaint-id">${escapeHtml(item.id)} • Bildiren: ${escapeHtml(item.reporterName)} (${escapeHtml(item.reporterEmail)}) • ${escapeHtml(item.date)}</div>
                  <div class="complaint-target">${escapeHtml(item.target)}</div>
                </div>
                <div class="status-badges">
                  ${
                    selectedTargetUser
                      ? `<span class="complaint-count-pill ${targetComplaintTotal >= 2 ? "has-multiple" : ""}">Şikayet Edilen: ${escapeHtml(selectedTargetUser.name)} • Toplam ${targetComplaintTotal} Şikayet</span>`
                      : ""
                  }
                  ${
                    item.outcome
                      ? `<span class="complaint-status ${getOutcomeClass(item.outcome)}">${escapeHtml(item.outcome)}</span>`
                      : ""
                  }
                  <span class="complaint-status ${statusCls}">${escapeHtml(item.status)}</span>
                </div>
              </div>
              <div class="complaint-pill-row">
                <span class="complaint-cat-pill complaint-cat-${escapeHtml(catSlug)}">${escapeHtml(cat)}</span>
                <span class="complaint-type-pill">${escapeHtml(item.type)}</span>
                ${
                  item.banApplied
                    ? `<span class="user-status-pill user-status-banned">Kullanıcı Banlandı</span>`
                    : ""
                }
              </div>
              <p class="complaint-desc">${escapeHtml(item.description)}</p>
            </div>

            <form class="mod-controls mod-form" data-complaint-id="${escapeHtml(item.id)}" novalidate>
              <div class="mod-controls-grid">
                <div class="form-group" style="margin-bottom:0;">
                  <label>Değerlendirme Sonucu</label>
                  <select name="outcome">
                    <option value="" ${!item.outcome ? "selected" : ""}>Henüz belirlenmedi</option>
                    <option value="Doğrulandı" ${item.outcome === "Doğrulandı" ? "selected" : ""}>Doğrulandı</option>
                    <option value="Hatalı Bildirim" ${item.outcome === "Hatalı Bildirim" ? "selected" : ""}>Hatalı Bildirim</option>
                  </select>
                </div>

                <div class="form-group" style="margin-bottom:0;">
                  <label>Durum</label>
                  <select name="status">
                    <option value="İnceleniyor" ${item.status === "İnceleniyor" ? "selected" : ""}>İnceleniyor</option>
                    <option value="Çözümlendi" ${item.status === "Çözümlendi" ? "selected" : ""}>Çözümlendi</option>
                  </select>
                </div>

                <div class="form-group" style="margin-bottom:0;">
                  <label>Şikayet Edilen Öğrenci</label>
                  <select name="reportedUserEmail">
                    ${userOptionsHtml}
                  </select>
                </div>
              </div>

              <div class="form-group" style="margin-bottom:0;">
                <label>Çözüm Notu (Bildiren Öğrenciye İletilir)</label>
                <textarea
                  name="resolutionNote"
                  rows="2"
                  maxlength="400"
                  placeholder="Örn: İnceleme tamamlandı; topluluk kuralları ihlali nedeniyle gerekli işlem uygulandı."
                >${escapeHtml(item.resolutionNote || "")}</textarea>
              </div>

              <div class="mod-ban-box">
                <label class="mod-ban-toggle">
                  <input type="checkbox" name="banReportedUser" ${item.banApplied ? "checked" : ""} />
                  <span>Şikayet edilen öğrenciyi banla (Durum: Banlandı)</span>
                </label>
                ${
                  targetAlreadyBanned
                    ? `<span class="user-status-pill user-status-banned">Seçili hesap şu an Banlandı</span>`
                    : ""
                }
              </div>

              <div class="mod-actions-row">
                <span class="mod-error-inline" data-mod-error></span>
                <div class="mod-btn-group">
                  <button
                    type="button"
                    class="btn btn-mod-primary btn-sm"
                    data-action="quick-close-no-ban"
                    data-complaint-id="${escapeHtml(item.id)}"
                  >
                    Banlamadan Sonuçlandır
                  </button>
                  <button
                    type="button"
                    class="btn btn-danger btn-sm"
                    data-action="quick-ban-from-complaint"
                    data-complaint-id="${escapeHtml(item.id)}"
                  >
                    Kullanıcıyı Banla ve Sonuçlandır
                  </button>
                </div>
              </div>
            </form>
          </article>
        `;
      })
      .join("");
  }

  function renderModeratorUsers() {
    if (!isCurrentUserModerator()) return;

    const users = state.users || [];
    const activeCount = users.filter((u) => u.status === "Aktif").length;
    const bannedCount = users.filter((u) => u.status === "Banlandı").length;

    document.getElementById("user-stat-total").textContent = String(users.length);
    document.getElementById("user-stat-active").textContent = String(activeCount);
    document.getElementById("user-stat-banned").textContent = String(bannedCount);

    const q = usersSearchQuery.trim().toLocaleLowerCase("tr-TR");
    const filtered = users.filter((u) => {
      if (usersStatusFilter !== "all" && u.status !== usersStatusFilter) return false;
      if (q) {
        const hay = `${u.name} ${u.email} ${u.department || ""} ${u.role} ${u.status}`.toLocaleLowerCase("tr-TR");
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const tbody = document.getElementById("moderator-users-tbody");
    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--slate-500);padding:24px;">Aramanıza uygun kullanıcı bulunamadı.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered
      .map((user) => {
        const isMod = user.role === "Moderatör";
        const isBanned = user.status === "Banlandı";
        const complaintCount = getComplaintCountForUser(user.email);
        const countBadgeCls =
          complaintCount >= 2 ? "has-multiple" : complaintCount === 0 ? "zero-count" : "";
        const actionHtml = isMod
          ? `<span class="mod-protected-note">Yetkili Hesap</span>`
          : isBanned
            ? `<button type="button" class="btn btn-soft-emerald btn-sm" data-user-action="unban" data-user-email="${escapeHtml(user.email)}">Banı Kaldır</button>`
            : `<button type="button" class="btn btn-soft-danger btn-sm" data-user-action="ban" data-user-email="${escapeHtml(user.email)}">Banla</button>`;

        return `
          <tr class="${isBanned ? "row-banned" : ""}">
            <td>
              <div class="user-cell">
                <span class="roster-avatar tone-${getAvatarTone(user.email)}">${escapeHtml(getInitials(user.name))}</span>
                <span class="user-name-cell">${escapeHtml(user.name)}</span>
              </div>
            </td>
            <td class="user-email-cell">${escapeHtml(user.email)}</td>
            <td>
              <span>${escapeHtml(user.department || (isMod ? "Öğrenci İşleri ve Moderasyon" : "Belirtilmedi"))}</span>
              ${isMod ? ` <span class="role-pill role-pill-mod">Moderatör</span>` : ""}
            </td>
            <td>
              <span class="complaint-count-pill ${countBadgeCls}">${complaintCount} Şikayet</span>
            </td>
            <td>
              <span class="user-status-pill ${isBanned ? "user-status-banned" : "user-status-active"}">
                ${escapeHtml(user.status)}
              </span>
            </td>
            <td style="text-align:right;">${actionHtml}</td>
          </tr>
        `;
      })
      .join("");
  }

  /* ---------- Eylemler (Odaya Katılma / Ayrılma / Yedek / İptal) ---------- */
    // Oda eylemlerinde ban kontrolü
  function guardNotBanned() {
    if (isCurrentUserBanned()) {
      showToast("Hesabınız moderasyon kararıyla askıya alınmıştır.", "danger");
      renderApp();
      return false;
    }
    return true;
  }

  function joinRoom(roomId) {
    if (!guardNotBanned()) return;
    const room = getRoomById(roomId);
    if (!room || !state.currentUser) return;
    if (isRoomCancelled(room)) {
      showToast("İptal edilen bir odaya katılınamaz.", "danger");
      return;
    }
    if (isRoomExpired(room)) {
      showToast("Süresi dolmuş bir odaya katılınamaz.", "danger");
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
    if (!guardNotBanned()) return;
    const room = getRoomById(roomId);
    if (!room || !state.currentUser) return;
    if (isRoomCancelled(room) || isRoomExpired(room)) {
      showToast("Kapatılmış veya süresi dolmuş odada işlem yapılamaz.", "danger");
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
    if (!guardNotBanned()) return;
    const room = getRoomById(roomId);
    if (!room || !state.currentUser) return;
    if (isRoomCancelled(room) || isRoomExpired(room)) {
      showToast("Kapatılmış veya süresi dolmuş odada yedek sıraya girilemez.", "danger");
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
    if (!guardNotBanned()) return;
    const room = getRoomById(roomId);
    if (!room || !state.currentUser) return;
    if (isRoomCancelled(room) || isRoomExpired(room)) {
      showToast("Kapatılmış veya süresi dolmuş odada işlem yapılamaz.", "danger");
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
    if (!guardNotBanned()) return;
    const room = getRoomById(roomId);
    if (!room || !isHost(room, state.currentUser) || isRoomCancelled(room) || isRoomExpired(room)) return;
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
        message: `Katıldığınız '${room.title}' odası ev sahibi tarafından iptal edildi.${reasonSuffix}`,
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

  function toggleUserBan(userEmail, shouldBan, reasonText = "") {
    if (!isCurrentUserModerator()) return false;
    const target = getUserByEmail(userEmail);
    if (!target || target.role === "Moderatör") return false;

    if (shouldBan) {
      target.status = "Banlandı";
      target.banReason =
        String(reasonText || "").trim() ||
        "Topluluk ve adil oyun kuralları ihlali nedeniyle moderasyon kararıyla askıya alındı.";
      pushNotification({
        recipientEmail: target.email,
        type: "account_banned",
        title: "Hesabınız Askıya Alındı",
        message: "Hesabınız moderasyon kararıyla askıya alınmıştır.",
      });
    } else {
      target.status = "Aktif";
      target.banReason = "";
      pushNotification({
        recipientEmail: target.email,
        type: "complaint_resolved",
        title: "Hesap Kısıtlaması Kaldırıldı",
        message: "Moderasyon değerlendirmesi sonucunda hesabınız yeniden aktif hale getirildi.",
      });
    }

    saveState();
    renderApp();
    showToast(
      shouldBan
        ? `${target.name} banlandı (Durum: Banlandı).`
        : `${target.name} adlı öğrencinin banı kaldırıldı (Durum: Aktif).`,
      shouldBan ? "danger" : "success"
    );
    return true;
  }

  function saveModerationDecision(complaintId, { outcome, status, reportedUserEmail, resolutionNote, banReportedUser }, errorEl) {
    if (!isCurrentUserModerator()) return;
    const complaint = state.complaints.find((c) => c.id === complaintId);
    if (!complaint || !state.currentUser) return;

    const note = String(resolutionNote || "").trim();
    if (errorEl) errorEl.textContent = "";

    const targetEmail = String(reportedUserEmail || "").trim().toLowerCase();
    const wantsBan = Boolean(banReportedUser);

    if (wantsBan && !targetEmail) {
      if (errorEl) {
        errorEl.textContent = "Banlama işlemi için lütfen 'Şikayet Edilen Öğrenci' listesinden bir kullanıcı seçin.";
      }
      return;
    }

    if (status === "Çözümlendi" && !outcome) {
      if (errorEl) {
        errorEl.textContent = "Şikayeti 'Çözümlendi' olarak kapatmak için lütfen 'Doğrulandı' veya 'Hatalı Bildirim' sonucu seçin.";
      }
      return;
    }

    let appliedBan = false;
    let finalOutcome = outcome;
    let finalStatus = status;

    if (wantsBan) {
      const bannedUser = getUserByEmail(targetEmail);
      if (!bannedUser || bannedUser.role === "Moderatör") {
        if (errorEl) {
          errorEl.textContent = "Seçilen kullanıcı banlanabilir bir öğrenci hesabı değil.";
        }
        return;
      }
      bannedUser.status = "Banlandı";
      bannedUser.banReason =
        note || `${complaint.id} numaralı şikayet incelemesi sonucunda hesabınız askıya alındı.`;
      appliedBan = true;
      finalOutcome = "Doğrulandı";
      finalStatus = "Çözümlendi";
    }

    complaint.reportedUserEmail = targetEmail;
    complaint.outcome = finalOutcome;
    complaint.status = finalStatus;
    complaint.banApplied = appliedBan;
    complaint.resolutionNote = note;
    complaint.reviewedBy = `${state.currentUser.name} (Moderatör)`;
    complaint.reviewedAt = formatTurkishNow();

    // Bildirene otomatik Türkçe kapanış bildirimi gönder
    let closureMessage = "";
    if (appliedBan) {
      closureMessage = "Değerlendirme sonucu: şikayet ettiğiniz kişi banlandı.";
    } else if (finalOutcome === "Hatalı Bildirim") {
      closureMessage = "Değerlendirme sonucu: şikayetiniz incelendi ve gerçek olmadığı için banlama işlemi yapılmadı.";
    } else if (finalStatus === "Çözümlendi" && finalOutcome === "Doğrulandı") {
      closureMessage = "Değerlendirme sonucu: şikayetiniz incelendi ve doğrulandı; bu aşamada banlama işlemi yapılmadı.";
    }

    if (closureMessage) {
      const fullMsg = note ? `${closureMessage} Çözüm Notu: ${note}` : closureMessage;
      pushNotification({
        recipientEmail: complaint.reporterEmail,
        type: "complaint_resolved",
        title: `Bildirim Sonucu (${complaint.id})`,
        message: fullMsg,
        complaintId: complaint.id,
      });
    }

    saveState();
    renderApp();
    showToast(
      appliedBan
        ? `${complaint.id} çözümlendi, kullanıcı banlandı ve bildirene sonuç iletildi.`
        : `${complaint.id} güncellendi ve ${complaint.reporterName} adlı öğrenciye bilgi verildi.`,
      appliedBan ? "danger" : "success"
    );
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
    // Giriş Rolü Sekmeleri (Öğrenci Girişi / Moderatör Girişi)
    document.getElementById("login-role-tabs").addEventListener("click", (event) => {
      const tab = event.target.closest("[data-login-tab]");
      if (!tab) return;
      loginRoleTab = tab.dataset.loginTab === "moderator" ? "moderator" : "student";
      hideLoginError();
      hideModLoginError();
      renderLoginRoleTabsUI();
    });

    // Öğrenci Giriş / Kayıt Formu (Supabase Auth OTP + Giriş Bağlantısı Gönderimi)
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
          "Supabase bağlantısı kurulmadı. Lütfen \"Supabase Ayarları\" penceresinden Proje URL ve Herkese Açık İstemci Anahtarı bilgilerini girin."
        );
        return;
      }

      const originalLabel = sendOtpBtn.innerHTML;
      sendOtpBtn.disabled = true;
      sendOtpBtn.innerHTML = `<span>Gönderiliyor...</span>`;

      try {
        await sendVerificationEmail(name, email);
        state.currentUser = null;
        state.pendingVerification = { name, email, loginRole: "student" };
        saveState();
        clearVerifyAlerts();
        document.getElementById("otp-code-input").value = "";
        renderApp();
        showVerifySuccess(
          "Doğrulama kodu ve/veya giriş bağlantısı e-postanıza gönderildi. Lütfen gelen kutunuzu kontrol edin."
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

    // Tek Tıkla Demo Öğrenci Girişi (E-posta Doğrulaması Beklemeden)
    document.getElementById("demo-student-login-btn").addEventListener("click", () => {
      hideLoginError();
      const demoEmail = "zeynep.kaya@cbu.edu.tr";
      const demoName = "Zeynep Kaya";
      const record = upsertCurrentUserRecord({
        id: "kln-ogr-demo",
        name: demoName,
        email: demoEmail,
      });
      if (!record.department || record.department === "Belirtilmedi") {
        record.department = "Makine Mühendisliği";
      }

      state.currentUser = {
        id: record.id,
        name: record.name,
        email: record.email,
        role: "Öğrenci",
        isDemoStudent: true,
        emailConfirmedAt: new Date().toISOString(),
      };
      state.pendingVerification = null;
      state.activeView = "rooms";
      saveState();
      renderApp();

      if (isCurrentUserBanned()) {
        showToast("Hesabınız moderasyon kararıyla askıya alınmıştır.", "danger");
      } else {
        showToast("Demo Öğrenci olarak giriş yapıldı. Hoş geldin, Zeynep!");
      }
    });

    // Moderatör Giriş Formu (Yetkili E-posta + Supabase Doğrulaması)
    const modLoginForm = document.getElementById("mod-login-form");
    const modSendOtpBtn = document.getElementById("mod-send-otp-btn");

    modLoginForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      hideModLoginError();

      const name = document.getElementById("mod-login-name").value.trim();
      const email = document.getElementById("mod-login-email").value.trim().toLowerCase();
      const password = document.getElementById("mod-login-password").value;

      if (name.length < 2) {
        showModLoginError("Lütfen ad ve soyadınızı eksiksiz girin.");
        return;
      }

      if (!isValidUniversityEmail(email)) {
        showModLoginError(NON_UNI_EMAIL_ERROR);
        return;
      }

      const existingRecord = getUserByEmail(email);
      if (!isModeratorEmail(email) && (!existingRecord || existingRecord.role !== "Moderatör")) {
        showModLoginError(
          "Bu e-posta adresi moderatör yetkisine sahip değil. Yetkili bir e-posta (@cbu.edu.tr) kullanın veya \"Demo Moderatör Olarak Gir\" butonunu deneyin."
        );
        return;
      }

      if (!supabaseClient) {
        showModLoginError(
          "Supabase bağlantısı kurulmadı. E-posta doğrulaması için \"Supabase Ayarları\" bölümünü doldurun veya hemen \"Demo Moderatör Olarak Gir\" butonunu kullanın."
        );
        return;
      }

      const originalLabel = modSendOtpBtn.innerHTML;
      modSendOtpBtn.disabled = true;
      modSendOtpBtn.innerHTML = `<span>Gönderiliyor...</span>`;

      try {
        if (password && password.length >= 6) {
          const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
          if (error) throw error;
          if (data?.session) {
            state.pendingVerification = { name, email, loginRole: "moderator" };
            await applySupabaseSession(data.session, true);
            return;
          }
        }

        await sendVerificationEmail(name, email);
        state.currentUser = null;
        state.pendingVerification = { name, email, loginRole: "moderator" };
        saveState();
        clearVerifyAlerts();
        document.getElementById("otp-code-input").value = "";
        renderApp();
        showVerifySuccess(
          "Yetkili doğrulama kodu ve/veya giriş bağlantısı e-postanıza gönderildi. Lütfen gelen kutunuzu kontrol edin."
        );
        startResendCooldown(60);
        window.setTimeout(() => document.getElementById("otp-code-input").focus(), 60);
      } catch (err) {
        showModLoginError(translateAuthError(err));
      } finally {
        modSendOtpBtn.innerHTML = originalLabel;
        renderSupabaseStatusUI();
      }
    });

    // Tek Tıkla Demo Moderatör Girişi (E-posta Doğrulaması Beklemeden)
    document.getElementById("demo-moderator-login-btn").addEventListener("click", () => {
      hideModLoginError();
      const demoEmail = "selim.yilmaz@cbu.edu.tr";
      const demoName = "Selim Yılmaz";
      const record = upsertCurrentUserRecord({
        id: "kln-mod-1",
        name: demoName,
        email: demoEmail,
      });
      record.role = "Moderatör";
      record.status = "Aktif";
      record.banReason = "";

      state.currentUser = {
        id: record.id,
        name: record.name,
        email: record.email,
        role: "Moderatör",
        isDemoModerator: true,
        emailConfirmedAt: new Date().toISOString(),
      };
      state.pendingVerification = null;
      state.activeView = "moderator";
      moderatorSubTab = "complaints";
      saveState();
      renderApp();
      showToast("Demo Moderatör olarak giriş yapıldı. Moderatör Paneli açıldı.");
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
      hideModLoginError();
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
        errText.textContent = "Lütfen geçerli bir Supabase Herkese Açık İstemci Anahtarı girin.";
        errBox.classList.remove("hidden");
        return;
      }

      if (isServiceRoleKey(anonKey)) {
        errText.textContent =
          "Güvenlik uyarısı: Gizli yönetici anahtarı (service_role) tarayıcıya girilemez. Yalnızca herkese açık istemci anahtarını kullanın.";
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

    // Çıkış Yap (Ana Panel ve Ban Ekranı)
    const performLogout = async () => {
      if (supabaseClient) {
        try {
          await supabaseClient.auth.signOut();
        } catch {
          // yoksay
        }
      }
      state.currentUser = null;
      state.pendingVerification = null;
      state.activeView = "rooms";
      hideLoginError();
      hideModLoginError();
      saveState();
      renderApp();
      showToast("Oturumunuz kapatıldı.", "orange");
    };

    document.getElementById("logout-btn").addEventListener("click", performLogout);
    document.getElementById("banned-logout-btn").addEventListener("click", performLogout);

    // Ana Sayfa / Sekme Geçişleri (Katı Rol Ayrımı)
    document.getElementById("brand-home-btn").addEventListener("click", () => {
      state.activeView = isCurrentUserModerator() ? "moderator" : "rooms";
      saveState();
      renderApp();
    });

    document.querySelectorAll(".nav-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        const targetView = tab.dataset.view;
        const isMod = isCurrentUserModerator();
        if (targetView === "moderator" && !isMod) {
          showToast("Bu alana yalnızca yetkili moderatör hesapları erişebilir.", "danger");
          return;
        }
        if (isMod && !["moderator", "about"].includes(targetView)) {
          return;
        }
        state.activeView = targetView;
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

    // Oda Kartı, Süresi Dolmuş Oda, Profilim ve Detay Modal Eylemleri
    ["rooms-grid", "expired-rooms-grid", "view-profile", "room-detail-modal"].forEach((containerId) => {
      const container = document.getElementById(containerId);
      if (!container) return;
      container.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-action]");
        if (!btn) return;
        handleRoomAction(btn.dataset.action, btn.dataset.roomId);
      });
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

    const markAllReadForCurrentUser = () => {
      if (!state.currentUser) return;
      const email = state.currentUser.email.toLowerCase();
      state.notifications.forEach((n) => {
        if (n.recipientEmail === email) n.read = true;
      });
      saveState();
      renderNotifications();
      renderCancellationBanner();
    };

    document.getElementById("notifications-mark-all-btn").addEventListener("click", markAllReadForCurrentUser);
    document.getElementById("notifications-page-mark-all-btn").addEventListener("click", markAllReadForCurrentUser);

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

    // Şikayet Durumu Filtresi (Öğrenci Görünümü)
    document.getElementById("complaint-status-filters").addEventListener("click", (event) => {
      const btn = event.target.closest("[data-complaint-filter]");
      if (!btn) return;
      complaintStatusFilter = btn.dataset.complaintFilter;
      renderComplaints();
    });

    // Moderatör Paneli Alt Sekmeleri (Şikayet Yönetimi / Tüm Kullanıcılar)
    document.getElementById("moderator-subtabs").addEventListener("click", (event) => {
      if (!isCurrentUserModerator()) return;
      const btn = event.target.closest("[data-moderator-tab]");
      if (!btn) return;
      moderatorSubTab = btn.dataset.moderatorTab;
      renderModeratorView();
    });

    document.getElementById("moderator-status-filters").addEventListener("click", (event) => {
      if (!isCurrentUserModerator()) return;
      const btn = event.target.closest("[data-mod-filter]");
      if (!btn) return;
      moderatorStatusFilter = btn.dataset.modFilter;
      renderModeratorView();
    });

    document.getElementById("moderator-complaints-list").addEventListener("submit", (event) => {
      if (!isCurrentUserModerator()) return;
      const form = event.target.closest(".mod-form");
      if (!form) return;
      event.preventDefault();
      const complaintId = form.dataset.complaintId;
      const errEl = form.querySelector("[data-mod-error]");
      saveModerationDecision(
        complaintId,
        {
          outcome: form.elements.outcome.value,
          status: form.elements.status.value,
          reportedUserEmail: form.elements.reportedUserEmail.value,
          resolutionNote: form.elements.resolutionNote.value,
          banReportedUser: form.elements.banReportedUser.checked,
        },
        errEl
      );
    });

    document.getElementById("moderator-complaints-list").addEventListener("click", (event) => {
      if (!isCurrentUserModerator()) return;
      const quickBanBtn = event.target.closest('[data-action="quick-ban-from-complaint"]');
      if (quickBanBtn) {
        const form = quickBanBtn.closest(".mod-form");
        if (!form) return;
        const errEl = form.querySelector("[data-mod-error]");
        saveModerationDecision(
          form.dataset.complaintId,
          {
            outcome: "Doğrulandı",
            status: "Çözümlendi",
            reportedUserEmail: form.elements.reportedUserEmail.value,
            resolutionNote: form.elements.resolutionNote.value,
            banReportedUser: true,
          },
          errEl
        );
        return;
      }
      const noBanBtn = event.target.closest('[data-action="quick-close-no-ban"]');
      if (noBanBtn) {
        const form = noBanBtn.closest(".mod-form");
        if (!form) return;
        const errEl = form.querySelector("[data-mod-error]");
        const selectedOutcome = form.elements.outcome.value || "Hatalı Bildirim";
        saveModerationDecision(
          form.dataset.complaintId,
          {
            outcome: selectedOutcome,
            status: "Çözümlendi",
            reportedUserEmail: form.elements.reportedUserEmail.value,
            resolutionNote: form.elements.resolutionNote.value,
            banReportedUser: false,
          },
          errEl
        );
      }
    });

    // Tüm Kullanıcılar — Arama, Filtre, Banla / Banı Kaldır
    document.getElementById("users-search-input").addEventListener("input", (event) => {
      if (!isCurrentUserModerator()) return;
      usersSearchQuery = event.target.value;
      renderModeratorUsers();
    });

    document.getElementById("users-status-filters").addEventListener("click", (event) => {
      if (!isCurrentUserModerator()) return;
      const btn = event.target.closest("[data-user-filter]");
      if (!btn) return;
      usersStatusFilter = btn.dataset.userFilter;
      renderModeratorView();
    });

    document.getElementById("moderator-users-tbody").addEventListener("click", (event) => {
      if (!isCurrentUserModerator()) return;
      const btn = event.target.closest("[data-user-action]");
      if (!btn) return;
      const action = btn.dataset.userAction;
      const email = btn.dataset.userEmail;
      if (action === "ban") toggleUserBan(email, true);
      else if (action === "unban") toggleUserBan(email, false);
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
          subCategory: document.getElementById("muzik-subcategory").value.trim(),
          level: document.getElementById("muzik-level").value,
          mode: document.getElementById("muzik-mode").value,
          classLevel: "",
        };
      }
      return {
        category: "Spor",
        department: "",
        course: "",
        subCategory: document.getElementById("spor-subcategory").value.trim(),
        level: document.getElementById("spor-level").value,
        classLevel: "",
        mode: "",
      };
    };

    const syncQuickChips = () => {
      const courseVal = document.getElementById("ders-course").value.trim();
      document.querySelectorAll("#ders-course-chips .quick-chip").forEach((chip) => {
        chip.classList.toggle("active", chip.dataset.courseChip === courseVal);
      });
      const sportVal = document.getElementById("spor-subcategory").value.trim();
      document.querySelectorAll("#spor-branch-chips .quick-chip").forEach((chip) => {
        chip.classList.toggle("active", chip.dataset.sportChip === sportVal);
      });
      const instVal = document.getElementById("muzik-subcategory").value.trim();
      document.querySelectorAll("#muzik-instrument-chips .quick-chip").forEach((chip) => {
        chip.classList.toggle("active", chip.dataset.instrumentChip === instVal);
      });
    };

    const updateAutoTitlePreview = () => {
      const preview = document.getElementById("auto-room-title-preview");
      if (!preview) return;
      preview.textContent = generateRoomTitle(readCreateTaxonomy());
      syncQuickChips();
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

    document.getElementById("spor-branch-chips").addEventListener("click", (event) => {
      const chip = event.target.closest("[data-sport-chip]");
      if (!chip) return;
      document.getElementById("spor-subcategory").value = chip.dataset.sportChip;
      updateAutoTitlePreview();
    });

    document.getElementById("muzik-instrument-chips").addEventListener("click", (event) => {
      const chip = event.target.closest("[data-instrument-chip]");
      if (!chip) return;
      document.getElementById("muzik-subcategory").value = chip.dataset.instrumentChip;
      updateAutoTitlePreview();
    });

    [
      "spor-level",
      "ders-class",
      "ders-mode",
      "muzik-level",
      "muzik-mode",
    ].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("change", updateAutoTitlePreview);
    });

    ["spor-subcategory", "muzik-subcategory", "ders-department", "ders-course"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", updateAutoTitlePreview);
        el.addEventListener("change", updateAutoTitlePreview);
      }
    });

    // Yeni Oda Modalı Açma
    const openCreateModal = () => {
      if (!guardNotBanned()) return;
      document.getElementById("create-room-error").classList.add("hidden");
      const dtInput = document.getElementById("room-datetime");
      if (!dtInput.value) {
        dtInput.value = getDefaultUpcomingDatetimeLocal();
      }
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
      if (!guardNotBanned()) return;
      const errBox = document.getElementById("create-room-error");
      const errText = document.getElementById("create-room-error-text");

      const tax = readCreateTaxonomy();
      const catConfig = TAXONOMY[tax.category];
      const rawDateTime = document.getElementById("room-datetime").value.trim();
      const location = document.getElementById("room-location").value.trim();
      const capacity = Number(document.getElementById("room-capacity").value);
      const note = document.getElementById("room-note").value.trim().slice(0, 160);

      if (!catConfig) {
        errText.textContent = "Lütfen geçerli bir kategori seçin.";
        errBox.classList.remove("hidden");
        return;
      }

      if (tax.category === "Spor") {
        if (tax.subCategory.length < 2 || !catConfig.levels.includes(tax.level)) {
          errText.textContent = "Lütfen bir spor branşı seçin veya yazın ve seviye belirleyin.";
          errBox.classList.remove("hidden");
          document.getElementById("spor-subcategory").focus();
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
          tax.subCategory.length < 2 ||
          !catConfig.levels.includes(tax.level) ||
          !catConfig.modes.includes(tax.mode)
        ) {
          errText.textContent = "Lütfen bir enstrüman/branş seçin veya yazın ve seviye/mod belirleyin.";
          errBox.classList.remove("hidden");
          document.getElementById("muzik-subcategory").focus();
          return;
        }
      }

      if (!rawDateTime || !location) {
        errText.textContent = "Lütfen etkinlik tarih/saat ve buluşma noktası bilgilerini doldurun.";
        errBox.classList.remove("hidden");
        return;
      }

      const eventTs = new Date(rawDateTime).getTime();
      if (!Number.isFinite(eventTs) || eventTs <= Date.now()) {
        errText.textContent = "Etkinlik tarih ve saati şu andan ileri bir zaman olmalıdır.";
        errBox.classList.remove("hidden");
        document.getElementById("room-datetime").focus();
        return;
      }

      if (!Number.isFinite(capacity) || capacity < 2 || capacity > 12) {
        errText.textContent = "Kontenjan 2 ile 12 arasında olmalıdır.";
        errBox.classList.remove("hidden");
        return;
      }

      errBox.classList.add("hidden");

      const title = generateRoomTitle(tax);
      const formattedDateTime = formatTurkishEventDateTime(rawDateTime);
      const newRoom = {
        id: `oda-${getCategorySlug(tax.category)}-${Date.now()}`,
        category: tax.category,
        subCategory: tax.subCategory,
        department: tax.department,
        course: tax.course,
        sport: tax.category === "Spor" ? tax.subCategory : "",
        title,
        dateTime: formattedDateTime,
        eventAt: rawDateTime,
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
      document.getElementById("room-capacity").value = "4";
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
      if (!guardNotBanned()) return;
      const errBox = document.getElementById("complaint-error");
      const errText = document.getElementById("complaint-error-text");

      const category = document.getElementById("complaint-category").value || "Genel";
      const target = document.getElementById("complaint-target").value.trim();
      const reportedUserEmail = document.getElementById("complaint-reported-user").value.trim().toLowerCase();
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
        reportedUserEmail,
        type,
        description,
        status: "İnceleniyor",
        outcome: "",
        banApplied: false,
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
        "Tüm odalar, kullanıcı kayıtları ve şikayet geçmişi başlangıç örnek verilerine sıfırlansın mı?"
      );
      if (!ok) return;
      const currentUser = state.currentUser;
      state = createSeedState();
      if (currentUser) {
        upsertCurrentUserRecord(currentUser);
        state.currentUser = { ...currentUser };
        state.activeView = currentUser.role === "Moderatör" ? "moderator" : "rooms";
      }
      clearAllFilters();
      saveState();
      renderApp();
      showToast("Örnek veriler başlangıç durumuna döndürüldü.", "orange");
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
  startRealtimeSync();
  renderApp();
  initSupabaseClient();
})();
