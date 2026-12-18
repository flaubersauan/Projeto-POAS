from datetime import datetime, timezone

from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session

from mappers.avaliacao import AvaliacaoMapper
from models import Avaliacao, Conteudo, Filme, Usuario
from models.base import Base
from models.conteudo import ApiFonte, TipoConteudo
from repositories.avaliacao import AvaliacaoRepository
from schemas.pagination.cursor import OrdenacaoCursor

DATA_CRIACAO = datetime(2026, 1, 1, tzinfo=timezone.utc)


def _create_review_database():
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    session = Session(engine)
    usuario = Usuario(
        id=1,
        nome="Pessoa",
        email="pessoa@example.com",
        senha_hash="hash",
        data_criacao=datetime.now(timezone.utc),
    )
    conteudos = [
        Conteudo(
            id=conteudo_id,
            id_externo=100 + conteudo_id,
            api_fonte=ApiFonte.TMDB,
            tipo=TipoConteudo.FILME,
            data_adicao=datetime.now(timezone.utc),
        )
        for conteudo_id in (1, 2)
    ]
    filmes = [
        Filme(
            conteudo_id=conteudo.id,
            titulo=f"Filme {conteudo.id}",
            titulo_original=f"Original {conteudo.id}",
            status="Lançado",
            data_atualizacao=datetime.now(timezone.utc),
        )
        for conteudo in conteudos
    ]
    avaliacoes = [
        Avaliacao(
            id=conteudo.id,
            usuario_id=usuario.id,
            conteudo_id=conteudo.id,
            estrelas=8.0,
            data_criacao=DATA_CRIACAO,
        )
        for conteudo in conteudos
    ]
    session.add_all([usuario, *conteudos, *filmes, *avaliacoes])
    session.commit()
    return engine, session


def test_user_review_page_eager_loads_content_metadata():
    engine, session = _create_review_database()
    statements = []
    event.listen(
        engine,
        "before_cursor_execute",
        lambda *_args: statements.append(True),
    )
    usuario = session.get(Usuario, 1)
    statements.clear()

    avaliacoes, has_more = AvaliacaoRepository(session).list_avaliacoes_by_usuario(
        usuario, 0, 10, OrdenacaoCursor.RECENTES
    )
    mapped = AvaliacaoMapper.map_avaliacoes_usuario(avaliacoes)

    assert len(mapped) == 2
    assert has_more is False
    assert len(statements) == 1
    session.close()
    engine.dispose()


def test_review_cursor_uses_id_to_break_equal_creation_dates():
    engine, session = _create_review_database()
    usuario = session.get(Usuario, 1)
    repository = AvaliacaoRepository(session)

    first_page, has_more = repository.list_avaliacoes_by_usuario(
        usuario, 0, 1, OrdenacaoCursor.RECENTES
    )
    second_page, has_more_after_cursor = repository.list_avaliacoes_by_usuario(
        usuario, first_page[-1].id, 1, OrdenacaoCursor.RECENTES
    )

    assert [item.id for item in first_page] == [2]
    assert [item.id for item in second_page] == [1]
    assert has_more is True
    assert has_more_after_cursor is False
    session.close()
    engine.dispose()


def test_content_review_page_eager_loads_authors():
    engine, session = _create_review_database()
    conteudo = session.get(Conteudo, 1)
    statements = []
    event.listen(
        engine,
        "before_cursor_execute",
        lambda *_args: statements.append(True),
    )

    avaliacoes, has_more = AvaliacaoRepository(session).list_avaliacoes_by_conteudo(
        conteudo, 0, 10, OrdenacaoCursor.RECENTES
    )
    mapped = AvaliacaoMapper.map_avaliacoes_conteudo(avaliacoes)

    assert len(mapped) == 1
    assert has_more is False
    assert len(statements) == 1
    session.close()
    engine.dispose()
