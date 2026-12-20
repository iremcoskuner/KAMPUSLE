import { cn } from "@/lib/utils";

export default function Chips({ secenekler, deger, onChange, kucuk = false }) {
  return (
    <div className="flex flex-wrap gap-2">
      {secenekler.map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s)}
          className={cn(
            "rounded-full border font-medium transition-all",
            kucuk ? "px-3 py-1 text-[12px]" : "px-3.5 py-1.5 text-[13px]",
            deger === s
              ? "border-primary bg-primary text-primary-foreground shadow-sm"
              : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
          )}
        >
          {s}
        </button>
      ))}
    </div>
  );
}