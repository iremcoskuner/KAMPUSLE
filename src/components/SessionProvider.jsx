import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { demoOturumOku, demoOturumSil } from "@/lib/oturum";
import { oturumProfil, bildirimleriGetir } from "@/lib/server-fns";
import { useCanliYenile } from "@/hooks/useCanliYenile";
import YasakEkrani from "@/components/YasakEkrani";

const SessionContext = createContext(null);

export function useSession() {
  return useContext(SessionContext);
}

export function SessionProvider({ children }) {
  const { isLoadingAuth } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [bildirimler, setBildirimler] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [hata, setHata] = useState(null);
  const profilRef = useRef(null);
  const basladiRef = useRef(false);
  const bilinenIdlerRef = useRef(null);

  const bildirimleriYenile = useCallback(async (profil) => {
    const hedef = profil || profilRef.current;
    if (!hedef?.id) return;
    try {
      const sonuc = await bildirimleriGetir({ data: { profileId: hedef.id } });
      const liste = sonuc.bildirimler || [];

      // İlk yüklemeden sonra gelen yeni bildirimler için anlık, sade bir toast göster.
      if (bilinenIdlerRef.current) {
        const yeniler = liste.filter((b) => !bilinenIdlerRef.current.has(b.id) && !b.okundu);
        if (yeniler.length) {
          const yeni = yeniler[0];
          toast(yeni.baslik, { description: yeni.mesaj });
        }
      }
      bilinenIdlerRef.current = new Set(liste.map((b) => b.id));
      setBildirimler(liste);

      // Ban / askıya alma gibi profil değişikliklerini anında yansıt.
      const guncelProfil = sonuc.profile;
      if (
        guncelProfil &&
        guncelProfil.id === profilRef.current?.id &&
        guncelProfil.durum !== profilRef.current?.durum
      ) {
        profilRef.current = guncelProfil;
        setProfile(guncelProfil);
      }
    } catch {
      // bildirimler ikincil veri: sessizce geç
    }
  }, []);

  const yukle = useCallback(async () => {
    setYukleniyor(true);
    setHata(null);
    try {
      const demo = demoOturumOku();
      const sonuc = await oturumProfil({ data: { profileId: demo?.profileId || null } });
      if (sonuc.profile?.id !== profilRef.current?.id) bilinenIdlerRef.current = null;
      profilRef.current = sonuc.profile || null;
      setProfile(sonuc.profile || null);
      if (sonuc.profile?.id) await bildirimleriYenile(sonuc.profile);
    } catch (e) {
      setHata(e?.message || "Oturum bilgisi alınamadı.");
    } finally {
      setYukleniyor(false);
    }
  }, [bildirimleriYenile]);

  useEffect(() => {
    if (isLoadingAuth || basladiRef.current) return;
    basladiRef.current = true;
    yukle();
  }, [isLoadingAuth, yukle]);

  // Canlı bildirim akışı: yeni bildirimler, okunmamış sayacı ve liste anında güncellenir.
  useCanliYenile(() => bildirimleriYenile(profilRef.current), {
    varliklar: ["Bildirim"],
    aralik: 5000,
    etkin: !!profile?.id,
  });

  const cikis = useCallback(async () => {
    const demo = demoOturumOku();
    demoOturumSil();
    profilRef.current = null;
    bilinenIdlerRef.current = null;
    setProfile(null);
    if (demo) {
      navigate({ to: "/login" });
      return;
    }
    await base44.auth.logout("/login");
  }, [navigate]);

  const okunmamis = bildirimler.filter((b) => !b.okundu).length;

  if (hata && !profile) {
    return (
      <div className="grid min-h-screen place-items-center px-4">
        <div className="kart w-full max-w-md p-8 text-center">
          <h1 className="font-display text-2xl tracking-tight text-foreground">Oturum yüklenemedi</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{hata}</p>
          <div className="mt-6 flex flex-col gap-2">
            <button
              onClick={() => {
                basladiRef.current = false;
                yukle();
              }}
              className="h-10 rounded-full bg-primary text-[13.5px] font-semibold text-primary-foreground"
            >
              Tekrar dene
            </button>
            <button
              onClick={cikis}
              className="h-10 rounded-full border border-border text-[13.5px] font-medium text-muted-foreground"
            >
              Çıkış Yap
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (profile?.durum === "banlandi") {
    return (
      <YasakEkrani
        mesaj={
          profile.ban_gerekce
            ? `Hesabınız moderasyon kararıyla askıya alınmıştır. Gerekçe: ${profile.ban_gerekce}`
            : "Hesabınız moderasyon kararıyla askıya alınmıştır."
        }
        onCikis={cikis}
      />
    );
  }

  const deger = {
    profile,
    yukleniyor,
    bildirimler,
    okunmamis,
    yenile: yukle,
    bildirimleriYenile: () => bildirimleriYenile(profile),
    setBildirimler,
    cikis,
  };

  return <SessionContext.Provider value={deger}>{children}</SessionContext.Provider>;
}