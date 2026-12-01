/**
 * Dodatkowe parametry oferty z Galactiki (VIRGO), które importer zapisuje w `raw_params`
 * (wszystko, czego mapper nie przenosi do osobnych kolumn). Agenci wpisują je w Galactice,
 * a Galactica pokazuje je na swoich portalach - u nas nie było ich wcale (uwaga Romana:
 * w mieszkaniach na sprzedaż brakowało m.in. czynszu).
 *
 * WHITELIST, nie „pokaż wszystko”: w raw_params siedzą też dane wewnętrzne biura, które
 * NIE mogą trafić na stronę ani na wydruk: podstawa nabycia (spadek, darowizna), status
 * własności (ilu właścicieli), data nabycia, obciążenia hipoteczne, numery ksiąg wieczystych
 * (`DodatkoweInfoAdres`), numer lokalu i budynku, spółdzielnia, sposób przyjęcia oferty,
 * historia cen, daty wyłączności. Nowe pole pojawia się na stronie tylko po dopisaniu tutaj.
 *
 * Moduł jest czysty (bez server-only) - liczony w `getOfferBySlug`, więc trafia wyłącznie
 * na stronę oferty i kartę do druku, a nie do katalogu wysyłanego do przeglądarki.
 */

export interface OfferDetails {
  /** Cena za m² wyliczona przez Galactikę (`CenaM2`). */
  pricePerM2?: number;
  /** Czynsz administracyjny; przy różnych stawkach sezonowych `rentWinter` > 0. */
  rentSummer?: number;
  rentWinter?: number;
  rentIncludes?: string[];
  meteredFees?: string[];
  deposit?: number;
  depositType?: string;
  minLeaseMonths?: number;
  handover?: string;

  buildingType?: string;
  insulation?: string;
  roof?: string;
  facade?: string;
  occupancyPermit?: string;
  buildingSecurity?: string;
  elevators?: number;
  legalStatus?: string;
  landLegalStatus?: string;
  energyEP?: number;

  layout?: string;
  exposure?: string;
  ceilingHeight?: number;
  windows?: string;
  installations?: string;
  furnishing?: string;
  bathroom?: string;
  balconies?: number;
  terraces?: number;
  balconyArea?: number;
  basementArea?: number;
  basement?: string;
  gardenArea?: number;
  parking?: string;

  gas?: string;
  water?: string;
  electricity?: string;
  sewage?: string;

  plotPurpose?: string;
  plotDimensions?: string;
  plotFront?: number;
  plotShape?: string;
  plotTerrain?: string;
  plotFence?: string;
  plotDevelopment?: string;
  plotBuildings?: string;
  access?: string;
  mpzp?: boolean;
  mpzpUrl?: string;
  buildingConditions?: string;

  location?: string;
  surroundings?: string;
  view?: string;
  noise?: string;
  transport?: string;
  distanceShop?: number;
  distanceSchool?: number;
  distanceKindergarten?: number;
  distanceStop?: number;
  distanceCenter?: number;

  /** Wyposażenie i bezpieczeństwo jako gotowe etykiety („Drzwi antywłamaniowe”). */
  features?: string[];
}

type Raw = Record<string, unknown>;

/** Literówki i skróty bez polskich znaków, które Galactica wysyła w słownikach. */
const VALUE_FIXES: Record<string, string> = {
  "umarkowanie ciche": "umiarkowanie ciche",
  prostokat: "prostokąt",
  "plc zabaw": "plac zabaw",
  "dzrwi antyw?amaniowe": "drzwi antywłamaniowe",
  wlasnosc: "własność",
  czesciowe: "częściowe",
  czesciowo: "częściowo",
  puste: "nieumeblowane",
};

function fix(s: string): string {
  return VALUE_FIXES[s.toLowerCase()] ?? s;
}

/** Wartość, która w praktyce znaczy „nic nie wpisano”. */
function isBlank(s: string): boolean {
  const l = s.toLowerCase();
  return l === "" || l === "null" || l === "0" || l === "0,00" || l === "brak danych";
}

function text(v: unknown): string | undefined {
  if (typeof v === "number") return Number.isFinite(v) && v !== 0 ? String(v) : undefined;
  if (typeof v !== "string") return undefined;
  const s = v.replace(/\s+/g, " ").trim();
  return isBlank(s) ? undefined : fix(s);
}

/** Tekst, ale bez odpowiedzi „brak” / „nie” (np. garaż: brak, dozór: nie). */
function textPresent(v: unknown): string | undefined {
  const s = text(v);
  if (!s) return undefined;
  const l = s.toLowerCase();
  return l === "brak" || l === "nie" ? undefined : s;
}

function list(v: unknown): string[] {
  const arr = Array.isArray(v) ? v : typeof v === "string" ? [v] : [];
  const out: string[] = [];
  for (const item of arr) {
    const s = text(item);
    if (s && !out.some((x) => x.toLowerCase() === s.toLowerCase())) out.push(s);
  }
  return out;
}

function listText(v: unknown): string | undefined {
  const l = list(v);
  return l.length ? l.join(", ") : undefined;
}

/** Liczba z formatu VIRGO („2,6000”, „550,00”, „878,9500”); 0 i ujemne = brak. */
function num(v: unknown): number | undefined {
  if (typeof v === "number") return Number.isFinite(v) && v > 0 ? v : undefined;
  if (typeof v !== "string") return undefined;
  const s = v.trim().replace(/\s+/g, "").replace(",", ".");
  if (!s) return undefined;
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function bool(v: unknown): boolean {
  if (v === true) return true;
  return typeof v === "string" && /^(true|tak|1)$/i.test(v.trim());
}

function url(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const s = v.trim().replace(/&amp;/g, "&");
  return /^https?:\/\/\S+$/i.test(s) ? s : undefined;
}

/** „2026-11-02 00:00:00” → „02.11.2026”. */
function date(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const m = v.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : undefined;
}

const FEATURE_FLAGS: [string, string][] = [
  ["DrzwiAntywlamaniowe", "Drzwi antywłamaniowe"],
  ["RoletyAntywlamaniowe", "Rolety antywłamaniowe"],
  ["Alarm", "Alarm"],
  ["Internet", "Internet"],
  ["Niepelnosprawni", "Przystosowane dla osób z niepełnosprawnościami"],
  ["KomorkaLokatorska", "Komórka lokatorska"],
  ["PlacZabaw", "Plac zabaw"],
  ["Ogrodzenie", "Teren ogrodzony"],
];

function capitalize(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

function pickFeatures(raw: Raw): string[] | undefined {
  const out: string[] = [];
  const push = (label: string) => {
    const l = capitalize(label);
    if (!out.some((x) => x.toLowerCase() === l.toLowerCase())) out.push(l);
  };
  for (const [key, label] of FEATURE_FLAGS) if (bool(raw[key])) push(label);
  for (const opt of list(raw.OpcjeDodatkowe)) push(opt);
  for (const item of list(raw.WyposazeniePrzedpokoi)) push(item);
  const security = textPresent(raw.DozorBudynkuLista);
  if (security) push(security);
  return out.length ? out : undefined;
}

export function pickOfferDetails(raw: Raw | null | undefined): OfferDetails | undefined {
  if (!raw || typeof raw !== "object") return undefined;

  // Termin wydania: konkretna data wygrywa; „tak jak w opisie” / „wolne od” bez daty nic nie mówi.
  const handoverText = text(raw.TerminWydaniaLista);
  const handover =
    date(raw.TerminWydaniaData) ??
    (handoverText && !/opisie|^wolne od$/i.test(handoverText) ? handoverText : undefined);

  const rentSummer = num(raw.CzynszLetni);
  const rentWinterRaw = num(raw.CzynszZimowy);

  const details: OfferDetails = {
    pricePerM2: num(raw.CenaM2),
    rentSummer,
    rentWinter:
      rentWinterRaw && rentSummer && Math.round(rentWinterRaw) !== Math.round(rentSummer)
        ? rentWinterRaw
        : rentSummer
          ? undefined
          : rentWinterRaw,
    rentIncludes: list(raw.DodatkoweOplatyWCzynszu),
    meteredFees: list(raw.DodatkoweOplatyWgLicznikow),
    deposit: num(raw.Kaucja),
    depositType: text(raw.TypKaucji),
    minLeaseMonths: num(raw.MinOkresNajmu),
    handover,

    buildingType: text(raw.RodzajBudynku) ?? text(raw.RodzajDomu),
    insulation: listText(raw.Docieplenie),
    roof: text(raw.PokrycieDachu),
    facade: textPresent(raw.TypElewacji),
    occupancyPermit: text(raw.PozwolenieNaUzytkowanie),
    elevators: num(raw.IloscWind),
    legalStatus: text(raw.StanPrawnyLokalLista) ?? text(raw.StanPrawny) ?? text(raw.StanPrawnyDom),
    landLegalStatus: text(raw.StanPrawnyGruntu),
    energyEP: num(raw.WspolczynnikEP),

    layout: text(raw.Rozklad),
    exposure: text(raw.UsytuowanieLista),
    ceilingHeight: num(raw.WysokoscPomieszczen),
    windows: text(raw.Okna),
    installations: text(raw.Instalacje),
    furnishing: text(raw.UmeblowanieLista),
    bathroom: listText(raw.WannaLazienki),
    balconies: num(raw.IloscBalkonow),
    terraces: num(raw.IloscTarasow),
    balconyArea: num(raw.PowierzchniaTarasBalkon),
    basementArea: num(raw.Piwnica_m2),
    basement: textPresent(raw.Podpiwniczenie),
    gardenArea: num(raw.PowierzchniaOgrodek),
    parking: textPresent(raw.GarazMieszkanie) ?? textPresent(raw.Garaz),

    gas: text(raw.Gaz),
    water: text(raw.Woda),
    electricity: text(raw.Prad),
    sewage: text(raw.Kanalizacja),

    plotPurpose: listText(raw.PrzeznaczenieDzialkiSet),
    plotDimensions: text(raw.WymiaryDzialki),
    plotFront: num(raw.SzerokoscFrontuDzialki),
    plotShape: text(raw.KsztaltDzialki),
    plotTerrain: text(raw.UksztaltowanieDzialki),
    plotFence: text(raw.OgrodzenieDzialki),
    plotDevelopment: text(raw.ZagospodarowanieDzialki),
    plotBuildings: text(raw.ZabudowaDzialki),
    access: text(raw.Dojazd),
    mpzp: bool(raw.MPZP) || undefined,
    mpzpUrl: url(raw.MPZPInformacja),
    buildingConditions: text(raw.WarunkiZabudowy),

    location: text(raw.Polozenie),
    surroundings: text(raw.Otoczenie),
    view: text(raw.Widok),
    noise: text(raw.Glosnosc),
    transport: listText(raw.Komunikacja),
    distanceShop: num(raw.OdlegloscSklep),
    distanceSchool: num(raw.OdlegloscSzkola),
    distanceKindergarten: num(raw.OdlegloscPrzedszkole),
    distanceStop: num(raw.OdlegloscKomunikacja),
    distanceCenter: num(raw.OdlegloscOdCentrum),

    features: pickFeatures(raw),
  };

  if (!details.rentIncludes?.length) delete details.rentIncludes;
  if (!details.meteredFees?.length) delete details.meteredFees;
  for (const k of Object.keys(details) as (keyof OfferDetails)[]) {
    if (details[k] === undefined) delete details[k];
  }
  return Object.keys(details).length ? details : undefined;
}
