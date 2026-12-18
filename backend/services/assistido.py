from typing import Annotated, Callable

from fastapi import Depends
from sqlalchemy.exc import IntegrityError

from mappers.assistido import AssistidoMapper
from exceptions import ConflictException, EntityNotFoundException, NotFoundException
from models import Assistido
from repositories import AssistidoRepositoryDep
from models.conteudo import TipoConteudo
from schemas.assistido import AssistidoRead
from schemas.pagination.cursor import CursorPagination, OrdenacaoCursor
from .usuario import UsuarioServiceDep
from .serie import SerieServiceDep
from .filme import FilmeServiceDep
from .anime import AnimeServiceDep


class AssistidoService:
    def __init__(
        self,
        assistido_repository: AssistidoRepositoryDep,
        usuario_service: UsuarioServiceDep,
        serie_service: SerieServiceDep,
        filme_service: FilmeServiceDep,
        anime_service: AnimeServiceDep,
    ):
        self.assistido_repository = assistido_repository
        self.usuario_service = usuario_service
        self.serie_service = serie_service
        self.filme_service = filme_service
        self.anime_service = anime_service

    def get_assistido(self, assistido_id: int) -> Assistido:
        assistido = self.assistido_repository.get_assistido(assistido_id)
        if not assistido:
            raise EntityNotFoundException("Assistido", assistido_id)
        return assistido

    def list_conteudos_assistidos(
        self,
        usuario_id: int,
        ordenacao: OrdenacaoCursor,
        tipo: TipoConteudo | None,
        last_id: int,
        limit: int,
    ) -> tuple[list[AssistidoRead], CursorPagination]:
        usuario = self.usuario_service.get_usuario(usuario_id)

        conteudos_assistidos, has_more = (
            self.assistido_repository.list_conteudos_assistidos(
                usuario=usuario,
                ordenacao=ordenacao,
                tipo=tipo,
                last_id=last_id,
                limit=limit,
            )
        )

        items = AssistidoMapper.map_conteudos(conteudos_assistidos)
        return items, CursorPagination(
            cursor=items[-1].id if items else None, has_more=has_more
        )

    def add_assistido_serie(self, serie_id: int, usuario_id: int):
        usuario = self.usuario_service.get_usuario(usuario_id)
        serie = self.serie_service.get_serie_from_db(serie_id)
        if not serie:
            result = self.serie_service.get_serie_from_api_and_update_database(serie_id)
            _, serie = result

        if self.assistido_repository.get_assistido_by_conteudo_id_and_usuario_id(
            serie.conteudo_id, usuario.id
        ):
            raise ConflictException("A série já está na lista de assistidos")

        self._adicionar_com_conflito(
            lambda: self.assistido_repository.add_assistido_serie(serie, usuario),
            "A série já está na lista de assistidos",
        )

    def add_assistido_filme(self, filme_id: int, usuario_id: int):
        usuario = self.usuario_service.get_usuario(usuario_id)
        filme = self.filme_service.get_filme_from_db(filme_id)
        if not filme:
            _, filme = self.filme_service.get_filme_from_api_and_update_database(
                filme_id
            )
            filme = self.filme_service.get_filme_from_db(filme_id)

        if not filme:
            raise EntityNotFoundException("Filme", filme_id)

        if self.assistido_repository.get_assistido_by_conteudo_id_and_usuario_id(
            filme.conteudo_id, usuario.id
        ):
            raise ConflictException("O filme já está na lista de assistidos")

        self._adicionar_com_conflito(
            lambda: self.assistido_repository.add_assistido_filme(filme, usuario),
            "O filme já está na lista de assistidos",
        )

    def add_assistido_anime(self, anime_id: int, usuario_id: int):
        usuario = self.usuario_service.get_usuario(usuario_id)
        anime = self.anime_service.get_anime_from_db(anime_id)
        if not anime:
            _, anime = self.anime_service.get_anime_from_api_and_update_database(
                anime_id
            )

        if self.assistido_repository.get_assistido_by_conteudo_id_and_usuario_id(
            anime.conteudo_id, usuario.id
        ):
            raise ConflictException("O anime já está na lista de assistidos")

        self._adicionar_com_conflito(
            lambda: self.assistido_repository.add_assistido_anime(anime, usuario),
            "O anime já está na lista de assistidos",
        )

    def _adicionar_com_conflito(
        self, adicionar: Callable[[], object], mensagem: str
    ) -> None:
        try:
            adicionar()
        except IntegrityError as error:
            self.assistido_repository.session.rollback()
            raise ConflictException(mensagem) from error

    def remove_assistido_serie(self, serie_id: int, usuario_id: int):
        usuario = self.usuario_service.get_usuario(usuario_id)
        serie = self.serie_service.get_serie_from_db(serie_id)
        if not serie:
            raise EntityNotFoundException("Série", serie_id)

        assistido = (
            self.assistido_repository.get_assistido_by_conteudo_id_and_usuario_id(
                conteudo_id=serie.conteudo_id,
                usuario_id=usuario.id,
            )
        )

        if not assistido:
            raise NotFoundException("Série não encontrada na lista de assistidos")

        self.assistido_repository.delete_assistido(assistido)

    def remove_assistido_filme(self, filme_id: int, usuario_id: int):
        usuario = self.usuario_service.get_usuario(usuario_id)
        filme = self.filme_service.get_filme_from_db(filme_id)
        if not filme:
            raise EntityNotFoundException("Filme", filme_id)

        assistido = (
            self.assistido_repository.get_assistido_by_conteudo_id_and_usuario_id(
                conteudo_id=filme.conteudo_id,
                usuario_id=usuario.id,
            )
        )

        if not assistido:
            raise NotFoundException("Filme não encontrado na lista de assistidos")

        self.assistido_repository.delete_assistido(assistido)

    def remove_assistido_anime(self, anime_id: int, usuario_id: int):
        usuario = self.usuario_service.get_usuario(usuario_id)
        anime = self.anime_service.get_anime_from_db(anime_id)
        if not anime:
            raise EntityNotFoundException("Anime", anime_id)

        assistido = (
            self.assistido_repository.get_assistido_by_conteudo_id_and_usuario_id(
                conteudo_id=anime.conteudo_id,
                usuario_id=usuario.id,
            )
        )

        if not assistido:
            raise NotFoundException("Anime não encontrado na lista de assistidos")

        self.assistido_repository.delete_assistido(assistido)


AssistidoServiceDep = Annotated[AssistidoService, Depends(AssistidoService)]
