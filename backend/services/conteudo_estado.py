from typing import Annotated

from fastapi import Depends

from models import Usuario
from models.conteudo import TipoConteudo
from repositories import (
    AssistidoRepositoryDep,
    AvaliacaoRepositoryDep,
    ConteudoRepositoryDep,
    FavoritoRepositoryDep,
)
from schemas.avaliacao import AvaliacaoBase, EstadoUsuarioConteudoRead


class ConteudoEstadoService:
    def __init__(
        self,
        conteudo_repository: ConteudoRepositoryDep,
        favorito_repository: FavoritoRepositoryDep,
        assistido_repository: AssistidoRepositoryDep,
        avaliacao_repository: AvaliacaoRepositoryDep,
    ):
        self.conteudo_repository = conteudo_repository
        self.favorito_repository = favorito_repository
        self.assistido_repository = assistido_repository
        self.avaliacao_repository = avaliacao_repository

    def get_estado_usuario(
        self, id_externo: int, tipo: TipoConteudo, usuario: Usuario
    ) -> EstadoUsuarioConteudoRead:
        conteudo = self.conteudo_repository.get_conteudo_by_id_externo_and_tipo(
            id_externo, tipo
        )
        if conteudo is None:
            return EstadoUsuarioConteudoRead(
                favorito=False, assistido=False, avaliacao=None
            )

        favorito = (
            self.favorito_repository.get_favorito_by_conteudo_id_and_usuario_id(
                conteudo.id, usuario.id
            )
            is not None
        )
        assistido = (
            self.assistido_repository.get_assistido_by_conteudo_id_and_usuario_id(
                conteudo.id, usuario.id
            )
            is not None
        )
        avaliacao = self.avaliacao_repository.get_avaliacao_by_usuario_and_conteudo(
            usuario, conteudo
        )

        return EstadoUsuarioConteudoRead(
            favorito=favorito,
            assistido=assistido,
            avaliacao=(
                AvaliacaoBase(
                    id=avaliacao.id,
                    estrelas=float(avaliacao.estrelas),
                    comentario=avaliacao.comentario,
                    data_criacao=avaliacao.data_criacao,
                    data_atualizacao=avaliacao.data_atualizacao,
                )
                if avaliacao
                else None
            ),
        )


ConteudoEstadoServiceDep = Annotated[
    ConteudoEstadoService, Depends(ConteudoEstadoService)
]
