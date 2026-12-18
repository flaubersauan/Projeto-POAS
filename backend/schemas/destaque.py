from decimal import Decimal
from typing import Generic, TypeVar

from pydantic import Field

from models.conteudo import TipoConteudo
from schemas.conteudo import ImagensConteudo
from schemas.base import Base

T = TypeVar("T")

MINIMO_AVALIACOES_DESTAQUE = 5


class DestaqueConteudoRead(Base):
    id: int
    tipo: TipoConteudo
    titulo: str
    titulo_original: str
    imagens: ImagensConteudo
    media_avaliacoes: float
    total_avaliacoes: int


class DestaqueCursor(Base):
    media: Decimal = Field(gt=0, le=5)
    total: int = Field(ge=MINIMO_AVALIACOES_DESTAQUE)
    conteudo_id: int = Field(gt=0)


class DestaquePaginationParams(Base):
    limit: int = Field(default=20, gt=0, le=20)
    cursor: str | None = Field(default=None, max_length=512)


class DestaquePagination(Base):
    cursor: str | None = None
    has_more: bool


class DestaquePage(Base, Generic[T]):
    data: list[T]
    pagination: DestaquePagination
