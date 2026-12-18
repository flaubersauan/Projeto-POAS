from types import SimpleNamespace

import pytest
from sqlalchemy.exc import IntegrityError

from exceptions import ConflictException
from services.assistido import AssistidoService
from services.favorito import FavoritoService


@pytest.mark.parametrize(
    ("service_type", "repository_attribute", "message"),
    [
        (FavoritoService, "favorito_repository", "já está na lista de favoritos"),
        (AssistidoService, "assistido_repository", "já está na lista de assistidos"),
    ],
)
def test_concurrent_duplicate_addition_rolls_back_and_returns_conflict(
    service_type, repository_attribute, message
):
    rollback_calls = []
    repository = SimpleNamespace(
        session=SimpleNamespace(rollback=lambda: rollback_calls.append(True))
    )
    service = service_type(
        repository,
        usuario_service=None,
        serie_service=None,
        filme_service=None,
        anime_service=None,
    )

    def add_duplicate():
        raise IntegrityError("insert", {}, RuntimeError("duplicate key"))

    with pytest.raises(ConflictException, match=message):
        service._adicionar_com_conflito(add_duplicate, message)

    assert rollback_calls == [True]
