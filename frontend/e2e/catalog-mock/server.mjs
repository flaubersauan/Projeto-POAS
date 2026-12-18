import { createServer } from "node:http";

const filme = {
  id: 9001,
  title: "Filme E2E",
  original_title: "E2E Movie",
  original_language: "en",
  overview: "Conteúdo de teste da jornada e2e.",
  release_date: "2025-01-01",
  poster_path: null,
  backdrop_path: null,
  genre_ids: [18],
};

const serie = {
  id: 9002,
  name: "Série E2E",
  original_name: "E2E Series",
  original_language: "en",
  overview: "Série de teste.",
  first_air_date: "2025-01-01",
  poster_path: null,
  backdrop_path: null,
  genre_ids: [18],
};

function responderJson(response, status, value) {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(value));
}

const server = createServer((request, response) => {
  const url = new URL(request.url ?? "/", "http://localhost");
  if (url.pathname === "/health") {
    responderJson(response, 200, { status: "ok" });
    return;
  }

  if (url.pathname === "/3/search/movie") {
    responderJson(response, 200, {
      page: 1,
      total_pages: 1,
      total_results: 1,
      results: [filme],
    });
    return;
  }

  if (url.pathname === "/3/trending/movie/week") {
    responderJson(response, 200, {
      page: 1,
      total_pages: 1,
      total_results: 1,
      results: [filme],
    });
    return;
  }

  if (url.pathname === "/3/trending/tv/week") {
    responderJson(response, 200, {
      page: 1,
      total_pages: 1,
      total_results: 1,
      results: [serie],
    });
    return;
  }

  if (url.pathname === "/3/movie/9001") {
    responderJson(response, 200, {
      ...filme,
      status: "Released",
      runtime: 100,
      genres: [{ id: 18, name: "Drama" }],
    });
    return;
  }

  if (url.pathname === "/kitsu/anime") {
    responderJson(response, 200, {
      data: [],
      included: [],
      meta: { count: 0 },
    });
    return;
  }

  responderJson(response, 404, { status_message: "Mock route not found" });
});

server.listen(8090, "0.0.0.0");
