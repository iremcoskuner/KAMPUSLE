import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function OdaAramaCubugu({ deger, degistir, temizle }) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={deger}
        onChange={(e) => degistir(e.target.value)}
        placeholder="Oda, ders, branş, bölüm veya buluşma yeri ara (örn. Voleybol, FİZ 101, Gitar)..."
        aria-label="Oda Ara"
        className="h-12 rounded-full border-border/70 bg-card/85 pl-11 pr-28 text-[14px] shadow-sm backdrop-blur-xl"
      />
      {deger ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={temizle}
          className="absolute right-2 top-1/2 h-8 -translate-y-1/2 rounded-full px-3 text-[12.5px]"
        >
          Temizle <X className="h-3.5 w-3.5" />
        </Button>
      ) : null}
    </div>
  );
}