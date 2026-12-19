import { render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import Bookmark from "./Bookmark";

// jsdom has no ResizeObserver (the card watches its list for the edge fades)
// and no network (self-hosted links check their status).
beforeAll(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
});

const links = [
  { name: "github", url: "https://github.com" },
  { name: "home lab", url: "http://192.168.1.20:8080" },
];

describe("Bookmark card", () => {
  it("shows one-line rows by default, with the site in the tooltip", () => {
    const { container } = render(<Bookmark title="Dev" content={links} />);
    expect(container.querySelector(".bookmark-widget")?.getAttribute("data-display")).toBe("list");
    const github = screen.getByRole("link", { name: /github/ });
    expect(github.className).toBe("bookmark-link");
    expect(github.getAttribute("title")).toBe("github · github.com");
    // No second line: the domain isn't on the card.
    expect(container.querySelector(".bookmark-host")).toBeNull();
  });

  it("shows app-style tiles in the icons display, self-hosted ones with a status dot", () => {
    const { container } = render(<Bookmark title="Dev" content={links} display="icons" />);
    expect(container.querySelector(".bookmark-widget")?.getAttribute("data-display")).toBe("icons");
    expect(screen.getAllByRole("link").every((link) => link.className === "bookmark-tile")).toBe(true);
    expect(container.querySelectorAll(".bookmark-tile-icon")).toHaveLength(2);
    expect(container.querySelector(".bookmark-tile-badged .bookmark-tile-status")).not.toBeNull();
  });
});
