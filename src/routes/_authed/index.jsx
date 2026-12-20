import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Sparkles, SlidersHorizontal, Loader2, DoorOpen, PlusCircle, History } from "lucide-react";
import RoomCard from "@/components/RoomCard";
import SikayetDiyalogu from "@/components/SikayetDiyalogu";
import OdaAramaCubugu from "@/components/OdaAramaCubugu";
import { useSession } from "@/components/SessionProvider";
import { cn } from "@/lib/utils";
import { useCanliYenile } from "@/hooks/useCanliYenile";
import { odaAramaEslesiyor } from "@/lib/kampusle";
import { odaAkisi, odayaKatil, odadanAyril, odayiIptalEt } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/")({
  head: () => ({
    meta: [
      { title: "Odalar • kampüsle" },
      { name: "description", content: "Kampüsündeki spor, ders ve müzik odalarını keşfet." },
    ],
  }),
  component: OdalarSayfasi,
});

const FILTRELER = [
  { id: "tumu", ad: "Tümü" },
  { id: "spor", ad: "Spor" },
  { id: "ders", ad: "Ders" },
  { id: "muzik", ad: "Müzik" },
];

function OdalarSayfasi() {
  const { profile, bildirimleriYenile } = useSession();
  const [filtre, setFiltre] = useState("tumu");
  const [odalar, setOdalar] = useState([]);
  const [gecmis, setGecmis] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [mesgulId, setMesgulId] = useState(null);
  const [sikayetOda, setSikayetOda] = useState(null);
  const [arama, setArama] = useState("");
  const imzaRef = useRef("");

  const aramaAktif = arama.trim().length > 0;
  const arananOdalar = useMemo(
    () => odalar.filter((o) => odaAramaEslesiyor(o, arama)),
    [odalar, arama]
  );
  const arananGecmis = useMemo(
    () => gecmis.filter((o) => odaAramaEslesiyor(o, arama)),
    [gecmis, arama]
  );

  function filtreleriTemizle() {
    setArama("");
    setFiltre("tumu");
  }

  const yukle = useCallback(async (sessiz = false) => {
    if (!profile?.id) return;
    if (!sessiz) setYukleniyor(true);
    try {
      const sonuc = await odaAkisi({ data: { profileId: profile.id, kategori: filtre } });
      const yeni = { odalar: sonuc.odalar || [], gecmis: sonuc.gecmis || [] };
      const imza = JSON.stringify(yeni);
      if (sessiz && imza === imzaRef.current) return;
      imzaRef.current = imza;
      setOdalar(yeni.odalar);
      setGecmis(yeni.gecmis);
    } catch (e) {
      if (!sessiz) toast.error(e?.message || "Odalar yüklenemedi.");
    } finally {
      if (!sessiz) setYukleniyor(false);
    }
  }, [profile?.id, filtre]);

  useEffect(() => {
    yukle();
  }, [yukle]);

  // Odalardaki katılım, doluluk, iptal ve süre bitişi değişikliklerini anında yansıt.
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

  const ilkAd = (profile?.ad_soyad || "").split(" ")[0] || "öğrenci";

  return (
    <div>
      <section className="grad-hero anim-gir relative overflow-hidden rounded-3xl px-6 py-8 text-white sm:px-9 sm:py-10">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-fuchsia-400/30 blur-3xl" />
        <div className="pointer-events-none absolute -left-16 bottom-[-40px] h-56 w-56 rounded-full bg-blue-400/25 blur-3xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.16em] text-indigo-200">
              <Sparkles className="h-3.5 w-3.5" /> Kampüs akışı
            </p>
            <h1 className="mt-2 max-w-2xl font-display text-[30px] leading-[1.08] tracking-tight sm:text-[40px]">
              Kampüste bugün ne yapıyoruz, {ilkAd}?
            </h1>
            <p className="mt-2.5 max-w-xl text-[14px] leading-relaxed text-indigo-100">
              Doğrulanmış üniversite e-postanla açılan odalara katıl; maç, sınav ve müzik provası için
              kampüsten arkadaş bul.
            </p>
          </div>
          <Link
            to="/yeni-oda"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 self-start rounded-full bg-white px-5 text-[13.5px] font-semibold text-indigo-700 shadow-lg shadow-indigo-950/25 transition-transform hover:-translate-y-0.5 sm:self-auto"
          >
            <PlusCircle className="h-4 w-4" /> Yeni Oda Aç
          </Link>
        </div>
      </section>

      <div className="mt-6">
        <OdaAramaCubugu deger={arama} degistir={setArama} temizle={() => setArama("")} />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="kart flex items-center gap-1 overflow-x-auto rounded-full p-1 no-scrollbar">
          {FILTRELER.map((f) => (
            <button
              key={f.id}
              onClick={() => setFiltre(f.id)}
              className={cn(
                "shrink-0 rounded-full px-4 py-1.5 text-[13.5px] font-medium transition-all",
                filtre === f.id
                  ? "grad-primary text-white shadow-sm shadow-indigo-500/25"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {f.ad}
            </button>
          ))}
        </div>
        <span className="flex shrink-0 items-center gap-1.5 text-[12.5px] text-muted-foreground">
          <SlidersHorizontal className="h-3.5 w-3.5" /> {arananOdalar.length} oda bulundu
        </span>
      </div>

      {yukleniyor ? (
        <div className="mt-10 flex items-center justify-center gap-2 text-[13px] text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Odalar yükleniyor...
        </div>
      ) : (
        <>
          {arananOdalar.length === 0 && aramaAktif ? (
            <div className="kart mt-6 flex flex-col items-center px-6 py-14 text-center">
              <span className="grad-soft grid h-12 w-12 place-items-center rounded-2xl text-primary">
                <DoorOpen className="h-6 w-6" />
              </span>
              <h2 className="mt-4 font-display text-xl">Aramanızla eşleşen açık oda bulunamadı.</h2>
              <p className="mt-1.5 max-w-sm text-[13.5px] text-muted-foreground">
                Farklı bir kelime deneyin veya arama ve kategori filtrelerini temizleyin.
              </p>
              <button
                type="button"
                onClick={filtreleriTemizle}
                className="grad-primary mt-5 inline-flex h-10 items-center rounded-full px-5 text-[13.5px] font-semibold text-white shadow-md shadow-indigo-500/25"
              >
                Filtreleri Temizle
              </button>
            </div>
          ) : odalar.length === 0 ? (
            <div className="kart mt-6 flex flex-col items-center px-6 py-14 text-center">
              <span className="grad-soft grid h-12 w-12 place-items-center rounded-2xl text-primary">
                <DoorOpen className="h-6 w-6" />
              </span>
              <h2 className="mt-4 font-display text-xl">Bu kategoride henüz aktif oda yok</h2>
              <p className="mt-1.5 max-w-sm text-[13.5px] text-muted-foreground">
                İlk odayı sen aç, kampüsten aynı niyetteki arkadaşların katılsın.
              </p>
              <Link
                to="/yeni-oda"
                className="grad-primary mt-5 inline-flex h-10 items-center rounded-full px-5 text-[13.5px] font-semibold text-white shadow-md shadow-indigo-500/25"
              >
                Yeni Oda Aç
              </Link>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {arananOdalar.map((oda) => (
                <RoomCard
                  key={oda.id}
                  oda={oda}
                  benimId={profile?.id}
                  mesgul={mesgulId === oda.id}
                  onKatil={(o) =>
                    islem(o, () => odayaKatil({ data: { profileId: profile.id, odaId: o.id } }), "Odaya katıldınız.")
                  }
                  onAyril={(o) =>
                    islem(o, () => odadanAyril({ data: { profileId: profile.id, odaId: o.id } }), "Odadan ayrıldınız.")
                  }
                  onIptal={(o) =>
                    islem(
                      o,
                      () => odayiIptalEt({ data: { profileId: profile.id, odaId: o.id } }),
                      "Oda iptal edildi, katılımcılara bildirim gönderildi."
                    )
                  }
                  onSikayet={(o) => setSikayetOda(o)}
                />
              ))}
            </div>
          )}

          {arananGecmis.length > 0 && (
            <section className="mt-10">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-muted-foreground" />
                <h2 className="font-display text-[20px] tracking-tight text-muted-foreground">
                  Geçmiş / Süresi Dolmuş Odalar
                </h2>
                <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11.5px] font-semibold text-muted-foreground">
                  {arananGecmis.length}
                </span>
              </div>
              <p className="mt-1 text-[12.5px] text-muted-foreground">
                Etkinlik tarihi geçtiği için otomatik olarak kapanan odalar. Yeni katılım alınmaz.
              </p>
              <div className="mt-4 grid gap-4 opacity-80 saturate-[0.8] sm:grid-cols-2 lg:grid-cols-3">
                {arananGecmis.map((oda) => (
                  <RoomCard
                    key={oda.id}
                    oda={oda}
                    benimId={profile?.id}
                    mesgul={mesgulId === oda.id}
                    onKatil={(o) =>
                      islem(o, () => odayaKatil({ data: { profileId: profile.id, odaId: o.id } }), "Odaya katıldınız.")
                    }
                    onAyril={(o) =>
                      islem(o, () => odadanAyril({ data: { profileId: profile.id, odaId: o.id } }), "Odadan ayrıldınız.")
                    }
                    onIptal={(o) =>
                      islem(
                        o,
                        () => odayiIptalEt({ data: { profileId: profile.id, odaId: o.id } }),
                        "Oda iptal edildi, katılımcılara bildirim gönderildi."
                      )
                    }
                    onSikayet={(o) => setSikayetOda(o)}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <SikayetDiyalogu
        oda={sikayetOda}
        acik={!!sikayetOda}
        kapat={() => setSikayetOda(null)}
        profileId={profile?.id}
      />
    </div>
  );
}