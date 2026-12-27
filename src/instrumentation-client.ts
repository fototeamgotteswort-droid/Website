import posthog from "posthog-js";

// Reichweitenmessung mit PostHog (Server in der EU), Briefing Abschnitt 8.
//
// cookieless_mode "always": keine Cookies, kein localStorage. Dafuer muss im
// PostHog-Projekt "Cookieless tracking" eingeschaltet sein (Settings > Web
// analytics), sonst verwirft PostHog alle Ereignisse.
//
// Bewusst nicht gemessen, weil es Rueckschluesse auf Glaube oder Spenden
// zulaesst: gedrehte Glaubenskarten, Spendenfenster und IBAN.

// Projekt-Token: nur zum Senden, darf im Browser stehen
const TOKEN = "phc_vPeTHGfcN3yAzAucU9x765AUtfyiMv9mR8cmqWLS6toP";
const HOSTS = ["gottes-wort-bochum.de", "www.gottes-wort-bochum.de"];

/** Welcher Link zaehlt als welches Ereignis? */
function eventFor(link: HTMLAnchorElement) {
  const href = link.getAttribute("href") ?? "";
  if (href === "#besuch" || href === "/#besuch") return "cta_besuch_planen_click";
  if (href.startsWith("tel:")) return "phone_click";
  if (href.startsWith("mailto:")) return "email_click";
  if (link.pathname === "/api/live" && link.host === window.location.host)
    return "livestream_click";

  const host = link.hostname.toLowerCase();
  if (host === "wa.me" || host.endsWith("whatsapp.com")) return "whatsapp_click";
  if (/(^|\.)eventbrite\.[a-z.]+$/.test(host)) return "eventbrite_click";
  if (/(^|\.)instagram\.com$/.test(host)) return "instagram_click";
  if (/(^|\.)google\.[a-z.]+$/.test(host) && link.pathname.startsWith("/maps"))
    return "route_click";
  return null;
}

// Nur auf der echten Website messen, nicht lokal oder in der Vorschau
if (HOSTS.includes(window.location.hostname)) {
  // Ein Fehler in der Messung darf die Seite nie stoeren
  try {
    posthog.init(TOKEN, {
      api_host: "https://eu.i.posthog.com",
      ui_host: "https://eu.posthog.com",
      cookieless_mode: "always",
      person_profiles: "never",
      // zaehlt auch Seitenwechsel ohne Neuladen
      capture_pageview: "history_change",
      autocapture: false,
      rageclick: false,
      capture_heatmaps: false,
      capture_dead_clicks: false,
      capture_exceptions: false,
      capture_performance: false,
      disable_session_recording: true,
      disable_surveys: true,
      advanced_disable_flags: true,
      disable_external_dependency_loading: true,
    });

    document.addEventListener(
      "click",
      (event) => {
        if (!(event.target instanceof Element)) return;
        const link = event.target.closest<HTMLAnchorElement>("a[href]");
        const name = link && eventFor(link);
        if (!link || !name) return;
        const location =
          link.closest("section[id]")?.id ??
          (link.closest("header, footer, dialog, [role=dialog]")?.tagName.toLowerCase() ||
            "seite");
        // sendBeacon: kommt auch an, wenn der Klick die Seite verlaesst
        posthog.capture(name, { location }, { transport: "sendBeacon" });
      },
      { capture: true },
    );
  } catch {
    // ohne Messung weiter
  }
}
