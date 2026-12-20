import { useState } from "react";
import { Loader2, CheckCircle2, Clock, Ban, ShieldCheck, Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { KARAR_ETIKET, SEBEP_ETIKET, SIKAYET_DURUM_ETIKET, kisaTarih } from "@/lib/kampusle";

export default function SikayetKarti({ sikayet, mesgul, onSonuclandir }) {
  const [karar, setKarar] = useState("dogrulandi");
  const [not, setNot] = useState("");
  const cozuldu = sikayet.durum === "cozumlendi";

  return (
    <article className="kart p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-[14.5px] font-semibold text-foreground">{sikayet.oda_baslik}</h3>
          <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[12px] text-muted-foreground">
            <span className="font-medium text-foreground/80">{sikayet.sikayet_eden_ad}</span> tarafından
            <span className="font-medium text-foreground/80">{sikayet.sikayet_edilen_ad}</span> hakkında
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200/70">
              <Flag className="h-3 w-3" /> Toplam {sikayet.edilen_toplam ?? 0} Şikayet
            </span>
            <span>• {kisaTarih(sikayet.created_date)}</span>
          </p>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset",
            cozuldu
              ? "bg-emerald-50 text-emerald-700 ring-emerald-200/70"
              : "bg-amber-50 text-amber-700 ring-amber-200/70"
          )}
        >
          {cozuldu ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
          {SIKAYET_DURUM_ETIKET[sikayet.durum]}
        </span>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <div className="rounded-xl bg-secondary/60 px-3 py-2">
          <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">İhlal gerekçesi</p>
          <p className="mt-0.5 text-[12.5px] font-medium text-foreground">{SEBEP_ETIKET[sikayet.sebep]}</p>
        </div>
        <div className="rounded-xl bg-secondary/60 px-3 py-2">
          <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">Açıklama</p>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-foreground/85">{sikayet.aciklama}</p>
        </div>
      </div>

      {cozuldu ? (
        <div className="mt-3 rounded-xl border border-emerald-200/60 bg-emerald-50/60 px-3 py-2.5">
          <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5" /> Karar: {KARAR_ETIKET[sikayet.karar] || "Sonuçlandı"}
          </p>
          {sikayet.cozum_notu && (
            <p className="mt-1 text-[12.5px] leading-relaxed text-emerald-900/80">{sikayet.cozum_notu}</p>
          )}
          <p className="mt-1 text-[11px] text-emerald-800/70">
            {sikayet.moderasyon_tarihi ? kisaTarih(sikayet.moderasyon_tarihi) : ""}
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-3 border-t border-border/70 pt-3">
          <div>
            <p className="text-[11.5px] font-semibold text-foreground">Karar</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {[
                { id: "dogrulandi", ad: "Doğrulandı" },
                { id: "hatali_bildirim", ad: "Hatalı Bildirim" },
              ].map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setKarar(k.id)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-all",
                    karar === k.id
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  {k.ad}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[11.5px] font-semibold text-foreground">Çözüm notu</p>
            <Textarea
              value={not}
              onChange={(e) => setNot(e.target.value)}
              placeholder="Şikayet sahibine iletilecek kısa açıklama."
              className="mt-1.5 min-h-[70px] rounded-xl text-[13px]"
              maxLength={1000}
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={mesgul}
              onClick={() => onSonuclandir({ karar: "dogrulandi", cozumNotu: not, banla: true })}
            >
              {mesgul ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Ban className="mr-1.5 h-4 w-4" />}
              Kullanıcıyı Banla ve Sonuçlandır
            </Button>
            <Button
              variant="outline"
              className="rounded-full"
              disabled={mesgul}
              onClick={() => onSonuclandir({ karar, cozumNotu: not, banla: false })}
            >
              Banlamadan Sonuçlandır
            </Button>
          </div>
        </div>
      )}
    </article>
  );
}