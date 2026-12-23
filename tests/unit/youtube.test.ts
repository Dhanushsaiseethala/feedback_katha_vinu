import { describe, expect, it } from "vitest";
import { checkEmbeddable, parseYouTubeId } from "@/lib/youtube";

describe("parseYouTubeId", () => {
  const id = "YBBHTuZddiE";
  it.each([
    id,
    `https://www.youtube.com/watch?v=${id}`,
    `https://youtube.com/watch?v=${id}&t=30s`,
    `https://m.youtube.com/watch?feature=share&v=${id}`,
    `https://youtu.be/${id}`,
    `https://youtu.be/${id}?si=abc`,
    `youtu.be/${id}`,
    `https://www.youtube.com/embed/${id}?rel=0`,
    `https://www.youtube-nocookie.com/embed/${id}`,
    `https://www.youtube.com/shorts/${id}`,
    `https://www.youtube.com/live/${id}`,
    `https://music.youtube.com/watch?v=${id}`,
  ])("extracts the ID from %s", (input) => {
    expect(parseYouTubeId(input)).toBe(id);
  });

  it.each(["", "hello", "https://vimeo.com/123", "https://evil.com/watch?v=YBBHTuZddiE", "https://youtube.com/watch?v=short"])(
    "rejects %s",
    (input) => {
      expect(parseYouTubeId(input)).toBeNull();
    },
  );

  it("handles IDs with - and _", () => {
    expect(parseYouTubeId("https://youtu.be/DSwFI_XtslI")).toBe("DSwFI_XtslI");
    expect(parseYouTubeId("13r-P8hDG48")).toBe("13r-P8hDG48");
  });
});

describe("checkEmbeddable", () => {
  const fake = (status: number) => (async () => new Response(JSON.stringify({ title: "T" }), { status })) as unknown as typeof fetch;
  it("accepts 200", async () => expect((await checkEmbeddable("YBBHTuZddiE", fake(200))).embeddable).toBe(true));
  it("warns on 401 (embedding disabled)", async () => {
    const r = await checkEmbeddable("YBBHTuZddiE", fake(401));
    expect(r.embeddable).toBe(false);
    expect(r.message).toMatch(/disabled embedding/);
  });
  it("warns on 404 (removed)", async () => expect((await checkEmbeddable("YBBHTuZddiE", fake(404))).message).toMatch(/not found/i));
  it("warns on network failure", async () => {
    const r = await checkEmbeddable("YBBHTuZddiE", (async () => { throw new Error("x"); }) as unknown as typeof fetch);
    expect(r.embeddable).toBe(false);
  });
});
