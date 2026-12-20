import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bell, BellOff, XCircle, Flag, ShieldAlert, CheckCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSession } from "@/components/SessionProvider";
import { cn } from "@/lib/utils";
import { kisaTarih } from "@/lib/kampusle";
import { bildirimleriOkunduYap } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/bildirimler")({
  head: () => ({ meta: [{ title: "Bildirimlerim • kampüsle" }] }),
  component: BildirimlerSayfasi,
});

const TUR_STIL = {
  iptal: { Icon: XCircle, sinif: "bg-rose-50 text-rose-600" },
  sikayet: { Icon: Flag, sinif: "bg-blue-50 text-blue-600" },
  ban: { Icon: ShieldAlert, sinif: "bg-orange-50 text-orange-600" },
  sistem: { Icon: Bell, sinif: "bg-emerald-50 text-emerald-600" },
};

function BildirimlerSayfasi() {
  const { profile, bildirimler, bildirimleriYenile, setBildirimler } = useSession();
  const [islemde, setIslemde] = useState(false);

  async function tumunuOku() {
    setIslemde(true);
    try {
      await bildirimleriOkunduYap({ data: { profileId: profile.id } });
      setBildirimler((liste) => liste.map((b) => ({ ...b, okundu: true })));
      toast.success("Tüm bildirimler okundu olarak işaretlendi.");
    } catch (e) {
      toast.error(e?.message || "İşlem tamamlanamadı.");
    } finally {
      setIslemde(false);
    }
  }

  const okunmamis = bildirimler.filter((b) => !b.okundu).length;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-primary">
            <Bell className="h-3.5 w-3.5" /> Gelen kutusu
          </p>
          <h1 className="mt-2 font-display text-[32px] leading-tight tracking-tight">Bildirimlerim</h1>
          <p className="mt-1.5 text-[13.5px] text-muted-foreground">
            {okunmamis > 0 ? `${okunmamis} okunmamış bildirimin var.` : "Tüm bildirimlerini okudun."}
          </p>
        </div>
        {okunmamis > 0 && (
          <Button
            variant="outline"
            size="sm"
            className="shrink-0 self-start rounded-full"
            onClick={tumunuOku}
            disabled={islemde}
          >
            {islemde ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <CheckCheck className="mr-1.5 h-3.5 w-3.5" />}
            Tümünü okundu işaretle
          </Button>
        )}
      </div>

      <div className="mt-6 space-y-2.5">
        {bildirimler.length === 0 ? (
          <div className="kart flex flex-col items-center px-6 py-14 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-secondary text-muted-foreground">
              <BellOff className="h-6 w-6" />
            </span>
            <h2 className="mt-4 font-display text-xl">Henüz bildirim yok</h2>
            <p className="mt-1.5 max-w-sm text-[13.5px] text-muted-foreground">
              Oda iptalleri ve şikayet sonuçları burada görünecek.
            </p>
          </div>
        ) : (
          bildirimler.map((b) => {
            const stil = TUR_STIL[b.tur] || TUR_STIL.sistem;
            const Icon = stil.Icon;
            return (
              <article
                key={b.id}
                className={cn(
                  "kart flex gap-3 p-4",
                  !b.okundu && "border-primary/30 bg-primary/[0.035]"
                )}
              >
                <span className={cn("mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl", stil.sinif)}>
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[13.5px] font-semibold text-foreground">{b.baslik}</h3>
                    <span className="shrink-0 text-[11px] text-muted-foreground">{kisaTarih(b.created_date)}</span>
                  </div>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{b.mesaj}</p>
                  {!b.okundu && (
                    <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10.5px] font-semibold text-primary">
                      Yeni
                    </span>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}