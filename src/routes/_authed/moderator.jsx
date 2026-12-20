import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { ShieldCheck, Flag, Users } from "lucide-react";
import { useSession } from "@/components/SessionProvider";

export const Route = createFileRoute("/_authed/moderator")({
  head: () => ({ meta: [{ title: "Moderatör Paneli • kampüsle" }] }),
  component: ModeratorDuzeni,
});

function ModeratorDuzeni() {
  const { profile } = useSession();

  if (profile?.rol !== "moderator") {
    return (
      <div className="kart mx-auto mt-10 max-w-md p-8 text-center">
        <span className="grad-soft mx-auto grid h-12 w-12 place-items-center rounded-2xl text-primary">
          <ShieldCheck className="h-6 w-6" />
        </span>
        <h1 className="mt-4 font-display text-xl">Bu alana erişiminiz yok</h1>
        <p className="mt-2 text-[13.5px] text-muted-foreground">
          Moderatör paneli yalnızca kampüs personeli hesaplarına açıktır.
        </p>
        <Link
          to="/"
          className="grad-primary mt-5 inline-flex h-10 items-center rounded-full px-5 text-[13.5px] font-semibold text-white shadow-md shadow-indigo-500/25"
        >
          Odalara dön
        </Link>
      </div>
    );
  }

  return (
    <div>
      <section className="grad-hero anim-gir relative overflow-hidden rounded-3xl px-6 py-7 text-white sm:px-8">
        <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-fuchsia-400/30 blur-3xl" />
        <div className="pointer-events-none absolute -left-14 bottom-[-50px] h-48 w-48 rounded-full bg-blue-400/25 blur-3xl" />
        <div className="relative">
          <p className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-indigo-200">
            <ShieldCheck className="h-3.5 w-3.5" /> Personel alanı
          </p>
          <h1 className="mt-1.5 font-display text-[28px] leading-tight tracking-tight sm:text-[34px]">
            Moderatör Paneli
          </h1>
          <p className="mt-1.5 text-[13.5px] text-indigo-100">
            Şikayetleri değerlendir, kullanıcı durumlarını yönet.
          </p>

          <div className="mt-5 flex items-center gap-1 overflow-x-auto rounded-full bg-white/10 p-1 ring-1 ring-inset ring-white/20 backdrop-blur no-scrollbar">
            <Link
              to="/moderator/sikayetler"
              className="flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-[13.5px] font-medium text-indigo-100 transition-colors hover:text-white"
              activeProps={{ className: "bg-white text-indigo-700 shadow-sm hover:text-indigo-700" }}
            >
              <Flag className="h-4 w-4" /> Şikayet Yönetimi
            </Link>
            <Link
              to="/moderator/kullanicilar"
              className="flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-[13.5px] font-medium text-indigo-100 transition-colors hover:text-white"
              activeProps={{ className: "bg-white text-indigo-700 shadow-sm hover:text-indigo-700" }}
            >
              <Users className="h-4 w-4" /> Tüm Kullanıcılar
            </Link>
          </div>
        </div>
      </section>

      <div className="mt-5">
        <Outlet />
      </div>
    </div>
  );
}