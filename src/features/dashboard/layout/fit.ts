// How the dashboard fits the window: the saved layout on pages, the cards
// reflowed into fewer columns (still on pages), or one flowing column.

/**
 * - `pages`: the saved layout, page by page, moved between with the arrows.
 * - `reflowed`: too narrow for the saved layout (a window snapped to half the
 *   screen), so the cards reflow in reading order into as many columns as
 *   fit. Still on pages, with the arrows and the Vault and Bookmarks pages.
 * - `stacked`: a phone, or a touch screen too narrow for the layout: one
 *   flowing column with the Vault and Bookmarks below, scrolled normally.
 */
export type FitMode = "pages" | "reflowed" | "stacked";

export interface FitInput {
  /** Width for the grid in px: the window less its padding and any open side panel. */
  availW: number;
  /** Height for one page's rows in px. */
  availH: number;
  /** The window's width less its padding, ignoring the side panel. */
  fullW: number;
  /** Columns and rows in the saved layout. */
  columns: number;
  pageRows: number;
  gap: number;
  /** The largest card size (Settings), and the smallest a card may shrink to. */
  maxTile: number;
  minTile: number;
  panelOpen: boolean;
  /** A mouse or trackpad (not a touch screen). */
  canHover: boolean;
}

export interface Fit {
  mode: FitMode;
  /** Columns on screen. */
  columns: number;
  /** One cell's size in whole px. */
  tile: number;
}

/** The share of the space a page's cards fill; the rest is breathing room. */
export const FILL = 0.81;

export function fitDashboard({ availW, availH, fullW, columns, pageRows, gap, maxTile, minTile, panelOpen, canHover }: FitInput): Fit {
  const fitTile = (avail: number, count: number) => ((avail - (count - 1) * gap) / count) * FILL;
  /** The most columns, down to two, whose cards stay at least the smallest size. */
  const columnsThatFit = (avail: number) => {
    let count = columns;
    while (count > 2 && fitTile(avail, count) < minTile) count--;
    return count;
  };
  const heightFit = fitTile(availH, pageRows);
  // With the panel open the grid may shrink further before reflowing, so
  // opening an inspector doesn't rearrange the dashboard.
  if (fitTile(availW, columns) >= (panelOpen ? minTile * 0.55 : minTile)) {
    return { mode: "pages", columns, tile: Math.floor(Math.min(fitTile(availW, columns), heightFit, maxTile)) };
  }
  // Fewer than three columns fit even without the panel: a phone.
  if (columnsThatFit(fullW) < 3 || !canHover) {
    const count = Math.max(2, Math.min(columns, Math.floor((availW + gap) / (minTile + gap))));
    return { mode: "stacked", columns: count, tile: Math.floor(Math.min((availW - (count - 1) * gap) / count, maxTile)) };
  }
  const count = columnsThatFit(availW);
  return { mode: "reflowed", columns: count, tile: Math.floor(Math.min(fitTile(availW, count), heightFit, maxTile)) };
}
