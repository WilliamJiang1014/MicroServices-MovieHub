import { ArrowRight } from "lucide-react";
import { providers, run } from "../search";

export default function WorkflowPanel({
  route,
  query,
}: {
  route: ReturnType<typeof run>;
  query: string;
}) {
  const {
    smart,
    active,
    tools,
    strategy,
    enabled,
    sources,
    intent,
    results,
    count,
  } = route;
  const requests = providers.flatMap((p, i) =>
    enabled[i] ? [p + " " + sources[i].length] : [],
  );
  const totals =
    count +
    " " +
    (count === 1 ? "record" : "records") +
    " → " +
    results.length +
    (results.length === 1 ? " title" : " titles");
  const retrieval = (
    <div>
      <small>
        {smart ? "03" : "02"} /{" "}
        {active > 1 ? "Parallel Retrieval" : "Retrieval"}
      </small>
      <b>{active ? requests.join(" · ") : "No active source"}</b>
      {active ? "Matching records by source" : "Enable a compatible source"}
    </div>
  );
  return (
    <section className="flow" aria-live="polite">
      <div>
        <small>
          01 / {smart ? "Intent Analysis" : query ? "Keyword" : "Catalog"}
        </small>
        <b>{query ? (smart ? intent : query) : "Browse all titles"}</b>
        {smart ? "Simulated with local rules" : "Local sample data"}
      </div>
      <ArrowRight />
      {smart ? (
        <>
          <div>
            <small>02 / Tool Selection</small>
            <b>{strategy}</b>
            {providers.map(
              (p, i) =>
                route.applicable[i] && (
                  <span className={enabled[i] ? "tool" : "tool off"} key={p}>
                    {p} · <code>{tools[i]}</code>
                    {!enabled[i] ? " (off)" : ""}
                  </span>
                ),
            )}
          </div>
          <ArrowRight />
        </>
      ) : null}
      {retrieval}
      <ArrowRight />
      <div>
        <small>
          {smart ? "04 / Result Processing" : "03 / Result Aggregation"}
        </small>
        <b>{totals}</b>
        {smart
          ? "Filter and keep the first match per title and year"
          : "Merge by title and year"}
      </div>
      {!smart && (
        <>
          <ArrowRight />
          <div>
            <small>04 / Ratings</small>
            <b>{count ? "Weighted scores" : "No ratings"}</b>
            {count
              ? "Weights adjust to available ratings."
              : "No matching records."}
          </div>
        </>
      )}
    </section>
  );
}
