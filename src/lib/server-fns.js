import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { KURUMSAL_EPOSTA_HATASI, kurumsalEpostaMi, odaBasligi } from "@/lib/kampusle";
import { oturumKullanicisi, profilAktifMi, profilCoz, universiteAdi } from "@/lib/kampusle.server";

const SURESI_DOLDU = "suresi_doldu";

async function baglam(context, profileId) {
  const servis = context.getBase44().asServiceRole;
  const kullanici = await oturumKullanicisi(context.getBase44());
  const profil = await profilCoz(servis, profileId || null, kullanici);
  return { servis, profil };
}

// Etkinlik tarihi geçmiş odaları otomatik olarak "Süresi Doldu" durumuna alır.
async function suresiDolanlariKapat(servis, odalar) {
  const simdi = Date.now();
  const dolanlar = odalar.filter(
    (o) =>
      (o.durum === "acik" || o.durum === "dolu") &&
      o.tarih &&
      new Date(o.tarih).getTime() < simdi
  );
  if (!dolanlar.length) return odalar;
  const idler = new Set(dolanlar.map((o) => o.id));
  await servis.entities.Oda.bulkUpdate(dolanlar.map((o) => ({ id: o.id, durum: SURESI_DOLDU })));
  return odalar.map((o) => (idler.has(o.id) ? { ...o, durum: SURESI_DOLDU } : o));
}

export const demoProfilGetir = createServerFn({ method: "POST" })
  .validator(z.object({ rol: z.enum(["ogrenci", "moderator"]) }))
  .handler(async ({ data, context }) => {
    const servis = context.getBase44().asServiceRole;
    // Askıya alınmış demo hesabı da döner; oturum katmanı askıya alma uyarısını gösterir.
    const liste = await servis.entities.KampusKullanici.filter({
      demo: true,
      rol: data.rol,
    });
    const profil = liste?.[0];
    if (!profil) throw new Error("Demo hesabı bulunamadı.");
    return { profile: profil };
  });

export const oturumProfil = createServerFn({ method: "POST" })
  .validator(z.object({ profileId: z.string().optional().nullable() }))
  .handler(async ({ data, context }) => {
    const servis = context.getBase44().asServiceRole;
    const kullanici = await oturumKullanicisi(context.getBase44());
    const profil = await profilCoz(servis, data.profileId || null, kullanici);
    return { profile: profil };
  });

export const odaAkisi = createServerFn({ method: "POST" })
  .validator(z.object({ profileId: z.string(), kategori: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const { servis, profil } = await baglam(context, data.profileId);
    profilAktifMi(profil);

    const sayfa = await servis.entities.Oda.filter({}, { sort: "-created_date", limit: 100 });
    const hepsi = await suresiDolanlariKapat(servis, sayfa?.items || []);
    const filtreli = data.kategori && data.kategori !== "tumu"
      ? hepsi.filter((o) => o.kategori === data.kategori)
      : hepsi;

    const tariheGore = (a, b) => new Date(a.tarih).getTime() - new Date(b.tarih).getTime();
    const sirali = filtreli
      .filter((o) => o.durum !== SURESI_DOLDU)
      .sort((a, b) => {
        const iptalA = a.durum === "iptal" ? 1 : 0;
        const iptalB = b.durum === "iptal" ? 1 : 0;
        if (iptalA !== iptalB) return iptalA - iptalB;
        return tariheGore(a, b);
      });
    const gecmis = filtreli
      .filter((o) => o.durum === SURESI_DOLDU)
      .sort((a, b) => -tariheGore(a, b));

    return { odalar: sirali, gecmis, profile: profil };
  });

export const profilOdalari = createServerFn({ method: "POST" })
  .validator(z.object({ profileId: z.string() }))
  .handler(async ({ data, context }) => {
    const { servis, profil } = await baglam(context, data.profileId);
    profilAktifMi(profil);

    const sayfa = await servis.entities.Oda.filter({}, { sort: "-created_date", limit: 200 });
    const hepsi = await suresiDolanlariKapat(servis, sayfa?.items || []);

    const sira = (a, b) => {
      const gecmisA = a.durum === SURESI_DOLDU || a.durum === "iptal" ? 1 : 0;
      const gecmisB = b.durum === SURESI_DOLDU || b.durum === "iptal" ? 1 : 0;
      if (gecmisA !== gecmisB) return gecmisA - gecmisB;
      return new Date(a.tarih).getTime() - new Date(b.tarih).getTime();
    };

    const actigi = hepsi.filter((o) => o.ev_sahibi_id === profil.id).sort(sira);
    const katildigi = hepsi
      .filter((o) => o.ev_sahibi_id !== profil.id && (o.katilimcilar || []).includes(profil.id))
      .sort(sira);

    return { profile: profil, katildigi, actigi };
  });

export const kayitProfilGuncelle = createServerFn({ method: "POST" })
  .validator(
    z.object({
      adSoyad: z.string().min(2).max(80),
      bolum: z.string().max(80).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const servis = context.getBase44().asServiceRole;
    const kullanici = await oturumKullanicisi(context.getBase44());
    if (!kullanici?.email) return { ok: false };
    if (!kurumsalEpostaMi(kullanici.email)) throw new Error(KURUMSAL_EPOSTA_HATASI);

    const bolum = (data.bolum || "").trim() || "Bölüm belirtilmedi";
    const adSoyad = data.adSoyad.trim();
    const mevcut = await servis.entities.KampusKullanici.filter({ email: kullanici.email });
    if (mevcut?.length) {
      await servis.entities.KampusKullanici.update(mevcut[0].id, { ad_soyad: adSoyad, bolum });
    } else {
      await servis.entities.KampusKullanici.create({
        ad_soyad: adSoyad,
        email: kullanici.email,
        universite: universiteAdi(kullanici.email),
        bolum,
        rol: "ogrenci",
        durum: "aktif",
        demo: false,
      });
    }
    return { ok: true };
  });

export const odaOlustur = createServerFn({ method: "POST" })
  .validator(
    z.object({
      profileId: z.string(),
      veri: z.object({
        kategori: z.enum(["spor", "ders", "muzik"]),
        alt_kategori: z.string().max(120).optional(),
        ders: z.string().max(120).optional(),
        bolum: z.string().max(120).optional(),
        sinif: z.string().max(60).optional(),
        seviye: z.string().max(60).optional(),
        mod: z.string().max(60).optional(),
        kontenjan: z.number().min(2).max(12),
        tarih: z.string().min(4),
        bulusma_noktasi: z.string().min(3).max(160),
      }),
    })
  )
  .handler(async ({ data, context }) => {
    const { servis, profil } = await baglam(context, data.profileId);
    profilAktifMi(profil);

    const v = data.veri;
    if (v.kategori === "ders" && (!v.bolum || !v.ders)) {
      throw new Error("Ders odaları için bölüm ve ders bilgisi zorunludur.");
    }
    if (v.kategori !== "ders" && !v.alt_kategori) {
      throw new Error("Lütfen bir alt kategori seçin.");
    }
    if (new Date(v.tarih).getTime() < Date.now()) {
      throw new Error("Buluşma tarihi geçmişte olamaz. İleri bir tarih ve saat seçin.");
    }

    const baslik = odaBasligi({
      kategori: v.kategori,
      bolum: v.bolum,
      ders: v.ders,
      alt_kategori: v.alt_kategori,
      seviye: v.seviye,
      mod: v.mod,
    });

    const etiketler = [v.bolum, v.ders, v.sinif, v.alt_kategori, v.seviye, v.mod].filter(Boolean);

    const oda = await servis.entities.Oda.create({
      baslik,
      kategori: v.kategori,
      alt_kategori: v.alt_kategori || "",
      ders: v.ders || "",
      bolum: v.bolum || "",
      sinif: v.sinif || "",
      seviye: v.seviye || "",
      mod: v.mod || "",
      kontenjan: v.kontenjan,
      tarih: v.tarih,
      bulusma_noktasi: v.bulusma_noktasi,
      ev_sahibi_id: profil.id,
      ev_sahibi_ad: profil.ad_soyad,
      katilimcilar: [profil.id],
      katilimci_adlari: [profil.ad_soyad],
      etiketler,
      durum: "acik",
    });

    return { oda };
  });

export const odayaKatil = createServerFn({ method: "POST" })
  .validator(z.object({ profileId: z.string(), odaId: z.string() }))
  .handler(async ({ data, context }) => {
    const { withTransaction } = await import("@/lib/db.server");
    const { servis, profil } = await baglam(context, data.profileId);
    profilAktifMi(profil);

    return withTransaction(() => {
      const oda = servis.entities.Oda.get(data.odaId);
      if (oda.durum === "iptal") throw new Error("Bu oda iptal edildiği için katılamazsınız.");
      if (oda.durum === SURESI_DOLDU || (oda.tarih && new Date(oda.tarih).getTime() < Date.now())) {
        if (oda.durum !== SURESI_DOLDU) {
          servis.entities.Oda.update(oda.id, { durum: SURESI_DOLDU });
        }
        throw new Error("Bu odanın süresi doldu, katılım kapandı.");
      }

      const idler = oda.katilimcilar || [];
      const adlar = oda.katilimci_adlari || [];
      if (idler.includes(profil.id)) return { oda };

      if (idler.length >= oda.kontenjan) throw new Error("Oda doldu, katılım kapandı.");

      const yeniIdler = [...idler, profil.id];
      const yeniAdlar = [...adlar, profil.ad_soyad];
      const guncel = servis.entities.Oda.update(oda.id, {
        katilimcilar: yeniIdler,
        katilimci_adlari: yeniAdlar,
        durum: yeniIdler.length >= oda.kontenjan ? "dolu" : "acik",
      });

      if (oda.ev_sahibi_id && oda.ev_sahibi_id !== profil.id) {
        servis.entities.Bildirim.create({
          kullanici_id: oda.ev_sahibi_id,
          baslik: "Odanıza yeni katılım",
          mesaj: `${profil.ad_soyad}, "${oda.baslik}" odanıza katıldı.`,
          tur: "sistem",
          okundu: false,
          oda_id: oda.id,
        });
      }

      return { oda: guncel };
    });
  });

export const odadanAyril = createServerFn({ method: "POST" })
  .validator(z.object({ profileId: z.string(), odaId: z.string() }))
  .handler(async ({ data, context }) => {
    const { servis, profil } = await baglam(context, data.profileId);
    profilAktifMi(profil);
    const oda = await servis.entities.Oda.get(data.odaId);
    if (oda.ev_sahibi_id === profil.id) {
      throw new Error("Ev sahibi odadan ayrılamaz. Odayı iptal edebilirsiniz.");
    }
    if (oda.durum === SURESI_DOLDU || (oda.tarih && new Date(oda.tarih).getTime() < Date.now())) {
      throw new Error("Süresi dolmuş odadan ayrılamazsınız.");
    }

    const idler = oda.katilimcilar || [];
    const adlar = oda.katilimci_adlari || [];
    const indeks = idler.indexOf(profil.id);
    const yeniIdler = idler.filter((k) => k !== profil.id);
    const yeniAdlar = adlar.filter((_, i) => i !== indeks);

    const guncel = await servis.entities.Oda.update(oda.id, {
      katilimcilar: yeniIdler,
      katilimci_adlari: yeniAdlar,
      durum: oda.durum === "iptal" ? "iptal" : "acik",
    });

    return { oda: guncel };
  });

export const odayiIptalEt = createServerFn({ method: "POST" })
  .validator(z.object({ profileId: z.string(), odaId: z.string() }))
  .handler(async ({ data, context }) => {
    const { servis, profil } = await baglam(context, data.profileId);
    profilAktifMi(profil);
    const oda = await servis.entities.Oda.get(data.odaId);
    if (oda.ev_sahibi_id !== profil.id) {
      throw new Error("Yalnızca oda sahibi odayı iptal edebilir.");
    }
    if (oda.durum === "iptal") return { oda };
    if (oda.durum === SURESI_DOLDU) {
      throw new Error("Süresi dolmuş odalar iptal edilemez.");
    }

    const guncel = await servis.entities.Oda.update(oda.id, { durum: "iptal" });

    const digerleri = (oda.katilimcilar || []).filter((id) => id !== profil.id);
    if (digerleri.length) {
      await servis.entities.Bildirim.bulkCreate(
        digerleri.map((id) => ({
          kullanici_id: id,
          baslik: "Oda iptal edildi",
          mesaj: `Katıldığınız '${oda.baslik}' odası ev sahibi tarafından iptal edildi.`,
          tur: "iptal",
          okundu: false,
          oda_id: oda.id,
        }))
      );
    }

    return { oda: guncel };
  });

export const sikayetEt = createServerFn({ method: "POST" })
  .validator(
    z.object({
      profileId: z.string(),
      odaId: z.string(),
      sikayetEdilenId: z.string(),
      sebep: z.enum(["konu_disi", "gelmedi", "saygisiz", "diger"]),
      aciklama: z.string().min(5).max(1000),
    })
  )
  .handler(async ({ data, context }) => {
    const { servis, profil } = await baglam(context, data.profileId);
    profilAktifMi(profil);
    if (data.sikayetEdilenId === profil.id) {
      throw new Error("Kendinizi şikayet edemezsiniz.");
    }

    const oda = await servis.entities.Oda.get(data.odaId);
    let hedef = null;
    try {
      hedef = await servis.entities.KampusKullanici.get(data.sikayetEdilenId);
    } catch {
      hedef = null;
    }

    const sikayet = await servis.entities.Sikayet.create({
      sikayet_eden_id: profil.id,
      sikayet_eden_ad: profil.ad_soyad,
      sikayet_edilen_id: data.sikayetEdilenId,
      sikayet_edilen_ad: hedef?.ad_soyad || "Bilinmeyen kullanıcı",
      oda_id: oda.id,
      oda_baslik: oda.baslik,
      sebep: data.sebep,
      aciklama: data.aciklama,
      durum: "inceleniyor",
    });

    return { sikayet };
  });

export const bildirimleriGetir = createServerFn({ method: "POST" })
  .validator(z.object({ profileId: z.string() }))
  .handler(async ({ data, context }) => {
    const { servis, profil } = await baglam(context, data.profileId);
    if (!profil) return { bildirimler: [], profile: null };
    const sayfa = await servis.entities.Bildirim.filter(
      { kullanici_id: profil.id },
      { sort: "-created_date", limit: 50 }
    );
    return { bildirimler: sayfa?.items || [], profile: profil };
  });

export const bildirimleriOkunduYap = createServerFn({ method: "POST" })
  .validator(z.object({ profileId: z.string() }))
  .handler(async ({ data, context }) => {
    const { servis, profil } = await baglam(context, data.profileId);
    if (!profil) return { ok: true };
    await servis.entities.Bildirim.updateMany(
      { kullanici_id: profil.id, okundu: false },
      { $set: { okundu: true } }
    );
    return { ok: true };
  });

export const sikayetlerim = createServerFn({ method: "POST" })
  .validator(z.object({ profileId: z.string() }))
  .handler(async ({ data, context }) => {
    const { servis, profil } = await baglam(context, data.profileId);
    if (!profil) return { sikayetler: [] };
    const sayfa = await servis.entities.Sikayet.filter(
      { sikayet_eden_id: profil.id },
      { sort: "-created_date", limit: 50 }
    );
    return { sikayetler: sayfa?.items || [] };
  });