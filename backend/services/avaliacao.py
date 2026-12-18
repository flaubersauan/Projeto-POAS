import base64
import binascii
import json
from typing import Annotated
from decimal import Decimal, ROUND_HALF_UP

from fastapi import Depends, HTTPException, status
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError

from mappers.avaliacao import AvaliacaoMapper
from models.conteudo import TipoConteudo
from exceptions import ConflictException, NotFoundException
from models import Avaliacao
from repositories import AvaliacaoRepositoryDep
from repositories.avaliacao import DestaqueRow
from schemas.avaliacao import (
    AvaliacaoConteudoRead,
    AvaliacaoUsuarioRead,
    AvaliacaoCreate,
    AvaliacaoUpdate,
    AvaliacaoResumoRead,
    AvaliacaoDistribuicaoItem,
)
from schemas.destaque import (
    DestaqueConteudoRead,
    DestaqueCursor,
    DestaquePage,
    DestaquePagination,
    DestaquePaginationParams,
)
from schemas.conteudo import ImagensConteudo
from services.usuario import UsuarioServiceDep
from services.conteudo import ConteudoServiceDep
from services.serie import SerieServiceDep
from services.filme import FilmeServiceDep
from services.anime import AnimeServiceDep
from schemas.pagination.cursor import CursorPagination, OrdenacaoCursor
from mappers.filme import FilmeMapper


class AvaliacaoService:
    def __init__(
        self,
        avaliacao_repository: AvaliacaoRepositoryDep,
        usuario_service: UsuarioServiceDep,
        conteudo_service: ConteudoServiceDep,
        serie_service: SerieServiceDep,
        filme_service: FilmeServiceDep,
        anime_service: AnimeServiceDep,
    ):
        self.avaliacao_repository = avaliacao_repository
        self.usuario_service = usuario_service
        self.conteudo_service = conteudo_service
        self.serie_service = serie_service
        self.filme_service = filme_service
        self.anime_service = anime_service

    def get_resumo_avaliacoes(
        self, id_externo: int, tipo: TipoConteudo
    ) -> AvaliacaoResumoRead:
        """Retorna a média e a distribuição pública das avaliações do conteúdo."""
        media, total, contagens = self.avaliacao_repository.get_resumo_avaliacoes(
            id_externo, tipo
        )
        return AvaliacaoResumoRead(
            media=media,
            total=total,
            distribuicao=[
                AvaliacaoDistribuicaoItem(
                    estrelas=estrela, quantidade=contagens[estrela]
                )
                for estrela in (passo / 2 for passo in range(1, 11))
            ],
        )

    def list_destaques(
        self, tipo: TipoConteudo, params: DestaquePaginationParams
    ) -> DestaquePage[DestaqueConteudoRead]:
        cursor = self._decode_destaque_cursor(params.cursor)
        rows, has_more = self.avaliacao_repository.list_destaques(
            tipo, params.limit, cursor
        )
        items = [self._map_destaque(row, tipo) for row in rows]
        next_cursor = (
            self._encode_destaque_cursor(rows[-1]) if has_more and rows else None
        )
        return DestaquePage(
            data=items,
            pagination=DestaquePagination(cursor=next_cursor, has_more=has_more),
        )

    @staticmethod
    def _decode_destaque_cursor(value: str | None) -> DestaqueCursor | None:
        if value is None:
            return None

        try:
            padding = "=" * (-len(value) % 4)
            payload = base64.b64decode(
                value + padding,
                altchars=b"-_",
                validate=True,
            )
            return DestaqueCursor.model_validate(json.loads(payload))
        except (
            binascii.Error,
            UnicodeDecodeError,
            json.JSONDecodeError,
            ValidationError,
            ValueError,
            TypeError,
        ) as error:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Cursor de destaque inválido",
            ) from error

    @staticmethod
    def _encode_destaque_cursor(row: DestaqueRow) -> str:
        cursor = {
            "media": str(row["media"]),
            "total": int(row["total"]),
            "conteudo_id": int(row["conteudo_id"]),
        }
        payload = json.dumps(cursor, separators=(",", ":"), sort_keys=True)
        return base64.urlsafe_b64encode(payload.encode()).decode().rstrip("=")

    @staticmethod
    def _map_destaque(
        row: DestaqueRow, tipo: TipoConteudo
    ) -> DestaqueConteudoRead:
        if tipo is TipoConteudo.ANIME:
            imagens = ImagensConteudo(
                capa=row["capa"],
                banner=row["banner"],
            )
        else:
            imagens = ImagensConteudo(
                capa=FilmeMapper.map_image(row["capa"], "w500"),
                banner=FilmeMapper.map_image(row["banner"], "original"),
            )

        media = Decimal(str(row["media"])).quantize(
            Decimal("0.1"), rounding=ROUND_HALF_UP
        )
        return DestaqueConteudoRead(
            id=int(row["id_externo"]),
            tipo=tipo,
            titulo=str(row["titulo"]),
            titulo_original=str(row["titulo_original"]),
            imagens=imagens,
            media_avaliacoes=float(media),
            total_avaliacoes=int(row["total"]),
        )

    def list_avaliacoes_usuario(
        self,
        usuario_id: int,
        last_id: int,
        limit: int,
        ordenacao: OrdenacaoCursor,
        tipo: TipoConteudo | None = None,
    ) -> tuple[list[AvaliacaoUsuarioRead], CursorPagination]:
        """Retorna uma página de avaliações do usuário autenticado."""
        usuario = self.usuario_service.get_usuario(usuario_id)
        avaliacoes, has_more = self.avaliacao_repository.list_avaliacoes_by_usuario(
            usuario, last_id, limit, ordenacao, tipo
        )
        items = AvaliacaoMapper.map_avaliacoes_usuario(avaliacoes)
        return items, CursorPagination(
            cursor=avaliacoes[-1].id if avaliacoes else None,
            has_more=has_more,
        )

    def list_avaliacoes_conteudo(
        self,
        id_externo: int,
        tipo: TipoConteudo,
        last_id: int,
        limit: int,
        ordenacao: OrdenacaoCursor,
    ) -> tuple[list[AvaliacaoConteudoRead], CursorPagination]:
        conteudo = self.conteudo_service.get_conteudo_by_id_externo_and_tipo(
            id_externo, tipo
        )
        avaliacoes, has_more = self.avaliacao_repository.list_avaliacoes_by_conteudo(
            conteudo, last_id, limit, ordenacao
        )
        items = AvaliacaoMapper.map_avaliacoes_conteudo(avaliacoes)
        return items, CursorPagination(
            cursor=avaliacoes[-1].id if avaliacoes else None,
            has_more=has_more,
        )

    def list_avaliacoes_serie(
        self, serie_id: int, last_id: int, limit: int, ordenacao: OrdenacaoCursor
    ) -> tuple[list[AvaliacaoConteudoRead], CursorPagination]:
        """Retorna todas as avaliações de uma série específica."""
        return self.list_avaliacoes_conteudo(
            serie_id,
            tipo=TipoConteudo.SERIE,
            last_id=last_id,
            limit=limit,
            ordenacao=ordenacao,
        )

    # --- Filme evaluations ---
    def list_avaliacoes_filme(
        self, filme_id: int, last_id: int, limit: int, ordenacao: OrdenacaoCursor
    ) -> tuple[list[AvaliacaoConteudoRead], CursorPagination]:
        return self.list_avaliacoes_conteudo(
            filme_id,
            tipo=TipoConteudo.FILME,
            last_id=last_id,
            limit=limit,
            ordenacao=ordenacao,
        )

    # --- Anime evaluations ---
    def list_avaliacoes_anime(
        self, anime_id: int, last_id: int, limit: int, ordenacao: OrdenacaoCursor
    ) -> tuple[list[AvaliacaoConteudoRead], CursorPagination]:
        return self.list_avaliacoes_conteudo(
            anime_id,
            tipo=TipoConteudo.ANIME,
            last_id=last_id,
            limit=limit,
            ordenacao=ordenacao,
        )

    def get_avaliacao_usuario_conteudo(
        self, usuario_id: int, conteudo_id: int
    ) -> Avaliacao | None:
        """Busca uma avaliação específica do usuário para um conteúdo."""
        usuario = self.usuario_service.get_usuario(usuario_id)
        conteudo = self.conteudo_service.get_conteudo(conteudo_id)
        return self.avaliacao_repository.get_avaliacao_by_usuario_and_conteudo(
            usuario,
            conteudo,
        )

    def create_avaliacao(
        self,
        avaliacao_data: AvaliacaoCreate,
        id_externo: int,
        usuario_id: int,
        tipo_conteudo: TipoConteudo,
    ) -> Avaliacao:
        usuario = self.usuario_service.get_usuario(usuario_id)
        conteudo = self.conteudo_service.get_conteudo_by_id_externo_and_tipo(
            id_externo, tipo_conteudo
        )

        avaliacao_existente = (
            self.avaliacao_repository.get_avaliacao_by_usuario_and_conteudo(
                usuario,
                conteudo,
            )
        )
        if avaliacao_existente:
            raise ConflictException("Você já avaliou este conteúdo")

        avaliacao = Avaliacao(
            conteudo=conteudo,
            usuario=usuario,
            estrelas=avaliacao_data.estrelas,
            comentario=avaliacao_data.comentario,
        )

        try:
            return self.avaliacao_repository.create_avaliacao(avaliacao)
        except IntegrityError as error:
            raise ConflictException("Você já avaliou este conteúdo") from error

    def update_avaliacao(
        self,
        avaliacao_data: AvaliacaoUpdate,
        id_externo: int,
        usuario_id: int,
        tipo_conteudo: TipoConteudo,
    ) -> Avaliacao:
        usuario = self.usuario_service.get_usuario(usuario_id)
        conteudo = self.conteudo_service.get_conteudo_by_id_externo_and_tipo(
            id_externo, tipo_conteudo
        )

        avaliacao = self.avaliacao_repository.get_avaliacao_by_usuario_and_conteudo(
            usuario,
            conteudo,
        )
        if not avaliacao:
            raise NotFoundException(
                "Avaliação do conteúdo não encontrada para o usuário atual"
            )

        if "estrelas" in avaliacao_data.model_fields_set:
            avaliacao.estrelas = avaliacao_data.estrelas
        if "comentario" in avaliacao_data.model_fields_set:
            avaliacao.comentario = avaliacao_data.comentario

        return self.avaliacao_repository.update_avaliacao(avaliacao)

    def delete_avaliacao(
        self, id_externo: int, usuario_id: int, tipo_conteudo: TipoConteudo
    ):
        usuario = self.usuario_service.get_usuario(usuario_id)
        conteudo = self.conteudo_service.get_conteudo_by_id_externo_and_tipo(
            id_externo, tipo_conteudo
        )

        avaliacao = self.avaliacao_repository.get_avaliacao_by_usuario_and_conteudo(
            usuario,
            conteudo,
        )
        if not avaliacao:
            raise NotFoundException(
                "Avaliação do conteúdo não encontrada para o usuário atual"
            )

        self.avaliacao_repository.delete_avaliacao(avaliacao)


AvaliacaoServiceDep = Annotated[AvaliacaoService, Depends(AvaliacaoService)]
