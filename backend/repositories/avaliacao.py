from typing import Annotated, TypedDict
from decimal import Decimal, ROUND_HALF_UP

from fastapi import Depends
from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import joinedload

from database import SessionDep
from models import Avaliacao, Usuario, Conteudo
from models.anime import Anime
from models.conteudo import TipoConteudo
from models.filme import Filme
from models.serie import Serie
from schemas.destaque import DestaqueCursor, MINIMO_AVALIACOES_DESTAQUE
from schemas.pagination.cursor import OrdenacaoCursor


class DestaqueRow(TypedDict):
    conteudo_id: int
    id_externo: int
    titulo: str
    titulo_original: str
    capa: str | None
    banner: str | None
    media: Decimal | float
    total: int


class AvaliacaoRepository:
    def __init__(self, session: SessionDep):
        self.session = session

    def list_avaliacoes_by_usuario(
        self,
        usuario: Usuario,
        last_id: int,
        limit: int,
        ordenacao: OrdenacaoCursor,
        tipo: TipoConteudo | None = None,
    ) -> tuple[list[Avaliacao], bool]:
        """Retorna uma página de avaliações de um usuário específico."""
        cursor_query = select(Avaliacao.data_criacao).where(
            Avaliacao.id == last_id, Avaliacao.usuario_id == usuario.id
        )
        query = select(Avaliacao)
        if tipo is not None:
            cursor_query = cursor_query.join(Conteudo).where(Conteudo.tipo == tipo)
            query = query.join(Conteudo).where(Conteudo.tipo == tipo)
        cursor_date = self.session.scalar(cursor_query) if last_id else None
        if cursor_date:
            operator = (
                (Avaliacao.data_criacao < cursor_date, Avaliacao.id < last_id)
                if ordenacao is OrdenacaoCursor.RECENTES
                else (Avaliacao.data_criacao > cursor_date, Avaliacao.id > last_id)
            )
            query = query.where(
                or_(
                    operator[0],
                    and_(Avaliacao.data_criacao == cursor_date, operator[1]),
                )
            )
        avaliacoes = self.session.scalars(
            query.where(Avaliacao.usuario_id == usuario.id)
            .options(
                joinedload(Avaliacao.conteudo).joinedload(Conteudo.filme),
                joinedload(Avaliacao.conteudo).joinedload(Conteudo.serie),
                joinedload(Avaliacao.conteudo).joinedload(Conteudo.anime),
            )
            .order_by(
                (
                    Avaliacao.data_criacao.desc()
                    if ordenacao is OrdenacaoCursor.RECENTES
                    else Avaliacao.data_criacao.asc()
                ),
                (
                    Avaliacao.id.desc()
                    if ordenacao is OrdenacaoCursor.RECENTES
                    else Avaliacao.id.asc()
                ),
            )
            .limit(limit + 1)
        ).all()
        has_more = len(avaliacoes) > limit
        return avaliacoes[:limit], has_more

    def list_avaliacoes_by_conteudo(
        self,
        conteudo: Conteudo,
        last_id: int,
        limit: int,
        ordenacao: OrdenacaoCursor,
    ) -> tuple[list[Avaliacao], bool]:
        """Retorna uma página de avaliações de um conteúdo específico."""
        cursor_date = (
            self.session.scalar(
                select(Avaliacao.data_criacao).where(
                    Avaliacao.id == last_id, Avaliacao.conteudo_id == conteudo.id
                )
            )
            if last_id
            else None
        )
        query = select(Avaliacao)
        if cursor_date:
            operator = (
                (Avaliacao.data_criacao < cursor_date, Avaliacao.id < last_id)
                if ordenacao is OrdenacaoCursor.RECENTES
                else (Avaliacao.data_criacao > cursor_date, Avaliacao.id > last_id)
            )
            query = query.where(
                or_(
                    operator[0],
                    and_(Avaliacao.data_criacao == cursor_date, operator[1]),
                )
            )
        avaliacoes = self.session.scalars(
            query.where(Avaliacao.conteudo_id == conteudo.id)
            .options(joinedload(Avaliacao.usuario))
            .order_by(
                (
                    Avaliacao.data_criacao.desc()
                    if ordenacao is OrdenacaoCursor.RECENTES
                    else Avaliacao.data_criacao.asc()
                ),
                (
                    Avaliacao.id.desc()
                    if ordenacao is OrdenacaoCursor.RECENTES
                    else Avaliacao.id.asc()
                ),
            )
            .limit(limit + 1)
        ).all()
        has_more = len(avaliacoes) > limit
        return avaliacoes[:limit], has_more

    def get_avaliacao_by_usuario_and_conteudo(
        self, usuario: Usuario, conteudo: Conteudo
    ) -> Avaliacao | None:
        """Busca uma avaliação específica do usuário para um conteúdo."""
        return self.session.scalar(
            select(Avaliacao).where(
                Avaliacao.usuario_id == usuario.id,
                Avaliacao.conteudo_id == conteudo.id,
            )
        )

    def get_resumo_avaliacoes(
        self, id_externo: int, tipo: TipoConteudo
    ) -> tuple[float | None, int, dict[float, int]]:
        """Agrega média e distribuição das avaliações sem carregar suas linhas."""
        rows = self.session.execute(
            select(
                Avaliacao.estrelas,
                func.count(Avaliacao.id),
                func.avg(Avaliacao.estrelas),
            )
            .join(Conteudo, Conteudo.id == Avaliacao.conteudo_id)
            .where(Conteudo.id_externo == id_externo, Conteudo.tipo == tipo)
            .group_by(Avaliacao.estrelas)
        ).all()

        distribuicao = {estrela / 2: 0 for estrela in range(1, 11)}
        total = 0
        soma_ponderada = Decimal("0")
        for estrelas, quantidade, media_grupo in rows:
            quantidade = int(quantidade)
            total += quantidade
            soma_ponderada += Decimal(str(media_grupo)) * quantidade
            distribuicao[float(estrelas)] = quantidade

        media = (
            float(
                (soma_ponderada / total).quantize(
                    Decimal("0.1"), rounding=ROUND_HALF_UP
                )
            )
            if total
            else None
        )
        return media, total, distribuicao

    def list_destaques(
        self,
        tipo: TipoConteudo,
        limit: int,
        cursor: DestaqueCursor | None = None,
    ) -> tuple[list[DestaqueRow], bool]:
        """Lista conteúdos em cache por média, volume e ID estável."""
        cache_model = {
            TipoConteudo.FILME: Filme,
            TipoConteudo.SERIE: Serie,
            TipoConteudo.ANIME: Anime,
        }[tipo]
        media = func.avg(Avaliacao.estrelas)
        total = func.count(Avaliacao.id)
        statement = (
            select(
                Conteudo.id.label("conteudo_id"),
                Conteudo.id_externo.label("id_externo"),
                cache_model.titulo.label("titulo"),
                cache_model.titulo_original.label("titulo_original"),
                cache_model.capa.label("capa"),
                cache_model.banner.label("banner"),
                media.label("media"),
                total.label("total"),
            )
            .join(Avaliacao, Avaliacao.conteudo_id == Conteudo.id)
            .join(cache_model, cache_model.conteudo_id == Conteudo.id)
            .where(Conteudo.tipo == tipo)
            .group_by(
                Conteudo.id,
                Conteudo.id_externo,
                cache_model.titulo,
                cache_model.titulo_original,
                cache_model.capa,
                cache_model.banner,
            )
            .having(total >= MINIMO_AVALIACOES_DESTAQUE)
        )

        if cursor:
            statement = statement.having(
                or_(
                    media < cursor.media,
                    and_(media == cursor.media, total < cursor.total),
                    and_(
                        media == cursor.media,
                        total == cursor.total,
                        Conteudo.id > cursor.conteudo_id,
                    ),
                )
            )

        rows = (
            self.session.execute(
                statement.order_by(media.desc(), total.desc(), Conteudo.id.asc()).limit(
                    limit + 1
                )
            )
            .mappings()
            .all()
        )
        has_more = len(rows) > limit
        return [dict(row) for row in rows[:limit]], has_more

    def create_avaliacao(self, avaliacao: Avaliacao) -> Avaliacao:
        self.session.add(avaliacao)
        self.session.flush()
        return avaliacao

    def update_avaliacao(self, avaliacao: Avaliacao) -> Avaliacao:
        self.session.flush()
        return avaliacao

    def delete_avaliacao(self, avaliacao: Avaliacao):
        self.session.delete(avaliacao)
        self.session.flush()


AvaliacaoRepositoryDep = Annotated[AvaliacaoRepository, Depends(AvaliacaoRepository)]
