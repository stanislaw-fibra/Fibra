import type { Offer } from "@/lib/offers";

export type OfferParamItem = {
  label: string;
  value: string;
  href?: string;
  /**
   * Wartość widoczna już w pasku ceny nad opisem (desktop) i w nagłówku karty do druku.
   * Na stronie chowamy ją od `lg` (uwaga Romana: „trzy razy te same dane”), na telefonie
   * paska nie ma, więc tam zostaje. Wydruk pomija ją całkiem.
   */
  inSummary?: boolean;
};

export type OfferParamGroup = {
  id: string;
  title: string;
  items: OfferParamItem[];
  /** Wyposażenie i bezpieczeństwo jako lista cech, bez par etykieta/wartość. */
  features?: string[];
};

// Tysiące zawsze ze spacją (4 727 zł, 1 200 m²). Domyślnie pl-PL nie grupuje liczb czterocyfrowych.
const nf = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 2, useGrouping: "always" });
const nf0 = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 0, useGrouping: "always" });

const zl = (n: number) => `${nf0.format(Math.round(n))} zł`;
const m2 = (n: number) => `${nf.format(n)} m²`;
const meters = (n: number) => `${nf.format(n)} m`;

function capitalize(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

function list(values: string[] | undefined): string | undefined {
  if (!values?.length) return undefined;
  return capitalize(values.join(", "));
}

function months(n: number): string {
  const r = Math.round(n);
  const word = r === 1 ? "miesiąc" : r % 10 >= 2 && r % 10 <= 4 && (r % 100 < 12 || r % 100 > 14) ? "miesiące" : "miesięcy";
  return `${r} ${word}`;
}

function kindGroupTitle(offer: Offer): string {
  switch (offer.kind) {
    case "dom":
      return "Dom";
    case "lokal":
      return "Lokal";
    case "grunt":
      return "Działka";
    default:
      return "Mieszkanie";
  }
}

/** „4727 zł/m²” - tylko sprzedaż z podaną ceną (przy „Cena na zapytanie” Galactica i tak liczy 0). */
export function formatPricePerM2(offer: Offer): string | undefined {
  const v = offer.details?.pricePerM2;
  if (offer.listingType === "wynajem" || !v || !offer.priceFrom) return undefined;
  return `${zl(v)}/m²`;
}

/** Zbiera pary etykieta/wartość, pomijając puste. */
function collector() {
  const items: OfferParamItem[] = [];
  const add = (label: string, value: unknown, extra?: Partial<OfferParamItem>) => {
    if (value == null) return;
    const s = typeof value === "number" ? (Number.isFinite(value) ? String(value) : "") : String(value).trim();
    if (!s) return;
    items.push({ label, value: capitalize(s), ...extra });
  };
  const yes = (label: string, v: boolean | undefined, detail?: string) => {
    if (v === true) items.push({ label, value: detail ? `Tak, ${detail}` : "Tak" });
  };
  return { items, add, yes };
}

/**
 * Pełna specyfikacja oferty w grupach - sekcja „Parametry oferty” na stronie i druga strona
 * karty do druku. Kolejność grup jest stała, puste grupy wypadają, więc każda oferta ma ten
 * sam układ. Dane: kolumny oferty + `offer.details` (whitelist z Galactiki).
 */
export function getOfferParamGroups(offer: Offer): OfferParamGroup[] {
  const d = offer.details ?? {};
  const isRent = offer.listingType === "wynajem";
  const isPlot = offer.kind === "grunt";
  const groups: OfferParamGroup[] = [];

  // --- Cena i opłaty -------------------------------------------------------------
  {
    const { items, add } = collector();
    const perM2 = formatPricePerM2(offer);
    if (perM2) add("Cena za m²", perM2, { inSummary: true });
    if (offer.isPriceNegotiable === true) add("Cena", "Do negocjacji");
    if (d.rentSummer || d.rentWinter) {
      const label = isRent ? "Czynsz dodatkowo" : "Czynsz";
      const value =
        d.rentSummer && d.rentWinter
          ? `${zl(d.rentSummer)} latem, ${zl(d.rentWinter)} zimą`
          : `${zl((d.rentSummer ?? d.rentWinter) as number)} miesięcznie`;
      add(label, value);
    }
    add("Czynsz obejmuje", list(d.rentIncludes)?.replace(/\bco\b/gi, "CO"));
    add("Według liczników", list(d.meteredFees)?.replace(/\bco\b/gi, "CO"));
    if (d.deposit) add("Kaucja", d.depositType ? `${zl(d.deposit)} (${d.depositType})` : zl(d.deposit));
    else add("Kaucja", d.depositType);
    if (d.minLeaseMonths) add("Minimalny okres najmu", months(d.minLeaseMonths));
    if (items.length) groups.push({ id: "oplaty", title: isRent ? "Koszty najmu" : "Cena i opłaty", items });
  }

  // --- Mieszkanie / Dom / Lokal ----------------------------------------------------
  if (!isPlot) {
    const { items, add, yes } = collector();
    const au = offer.areaUsableM2;
    const at = offer.areaTotalM2;
    if (au && at && Math.round(at) !== Math.round(au)) add("Powierzchnia całkowita", m2(at));
    add("Piętro", offer.pietro, { inSummary: true });
    add("Liczba sypialni", offer.bedrooms);
    add("Liczba łazienek", offer.bathrooms);
    add("Stan", offer.propertyState);
    add("Stan prawny", d.legalStatus);
    add("Rozkład", d.layout);
    add("Usytuowanie", d.exposure);
    if (d.ceilingHeight) add("Wysokość pomieszczeń", meters(d.ceilingHeight));
    add("Kuchnia", offer.kitchenType);
    add("Łazienka", d.bathroom);
    add("Okna", d.windows);
    add("Umeblowanie", d.furnishing);
    // Galactica zapisuje balkon raz jako flagę, raz tylko jako liczbę balkonów/tarasów.
    const hasBalcony = offer.hasBalcony === true || (d.balconies ?? 0) > 0;
    const hasTerrace = offer.hasTerrace === true || (d.terraces ?? 0) > 0;
    const oneOutdoor = (hasBalcony ? 1 : 0) + (hasTerrace ? 1 : 0) === 1;
    const outdoorArea = d.balconyArea && oneOutdoor ? m2(d.balconyArea) : undefined;
    const countLabel = (n: number | undefined) => (n && n > 1 ? String(n) : undefined);
    const outdoorDetail = (n: number | undefined) =>
      [countLabel(n), outdoorArea].filter(Boolean).join(", ") || undefined;
    yes("Balkon", hasBalcony, hasBalcony ? outdoorDetail(d.balconies) : undefined);
    yes("Taras", hasTerrace, hasTerrace ? outdoorDetail(d.terraces) : undefined);
    if (d.balconyArea && !oneOutdoor) add("Balkon lub taras", m2(d.balconyArea));
    yes("Loggia", offer.hasLoggia);
    if (d.basement) add("Podpiwniczenie", d.basement);
    else yes("Piwnica", offer.hasBasement, d.basementArea ? m2(d.basementArea) : undefined);
    if (d.gardenArea) add("Ogródek", m2(d.gardenArea));
    else yes("Ogród", offer.hasGarden);
    add("Garaż lub parking", d.parking);
    if (!d.parking && offer.miejscParkingowych) add("Miejsca parkingowe", offer.miejscParkingowych);
    yes("Klimatyzacja", offer.hasAirConditioning);
    add("Termin wydania", d.handover);
    add("Rynek", offer.marketType?.replace(/^rynek\s+/i, ""));
    if (items.length) groups.push({ id: "lokal", title: kindGroupTitle(offer), items });
  }

  // --- Budynek ---------------------------------------------------------------------
  if (!isPlot) {
    const { items, add, yes } = collector();
    add(offer.kind === "dom" ? "Rodzaj domu" : "Rodzaj budynku", d.buildingType);
    add("Rok budowy", offer.rokBudowy, { inSummary: true });
    add("Materiał", offer.buildingMaterial);
    add("Stan budynku", offer.buildingState);
    add("Docieplenie", d.insulation);
    add("Pokrycie dachu", d.roof);
    add("Elewacja", d.facade);
    if (d.elevators && d.elevators > 1) add("Winda", `Tak, ${d.elevators}`);
    else yes("Winda", offer.hasElevator);
    add("Pozwolenie na użytkowanie", d.occupancyPermit);
    add("Stan prawny gruntu", d.landLegalStatus);
    if (d.energyEP) add("Wskaźnik EP", `${nf.format(d.energyEP)} kWh/m² rocznie`);
    add("Świadectwo energetyczne", offer.energetyka);
    if (items.length) groups.push({ id: "budynek", title: "Budynek", items });
  }

  // --- Media -----------------------------------------------------------------------
  {
    const { items, add } = collector();
    add("Ogrzewanie", offer.heating);
    add("Instalacje", d.installations);
    add("Gaz", d.gas);
    add("Woda", d.water);
    add("Prąd", d.electricity);
    add("Kanalizacja", d.sewage);
    if (items.length) groups.push({ id: "media", title: "Media", items });
  }

  // --- Działka (domy i działki) ------------------------------------------------------
  {
    const { items, add } = collector();
    if (offer.powDzialkiM2) add("Powierzchnia działki", m2(offer.powDzialkiM2), { inSummary: isPlot });
    add("Przeznaczenie", d.plotPurpose);
    add("Wymiary", d.plotDimensions);
    if (d.plotFront) add("Szerokość frontu", meters(d.plotFront));
    add("Kształt", d.plotShape);
    add("Ukształtowanie", d.plotTerrain);
    add("Zagospodarowanie", d.plotDevelopment);
    add("Zabudowa", d.plotBuildings);
    add("Ogrodzenie", d.plotFence);
    if (isPlot) add("Dojazd", d.access);
    if (d.mpzp || d.mpzpUrl) {
      add("Plan miejscowy", d.mpzpUrl ? "Otwórz dokument" : "Jest", d.mpzpUrl ? { href: d.mpzpUrl } : undefined);
    }
    add("Warunki zabudowy", d.buildingConditions);
    if (items.length && (isPlot || offer.kind === "dom" || items.length > 1)) {
      groups.push({ id: "dzialka", title: "Działka", items });
    }
  }

  // --- Okolica ---------------------------------------------------------------------
  {
    const { items, add } = collector();
    add("Położenie", d.location);
    add("Otoczenie", d.surroundings);
    add("Widok", d.view);
    add("Głośność", d.noise);
    add("Komunikacja", d.transport);
    if (!isPlot) add("Dojazd", d.access);
    if (d.distanceStop) add("Przystanek", meters(d.distanceStop));
    if (d.distanceShop) add("Sklep", meters(d.distanceShop));
    if (d.distanceSchool) add("Szkoła", meters(d.distanceSchool));
    if (d.distanceKindergarten) add("Przedszkole", meters(d.distanceKindergarten));
    if (d.distanceCenter) add("Centrum", meters(d.distanceCenter));
    if (items.length) groups.push({ id: "okolica", title: "Okolica", items });
  }

  // --- Wyposażenie i bezpieczeństwo --------------------------------------------------
  if (d.features?.length) {
    groups.push({ id: "wyposazenie", title: "Wyposażenie i bezpieczeństwo", items: [], features: d.features });
  }

  return groups;
}

/** Fallback dla mocków: krótkie punkty bez numeracji. */
export function highlightFallbackItems(offer: Offer): OfferParamItem[] {
  const h = offer.highlights;
  if (!h?.length) return [];
  return h.map((value) => ({ label: "Wyróżnik", value }));
}

/**
 * Karta do druku pokazuje tylko najważniejsze parametry (uwaga Stanisława: pełna lista na
 * kartce to „zagracony tekst”). Stała kolejność per rodzaj oferty; reszta jest pod kodem QR.
 * Etykiety muszą się zgadzać z tymi w `getOfferParamGroups`.
 */
const PRINT_ORDER: Record<"sale" | "rent" | "house" | "plot", string[]> = {
  sale: [
    "Czynsz",
    "Ogrzewanie",
    "Stan",
    "Stan prawny",
    "Rodzaj budynku",
    "Materiał",
    "Winda",
    "Balkon",
    "Taras",
    "Balkon lub taras",
    "Loggia",
    "Piwnica",
    "Ogródek",
    "Ogród",
    "Garaż lub parking",
    "Miejsca parkingowe",
    "Termin wydania",
  ],
  rent: [
    "Czynsz dodatkowo",
    "Kaucja",
    "Minimalny okres najmu",
    "Umeblowanie",
    "Ogrzewanie",
    "Stan",
    "Winda",
    "Balkon",
    "Taras",
    "Balkon lub taras",
    "Ogródek",
    "Garaż lub parking",
    "Termin wydania",
  ],
  house: [
    "Ogrzewanie",
    "Stan",
    "Stan budynku",
    "Rodzaj domu",
    "Materiał",
    "Garaż lub parking",
    "Podpiwniczenie",
    "Piwnica",
    "Taras",
    "Stan prawny",
    "Kanalizacja",
    "Termin wydania",
  ],
  plot: [
    "Przeznaczenie",
    "Wymiary",
    "Prąd",
    "Woda",
    "Gaz",
    "Kanalizacja",
    "Dojazd",
    "Warunki zabudowy",
    "Plan miejscowy",
    "Stan prawny gruntu",
  ],
};

const PRINT_MAX_ITEMS = 12;

export function getOfferPrintItems(offer: Offer): OfferParamItem[] {
  const key =
    offer.kind === "grunt"
      ? "plot"
      : offer.kind === "dom"
        ? "house"
        : offer.listingType === "wynajem"
          ? "rent"
          : "sale";
  const byLabel = new Map<string, OfferParamItem>();
  for (const g of getOfferParamGroups(offer)) {
    for (const item of g.items) if (!item.inSummary && !byLabel.has(item.label)) byLabel.set(item.label, item);
  }
  const out: OfferParamItem[] = [];
  for (const label of PRINT_ORDER[key]) {
    const item = byLabel.get(label);
    if (item) out.push(item);
    if (out.length >= PRINT_MAX_ITEMS) break;
  }
  return out;
}
