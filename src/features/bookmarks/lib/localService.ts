// Whether a self-hosted bookmark (a NAS, Pi-hole, Homebridge on the local
// network) is up, checked from the page.
//
// The catch: browsers block an https page from requesting http:// addresses
// (mixed content), and a blocked request fails exactly like a service that's
// down. So from the deployed site, a failure only means "offline" when the
// browser could have made the request at all: http:// on loopback (always
// allowed), an https:// service, or Chrome's Local Network Access with its
// permission granted. Otherwise the answer is "unknown", not a false red.

export type ServiceState = "online" | "offline" | "unknown";

const LOOPBACK_V4 = /^127(\.\d{1,3}){3}$/;

/** Loopback hosts count as secure, so even an https page may reach them over http. */
export function isLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return host === "localhost" || host.endsWith(".localhost") || LOOPBACK_V4.test(host) || host === "::1";
}

/** Whether a browser treats this request as mixed content: an https page asking for http on the network. */
export function isMixedContent(target: URL, pageUrl: string): boolean {
  let pageProtocol: string;
  try {
    pageProtocol = new URL(pageUrl).protocol;
  } catch {
    return false;
  }
  return pageProtocol === "https:" && target.protocol === "http:" && !isLoopbackHost(target.hostname);
}

let addressSpaceSupport: boolean | undefined;

/**
 * Whether fetch() takes `targetAddressSpace` (Chrome's Local Network Access,
 * 142+), which lets an https page reach http:// on the local network once
 * the person allows it. Browsers read only the init members they know, so a
 * getter that gets called means the option is understood.
 */
export function supportsLocalAddressSpace(): boolean {
  if (addressSpaceSupport !== undefined) return addressSpaceSupport;
  let read = false;
  try {
    new Request("https://example.invalid/", {
      get targetAddressSpace() {
        read = true;
        return "local";
      },
    } as RequestInit);
  } catch {
    read = false;
  }
  addressSpaceSupport = read;
  return read;
}

/** The local network permission (Chrome's name for it has changed), or null where there's none. */
export async function localNetworkPermission(): Promise<PermissionStatus | null> {
  if (typeof navigator === "undefined" || !navigator.permissions?.query) return null;
  for (const name of ["local-network", "local-network-access"]) {
    try {
      return await navigator.permissions.query({ name } as unknown as PermissionDescriptor);
    } catch {
      // Not a permission this browser knows; try the other name.
    }
  }
  return null;
}

export interface CheckOptions {
  /** The page's own address (window.location.href). */
  pageUrl: string;
  signal?: AbortSignal;
  timeoutMs?: number;
  /** For tests: stand-ins for the browser's. */
  fetch?: typeof fetch;
  addressSpace?: boolean;
  permission?: () => Promise<PermissionState | null>;
}

/** Checks one self-hosted service. `url` must be absolute. */
export async function checkLocalService(url: string, options: CheckOptions): Promise<ServiceState> {
  let target: URL;
  try {
    target = new URL(url);
  } catch {
    return "unknown";
  }
  const mixed = isMixedContent(target, options.pageUrl);
  const addressSpace = mixed && (options.addressSpace ?? supportsLocalAddressSpace());
  const controller = new AbortController();
  const abort = () => controller.abort();
  options.signal?.addEventListener("abort", abort);
  const timer = setTimeout(abort, options.timeoutMs ?? 2500);
  try {
    // No CORS needed: any answer at all (an opaque response) means it's up.
    await (options.fetch ?? fetch)(target.href, {
      method: "HEAD",
      mode: "no-cors",
      cache: "no-store",
      signal: controller.signal,
      ...(addressSpace ? { targetAddressSpace: "local" } : {}),
    } as RequestInit);
    return "online";
  } catch {
    if (!mixed) return "offline";
    // Blocked, or down? Only a granted local network permission rules out blocked.
    if (!addressSpace) return "unknown";
    const state = await (options.permission ?? (async () => (await localNetworkPermission())?.state ?? null))();
    return state === "granted" ? "offline" : "unknown";
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", abort);
  }
}
