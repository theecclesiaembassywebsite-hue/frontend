import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  blog: { getPosts: vi.fn(() => new Promise(() => {})) }, // never resolves
  events: { getEvents: vi.fn(() => new Promise(() => {})) },
}));

describe("sitemap", () => {
  it("falls back to the static routes instead of hanging when the API never responds", async () => {
    const sitemap = (await import("@/app/sitemap")).default;
    const entries = await sitemap();
    expect(entries.some((e) => e.url.endsWith("/terms"))).toBe(true);
    expect(entries.some((e) => e.url.includes("/blog/"))).toBe(false);
  }, 10_000);
});
