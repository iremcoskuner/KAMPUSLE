import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, Mail, Lock, UserRound, BookOpen, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useAppInfo, MfaScreen } from "@/components/auth/MfaParts";
import { MfaFlow } from "@/components/auth/MfaFlow";
import { passwordErrorMessage, passwordRules, UNMET_POLICY_MESSAGE } from "@/lib/passwordPolicy";
import { safeReturnTo } from "@/lib/authReturnTo";
import { kayitProfilGuncelle } from "@/lib/server-fns";
import { KURUMSAL_EPOSTA_HATASI, kurumsalEpostaMi } from "@/lib/kampusle";

const zatenDogrulanmis = (err) => err?.status === 400 && /already verified/i.test(err?.message ?? "");

export default function OgrenciKayit({ onGirisYap }) {
  const returnTo = safeReturnTo();
  const [adSoyad, setAdSoyad] = useState("");
  const [bolum, setBolum] = useState("");
  const [email, setEmail] = useState("");
  const [sifre, setSifre] = useState("");
  const [sifreTekrar, setSifreTekrar] = useState("");
  const [kod, setKod] = useState("");
  const [devKod, setDevKod] = useState("");
  const [adim, setAdim] = useState("form");
  const [hata, setHata] = useState("");
  const [mesgul, setMesgul] = useState(false);
  const [mfaChallenge, setMfaChallenge] = useState(null);
  const rules = passwordRules(useAppInfo()?.password_policy, sifre);

  if (mfaChallenge) {
    return (
      <MfaScreen>
        <MfaFlow challenge={mfaChallenge} returnTo={returnTo} />
      </MfaScreen>
    );
  }

  async function kayitOl(e) {
    e.preventDefault();
    setHata("");
    if (adSoyad.trim().length < 2) {
      setHata("Lütfen adını ve soyadını yaz.");
      return;
    }
    const eposta = email.trim().toLowerCase();
    if (!kurumsalEpostaMi(eposta)) {
      setHata(KURUMSAL_EPOSTA_HATASI);
      return;
    }
    if (rules.length && !rules.every((rule) => rule.met)) {
      setHata(UNMET_POLICY_MESSAGE);
      return;
    }
    if (sifre !== sifreTekrar) {
      setHata("Şifreler birbiriyle eşleşmiyor.");
      return;
    }
    setMesgul(true);
    setEmail(eposta);
    try {
      const sonuc = await base44.auth.register({ email: eposta, password: sifre });
      if (sonuc?.dev_otp) {
        setDevKod(sonuc.dev_otp);
        toast.info(`Yerel doğrulama kodun: ${sonuc.dev_otp}`, { duration: 15000 });
      }
      setAdim("dogrulama");
    } catch (err) {
      setHata(passwordErrorMessage(err, rules, "Kayıt başlatılamadı. Bilgilerini kontrol et."));
    } finally {
      setMesgul(false);
    }
  }

  async function dogrula(e) {
    e.preventDefault();
    setHata("");
    setMesgul(true);
    try {
      const sonuc = await base44.auth.verifyOtp({ email: email.trim(), otpCode: kod });
      if (sonuc?.mfa_required) {
        setMfaChallenge(sonuc);
        return;
      }
      if (sonuc?.access_token) base44.auth.setToken(sonuc.access_token);
      try {
        await kayitProfilGuncelle({ data: { adSoyad: adSoyad.trim(), bolum: bolum.trim() } });
      } catch {
        // Profil bilgisi sonradan da güncellenebilir; akışı kesme.
      }
      window.location.href = returnTo || "/";
    } catch (err) {
      if (zatenDogrulanmis(err)) {
        setHata("Bu e-posta zaten doğrulanmış. Giriş yapabilirsin.");
      } else {
        setHata(err?.message || "Doğrulama kodu geçersiz. Tekrar dene.");
      }
    } finally {
      setMesgul(false);
    }
  }

  async function koduTekrarGonder() {
    setHata("");
    try {
      const sonuc = await base44.auth.resendOtp(email.trim());
      if (sonuc?.dev_otp) {
        setDevKod(sonuc.dev_otp);
        toast.info(`Yeni doğrulama kodun: ${sonuc.dev_otp}`, { duration: 15000 });
      } else {
        toast.success("Doğrulama kodu yeniden gönderildi.");
      }
    } catch (err) {
      setHata(err?.message || "Kod gönderilemedi.");
    }
  }

  if (adim === "dogrulama") {
    return (
      <form onSubmit={dogrula} className="space-y-4">
        <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/70 px-3.5 py-3 text-[12.5px] leading-relaxed text-indigo-900">
          <p className="flex items-center gap-1.5 font-semibold">
            <ShieldCheck className="h-4 w-4" /> E-posta doğrulama
          </p>
          <p className="mt-1">
            <span className="font-semibold">{email.trim()}</span> adresine 6 haneli doğrulama kodu gönderdik.
            Kodu girerek kaydını tamamla.
          </p>
          {devKod && (
            <p className="mt-1.5 font-mono text-[12px] font-semibold text-indigo-950">
              Yerel geliştirme kodu: {devKod}
            </p>
          )}
        </div>

        <div dir="ltr" className="flex justify-center py-1">
          <InputOTP maxLength={6} value={kod} onChange={setKod} autoFocus autoComplete="one-time-code">
            <InputOTPGroup>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <InputOTPSlot key={i} index={i} />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>

        {hata && (
          <p className="rounded-xl bg-destructive/8 px-3 py-2 text-[12.5px] font-medium text-destructive">{hata}</p>
        )}

        <Button type="submit" disabled={mesgul || kod.length < 6} className="h-11 w-full rounded-xl text-[14px] font-semibold">
          {mesgul && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Doğrula ve Kaydı Tamamla
        </Button>

        <p className="text-center text-[12.5px] text-muted-foreground">
          Kod gelmedi mi?{" "}
          <button
            type="button"
            onClick={koduTekrarGonder}
            className="font-semibold text-primary hover:underline"
          >
            Tekrar gönder
          </button>
        </p>
      </form>
    );
  }

  return (
    <form onSubmit={kayitOl} className="space-y-3.5">
      <div className="space-y-1.5">
        <Label htmlFor="kayit-ad" className="text-[13px] font-medium">
          Ad Soyad
        </Label>
        <div className="relative">
          <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="kayit-ad"
            value={adSoyad}
            onChange={(e) => setAdSoyad(e.target.value)}
            placeholder="Elif Yılmaz"
            autoComplete="name"
            className="h-11 rounded-xl pl-9"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="kayit-bolum" className="text-[13px] font-medium">
          Bölüm
        </Label>
        <div className="relative">
          <BookOpen className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="kayit-bolum"
            value={bolum}
            onChange={(e) => setBolum(e.target.value)}
            placeholder="Bilgisayar Mühendisliği"
            className="h-11 rounded-xl pl-9"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="kayit-email" className="text-[13px] font-medium">
          Üniversite e-postan <span className="text-destructive">*</span>
        </Label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="kayit-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ornek@ogr.cbu.edu.tr veya ornek@cbu.edu.tr"
            autoComplete="email"
            className="h-11 rounded-xl pl-9"
          />
        </div>
        <p className="text-[11.5px] text-muted-foreground">Yalnızca @cbu.edu.tr veya @ogr.cbu.edu.tr uzantılı kurumsal adresler kabul edilir.</p>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="kayit-sifre" className="text-[13px] font-medium">
            Şifre
          </Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="kayit-sifre"
              type="password"
              value={sifre}
              onChange={(e) => setSifre(e.target.value)}
              placeholder="••••••••"
              autoComplete="new-password"
              className="h-11 rounded-xl pl-9"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="kayit-sifre-tekrar" className="text-[13px] font-medium">
            Şifre (tekrar)
          </Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="kayit-sifre-tekrar"
              type="password"
              value={sifreTekrar}
              onChange={(e) => setSifreTekrar(e.target.value)}
              placeholder="••••••••"
              autoComplete="new-password"
              className="h-11 rounded-xl pl-9"
            />
          </div>
        </div>
      </div>

      {rules.length > 0 && (
        <ul className="space-y-1 rounded-xl bg-secondary/70 px-3 py-2 text-[11.5px]">
          {rules.map((rule) => (
            <li key={rule.code} className={rule.met ? "text-foreground" : "text-muted-foreground"}>
              {rule.met ? "✓" : "•"} {rule.label}
            </li>
          ))}
        </ul>
      )}

      {hata && (
        <p className="rounded-xl bg-destructive/8 px-3 py-2 text-[12.5px] font-medium text-destructive">{hata}</p>
      )}

      <Button type="submit" disabled={mesgul} className="h-11 w-full rounded-xl text-[14px] font-semibold">
        {mesgul && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Kayıt Ol
      </Button>

      <p className="text-center text-[12.5px] text-muted-foreground">
        Zaten hesabın var mı?{" "}
        <button type="button" onClick={onGirisYap} className="font-semibold text-primary hover:underline">
          Giriş yap
        </button>
      </p>
    </form>
  );
}