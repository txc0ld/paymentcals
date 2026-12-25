import { Fragment } from "react";
import { workedFigures } from "../../lib/worked-figures";

/**
 * Reference tables of real results for common inputs, below the calculator.
 * Server-rendered from the engines and active rule packs (see
 * lib/worked-figures), so the figures are in the HTML that people, crawlers
 * and answer engines receive before any script runs. Renders nothing when the
 * rules behind a table cannot be verified.
 */
export async function WorkedFigures({ id }: { id: string }) {
  const tables = await workedFigures(id);
  return tables.map((table, index) => {
    const headingId = `worked-figures-${index + 1}`;
    return (
      <section
        key={table.heading}
        aria-labelledby={headingId}
        className="mx-auto grid w-full max-w-[100rem] gap-x-12 gap-y-6 px-4 pb-16 md:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]"
      >
        <div className="grid content-start gap-4 border-t border-hairline pt-6">
          <h2 id={headingId} className="max-w-[24ch] text-balance text-2xl font-bold leading-tight tracking-tight text-ink">
            {table.heading}
          </h2>
          <p className="max-w-[58ch] text-[15px] leading-7 text-ink-2">{table.answer}</p>
          <p className="max-w-[58ch] text-[13px] leading-5 text-ink-3">
            {table.basis} General information, not financial advice.
          </p>
          {table.sources.length > 0 ? (
            <p className="max-w-[58ch] text-[13px] leading-6 text-ink-3">
              {table.sources.length === 1 ? "Source: " : "Sources: "}
              {table.sources.map((source, position) => (
                <Fragment key={source.url}>
                  {position > 0 ? "; " : null}
                  <a
                    href={source.url}
                    rel="noopener noreferrer"
                    target="_blank"
                    className="underline decoration-hairline-strong underline-offset-2 hover:decoration-current focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    {source.authority}, {source.title}
                  </a>
                </Fragment>
              ))}
              .
            </p>
          ) : null}
        </div>
        {/* The table scrolls inside this box on narrow screens, never the page.
         * tabIndex makes that scroll reachable from the keyboard. */}
        <div
          role="region"
          aria-label={`Table: ${table.heading}`}
          tabIndex={0}
          className="min-w-0 self-start overflow-x-auto border-t border-hairline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <table className="w-full border-collapse text-right font-mono text-[13px] tabular-nums">
            <caption className="sr-only">{table.heading}</caption>
            <thead>
              <tr className="border-b border-hairline-strong align-bottom text-[11px] uppercase tracking-[0.08em] text-ink-3">
                {table.columns.map((column, position) => (
                  <th key={column} scope="col" className={`py-3 font-normal ${position === 0 ? "pe-4 text-left" : "ps-4"}`}>
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row) => (
                <tr key={row[0]} className="border-b border-hairline text-ink-2">
                  {row.map((cell, position) =>
                    position === 0 ? (
                      <th key={position} scope="row" className="whitespace-nowrap py-3 pe-4 text-left font-medium text-ink">
                        {cell}
                      </th>
                    ) : (
                      <td key={position} className="whitespace-nowrap py-3 ps-4">
                        {cell}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  });
}
