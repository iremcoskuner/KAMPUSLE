import { createFileRoute } from "@tanstack/react-router";
import { GraduationCap, ShieldCheck, Sparkles, Trophy, Music4, Users2, BadgeCheck, Layers } from "lucide-react";

export const Route = createFileRoute("/_authed/hakkimizda")({
  head: () => ({
    meta: [
      { title: "Hakkımızda • kampüsle" },
      {
        name: "description",
        content:
          "kampüsle, doğrulanmış üniversite e-postasıyla öğrencileri spor, ders ve müzik için güvenle buluşturan kampüs platformudur.",
      },
    ],
  }),
  component: HakkimizdaSayfasi,
});

const SUTUNLAR = [
  {
    Icon: BadgeCheck,
    baslik: "Doğrulanmış üniversite erişimi",
    metin:
      "Platforma yalnızca @cbu.edu.tr veya @ogr.cbu.edu.tr uzantılı kurumsal e-posta adresleriyle girilir. Anonim hesaplar ve kampüs dışı katılım kapalıdır.",
  },
  {
    Icon: Layers,
    baslik: "Yapılandırılmış kategoriler",
    metin:
      "Spor, Ders ve Müzik odaları zorunlu alanlarla açılır: branş, bölüm, seviye, kontenjan ve buluşma noktası. Konu dışı odalar oluşamaz.",
  },
  {
    Icon: ShieldCheck,
    baslik: "Aktif moderasyon",
    metin:
      "Her şikayet moderatör panelinde incelenir; karar, çözüm notu ve bildirim olarak şikayet sahibine geri döner. Gerektiğinde hesap askıya alınır.",
  },
];

const KATEGORILER = [
  { Icon: Trophy, ad: "Spor", metin: "Voleybol, tenis, futbol, basketbol ve badminton için maç arkadaşı bul." },
  { Icon: GraduationCap, ad: "Ders", metin: "Bölüm bazlı çalışma odaları, ortak dersler ve üst dönem mentorluğu." },
  { Icon: Music4, ad: "Müzik", metin: "Gitar, piyano, keman, vokal ve ritim çalışmaları için prova arkadaşı." },
];

function HakkimizdaSayfasi() {
  return (
    <div className="mx-auto max-w-3xl">
      <section className="grad-hero anim-gir relative overflow-hidden rounded-3xl px-6 py-10 text-white sm:px-10 sm:py-12">
        <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-fuchsia-400/30 blur-3xl" />
        <div className="pointer-events-none absolute -left-16 bottom-[-60px] h-56 w-56 rounded-full bg-blue-400/25 blur-3xl" />
        <div className="relative">
          <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.16em] text-indigo-200">
            <Sparkles className="h-3.5 w-3.5" /> Hakkımızda
          </p>
          <h1 className="mt-3 max-w-xl font-display text-[34px] leading-[1.08] tracking-tight sm:text-[42px]">
            kampüsle, kampüs hayatını birlikte yaşamak için var.
          </h1>
          <p className="mt-4 max-w-2xl text-[14.5px] leading-relaxed text-indigo-100">
            Üniversite yıllarında en çok ihtiyaç duyulan şeylerden biri doğru anda doğru insanı bulmak:
            sınav öncesi birlikte çalışacak biri, sahada tamamlanması gereken bir takım arkadaşı ya da
            prova yapacak bir müzisyen. kampüsle bu buluşmayı güvenli, doğrulanmış ve düzenli hale getirir.
          </p>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-[24px] tracking-tight">Misyonumuz</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
          Öğrencileri spor, sınav hazırlığı ve akran mentorluğu ile müzik pratiği etrafında güvenle
          buluşturmak. Her oda net kurallarla açılır; her katılım doğrulanmış bir öğrenci hesabıyla
          gerçekleşir. Amaç, kampüs içindeki dayanışmayı dijitalde de sürdürülebilir kılmak.
        </p>
      </section>

      <section className="mt-6 grid gap-3 sm:grid-cols-3">
        {KATEGORILER.map(({ Icon, ad, metin }) => (
          <div key={ad} className="kart p-4">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary">
              <Icon className="h-4.5 w-4.5" />
            </span>
            <h3 className="mt-3 text-[14px] font-semibold text-foreground">{ad}</h3>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">{metin}</p>
          </div>
        ))}
      </section>

      <section className="mt-10">
        <h2 className="font-display text-[24px] tracking-tight">Güvenlik sütunlarımız</h2>
        <div className="mt-4 space-y-3">
          {SUTUNLAR.map(({ Icon, baslik, metin }) => (
            <div key={baslik} className="kart flex gap-3.5 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-[14px] font-semibold text-foreground">{baslik}</h3>
                <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{metin}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10 rounded-2xl border border-border bg-card p-5">
        <h2 className="flex items-center gap-2 font-display text-[20px] tracking-tight">
          <Users2 className="h-4.5 w-4.5 text-primary" /> Nasıl çalışır?
        </h2>
        <ol className="mt-3 space-y-2.5">
          {[
            "Üniversite e-postanla giriş yap ve profilini doğrula.",
            "Spor, Ders veya Müzik kategorisinde yapılandırılmış bir oda aç ya da mevcut bir odaya katıl.",
            "Tarih, saat ve buluşma noktasında kampüste buluş.",
            "Bir sorun olursa şikayet et; moderasyon ekibi kararını ve notunu bildirim olarak alırsın.",
          ].map((adim, i) => (
            <li key={adim} className="flex gap-3 text-[13.5px] leading-relaxed text-foreground/85">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
                {i + 1}
              </span>
              {adim}
            </li>
          ))}
        </ol>
      </section>

      <p className="mt-8 text-center text-[11.5px] text-muted-foreground">
        kampüsle • öğrenciler için, öğrencilerle • 2026
      </p>
    </div>
  );
}