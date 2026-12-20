import { cn } from "@/lib/utils";
import { ODA_DURUM_ETIKET } from "@/lib/kampusle";

export const DURUM_STIL = {
  acik: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  dolu: "bg-amber-50 text-amber-700 ring-amber-200/70",
  iptal: "bg-rose-50 text-rose-700 ring-rose-200/70",
  suresi_doldu: "bg-slate-100 text-slate-600 ring-slate-200/80",
};

export default function OdaDurumRozeti({ durum, className }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ring-1 ring-inset",
        DURUM_STIL[durum] || DURUM_STIL.acik,
        className
      )}
    >
      {ODA_DURUM_ETIKET[durum] || ODA_DURUM_ETIKET.acik}
    </span>
  );
}