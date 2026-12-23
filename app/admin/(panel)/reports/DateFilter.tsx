export function DateFilter({ from, to, valid, csvHref, csvLabel }: { from?: string; to?: string; valid: boolean; csvHref: string; csvLabel: string }) {
  return (
    <form method="get" className="mb-4 flex flex-wrap items-end gap-3 rounded-2xl border-2 border-turmeric bg-white p-4">
      <div>
        <label htmlFor="from" className="mb-1 block font-semibold">From</label>
        <input id="from" name="from" type="date" defaultValue={from} className="min-h-[44px] rounded-lg border-2 border-ink/30 px-3" />
      </div>
      <div>
        <label htmlFor="to" className="mb-1 block font-semibold">To</label>
        <input id="to" name="to" type="date" defaultValue={to} className="min-h-[44px] rounded-lg border-2 border-ink/30 px-3" />
      </div>
      <button type="submit" className="btn-primary">Show</button>
      <a href={csvHref} className="btn-secondary">{csvLabel}</a>
      {!valid ? <p role="alert" className="w-full font-semibold text-kumkum">Dates must look like 2026-01-31.</p> : null}
    </form>
  );
}

export function rangeQuery(range: { from?: string; to?: string }): string {
  return `${range.from ? `&from=${range.from}` : ""}${range.to ? `&to=${range.to}` : ""}`;
}
