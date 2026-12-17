from pydantic import EmailStr, Field, field_serializer, field_validator, model_validator
from typing import Optional
from datetime import datetime

from catalogos import GENEROS_PERFIL_IDS
from mappers.usuario import UsuarioMapper
from .base import Base


class GeneroPerfilRead(Base):
    id: str
    nome: str


class UsuarioCreate(Base):
    nome: str = Field(min_length=3, max_length=50)
    email: EmailStr
    senha: str = Field(min_length=8)


class UsuarioBaseRead(Base):
    id: int
    nome: str
    foto_perfil_url: Optional[str] = Field(
        default=None, validation_alias="foto_perfil_path"
    )
    data_criacao: datetime
    sobre_mim: Optional[str] = None
    generos_favoritos: list[GeneroPerfilRead] = Field(default_factory=list)

    @field_serializer("foto_perfil_url", when_used="json-unless-none")
    def adicionar_url_base_em_foto_perfil_url(self, foto_perfil_url: str):
        return UsuarioMapper.map_foto_perfil(foto_perfil_url)


class UsuarioPublicoRead(UsuarioBaseRead):
    pass


class UsuarioRead(UsuarioBaseRead):
    email: EmailStr


class UsuarioUpdate(Base):
    nome: Optional[str] = Field(default=None, min_length=3, max_length=50)
    email: Optional[EmailStr] = Field(default=None)
    senha: Optional[str] = Field(default=None, min_length=8)
    senha_atual: Optional[str] = Field(default=None)
    sobre_mim: Optional[str] = Field(default=None, max_length=500)
    generos_favoritos: Optional[list[str]] = Field(default=None, max_length=10)

    @field_validator("sobre_mim", mode="before")
    @classmethod
    def normalizar_sobre_mim(cls, value):
        if value is None:
            return None
        if not isinstance(value, str):
            return value
        texto = value.strip()
        return texto or None

    @field_validator("generos_favoritos")
    @classmethod
    def validar_generos_favoritos(cls, value):
        if value is None:
            return None
        if len(set(value)) != len(value):
            raise ValueError("Não repita gêneros favoritos")
        generos_invalidos = set(value) - GENEROS_PERFIL_IDS
        if generos_invalidos:
            raise ValueError("Um ou mais gêneros favoritos são inválidos")
        return value

    @model_validator(mode="after")
    def exigir_senha_atual_para_alterar_credenciais(self):
        if (self.email is not None or self.senha is not None) and not self.senha_atual:
            raise ValueError("Informe sua senha atual para alterar e-mail ou senha")
        return self
