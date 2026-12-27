import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import RadioPlayer from "@/components/live/RadioPlayer";

const STATION = "https://radio.example.org/listen/ecclesia/radio.mp3";
const NOW_PLAYING = "https://radio.example.org/api/nowplaying_static/ecclesia.json";

const reply = (body: unknown, ok = true) =>
  Promise.resolve({ ok, json: () => Promise.resolve(body) } as Response);

describe("RadioPlayer now playing", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    fetchMock = vi.fn(() => reply({ now_playing: { song: { artist: "Choir", title: "Holy" } } }));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("shows the current song from AzuraCast", async () => {
    render(<RadioPlayer src={STATION} />);
    await act(async () => {});
    expect(fetchMock).toHaveBeenCalledWith(NOW_PLAYING);
    expect(screen.getByText("Choir – Holy")).toBeInTheDocument();
  });

  it("updates on the next poll and stops polling once unmounted", async () => {
    const { unmount } = render(<RadioPlayer src={STATION} />);
    await act(async () => {});
    fetchMock.mockImplementation(() =>
      reply({ live: { is_live: true, streamer_name: "Pastor Ade" } })
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    expect(screen.getByText("Pastor Ade (live)")).toBeInTheDocument();

    unmount();
    const calls = fetchMock.mock.calls.length;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetchMock.mock.calls.length).toBe(calls);
  });

  it("keeps the last line through a network error", async () => {
    render(<RadioPlayer src={STATION} />);
    await act(async () => {});
    fetchMock.mockImplementation(() => Promise.reject(new TypeError("offline")));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    expect(screen.getByText("Choir – Holy")).toBeInTheDocument();
  });

  it("clears the line when the station has nothing to report", async () => {
    render(<RadioPlayer src={STATION} />);
    await act(async () => {});
    fetchMock.mockImplementation(() => reply(null, false));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    expect(screen.queryByText("Now playing")).not.toBeInTheDocument();
  });

  it("doesn't ask anything of a stream that isn't AzuraCast", async () => {
    render(<RadioPlayer src="https://stream.example.org/live.mp3" />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByText("Now playing")).not.toBeInTheDocument();
  });
});
