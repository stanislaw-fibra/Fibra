import type { Offer } from "@/lib/offers";
import {
  getOfferParamGroups,
  highlightFallbackItems,
  type OfferParamGroup,
  type OfferParamItem,
} from "@/lib/offer-detail-params";

function ParamRow({ item }: { item: OfferParamItem }) {
  return (
    <div
      className={`grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-x-5 py-1.5 ${item.inSummary ? "lg:hidden" : ""}`}
    >
      <dt className="text-[15px] leading-snug text-ink-300">{item.label}</dt>
      <dd className="text-[15.5px] leading-snug text-white break-words">
        {item.href ? (
          <a
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent-400 underline underline-offset-4 decoration-accent-400/40 hover:decoration-accent-400 transition-colors"
          >
            {item.value}
          </a>
        ) : (
          item.value
        )}
      </dd>
    </div>
  );
}

function ParamGroup({ group }: { group: OfferParamGroup }) {
  // Grupa złożona wyłącznie z wartości z paska ceny (np. sama pow. działki) znika na desktopie,
  // żeby nie zostawał nagłówek bez treści.
  const onlySummary = !group.features?.length && group.items.every((i) => i.inSummary);
  return (
    <div className={`break-inside-avoid mb-10 md:mb-12 ${onlySummary ? "lg:hidden" : ""}`}>
      <h3 className="text-[18px] font-semibold text-white">{group.title}</h3>
      {group.items.length > 0 && (
        <dl className="mt-3">
          {group.items.map((item) => (
            <ParamRow key={item.label} item={item} />
          ))}
        </dl>
      )}
      {group.features?.length ? (
        <ul className="mt-3 space-y-1.5">
          {group.features.map((f) => (
            <li key={f} className="text-[15.5px] leading-snug text-white">
              {f}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/**
 * Pełna specyfikacja oferty w grupach (cena i opłaty, lokal, budynek, media, działka, okolica,
 * wyposażenie). Te same grupy drukuje karta oferty (`/oferty/[slug]/druk`).
 */
export function OfferDetailParams({ offer }: { offer: Offer }) {
  const groups = getOfferParamGroups(offer);
  const fallback = groups.length ? [] : highlightFallbackItems(offer);
  if (!groups.length && !fallback.length) return null;

  return (
    <section
      id="parametry"
      aria-labelledby="parametry-heading"
      className="scroll-mt-24 py-16 md:py-24 bg-ink-950 text-white"
    >
      <div className="container-xl">
        <h2 id="parametry-heading" className="font-display fluid-h2 text-white">
          Parametry oferty
        </h2>
        <div className="mt-10 md:mt-12 columns-1 md:columns-2 xl:columns-3 gap-x-14">
          {groups.map((g) => (
            <ParamGroup key={g.id} group={g} />
          ))}
          {fallback.length > 0 && (
            <ParamGroup group={{ id: "wyrozniki", title: "Wyróżniki", items: [], features: fallback.map((f) => f.value) }} />
          )}
        </div>
      </div>
    </section>
  );
}
