from pydantic import Field, field_validator, model_validator
from typing import Optional
from datetime import datetime
from decimal import Decimal

from models.conteudo import TipoConteudo
from schemas.conteudo import ImagensConteudo
from .base import Base


class AvaliacaoCreate(Base):
    estrelas: Decimal = Field(
        ge=0.5, le=5, multiple_of=0.5, decimal_places=1
    )  # >= 0.5 e <= 5, step de 0.5
    comentario: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("comentario", mode="before")
    @classmethod
    def normalizar_comentario(cls, comentario):
        if comentario is None:
            return None
        comentario = comentario.strip()
        return comentario or None


class AvaliacaoUpdate(Base):
    estrelas: Optional[Decimal] = Field(
        default=None, ge=0.5, le=5, multiple_of=0.5, decimal_places=1
    )  # >= 0.5 e <= 5, step de 0.5
    comentario: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("comentario", mode="before")
    @classmethod
    def normalizar_comentario(cls, comentario):
        if comentario is None:
            return None
        comentario = comentario.strip()
        return comentario or None

    @model_validator(mode="after")
    def validar_campos(self):
        campos_enviados = self.model_fields_set
        if not campos_enviados:
            raise ValueError("Informe pelo menos a nota ou o comentário")
        if "estrelas" in campos_enviados and self.estrelas is None:
            raise ValueError("A nota não pode ser nula")
        return self


class ConteudoAvaliacao(Base):
    id: int  # id externo
    tipo: TipoConteudo
    titulo: str
    imagens: ImagensConteudo


class UsuarioAvaliacao(Base):
    id: int
    nome: str
    foto_perfil_url: Optional[str] = None


class AvaliacaoBase(Base):
    id: int
    estrelas: float
    comentario: Optional[str] = None
    data_criacao: datetime
    data_atualizacao: Optional[datetime]


class AvaliacaoConteudoRead(AvaliacaoBase):
    usuario: UsuarioAvaliacao


class AvaliacaoDistribuicaoItem(Base):
    estrelas: float
    quantidade: int


class AvaliacaoResumoRead(Base):
    media: float | None
    total: int
    distribuicao: list[AvaliacaoDistribuicaoItem]


class EstadoUsuarioConteudoRead(Base):
    favorito: bool
    assistido: bool
    avaliacao: AvaliacaoBase | None


class AvaliacaoUsuarioRead(AvaliacaoBase):
    conteudo: ConteudoAvaliacao
