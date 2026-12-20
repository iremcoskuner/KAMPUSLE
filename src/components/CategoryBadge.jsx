import { Trophy, GraduationCap, Music4 } from "lucide-react";
import { cn } from "@/lib/utils";

const STIL = {
  spor: {
    etiket: "Spor",
    Icon: Trophy,
    sinif: "bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm shadow-orange-500/25",
    nokta: "bg-orange-500",
  },
  ders: {
    etiket: "Ders",
    Icon: GraduationCap,
    sinif: "bg-gradient-to-r from-blue-600 to-sky-500 text-white shadow-sm shadow-blue-500/25",
    nokta: "bg-blue-600",
  },
  muzik: {
    etiket: "Müzik",
    Icon: Music4,
    sinif: "bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white shadow-sm shadow-purple-500/25",
    nokta: "bg-purple-600",
  },
};

export default function CategoryBadge({ kategori, boyut = "normal" }) {
  const stil = STIL[kategori] || STIL.spor;
  const Icon = stil.Icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-semibold",
        stil.sinif,
        boyut === "kucuk" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
      )}
    >
      <Icon className={boyut === "kucuk" ? "h-3 w-3" : "h-3.5 w-3.5"} />
      {stil.etiket}
    </span>
  );
}

export function kategoriNoktasi(kategori) {
  return (STIL[kategori] || STIL.spor).nokta;
}