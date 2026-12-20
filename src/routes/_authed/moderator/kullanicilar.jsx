import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Ban, ShieldCheck, Search, Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSession } from "@/components/SessionProvider";
import { cn } from "@/lib/utils";
import { basHarfler } from "@/lib/kampusle";
import { moderasyonVerisi, kullaniciBanDurumu } from "@/lib/moderasyon-fns";

export const Route = createFileRoute("/_authed/moderator/kullanicilar")({
  head: () => ({ meta: [{ title: "Tüm Kullanıcılar • kampüsle" }] }),
  component: KullanicilarSayfasi,
});

function KullanicilarSayfasi() {
  const { profile } = useSession();
  const [kullanicilar, setKullanicilar] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [mesgulId, setMesgulId] = useState(null);
  const [arama, setArama] = useState("");

  const yukle = useCallback(async () => {
    if (!profile?.id) return;
    setYukleniyor(true);
    try {
      const sonuc = await moderasyonVerisi({ data: { profileId: profile.id } });
      setKullanicilar(sonuc.kullanicilar || []);
    } catch (e) {
      toast.error(e?.message || "Kullanıcılar yüklenemedi.");
    } finally {
      setYukleniyor(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    yukle();
  }, [yukle]);

  async function durumDegistir(kullanici, banla) {
    setMesgulId(kullanici.id);
    try {
      await kullaniciBanDurumu({
        data: { profileId: profile.id, hedefId: kullanici.id, banla },
      });
      toast.success(banla ? `${kullanici.ad_soyad} banlandı.` : `${kullanici.ad_soyad} için ban kaldırıldı.`);
      await yukle();
    } catch (e) {
      toast.error(e?.message || "İşlem tamamlanamadı.");
    } finally {
      setMesgulId(null);
    }
  }

  const liste = kullanicilar.filter((k) => {
    const q = arama.trim().toLocaleLowerCase("tr-TR");
    if (!q) return true;
    return (
      k.ad_soyad?.toLocaleLowerCase("tr-TR").includes(q) ||
      k.email?.toLocaleLowerCase("tr-TR").includes(q) ||
      k.bolum?.toLocaleLowerCase("tr-TR").includes(q)
    );
  });

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[13px] text-muted-foreground">
          {kullanicilar.length} kayıtlı öğrenci •{" "}
          <span className="font-medium text-destructive">
            {kullanicilar.filter((k) => k.durum === "banlandi").length} banlı
          </span>
        </p>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={arama}
            onChange={(e) => setArama(e.target.value)}
            placeholder="İsim, e-posta veya bölüm ara"
            className="h-10 rounded-xl pl-9"
          />
        </div>
      </div>

      {yukleniyor ? (
        <div className="mt-10 flex items-center justify-center gap-2 text-[13px] text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Kullanıcılar yükleniyor...
        </div>
      ) : liste.length === 0 ? (
        <div className="kart mt-4 px-6 py-12 text-center">
          <h2 className="font-display text-xl">Kullanıcı bulunamadı</h2>
          <p className="mt-1.5 text-[13.5px] text-muted-foreground">Arama kriterini değiştirmeyi deneyin.</p>
        </div>
      ) : (
        <div className="kart mt-4 divide-y divide-border/70 overflow-hidden">
          <div className="hidden bg-secondary/50 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground sm:grid sm:grid-cols-[1.25fr_1.4fr_1fr_auto_auto] sm:gap-3">
            <span>Ad Soyad</span>
            <span>Üniversite E-postası</span>
            <span>Bölüm</span>
            <span>Şikayet Sayısı</span>
            <span className="text-right">Durum / İşlem</span>
          </div>
          {liste.map((k) => {
            const banli = k.durum === "banlandi";
            return (
              <div
                key={k.id}
                className="grid gap-2 px-4 py-3 sm:grid-cols-[1.25fr_1.4fr_1fr_auto_auto] sm:items-center sm:gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
                    {basHarfler(k.ad_soyad)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold text-foreground">{k.ad_soyad}</p>
                    <p className="truncate text-[11px] text-muted-foreground sm:hidden">{k.email}</p>
                  </div>
                </div>
                <p className="hidden truncate text-[12.5px] text-muted-foreground sm:block">{k.email}</p>
                <p className="hidden truncate text-[12.5px] text-muted-foreground sm:block">{k.bolum}</p>
                <div>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset",
                      k.sikayet_sayisi > 0
                        ? "bg-rose-50 text-rose-700 ring-rose-200/70"
                        : "bg-secondary text-muted-foreground ring-border"
                    )}
                  >
                    <Flag className="h-3 w-3" /> {k.sikayet_sayisi || 0} şikayet
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 sm:justify-end">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset",
                      banli
                        ? "bg-rose-50 text-rose-700 ring-rose-200/70"
                        : "bg-emerald-50 text-emerald-700 ring-emerald-200/70"
                    )}
                  >
                    {banli ? "Banlandı" : "Aktif"}
                  </span>
                  {banli ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 rounded-full text-[12px]"
                      disabled={mesgulId === k.id}
                      onClick={() => durumDegistir(k, false)}
                    >
                      <ShieldCheck className="mr-1 h-3.5 w-3.5" /> Banı Kaldır
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 rounded-full border-destructive/30 text-[12px] text-destructive hover:bg-destructive/5 hover:text-destructive"
                      disabled={mesgulId === k.id}
                      onClick={() => durumDegistir(k, true)}
                    >
                      <Ban className="mr-1 h-3.5 w-3.5" /> Banla
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}