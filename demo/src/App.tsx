import { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  Sun,
  Moon,
  Search,
  Star,
  X,
  ChevronDown,
  Check,
  Workflow,
  Sparkles,
  ArrowRight,
  Database,
  Compass,
  Layers,
  Play,
  Trash2,
  SlidersHorizontal,
} from "lucide-react";
import WorkflowPanel from "./components/WorkflowPanel";
import RadarChart from "./components/RadarChart";
import catalog from "./catalog.json";
import { run, ratings, providers, labels, Film } from "./search";
const status = ["Want to watch", "Watching", "Watched"];
type Saved = Record<number, { step: number; progress: number; rating: number }>;
const samples = [
  "Sci-fi films from 2015 to 2023",
  "Movies by Nolan",
  "TV shows after 2016",
];
const art = (id: number) => "./art/" + id + ".webp";
function Score({ score, source }: { score: number; source?: string }) {
  return (
    <span className="score">
      <Star size={14} fill="currentColor" />
      {score ? score.toFixed(1) : "—"}
      {source && <span>{source}</span>}
    </span>
  );
}
export default function App() {
  const [light, theme] = useState(localStorage.mhTheme === "light");
  const [saved, save] = useState<Saved>(() =>
    JSON.parse(localStorage.mhList || "{}"),
  );
  const [list, watch] = useState(false),
    [filter, choose] = useState(-1);
  const [ai, mode] = useState(true),
    [text, type] = useState(""),
    [query, set] = useState("");
  const [on, enable] = useState([true, true, true]),
    [open, expand] = useState(false);
  const [limit, more] = useState(12),
    [sort, order] = useState("Featured");
  const [film, select] = useState<Film | null>(null),
    [tab, switchTo] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    localStorage.mhList = JSON.stringify(saved);
  }, [saved]);
  useEffect(() => {
    localStorage.mhTheme = light ? "light" : "dark";
  }, [light]);
  useEffect(() => {
    if (film) {
      dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
    } else dialog.current?.close();
  }, [film]);
  const show = (f: Film) => {
    select(f);
    switchTo(0);
  };
  const toggle = (id: number) => {
    const next = { ...saved };
    if (next[id]) delete next[id];
    else next[id] = { step: 0, progress: 0, rating: 0 };
    save(next);
  };
  function search(q: string, smart = ai) {
    type(q);
    set(q.trim());
    mode(smart);
    more(12);
    expand(!!q.trim());
  }
  const route = run(query, ai, on);
  const { active, results, required, applicable, enabled } = route;
  const restricted = applicable.some((v) => !v);
  const changed = on.some((v, i) => applicable[i] && !v);
  const available = list ? [true, true, true] : on;
  const get = (f: Film) =>
    list ? ratings(f, available).score : route.card(f).score;
  const unavailable = required
    ? required + " is required for this search."
    : "All sources are disabled.";
  const visible = list
    ? catalog.filter(
        (f) => saved[f.id] && (filter < 0 || saved[f.id].step === filter),
      )
    : results;
  visible.sort((a, b) => {
    switch (sort) {
      case "Highest rated":
        return get(b) - get(a);
      case "Lowest rated":
        return get(a) - get(b);
      case "Newest first":
        return b.year - a.year;
      case "Oldest first":
        return a.year - b.year;
      case "Title A–Z":
        return a.title.localeCompare(b.title);
      case "Title Z–A":
        return b.title.localeCompare(a.title);
      default:
        return a.id - b.id;
    }
  });
  const item = film && saved[film.id];
  const data = film && ratings(film, available);
  const similar = film
    ? catalog
        .filter((f) => f !== film && ratings(f, available).score)
        .sort((a, b) => {
          const rank = (f: Film) =>
            Number(f.director === film.director) * 100 +
            Number(f.genre === film.genre) * 50 -
            Math.abs(f.year - film.year);
          return rank(b) - rank(a);
        })
        .slice(0, 3)
    : [];
  return (
    <div className={light ? "app light" : "app"}>
      <header>
        <nav>
          <button
            className="logo"
            onClick={() => {
              watch(false);
              search("");
            }}
          >
            <i>
              <Play size={19} fill="white" />
            </i>
            Movie<span>Hub</span>
          </button>
          <button
            className={!list ? "nav active" : "nav"}
            onClick={() => watch(false)}
          >
            <Compass />
            Discover
          </button>
          <button
            className={list ? "nav active" : "nav"}
            onClick={() => watch(true)}
          >
            <Bookmark />
            Watchlist {Object.keys(saved).length || ""}
          </button>
          <small className="demo">
            <b />
            Local demo
          </small>
          <button
            className="round"
            aria-label="Toggle theme"
            onClick={() => theme(!light)}
          >
            {light ? <Moon /> : <Sun />}
          </button>
        </nav>
      </header>
      <main>
        {!list ? (
          <>
            <section className="hero">
              <h1>
                What will you watch<span>?</span>
              </h1>
              <p>
                Discover movies and TV shows with AI-assisted search and
                multi-source ratings.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  search(text);
                }}
              >
                <label className="mode">
                  {ai ? <Sparkles /> : <Search />}
                  {ai ? "AI Search" : "Keyword"}
                  <ChevronDown size={14} />
                  <select
                    aria-label="Search mode"
                    value={Number(ai)}
                    onChange={(e) => search(text, !!+e.target.value)}
                  >
                    <option value={1}>AI Search</option>
                    <option value={0}>Keyword</option>
                  </select>
                </label>
                <input
                  type="text"
                  aria-label="Search catalog"
                  value={text}
                  placeholder={
                    ai
                      ? "Try a title, director, genre or year range…"
                      : "Title, director, actor or year…"
                  }
                  onChange={(e) => {
                    type(e.target.value);
                    if (!e.target.value) search("");
                  }}
                />
                {text && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => search("")}
                  >
                    <X />
                  </button>
                )}
                <button className="primary" aria-label="Run search">
                  <Search /> <span>Search</span>
                </button>
              </form>
              <div className="examples">
                Try{" "}
                {(ai ? samples : ["Dune", "Amy Adams", "2014"]).map((q) => (
                  <button key={q} onClick={() => search(q)}>
                    {q}
                  </button>
                ))}
              </div>
            </section>
            <section className="sources">
              <strong>
                <Database />
                Data sources
              </strong>
              {providers.map((name, i) => (
                <button
                  role="switch"
                  aria-label={name}
                  disabled={!applicable[i]}
                  aria-checked={enabled[i]}
                  key={name}
                  onClick={() => {
                    enable(on.map((v, k) => (k === i ? !v : v)));
                    more(12);
                  }}
                >
                  {!applicable[i] ? null : on[i] ? <Check /> : <X />}
                  {name}
                  {!applicable[i] ? (
                    <span>Not applicable</span>
                  ) : !on[i] ? (
                    <span>Disabled</span>
                  ) : restricted ? (
                    <span>Active</span>
                  ) : null}
                </button>
              ))}
              <button
                className="trace"
                aria-expanded={open}
                onClick={() => expand(!open)}
              >
                <Workflow />
                {route.smart
                  ? "AI Search Workflow"
                  : query
                    ? "Keyword Workflow"
                    : "Catalog Workflow"}
                <ChevronDown />
              </button>
            </section>
            <div className="guide">
              <span>
                {!active
                  ? unavailable
                  : required
                    ? required === "TMDB"
                      ? "This search uses TMDB only."
                      : "Only TVMaze provides series in this demo."
                    : changed
                      ? "Showing matches from enabled sources."
                      : "Toggle sources to see how MovieHub handles partial data availability."}
              </span>
              {changed && (
                <button onClick={() => enable([true, true, true])}>
                  Restore all
                </button>
              )}
              {route.smart && active > 0 && (
                <span className="explain">
                  Cards show the first matching source’s rating.
                </span>
              )}
            </div>
            {open && <WorkflowPanel route={route} query={query} />}
          </>
        ) : (
          <>
            <h1>My watchlist</h1>
            <div className="tabs">
              {["All", ...status].map((s, i) => (
                <button
                  key={s}
                  className={filter === i - 1 ? "selected" : ""}
                  onClick={() => choose(i - 1)}
                >
                  {s}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="heading">
          <h2>
            {list
              ? "Saved titles"
              : query
                ? "Search results"
                : "Featured picks"}{" "}
            <small>{visible.length}</small>
          </h2>
          <label>
            <SlidersHorizontal />
            {sort}
            <ChevronDown />
            <select
              aria-label="Sort results"
              value={sort}
              onChange={(e) => order(e.target.value)}
            >
              {[
                "Featured",
                "Highest rated",
                "Lowest rated",
                "Newest first",
                "Oldest first",
                "Title A–Z",
                "Title Z–A",
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid">
          {visible.slice(0, limit).map((f) => (
            <article key={f.id}>
              <button className="card" onClick={() => show(f)}>
                <div className="poster">
                  <img src={art(f.id)} alt="" />
                  <Score
                    score={get(f)}
                    source={list ? "" : route.card(f).source}
                  />
                  <span aria-hidden="true" className="lettering">
                    {f.title}
                  </span>
                </div>
                <b>{f.title}</b>
                <small>
                  {f.year} · {f.series ? "TV series" : "Sci-Fi"} · {f.genre}
                </small>
                {list && (
                  <small className="accent">
                    {status[saved[f.id].step]}{" "}
                    {saved[f.id].step === 1
                      ? saved[f.id].progress + "%"
                      : saved[f.id].rating
                        ? saved[f.id].rating + "/10"
                        : ""}
                  </small>
                )}
              </button>
              <button
                className="bookmark"
                aria-label={
                  (saved[f.id] ? "Remove " : "Save ") + f.title + " " + f.year
                }
                aria-pressed={!!saved[f.id]}
                onClick={() => toggle(f.id)}
              >
                <Bookmark fill={saved[f.id] ? "currentColor" : "none"} />
              </button>
            </article>
          ))}
        </div>
        {!visible.length && (
          <div className="empty">
            <Search />
            <h2>
              {list
                ? "No saved titles here"
                : !active
                  ? required
                    ? "Enable " + required
                    : "Enable a data source"
                  : "No matches for “" + query + "”"}
            </h2>
            {list ? (
              <button onClick={() => watch(false)}>Explore titles</button>
            ) : !active ? (
              <button onClick={() => enable([true, true, true])}>
                Restore sources and retry
              </button>
            ) : (
              <button
                onClick={() => {
                  search("");
                  enable([true, true, true]);
                }}
              >
                Show all titles
              </button>
            )}
          </div>
        )}
        {visible.length > limit && (
          <button className="more" onClick={() => more(limit + 12)}>
            Show more <ChevronDown />
          </button>
        )}
        <footer>
          MovieHub · Interactive demo with sample ratings and simulated AI
          responses.
        </footer>
      </main>
      <dialog
        ref={dialog}
        onCancel={() => select(null)}
        onClick={(e) => {
          if (e.target === dialog.current) select(null);
        }}
      >
        {film && data && (
          <div className="detail">
            <div className="close">
              <button
                className="round"
                aria-label="Close details"
                onClick={() => select(null)}
              >
                <X />
              </button>
            </div>
            <div
              className="banner"
              style={{
                backgroundImage:
                  "linear-gradient(90deg,var(--panel) 46%,transparent 83%),url(" +
                  art(film.id) +
                  ")",
              }}
            >
              <small>
                {film.year} · {film.series ? "TV series" : "Movie"} · Sci-Fi ·{" "}
                {film.genre}
              </small>
              <h2>{film.title}</h2>
              <Score
                score={data.score}
                source={
                  data.bars.length > 1
                    ? "Weighted"
                    : data.bars.length
                      ? labels[data.bars[0].i]
                      : ""
                }
              />
              <button className="primary" onClick={() => toggle(film.id)}>
                {item ? <Trash2 /> : <Bookmark />}
                {item ? "Remove from watchlist" : "Add to watchlist"}
              </button>
            </div>
            {item && (
              <div className="editor">
                <select
                  aria-label="Viewing status"
                  value={item.step}
                  onChange={(e) =>
                    save({
                      ...saved,
                      [film.id]: {
                        ...item,
                        step: +e.target.value,
                        progress: +e.target.value === 2 ? 100 : 0,
                      },
                    })
                  }
                >
                  {status.map((s, i) => (
                    <option key={s} value={i}>
                      {s}
                    </option>
                  ))}
                </select>
                {item.step === 1 && (
                  <>
                    <input
                      aria-label="Watch progress"
                      type="range"
                      value={item.progress}
                      onChange={(e) =>
                        save({
                          ...saved,
                          [film.id]: { ...item, progress: +e.target.value },
                        })
                      }
                    />
                    {item.progress}%
                  </>
                )}
                <select
                  aria-label="My rating"
                  value={item.rating}
                  onChange={(e) =>
                    save({
                      ...saved,
                      [film.id]: { ...item, rating: +e.target.value },
                    })
                  }
                >
                  {Array.from({ length: 11 }, (_, i) => (
                    <option key={i} value={i}>
                      {i ? i + " / 10" : "My rating"}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="tabs">
              {["Overview", "Ratings", "AI Insights"].map((s, i) => (
                <button
                  className={tab === i ? "selected" : ""}
                  key={s}
                  onClick={() => switchTo(i)}
                >
                  {s}
                </button>
              ))}
            </div>
            <section className="body">
              {tab === 0 ? (
                <>
                  <p>{film.plot}</p>
                  <p>
                    <b>{film.series ? "Created by" : "Directed by"}</b>{" "}
                    {film.director}
                  </p>
                  <p>
                    <b>Cast</b> {film.cast}
                  </p>
                </>
              ) : tab === 1 ? (
                <>
                  <b>
                    <Layers /> Ratings on a 10-point scale
                  </b>
                  <div className="comparison">
                    <div>
                      {data.bars.map((r) => (
                        <div className="bar" key={r.i}>
                          {labels[r.i]}
                          <meter min="0" max="10" value={r.value} />
                          <b>{r.value.toFixed(1)}</b>
                          <small>
                            {((100 * r.weight) / data.total).toFixed(0)}% weight
                          </small>
                        </div>
                      ))}
                    </div>
                    {data.bars.length >= 3 && <RadarChart bars={data.bars} />}
                  </div>
                  <small>
                    {!data.total
                      ? "No ratings available from enabled sources."
                      : film.series
                        ? "TVMaze supplies the series rating."
                        : !available[1]
                          ? "Only the TMDB rating is available."
                          : (available[0]
                              ? "The detail score combines TMDB with ratings from OMDb. "
                              : "") +
                            "OMDb supplies IMDb, Rotten Tomatoes (RT) and Metacritic ratings."}
                  </small>
                </>
              ) : (
                <>
                  <b>
                    <Sparkles /> AI summary · Simulated
                  </b>
                  <p>{film.note}</p>
                  {similar.length > 0 && (
                    <>
                      <b>Related titles</b>
                      <small>Matched by director, genre and release year</small>
                      {similar.map((f) => (
                        <button
                          key={f.id}
                          className="related"
                          onClick={() => show(f)}
                        >
                          <img src={art(f.id)} alt="" />
                          {f.title} ({f.year}){" "}
                          <small>
                            {film.director === f.director
                              ? "Same director"
                              : film.genre === f.genre
                                ? "Same genre"
                                : "Similar release year"}
                          </small>
                          <ArrowRight />
                        </button>
                      ))}
                    </>
                  )}
                </>
              )}
            </section>
          </div>
        )}
      </dialog>
    </div>
  );
}
