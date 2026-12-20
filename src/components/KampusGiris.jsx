import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  GraduationCap,
  ShieldCheck,
  Loader2,
  ArrowRight,
  Mail,
  Lock,
  Sparkles,
  Check,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { demoProfilGetir } from "@/lib/server-fns";
import { KURUMSAL_EPOSTA_HATASI, kurumsalEpostaMi } from "@/lib/kampusle";
import { demoOturumSil, demoOturumYaz } from "@/lib/oturum";
import { loginWithMfa } from "@/lib/authMfa";
import { safeReturnTo } from "@/lib/authReturnTo";
import { MfaFlow } from "@/components/auth/MfaFlow";
import { MfaScreen } from "@/components/auth/MfaParts";
import OgrenciKayit from "@/components/OgrenciKayit";

export default function KampusGiris({ ilkMod = "giris" }) {
  const [sekme, setSekme] = useState("ogrenci");
  const [mod, setMod] = useState(ilkMod === "kayit" ? "kayit" : "giris");
  const [email, setEmail] = useState("");
  const [sifre, setSifre] = useState("");
  const [hata, setHata] = useState("");
  const [mesgul, setMesgul] = useState(null);
  const [mfaChallenge, setMfaChallenge] = useState(null);
  const navigate = useNavigate();
  const returnTo = safeReturnTo();

  if (mfaChallenge) {
    return (
      <MfaScreen>
        <MfaFlow challenge={mfaChallenge} returnTo={returnTo} />
      </MfaScreen>
    );
  }

  function sekmeDegistir(yeni) {
    setSekme(yeni);
    setHata("");
    if (yeni === "moderator") setMod("giris");
  }

  async function girisYap(e) {
    e.preventDefault();
    setHata("");
    const eposta = email.trim().toLowerCase();
    if (!eposta || !sifre) {
      setHata("E-posta ve şifre alanlarını doldurun.");
      return;
    }
    if (!kurumsalEpostaMi(eposta)) {
      setHata(KURUMSAL_EPOSTA_HATASI);
      return;
    }
    setMesgul("giris");
    try {
      const sonuc = await loginWithMfa(eposta, sifre);
      if (sonuc?.mfa_required) {
        setMfaChallenge(sonuc);
        setMesgul(null);
        return;
      }
      demoOturumSil();
      window.location.href = returnTo || "/";
    } catch (err) {
      setHata(err?.message || "Giriş yapılamadı. Bilgilerinizi kontrol edin.");
      setMesgul(null);
    }
  }

  async function demoGiris(rol) {
    setHata("");
    setMesgul(rol === "moderator" ? "demo-moderator" : "demo-ogrenci");
    try {
      const sonuc = await demoProfilGetir({ data: { rol } });
      demoOturumYaz({ profileId: sonuc.profile.id, rol });
      navigate({ to: rol === "moderator" ? "/moderator/sikayetler" : "/" });
    } catch (err) {
      setHata(err?.message || "Demo girişi başlatılamadı.");
      setMesgul(null);
    }
  }

  const ogrenci = sekme === "ogrenci";

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="grad-hero relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-blue-400/30 blur-3xl" />
        <div className="pointer-events-none absolute -right-16 bottom-24 h-80 w-80 rounded-full bg-fuchsia-400/25 blur-3xl" />
        <div className="pointer-events-none absolute left-1/3 top-1/2 h-56 w-56 rounded-full bg-indigo-300/20 blur-3xl" />

        <div className="relative">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-indigo-700 shadow-lg shadow-indigo-950/30">
              <span className="font-display text-lg leading-none">k</span>
            </span>
            <span className="text-[19px] font-semibold tracking-tight">kampüsle.</span>
          </div>

          <h1 className="mt-16 max-w-md font-display text-[46px] leading-[1.05] tracking-tight">
            Kampüsün en canlı hali burada başlıyor.
          </h1>
          <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-indigo-100">
            Doğrulanmış üniversite e-postanla spor, ders ve müzik odalarına katıl. Aynı kampüsten,
            aynı niyetteki insanlarla tanış.
          </p>

          <div className="mt-8 flex flex-wrap gap-2">
            {["Voleybol", "Fizik 1", "Gitar", "Bağlama", "Masa Tenisi", "Vokal"].map((e) => (
              <span
                key={e}
                className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[12.5px] font-medium text-white backdrop-blur"
              >
                {e}
              </span>
            ))}
          </div>
        </div>

        <div className="relative mt-12 space-y-3">
          {[
            "@cbu.edu.tr veya @ogr.cbu.edu.tr doğrulaması olmadan içeri giriş yok",
            "Yapılandırılmış kategoriler, konu dışı oda yok",
            "Aktif moderasyon ve şikayet takibi",
          ].map((m) => (
            <div key={m} className="flex items-center gap-2.5 text-[13.5px] text-indigo-100">
              <span className="grid h-5 w-5 place-items-center rounded-full bg-white/20 text-white">
                <Check className="h-3 w-3" />
              </span>
              {m}
            </div>
          ))}
        </div>
      </section>

      <section className="flex items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-[440px]">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <span className="grad-primary grid h-9 w-9 place-items-center rounded-xl text-white shadow-md shadow-indigo-500/30">
              <span className="font-display text-lg leading-none">k</span>
            </span>
            <span className="text-[19px] font-semibold tracking-tight">
              kampüsle<span className="text-grad">.</span>
            </span>
          </div>

          <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.16em] text-primary">
            <Sparkles className="h-3.5 w-3.5" /> Kampüs ağına giriş
          </p>
          <h2 className="mt-2 font-display text-[32px] leading-tight tracking-tight text-foreground">
            {mod === "kayit" && ogrenci ? "Aramıza katıl." : "Tekrar hoş geldin."}
          </h2>
          <p className="mt-2 text-[14px] text-muted-foreground">
            {mod === "kayit" && ogrenci
              ? "Üniversite e-postanla kayıt ol, doğrula ve kampüs odalarına hemen katıl."
              : "Rolüne uygun giriş sekmesini seç ve devam et."}
          </p>

          <div className="kart mt-6 p-5 sm:p-6">
            <div className="grid grid-cols-2 gap-1 rounded-full border border-border/70 bg-secondary/60 p-1">
              <button
                type="button"
                onClick={() => sekmeDegistir("ogrenci")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-full py-2 text-[13.5px] font-semibold transition-all",
                  ogrenci
                    ? "grad-primary text-white shadow-sm shadow-indigo-500/25"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <GraduationCap className="h-4 w-4" /> Öğrenci Girişi
              </button>
              <button
                type="button"
                onClick={() => sekmeDegistir("moderator")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-full py-2 text-[13.5px] font-semibold transition-all",
                  !ogrenci
                    ? "grad-primary text-white shadow-sm shadow-indigo-500/25"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <ShieldCheck className="h-4 w-4" /> Moderatör Girişi
              </button>
            </div>

            {ogrenci && (
              <div className="mt-4 flex items-center gap-1 rounded-full bg-secondary/50 p-1 text-[12.5px] font-medium">
                <button
                  type="button"
                  onClick={() => {
                    setMod("giris");
                    setHata("");
                  }}
                  className={cn(
                    "flex-1 rounded-full py-1.5 transition-all",
                    mod === "giris"
                      ? "bg-card text-foreground shadow-sm ring-1 ring-border/70"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Giriş Yap
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMod("kayit");
                    setHata("");
                  }}
                  className={cn(
                    "flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 transition-all",
                    mod === "kayit"
                      ? "bg-card text-foreground shadow-sm ring-1 ring-border/70"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <UserPlus className="h-3.5 w-3.5" /> Kayıt Ol
                </button>
              </div>
            )}

            {ogrenci && mod === "kayit" ? (
              <div className="mt-5">
                <OgrenciKayit onGirisYap={() => setMod("giris")} />
              </div>
            ) : (
              <>
                <form onSubmit={girisYap} className="mt-5 space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="email" className="text-[13px] font-medium">
                      {ogrenci ? "Üniversite e-postan" : "Kurumsal e-postan"}
                    </Label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="ornek@ogr.cbu.edu.tr veya ornek@cbu.edu.tr"
                        className="h-11 rounded-xl pl-9"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="sifre" className="text-[13px] font-medium">
                      Şifren
                    </Label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="sifre"
                        type="password"
                        autoComplete="current-password"
                        value={sifre}
                        onChange={(e) => setSifre(e.target.value)}
                        placeholder="••••••••"
                        className="h-11 rounded-xl pl-9"
                      />
                    </div>
                  </div>

                  {hata && (
                    <p className="rounded-xl bg-destructive/8 px-3 py-2 text-[12.5px] font-medium text-destructive">
                      {hata}
                    </p>
                  )}

                  <Button type="submit" disabled={!!mesgul} className="h-11 w-full rounded-xl text-[14px] font-semibold">
                    {mesgul === "giris" ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <ArrowRight className="mr-2 h-4 w-4" />
                    )}
                    Giriş Yap
                  </Button>
                </form>

                <div className="my-5 flex items-center gap-3">
                  <span className="h-px flex-1 bg-border" />
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">veya</span>
                  <span className="h-px flex-1 bg-border" />
                </div>

                {ogrenci ? (
                  <Button
                    type="button"
                    disabled={!!mesgul}
                    onClick={() => demoGiris("ogrenci")}
                    className="h-11 w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 text-[14px] font-semibold text-white shadow-md shadow-fuchsia-500/25 hover:brightness-110"
                  >
                    {mesgul === "demo-ogrenci" ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <GraduationCap className="mr-2 h-4 w-4" />
                    )}
                    Demo Öğrenci Olarak Gir
                  </Button>
                ) : (
                  <Button
                    type="button"
                    disabled={!!mesgul}
                    onClick={() => demoGiris("moderator")}
                    className="h-11 w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 text-[14px] font-semibold text-white shadow-md shadow-fuchsia-500/25 hover:brightness-110"
                  >
                    {mesgul === "demo-moderator" ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="mr-2 h-4 w-4" />
                    )}
                    Demo Moderatör Olarak Gir
                  </Button>
                )}

                <p className="mt-3 text-center text-[11.5px] leading-relaxed text-muted-foreground">
                  {ogrenci
                    ? "Öğrenci girişi yalnızca @cbu.edu.tr veya @ogr.cbu.edu.tr uzantılı doğrulanmış kurumsal e-posta adresleri için açıktır."
                    : "Moderatör girişi yalnızca @cbu.edu.tr veya @ogr.cbu.edu.tr uzantılı kurumsal hesaplar içindir."}
                </p>
              </>
            )}
          </div>

          <div className="mt-5 flex items-center justify-between px-1 text-[12.5px]">
            {ogrenci && mod === "giris" ? (
              <button
                type="button"
                onClick={() => {
                  setMod("kayit");
                  setHata("");
                }}
                className="font-medium text-primary hover:underline"
              >
                Hesabın yok mu? Kayıt ol
              </button>
            ) : (
              <span />
            )}
            <Link to="/forgot-password" className="text-muted-foreground hover:text-foreground">
              Şifremi unuttum
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}