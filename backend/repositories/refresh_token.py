from typing import Annotated

from fastapi import Depends
from sqlalchemy import delete, select, update

from database import SessionDep
from models import RefreshToken
from utils import get_now_datetime_utc


class RefreshTokenRepository:
    def __init__(self, session: SessionDep):
        self.session = session

    def criar(self, refresh_token: RefreshToken) -> RefreshToken:
        self.session.add(refresh_token)
        self.session.flush()
        return refresh_token

    def buscar_por_jti(self, jti: str) -> RefreshToken | None:
        statement = (
            select(RefreshToken).where(RefreshToken.jti == jti).with_for_update()
        )
        return self.session.scalar(statement)

    def revogar(
        self, refresh_token: RefreshToken, substituido_por_jti: str | None = None
    ) -> None:
        refresh_token.revogado_em = get_now_datetime_utc()
        refresh_token.substituido_por_jti = substituido_por_jti
        self.session.flush()

    def revogar_familia(self, familia_id: str) -> None:
        self.session.execute(
            update(RefreshToken)
            .where(
                RefreshToken.familia_id == familia_id,
                RefreshToken.revogado_em.is_(None),
            )
            .values(revogado_em=get_now_datetime_utc())
        )
        self.session.flush()

    def revogar_todos_usuario(self, usuario_id: int) -> None:
        self.session.execute(
            update(RefreshToken)
            .where(
                RefreshToken.usuario_id == usuario_id,
                RefreshToken.revogado_em.is_(None),
            )
            .values(revogado_em=get_now_datetime_utc())
        )
        self.session.flush()

    def familia_ativa(self, familia_id: str, usuario_id: int) -> bool:
        statement = (
            select(RefreshToken.jti)
            .where(
                RefreshToken.familia_id == familia_id,
                RefreshToken.usuario_id == usuario_id,
                RefreshToken.revogado_em.is_(None),
                RefreshToken.expira_em > get_now_datetime_utc(),
            )
            .limit(1)
        )
        return self.session.scalar(statement) is not None

    def remover_expirados(self) -> int:
        result = self.session.execute(
            delete(RefreshToken).where(RefreshToken.expira_em <= get_now_datetime_utc())
        )
        self.session.flush()
        return result.rowcount or 0


RefreshTokenRepositoryDep = Annotated[
    RefreshTokenRepository, Depends(RefreshTokenRepository)
]
