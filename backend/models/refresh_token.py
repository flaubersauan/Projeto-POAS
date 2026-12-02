from datetime import datetime

from sqlalchemy import BigInteger, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from utils import get_now_datetime_utc
from .base import Base


class RefreshToken(Base):
    __tablename__ = "refresh_token"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    jti: Mapped[str] = mapped_column(
        String(36), unique=True, index=True, nullable=False
    )
    familia_id: Mapped[str] = mapped_column(String(36), index=True, nullable=False)
    usuario_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("usuario.id", name="fk_refresh_token_usuario", ondelete="CASCADE"),
        nullable=False,
    )
    expira_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revogado_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    substituido_por_jti: Mapped[str | None] = mapped_column(String(36))
    data_criacao: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), insert_default=get_now_datetime_utc, nullable=False
    )
