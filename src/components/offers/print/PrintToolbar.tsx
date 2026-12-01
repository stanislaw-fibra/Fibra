"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

/** Czeka na zdjęcia i fonty (max 8 s), żeby okno drukowania nie złapało pustych ramek. */
function whenReady(): Promise<void> {
  const pending = Array.from(document.images).filter((img) => !img.complete);
  const images = Promise.all(
    pending.map(
      (img) =>
        new Promise<void>((resolve) => {
          img.addEventListener("load", () => resolve(), { once: true });
          img.addEventListener("error", () => resolve(), { once: true });
        }),
    ),
  );
  const fonts = document.fonts?.ready ?? Promise.resolve();
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, 8000));
  return Promise.race([Promise.all([images, fonts]).then(() => undefined), timeout]);
}

/**
 * Pasek nad podglądem karty (tylko na ekranie). Link „Drukuj ofertę” ze strony oferty
 * dodaje `?drukuj` - wtedy okno drukowania otwiera się samo, gdy zdjęcia są gotowe.
 * Parametr zdejmujemy z adresu, żeby odświeżenie albo udostępniony link go nie powtarzały.
 */
export function PrintToolbar({ offerHref }: { offerHref: string }) {
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    const params = new URLSearchParams(window.location.search);
    if (!params.has("drukuj")) return;
    started.current = true;
    params.delete("drukuj");
    const qs = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
    void whenReady().then(() => window.print());
  }, []);

  return (
    <div className="print:hidden sticky top-0 z-10 bg-ink-100/95">
      <div className="mx-auto flex max-w-[210mm] items-center justify-between gap-4 px-4 py-3 md:px-0">
        <Link
          href={offerHref}
          className="inline-flex items-center gap-2 rounded-full px-1 py-2 text-[14px] text-ink-700 hover:text-brand-600 focus-visible:outline-2 focus-visible:outline-brand-500 transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
            <path d="M11 7H3M7 11 3 7l4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Wróć do oferty
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-full bg-ink-950 px-6 py-3 text-[14px] font-medium text-white hover:bg-brand-500 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 transition-[background-color,transform] touch-manipulation"
        >
          Drukuj lub zapisz PDF
        </button>
      </div>
    </div>
  );
}
