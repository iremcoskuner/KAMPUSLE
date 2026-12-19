/* ==========================================================================
   KampüsSpor — Uygulama Mantığı, Demo Verileri ve localStorage Yönetimi
   ========================================================================== */

(() => {
  "use strict";

  const STORAGE_KEY = "kampusspor_state_v1";

  const SPORTS = ["Tümü", "Voleybol", "Tenis", "Futbol", "Basketbol", "Badminton"];

  const DEMO_STUDENT = {
    name: "Zeynep Kaya",
    email: "zeynep.kaya@ogr.cbu.edu.tr",
  };

  const NON_UNI_EMAIL_ERROR =
    "Bu platform yalnızca üniversite öğrencilerine özeldir. Lütfen geçerli bir üniversite/öğrenci e-posta adresi girin.";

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
      return parsed;
    } catch {
      return createSeedState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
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
    // Giriş Formu
    const loginForm = document.getElementById("login-form");
    const loginError = document.getElementById("login-error");
    const loginErrorText = document.getElementById("login-error-text");

    loginForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = document.getElementById("login-name").value.trim();
      const email = document.getElementById("login-email").value.trim().toLowerCase();

      if (name.length < 2) {
        loginErrorText.textContent = "Lütfen ad ve soyadınızı eksiksiz girin.";
        loginError.classList.remove("hidden");
        return;
      }

      if (!isValidUniversityEmail(email)) {
        loginErrorText.textContent = NON_UNI_EMAIL_ERROR;
        loginError.classList.remove("hidden");
        return;
      }

      loginError.classList.add("hidden");
      state.currentUser = { name, email };
      state.activeView = "rooms";
      saveState();
      renderApp();
      showToast(`Hoş geldin, ${name}! Spor odaları hazır.`);
    });

    // Hızlı Demo Girişi
    document.getElementById("demo-login-btn").addEventListener("click", () => {
      loginError.classList.add("hidden");
      state.currentUser = { ...DEMO_STUDENT };
      state.activeView = "rooms";
      saveState();
      renderApp();
      showToast(`Demo girişi başarılı! Hoş geldin, ${DEMO_STUDENT.name}.`);
    });

    // Çıkış Yap
    document.getElementById("logout-btn").addEventListener("click", () => {
      state.currentUser = null;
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
})();
