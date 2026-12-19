/* ==========================================================================
   KampüsSpor — Uygulama Mantığı, Demo Verileri ve localStorage Yönetimi
   ========================================================================== */

(() => {
  "use strict";

  const STORAGE_KEY = "kampusspor_state_v1";
  const SUPABASE_CONFIG_KEY = "kampusspor_supabase_config_v1";

  const SPORTS = ["Tümü", "Voleybol", "Tenis", "Futbol", "Basketbol", "Badminton"];

  const NON_UNI_EMAIL_ERROR =
    "Bu platform yalnızca üniversite öğrencilerine özeldir. Lütfen geçerli bir üniversite/öğrenci e-posta adresi girin.";

  let supabaseClient = null;
  let activeSupabaseConfig = null;
  let authSubscription = null;
  let resendTimerId = null;
  let resendCooldownSec = 0;

  /* ---------- Spor İkonları (Temiz Satır İçi SVG) ---------- */
  const SPORT_ICONS = {
    Tümü: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/></svg>`,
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
      rooms: [
        {
          id: "oda-voleybol-1",
          sport: "Voleybol",
          title: "Pazartesi 17.00 Voleybol Maçı",
          dateTime: "Pazartesi, 17:00 - 18:30",
          location: "Kampüs Açık Spor Sahası",
          level: "Maç",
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
          id: "oda-basketbol-1",
          sport: "Basketbol",
          title: "Akşam 3x3 Potada Kapışma",
          dateTime: "Salı, 19:00 - 20:30",
          location: "Merkez Kapalı Spor Salonu",
          level: "Orta Seviye",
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
          sport: "Tenis",
          title: "Sabah Çiftler Tenis Antrenmanı",
          dateTime: "Çarşamba, 08:30 - 10:00",
          location: "Kuzey Kampüs Tenis Kortu 2",
          level: "Orta Seviye",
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
          sport: "Futbol",
          title: "Fakülte Arası Halı Saha Buluşması",
          dateTime: "Perşembe, 20:00 - 21:30",
          location: "Kampüs Halı Saha A",
          level: "Maç",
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
          sport: "Badminton",
          title: "Yeni Başlayanlar İçin Badminton",
          dateTime: "Cuma, 15:00 - 16:30",
          location: "Öğrenci Yaşam Merkezi Salonu",
          level: "Keyfine / Başlangıç",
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
          sport: "Voleybol",
          title: "Hafta Sonu Keyfine Plaj Voleybolu",
          dateTime: "Cumartesi, 14:00 - 16:00",
          location: "Çim Etkinlik Alanı Kum Sahası",
          level: "Keyfine / Başlangıç",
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
          sport: "Tenis",
          title: "Tekler Ralli & Servis Çalışması",
          dateTime: "Pazar, 10:30 - 12:00",
          location: "Kuzey Kampüs Tenis Kortu 1",
          level: "Keyfine / Başlangıç",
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
          target: "Perşembe Halı Saha Maçı — Salih Eren",
          type: "Odaya gelip maça katılmama",
          description:
            "Odaya ilk gün katılıp yer ayırttı ancak maç saatinden önce bilgi vermeden gelmedi. Yedek sıradaki bir arkadaşımız boş yere bekledi.",
          status: "İnceleniyor",
          reporterName: "Burak Yavuz",
          reporterEmail: "burak.yavuz@ogr.cbu.edu.tr",
          date: "17 Aralık 2026, 22:10",
        },
        {
          id: "BLD-102",
          target: "Kampüs Açık Basketbol Potası Grubu",
          type: "Spor amacından sapma / taşkınlık",
          description:
            "Maç sırasında diğer sahadaki öğrencileri rahatsız edecek şekilde yüksek sesle tartışma yaşandı ve oyun kurallarına uyulmadı.",
          status: "Kayda Alındı",
          reporterName: "Elif Demir",
          reporterEmail: "elif.demir@ogr.cbu.edu.tr",
          date: "15 Aralık 2026, 18:45",
        },
      ],
    };
  }

  /* ---------- Uygulama Durumu ---------- */
  let state = loadState();
  let selectedSport = "Tümü";
  let statusFilter = "all"; // all | open | joined
  let searchQuery = "";
  let openDetailRoomId = null;

  /* ---------- Yardımcı Fonksiyonlar ---------- */
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createSeedState();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.rooms) || !Array.isArray(parsed.complaints)) {
        return createSeedState();
      }
      // Güvenlik: Doğrulanmış oturum yalnızca Supabase Auth tarafından onaylandığında açılır.
      return {
        ...parsed,
        currentUser: null,
        pendingVerification: parsed.pendingVerification || null,
      };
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

  function getSportSlug(sport) {
    return String(sport || "")
      .toLocaleLowerCase("tr-TR")
      .replaceAll(" ", "-");
  }

  function getLevelClass(level) {
    if (level === "Keyfine / Başlangıç") return "level-beginner";
    if (level === "Orta Seviye") return "level-intermediate";
    return "level-match";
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
      const raw = localStorage.getItem(SUPABASE_CONFIG_KEY);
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
    const fileCfg = window.KAMPUSSPOR_CONFIG || {};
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
    const openRooms = state.rooms.filter((r) => r.participants.length < r.capacity).length;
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
    renderSportFilters();
    renderRooms();
    renderComplaints();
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

  function renderDashboardStats() {
    const total = state.rooms.length;
    const open = state.rooms.filter((r) => r.participants.length < r.capacity).length;
    const joined = state.rooms.filter((r) => isUserInList(r.participants, state.currentUser)).length;
    const totalPlayers = state.rooms.reduce((acc, r) => acc + r.participants.length, 0);

    document.getElementById("stat-total-rooms").textContent = String(total);
    document.getElementById("stat-open-rooms").textContent = String(open);
    document.getElementById("stat-joined-rooms").textContent = String(joined);
    document.getElementById("stat-total-players").textContent = String(totalPlayers);
  }

  function renderSportFilters() {
    const container = document.getElementById("sport-filters");
    container.innerHTML = SPORTS.map((sport) => {
      const count =
        sport === "Tümü"
          ? state.rooms.length
          : state.rooms.filter((r) => r.sport === sport).length;
      const isActive = selectedSport === sport;
      return `
        <button
          type="button"
          class="filter-pill ${isActive ? "active" : ""}"
          data-sport="${escapeHtml(sport)}"
          role="tab"
          aria-selected="${isActive ? "true" : "false"}"
        >
          ${SPORT_ICONS[sport] || ""}
          <span>${escapeHtml(sport)}</span>
          <span class="filter-count">${count}</span>
        </button>
      `;
    }).join("");
  }

  function getFilteredRooms() {
    const q = searchQuery.trim().toLocaleLowerCase("tr-TR");
    return state.rooms.filter((room) => {
      if (selectedSport !== "Tümü" && room.sport !== selectedSport) return false;

      const isFull = room.participants.length >= room.capacity;
      const joined = isUserInList(room.participants, state.currentUser);
      if (statusFilter === "open" && isFull) return false;
      if (statusFilter === "joined" && !joined) return false;

      if (q) {
        const haystack = [
          room.title,
          room.sport,
          room.location,
          room.dateTime,
          room.level,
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
    const hasFilter = selectedSport !== "Tümü" || statusFilter !== "all" || searchQuery.trim() !== "";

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
        if (joined) {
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

        return `
          <article class="room-card ${isFull ? "is-full" : ""} ${joined ? "is-joined" : ""}">
            <div class="room-card-top">
              <span class="sport-badge sport-${escapeHtml(getSportSlug(room.sport))}">
                ${SPORT_ICONS[room.sport] || ""}
                <span>${escapeHtml(room.sport)}</span>
              </span>

              <div class="status-badges">
                ${isFull ? `<span class="badge-full">ODA DOLU</span>` : ""}
                ${joined ? `<span class="badge-joined">Katıldın</span>` : ""}
                ${isWaitlisted ? `<span class="badge-waitlist">Yedek #${waitIndex + 1}</span>` : ""}
                ${hostUser ? `<span class="badge-host">Kurucu</span>` : ""}
              </div>
            </div>

            <h3 class="room-title">${escapeHtml(room.title)}</h3>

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
              <span class="level-tag ${getLevelClass(room.level)}">${escapeHtml(room.level)}</span>
              ${
                room.waitlist.length > 0
                  ? `<span class="waitlist-hint">${room.waitlist.length} yedek bekliyor</span>`
                  : ""
              }
            </div>

            <div class="capacity-block">
              <div class="capacity-header">
                <span class="capacity-text">${count} / ${room.capacity} Oyuncu</span>
                <span class="capacity-remaining">
                  ${isFull ? "Kontenjan doldu" : `${remaining} kişilik yer var`}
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
    const count = room.participants.length;
    const isFull = count >= room.capacity;
    const joined = isUserInList(room.participants, state.currentUser);
    const waitIndex = room.waitlist.findIndex(
      (p) => p.email.toLowerCase() === state.currentUser.email.toLowerCase()
    );
    const isWaitlisted = waitIndex !== -1;
    const hostUser = isHost(room, state.currentUser);

    document.getElementById("detail-modal-head").innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
        <span class="sport-badge sport-${escapeHtml(getSportSlug(room.sport))}">
          ${SPORT_ICONS[room.sport] || ""}
          <span>${escapeHtml(room.sport)}</span>
        </span>
        <span class="level-tag ${getLevelClass(room.level)}">${escapeHtml(room.level)}</span>
        ${isFull ? `<span class="badge-full">ODA DOLU</span>` : ""}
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
      <div class="detail-grid">
        <div class="detail-box">
          <span class="detail-box-label">Gün ve Saat</span>
          <span class="detail-box-value">${escapeHtml(room.dateTime)}</span>
        </div>
        <div class="detail-box">
          <span class="detail-box-label">Saha / Konum</span>
          <span class="detail-box-value">${escapeHtml(room.location)}</span>
        </div>
        <div class="detail-box">
          <span class="detail-box-label">Kontenjan</span>
          <span class="detail-box-value">${count} / ${room.capacity} Oyuncu</span>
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
          <span>${count} / ${room.capacity} Oyuncu</span>
        </div>
        <div class="roster-list">
          ${participantsHtml || `<p class="field-hint">Henüz katılımcı yok.</p>`}
        </div>
      </div>

      ${waitlistHtml}
    `;

    let primaryBtn = "";
    if (joined) {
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
        hostUser
          ? `<button type="button" class="btn btn-outline btn-sm" data-action="delete-room" data-room-id="${escapeHtml(room.id)}">Odayı Sil</button>`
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

  function renderComplaints() {
    const list = document.getElementById("complaints-list");
    const badge = document.getElementById("complaints-total-badge");
    badge.textContent = `${state.complaints.length} Kayıt`;

    if (state.complaints.length === 0) {
      list.innerHTML = `<p class="field-hint">Henüz gönderilmiş bir bildirim bulunmuyor.</p>`;
      return;
    }

    list.innerHTML = state.complaints
      .map((item) => {
        const isReviewing = item.status === "İnceleniyor";
        return `
          <article class="complaint-item">
            <div class="complaint-item-top">
              <div>
                <div class="complaint-id">${escapeHtml(item.id)}</div>
                <div class="complaint-target">${escapeHtml(item.target)}</div>
              </div>
              <span class="complaint-status ${isReviewing ? "status-reviewing" : "status-recorded"}">
                ${escapeHtml(item.status)}
              </span>
            </div>

            <span class="complaint-type-pill">${escapeHtml(item.type)}</span>
            <p class="complaint-desc">${escapeHtml(item.description)}</p>

            <div class="complaint-meta">
              <span>Bildiren: <strong>${escapeHtml(item.reporterName)}</strong></span>
              <span>${escapeHtml(item.date)}</span>
            </div>
          </article>
        `;
      })
      .join("");
  }

  /* ---------- Eylemler (Odaya Katılma / Ayrılma / Yedek / Silme) ---------- */
  function joinRoom(roomId) {
    const room = getRoomById(roomId);
    if (!room || !state.currentUser) return;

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

    room.waitlist = room.waitlist.filter(
      (p) => p.email.toLowerCase() !== state.currentUser.email.toLowerCase()
    );

    saveState();
    renderApp();
    showToast(`"${room.title}" yedek sırasından çıktınız.`, "orange");
  }

  function deleteRoom(roomId) {
    const room = getRoomById(roomId);
    if (!room) return;
    const confirmed = window.confirm(`"${room.title}" odasını kalıcı olarak silmek istiyor musunuz?`);
    if (!confirmed) return;

    state.rooms = state.rooms.filter((r) => r.id !== roomId);
    if (openDetailRoomId === roomId) {
      closeModal("room-detail-modal");
    }
    saveState();
    renderApp();
    showToast("Oda silindi.", "danger");
  }

  function reportRoom(roomId) {
    const room = getRoomById(roomId);
    if (!room) return;
    closeModal("room-detail-modal");
    state.activeView = "complaints";
    saveState();
    renderApp();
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
    else if (action === "delete-room") deleteRoom(roomId);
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

    // Spor Filtreleri
    document.getElementById("sport-filters").addEventListener("click", (event) => {
      const btn = event.target.closest(".filter-pill");
      if (!btn) return;
      selectedSport = btn.dataset.sport;
      renderSportFilters();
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
      selectedSport = "Tümü";
      statusFilter = "all";
      searchQuery = "";
      document.getElementById("room-search-input").value = "";
      document.querySelectorAll(".status-chip").forEach((c) => {
        c.classList.toggle("active", c.dataset.statusFilter === "all");
      });
      renderSportFilters();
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

    // Yeni Oda Modalı Açma
    const openCreateModal = () => {
      document.getElementById("create-room-error").classList.add("hidden");
      openModal("create-room-modal");
      window.setTimeout(() => document.getElementById("room-title").focus(), 40);
    };

    document.getElementById("open-create-modal-btn").addEventListener("click", openCreateModal);
    document.getElementById("empty-create-btn").addEventListener("click", openCreateModal);

    // Yeni Oda Oluşturma Formu
    document.getElementById("create-room-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const errBox = document.getElementById("create-room-error");
      const errText = document.getElementById("create-room-error-text");

      const sport = document.getElementById("room-sport").value;
      const level = document.getElementById("room-level").value;
      const title = document.getElementById("room-title").value.trim();
      const dateTime = document.getElementById("room-datetime").value.trim();
      const location = document.getElementById("room-location").value.trim();
      const capacity = Number(document.getElementById("room-capacity").value);
      const note = document.getElementById("room-note").value.trim();

      if (!title || !dateTime || !location) {
        errText.textContent = "Lütfen oda başlığı, gün/saat ve saha/konum alanlarını doldurun.";
        errBox.classList.remove("hidden");
        return;
      }

      if (!Number.isFinite(capacity) || capacity < 2 || capacity > 14) {
        errText.textContent = "Kontenjan 2 ile 14 arasında olmalıdır.";
        errBox.classList.remove("hidden");
        return;
      }

      errBox.classList.add("hidden");

      const newRoom = {
        id: `oda-${Date.now()}`,
        sport,
        title,
        dateTime,
        location,
        level,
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
      selectedSport = "Tümü";
      statusFilter = "all";
      searchQuery = "";
      document.getElementById("room-search-input").value = "";
      document.querySelectorAll(".status-chip").forEach((c) => {
        c.classList.toggle("active", c.dataset.statusFilter === "all");
      });

      event.target.reset();
      document.getElementById("room-capacity").value = "6";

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
        target,
        type,
        description,
        status: "İnceleniyor",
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
