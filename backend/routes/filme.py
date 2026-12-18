from fastapi import APIRouter, Depends, status

from auth.dependencies import CurrentUsuarioDep
from schemas.pagination.tmdb import TmdbPage, TmdbPagination, TmdbPaginationParams
from schemas.filme import FilmeFiltros, FilmeListRead, FilmeRead, GeneroFilme
from schemas.pagination.cursor import CursorMediaPaginationParams, CursorPage
from schemas.destaque import (
    DestaqueConteudoRead,
    DestaquePage,
    DestaquePaginationParams,
)
from services import AssistidoServiceDep, FilmeServiceDep, AvaliacaoServiceDep
from services.favorito import FavoritoServiceDep
from schemas.avaliacao import (
    AvaliacaoCreate,
    AvaliacaoBase,
    AvaliacaoConteudoRead,
    AvaliacaoUpdate,
    AvaliacaoResumoRead,
    EstadoUsuarioConteudoRead,
)
from models.conteudo import TipoConteudo
from services import ConteudoEstadoServiceDep

filmes_router = APIRouter(prefix="/filmes", tags=["filmes"])


@filmes_router.get("", response_model=TmdbPage[FilmeListRead])
def buscar_filmes(
    filme_service: FilmeServiceDep,
    filtros: FilmeFiltros = Depends(FilmeFiltros.as_dependency),
    busca: str | None = None,
    paginacao: TmdbPaginationParams = Depends(),
):
    filmes, total_pages, total_results = filme_service.search_filmes(
        busca=busca,
        filtros=filtros,
        page=paginacao.page,
    )

    return TmdbPage(
        data=filmes,
        pagination=TmdbPagination(
            page=paginacao.page,
            total_pages=total_pages,
            total_results=total_results,
            has_more=paginacao.page < total_pages,
        ),
    )


@filmes_router.get(
    "/destaques",
    response_model=DestaquePage[DestaqueConteudoRead],
    summary="Listar filmes mais bem avaliados",
)
def listar_filmes_destaque(
    avaliacao_service: AvaliacaoServiceDep,
    paginacao: DestaquePaginationParams = Depends(),
):
    """Inclui apenas conteúdos com cinco avaliações; desempata por volume e ID."""
    return avaliacao_service.list_destaques(TipoConteudo.FILME, paginacao)


@filmes_router.get("/em-alta", response_model=TmdbPage[FilmeListRead])
def listar_filmes_em_alta(
    filme_service: FilmeServiceDep,
    paginacao: TmdbPaginationParams = Depends(),
):
    filmes, total_pages, total_results = filme_service.list_filmes_em_alta(
        page=paginacao.page,
    )

    return TmdbPage(
        data=filmes,
        pagination=TmdbPagination(
            page=paginacao.page,
            total_pages=total_pages,
            total_results=total_results,
            has_more=paginacao.page < total_pages,
        ),
    )


@filmes_router.get("/populares", response_model=TmdbPage[FilmeListRead])
def listar_filmes_populares(
    filme_service: FilmeServiceDep,
    paginacao: TmdbPaginationParams = Depends(),
):
    filmes, total_pages, total_results = filme_service.list_filmes_populares(
        page=paginacao.page,
    )

    return TmdbPage(
        data=filmes,
        pagination=TmdbPagination(
            page=paginacao.page,
            total_pages=total_pages,
            total_results=total_results,
            has_more=paginacao.page < total_pages,
        ),
    )


@filmes_router.get("/em-breve", response_model=TmdbPage[FilmeListRead])
def listar_filmes_em_breve(
    filme_service: FilmeServiceDep,
    paginacao: TmdbPaginationParams = Depends(),
):
    filmes, total_pages, total_results = filme_service.list_filmes_em_breve(
        page=paginacao.page,
    )

    return TmdbPage(
        data=filmes,
        pagination=TmdbPagination(
            page=paginacao.page,
            total_pages=total_pages,
            total_results=total_results,
            has_more=paginacao.page < total_pages,
        ),
    )


@filmes_router.get("/generos", response_model=list[GeneroFilme])
def listar_generos_filmes(filme_service: FilmeServiceDep):
    return filme_service.list_generos()


@filmes_router.get("/{filme_id}", response_model=FilmeRead)
def buscar_filme_id(filme_id: int, filme_service: FilmeServiceDep):
    return filme_service.get_filme(filme_id=filme_id)


@filmes_router.get(
    "/{filme_id}/avaliacoes/resumo",
    response_model=AvaliacaoResumoRead,
    summary="Obter resumo das avaliações do filme",
)
def obter_resumo_avaliacoes_filme(
    filme_id: int, avaliacao_service: AvaliacaoServiceDep
):
    """Retorna média e distribuição das avaliações públicas do filme."""
    return avaliacao_service.get_resumo_avaliacoes(filme_id, TipoConteudo.FILME)


@filmes_router.get(
    "/{filme_id}/meu-estado",
    response_model=EstadoUsuarioConteudoRead,
    summary="Obter estado do usuário no filme",
)
def obter_estado_usuario_filme(
    filme_id: int,
    current_user: CurrentUsuarioDep,
    conteudo_estado_service: ConteudoEstadoServiceDep,
):
    """Retorna se o usuário autenticado favoritou, assistiu ou avaliou o filme."""
    return conteudo_estado_service.get_estado_usuario(
        filme_id, TipoConteudo.FILME, current_user
    )


@filmes_router.get(
    "/{filme_id}/avaliacoes", response_model=CursorPage[AvaliacaoConteudoRead]
)
def listar_avaliacoes_do_filme(
    filme_id: int,
    avaliacao_service: AvaliacaoServiceDep,
    paging_params: CursorMediaPaginationParams = Depends(),
):
    avaliacoes, paging = avaliacao_service.list_avaliacoes_filme(
        filme_id,
        paging_params.cursor,
        paging_params.limit,
        paging_params.ordenacao,
    )
    return CursorPage(data=avaliacoes, pagination=paging)


@filmes_router.post(
    "/{filme_id}/avaliacoes",
    response_model=AvaliacaoBase,
    status_code=status.HTTP_201_CREATED,
)
def criar_avaliacao_do_filme(
    filme_id: int,
    avaliacao: AvaliacaoCreate,
    current_user: CurrentUsuarioDep,
    avaliacao_service: AvaliacaoServiceDep,
):
    return avaliacao_service.create_avaliacao(
        avaliacao, filme_id, current_user.id, tipo_conteudo=TipoConteudo.FILME
    )


@filmes_router.patch("/{filme_id}/avaliacoes", response_model=AvaliacaoBase)
def atualizar_avaliacao_do_filme(
    filme_id: int,
    avaliacao: AvaliacaoUpdate,
    current_user: CurrentUsuarioDep,
    avaliacao_service: AvaliacaoServiceDep,
):
    return avaliacao_service.update_avaliacao(
        avaliacao, filme_id, current_user.id, tipo_conteudo=TipoConteudo.FILME
    )


@filmes_router.delete("/{filme_id}/avaliacoes", status_code=status.HTTP_204_NO_CONTENT)
def remover_avaliacao_do_filme(
    filme_id: int,
    current_user: CurrentUsuarioDep,
    avaliacao_service: AvaliacaoServiceDep,
):

    avaliacao_service.delete_avaliacao(
        filme_id, current_user.id, tipo_conteudo=TipoConteudo.FILME
    )


@filmes_router.post("/{filme_id}/favoritos", status_code=status.HTTP_204_NO_CONTENT)
def adicionar_filme_aos_favoritos(
    filme_id: int,
    current_user: CurrentUsuarioDep,
    favorito_service: FavoritoServiceDep,
):
    favorito_service.add_favorito_filme(filme_id, current_user.id)


@filmes_router.post("/{filme_id}/assistidos", status_code=status.HTTP_204_NO_CONTENT)
def adicionar_filme_aos_assistidos(
    filme_id: int,
    current_user: CurrentUsuarioDep,
    assistido_service: AssistidoServiceDep,
):
    assistido_service.add_assistido_filme(filme_id, current_user.id)


@filmes_router.delete("/{filme_id}/favoritos", status_code=status.HTTP_204_NO_CONTENT)
def remover_filme_dos_favoritos(
    filme_id: int,
    current_user: CurrentUsuarioDep,
    favorito_service: FavoritoServiceDep,
):
    favorito_service.remove_favorito_filme(filme_id, current_user.id)


@filmes_router.delete("/{filme_id}/assistidos", status_code=status.HTTP_204_NO_CONTENT)
def remover_filme_dos_assistidos(
    filme_id: int,
    current_user: CurrentUsuarioDep,
    assistido_service: AssistidoServiceDep,
):
    assistido_service.remove_assistido_filme(filme_id, current_user.id)
