from typing import Optional, TYPE_CHECKING
from sqlalchemy import BigInteger, ForeignKey, DateTime, String, Date
from sqlalchemy.orm import Mapped, mapped_column, relationship
from datetime import datetime, date

from utils import get_now_datetime_utc
from .base import Base

if TYPE_CHECKING:
    from .conteudo import Conteudo


class Serie(Base):
    """Cache mínimo de metadados TMDB de uma serie associada a um conteudo.

    Args:
        conteudo_id: Identificador do conteudo associado e chave primaria.
        titulo: Titulo principal da serie.
        titulo_original: Titulo original da serie.
        status: Status atual da serie.
        capa: Caminho ou URL da imagem de capa, quando houver.
        banner: Caminho ou URL da imagem de banner, quando houver.
        data_lancamento: Data de lancamento da serie, quando conhecida.
        data_atualizacao: Data e hora da ultima sincronizacao bem-sucedida.
        conteudo: Relacionamento com o conteudo associado.
    """

    __tablename__ = "serie"

    # id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    conteudo_id: Mapped[int] = mapped_column(
        ForeignKey("conteudo.id", name="fk_serie_conteudo", ondelete="CASCADE"),
        primary_key=True,
    )
    titulo: Mapped[str] = mapped_column(String(255), nullable=False)
    titulo_original: Mapped[str] = mapped_column(String(255), nullable=False)
    status: Mapped[str] = mapped_column(String(255), nullable=False)
    capa: Mapped[Optional[str]] = mapped_column(String(255))
    banner: Mapped[Optional[str]] = mapped_column(String(255))
    data_lancamento: Mapped[Optional[date]] = mapped_column(Date)
    data_atualizacao: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        insert_default=get_now_datetime_utc,
        onupdate=get_now_datetime_utc,
        nullable=False,
    )

    conteudo: Mapped["Conteudo"] = relationship(back_populates="serie")
