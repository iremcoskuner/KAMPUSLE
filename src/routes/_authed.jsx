import { createFileRoute, Outlet } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import { SessionProvider, useSession } from "@/components/SessionProvider";
import AppLayout from "@/components/AppLayout";
import { demoOturumOku } from "@/lib/oturum";

export const Route = createFileRoute("/_authed")({
  ssr: false,
  beforeLoad: async (ctx) => {
    const demo = demoOturumOku();
    if (demo?.profileId) return { user: null, demo };
    return await requireSignedIn(ctx);
  },
  errorComponent: AuthGateError,
  component: OturumKatmani,
});

function OturumKatmani() {
  return (
    <SessionProvider>
      <Kabuk />
    </SessionProvider>
  );
}

function Kabuk() {
  const { profile, yukleniyor, okunmamis, cikis } = useSession();

  if (yukleniyor || !profile) {
    return (
      <div className="grid min-h-screen place-items-center">
        <div className="flex items-center gap-2 text-[13.5px] text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Oturum hazırlanıyor...
        </div>
      </div>
    );
  }

  return (
    <AppLayout profile={profile} unreadCount={okunmamis} onLogout={cikis}>
      <Outlet />
    </AppLayout>
  );
}