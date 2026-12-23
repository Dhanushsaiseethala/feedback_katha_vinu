/**
 * Checks that every seed temple's YouTube video exists and allows embedding.
 * Needs internet access. Run: npm run check:videos
 */
import { TEMPLES } from "../prisma/data/temples";
import { checkEmbeddable } from "../lib/youtube";

async function main() {
  let failed = 0;
  for (const t of TEMPLES) {
    const r = await checkEmbeddable(t.videoId);
    if (!r.embeddable) failed++;
    console.log(`${r.embeddable ? "OK  " : "FAIL"} ${t.slug.padEnd(18)} ${t.videoId}  ${r.title ?? r.message}`);
  }
  if (failed) {
    console.log(`\n${failed} video(s) cannot be embedded. Visitors will see a "Watch on YouTube" link for those temples.`);
    process.exit(1);
  }
}

main();
