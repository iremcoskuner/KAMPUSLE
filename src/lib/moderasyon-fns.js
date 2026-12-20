import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { moderetorCoz, oturumKullanicisi } from "@/lib/kampusle.server";

async function moderatorBaglam(context, profileId) {
  const servis = context.getBase44().asServiceRole;
  const kullanici = await oturumKullanicisi(context.getBase44());
  const profil = await moderetorCoz(servis, profileId, kullanici);
  return { servis, profil };
}

export const moderasyonVerisi = createServerFn({ method: "POST" })
  .validator(z.object({ profileId: z.string() }))
  .handler(async ({ data, context }) => {
    const { servis } = await moderatorBaglam(context, data.profileId);

    const sikayetSayfasi = await servis.entities.Sikayet.filter(
      {},
      { sort: "-created_date", limit: 100 }
    );
    const kullaniciSayfasi = await servis.entities.KampusKullanici.filter(
      { rol: "ogrenci" },
      { sort: "ad_soyad", limit: 200 }
    );

    const ham = sikayetSayfasi?.items || [];

    // Kullanıcı başına toplam şikayet sayısı (tekrarlayan ihlalleri görünür kılmak için).
    const sayim = {};
    for (const s of ham) {
      if (!s.sikayet_edilen_id) continue;
      sayim[s.sikayet_edilen_id] = (sayim[s.sikayet_edilen_id] || 0) + 1;
    }

    const sikayetler = ham
      .map((s) => ({ ...s, edilen_toplam: sayim[s.sikayet_edilen_id] || 0 }))
      .sort((a, b) => {
        const aAcik = a.durum === "inceleniyor" ? 0 : 1;
        const bAcik = b.durum === "inceleniyor" ? 0 : 1;
        if (aAcik !== bAcik) return aAcik - bAcik;
        return new Date(b.created_date).getTime() - new Date(a.created_date).getTime();
      });

    const kullanicilar = (kullaniciSayfasi?.items || []).map((k) => ({
      ...k,
      sikayet_sayisi: sayim[k.id] || 0,
    }));

    return { sikayetler, kullanicilar };
  });

export const sikayetSonuclandir = createServerFn({ method: "POST" })
  .validator(
    z.object({
      profileId: z.string(),
      sikayetId: z.string(),
      karar: z.enum(["dogrulandi", "hatali_bildirim"]),
      cozumNotu: z.string().max(1000).optional(),
      banla: z.boolean(),
    })
  )
  .handler(async ({ data, context }) => {
    const { servis, profil } = await moderatorBaglam(context, data.profileId);
    const sikayet = await servis.entities.Sikayet.get(data.sikayetId);
    const notu = (data.cozumNotu || "").trim();

    if (data.banla) {
      const hedef = await servis.entities.KampusKullanici.get(sikayet.sikayet_edilen_id);
      if (profil.demo && !hedef.demo) {
        throw new Error("Demo moderatör hesabı gerçek kullanıcıları banlayamaz.");
      }
      await servis.entities.KampusKullanici.update(sikayet.sikayet_edilen_id, {
        durum: "banlandi",
        ban_gerekce: notu || "Moderasyon kararı",
      });
    }

    const guncel = await servis.entities.Sikayet.update(sikayet.id, {
      durum: "cozumlendi",
      karar: data.banla ? "dogrulandi" : data.karar,
      cozum_notu: notu,
      moderasyon_tarihi: new Date().toISOString(),
    });

    const temelMesaj = data.banla
      ? "Değerlendirme sonucu: şikayet ettiğiniz kişi banlandı."
      : "Değerlendirme sonucu: şikayetiniz incelendi ve gerçek olmadığı için banlama işlemi yapılmadı.";

    await servis.entities.Bildirim.create({
      kullanici_id: sikayet.sikayet_eden_id,
      baslik: data.banla ? "Şikayetiniz sonuçlandı: ban uygulandı" : "Şikayetiniz sonuçlandı",
      mesaj: notu ? `${temelMesaj} Moderatör notu: ${notu}` : temelMesaj,
      tur: "sikayet",
      okundu: false,
      oda_id: sikayet.oda_id || "",
    });

    if (data.banla) {
      await servis.entities.Bildirim.create({
        kullanici_id: sikayet.sikayet_edilen_id,
        baslik: "Hesabınız askıya alındı",
        mesaj: notu
          ? `Hesabınız moderasyon kararıyla askıya alınmıştır. Gerekçe: ${notu}`
          : "Hesabınız moderasyon kararıyla askıya alınmıştır.",
        tur: "ban",
        okundu: false,
      });
    }

    return { sikayet: guncel, moderator: profil.ad_soyad };
  });

export const kullaniciBanDurumu = createServerFn({ method: "POST" })
  .validator(z.object({ profileId: z.string(), hedefId: z.string(), banla: z.boolean() }))
  .handler(async ({ data, context }) => {
    const { servis, profil } = await moderatorBaglam(context, data.profileId);
    const hedef = await servis.entities.KampusKullanici.get(data.hedefId);
    if (profil.demo && !hedef.demo) {
      throw new Error("Demo moderatör hesabı gerçek kullanıcıların durumunu değiştiremez.");
    }
    if (hedef.rol === "moderator") {
      throw new Error("Moderatör hesapları bu ekrandan banlanamaz.");
    }

    const guncel = await servis.entities.KampusKullanici.update(hedef.id, {
      durum: data.banla ? "banlandi" : "aktif",
      ban_gerekce: data.banla ? "Moderasyon kararı" : "",
    });

    await servis.entities.Bildirim.create({
      kullanici_id: hedef.id,
      baslik: data.banla ? "Hesabınız askıya alındı" : "Hesabınız yeniden aktif",
      mesaj: data.banla
        ? "Hesabınız moderasyon kararıyla askıya alınmıştır."
        : "Hesabınızın askıya alınması kaldırıldı. kampüsle'ye tekrar hoş geldiniz.",
      tur: "ban",
      okundu: false,
    });

    return { kullanici: guncel };
  });