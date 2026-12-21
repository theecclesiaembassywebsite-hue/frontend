/**
 * Ecclesia TV (HLS) and Ecclesia Radio stream URLs.
 *
 * https only: the site is served over https, so a plaintext stream would be
 * blocked as mixed content, and the CSP's `upgrade-insecure-requests` would
 * rewrite it to a scheme the stream server may not offer. The API enforces the
 * same rule; this guards the admin form and any older row. Returns "" for
 * anything unusable so callers can treat "no stream" as one case.
 */
export function normalizeStreamUrl(value: string | null | undefined): string {
  const trimmed = value?.trim() ?? "";
  return /^https:\/\/\S+$/i.test(trimmed) ? trimmed : "";
}

/**
 * AzuraCast's cached now-playing file for the station behind a radio URL of
 * the form https://radio.<domain>/listen/<station>/radio.mp3. Served with
 * `Access-Control-Allow-Origin: *` and refreshed every 10 s. Returns "" for
 * any other URL, which simply turns the now-playing line off.
 */
export function nowPlayingUrl(radioUrl: string): string {
  const match = /^(https:\/\/[^/\s]+)\/listen\/([\w-]+)\//.exec(radioUrl);
  return match ? `${match[1]}/api/nowplaying_static/${match[2]}.json` : "";
}

/** The parts of AzuraCast's now-playing JSON the player reads. */
interface AzuraCastNowPlaying {
  live?: { is_live?: boolean; streamer_name?: string | null } | null;
  now_playing?: {
    song?: { title?: string | null; artist?: string | null; text?: string | null } | null;
  } | null;
}

/**
 * One line for the radio player: the presenter while someone is broadcasting
 * live, otherwise "Artist – Title". "" when there is nothing worth showing.
 * The JSON comes from another server, so every field is treated as optional.
 */
export function nowPlayingLine(data: AzuraCastNowPlaying | null | undefined): string {
  const presenter = data?.live?.is_live ? data.live.streamer_name?.trim() : "";
  if (presenter) return `${presenter} (live)`;

  const song = data?.now_playing?.song;
  const title = song?.title?.trim();
  const artist = song?.artist?.trim();
  if (title) return artist ? `${artist} – ${title}` : title;
  return song?.text?.trim() ?? "";
}
