import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Flag, Loader2, CheckCircle2, Clock } from "lucide-react";
import { useSession } from "@/components/SessionProvider";
import { cn } from "@/lib/utils";
import { KARAR_ETIKET, SEBEP_ETIKET, SIKAYET_DURUM_ETIKET, kisaTarih } from "@/lib/kampusle";
import { sikayetlerim } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/sikayetlerim")({
  head: () => ({ meta: [{ title: "Şikayetlerim • kampüsle" }] }),
  component: SikayetlerimSayfasi,
});

function SikayetlerimSayfasi() {
  const { profile } = useSession();
  const [liste, setListe] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(true);

  useEffect(() => {
    let iptal = false;
    async function yukle() {
      if (!profile?.id) return;
      try {
        const sonuc = await sikayetlerim({ data: { profileId: profile.id } });
        if (!iptal) setListe(sonuc.sikayetler || []);
      } finally {
        if (!iptal) setYukleniyor(false);
      }
    }
    yukle();
    return () => {
      iptal = true;
    };
  }, [profile?.id]);

  return (
    <div className="mx-auto max-w-2xl">
      <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-primary">
        <Flag className="h-3.5 w-3.5" /> Bildirim geçmişi
      </p>
      <h1 className="mt-2 font-display text-[32px] leading-tight tracking-tight">Şikayetlerim</h1>
      <p className="mt-1.5 text-[13.5px] text-muted-foreground">
        Yaptığın bildirimlerin durumunu ve moderatör kararlarını buradan takip edebilirsin.
      </p>

      {yukleniyor ? (
        <div className="mt-10 flex items-center justify-center gap-2 text-[13px] text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Şikayetler yükleniyor...
        </div>
      ) : liste.length === 0 ? (
        <div className="kart mt-6 flex flex-col items-center px-6 py-14 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-secondary text-muted-foreground">
            <Flag className="h-6 w-6" />
          </span>
          <h2 className="mt-4 font-display text-xl">Henüz şikayetin yok</h2>
          <p className="mt-1.5 max-w-sm text-[13.5px] text-muted-foreground">
            Bir odada sorun yaşarsan oda kartındaki bayrak simgesinden bildirimde bulunabilirsin.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex h-10 items-center rounded-full bg-primary px-5 text-[13.5px] font-semibold text-primary-foreground"
          >
            Odalara dön
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {liste.map((s) => {
            const cozuldu = s.durum === "cozumlendi";
            return (
              <article key={s.id} className="kart p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-[14px] font-semibold text-foreground">{s.oda_baslik}</h3>
                    <p className="mt-0.5 text-[12px] text-muted-foreground">
                      Şikayet edilen: {s.sikayet_edilen_ad} • {kisaTarih(s.created_date)}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset",
                      cozuldu
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-200/70"
                        : "bg-amber-50 text-amber-700 ring-amber-200/70"
                    )}
                  >
                    {cozuldu ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                    {SIKAYET_DURUM_ETIKET[s.durum]}
                  </span>
                </div>

                <div className="mt-3 rounded-xl bg-secondary/60 px-3 py-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {SEBEP_ETIKET[s.sebep] || "Diğer"}
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-foreground/80">{s.aciklama}</p>
                </div>

                {cozuldu && (
                  <div className="mt-3 border-t border-border/70 pt-3">
                    <p className="text-[11.5px] font-semibold text-foreground">
                      Moderatör kararı: {KARAR_ETIKET[s.karar] || "Sonuçlandı"}
                    </p>
                    {s.cozum_notu && (
                      <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
                        {s.cozum_notu}
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}