import { guardAdmin, jsonError, jsonOk, readJson } from "@/lib/http";
import { youtubeCheckSchema } from "@/lib/validation";
import { checkEmbeddable, parseYouTubeId } from "@/lib/youtube";

/** Body: { url }. Extracts the video ID and tests that YouTube allows embedding. */
export async function POST(req: Request) {
  const g = await guardAdmin(req);
  if ("response" in g) return g.response;
  const parsed = await readJson(req, youtubeCheckSchema, 2_000);
  if ("response" in parsed) return parsed.response;
  const id = parseYouTubeId(parsed.data.url);
  if (!id) return jsonError(400, "Not a valid YouTube link or video ID", { youtube: "Not a valid YouTube link or video ID" });
  return jsonOk(await checkEmbeddable(id));
}
