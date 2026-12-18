from types import SimpleNamespace

import repositories.anime as anime_repository
import repositories.filme as filme_repository
from constants import HEADERS_KITSU, HEADERS_TMDB, KITSU_API_URL, TMDB_API_URL
from repositories.anime import AnimeRepository
from repositories.filme import FilmeRepository
from schemas.pagination.kitsu import KitsuPaginationParams


def test_film_trending_uses_mocked_tmdb_response_and_cache(monkeypatch):
    calls = []

    def fake_get_data(url, **kwargs):
        calls.append((url, kwargs))
        return {
            "results": [
                {
                    "id": 42,
                    "title": "Filme de teste",
                    "original_title": "Test film",
                    "original_language": "en",
                    "overview": "Descrição",
                    "release_date": "2025-01-02",
                    "poster_path": "/poster.jpg",
                    "backdrop_path": None,
                    "genre_ids": [18],
                }
            ],
            "total_pages": 3,
            "total_results": 41,
        }

    monkeypatch.setattr(filme_repository, "get_data", fake_get_data)
    repository = FilmeRepository(SimpleNamespace(), SimpleNamespace())

    filmes, total_pages, total_results = repository.list_filmes_em_alta(page=2)

    assert filmes[0].titulo == "Filme de teste"
    assert total_pages == 3
    assert total_results == 41
    assert calls == [
        (
            f"{TMDB_API_URL}/trending/movie/week",
            {
                "params": {"language": "pt-BR", "page": 2},
                "headers": HEADERS_TMDB,
                "cache_ttl_seconds": 900,
                "stale_if_error_seconds": 86400,
            },
        )
    ]


def test_popular_anime_uses_mocked_kitsu_response_and_cache(monkeypatch):
    calls = []

    def fake_get_data(url, **kwargs):
        calls.append((url, kwargs))
        return {
            "data": [
                {
                    "id": "101",
                    "attributes": {
                        "titles": {"en": "Test anime"},
                        "canonicalTitle": "Anime de teste",
                        "description": "Descrição",
                        "status": "finished",
                        "startDate": "2024-01-01",
                        "posterImage": {"original": "https://img.test/poster.jpg"},
                        "coverImage": {"original": "https://img.test/banner.jpg"},
                        "episodeCount": 12,
                        "episodeLength": 24,
                    },
                    "relationships": {
                        "genres": {"data": []},
                        "categories": {"data": []},
                    },
                }
            ],
            "included": [],
            "meta": {"count": 21},
        }

    monkeypatch.setattr(anime_repository, "get_data", fake_get_data)
    repository = AnimeRepository(SimpleNamespace())

    animes, total_results = repository.list_animes_populares(
        KitsuPaginationParams(page=2)
    )

    assert animes[0].titulo_canonico == "Anime de teste"
    assert total_results == 21
    assert calls == [
        (
            f"{KITSU_API_URL}/anime",
            {
                "params": {
                    "page[number]": 2,
                    "page[size]": 20,
                    "sort": "-userCount",
                    "include": "genres,categories",
                    "fields[genres]": "name",
                    "fields[categories]": "title",
                },
                "headers": HEADERS_KITSU,
                "cache_ttl_seconds": 900,
                "stale_if_error_seconds": 86400,
            },
        )
    ]
