import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2, Sparkles, Trophy, GraduationCap, Music4, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Chips from "@/components/Chips";
import { useSession } from "@/components/SessionProvider";
import { cn } from "@/lib/utils";
import {
  DERS_MODLARI,
  DERS_SINIFLARI,
  ENSTRUMANLAR,
  MUZIK_MODLARI,
  MUZIK_SEVIYELERI,
  ORTAK_DERSLER,
  SPOR_DALLARI,
  SPOR_SEVIYELERI,
  odaBasligi,
} from "@/lib/kampusle";
import { odaOlustur } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/yeni-oda")({
  head: () => ({ meta: [{ title: "Yeni Oda Aç • kampüsle" }] }),
  component: YeniOdaSayfasi,
});

const KATEGORI_SECENEK = [
  { id: "spor", ad: "Spor", aciklama: "Maç, antrenman, kort", Icon: Trophy },
  { id: "ders", ad: "Ders", aciklama: "Sınav, ödev, mentorluk", Icon: GraduationCap },
  { id: "muzik", ad: "Müzik", aciklama: "Prova, enstrüman, vokal", Icon: Music4 },
];

function yarinSaat() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(18, 0, 0, 0);
  const off = d.getTimezoneOffset();
  const yerel = new Date(d.getTime() - off * 60000);
  return yerel.toISOString().slice(0, 16);
}

function YeniOdaSayfasi() {
  const { profile } = useSession();
  const navigate = useNavigate();

  const [kategori, setKategori] = useState("spor");
  const [altKategori, setAltKategori] = useState("");
  const [ozelAlt, setOzelAlt] = useState("");
  const [seviye, setSeviye] = useState("");
  const [mod, setMod] = useState("");
  const [bolum, setBolum] = useState(profile?.bolum && profile.bolum !== "Bölüm belirtilmedi" ? profile.bolum : "");
  const [ders, setDers] = useState("");
  const [ozelDers, setOzelDers] = useState("");
  const [sinif, setSinif] = useState("");
  const [kontenjan, setKontenjan] = useState(4);
  const [tarih, setTarih] = useState("");
  const [nokta, setNokta] = useState("");
  const [hata, setHata] = useState("");
  const [gonderiliyor, setGonderiliyor] = useState(false);

  useEffect(() => {
    setTarih(yarinSaat());
  }, []);

  useEffect(() => {
    setAltKategori("");
    setOzelAlt("");
    setSeviye("");
    setMod("");
    setDers("");
    setOzelDers("");
    setSinif("");
    setHata("");
  }, [kategori]);

  const dersAdi = (ozelDers.trim() || ders).trim();
  const bransAdi = (ozelAlt.trim() || altKategori).trim();

  const onizleme = odaBasligi({
    kategori,
    bolum: bolum.trim(),
    ders: dersAdi,
    alt_kategori: bransAdi,
    seviye,
    mod,
  });

  async function gonder(e) {
    e.preventDefault();
    setHata("");

    if (kategori !== "ders" && !bransAdi) {
      setHata(
        kategori === "spor"
          ? "Lütfen bir spor dalı seçin veya kendi branşını yazın."
          : "Lütfen bir enstrüman seçin veya kendi enstrümanını yazın."
      );
      return;
    }
    if (kategori === "ders" && (!bolum.trim() || !dersAdi)) {
      setHata("Ders odaları için bölüm ve ders bilgisi zorunludur.");
      return;
    }
    if (kategori === "ders" && !sinif) {
      setHata("Lütfen sınıf düzeyini seçin.");
      return;
    }
    if (!tarih) {
      setHata("Lütfen buluşma tarihini ve saatini girin.");
      return;
    }
    if (nokta.trim().length < 3) {
      setHata("Lütfen buluşma noktasını yazın.");
      return;
    }

    setGonderiliyor(true);
    try {
      await odaOlustur({
        data: {
          profileId: profile.id,
          veri: {
            kategori,
            alt_kategori: kategori === "ders" ? "" : bransAdi,
            ders: kategori === "ders" ? dersAdi : "",
            bolum: kategori === "ders" ? bolum.trim() : "",
            sinif: kategori === "ders" ? sinif : "",
            seviye: kategori === "muzik" || kategori === "spor" ? seviye : "",
            mod: kategori === "ders" || kategori === "muzik" ? mod : "",
            kontenjan: Number(kontenjan),
            tarih: new Date(tarih).toISOString(),
            bulusma_noktasi: nokta.trim(),
          },
        },
      });
      toast.success("Odan açıldı. Kampüsten katılımcılar bekleniyor.");
      navigate({ to: "/" });
    } catch (err) {
      setHata(err?.message || "Oda oluşturulamadı.");
    } finally {
      setGonderiliyor(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Odalara dön
      </Link>

      <div className="mt-4">
        <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-primary">
          <Sparkles className="h-3.5 w-3.5" /> Yapılandırılmış oda
        </p>
        <h1 className="mt-2 font-display text-[32px] leading-tight tracking-tight">Yeni Oda Aç</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
          Kategoriye özel alanları doldur; konu dışı ve spam odalar otomatik olarak engellenir.
        </p>
      </div>

      <form onSubmit={gonder} className="mt-6 space-y-5">
        <section className="kart p-5">
          <p className="text-[12.5px] font-semibold text-foreground">1. Kategori</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {KATEGORI_SECENEK.map(({ id, ad, aciklama, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setKategori(id)}
                className={cn(
                  "rounded-xl border p-3 text-left transition-all",
                  kategori === id
                    ? "border-primary bg-primary/5 shadow-sm"
                    : "border-border hover:border-primary/30"
                )}
              >
                <Icon className={cn("h-5 w-5", kategori === id ? "text-primary" : "text-muted-foreground")} />
                <p className="mt-2 text-[13.5px] font-semibold text-foreground">{ad}</p>
                <p className="text-[11.5px] leading-snug text-muted-foreground">{aciklama}</p>
              </button>
            ))}
          </div>
        </section>

        <section className="kart space-y-4 p-5">
          <p className="text-[12.5px] font-semibold text-foreground">2. Oda detayları</p>

          {kategori === "spor" && (
            <>
              <div>
                <Label className="text-[12.5px] font-medium">
                  Spor dalı <span className="text-destructive">*</span>
                </Label>
                <div className="mt-2">
                  <Chips
                    secenekler={SPOR_DALLARI}
                    deger={altKategori}
                    onChange={(v) => {
                      setAltKategori(v);
                      setOzelAlt("");
                    }}
                  />
                </div>
                <Input
                  value={ozelAlt}
                  onChange={(e) => {
                    setOzelAlt(e.target.value);
                    if (e.target.value) setAltKategori("");
                  }}
                  placeholder="veya kendi branşını yaz: Masa Tenisi, Kort Tenisi, Koşu"
                  className="mt-2 h-10 rounded-xl"
                />
              </div>
              <div>
                <Label className="text-[12.5px] font-medium">Seviye</Label>
                <div className="mt-2">
                  <Chips secenekler={SPOR_SEVIYELERI} deger={seviye} onChange={setSeviye} />
                </div>
              </div>
            </>
          )}

          {kategori === "ders" && (
            <>
              <div>
                <Label htmlFor="bolum" className="text-[12.5px] font-medium">
                  Bölüm / Program <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="bolum"
                  value={bolum}
                  onChange={(e) => setBolum(e.target.value)}
                  placeholder="Endüstri Mühendisliği"
                  className="mt-1.5 h-10 rounded-xl"
                />
              </div>
              <div>
                <Label className="text-[12.5px] font-medium">
                  Ders <span className="text-destructive">*</span>
                </Label>
                <div className="mt-2">
                  <Chips
                    secenekler={ORTAK_DERSLER}
                    deger={ders}
                    onChange={(v) => {
                      setDers(v);
                      setOzelDers("");
                    }}
                  />
                </div>
                <Input
                  value={ozelDers}
                  onChange={(e) => {
                    setOzelDers(e.target.value);
                    if (e.target.value) setDers("");
                  }}
                  placeholder="veya kendi dersini yaz: FİZ 101 - Fizik 1"
                  className="mt-2 h-10 rounded-xl"
                />
              </div>
              <div>
                <Label className="text-[12.5px] font-medium">Sınıf</Label>
                <div className="mt-2">
                  <Chips secenekler={DERS_SINIFLARI} deger={sinif} onChange={setSinif} kucuk />
                </div>
              </div>
              <div>
                <Label className="text-[12.5px] font-medium">Mod</Label>
                <div className="mt-2">
                  <Chips secenekler={DERS_MODLARI} deger={mod} onChange={setMod} />
                </div>
              </div>
            </>
          )}

          {kategori === "muzik" && (
            <>
              <div>
                <Label className="text-[12.5px] font-medium">
                  Enstrüman <span className="text-destructive">*</span>
                </Label>
                <div className="mt-2">
                  <Chips
                    secenekler={ENSTRUMANLAR}
                    deger={altKategori}
                    onChange={(v) => {
                      setAltKategori(v);
                      setOzelAlt("");
                    }}
                  />
                </div>
                <Input
                  value={ozelAlt}
                  onChange={(e) => {
                    setOzelAlt(e.target.value);
                    if (e.target.value) setAltKategori("");
                  }}
                  placeholder="veya kendi enstrümanını yaz: Bağlama, Yan Flüt, Çello"
                  className="mt-2 h-10 rounded-xl"
                />
              </div>
              <div>
                <Label className="text-[12.5px] font-medium">Seviye</Label>
                <div className="mt-2">
                  <Chips secenekler={MUZIK_SEVIYELERI} deger={seviye} onChange={setSeviye} />
                </div>
              </div>
              <div>
                <Label className="text-[12.5px] font-medium">Mod</Label>
                <div className="mt-2">
                  <Chips secenekler={MUZIK_MODLARI} deger={mod} onChange={setMod} />
                </div>
              </div>
            </>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="kontenjan" className="text-[12.5px] font-medium">
                Kontenjan
              </Label>
              <div className="mt-1.5 flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-10 w-10 rounded-xl"
                  onClick={() => setKontenjan((k) => Math.max(2, Number(k) - 1))}
                >
                  −
                </Button>
                <Input
                  id="kontenjan"
                  type="number"
                  min={2}
                  max={12}
                  value={kontenjan}
                  onChange={(e) => setKontenjan(e.target.value)}
                  className="h-10 rounded-xl text-center"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-10 w-10 rounded-xl"
                  onClick={() => setKontenjan((k) => Math.min(12, Number(k) + 1))}
                >
                  +
                </Button>
              </div>
            </div>
            <div>
              <Label htmlFor="tarih" className="text-[12.5px] font-medium">
                Tarih ve Saat
              </Label>
              <Input
                id="tarih"
                type="datetime-local"
                value={tarih}
                onChange={(e) => setTarih(e.target.value)}
                className="mt-1.5 h-10 rounded-xl"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="nokta" className="text-[12.5px] font-medium">
              Buluşma Noktası / Saha Detayı
            </Label>
            <Input
              id="nokta"
              value={nokta}
              onChange={(e) => setNokta(e.target.value)}
              placeholder={
                kategori === "spor"
                  ? "Merkez Spor Salonu • Saha 2"
                  : kategori === "ders"
                    ? "Merkez Kütüphane • 2. Kat"
                    : "Müzik Bölümü • Çalışma Odası 3"
              }
              className="mt-1.5 h-10 rounded-xl"
            />
          </div>
        </section>

        <section className="grad-soft rounded-2xl border border-primary/20 p-5">
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary">Oda başlığı önizlemesi</p>
          <p className="mt-1.5 text-[15px] font-semibold text-foreground">{onizleme || "Seçimlerini tamamla"}</p>
        </section>

        {hata && (
          <p className="rounded-xl bg-destructive/8 px-3 py-2 text-[12.5px] font-medium text-destructive">{hata}</p>
        )}

        <Button type="submit" disabled={gonderiliyor} className="h-11 w-full rounded-xl text-[14px] font-semibold">
          {gonderiliyor && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Odayı Aç
        </Button>
      </form>
    </div>
  );
}