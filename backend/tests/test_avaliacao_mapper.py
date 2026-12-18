from types import SimpleNamespace

import pytest

from exceptions import NotFoundException
from mappers.avaliacao import AvaliacaoMapper
from models.conteudo import TipoConteudo


@pytest.mark.parametrize(
    "tipo",
    [TipoConteudo.FILME, TipoConteudo.SERIE, TipoConteudo.ANIME],
)
def test_mapper_rejects_content_without_matching_metadata(tipo):
    conteudo = SimpleNamespace(
        tipo=tipo,
        filme=None,
        serie=None,
        anime=None,
    )

    with pytest.raises(NotFoundException):
        AvaliacaoMapper.map_conteudo(conteudo)


def test_mapper_rejects_unrecognized_content_type():
    conteudo = SimpleNamespace(tipo="desconhecido")

    with pytest.raises(NotFoundException, match="Tipo de conteúdo não reconhecido"):
        AvaliacaoMapper.map_conteudo(conteudo)
