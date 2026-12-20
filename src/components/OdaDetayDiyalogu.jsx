import { CalendarDays, MapPin, Users, UserRound, Tag } from "lucide-react";
import CategoryBadge from "@/components/CategoryBadge";
import OdaDurumRozeti from "@/components/OdaDurumRozeti";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { tarihFormatla, katilimciSayisi, odaDurumu, basHarfler } from "@/lib/kampusle";

export default function OdaDetayDiyalogu({ oda, acik, kapat }) {
  if (!oda) return null;
  const durum = odaDurumu(oda);
  const adlar = oda.katilimci_adlari || [];
  const kapasite = oda.kontenjan || 0;

  return (
    <Dialog open={acik} onOpenChange={(v) => !v && kapat()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center justify-between gap-2 pr-6">
            <CategoryBadge kategori={oda.kategori} />
            <OdaDurumRozeti durum={durum} />
          </div>
          <DialogTitle className="mt-2 text-left font-display text-xl leading-snug">{oda.baslik}</DialogTitle>
          <DialogDescription className="text-left text-[13px]">
            Oda bilgileri ve katılımcı listesi.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl bg-secondary/60 px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                <CalendarDays className="h-3 w-3" /> Tarih ve saat
              </p>
              <p className="mt-1 text-[13px] font-medium text-foreground">{tarihFormatla(oda.tarih)}</p>
            </div>
            <div className="rounded-xl bg-secondary/60 px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                <MapPin className="h-3 w-3" /> Buluşma noktası
              </p>
              <p className="mt-1 text-[13px] font-medium text-foreground">{oda.bulusma_noktasi}</p>
            </div>
          </div>

          <div className="rounded-xl bg-secondary/60 px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
              <UserRound className="h-3 w-3" /> Ev sahibi
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <span className="grad-primary grid h-7 w-7 place-items-center rounded-full text-[11px] font-bold text-white">
                {basHarfler(oda.ev_sahibi_ad)}
              </span>
              <p className="text-[13px] font-medium text-foreground">{oda.ev_sahibi_ad}</p>
            </div>
          </div>

          <div className="rounded-xl bg-secondary/60 px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
              <Users className="h-3 w-3" /> Katılımcılar ({katilimciSayisi(oda)}/{kapasite})
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {adlar.length === 0 ? (
                <span className="text-[12.5px] text-muted-foreground">Henüz katılımcı yok.</span>
              ) : (
                adlar.map((ad, i) => (
                  <span
                    key={`${ad}-${i}`}
                    className="rounded-full border border-border bg-card px-2.5 py-1 text-[12px] font-medium text-foreground"
                  >
                    {ad}
                  </span>
                ))
              )}
            </div>
          </div>

          {(oda.etiketler || []).length > 0 && (
            <div className="rounded-xl bg-secondary/60 px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                <Tag className="h-3 w-3" /> Etiketler
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {oda.etiketler.map((e, i) => (
                  <span
                    key={`${e}-${i}`}
                    className="rounded-md bg-card px-2 py-0.5 text-[11.5px] font-medium text-secondary-foreground ring-1 ring-inset ring-border"
                  >
                    {e}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}