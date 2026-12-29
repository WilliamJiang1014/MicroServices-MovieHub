# MovieHub

**AI-assisted movie discovery and multi-source ratings**<br>
Independent project by **Zhengyan Jiang** · Microservices Architecture, Tongji University · October 2025

[Live Demo](https://williamjiang1014.github.io/MicroServices-MovieHub/) · [Search architecture](#how-search-works) · [Original guide in Chinese](README.zh-CN.md)

I independently designed and built MovieHub, a full-stack platform for discovering movies and TV shows. I developed the React client and all **11 TypeScript microservices**, from the query orchestrator to the adapters that connect to TMDB, OMDb and TVMaze.

I designed two search paths around different ways people discover films. A request like “Movies by Nolan” calls for a director lookup, while a keyword search for “Dune” requires matching the right film across databases and comparing ratings from multiple sources.

**React · TypeScript · Node.js · Express · Redis · Docker Compose · Qwen**

![MovieHub demo switching from a three-source search to a director lookup, disabling TMDB, restoring it and filtering TV series](docs/assets/search.gif)

*English demo with local sample data. The workflow panel shows which tools a query selects. Source switches simulate unavailability.*

## How search works

![AI search routes requests by intent. Keyword search uses cached results or queries three providers in parallel.](docs/assets/search-paths.svg)

### AI search chooses tools by intent

The [orchestrator](services/graph-orchestrator/src/index.ts) requests intent analysis from the [Qwen service](services/llm-service/src/index.ts) and falls back to rules when needed. It invokes TMDB and OMDb tools through a [custom HTTP gateway](services/mcp-gateway/src/index.ts) and contacts TVMaze directly.

- **Movies by Nolan** selects TMDB’s `search_movies_by_director` tool.
- **Sci-fi films from 2015 to 2023** combines TMDB discovery, an OMDb keyword lookup and a TVMaze search. The orchestrator filters by year and keeps the first record for each title and year.

### Keyword search combines ratings

On a Redis cache miss, the [aggregation service](services/aggregation-service/src/index.ts) queries three providers with `Promise.allSettled`. It can use successful responses even when another request fails. Grouping by title **and year** keeps the 1984 and 2021 adaptations of *Dune* separate.

The [rating aggregator](services/aggregation-service/src/aggregator.ts) converts each score to a ten-point scale and recalculates the weights using only available ratings. A missing score never counts as zero.

![Dune detail view with the weighted score, individual ratings and comparison chart](docs/assets/ratings.jpg)

## Try it locally

The [English demo](demo/) runs in a browser with 15 sample titles, a rule-based simulation of intent analysis and a local watchlist. It requires Node.js and npm. No API keys are needed.

```sh
cd demo
npm ci --ignore-scripts
npm run dev
```

Open [localhost on port 5188](http://127.0.0.1:5188/). Try **Movies by Nolan**, switch off **TMDB**, then select **Restore sources and retry**. Switch to **Keyword** and search for **Dune** to compare the two paths.

For the original system, see the [React client](apps/web-client/), [backend services](services/), [Docker Compose configuration](docker-compose.yml) and [setup instructions in Chinese](README.zh-CN.md).
