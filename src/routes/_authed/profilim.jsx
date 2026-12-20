import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Loader2,
  Mail,
  BookOpen,
  GraduationCap,
  DoorOpen,
  PlusCircle,
  UserRound,
  CalendarCheck,
} from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/components/SessionProvider";
import ProfilOdaKarti from "@/components/ProfilOdaKarti";
import OdaDetayDiyalogu from "@/components/OdaDetayDiyalogu";
import { basHarfler } from "@/lib/kampusle";
import { useCanliYenile } from "@/hooks/useCanliYenile";
import { profilOdalari, odadanAyril, odayiIptalEt } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/profilim")({
  head: () => ({ meta: [{ title: "Profilim • kampüsle" }] }),
  component: ProfilimSayfasi,
});

function ProfilimSayfasi() {
  const { profile, bildirimleriYenile } = useSession();
  const [katildigi, setKatildigi] = useState([]);
  const [actigi, setActigi] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [mesgulId, setMesgulId] = useState(null);
  const [detayOda, setDetayOda] = useState(null);
  const imzaRef = useRef("");

  const yukle = useCallback(async (sessiz = false) => {
    if (!profile?.id) return;
    if (!sessiz) setYukleniyor(true);
    try {
      const sonuc = await profilOdalari({ data: { profileId: profile.id } });
      const yeni = { katildigi: sonuc.katildigi || [], actigi: sonuc.actigi || [] };
      const imza = JSON.stringify(yeni);
      if (sessiz && imza === imzaRef.current) return;
      imzaRef.current = imza;
      setKatildigi(yeni.katildigi);
      setActigi(yeni.actigi);
    } catch (e) {
      if (!sessiz) toast.error(e?.message || "Odaların yüklenemedi.");
    } finally {
      if (!sessiz) setYukleniyor(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    yukle();
  }, [yukle]);

  // Katıldığım / açtığım odalardaki canlı değişiklikleri (doluluk, iptal, süre bitişi) anında yansıt.
  useCanliYenile(() => yukle(true), { varliklar: ["Oda"], aralik: 5000, etkin: !!profile?.id });

  async function islem(oda, fn, basari) {
    setMesgulId(oda.id);
    try {
      await fn();
      toast.success(basari);
      await yukle(true);
      bildirimleriYenile?.();
    } catch (e) {
      toast.error(e?.message || "İşlem tamamlanamadı.");
    } finally {
      setMesgulId(null);
    }
  }

  const aktifKatilim = katildigi.filter((o) => o.durum !== "iptal" && o.durum !== "suresi_doldu").length;
  const aktifActigi = actigi.filter((o) => o.durum !== "iptal" && o.durum !== "suresi_doldu").length;

  return (
    <div className="mx-auto max-w-4xl">
      <section className="grad-hero anim-gir relative overflow-hidden rounded-3xl px-6 py-8 text-white sm:px-8 sm:py-9">
        <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-fuchsia-400/25 blur-3xl" />
        <div className="pointer-events-none absolute -left-10 bottom-0 h-40 w-40 rounded-full bg-blue-400/25 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white/15 text-[20px] font-bold text-white ring-1 ring-inset ring-white/30 backdrop-blur">
              {basHarfler(profile?.ad_soyad)}
            </span>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-indigo-200">
                <UserRound className="h-3.5 w-3.5" /> Profilim
              </p>
              <h1 className="mt-1 truncate font-display text-[28px] leading-tight tracking-tight sm:text-[32px]">
                {profile?.ad_soyad}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-indigo-100">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" /> {profile?.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5" /> {profile?.bolum || "Bölüm belirtilmedi"}
                </span>
                {profile?.universite && (
                  <span className="inline-flex items-center gap-1.5">
                    <GraduationCap className="h-3.5 w-3.5" /> {profile.universite}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 gap-2">
            <div className="rounded-2xl bg-white/10 px-4 py-2.5 text-center ring-1 ring-inset ring-white/20">
              <p className="text-[20px] font-bold leading-none">{aktifKatilim}</p>
              <p className="mt-1 text-[11px] text-indigo-100">Aktif katılım</p>
            </div>
            <div className="rounded-2xl bg-white/10 px-4 py-2.5 text-center ring-1 ring-inset ring-white/20">
              <p className="text-[20px] font-bold leading-none">{aktifActigi}</p>
              <p className="mt-1 text-[11px] text-indigo-100">Aktif oda</p>
            </div>
          </div>
        </div>
      </section>

      {yukleniyor ? (
        <div className="mt-10 flex items-center justify-center gap-2 text-[13px] text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Odaların yükleniyor...
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          <section>
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-display text-[22px] tracking-tight text-foreground">
                <CalendarCheck className="h-5 w-5 text-primary" /> Katıldığım Odalar
              </h2>
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[12px] font-semibold text-primary">
                {katildigi.length}
              </span>
            </div>
            {katildigi.length === 0 ? (
              <div className="kart mt-4 flex flex-col items-center px-6 py-10 text-center">
                <span className="grad-soft grid h-12 w-12 place-items-center rounded-2xl text-primary">
                  <DoorOpen className="h-6 w-6" />
                </span>
                <h3 className="mt-3 text-[15px] font-semibold text-foreground">Henüz bir odaya katılmadın</h3>
                <p className="mt-1 max-w-sm text-[13px] text-muted-foreground">
                  Odalara göz at, sana uygun olana katıl; katıldıkların burada listelenir.
                </p>
                <Link
                  to="/"
                  className="grad-primary mt-4 inline-flex h-10 items-center rounded-full px-5 text-[13px] font-semibold text-white shadow-md shadow-indigo-500/25"
                >
                  Odalara göz at
                </Link>
              </div>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {katildigi.map((oda) => (
                  <ProfilOdaKarti
                    key={oda.id}
                    oda={oda}
                    tur="katildigi"
                    mesgul={mesgulId === oda.id}
                    onDetay={setDetayOda}
                    onAyril={(o) =>
                      islem(o, () => odadanAyril({ data: { profileId: profile.id, odaId: o.id } }), "Odadan ayrıldınız.")
                    }
                  />
                ))}
              </div>
            )}
          </section>

          <section>
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-display text-[22px] tracking-tight text-foreground">
                <PlusCircle className="h-5 w-5 text-primary" /> Açtığım Odalar
              </h2>
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[12px] font-semibold text-primary">
                {actigi.length}
              </span>
            </div>
            {actigi.length === 0 ? (
              <div className="kart mt-4 flex flex-col items-center px-6 py-10 text-center">
                <span className="grad-soft grid h-12 w-12 place-items-center rounded-2xl text-primary">
                  <PlusCircle className="h-6 w-6" />
                </span>
                <h3 className="mt-3 text-[15px] font-semibold text-foreground">Henüz oda açmadın</h3>
                <p className="mt-1 max-w-sm text-[13px] text-muted-foreground">
                  Spor, ders veya müzik kategorisinde yeni bir oda aç, kampüsten arkadaşların katılsın.
                </p>
                <Link
                  to="/yeni-oda"
                  className="grad-primary mt-4 inline-flex h-10 items-center rounded-full px-5 text-[13px] font-semibold text-white shadow-md shadow-indigo-500/25"
                >
                  Yeni Oda Aç
                </Link>
              </div>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {actigi.map((oda) => (
                  <ProfilOdaKarti
                    key={oda.id}
                    oda={oda}
                    tur="actigi"
                    mesgul={mesgulId === oda.id}
                    onDetay={setDetayOda}
                    onIptal={(o) =>
                      islem(
                        o,
                        () => odayiIptalEt({ data: { profileId: profile.id, odaId: o.id } }),
                        "Oda iptal edildi, katılımcılara bildirim gönderildi."
                      )
                    }
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      <OdaDetayDiyalogu oda={detayOda} acik={!!detayOda} kapat={() => setDetayOda(null)} />
    </div>
  );
}