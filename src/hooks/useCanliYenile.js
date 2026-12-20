import { useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";

// Canlı veri yenileme: ilgili varlıklar için Base44 aboneliklerini dinler,
// ayrıca hafif bir yoklama (varsayılan 5 sn) ile sayfa görünürken sessizce yeniler.
export function useCanliYenile(yenile, { varliklar = [], aralik = 5000, etkin = true } = {}) {
  const yenileRef = useRef(yenile);
  yenileRef.current = yenile;
  const varlikAnahtari = varliklar.join(",");

  useEffect(() => {
    if (!etkin) return undefined;
    let iptal = false;
    let bekliyor = null;

    const tetikle = () => {
      if (iptal || document.visibilityState === "hidden") return;
      Promise.resolve(yenileRef.current?.()).catch(() => {});
    };

    const abonelikTetikle = () => {
      if (iptal || bekliyor) return;
      bekliyor = setTimeout(() => {
        bekliyor = null;
        tetikle();
      }, 600);
    };

    const biraklar = [];
    for (const ad of varlikAnahtari ? varlikAnahtari.split(",") : []) {
      try {
        const varlik = base44.entities?.[ad];
        if (varlik && typeof varlik.subscribe === "function") {
          const birak = varlik.subscribe(abonelikTetikle);
          if (typeof birak === "function") biraklar.push(birak);
        }
      } catch {
        // Abonelik kurulamazsa yoklama devralır.
      }
    }

    const zamanlayici = setInterval(tetikle, aralik);
    const gorunurluk = () => {
      if (document.visibilityState === "visible") tetikle();
    };
    document.addEventListener("visibilitychange", gorunurluk);

    return () => {
      iptal = true;
      if (bekliyor) clearTimeout(bekliyor);
      clearInterval(zamanlayici);
      document.removeEventListener("visibilitychange", gorunurluk);
      biraklar.forEach((birak) => {
        try {
          birak();
        } catch {
          // yoksay
        }
      });
    };
  }, [etkin, aralik, varlikAnahtari]);
}