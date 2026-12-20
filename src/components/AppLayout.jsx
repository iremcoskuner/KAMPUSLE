import { Link } from "@tanstack/react-router";
import {
  LayoutGrid,
  PlusCircle,
  Bell,
  Flag,
  Info,
  ShieldCheck,
  LogOut,
  Users,
  UserRound,
} from "lucide-react";
import { basHarfler } from "@/lib/kampusle";

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <span className="grad-primary grid h-9 w-9 place-items-center rounded-xl text-white shadow-md shadow-indigo-500/30">
        <span className="font-display text-lg leading-none">k</span>
      </span>
      <span className="text-[19px] font-semibold tracking-tight text-foreground">
        kampüsle<span className="text-grad">.</span>
      </span>
    </Link>
  );
}

export default function AppLayout({ profile, unreadCount = 0, onLogout, children }) {
  const moderator = profile?.rol === "moderator";

  const ogrenciLinkleri = [
    { to: "/", etiket: "Odalar", kisa: "Odalar", Icon: LayoutGrid },
    { to: "/yeni-oda", etiket: "Yeni Oda Aç", kisa: "Yeni Oda", Icon: PlusCircle },
    { to: "/bildirimler", etiket: "Bildirimlerim", kisa: "Bildirim", Icon: Bell, rozet: unreadCount },
    { to: "/sikayetlerim", etiket: "Şikayetlerim", kisa: "Şikayet", Icon: Flag },
    { to: "/profilim", etiket: "Profilim", kisa: "Profilim", Icon: UserRound },
    { to: "/hakkimizda", etiket: "Hakkımızda", kisa: "Bilgi", Icon: Info },
  ];

  const moderatorLinkleri = [
    { to: "/moderator/sikayetler", etiket: "Moderatör Paneli", kisa: "Panel", Icon: ShieldCheck },
    { to: "/moderator/kullanicilar", etiket: "Tüm Kullanıcılar", kisa: "Kullanıcılar", Icon: Users },
    { to: "/hakkimizda", etiket: "Hakkımızda", kisa: "Bilgi", Icon: Info },
  ];

  const linkler = moderator ? moderatorLinkleri : ogrenciLinkleri;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />

          <nav className="hidden items-center gap-1 md:flex">
            {linkler.map(({ to, etiket, Icon, rozet }) => (
              <Link
                key={to}
                to={to}
                className="relative flex items-center gap-1.5 rounded-full px-3 py-2 text-[13.5px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                activeProps={{
                  className:
                    "grad-primary text-white shadow-sm shadow-indigo-500/25 hover:text-white hover:brightness-110",
                }}
                activeOptions={{ exact: to === "/" }}
              >
                <Icon className="h-4 w-4" />
                {etiket}
                {rozet > 0 && (
                  <span className="ml-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {rozet}
                  </span>
                )}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/bildirimler"
              className="relative grid h-9 w-9 place-items-center rounded-full border border-border/70 bg-card text-foreground/80 transition-colors hover:text-primary"
              aria-label="Bildirimler"
              title="Bildirimler"
            >
              <Bell className="h-[18px] w-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>

            <div className="hidden items-center gap-2 rounded-full border border-border/70 bg-card py-1 pl-1 pr-2.5 sm:flex">
              <span className="grad-primary grid h-7 w-7 place-items-center rounded-full text-[11px] font-bold text-white">
                {basHarfler(profile?.ad_soyad)}
              </span>
              <div className="leading-tight">
                <p className="max-w-[140px] truncate text-[12.5px] font-semibold text-foreground">
                  {profile?.ad_soyad}
                </p>
                <p className="text-[10.5px] text-muted-foreground">
                  {moderator ? "Moderatör" : profile?.bolum}
                </p>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="grid h-9 w-9 place-items-center rounded-full border border-border/70 bg-card text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive"
              title="Çıkış Yap"
              aria-label="Çıkış Yap"
            >
              <LogOut className="h-[17px] w-[17px]" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 md:pb-16">{children}</main>

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-border/60 bg-background/90 backdrop-blur-xl md:hidden">
        <div className="mx-auto flex max-w-lg items-stretch justify-between px-1.5 py-1.5">
          {linkler.map(({ to, etiket, kisa, Icon, rozet }) => (
            <Link
              key={to}
              to={to}
              className="relative flex flex-1 flex-col items-center gap-0.5 rounded-xl px-0.5 py-1.5 text-[10px] font-medium text-muted-foreground"
              activeProps={{ className: "text-primary" }}
              activeOptions={{ exact: to === "/" }}
            >
              <Icon className="h-[19px] w-[19px]" />
              <span className="text-center leading-tight">{kisa || etiket}</span>
              {rozet > 0 && (
                <span className="absolute right-1 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                  {rozet}
                </span>
              )}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}