import { CalendarDays, MapPin, Flag, XCircle, LogOut, UserPlus, Users } from "lucide-react";
import CategoryBadge from "@/components/CategoryBadge";
import OdaDurumRozeti from "@/components/OdaDurumRozeti";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { tarihFormatla, katilimciSayisi, odaDurumu, basHarfler } from "@/lib/kampusle";

export default function RoomCard({ oda, benimId, onKatil, onAyril, onIptal, onSikayet, mesgul }) {
  const katilimcilar = oda.katilimcilar || [];
  const durum = odaDurumu(oda);
  const uye = katilimcilar.includes(benimId);
  const evSahibi = oda.ev_sahibi_id === benimId;
  const kapasite = oda.kontenjan || 0;
  const gecmis = durum === "suresi_doldu";

  return (
    <article
      className={cn(
        "kart kart-hover anim-gir flex flex-col p-5",
        (durum === "iptal" || gecmis) && "opacity-80"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <CategoryBadge kategori={oda.kategori} />
        <OdaDurumRozeti durum={durum} />
      </div>

      <h3 className="mt-3 text-[17px] font-semibold leading-snug text-foreground">{oda.baslik}</h3>

      <div className="mt-3 space-y-1.5 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 shrink-0 text-primary/70" />
          <span>{tarihFormatla(oda.tarih)}</span>
        </div>
        <div className="flex items-start gap-2">
          <MapPin className="h-4 w-4 shrink-0 text-primary/70" />
          <span className="leading-snug">{oda.bulusma_noktasi}</span>
        </div>
      </div>

      {(oda.etiketler || []).length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {(oda.etiketler || []).slice(0, 3).map((e) => (
            <span
              key={e}
              className="rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground"
            >
              {e}
            </span>
          ))}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/70 pt-4">
        <div className="flex items-center gap-2">
          <span className="grad-primary grid h-7 w-7 place-items-center rounded-full text-[11px] font-bold text-white">
            {basHarfler(oda.ev_sahibi_ad)}
          </span>
          <div className="leading-tight">
            <p className="text-[13px] font-medium text-foreground">{oda.ev_sahibi_ad}</p>
            <p className="text-[11px] text-muted-foreground">{evSahibi ? "Ev sahibi (siz)" : "Ev sahibi"}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1">
            {Array.from({ length: Math.min(kapasite, 12) }).map((_, i) => (
              <span
                key={i}
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  i < katilimciSayisi(oda) ? "bg-primary" : "bg-border"
                )}
              />
            ))}
          </div>
          <span className="ml-1 flex items-center gap-1 text-[12px] font-semibold text-foreground">
            <Users className="h-3.5 w-3.5 text-muted-foreground" />
            {katilimciSayisi(oda)}/{kapasite} Kişi
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        {evSahibi ? (
          <Button
            variant="outline"
            size="sm"
            className="flex-1 rounded-full"
            disabled={durum === "iptal" || gecmis || mesgul}
            onClick={() => onIptal?.(oda)}
          >
            <XCircle className="mr-1.5 h-4 w-4" />
            {durum === "iptal" ? "İptal Edildi" : gecmis ? "Süresi Doldu" : "Odayı İptal Et"}
          </Button>
        ) : uye ? (
          <Button
            variant="outline"
            size="sm"
            className="flex-1 rounded-full"
            disabled={durum === "iptal" || gecmis || mesgul}
            onClick={() => onAyril?.(oda)}
          >
            <LogOut className="mr-1.5 h-4 w-4" />
            Ayrıl
          </Button>
        ) : (
          <Button
            size="sm"
            className="flex-1 rounded-full"
            disabled={durum !== "acik" || mesgul}
            onClick={() => onKatil?.(oda)}
          >
            <UserPlus className="mr-1.5 h-4 w-4" />
            {durum === "dolu"
              ? "Oda Dolu"
              : durum === "iptal"
                ? "İptal Edildi"
                : gecmis
                  ? "Süresi Doldu"
                  : "Katıl"}
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 rounded-full text-muted-foreground hover:text-destructive"
          title="Şikayet Et"
          onClick={() => onSikayet?.(oda)}
          disabled={durum === "iptal" || gecmis || evSahibi}
        >
          <Flag className="h-4 w-4" />
        </Button>
      </div>
    </article>
  );
}