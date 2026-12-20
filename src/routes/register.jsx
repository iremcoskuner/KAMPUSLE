import { createFileRoute } from "@tanstack/react-router";
import KampusGiris from "@/components/KampusGiris";

export const Route = createFileRoute("/register")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Kayıt Ol • kampüsle" },
      { name: "description", content: "Üniversite e-postanla kampüsle'ye kayıt ol ve e-postanı doğrula." },
    ],
  }),
  component: KayitSayfasi,
});

function KayitSayfasi() {
  return <KampusGiris ilkMod="kayit" />;
}