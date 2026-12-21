import { describe, expect, it } from "vitest";
import { normalizeStreamUrl, nowPlayingLine, nowPlayingUrl } from "@/lib/streams";

describe("normalizeStreamUrl", () => {
  it("keeps a plain https URL and trims it", () => {
    expect(normalizeStreamUrl("  https://tv.example.org/ecclesia-tv.m3u8 ")).toBe(
      "https://tv.example.org/ecclesia-tv.m3u8"
    );
  });

  it.each([
    ["plaintext http", "http://tv.example.org/a.m3u8"],
    ["javascript:", "javascript:alert(1)"],
    ["a relative path", "/stream.m3u8"],
    ["text with spaces", "https://tv.example.org/a b"],
    ["empty", ""],
    ["whitespace only", "   "],
  ])("rejects %s", (_label, value) => {
    expect(normalizeStreamUrl(value)).toBe("");
  });

  it("treats null and undefined as no stream", () => {
    expect(normalizeStreamUrl(null)).toBe("");
    expect(normalizeStreamUrl(undefined)).toBe("");
  });
});

describe("nowPlayingUrl", () => {
  it("derives AzuraCast's static now-playing file from a listen URL", () => {
    expect(
      nowPlayingUrl("https://radio.theecclesiaembassy.org/listen/ecclesia_radio/radio.mp3")
    ).toBe("https://radio.theecclesiaembassy.org/api/nowplaying_static/ecclesia_radio.json");
  });

  it.each([
    ["a non-AzuraCast stream", "https://stream.example.org/live.mp3"],
    ["plaintext http", "http://radio.example.org/listen/a/radio.mp3"],
    ["a station name with a path trick", "https://radio.example.org/listen/../radio.mp3"],
    ["empty", ""],
  ])("returns nothing for %s", (_label, value) => {
    expect(nowPlayingUrl(value)).toBe("");
  });
});

describe("nowPlayingLine", () => {
  const song = (fields: Record<string, unknown>) => ({ now_playing: { song: fields } });

  it("shows artist and title", () => {
    expect(nowPlayingLine(song({ artist: "Ecclesia Choir", title: "Holy" }))).toBe(
      "Ecclesia Choir – Holy"
    );
  });

  it("shows the title alone when there is no artist", () => {
    expect(nowPlayingLine(song({ artist: " ", title: "Morning Prayer" }))).toBe("Morning Prayer");
  });

  it("falls back to the raw text", () => {
    expect(nowPlayingLine(song({ text: "Station ID" }))).toBe("Station ID");
  });

  it("names the presenter while someone is live, over the song", () => {
    expect(
      nowPlayingLine({
        live: { is_live: true, streamer_name: "Pastor Ade" },
        now_playing: { song: { title: "Holy" } },
      })
    ).toBe("Pastor Ade (live)");
  });

  it("ignores a live flag with no presenter name", () => {
    expect(
      nowPlayingLine({ live: { is_live: true, streamer_name: "" }, now_playing: { song: { title: "Holy" } } })
    ).toBe("Holy");
  });

  it.each([
    ["null", null],
    ["an empty object", {}],
    ["no song", { now_playing: null }],
    ["an empty song", song({})],
  ])("shows nothing for %s", (_label, value) => {
    expect(nowPlayingLine(value as Parameters<typeof nowPlayingLine>[0])).toBe("");
  });
});
