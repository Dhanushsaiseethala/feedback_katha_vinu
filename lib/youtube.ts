/** YouTube helpers shared by the admin panel, the API and the tests. */

const ID_RE = /^[A-Za-z0-9_-]{11}$/;

export function isVideoId(value: string): boolean {
  return ID_RE.test(value);
}

/**
 * Extract the 11-character video ID from any common YouTube link, or a bare ID.
 * Supports youtube.com/watch?v=, youtu.be/, /embed/, /shorts/, /live/, /v/,
 * m.youtube.com, music.youtube.com and youtube-nocookie.com. Returns null if none found.
 */
export function parseYouTubeId(input: string): string | null {
  const raw = (input || "").trim();
  if (!raw) return null;
  if (isVideoId(raw)) return raw;

  let url: URL;
  try {
    url = new URL(/^[a-z]+:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const parts = url.pathname.split("/").filter(Boolean);

  if (host === "youtu.be") {
    return parts[0] && isVideoId(parts[0]) ? parts[0] : null;
  }
  const ytHosts = ["youtube.com", "m.youtube.com", "music.youtube.com", "youtube-nocookie.com"];
  if (!ytHosts.includes(host)) return null;

  const v = url.searchParams.get("v");
  if (v && isVideoId(v)) return v;
  if (parts.length >= 2 && ["embed", "shorts", "live", "v", "e"].includes(parts[0]) && isVideoId(parts[1])) {
    return parts[1];
  }
  return null;
}

export function watchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
}

export interface EmbedCheck {
  videoId: string;
  embeddable: boolean;
  title?: string;
  author?: string;
  message: string;
}

/**
 * Ask YouTube's public oEmbed endpoint whether the video exists and may be embedded.
 * 200 = embeddable; 401/403 = embedding disabled by the owner; 404/400 = removed or private.
 */
export async function checkEmbeddable(videoId: string, fetchImpl: typeof fetch = fetch): Promise<EmbedCheck> {
  const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl(videoId))}`;
  try {
    const res = await fetchImpl(url, { signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { title?: string; author_name?: string };
      return { videoId, embeddable: true, title: data.title, author: data.author_name, message: "Video found and can be embedded." };
    }
    if (res.status === 401 || res.status === 403) {
      return { videoId, embeddable: false, message: "The owner has disabled embedding for this video. Visitors will only see a 'Watch on YouTube' link." };
    }
    if (res.status === 404 || res.status === 400) {
      return { videoId, embeddable: false, message: "Video not found. It may be private, removed, or the link is wrong." };
    }
    return { videoId, embeddable: false, message: `YouTube answered with status ${res.status}. Please try again later.` };
  } catch {
    return { videoId, embeddable: false, message: "Could not reach YouTube to check this video. Please try again." };
  }
}
