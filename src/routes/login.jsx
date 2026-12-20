import { createFileRoute } from "@tanstack/react-router";
import KampusGiris from "@/components/KampusGiris";

export const Route = createFileRoute("/login")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Giriş Yap • kampüsle" },
      { name: "description", content: "Öğrenci veya moderatör olarak kampüsle'ye giriş yap." },
    ],
  }),
  component: KampusGiris,
});