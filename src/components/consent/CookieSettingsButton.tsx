"use client";

/**
 * Otwiera okno zgód Cookiebota (zmiana lub wycofanie zgody).
 *
 * Zastępuje pływający widget Cookiebota (#CookiebotWidget, ukryty w globals.css):
 * na mobile siedział w lewym dolnym rogu i zasłaniał cenę w dolnym pasku oferty
 * (zgłoszenie Romana z 28.11.2026). Wycofanie zgody musi być tak samo łatwe jak
 * jej udzielenie, dlatego przycisk jest w każdej stopce z linkami prawnymi.
 *
 * Gdy Cookiebot się nie wczytał (blokada reklam, błąd sieci), prowadzi na /cookies,
 * gdzie deklaracja Cookiebota ma własne linki do zmiany zgody.
 */
export function CookieSettingsButton({ className }: { className?: string }) {
  function openSettings() {
    const cb = (window as unknown as { Cookiebot?: { renew?: () => void } }).Cookiebot;
    if (typeof cb?.renew === "function") {
      cb.renew();
      return;
    }
    window.location.href = "/cookies";
  }

  return (
    <button type="button" onClick={openSettings} className={className}>
      Ustawienia cookies
    </button>
  );
}
