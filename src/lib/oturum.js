const ANAHTAR = "kampusle_demo_oturum";

export function demoOturumOku() {
  if (typeof window === "undefined") return null;
  try {
    const ham = window.localStorage.getItem(ANAHTAR);
    return ham ? JSON.parse(ham) : null;
  } catch {
    return null;
  }
}

export function demoOturumYaz(deger) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ANAHTAR, JSON.stringify(deger));
  } catch {
    // yoksay
  }
}

export function demoOturumSil() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(ANAHTAR);
  } catch {
    // yoksay
  }
}