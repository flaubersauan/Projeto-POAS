from typing import Annotated, NoReturn
from datetime import datetime, timedelta, timezone
import logging
import os
from uuid import uuid4

from fastapi import Depends, HTTPException, status
from jose import JWTError

from auth import (
    create_access_token,
    create_refresh_token,
    create_refresh_token_for_existing,
    decode_refresh_token,
    verify_password,
)
from database import SessionDep
from models import RefreshToken
from repositories import RefreshTokenRepositoryDep, UsuarioRepositoryDep
from schemas.auth import LoginInput
from utils import get_now_datetime_utc
from auth.login_limiter import login_attempt_limiter

REFRESH_REUSE_GRACE_SECONDS = int(os.getenv("REFRESH_REUSE_GRACE_SECONDS", "10"))
if REFRESH_REUSE_GRACE_SECONDS < 0:
    raise ValueError("REFRESH_REUSE_GRACE_SECONDS não pode ser negativo")

logger = logging.getLogger(__name__)


class AuthService:
    def __init__(
        self,
        usuario_repository: UsuarioRepositoryDep,
        refresh_token_repository: RefreshTokenRepositoryDep,
        session: SessionDep,
    ):
        self.usuario_repository = usuario_repository
        self.refresh_token_repository = refresh_token_repository
        self.session = session

    def _emitir_tokens(self, usuario, familia_id: str) -> dict:
        access_token = create_access_token(
            data={
                "sub": str(usuario.id),
                "tv": usuario.token_version,
                "fam": familia_id,
            }
        )
        refresh_token = create_refresh_token(
            data={"sub": str(usuario.id), "fam": familia_id}
        )
        payload = decode_refresh_token(refresh_token)
        self.refresh_token_repository.criar(
            RefreshToken(
                jti=payload["jti"],
                familia_id=familia_id,
                usuario_id=usuario.id,
                expira_em=datetime.fromtimestamp(payload["exp"], timezone.utc),
            )
        )
        return {"access_token": access_token, "refresh_token": refresh_token}

    def _rejeitar_apos_revogar_familia(self, familia_id: str) -> NoReturn:
        """Confirma revogação familiar antes do 401 para sobreviver ao rollback HTTP."""
        self.refresh_token_repository.revogar_familia(familia_id)
        self.session.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token inválido ou reutilizado",
        )

    def autenticar(self, dados: LoginInput, ip_address: str) -> dict:
        login_attempt_limiter.check_and_record(ip_address, str(dados.email))
        usuario = self.usuario_repository.get_usuario_by_email(dados.email)

        if not usuario or not verify_password(dados.senha, usuario.senha_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Email ou senha incorretos",
                headers={"WWW-Authenticate": "Bearer"},
            )

        login_attempt_limiter.registrar_sucesso(str(dados.email))
        return self._emitir_tokens(usuario, str(uuid4()))

    def refresh(self, refresh_token: str) -> dict:
        try:
            payload = decode_refresh_token(refresh_token)
            jti = payload.get("jti")
            familia_id = payload.get("fam")
            usuario_id = int(payload["sub"])
        except (JWTError, KeyError, TypeError, ValueError):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token inválido ou expirado",
            )

        if not jti or not familia_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token inválido",
            )

        registro = self.refresh_token_repository.buscar_por_jti(jti)
        if registro is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token inválido",
            )

        if registro.familia_id != familia_id or registro.usuario_id != usuario_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token inválido",
            )

        if registro.substituido_por_jti is not None:
            revogado_em = registro.revogado_em
            if revogado_em is not None and revogado_em.tzinfo is None:
                revogado_em = revogado_em.replace(tzinfo=timezone.utc)
            elif revogado_em is not None:
                revogado_em = revogado_em.astimezone(timezone.utc)

            agora = get_now_datetime_utc()
            dentro_da_janela = revogado_em is not None and timedelta(
                0
            ) <= agora - revogado_em <= timedelta(seconds=REFRESH_REUSE_GRACE_SECONDS)
            if dentro_da_janela:
                sucessor = self.refresh_token_repository.buscar_por_jti(
                    registro.substituido_por_jti
                )
                if (
                    sucessor is None
                    or sucessor.familia_id != registro.familia_id
                    or sucessor.usuario_id != registro.usuario_id
                    or sucessor.revogado_em is not None
                    or sucessor.substituido_por_jti is not None
                ):
                    self._rejeitar_apos_revogar_familia(registro.familia_id)

                expira_em = sucessor.expira_em
                if expira_em.tzinfo is None:
                    expira_em = expira_em.replace(tzinfo=timezone.utc)
                else:
                    expira_em = expira_em.astimezone(timezone.utc)
                if expira_em <= agora:
                    self._rejeitar_apos_revogar_familia(registro.familia_id)

                usuario = self.usuario_repository.get_usuario(registro.usuario_id)
                if usuario is None:
                    self._rejeitar_apos_revogar_familia(registro.familia_id)

                logger.info("Tolerated concurrent refresh-token reuse")
                return {
                    "access_token": create_access_token(
                        data={
                            "sub": str(usuario.id),
                            "tv": usuario.token_version,
                            "fam": registro.familia_id,
                        }
                    ),
                    # The successor's persisted JTI keeps all concurrent responses on
                    # one active family branch without storing its JWT in clear text.
                    "refresh_token": create_refresh_token_for_existing(
                        data={
                            "sub": str(usuario.id),
                            "fam": registro.familia_id,
                        },
                        jti=sucessor.jti,
                        expires_at=expira_em,
                    ),
                }

            self._rejeitar_apos_revogar_familia(registro.familia_id)

        if registro.revogado_em is not None:
            self._rejeitar_apos_revogar_familia(registro.familia_id)

        usuario = self.usuario_repository.get_usuario(registro.usuario_id)
        if usuario is None:
            self._rejeitar_apos_revogar_familia(registro.familia_id)

        tokens = self._emitir_tokens(usuario, registro.familia_id)
        novo_payload = decode_refresh_token(tokens["refresh_token"])
        self.refresh_token_repository.revogar(registro, novo_payload["jti"])
        return tokens

    def logout(self, refresh_token: str) -> None:
        try:
            payload = decode_refresh_token(refresh_token)
        except JWTError:
            return

        familia_id = payload.get("fam")
        if familia_id:
            self.refresh_token_repository.revogar_familia(familia_id)


AuthServiceDep = Annotated[AuthService, Depends(AuthService)]
