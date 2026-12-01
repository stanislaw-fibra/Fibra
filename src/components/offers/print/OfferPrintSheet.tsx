/* eslint-disable @next/next/no-img-element -- druk: oryginały ze Storage, ładowane od razu
   (next/image leniwie ładuje i przelicza warianty, a okno drukowania nie czeka na lazy-load). */
import type { Offer } from "@/lib/offers";
import { formatPricePerM2, getOfferPrintItems } from "@/lib/offer-detail-params";
import { PrintDescription } from "./PrintDescription";
import styles from "./OfferPrintSheet.module.css";

const OFFICE_PHONE = "510 777 200";

type Props = {
  offer: Offer;
  /** Gotowy SVG kodu QR (link do oferty na fibra.pl). */
  qrSvg: string | null;
  /** Krótki, możliwy do przepisania adres: fibra.pl/oferty/FIB-MS-4243. */
  shortUrl: string;
};

type Figure = { value: string; label: string };

const num = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 2, useGrouping: "always" });
const zl = (n: number) => `${num.format(Math.round(n))} zł`;

function roomsWord(n: number): string {
  const last = n % 10;
  const teen = n % 100 >= 12 && n % 100 <= 14;
  return n === 1 ? "pokój" : last >= 2 && last <= 4 && !teen ? "pokoje" : "pokoi";
}

/** „3 / 4” → „3 z 4”, „0 / 4” → „parter”. */
function floorValue(pietro: string): string | null {
  const m = pietro.match(/^\s*(-?\d+)(?:\s*\/\s*(\d+))?/);
  if (!m) return null;
  const f = Number(m[1]);
  if (f === 0) return "parter";
  if (f < 0) return "suterena";
  return m[2] ? `${f} z ${m[2]}` : String(f);
}

/**
 * Liczby pod ceną: każda w osobnym polu, duża wartość i krótki podpis pod nią.
 * Stały zestaw zależny od rodzaju nieruchomości.
 */
function coverFigures(offer: Offer): Figure[] {
  const out: Figure[] = [];
  if (offer.area > 0) out.push({ value: `${num.format(offer.area)} m²`, label: "powierzchnia" });
  if (offer.kind === "grunt") return out;
  if (offer.rooms != null && offer.rooms > 0) out.push({ value: String(offer.rooms), label: roomsWord(offer.rooms) });
  if (offer.kind === "dom" && offer.powDzialkiM2) {
    out.push({ value: `${num.format(offer.powDzialkiM2)} m²`, label: "działka" });
  } else if (offer.pietro) {
    const f = floorValue(offer.pietro);
    if (f) out.push({ value: f, label: "piętro" });
  }
  if (offer.rokBudowy != null) out.push({ value: String(offer.rokBudowy), label: "rok budowy" });
  return out;
}

function pairs<T>(list: T[]): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += 2) out.push(list.slice(i, i + 2));
  return out;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

/**
 * Karta oferty do druku, w kolejności eksposé biur nieruchomości:
 * 1. okładka o stałym układzie (zdjęcie, tytuł, cena, liczby, agent, QR),
 * 2. od drugiej kartki jeden ciąg: pełny opis agenta z najważniejszymi parametrami
 *    w wąskiej kolumnie obok, potem rzuty (do dwóch), potem cztery zdjęcia w parach.
 *    Przeglądarka przenosi na następną kartkę tylko to, co się nie mieści (rzut i para
 *    zdjęć nigdy się nie dzielą), więc długi opis nie zostawia prawie pustych kartek.
 * Reszta galerii, film i spacer są w ofercie online pod kodem QR. Brakujące elementy
 * wypadają bez zostawiania dziur. Adres oferty i numer strony w stopce kartek 2+ daje
 * @page w page.tsx.
 */
export function OfferPrintSheet({ offer, qrSvg, shortUrl }: Props) {
  const gallery = offer.gallery ?? [];
  const heroSrc = gallery[0] || offer.poster;
  // Do dwóch rzutów (dom: parter + piętro; mieszkanie: 2D + model 3D), jeden pod drugim.
  const plans = (
    offer.floorPlanImages?.length ? offer.floorPlanImages : offer.floorPlanImageUrl ? [offer.floorPlanImageUrl] : []
  ).slice(0, 2);
  const hasPlan = plans.length > 0;
  // Okładka + 4 zdjęcia w dwóch parach. Szósta i siódma fotografia dawały zwykle osobną
  // kartkę z jedną parą zdjęć; reszta galerii jest w ofercie online pod kodem QR.
  const photos = gallery.slice(1, 5);
  const description = offer.fullDescription?.trim() || "";

  const items = getOfferPrintItems(offer);
  const figures = coverFigures(offer);
  const perM2 = formatPricePerM2(offer);
  // Miejscowość pod tytułem tylko wtedy, gdy tytuł jej już nie zawiera („… | Radlin”).
  const titleLc = offer.title.toLowerCase();
  const place = [offer.city, offer.district]
    .filter((p): p is string => Boolean(p) && !titleLc.includes(String(p).toLowerCase()))
    .join(", ");
  const isRent = offer.listingType === "wynajem";
  const price = offer.priceFrom ? zl(offer.priceFrom) : "Cena na zapytanie";
  const priceNote = !offer.priceFrom ? null : isRent ? "miesięcznie" : perM2 ? perM2.replace("/m²", " za m²") : null;
  const agentName = offer.agentName || "Fibra Nieruchomości";
  const agentPhone = offer.agentPhone || offer.agentPhoneOffice || OFFICE_PHONE;

  return (
    <div className={styles.sheets}>
      <article className={`${styles.sheet} ${styles.cover}`} aria-label="Strona 1">
        <img src="/Fibra - logo firmy.svg" alt="Fibra Nieruchomości" className={styles.logo} />

        {heroSrc ? (
          <div className={styles.hero}>
            <img src={heroSrc} alt={offer.title} className={styles.photo} loading="eager" />
          </div>
        ) : null}

        <div className={styles.heading}>
          <h1 className={styles.title}>{offer.title}</h1>
          {place ? <p className={styles.place}>{place}</p> : null}
        </div>

        <div className={styles.priceBlock}>
          <p className={styles.price}>{price}</p>
          {priceNote ? <p className={styles.note}>{priceNote}</p> : null}
        </div>

        {figures.length > 0 && (
          <dl className={styles.figures}>
            {figures.map((f) => (
              <div key={f.label} className={styles.figure}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        )}

        <footer className={styles.footer}>
          <div className={styles.agent}>
            {offer.agentPhotoUrl ? (
              <img src={offer.agentPhotoUrl} alt="" className={styles.agentPhoto} loading="eager" />
            ) : offer.agentName ? (
              <span className={styles.agentInitials} aria-hidden>
                {initials(offer.agentName)}
              </span>
            ) : null}
            <div className={styles.agentText}>
              <span className={styles.agentName}>{agentName}</span>
              <span className={styles.phone}>{agentPhone}</span>
              {offer.agentEmail ? <span className={styles.note}>{offer.agentEmail}</span> : null}
            </div>
          </div>
          {qrSvg ? (
            <div className={styles.qr}>
              <div className={styles.qrCode} aria-hidden dangerouslySetInnerHTML={{ __html: qrSvg }} />
              <span className={styles.note}>{shortUrl}</span>
            </div>
          ) : null}
        </footer>
      </article>

      {(description || items.length > 0 || hasPlan || photos.length > 0) && (
        <article className={`${styles.sheet} ${styles.flow}`} aria-label="Opis, rzut i zdjęcia">
          {(description || items.length > 0) && (
            <div className={description ? styles.withDescription : undefined}>
              {description ? <PrintDescription text={description} /> : null}
              {items.length > 0 && (
                <dl className={styles.params}>
                  {items.map((i) => (
                    <div key={i.label} className={styles.row}>
                      <dt>{i.label}</dt>
                      <dd>{i.href ? "Jest" : i.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          )}

          {hasPlan && (
            <div className={`${styles.flowPart} ${plans.length > 1 ? styles.twoPlans : ""}`}>
              {plans.map((src, i) => (
                <img key={src} src={src} alt={`Rzut ${i + 1}`} className={styles.plan} loading="eager" />
              ))}
            </div>
          )}

          {photos.length > 0 && (
            <div className={styles.flowPart}>
              {pairs(photos).map((pair, r) => (
                <div key={pair[0]} className={styles.photoRow}>
                  {pair.map((src, i) => (
                    <img key={src} src={src} alt={`Zdjęcie ${r * 2 + i + 2}`} className={styles.photo} loading="eager" />
                  ))}
                </div>
              ))}
            </div>
          )}
        </article>
      )}
    </div>
  );
}
