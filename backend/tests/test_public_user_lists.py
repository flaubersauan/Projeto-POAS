from fastapi import FastAPI

from models.conteudo import TipoConteudo
from routes.usuario import (
    listar_assistidos_do_usuario,
    listar_avaliacoes_do_usuario,
    listar_favoritos_do_usuario,
    usuario_router,
)
from schemas.pagination.cursor import (
    CursorMediaPaginationParams,
    CursorPagination,
    OrdenacaoCursor,
)


class FakeListService:
    def __init__(self):
        self.args = None

    def _list(self, *args):
        self.args = args
        return [], CursorPagination(cursor=None, has_more=False)

    def list_conteudos_favoritos(self, *args):
        return self._list(*args)

    def list_conteudos_assistidos(self, *args):
        return self._list(*args)

    def list_avaliacoes_usuario(self, *args):
        return self._list(*args)


def create_app():
    app = FastAPI()
    app.include_router(usuario_router)
    return app


def test_public_user_list_routes_forward_filters_and_return_cursor_pages():
    app = create_app()
    schema = app.openapi()
    favoritos_service = FakeListService()
    assistidos_service = FakeListService()
    avaliacoes_service = FakeListService()

    favoritos = listar_favoritos_do_usuario(
        id=13,
        favorito_service=favoritos_service,
        tipo=TipoConteudo.FILME,
        paging_params=CursorMediaPaginationParams(
            ordenacao=OrdenacaoCursor.ANTIGOS, cursor=10, limit=5
        ),
    )
    assistidos = listar_assistidos_do_usuario(
        id=13,
        assistido_service=assistidos_service,
        tipo=TipoConteudo.SERIE,
        paging_params=CursorMediaPaginationParams(
            ordenacao=OrdenacaoCursor.ANTIGOS, cursor=11, limit=6
        ),
    )
    avaliacoes = listar_avaliacoes_do_usuario(
        id=13,
        avaliacao_service=avaliacoes_service,
        tipo=TipoConteudo.ANIME,
        paging_params=CursorMediaPaginationParams(
            ordenacao=OrdenacaoCursor.ANTIGOS, cursor=12, limit=7
        ),
    )

    assert {
        "/usuarios/{id}/favoritos",
        "/usuarios/{id}/assistidos",
        "/usuarios/{id}/avaliacoes",
    }.issubset(schema["paths"])
    assert all(
        "security" not in schema["paths"][path]["get"]
        for path in (
            "/usuarios/{id}/favoritos",
            "/usuarios/{id}/assistidos",
            "/usuarios/{id}/avaliacoes",
        )
    )
    assert favoritos.data == assistidos.data == avaliacoes.data == []
    assert favoritos.pagination.has_more is False
    assert favoritos_service.args == (
        13,
        OrdenacaoCursor.ANTIGOS,
        TipoConteudo.FILME,
        10,
        5,
    )
    assert assistidos_service.args == (
        13,
        OrdenacaoCursor.ANTIGOS,
        TipoConteudo.SERIE,
        11,
        6,
    )
    assert avaliacoes_service.args == (
        13,
        12,
        7,
        OrdenacaoCursor.ANTIGOS,
        TipoConteudo.ANIME,
    )
