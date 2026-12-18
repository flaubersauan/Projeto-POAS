import asyncio
import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request, status
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from sqlalchemy import text

from constants import STORAGE
from database import SessionFactory
from repositories import RefreshTokenRepository
from routes import (
    animes_router,
    filmes_router,
    usuario_router,
    series_router,
    auth_router,
)
from exceptions import (
    NotFoundException,
    ConflictException,
    UnsupportedMediaTypeException,
    ExternalAPIException,
)

Path(STORAGE).mkdir(parents=True, exist_ok=True)

logger = logging.getLogger(__name__)
REFRESH_TOKEN_CLEANUP_INTERVAL_SECONDS = 60 * 60


def _remover_tokens_refresh_expirados() -> int:
    with SessionFactory() as session:
        try:
            quantidade = RefreshTokenRepository(session).remover_expirados()
            session.commit()
            return quantidade
        except Exception:
            session.rollback()
            raise


async def _limpar_tokens_refresh_periodicamente() -> None:
    while True:
        try:
            removidos = await asyncio.to_thread(_remover_tokens_refresh_expirados)
        except Exception:
            logger.exception("Falha ao remover refresh tokens expirados")
        else:
            logger.info("Refresh tokens expirados removidos: %d", removidos)
        await asyncio.sleep(REFRESH_TOKEN_CLEANUP_INTERVAL_SECONDS)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    tarefa_limpeza = asyncio.create_task(_limpar_tokens_refresh_periodicamente())
    try:
        yield
    finally:
        tarefa_limpeza.cancel()
        try:
            await tarefa_limpeza
        except asyncio.CancelledError:
            pass


app = FastAPI(lifespan=lifespan)
app.mount(f"/{STORAGE}", StaticFiles(directory=STORAGE), name="storage")


@app.get("/healthz", include_in_schema=False)
def healthz():
    with SessionFactory() as session:
        session.execute(text("SELECT 1"))
    return {"status": "ok"}


# ── handlers de exceção ───────────────────────────────────────────────────────


@app.exception_handler(Exception)
def generic_handler(request: Request, exc: Exception):
    logger.exception(
        "Erro interno ao processar %s %s", request.method, request.url.path
    )
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "Erro interno"},
    )


@app.exception_handler(NotFoundException)
def not_found_handler(request: Request, exc: NotFoundException):
    return JSONResponse(
        status_code=status.HTTP_404_NOT_FOUND,
        content={"detail": exc.message},
    )


@app.exception_handler(ConflictException)
def conflict_handler(request: Request, exc: ConflictException):
    return JSONResponse(
        status_code=status.HTTP_409_CONFLICT,
        content={"detail": exc.message},
    )


@app.exception_handler(UnsupportedMediaTypeException)
def unsupported_media_type_handler(
    request: Request, exc: UnsupportedMediaTypeException
):
    return JSONResponse(
        status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
        content={"detail": exc.message},
    )


@app.exception_handler(ExternalAPIException)
def external_api_error_handler(request: Request, exc: ExternalAPIException):
    """
    Captura ExternalAPIException não tratada dentro das rotas (segurança extra).
    Na prática as rotas já convertem para HTTPException, mas este handler
    garante que nenhum detalhe interno vaze para o cliente.
    """
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.message},
    )


# ── routers ───────────────────────────────────────────────────────────────────

app.include_router(auth_router)
app.include_router(usuario_router)
app.include_router(animes_router)
app.include_router(filmes_router)
app.include_router(series_router)
