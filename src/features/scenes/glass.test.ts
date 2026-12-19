import { describe, expect, it } from "vitest";
import { applyGlassToDocument, canShowThrough, glassBackdrop, requestGlassGuide, takeGlassGuideRequest } from "./glass";

const ZEN = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:140.0) Gecko/20100101 Firefox/140.0";
const CHROME = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
const SAFARI = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15";

describe("canShowThrough", () => {
  it("is true only for Firefox-based browsers (Zen reports Firefox)", () => {
    expect(canShowThrough(ZEN)).toBe(true);
    expect(canShowThrough(CHROME)).toBe(false);
    expect(canShowThrough(SAFARI)).toBe(false);
  });
});

describe("glassBackdrop", () => {
  it("is off outside the Glass theme", () => {
    expect(glassBackdrop(undefined, ZEN)).toBeNull();
    expect(glassBackdrop({ scene: "ocean", glassBackdrop: "clear" }, ZEN)).toBeNull();
  });

  it("defaults to see-through in Zen and soft elsewhere", () => {
    expect(glassBackdrop({ scene: "glass" }, ZEN)).toBe("clear");
    expect(glassBackdrop({ scene: "glass" }, CHROME)).toBe("soft");
  });

  it("follows the person's choice over the guess", () => {
    expect(glassBackdrop({ scene: "glass", glassBackdrop: "soft" }, ZEN)).toBe("soft");
    expect(glassBackdrop({ scene: "glass", glassBackdrop: "clear" }, CHROME)).toBe("clear");
    expect(glassBackdrop({ scene: "glass", glassBackdrop: "bogus" }, CHROME)).toBe("soft");
  });
});

describe("applyGlassToDocument", () => {
  it("marks and clears <html>", () => {
    const root = document.createElement("html");
    applyGlassToDocument("clear", root);
    expect(root.dataset).toMatchObject({ backdrop: "clear", cards: "frosted" });
    applyGlassToDocument(null, root);
    expect(root.dataset.backdrop).toBeUndefined();
    expect(root.dataset.cards).toBeUndefined();
  });
});

describe("guide requests", () => {
  it("are taken once", () => {
    expect(takeGlassGuideRequest()).toBe(false);
    requestGlassGuide();
    expect(takeGlassGuideRequest()).toBe(true);
    expect(takeGlassGuideRequest()).toBe(false);
  });
});
