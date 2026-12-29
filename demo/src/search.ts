import catalog from "./catalog.json";
export type Film = (typeof catalog)[number];
export const providers = ["TMDB", "OMDb", "TVMaze"];
export const labels = [
  "IMDb",
  "TMDB",
  "Rotten Tomatoes",
  "Metacritic",
  "TVMaze",
];
const weights = [0.4, 0.3, 0.2, 0.1, 0.1];
const owner = [1, 0, 1, 1, 2];
const seriesScores: Record<string, number> = {
  Dark: 8.5,
  "The Expanse": 8.7,
  Severance: 8.3,
};

// Keyword aggregation and detail views use MovieAggregator.calculateWeightedRating.
// Movie and series adapters have distinct catalogs in this snapshot.
export function ratings(f: Film, on: boolean[]) {
  const entries = f.series
    ? [[4, seriesScores[f.title]]]
    : f.values.map((v, i) => [i, v]);
  const bars = entries
    .filter(([i, v]) => on[owner[i]] && Number.isFinite(v))
    .map(([i, v]) => ({
      i,
      value: (v / (i === 2 || i === 3 ? 100 : 10)) * 10,
      weight: weights[i],
    }));
  const total = bars.reduce((s, r) => s + r.weight, 0);
  const sum = bars.reduce((s, r) => s + r.weight * r.value, 0);
  return {
    bars,
    total,
    score: total ? Math.round((sum / total) * 10) / 10 : 0,
  };
}
function parse(input: string, ai: boolean) {
  const q = input.toLowerCase().trim();
  let term = q,
    from = 0,
    to = 9999,
    kind = "",
    director = "",
    genre = "",
    popular = false;
  if (ai && q) {
    const clean = q
      .replace(
        /^(?:(?:can|could|would) you |please )*(?:(?:show|give|find|recommend) me |find |recommend |i want to watch |i want )?/,
        "",
      )
      .replace(/[?.!]+$/, "")
      .trim();
    const title = catalog.find((f) => f.title.toLowerCase() === clean);
    if (title) term = clean;
    else {
      const years = clean.match(/\b(?:19|20)\d{2}\b/g)?.map(Number) ?? [];
      if (years.length > 1) [from, to] = years;
      else if (years.length) {
        if (/\b(after|since|onward)\b/.test(clean))
          from = years[0] + Number(/\bafter\b/.test(clean));
        else if (/\b(before|until)\b/.test(clean))
          to = years[0] - Number(/\bbefore\b/.test(clean));
        else from = to = years[0];
      }
      kind = /\b(series|tv|shows?)\b/.test(clean)
        ? "TV series"
        : /\b(movies?|films?)\b/.test(clean)
          ? "Movies"
          : "";
      popular = /\bpopular\b/.test(clean) && kind !== "TV series";
      const sciFi = /\b(sci[- ]?fi|science fiction)\b/.test(clean);
      term = clean
        .replace(
          /\b(?:19|20)\d{2}\b|\b(directed by|director|by|from|to|released|since|before|after|until|onward|between|in|and|with|the|some|a|movies?|films?|series|tv|shows?|please|about|popular|show me|sci[- ]?fi|science fiction)\b/g,
          " ",
        )
        .replace(/[?,.–-]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (kind !== "TV series" && term) {
        const name = term.replace(/['’]s$/, "");
        director =
          catalog.find(
            (f) =>
              !f.series &&
              [
                f.director.toLowerCase(),
                f.director.toLowerCase().split(" ").pop(),
              ].includes(name),
          )?.director ?? "";
        if (director) {
          term = "";
          kind = "Movies";
        }
      }
      genre = sciFi
        ? "Sci-Fi"
        : (catalog.find((f) => f.genre.toLowerCase() === term)?.genre ?? "");
      if (!term && !director && !kind && !years.length && !genre && !popular)
        term = clean || q;
    }
  }
  const display =
    catalog.find((f) => f.title.toLowerCase() === term)?.title ?? term;
  const intent = [
    director || genre || (popular ? "Popular" : ""),
    term && term !== genre.toLowerCase() ? display : "",
    kind,
    from === to
      ? from
      : from && to < 9999
        ? from + "–" + to
        : from
          ? from + "+"
          : to < 9999
            ? "Through " + to
            : "",
  ]
    .filter(Boolean)
    .join(" · ");
  return { term, from, to, kind, director, genre, popular, intent };
}
export function run(input: string, ai: boolean, on: boolean[]) {
  const smart = ai && !!input.trim();
  const { term, from, to, kind, director, genre, popular, intent } = parse(
    input,
    smart,
  );
  const tv = kind === "TV series";
  // Mirror the orchestrator's strategy choice. The TV-only filter is a demo
  // constraint on eligible records, not a separate orchestration tool.
  const exclusive = !!director || popular;
  const applicable = exclusive
    ? [true, false, false]
    : tv
      ? [false, false, true]
      : [true, true, true];
  const tools = exclusive
    ? [director ? "search_movies_by_director" : "get_popular_movies", "", ""]
    : [
        genre ? "discover_movies" : "search_movies",
        "search_movies",
        "GET /api/search",
      ];
  const enabled = on.map((v, i) => v && applicable[i]);
  const active = enabled.filter(Boolean).length;
  const sources = providers.map((_, i) =>
    !enabled[i]
      ? []
      : catalog.filter((f) => {
          if (f.series !== (i === 2)) return false;
          if (director && f.director !== director) return false;
          if (kind === "Movies" && f.series) return false;
          if (f.year < from || f.year > to) return false;
          return [
            f.title,
            f.director,
            f.cast,
            f.genre,
            "Sci-Fi",
            String(f.year),
          ].some((s) => s.toLowerCase().includes(term));
        }),
  );
  // The AI path keeps the first title/year match in provider order.
  // Keyword mode accumulates providers for the same key.
  const unique = new Map<string, Film>();
  const owners = new Map<Film, number[]>();
  sources.forEach((records, i) =>
    records.forEach((f) => {
      const key = (smart ? f.title : f.title.toLowerCase()) + "-" + f.year;
      const first = unique.get(key);
      if (!first) {
        unique.set(key, f);
        owners.set(f, [i]);
      } else if (!smart) owners.get(first)!.push(i);
    }),
  );
  function card(f: Film) {
    const matches = owners.get(f) ?? [];
    if (!smart)
      return {
        score: ratings(
          f,
          providers.map((_, i) => matches.includes(i)),
        ).score,
        source: "",
      };
    const index = [1, 0, 4][matches[0]];
    return {
      score: index === 4 ? seriesScores[f.title] : (f.values[index] ?? 0),
      source: labels[index],
    };
  }
  const strategy = director
    ? "Director search"
    : popular
      ? "Popular movies"
      : tv
        ? "TV series filter"
        : genre
          ? "Genre search"
          : "Title search";
  const required = exclusive ? "TMDB" : tv ? "TVMaze" : "";
  return {
    smart,
    card,
    active,
    required,
    tools,
    strategy,
    applicable,
    enabled,
    sources,
    intent,
    results: [...unique.values()],
    count: sources.flat().length,
  };
}
