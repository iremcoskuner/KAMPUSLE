import { useEffect, useState } from "react";
import { Loader2, Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { SEBEP_ETIKET } from "@/lib/kampusle";
import { sikayetEt } from "@/lib/server-fns";

const SEBEPLER = ["konu_disi", "gelmedi", "saygisiz", "diger"];

export default function SikayetDiyalogu({ oda, acik, kapat, profileId, onTamam }) {
  const [sebep, setSebep] = useState("konu_disi");
  const [aciklama, setAciklama] = useState("");
  const [hedefId, setHedefId] = useState(null);
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [hata, setHata] = useState("");

  const kisiler = (oda?.katilimcilar || [])
    .map((id, i) => ({ id, ad: (oda?.katilimci_adlari || [])[i] || "Kullanıcı" }))
    .filter((k) => k.id !== profileId);

  useEffect(() => {
    if (acik) {
      setSebep("konu_disi");
      setAciklama("");
      setHata("");
      setHedefId(kisiler[0]?.id || oda?.ev_sahibi_id || null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acik, oda?.id]);

  async function gonder() {
    if (!hedefId) {
      setHata("Şikayet edilecek kişiyi seçin.");
      return;
    }
    if (aciklama.trim().length < 5) {
      setHata("Lütfen kısa da olsa bir açıklama yazın.");
      return;
    }
    setGonderiliyor(true);
    setHata("");
    try {
      await sikayetEt({
        data: { profileId, odaId: oda.id, sikayetEdilenId: hedefId, sebep, aciklama: aciklama.trim() },
      });
      toast.success("Şikayetiniz moderasyon ekibine iletildi.");
      kapat();
      onTamam?.();
    } catch (e) {
      setHata(e?.message || "Şikayet gönderilemedi.");
    } finally {
      setGonderiliyor(false);
    }
  }

  return (
    <Dialog open={acik} onOpenChange={(v) => !v && kapat()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-xl">
            <Flag className="h-4 w-4 text-destructive" /> Şikayet Et
          </DialogTitle>
          <DialogDescription className="text-[13px]">
            {oda?.baslik} odası için bir sorun bildiriyorsunuz. Bildiriminiz moderatörler tarafından incelenir.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {kisiler.length > 0 && (
            <div>
              <p className="mb-2 text-[12.5px] font-semibold text-foreground">Kimin için bildiriyorsunuz?</p>
              <div className="flex flex-wrap gap-2">
                {kisiler.map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => setHedefId(k.id)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-all",
                      hedefId === k.id
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {k.ad}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="mb-2 text-[12.5px] font-semibold text-foreground">İhlal gerekçesi</p>
            <div className="space-y-1.5">
              {SEBEPLER.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSebep(s)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[13px] transition-all",
                    sebep === s
                      ? "border-primary/50 bg-primary/5 text-foreground"
                      : "border-border text-muted-foreground hover:border-primary/30"
                  )}
                >
                  <span
                    className={cn(
                      "h-3.5 w-3.5 shrink-0 rounded-full border-2",
                      sebep === s ? "border-primary bg-primary" : "border-border"
                    )}
                  />
                  {SEBEP_ETIKET[s]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[12.5px] font-semibold text-foreground">Açıklama</p>
            <Textarea
              value={aciklama}
              onChange={(e) => setAciklama(e.target.value)}
              placeholder="Ne olduğunu kısaca anlatın. Moderatörlerin değerlendirmesi için önemli."
              className="min-h-[90px] rounded-xl text-[13.5px]"
              maxLength={1000}
            />
          </div>

          {hata && <p className="text-[12.5px] font-medium text-destructive">{hata}</p>}
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" className="rounded-full" onClick={kapat} disabled={gonderiliyor}>
            Vazgeç
          </Button>
          <Button className="rounded-full" onClick={gonder} disabled={gonderiliyor}>
            {gonderiliyor && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Şikayeti Gönder
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}