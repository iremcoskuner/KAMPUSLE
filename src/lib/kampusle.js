export const KATEGORILER = [
  { id: "spor", ad: "Spor", ikon: "spor" },
  { id: "ders", ad: "Ders", ikon: "ders" },
  { id: "muzik", ad: "Müzik", ikon: "muzik" },
];

export const KATEGORI_ETIKET = {
  spor: "Spor",
  ders: "Ders",
  muzik: "Müzik",
};

export const SEBEP_ETIKET = {
  konu_disi: "Konu Dışı / Uygunsuz Oda",
  gelmedi: "Buluşmaya Gelmedi (No-Show)",
  saygisiz: "Saygısız / Rahatsız Edici Davranış",
  diger: "Diğer",
};

export const SIKAYET_DURUM_ETIKET = {
  inceleniyor: "İnceleniyor",
  cozumlendi: "Çözümlendi",
};

export const KARAR_ETIKET = {
  dogrulandi: "Doğrulandı",
  hatali_bildirim: "Hatalı Bildirim",
};

export const KULLANICI_DURUM_ETIKET = {
  aktif: "Aktif",
  banlandi: "Banlandı",
};

export const SPOR_DALLARI = ["Voleybol", "Tenis", "Futbol", "Basketbol", "Badminton"];
export const SPOR_SEVIYELERI = ["Keyfine / Başlangıç", "Orta Seviye", "Maç"];
export const DERS_SINIFLARI = ["1. Sınıf", "2. Sınıf", "3. Sınıf", "4. Sınıf"];
export const DERS_MODLARI = ["Çalışma Arkadaşı", "Üst Dönem Destek"];
export const ORTAK_DERSLER = [
  "Fizik 1",
  "Matematik 1",
  "Lineer Cebir",
  "Programlama",
  "Temel Mühendislik",
];
export const ENSTRUMANLAR = ["Gitar", "Piyano", "Keman", "Vokal", "Ritim"];
export const MUZIK_SEVIYELERI = ["Başlangıç", "Orta", "İleri"];
export const MUZIK_MODLARI = ["Birlikte Çalışma", "Mentorluk / Destek"];

export function tarihFormatla(deger) {
  if (!deger) return "";
  const d = new Date(deger);
  if (Number.isNaN(d.getTime())) return deger;
  const gun = d.toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "short",
    weekday: "short",
    timeZone: "Europe/Istanbul",
  });
  const saat = d.toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Istanbul",
  });
  return `${gun} • ${saat}`;
}

export function kisaTarih(deger) {
  if (!deger) return "";
  const d = new Date(deger);
  if (Number.isNaN(d.getTime())) return deger;
  return d.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Europe/Istanbul",
  });
}

export function katilimciSayisi(oda) {
  return (oda?.katilimcilar || []).length;
}

export function suresiDolduMu(oda) {
  if (!oda?.tarih) return false;
  const zaman = new Date(oda.tarih).getTime();
  return Number.isFinite(zaman) && zaman < Date.now();
}

export function odaDurumu(oda) {
  if (oda?.durum === "iptal") return "iptal";
  if (oda?.durum === "suresi_doldu" || suresiDolduMu(oda)) return "suresi_doldu";
  if (katilimciSayisi(oda) >= (oda?.kontenjan || 0)) return "dolu";
  return "acik";
}

export const ODA_DURUM_ETIKET = {
  acik: "Açık",
  dolu: "ODA DOLU",
  iptal: "İptal Edildi",
  suresi_doldu: "Süresi Doldu",
};

export function odaBasligi({ kategori, bolum, ders, alt_kategori, seviye, mod }) {
  if (kategori === "ders") {
    const parcalar = [bolum, ders, mod === "Üst Dönem Destek" ? "Üst Dönem Desteği" : "Çalışma Odası"];
    return parcalar.filter(Boolean).join(" • ");
  }
  if (kategori === "muzik") {
    const parcalar = [seviye, `${alt_kategori} Çalışma Odası`];
    return parcalar.filter(Boolean).join(" • ");
  }
  const parcalar = [alt_kategori, seviye].filter(Boolean);
  return parcalar.join(" • ");
}

export function universiteKisaltma(email) {
  const alan = (email || "").split("@")[1] || "";
  if (!alan) return "";
  const ilk = alan.split(".")[0];
  return ilk.charAt(0).toUpperCase() + ilk.slice(1);
}

export function basHarfler(ad) {
  if (!ad) return "?";
  return ad
    .trim()
    .split(" ")
    .slice(0, 2)
    .map((p) => p.charAt(0).toLocaleUpperCase("tr-TR"))
    .join("");
}

// Kurumsal e-posta kuralı: @cbu.edu.tr veya @ogr.cbu.edu.tr (büyük/küçük harf duyarsız, kırpılmış).
export const KURUMSAL_ALAN = "cbu.edu.tr";
export const KURUMSAL_ALANLAR = ["cbu.edu.tr", "ogr.cbu.edu.tr"];
export const KURUMSAL_EPOSTA_HATASI =
  "Yalnızca @cbu.edu.tr veya @ogr.cbu.edu.tr uzantılı kurumsal e-posta adresleriyle giriş yapabilirsiniz.";

export function kurumsalEpostaMi(deger) {
  const eposta = String(deger || "").trim().toLowerCase();
  const parcalar = eposta.split("@");
  if (parcalar.length !== 2 || !parcalar[0]) return false;
  return KURUMSAL_ALANLAR.includes(parcalar[1]);
}

// Türkçe karakter duyarlı arama normalizasyonu (İ/i, I/ı, Ş/ş, Ğ/ğ, Ü/ü, Ö/ö, Ç/ç).
export function aramaNormalize(deger) {
  return String(deger || "")
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/\s+/g, " ")
    .trim();
}

export function odaAramaEslesiyor(oda, sorgu) {
  const q = aramaNormalize(sorgu);
  if (!q) return true;
  const alanlar = [
    oda?.baslik,
    oda?.kategori,
    oda?.alt_kategori,
    oda?.ders,
    oda?.bolum,
    oda?.sinif,
    oda?.seviye,
    oda?.mod,
    oda?.bulusma_noktasi,
    oda?.ev_sahibi_ad,
    ...(Array.isArray(oda?.etiketler) ? oda.etiketler : []),
  ];
  return alanlar.some((alan) => aramaNormalize(alan).includes(q));
}