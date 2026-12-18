from types import SimpleNamespace

import pytest
from pydantic import ValidationError

from exceptions import (
    ConflictException,
    EntityNotFoundException,
    NotFoundException,
)
from models import Conteudo, Usuario
from models.conteudo import ApiFonte, TipoConteudo
from repositories.avaliacao import AvaliacaoRepository
from repositories.conteudo import ConteudoRepository
from repositories.usuario import UsuarioRepository
from schemas.avaliacao import AvaliacaoCreate
from services.assistido import AssistidoService
from services.avaliacao import AvaliacaoService
from services.conteudo import ConteudoService
from services.favorito import FavoritoService
from services.usuario import UsuarioService


@pytest.mark.parametrize(
    ("service_type", "prefix"),
    [(FavoritoService, "favorito"), (AssistidoService, "assistido")],
)
@pytest.mark.parametrize("tipo", ["filme", "serie", "anime"])
def test_favorito_and_assistido_are_idempotent_with_conflict_on_repeat(
    service_type, prefix, tipo
):
    usuario = SimpleNamespace(id=5)
    conteudo = SimpleNamespace(conteudo_id=20)
    existentes = set()
    media_service = SimpleNamespace(
        **{
            f"get_{tipo}_from_db": lambda _id: conteudo,
        }
    )

    def obter_existente(conteudo_id, usuario_id):
        return (conteudo_id, usuario_id) in existentes

    def adicionar(item, user):
        existentes.add((item.conteudo_id, user.id))

    repository = SimpleNamespace(
        session=SimpleNamespace(rollback=lambda: None),
        **{
            f"get_{prefix}_by_conteudo_id_and_usuario_id": obter_existente,
            f"add_{prefix}_{tipo}": adicionar,
        },
    )
    services = {
        "serie_service": None,
        "filme_service": None,
        "anime_service": None,
    }
    services[f"{tipo}_service"] = media_service
    service = service_type(
        repository,
        usuario_service=SimpleNamespace(get_usuario=lambda _id: usuario),
        **services,
    )

    getattr(service, f"add_{prefix}_{tipo}")(100, usuario.id)
    with pytest.raises(ConflictException):
        getattr(service, f"add_{prefix}_{tipo}")(100, usuario.id)

    assert existentes == {(conteudo.conteudo_id, usuario.id)}


@pytest.mark.parametrize(
    ("service_type", "prefix"),
    [(FavoritoService, "favorito"), (AssistidoService, "assistido")],
)
@pytest.mark.parametrize("tipo", ["filme", "serie", "anime"])
def test_favorito_and_assistido_raise_not_found_for_missing_content(
    service_type, prefix, tipo
):
    def nao_encontrado(_id, tipo=tipo):
        raise EntityNotFoundException(tipo, _id)

    media_service = SimpleNamespace(
        **{
            f"get_{tipo}_from_db": lambda _id: None,
            f"get_{tipo}_from_api_and_update_database": nao_encontrado,
        }
    )
    repository = SimpleNamespace(
        session=SimpleNamespace(rollback=lambda: None),
        **{
            f"get_{prefix}_by_conteudo_id_and_usuario_id": lambda *_args: None,
        },
    )
    services = {
        "serie_service": None,
        "filme_service": None,
        "anime_service": None,
    }
    services[f"{tipo}_service"] = media_service
    service = service_type(
        repository,
        usuario_service=SimpleNamespace(get_usuario=lambda _id: SimpleNamespace(id=5)),
        **services,
    )

    with pytest.raises(EntityNotFoundException):
        getattr(service, f"add_{prefix}_{tipo}")(100, 5)


@pytest.mark.parametrize(
    "estrelas",
    ["0.5", "1.0", "1.5", "2.0", "2.5", "3.0", "3.5", "4.0", "4.5", "5.0"],
)
def test_rating_schema_accepts_half_star_steps(estrelas):
    assert AvaliacaoCreate(estrelas=estrelas).estrelas == float(estrelas)


@pytest.mark.parametrize("estrelas", ["0.0", "5.5", "1.1"])
def test_rating_schema_rejects_out_of_range_or_fractional_steps(estrelas):
    with pytest.raises(ValidationError):
        AvaliacaoCreate(estrelas=estrelas)


def test_rating_creation_is_unique_and_missing_content_is_404(db_session, monkeypatch):
    usuario = Usuario(
        id=1,
        nome="Pessoa",
        email="pessoa@example.test",
        senha_hash="hash",
    )
    conteudo = Conteudo(
        id=1,
        id_externo=123,
        api_fonte=ApiFonte.TMDB,
        tipo=TipoConteudo.FILME,
    )
    db_session.add_all([usuario, conteudo])
    db_session.commit()

    service = object.__new__(AvaliacaoService)
    service.usuario_service = UsuarioService(UsuarioRepository(db_session), object())
    service.conteudo_service = ConteudoService(ConteudoRepository(db_session))
    service.avaliacao_repository = AvaliacaoRepository(db_session)

    def create_with_sqlite_id(repository, avaliacao):
        avaliacao.id = 1
        repository.session.add(avaliacao)
        repository.session.flush()
        return avaliacao

    monkeypatch.setattr(AvaliacaoRepository, "create_avaliacao", create_with_sqlite_id)
    dados = AvaliacaoCreate(estrelas="0.5")

    service.create_avaliacao(dados, 123, usuario.id, TipoConteudo.FILME)
    with pytest.raises(ConflictException):
        service.create_avaliacao(dados, 123, usuario.id, TipoConteudo.FILME)
    with pytest.raises(NotFoundException) as not_found:
        service.create_avaliacao(dados, 404, usuario.id, TipoConteudo.FILME)

    assert not_found.value.message == "Conteúdo não encontrado"
