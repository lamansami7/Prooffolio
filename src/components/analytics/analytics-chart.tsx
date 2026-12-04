import type { AnalyticsSummary } from "@/lib/types";
import { formatDate } from "@/lib/utils";

/**
 * Daily views chart.
 *
 * Rendered on the server with plain elements: no chart library, no client
 * JavaScript, and the same numbers are available to assistive technology as a
 * real table.
 */
export function AnalyticsChart({
  daily,
  title = "Daily views",
  description = "Portfolio and project page views per day, in UTC.",
}: {
  daily: AnalyticsSummary["daily"];
  title?: string;
  description?: string;
}) {
  const max = Math.max(1, ...daily.map((day) => day.portfolio + day.project));
  const total = daily.reduce((sum, day) => sum + day.portfolio + day.project, 0);
  const labelEvery = daily.length > 60 ? 15 : daily.length > 14 ? 5 : 1;
  const first = daily[0]?.date;
  const last = daily[daily.length - 1]?.date;

  return (
    <section className="border-border bg-surface shadow-card rounded-xl border p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-fg text-base font-semibold">{title}</h2>
          <p className="text-fg-muted text-xs">{description}</p>
        </div>
        <ul className="text-fg-muted flex items-center gap-3 text-[11px]">
          <li className="inline-flex items-center gap-1.5">
            <span className="bg-accent size-2 rounded-sm" aria-hidden="true" />
            Portfolio
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="bg-violet size-2 rounded-sm" aria-hidden="true" />
            Projects
          </li>
        </ul>
      </div>

      <div
        className="mt-5 flex h-40 items-end gap-[2px] sm:gap-[3px]"
        role="img"
        aria-label={`Stacked bar chart of daily views from ${formatDate(first)} to ${formatDate(last)}. ${total} total views in this range.`}
      >
        {daily.map((day) => {
          const portfolioHeight = (day.portfolio / max) * 100;
          const projectHeight = (day.project / max) * 100;
          return (
            <div
              key={day.date}
              className="flex h-full min-w-0 flex-1 flex-col justify-end"
              title={`${formatDate(day.date)} — ${day.portfolio} portfolio, ${day.project} project views`}
            >
              <div
                className="bg-violet/80 w-full rounded-t-[2px]"
                style={{ height: day.project === 0 ? "0%" : `${Math.max(projectHeight, 2)}%` }}
              />
              <div
                className="bg-accent/85 w-full"
                style={{ height: day.portfolio === 0 ? "0%" : `${Math.max(portfolioHeight, 2)}%` }}
              />
              {day.portfolio + day.project === 0 ? (
                <div className="bg-border-strong h-px w-full" aria-hidden="true" />
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="text-fg-subtle mt-2 flex items-center justify-between gap-2 text-[10px]">
        <span>{formatDate(first)}</span>
        {daily.length > 1 ? (
          <span className="hidden sm:inline">
            {formatDate(daily[Math.floor(daily.length / 2)]?.date)}
          </span>
        ) : null}
        <span>{formatDate(last)}</span>
      </div>

      {total === 0 ? (
        <p className="border-border text-fg-subtle mt-3 rounded-md border border-dashed px-3 py-2 text-xs">
          No views recorded in this range. The chart stays empty until real visitors arrive —
          nothing is simulated.
        </p>
      ) : null}

      <table className="sr-only">
        <caption>Daily views for the selected range. Approximate labels only.</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Portfolio views</th>
            <th scope="col">Project views</th>
          </tr>
        </thead>
        <tbody>
          {daily.map((day) => (
            <tr key={day.date}>
              <th scope="row">{day.date}</th>
              <td>{day.portfolio}</td>
              <td>{day.project}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {labelEvery > 1 ? (
        <p className="text-fg-subtle mt-2 text-[10px]">
          Each bar is one day. Axis labels show the start, midpoint and end of the range.
        </p>
      ) : null}
    </section>
  );
}
