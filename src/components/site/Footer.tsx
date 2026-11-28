import Image from "next/image";
import Link from "next/link";
import { Logo } from "./Logo";
import { NewsletterForm } from "./NewsletterForm";
import { CookieSettingsButton } from "@/components/consent/CookieSettingsButton";

// Compliance / RODO (Grupa Fibra Sp. z o.o., NIP 6423147630).
// gorodo.pl generuje dokumenty dynamicznie z NIP-u - auto-aktualizacja przy
// zmianach prawnych. Każdy link otwiera się w nowej karcie (external service).
// Eksportowane - z tych samych linków korzysta stopka Zamysłowa (ZamyslowFooter).
export const GORODO_LINKS = [
  {
    label: "Polityka prywatności",
    href: "https://app.gorodo.pl/api/polityka_prywatnosci/6423147630/www.fibranieruchomosci.pl",
  },
  {
    label: "Dla sygnalistów",
    href: "https://app.gorodo.pl/api/aml/zgloszenie_nieprawidlowosci/6423147630",
  },
  {
    label: "Żądanie RODO",
    href: "https://app.gorodo.pl/api/zadanie/6423147630",
  },
] as const;

/**
 * Wspólna stopka. Domyślnie logo prowadzi na stronę główną Fibry.
 * Na stronach „doświadczenia" Zamysłowa przekazujemy `logoHref="/zamyslow"`,
 * żeby klik w logo (jak w nagłówku `ZamyslowNav`) wracał do Zamysłowa,
 * a nie wyrzucał użytkownika na fibra.pl.
 */
export function Footer({ logoHref = "/" }: { logoHref?: string } = {}) {
  return (
    <footer className="relative bg-ink-950 text-ink-200 mt-auto overflow-hidden">
      <div className="absolute inset-0 grad-radial-brand opacity-40 pointer-events-none" />

      <div className="h-px bg-gradient-to-r from-transparent via-brand-500/30 to-transparent" />

      <div className="container-xl relative py-24 md:py-32">
        <div className="grid md:grid-cols-12 gap-10 md:gap-16">
          <div className="md:col-span-5">
            <Logo variant="paper" href={logoHref} />
            <p className="mt-10 font-display fluid-h2 text-white max-w-[14ch]">
              Doświadczenie, któremu możesz zaufać.
            </p>
            <div className="mt-12 flex flex-col gap-1.5 text-[15px]">
              <a href="tel:+48510777200" className="text-white hover:text-accent-400 transition-colors">
                510 777 200
              </a>
              <a href="mailto:biuro@grupafibra.pl" className="text-white hover:text-accent-400 transition-colors">
                biuro@grupafibra.pl
              </a>
              <span className="text-ink-500 mt-2 text-[13px]">
                Grupa Fibra Sp. z o.o. · ul. Rymera 177, 44-310 Radlin · Pon.–Pt. 8:00–16:00
              </span>
            </div>
          </div>

          <div className="md:col-span-3">
            <p className="eyebrow eyebrow-on-dark mb-5">Nawigacja</p>
            <ul className="flex flex-col gap-3 text-[15px]">
              {/* UWAGA: podstrony „Zamysłów" (przewodnik-inwestora, zarzadzanie-najmem,
                  galeria-inwestycji, prospekt-informacyjny) są celowo ukryte z nawigacji
                  i schowane za bramką z hasłem, dopóki projekt jest w przygotowaniu. */}
              {[
                ["/", "Oferty"],
                ["/sprzedaj-z-fibra", "Sprzedaj z Fibrą"],
                ["/o-fibrze", "O Fibrze"],
                ["/kontakt", "Kontakt"],
              ].map(([h, l]) => (
                <li key={h}>
                  <Link href={h} className="text-ink-300 hover:text-accent-400 transition-colors">
                    {l}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="eyebrow eyebrow-on-dark mb-5">Newsletter Fibry</p>
            <p className="text-[15px] text-ink-400 mb-5">
              Dołącz do 16 000+ osób, które uczą się inwestowania w nieruchomości z Bartoszem Nosiadkiem.
            </p>
            <NewsletterForm />
            <div className="mt-8 flex items-center gap-3">
              <a
                href="https://www.facebook.com/fibra.radlin"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Fibra na Facebooku"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-ink-300 transition-colors hover:border-accent-400/60 hover:bg-white/10 hover:text-accent-400"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.87.25-1.47 1.54-1.47H16.5V4.4c-.29-.04-1.3-.12-2.47-.12-2.45 0-4.13 1.5-4.13 4.24V10.5H7.5v3h2.4V21h3.6z" />
                </svg>
              </a>
              <a
                href="https://www.instagram.com/grupa_fibra/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Fibra na Instagramie"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-ink-300 transition-colors hover:border-accent-400/60 hover:bg-white/10 hover:text-accent-400"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-20 pt-8 hairline-dark-t flex flex-col gap-6 text-[12px] text-ink-500 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <a
              href="https://www.gorodo.pl/certyfikat.php?nip=6423147630"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Certyfikat wdrożenia RODO - GoRODO.pl"
              title="Certyfikat wdrożenia RODO - GoRODO.pl"
              className="shrink-0 transition-transform duration-300 hover:scale-[1.06]"
            >
              <Image
                src="/gorodo_badge.webp"
                alt="Certyfikat wdrożenia RODO - GoRODO.pl"
                width={48}
                height={62}
                className="h-12 w-auto drop-shadow-[0_4px_10px_rgba(0,90,148,0.4)]"
              />
            </a>
            <p>&copy; {new Date().getFullYear()} Fibra Nieruchomości. Wszelkie prawa zastrzeżone.</p>
            <span aria-hidden className="text-ink-700">·</span>
            <a
              href="https://virgo.galactica.pl/"
              target="_blank"
              rel="nofollow noopener noreferrer"
              title="oprogramowanie dla biur nieruchomości"
              className="whitespace-nowrap text-ink-500 transition-colors hover:text-ink-300"
            >
              Powered by <b className="font-medium text-ink-400">VIRGO API</b>
            </a>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {GORODO_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors"
              >
                {link.label}
              </a>
            ))}
            <Link href="/cookies" className="hover:text-white transition-colors">
              Cookies
            </Link>
            <CookieSettingsButton className="cursor-pointer hover:text-white transition-colors" />
          </div>
        </div>
      </div>
    </footer>
  );
}
