import { notFound, permanentRedirect } from "next/navigation";
import QRCode from "qrcode";
import { getOfferBySlug } from "@/lib/offers-query";
import { OfferPrintSheet } from "@/components/offers/print/OfferPrintSheet";
import { PrintToolbar } from "@/components/offers/print/PrintToolbar";
import styles from "@/components/offers/print/OfferPrintSheet.module.css";

export const revalidate = 60;

const SITE_URL = "https://fibra.pl";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const offer = await getOfferBySlug(slug);
  if (!offer) return { title: "Oferta niedostępna" };
  return {
    title: `${offer.title} - karta do druku | Fibra Nieruchomości`,
    description: offer.excerpt,
    alternates: { canonical: `/oferty/${offer.slug}` },
    robots: { index: false, follow: true },
  };
}

/**
 * Karta oferty do druku (A4). Agent drukuje ją na spotkanie, klient zabiera do domu albo
 * zapisuje jako PDF. Link „Drukuj ofertę” na stronie oferty otwiera ją w nowej karcie
 * z `?drukuj`, co od razu wywołuje okno drukowania.
 */
export default async function OfferPrintPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const offer = await getOfferBySlug(slug);
  if (!offer) notFound();
  if (offer.slug && offer.slug !== slug) permanentRedirect(`/oferty/${offer.slug}/druk`);

  // QR prowadzi na pełną ofertę (film, spacer 3D); utm pozwala odróżnić w statystykach
  // i w leadach wejścia z wydruku. Na kartce drukujemy krótki adres po numerze oferty
  // (/oferty/FIB-MS-4243 przekierowuje na właściwy slug).
  const offerUrl = `${SITE_URL}/oferty/${offer.slug}?utm_source=druk&utm_medium=qr`;
  const shortUrl = offer.refNumber ? `fibra.pl/oferty/${offer.refNumber}` : `fibra.pl/oferty/${offer.slug}`;
  let qrSvg: string | null = null;
  try {
    qrSvg = await QRCode.toString(offerUrl, {
      type: "svg",
      margin: 0,
      errorCorrectionLevel: "M",
      color: { dark: "#07090cff", light: "#ffffffff" },
    });
  } catch (e) {
    console.warn("[druk] QR:", e);
  }

  // Stopka kartek 2+ w marginesie strony: adres oferty i numer strony. Liczy się sama,
  // także gdy długi opis zajmie dwie kartki. Okładka (:first) stopki nie ma.
  const footText = shortUrl.replace(/["\\]/g, "");
  const footStyle = "font-family: var(--font-inter), Inter, system-ui, sans-serif; font-size: 10pt; color: #424d5a;";

  return (
    <div className={styles.root}>
      {/* @page i ukrycie banera zgód tylko na tej stronie. */}
      <style>{`
        @page {
          size: A4 portrait;
          margin: 16mm;
          @bottom-left { content: "${footText}"; ${footStyle} }
          @bottom-right { content: counter(page); ${footStyle} }
        }
        @page :first {
          @bottom-left { content: none; }
          @bottom-right { content: none; }
        }
        @media print {
          #CybotCookiebotDialog, #CybotCookiebotDialogBodyUnderlay { display: none !important; }
          html, body { background: #fff !important; }
        }
      `}</style>
      <PrintToolbar offerHref={`/oferty/${offer.slug}`} />
      <main>
        <OfferPrintSheet offer={offer} qrSvg={qrSvg} shortUrl={shortUrl} />
      </main>
    </div>
  );
}
