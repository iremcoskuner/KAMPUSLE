import { CalendarDays, MapPin, Users, XCircle, LogOut, Eye } from "lucide-react";
import CategoryBadge from "@/components/CategoryBadge";
import OdaDurumRozeti from "@/components/OdaDurumRozeti";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { tarihFormatla, katilimciSayisi, odaDurumu } from "@/lib/kampusle";

export default function ProfilOdaKarti({ oda, tur, mesgul, onAyril, onIptal, onDetay }) {
  const durum = odaDurumu(oda);
  const kapasite = oda.kontenjan || 0;
  const pasif = durum === "iptal" || durum === "suresi_doldu";

  return (
    <article className={cn("kart anim-gir flex flex-col p-4 sm:p-5", pasif && "opacity-80")}>
      <div className="flex items-start justify-between gap-3">
        <CategoryBadge kategori={oda.kategori} boyut="kucuk" />
        <OdaDurumRozeti durum={durum} />
      </div>

      <h3 className="mt-2.5 text-[15.5px] font-semibold leading-snug text-foreground">{oda.baslik}</h3>

      <div className="mt-2.5 space-y-1.5 text-[13px] text-muted-foreground">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 shrink-0 text-primary/70" />
          <span>{tarihFormatla(oda.tarih)}</span>
        </div>
        <div className="flex items-start gap-2">
          <MapPin className="h-4 w-4 shrink-0 text-primary/70" />
          <span className="leading-snug">{oda.bulusma_noktasi}</span>
        </div>
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 shrink-0 text-primary/70" />
          <span>
            {katilimciSayisi(oda)}/{kapasite} kişi • Ev sahibi: {oda.ev_sahibi_ad}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/70 pt-3.5">
        <Button variant="outline" size="sm" className="rounded-full" onClick={() => onDetay?.(oda)}>
          <Eye className="mr-1.5 h-4 w-4" />
          Detay
        </Button>

        {tur === "katildigi" ? (
          <Button
            variant="outline"
            size="sm"
            className="rounded-full border-destructive/30 text-destructive hover:bg-destructive/5 hover:text-destructive"
            disabled={pasif || mesgul}
            onClick={() => onAyril?.(oda)}
          >
            <LogOut className="mr-1.5 h-4 w-4" />
            Ayrıl
          </Button>
        ) : (
          <Button
            variant="outline"
            size="sm"
            className="rounded-full border-destructive/30 text-destructive hover:bg-destructive/5 hover:text-destructive"
            disabled={pasif || mesgul}
            onClick={() => onIptal?.(oda)}
          >
            <XCircle className="mr-1.5 h-4 w-4" />
            {durum === "iptal" ? "İptal Edildi" : durum === "suresi_doldu" ? "Süresi Doldu" : "Odayı İptal Et"}
          </Button>
        )}
      </div>
    </article>
  );
}