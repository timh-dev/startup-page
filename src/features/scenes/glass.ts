// The Glass theme: frosted cards over whatever is behind the browser window.
//
// A page can only be see-through where the browser allows it: Zen (a
// Firefox-based browser) does with its Transparent Zen mod, or the
// browser.tabs.allow_transparent_browser setting. Chrome, Safari, Edge and
// Arc always paint a solid page, so there Glass uses a soft backdrop
// instead, painted from the palette, for the frosted cards to sit on.
//
// No browser tells a page whether it's actually see-through, so the choice
// can be changed by hand (Settings → Appearance), and the setup guide
// explains what to switch on.

export const GLASS_SCENE = "glass";

/** "clear": the page paints nothing behind the cards. "soft": a gentle backdrop from the palette. */
export type GlassBackdrop = "clear" | "soft";

/** The browser setting that lets pages be see-through in Zen (and other Firefox-based browsers). */
export const TRANSPARENCY_PREF = "browser.tabs.allow_transparent_browser";

/** Firefox-based browsers, Zen among them (its user agent is Firefox's): the only ones that can let a page be see-through. */
export function canShowThrough(userAgent: string = typeof navigator === "undefined" ? "" : navigator.userAgent): boolean {
  return /\bFirefox\//.test(userAgent);
}

type Ui = { scene?: unknown; glassBackdrop?: unknown } | null | undefined;

/** The backdrop to paint: null outside Glass; otherwise the person's choice, or what this browser can do. */
export function glassBackdrop(ui: Ui, userAgent?: string): GlassBackdrop | null {
  if (ui?.scene !== GLASS_SCENE) return null;
  if (ui.glassBackdrop === "clear" || ui.glassBackdrop === "soft") return ui.glassBackdrop;
  return canShowThrough(userAgent) ? "clear" : "soft";
}

/** Mac key labels in the setup steps; everyone else gets the menu names. */
export function isMac(userAgent: string = typeof navigator === "undefined" ? "" : navigator.userAgent): boolean {
  return /Mac/.test(userAgent);
}

// The dashboard's one-time hint opens Settings at the setup guide: it leaves
// a note here, and the guide scrolls itself into view when it mounts.
let guideRequested = false;
export function requestGlassGuide() {
  guideRequested = true;
}
export function takeGlassGuideRequest(): boolean {
  const requested = guideRequested;
  guideRequested = false;
  return requested;
}

/**
 * Marks <html> for the Glass look (see :root[data-backdrop] and
 * :root[data-cards] in index.css), or clears it. index.html does the same
 * before first paint, so the page never flashes its solid colour.
 */
export function applyGlassToDocument(backdrop: GlassBackdrop | null, root: HTMLElement = document.documentElement) {
  if (backdrop) {
    root.dataset.backdrop = backdrop;
    root.dataset.cards = "frosted";
  } else {
    delete root.dataset.backdrop;
    delete root.dataset.cards;
  }
}
