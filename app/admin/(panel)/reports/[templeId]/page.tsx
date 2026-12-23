import Link from "next/link";
import { notFound } from "next/navigation";
import { templeDetail, type QuestionStats } from "@/lib/reports";
import { reportQuerySchema } from "@/lib/validation";
import { TYPE_LABELS } from "@/lib/answer-rules";
import { DateFilter, rangeQuery } from "../DateFilter";

type Props = { params: Promise<{ templeId: string }>; searchParams: Promise<{ from?: string; to?: string }> };

const SMILEY_LABELS = ["😞 Very bad", "🙁 Bad", "😐 Okay", "🙂 Good", "😄 Very good"];
const STAR_LABELS = ["★", "★★", "★★★", "★★★★", "★★★★★"];

function Bars({ labels, counts, total }: { labels: string[]; counts: number[]; total: number }) {
  return (
    <table className="w-full text-left">
      <tbody>
        {labels.map((label, i) => {
          const pct = total > 0 ? Math.round((counts[i] / total) * 1000) / 10 : 0;
          return (
            <tr key={i} className="border-t border-ink/10">
              <th scope="row" className="w-2/5 py-2 pr-3 font-normal">{label}</th>
              <td className="py-2">
                <div className="h-4 rounded bg-turmeric-light" aria-hidden="true">
                  <div className="h-4 rounded bg-kumkum" style={{ width: `${pct}%` }} />
                </div>
              </td>
              <td className="w-28 py-2 pl-3 text-right tabular-nums">
                {counts[i]} ({pct}%)
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function QuestionCard({ q, n }: { q: QuestionStats; n: number }) {
  // For "choose many" questions percentages are of visitors who answered, so they can add up to more than 100%.
  const body =
    q.type === "SINGLE" || q.type === "MULTI" ? (
      <Bars labels={q.optionsEn} counts={q.optionCounts} total={q.answered} />
    ) : q.type === "STARS" || q.type === "SMILEYS" ? (
      <>
        <p className="mb-2 text-lg font-bold">Average: {q.average === null ? "—" : `${q.average.toFixed(1)} / 5`}</p>
        <Bars labels={q.type === "STARS" ? STAR_LABELS : SMILEY_LABELS} counts={q.ratingCounts} total={q.answered} />
      </>
    ) : (
      <p>See the comments below.</p>
    );
  return (
    <section className="rounded-2xl border-2 border-turmeric bg-white p-4" aria-labelledby={`q-${q.id}`}>
      <h3 id={`q-${q.id}`} className="font-bold">
        {n}. {q.textEn}
      </h3>
      <p lang="te" className="mb-1 text-ink/80">{q.textTe}</p>
      <p className="mb-3 text-sm text-ink/80">
        {TYPE_LABELS[q.type]} · {q.required ? "required" : "optional"} · {q.answered} answered · {q.skipped} skipped
        {q.type === "MULTI" ? " · visitors could choose more than one" : ""}
      </p>
      {body}
    </section>
  );
}

export default async function TempleReportPage({ params, searchParams }: Props) {
  const { templeId } = await params;
  const sp = await searchParams;
  const q = reportQuerySchema.safeParse({ from: sp.from || undefined, to: sp.to || undefined });
  const range = q.success ? q.data : {};
  const detail = await templeDetail(templeId, range);
  if (!detail) notFound();
  const { temple, summary, questions, comments, commentsTotal } = detail;
  const rq = rangeQuery(range);

  return (
    <>
      <p className="mb-2">
        <Link href={`/admin/reports${rq ? `?${rq.slice(1)}` : ""}`} className="text-kumkum underline">← All temples</Link>
      </p>
      <h1 className="text-2xl font-bold text-kumkum">{temple.nameEn} — feedback</h1>
      <p lang="te" className="mb-4 text-lg">{temple.nameTe}</p>
      <DateFilter from={range.from} to={range.to} valid={q.success} csvHref={`/api/admin/reports/${temple.id}?x=1${rq}`} csvLabel="Export all responses (CSV)" />

      {summary ? (
        <dl className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            ["Scans", summary.scans],
            ["Videos finished", summary.videosFinished],
            ["Responses", summary.responses],
            ["Comments", summary.comments],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl border-2 border-turmeric bg-white p-3">
              <dt className="text-sm">{label}</dt>
              <dd className="text-2xl font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      <h2 className="mb-3 text-xl font-bold text-kumkum">Answers by question</h2>
      {questions.length === 0 ? <p>This temple has no questions.</p> : null}
      <div className="mb-8 grid gap-4 lg:grid-cols-2">
        {questions.map((qs, i) => (
          <QuestionCard key={qs.id} q={qs} n={i + 1} />
        ))}
      </div>

      <h2 className="mb-1 text-xl font-bold text-kumkum">Comments and voice notes ({commentsTotal})</h2>
      {commentsTotal > comments.length ? <p className="mb-2 text-sm">Showing the latest {comments.length}. Export the CSV to see every written comment.</p> : null}
      {comments.length === 0 ? <p>No comments yet.</p> : null}
      <ul className="space-y-3">
        {comments.map((c, i) => (
          <li key={i} className="rounded-xl border border-ink/20 bg-white p-3">
            <p className="mb-1 text-sm text-ink/70">
              {c.answeredAt.toISOString().replace("T", " ").slice(0, 16)} UTC · {c.language === "te" ? "Telugu" : "English"}
            </p>
            {c.text ? <p className="whitespace-pre-wrap break-words">{c.text}</p> : null}
            {c.voiceNoteId ? <audio controls preload="none" src={`/api/admin/voice/${c.voiceNoteId}`} className="mt-2 w-full" aria-label="Voice note" /> : null}
          </li>
        ))}
      </ul>
    </>
  );
}
