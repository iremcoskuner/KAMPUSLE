import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Flag, CheckCircle2, Clock } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/components/SessionProvider";
import SikayetKarti from "@/components/SikayetKarti";
import { cn } from "@/lib/utils";
import { SIKAYET_DURUM_ETIKET } from "@/lib/kampusle";
import { moderasyonVerisi, sikayetSonuclandir } from "@/lib/moderasyon-fns";

export const Route = createFileRoute("/_authed/moderator/sikayetler")({
  head: () => ({ meta: [{ title: "Şikayet Yönetimi • kampüsle" }] }),
  component: SikayetYonetimi,
});

function SikayetYonetimi() {
  const { profile, bildirimleriYenile } = useSession();
  const [veri, setVeri] = useState({ sikayetler: [], kullanicilar: [] });
  const [yukleniyor, setYukleniyor] = useState(true);
  const [mesgulId, setMesgulId] = useState(null);
  const [filtre, setFiltre] = useState("tumu");

  const yukle = useCallback(async () => {
    if (!profile?.id) return;
    setYukleniyor(true);
    try {
      const sonuc = await moderasyonVerisi({ data: { profileId: profile.id } });
      setVeri({ sikayetler: sonuc.sikayetler || [], kullanicilar: sonuc.kullanicilar || [] });
    } catch (e) {
      toast.error(e?.message || "Şikayetler yüklenemedi.");
    } finally {
      setYukleniyor(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    yukle();
  }, [yukle]);

  async function sonuclandir(sikayet, { karar, cozumNotu, banla }) {
    setMesgulId(sikayet.id);
    try {
      await sikayetSonuclandir({
        data: { profileId: profile.id, sikayetId: sikayet.id, karar, cozumNotu, banla },
      });
      toast.success(
        banla
          ? "Kullanıcı banlandı, şikayet sahibine bildirim gönderildi."
          : "Şikayet banlamadan sonuçlandırıldı, bildirim gönderildi."
      );
      await yukle();
      bildirimleriYenile?.();
    } catch (e) {
      toast.error(e?.message || "Şikayet sonuçlandırılamadı.");
    } finally {
      setMesgulId(null);
    }
  }

  const acikSayisi = veri.sikayetler.filter((s) => s.durum === "inceleniyor").length;
  const listelenen =
    filtre === "tumu" ? veri.sikayetler : veri.sikayetler.filter((s) => s.durum === filtre);

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { etiket: "Bekleyen şikayet", deger: acikSayisi, Icon: Clock, sinif: "text-amber-600 bg-amber-50" },
          {
            etiket: "Sonuçlanan",
            deger: veri.sikayetler.filter((s) => s.durum === "cozumlendi").length,
            Icon: CheckCircle2,
            sinif: "text-emerald-600 bg-emerald-50",
          },
          { etiket: "Toplam şikayet", deger: veri.sikayetler.length, Icon: Flag, sinif: "text-primary bg-primary/10" },
        ].map(({ etiket, deger, Icon, sinif }) => (
          <div key={etiket} className="kart flex items-center gap-3 p-4">
            <span className={cn("grid h-10 w-10 place-items-center rounded-xl", sinif)}>
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[19px] font-semibold leading-none text-foreground">{deger}</p>
              <p className="mt-1 text-[11.5px] text-muted-foreground">{etiket}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-1 rounded-full border border-border bg-card p-1">
        {[
          { id: "tumu", ad: "Tümü" },
          { id: "inceleniyor", ad: SIKAYET_DURUM_ETIKET.inceleniyor },
          { id: "cozumlendi", ad: SIKAYET_DURUM_ETIKET.cozumlendi },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFiltre(f.id)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all",
              filtre === f.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {f.ad}
          </button>
        ))}
      </div>

      {yukleniyor ? (
        <div className="mt-10 flex items-center justify-center gap-2 text-[13px] text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Şikayetler yükleniyor...
        </div>
      ) : listelenen.length === 0 ? (
        <div className="kart mt-4 px-6 py-12 text-center">
          <h2 className="font-display text-xl">Bu filtrede şikayet yok</h2>
          <p className="mt-1.5 text-[13.5px] text-muted-foreground">Yeni bildirimler geldiğinde burada görünecek.</p>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {listelenen.map((s) => (
            <SikayetKarti
              key={s.id}
              sikayet={s}
              mesgul={mesgulId === s.id}
              onSonuclandir={(karar) => sonuclandir(s, karar)}
            />
          ))}
        </div>
      )}
    </div>
  );
}