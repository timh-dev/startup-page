import { describe, expect, it } from "vitest";
import { fitDashboard, type FitInput } from "./fit";

// The page's own numbers for a window: rem follows the window
// (clamp(14px, min(1.125vw, 1.8vh), 22px)), and the grid takes the default
// 9rem largest card, comfortable spacing, and the side padding.
function windowOf(width: number, height: number, overrides: Partial<FitInput> = {}): FitInput {
  const rem = Math.min(22, Math.max(14, Math.min(width * 0.01125, height * 0.018)));
  const maxTile = Math.round(9 * rem);
  const panel = overrides.panelOpen ? 25 * rem : 0;
  return {
    availW: width - 4 * rem - panel,
    availH: height - 5.75 * rem,
    fullW: width - 4 * rem,
    columns: 7,
    pageRows: 4,
    gap: Math.round(1.5 * rem),
    maxTile,
    minTile: Math.round(maxTile * 0.75),
    panelOpen: false,
    canHover: true,
    ...overrides,
  };
}

describe("fitDashboard", () => {
  it("keeps the saved layout on a full-width laptop window", () => {
    expect(fitDashboard(windowOf(1512, 900))).toMatchObject({ mode: "pages", columns: 7 });
  });

  it("keeps pages, with fewer columns, in a window snapped to half the screen", () => {
    for (const width of [720, 756, 960, 1280]) {
      const fit = fitDashboard(windowOf(width, 900));
      expect(fit.mode, `${width}px`).not.toBe("stacked");
      expect(fit.columns).toBeGreaterThanOrEqual(3);
      expect(fit.columns).toBeLessThanOrEqual(7);
    }
    expect(fitDashboard(windowOf(756, 900))).toMatchObject({ mode: "reflowed", columns: 5 });
  });

  it("never lets a reflowed card shrink below the smallest size", () => {
    const input = windowOf(756, 900);
    expect(fitDashboard(input).tile).toBeGreaterThanOrEqual(input.minTile);
  });

  it("stacks the pages into one scrolling column on a phone", () => {
    expect(fitDashboard(windowOf(390, 844)).mode).toBe("stacked");
  });

  it("stacks on a touch screen too narrow for the layout, which can't turn pages by hovering", () => {
    expect(fitDashboard(windowOf(820, 1180, { canHover: false })).mode).toBe("stacked");
    // Wide enough for the layout, a touch screen keeps its pages.
    expect(fitDashboard(windowOf(1366, 1024, { canHover: false })).mode).toBe("pages");
  });

  it("lets the open side panel squeeze the cards before reflowing them", () => {
    // Wide enough for 7 columns without the panel: opening it keeps the layout.
    expect(fitDashboard(windowOf(1512, 900, { panelOpen: true })).mode).toBe("pages");
  });

  it("follows the window's height: a shorter window means smaller cards, same layout", () => {
    const tall = fitDashboard(windowOf(1512, 900));
    const short = fitDashboard(windowOf(1512, 600));
    expect(short.mode).toBe("pages");
    expect(short.tile).toBeLessThan(tall.tile);
  });
});
