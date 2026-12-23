import Link from "next/link";
import { templeReports } from "@/lib/reports";
import { reportQuerySchema } from "@/lib/validation";
import { DateFilter, rangeQuery } from "./DateFilter";

type Props = { searchParams: Promise<{ from?: string; to?: string }> };

export default async function ReportsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const q = reportQuerySchema.safeParse({ from: sp.from || undefined, to: sp.to || undefined });
  const range = q.success ? q.data : {};
  const rows = await templeReports(range);
  const totals = rows.reduce(
    (a, r) => ({
      scans: a.scans + r.scans,
      started: a.started + r.videosStarted,
      finished: a.finished + r.videosFinished,
      responses: a.responses + r.responses,
      comments: a.comments + r.comments,
    }),
    { scans: 0, started: 0, finished: 0, responses: 0, comments: 0 },
  );
  const rq = rangeQuery(range);
  const fmt = (n: number | null) => (n === null ? "—" : n.toFixed(1));

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold text-kumkum">Feedback reports</h1>
      <DateFilter from={range.from} to={range.to} valid={q.success} csvHref={`/api/admin/reports?format=csv${rq}`} csvLabel="Export summary CSV" />
      <p className="mb-3 text-sm">
        A <strong>scan</strong> is one visit to a temple page. A <strong>response</strong> is a visit that answered at least one question.
        Ratings are out of 5. Open a temple to see every question, comments and voice notes, and to export all responses. No personal data is collected.
      </p>
      <div className="overflow-x-auto rounded-2xl border-2 border-turmeric bg-white">
        <table className="w-full min-w-[860px] text-left">
          <thead className="bg-turmeric-light">
            <tr>
              <th scope="col" className="p-3">Temple</th>
              <th scope="col" className="p-3 text-right">Scans</th>
              <th scope="col" className="p-3 text-right">Videos started</th>
              <th scope="col" className="p-3 text-right">Videos finished</th>
              <th scope="col" className="p-3 text-right">Responses</th>
              <th scope="col" className="p-3 text-right">Avg stars</th>
              <th scope="col" className="p-3 text-right">Avg smileys</th>
              <th scope="col" className="p-3 text-right">Comments</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.templeId} className="border-t border-turmeric/50">
                <th scope="row" className="p-3 font-semibold">
                  <Link className="text-kumkum underline" href={`/admin/reports/${r.templeId}${rq ? `?${rq.slice(1)}` : ""}`}>{r.nameEn}</Link>
                </th>
                <td className="p-3 text-right tabular-nums">{r.scans}</td>
                <td className="p-3 text-right tabular-nums">{r.videosStarted}</td>
                <td className="p-3 text-right tabular-nums">{r.videosFinished}</td>
                <td className="p-3 text-right tabular-nums">{r.responses}</td>
                <td className="p-3 text-right tabular-nums">{fmt(r.avgStars)}</td>
                <td className="p-3 text-right tabular-nums">{fmt(r.avgSmileys)}</td>
                <td className="p-3 text-right tabular-nums">{r.comments}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-turmeric font-bold">
            <tr>
              <th scope="row" className="p-3">All temples</th>
              <td className="p-3 text-right tabular-nums">{totals.scans}</td>
              <td className="p-3 text-right tabular-nums">{totals.started}</td>
              <td className="p-3 text-right tabular-nums">{totals.finished}</td>
              <td className="p-3 text-right tabular-nums">{totals.responses}</td>
              <td className="p-3 text-right">—</td>
              <td className="p-3 text-right">—</td>
              <td className="p-3 text-right tabular-nums">{totals.comments}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  );
}
