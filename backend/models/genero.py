from typing import TYPE_CHECKING

from sqlalchemy import BigInteger, Column, ForeignKey, String, Table
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base

if TYPE_CHECKING:
    from .usuario import Usuario


usuario_genero = Table(
    "usuario_genero",
    Base.metadata,
    Column(
        "usuario_id",
        BigInteger,
        ForeignKey("usuario.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column(
        "genero_id",
        String(40),
        ForeignKey("genero_perfil.id", ondelete="CASCADE"),
        primary_key=True,
    ),
)


class GeneroPerfil(Base):
    __tablename__ = "genero_perfil"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    nome: Mapped[str] = mapped_column(String(80), nullable=False, unique=True)
    usuarios: Mapped[list["Usuario"]] = relationship(
        secondary=usuario_genero, back_populates="generos_favoritos"
    )
