from typing import Annotated
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import Depends, HTTPException, status
from jose import JWTError

from auth import (
    create_access_token,
    create_refresh_token,
    decode_refresh_token,
    verify_password,
)
from database import SessionDep
from models import RefreshToken
from repositories import RefreshTokenRepositoryDep, UsuarioRepositoryDep
from schemas.auth import LoginInput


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
            data={"sub": str(usuario.id), "tv": usuario.token_version}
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

    def _rejeitar_apos_revogar_familia(self, familia_id: str) -> None:
        """Confirma revogação familiar antes do 401 para sobreviver ao rollback HTTP."""
        self.refresh_token_repository.revogar_familia(familia_id)
        self.session.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token inválido ou reutilizado",
        )

    def autenticar(self, dados: LoginInput) -> dict:
        usuario = self.usuario_repository.get_usuario_by_email(dados.email)

        if not usuario or not verify_password(dados.senha, usuario.senha_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Email ou senha incorretos",
                headers={"WWW-Authenticate": "Bearer"},
            )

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

        if registro.revogado_em is not None or registro.substituido_por_jti is not None:
            self._rejeitar_apos_revogar_familia(registro.familia_id)

        if registro.familia_id != familia_id or registro.usuario_id != usuario_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token inválido",
            )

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
