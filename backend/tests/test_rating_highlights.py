from datetime import datetime, timezone
from decimal import Decimal

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from fastapi import FastAPI

from models import Anime, Avaliacao, Conteudo, Filme, Serie, Usuario
from models.base import Base
from models.conteudo import ApiFonte, TipoConteudo
from repositories.avaliacao import AvaliacaoRepository
from routes.anime import animes_router
from routes.filme import filmes_router
from routes.serie import series_router
from schemas.destaque import DestaquePaginationParams
from services.avaliacao import AvaliacaoService


@pytest.fixture
def session():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    with Session(engine) as database_session:
        yield database_session
    Base.metadata.drop_all(engine)
    engine.dispose()


def _criar_usuarios(session: Session, quantidade: int):
    session.add_all(
        [
            Usuario(
                id=usuario_id,
                nome=f"Usuário {usuario_id}",
                email=f"usuario{usuario_id}@example.test",
                senha_hash="hash",
                token_version=0,
            )
            for usuario_id in range(1, quantidade + 1)
        ]
    )
    session.flush()


def _criar_filme(session: Session, conteudo_id: int, notas: list[str]):
    session.add(
        Conteudo(
            id=conteudo_id,
            id_externo=conteudo_id + 100,
            api_fonte=ApiFonte.TMDB,
            tipo=TipoConteudo.FILME,
        )
    )
    session.add(
        Filme(
            conteudo_id=conteudo_id,
            titulo=f"Filme {conteudo_id}",
            titulo_original=f"Original {conteudo_id}",
            status="Lançado",
            capa=f"/poster-{conteudo_id}.jpg",
            banner=f"/banner-{conteudo_id}.jpg",
        )
    )
    for usuario_id, nota in enumerate(notas, start=1):
        session.add(
            Avaliacao(
                id=conteudo_id * 10 + usuario_id,
                usuario_id=usuario_id,
                conteudo_id=conteudo_id,
                estrelas=Decimal(nota),
                data_criacao=datetime(2026, 1, 1, tzinfo=timezone.utc),
            )
        )


def _criar_service(session: Session) -> AvaliacaoService:
    service = object.__new__(AvaliacaoService)
    service.avaliacao_repository = AvaliacaoRepository(session)
    return service


def test_filme_ranking_is_stable_paginated_and_excludes_below_threshold(session):
    _criar_usuarios(session, 6)
    _criar_filme(session, 30, ["4.5"] * 5)
    _criar_filme(session, 20, ["4.5"] * 5)
    _criar_filme(session, 10, ["4.5"] * 6)
    _criar_filme(session, 40, ["4.0", "4.5", "4.5", "4.5", "4.5"])
    _criar_filme(session, 50, ["5.0"] * 4)
    session.commit()

    service = _criar_service(session)
    primeira_pagina = service.list_destaques(
        TipoConteudo.FILME, DestaquePaginationParams(limit=2)
    )

    assert [item.id for item in primeira_pagina.data] == [110, 120]
    assert [item.media_avaliacoes for item in primeira_pagina.data] == [4.5, 4.5]
    assert [item.total_avaliacoes for item in primeira_pagina.data] == [6, 5]
    assert primeira_pagina.pagination.has_more is True
    assert primeira_pagina.data[0].imagens.capa.endswith("/w500/poster-10.jpg")

    segunda_pagina = service.list_destaques(
        TipoConteudo.FILME,
        DestaquePaginationParams(
            limit=2,
            cursor=primeira_pagina.pagination.cursor,
        ),
    )

    assert [item.id for item in segunda_pagina.data] == [130, 140]
    assert segunda_pagina.pagination.cursor is None
    assert segunda_pagina.pagination.has_more is False


@pytest.mark.parametrize(
    ("tipo", "modelo_cache", "fonte", "capa"),
    [
        (TipoConteudo.SERIE, Serie, ApiFonte.TMDB, "/serie.jpg"),
        (
            TipoConteudo.ANIME,
            Anime,
            ApiFonte.KITSU,
            "https://media.kitsu.io/anime/poster.jpg",
        ),
    ],
)
def test_ranking_uses_cached_title_and_cover(
    session: Session, tipo, modelo_cache, fonte, capa
):
    _criar_usuarios(session, 5)
    session.add(
        Conteudo(
            id=77,
            id_externo=777,
            api_fonte=fonte,
            tipo=tipo,
        )
    )
    cache_data = {
        "conteudo_id": 77,
        "titulo": "Título do cache",
        "titulo_original": "Título original do cache",
        "status": "Em exibição",
        "capa": capa,
        "banner": None,
    }
    session.add(modelo_cache(**cache_data))
    session.add_all(
        [
            Avaliacao(
                id=7700 + usuario_id,
                usuario_id=usuario_id,
                conteudo_id=77,
                estrelas=Decimal("4.0"),
                data_criacao=datetime(2026, 1, 1, tzinfo=timezone.utc),
            )
            for usuario_id in range(1, 6)
        ]
    )
    session.commit()

    pagina = _criar_service(session).list_destaques(
        tipo, DestaquePaginationParams(limit=10)
    )

    assert len(pagina.data) == 1
    assert pagina.data[0].titulo == "Título do cache"
    assert pagina.data[0].titulo_original == "Título original do cache"
    if tipo is TipoConteudo.ANIME:
        assert pagina.data[0].imagens.capa == capa
    else:
        assert pagina.data[0].imagens.capa.endswith("/w500/serie.jpg")


def test_invalid_rating_cursor_returns_validation_error():
    with pytest.raises(HTTPException) as error:
        AvaliacaoService._decode_destaque_cursor("%%%")

    assert error.value.status_code == 422


def test_rating_highlight_routes_are_public_and_replace_anime_trending():
    app = FastAPI()
    app.include_router(filmes_router)
    app.include_router(series_router)
    app.include_router(animes_router)
    paths = app.openapi()["paths"]

    assert {
        "/filmes/destaques",
        "/series/destaques",
        "/animes/destaques",
    }.issubset(paths)
    assert "/animes/em-alta" not in paths
    assert all(
        "security" not in paths[path]["get"]
        for path in (
            "/filmes/destaques",
            "/series/destaques",
            "/animes/destaques",
        )
    )
