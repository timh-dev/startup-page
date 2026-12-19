import React from "react";
import { HiArrowUpRight, HiPlus } from "react-icons/hi2";

import { checkLocalService, localNetworkPermission, type ServiceState } from "@/features/bookmarks/lib/localService";

function getParsableUrl(url: string | null | undefined) {
  if (typeof url !== "string") {
    return "";
  }

  const trimmed = url.trim();
  if (!trimmed) {
    return "";
  }

  return /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
}

export function getHostname(url: string | null | undefined) {
  try {
    return new URL(getParsableUrl(url)).hostname.replace(/^www\./, "");
  } catch (_error) {
    return "";
  }
}

export function faviconUrl(url: string, size = 64) {
  const host = getHostname(url);
  return host ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=${size}` : null;
}

export function faviconSrcSet(url: string) {
  const host = getHostname(url);

  if (!host) {
    return undefined;
  }

  return [
    `${faviconUrl(url, 32)} 1x`,
    `${faviconUrl(url, 64)} 2x`,
    `${faviconUrl(url, 128)} 3x`,
  ].join(", ");
}

export function faviconFallbackLabel(name: string, url: string) {
  const source = String(name || getHostname(url) || "?").trim();
  return (source.match(/[a-z0-9]/i)?.[0] || "?").toUpperCase();
}

function isIPv4(host: string) {

  return /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/.test(

    host

  );

}

function isIPv6(host: string) {

  // URL.hostname keeps the brackets around an IPv6 literal (e.g. "[::1]"),
  // which the bare address regex below doesn't account for.
  const stripped = host.replace(/^\[|\]$/g, "");

  return /^[0-9a-f:]+$/i.test(stripped) && stripped.includes(":");

}

export function isSelfHostedUrl(url: string) {

  try {

    const parsed = new URL(getParsableUrl(url));

    const host = parsed.hostname.toLowerCase();

    return (

      isIPv4(host) ||

      isIPv6(host) ||

      host === "localhost" ||

      host.endsWith(".local")

    );

  } catch (_error) {

    return false;

  }

}

const SERVICE_DOT: Record<ServiceState | "checking", { color: string; label: string }> = {
  online: { color: "#22c55e", label: "Local service online" },
  offline: { color: "#ef4444", label: "Local service offline" },
  checking: { color: "color-mix(in oklab, var(--foreground) 22%, transparent)", label: "Checking local service…" },
  unknown: {
    color: "color-mix(in oklab, var(--foreground) 38%, transparent)",
    label:
      "Can't check from this page: browsers block http:// requests from an https page. Open the start page over http (say, run locally), or use Chrome and allow local network access.",
  },
};

/** A dot for a self-hosted bookmark: green up, red down, grey while checking or when the browser won't let the page look. */
export function LocalServiceStatus({ url, className = "size-3.5" }: { url: string; className?: string }) {
  const [state, setState] = React.useState<ServiceState | "checking">("checking");
  // Bumped to check again: back on the tab, or the local network permission answered.
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    const controller = new AbortController();
    setState("checking");
    void checkLocalService(getParsableUrl(url), { pageUrl: window.location.href, signal: controller.signal }).then((next) => {
      if (!controller.signal.aborted) setState(next);
    });
    return () => controller.abort();
  }, [url, attempt]);

  React.useEffect(() => {
    const again = () => {
      if (document.visibilityState === "visible") setAttempt((n) => n + 1);
    };
    document.addEventListener("visibilitychange", again);
    let permission: PermissionStatus | null = null;
    let gone = false;
    void localNetworkPermission().then((status) => {
      if (gone || !status) return;
      permission = status;
      permission.addEventListener("change", again);
    });
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", again);
      permission?.removeEventListener("change", again);
    };
  }, []);

  const { color, label } = SERVICE_DOT[state];
  return (
    <span
      className={`${className} inline-block shrink-0 rounded-full`}
      style={{ backgroundColor: color }}
      data-state={state}
      title={label}
      aria-label={label}
    />
  );
}

/** How a bookmark card shows its links: one-line rows, or app-style icon tiles. */
export type BookmarkDisplay = "list" | "icons";

interface BookmarkProps {
  title: string;
  content: Array<{ name: string; url: string }>;
  cardClass?: string;
  display?: BookmarkDisplay;
  onTitleClick?: () => void;
  onQuickAdd?: () => void;
}

// Google's favicon service answers unknown or icon-less sites with a generic
// 16px globe, and many sites only publish 16px icons. Either looks blurry at
// this size, so those get a lettered tile instead.
const MIN_SHARP_FAVICON_PX = 32;

/**
 * A site's icon in one of two fixed sizes, whatever the card's size: a small
 * chip for rows, or an app-style tile. Lettered when the site has no sharp
 * icon; self-hosted services show their status dot.
 */
function BookmarkFavicon({ name, url, display }: { name: string; url: string; display: BookmarkDisplay }) {
  const [state, setState] = React.useState<"loading" | "ok" | "fallback">("loading");
  const src = faviconUrl(url);
  const box = display === "icons" ? "bookmark-tile-icon" : "bookmark-favicon-chip";
  const letter = (
    <span className={`${box} bookmark-favicon-letter`} style={{ "--letter-hue": hueFor(getHostname(url) || name) } as React.CSSProperties}>
      {faviconFallbackLabel(name, url)}
    </span>
  );

  if (isSelfHostedUrl(url)) {
    if (display === "list") {
      return (
        <span className="bookmark-favicon-chip bookmark-favicon-status">
          <LocalServiceStatus url={url} className="size-2 rounded-full" />
        </span>
      );
    }
    return (
      <span className="bookmark-tile-badged">
        {letter}
        <LocalServiceStatus url={url} className="bookmark-tile-status" />
      </span>
    );
  }

  if (!src || state === "fallback") return letter;

  return (
    <span className={box}>
      <img
        src={src}
        srcSet={faviconSrcSet(url)}
        alt=""
        className="fade-in-image object-contain"
        data-loaded={state === "ok"}
        onLoad={(event) => setState(event.currentTarget.naturalWidth < MIN_SHARP_FAVICON_PX ? "fallback" : "ok")}
        onError={() => setState("fallback")}
      />
    </span>
  );
}

/** A stable hue per site, so lettered tiles are distinguishable but calm. */
function hueFor(text: string) {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) % 360;
  return hash;
}

// A bookmark folder on the dashboard. Type, icons and rows are one fixed
// size on every card: a bigger card shows more links (in more columns when
// it's wider), never bigger ones. Every link is there, scrolling inside the
// card; the edges fade when there's more above or below.
const Bookmark = ({ title, content, cardClass, display = "list", onTitleClick, onQuickAdd }: BookmarkProps) => {
  const titleContent = (
    <span className="bookmark-title eyebrow inline-flex max-w-full items-center gap-1">
      <span className="truncate">{title}</span>
      {onTitleClick && <HiArrowUpRight className="bookmark-title-arrow size-3 shrink-0" aria-hidden="true" />}
    </span>
  );

  const listRef = React.useRef<HTMLDivElement>(null);
  const [edges, setEdges] = React.useState({ top: false, bottom: false });
  const measure = React.useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const next = { top: el.scrollTop > 1, bottom: el.scrollTop + el.clientHeight < el.scrollHeight - 1 };
    setEdges((prev) => (prev.top === next.top && prev.bottom === next.bottom ? prev : next));
  }, []);
  React.useLayoutEffect(() => {
    measure();
    const el = listRef.current;
    if (!el) return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure, content.length, display]);

  return (
    <div className={cardClass || "surface-tile col-span-1 h-36 w-36 overflow-hidden rounded-[1.125rem]"}>
      <div className="bookmark-widget group/tile relative flex h-full flex-col" data-display={display}>
        {onQuickAdd ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onQuickAdd();
            }}
            className="bookmark-quick-add"
            title="Add a bookmark to this folder"
            aria-label="Add a bookmark to this folder"
          >
            <HiPlus className="size-3.5" />
          </button>
        ) : null}
        <div className="bookmark-header">
          {onTitleClick ? (
            <button type="button" onClick={onTitleClick} className="bookmark-title-button" title="Open in Bookmarks">
              {titleContent}
            </button>
          ) : (
            titleContent
          )}
        </div>

        <div
          ref={listRef}
          className="bookmark-list min-h-0 flex-1"
          data-fade-top={edges.top || undefined}
          data-fade-bottom={edges.bottom || undefined}
          onScroll={measure}
        >
          <ul className="bookmark-items">
            {content.map(({ name, url }, key) => {
              const host = getHostname(url);
              return (
                <li key={key}>
                  <a href={url} className={display === "icons" ? "bookmark-tile" : "bookmark-link"} title={host && host !== name ? `${name} · ${host}` : url}>
                    <BookmarkFavicon name={name} url={url} display={display} />
                    <span className="bookmark-name">{name}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Bookmark;
