import { ShieldAlert, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function YasakEkrani({ mesaj, onCikis }) {
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="kart w-full max-w-md p-8 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-lg shadow-rose-500/25">
          <ShieldAlert className="h-7 w-7" />
        </span>
        <h1 className="mt-5 font-display text-2xl tracking-tight text-foreground">Hesap askıya alındı</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {mesaj || "Hesabınız moderasyon kararıyla askıya alınmıştır."}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          İtiraz için öğrenci işleri moderasyon ekibiyle iletişime geçebilirsiniz.
        </p>
        <Button variant="outline" className="mt-6 w-full rounded-full" onClick={onCikis}>
          <LogOut className="mr-2 h-4 w-4" /> Çıkış Yap
        </Button>
      </div>
    </div>
  );
}