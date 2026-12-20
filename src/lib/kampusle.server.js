import { KURUMSAL_ALANLAR, KURUMSAL_EPOSTA_HATASI, kurumsalEpostaMi } from "@/lib/kampusle";

const UNIVERSITE_HARITA = Object.fromEntries(
  KURUMSAL_ALANLAR.map((alan) => [alan, "Manisa Celal Bayar Üniversitesi"])
);

export function universiteAdi(email) {
  const alan = String(email || "").trim().toLowerCase().split("@")[1] || "";
  if (!alan) return "Üniversite";
  if (UNIVERSITE_HARITA[alan]) return UNIVERSITE_HARITA[alan];
  const temel = alan.replace(/\.edu\.tr$/, "").toUpperCase();
  return `${temel} Üniversitesi`;
}

export async function oturumKullanicisi(ziyaretci) {
  try {
    const kullanici = await ziyaretci.auth.me();
    return kullanici?.email ? kullanici : null;
  } catch {
    return null;
  }
}

export function profilAktifMi(profil) {
  if (!profil) throw new Error("Profil bulunamadı.");
  if (profil.durum === "banlandi") {
    throw new Error("Hesabınız moderasyon kararıyla askıya alınmıştır.");
  }
  return profil;
}

export async function profilCoz(servis, profileId, kullanici) {
  if (profileId) {
    let profil = null;
    try {
      profil = await servis.entities.KampusKullanici.get(profileId);
    } catch (e) {
      if (e?.status && e.status !== 404) throw e;
      profil = null;
    }
    if (!profil) throw new Error("Profil bulunamadı.");
    // Demo hesapları kurumsal alan kuralından muaftır (1 tık demo girişi).
    if (profil.demo === true) return profil;
    // Kurumsal alan dışındaki hesaplar (ör. gmail.com, farklı üniversiteler) giriş yapamaz.
    if (kullanici?.email && !kurumsalEpostaMi(kullanici.email)) {
      throw new Error(KURUMSAL_EPOSTA_HATASI);
    }
    if (kullanici && profil.email === kullanici.email) return profil;
    throw new Error("Bu işlem için yetkiniz yok.");
  }

  if (!kullanici?.email) return null;
  // Gerçek hesaplar için kurumsal alan zorunludur.
  if (!kurumsalEpostaMi(kullanici.email)) throw new Error(KURUMSAL_EPOSTA_HATASI);

  const mevcut = await servis.entities.KampusKullanici.filter({ email: kullanici.email });
  if (mevcut?.length) return mevcut[0];

  return await servis.entities.KampusKullanici.create({
    ad_soyad: kullanici.full_name || kullanici.email.split("@")[0],
    email: kullanici.email,
    universite: universiteAdi(kullanici.email),
    bolum: "Bölüm belirtilmedi",
    rol: "ogrenci",
    durum: "aktif",
    demo: false,
  });
}

export async function moderetorCoz(servis, profileId, kullanici) {
  const profil = await profilCoz(servis, profileId, kullanici);
  profilAktifMi(profil);
  if (profil.rol !== "moderator") {
    throw new Error("Bu alana yalnızca moderatörler erişebilir.");
  }
  return profil;
}