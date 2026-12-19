import { describe, expect, it, vi } from "vitest";
import { checkLocalService, isLoopbackHost, isMixedContent } from "./localService";

const HTTPS_PAGE = "https://start.example.com/#/bookmarks";
const HTTP_PAGE = "http://localhost:5173/";
// Plain functions: tests wrap them in vi.fn() to record calls (wrapping a mock
// would share its call history across tests).
const up = async (_url: string, _init?: RequestInit) => new Response(null);
const down = async (_url: string, _init?: RequestInit): Promise<Response> => {
  throw new TypeError("Failed to fetch");
};

describe("isLoopbackHost", () => {
  it("knows localhost, 127/8 and ::1", () => {
    for (const host of ["localhost", "LOCALHOST", "app.localhost", "127.0.0.1", "127.1.2.3", "[::1]", "::1"]) expect(isLoopbackHost(host), host).toBe(true);
  });

  it("doesn't count the local network as loopback", () => {
    for (const host of ["10.0.0.182", "192.168.1.1", "nas.local", "[fe80::1]", "example.com"]) expect(isLoopbackHost(host), host).toBe(false);
  });
});

describe("isMixedContent", () => {
  it("is http on the network from an https page", () => {
    expect(isMixedContent(new URL("http://10.0.0.182:8581/login"), HTTPS_PAGE)).toBe(true);
    expect(isMixedContent(new URL("http://nas.local"), HTTPS_PAGE)).toBe(true);
  });

  it("isn't loopback, https targets, or anything from an http page", () => {
    expect(isMixedContent(new URL("http://localhost:3000"), HTTPS_PAGE)).toBe(false);
    expect(isMixedContent(new URL("https://10.0.0.182"), HTTPS_PAGE)).toBe(false);
    expect(isMixedContent(new URL("http://10.0.0.182"), HTTP_PAGE)).toBe(false);
  });
});

describe("checkLocalService", () => {
  it("is online when anything answers, offline when nothing does (http page)", async () => {
    expect(await checkLocalService("http://10.0.0.182/admin", { pageUrl: HTTP_PAGE, fetch: up as typeof fetch })).toBe("online");
    expect(await checkLocalService("http://10.0.0.182/admin", { pageUrl: HTTP_PAGE, fetch: down as typeof fetch })).toBe("offline");
  });

  it("can't tell blocked from down on an https page without local network access", async () => {
    expect(await checkLocalService("http://10.0.0.182:8581/login", { pageUrl: HTTPS_PAGE, fetch: down as typeof fetch, addressSpace: false })).toBe("unknown");
    // A success still proves it's up.
    expect(await checkLocalService("http://10.0.0.182:8581/login", { pageUrl: HTTPS_PAGE, fetch: up as typeof fetch, addressSpace: false })).toBe("online");
  });

  it("asks for the local address space where the browser has it, and trusts a failure once permission is granted", async () => {
    const fetch = vi.fn(down);
    expect(await checkLocalService("http://10.0.0.182", { pageUrl: HTTPS_PAGE, fetch: fetch as typeof globalThis.fetch, addressSpace: true, permission: async () => "granted" })).toBe("offline");
    expect(fetch.mock.calls[0][1]).toMatchObject({ targetAddressSpace: "local", mode: "no-cors" });
    expect(await checkLocalService("http://10.0.0.182", { pageUrl: HTTPS_PAGE, fetch: fetch as typeof globalThis.fetch, addressSpace: true, permission: async () => "prompt" })).toBe("unknown");
    expect(await checkLocalService("http://10.0.0.182", { pageUrl: HTTPS_PAGE, fetch: fetch as typeof globalThis.fetch, addressSpace: true, permission: async () => "denied" })).toBe("unknown");
  });

  it("checks loopback and https services normally from an https page", async () => {
    const fetch = vi.fn(down);
    expect(await checkLocalService("http://localhost:8123", { pageUrl: HTTPS_PAGE, fetch: fetch as typeof globalThis.fetch, addressSpace: true })).toBe("offline");
    expect(await checkLocalService("https://10.0.0.182", { pageUrl: HTTPS_PAGE, fetch: fetch as typeof globalThis.fetch, addressSpace: true })).toBe("offline");
    for (const [, init] of fetch.mock.calls) expect(init).not.toHaveProperty("targetAddressSpace");
  });

  it("gives up after the timeout", async () => {
    const hang = vi.fn((_url: string, init?: RequestInit) => new Promise<Response>((_, reject) => init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")))));
    expect(await checkLocalService("http://10.0.0.182", { pageUrl: HTTP_PAGE, fetch: hang as typeof fetch, timeoutMs: 10 })).toBe("offline");
  });

  it("is unknown for an address it can't read", async () => {
    expect(await checkLocalService("", { pageUrl: HTTP_PAGE, fetch: up as typeof fetch })).toBe("unknown");
  });
});
