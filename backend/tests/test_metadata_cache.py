from datetime import date, datetime, timedelta, timezone
from types import SimpleNamespace

import pytest

import repositories.anime as anime_repository
import repositories.filme as filme_repository
import repositories.serie as serie_repository
from schemas.anime import AnimeRead, ImagensAnime, StatusAnime
from schemas.conteudo import ImagensConteudo
from schemas.filme import FilmeRead
from schemas.serie import SerieRead

SYNC_AT = datetime(2026, 1, 1, tzinfo=timezone.utc)


@pytest.mark.parametrize("tipo", ["filme", "serie", "anime"])
@pytest.mark.parametrize("existente", [False, True])
def test_upsert_marks_last_successful_metadata_sync(monkeypatch, tipo, existente):
    session = SimpleNamespace(add=lambda _obj: None, flush=lambda: None)
    conteudo = SimpleNamespace(id=17)
    registro = (
        SimpleNamespace(data_atualizacao=SYNC_AT - timedelta(days=1))
        if existente
        else None
    )

    if tipo == "filme":
        monkeypatch.setattr(filme_repository, "get_now_datetime_utc", lambda: SYNC_AT)
        repository = filme_repository.FilmeRepository(session, SimpleNamespace())
        repository.get_filme_by_conteudo_id = lambda _id: registro
        dados_api = FilmeRead(
            id=17,
            titulo="Filme",
            titulo_original="Original",
            idioma_original="pt",
            status="Lançado",
            data_lancamento=date(2020, 1, 1),
            imagens=ImagensConteudo(capa="/poster.jpg", banner="/backdrop.jpg"),
        )
        atualizado = repository.create_or_update_filme(dados_api, conteudo)
    elif tipo == "serie":
        monkeypatch.setattr(serie_repository, "get_now_datetime_utc", lambda: SYNC_AT)
        repository = serie_repository.SerieRepository(session)
        repository.get_serie_by_conteudo_id = lambda _id: registro
        dados_api = SerieRead(
            id=17,
            titulo="Série",
            titulo_original="Original",
            idioma_original="pt",
            status="Em exibição",
            data_lancamento=date(2020, 1, 1),
            imagens=ImagensConteudo(capa="/poster.jpg", banner="/backdrop.jpg"),
        )
        atualizado = repository.create_or_update_serie(dados_api, conteudo)
    else:
        monkeypatch.setattr(anime_repository, "get_now_datetime_utc", lambda: SYNC_AT)
        repository = anime_repository.AnimeRepository(session)
        repository.get_anime_by_conteudo_id = lambda _id: registro
        dados_api = AnimeRead(
            id=17,
            titulos={"ja_jp": "Original"},
            titulo_canonico="Anime",
            status=StatusAnime.FINALIZADO,
            data_inicio="2020-01-01",
            imagens=ImagensAnime(capa="https://img.example/poster.jpg"),
        )
        atualizado = repository.create_or_update_anime(dados_api, conteudo)

    assert atualizado.data_atualizacao == SYNC_AT
