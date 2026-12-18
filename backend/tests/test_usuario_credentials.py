from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from pydantic import ValidationError

from auth import get_password_hash, verify_password
from auth.dependencies import get_current_usuario
from auth.jwt import decode_access_token
from exceptions import ConflictException
from fastapi.security import HTTPAuthorizationCredentials
from schemas.usuario import UsuarioCreate, UsuarioUpdate
from services.auth import AuthService
from services.usuario import UsuarioService
from utils import get_now_datetime_utc


class FakeUsuarioRepository:
    def __init__(self, usuario):
        self.usuario = usuario

    def get_usuario(self, usuario_id):
        return self.usuario if self.usuario.id == usuario_id else None

    def get_usuario_by_email(self, email):
        return self.usuario if self.usuario.email == email else None

    def update_usuario(self, usuario):
        return usuario


class FakeRefreshTokenRepository:
    def __init__(self):
        self.revoked_user_ids = []

    def revogar_todos_usuario(self, usuario_id):
        self.revoked_user_ids.append(usuario_id)


class SharedRefreshTokenRepository:
    def __init__(self):
        self.records = {}

    def criar(self, registro):
        self.records[registro.jti] = registro

    def buscar_por_jti(self, jti):
        return self.records.get(jti)

    def revogar(self, registro, substituido_por_jti=None):
        registro.revogado_em = get_now_datetime_utc()
        registro.substituido_por_jti = substituido_por_jti

    def revogar_familia(self, familia_id):
        for registro in self.records.values():
            if registro.familia_id == familia_id and registro.revogado_em is None:
                registro.revogado_em = get_now_datetime_utc()

    def revogar_todos_usuario(self, usuario_id):
        for registro in self.records.values():
            if registro.usuario_id == usuario_id and registro.revogado_em is None:
                registro.revogado_em = get_now_datetime_utc()

    def familia_ativa(self, familia_id, usuario_id):
        return any(
            registro.familia_id == familia_id
            and registro.usuario_id == usuario_id
            and registro.revogado_em is None
            and registro.expira_em > get_now_datetime_utc()
            for registro in self.records.values()
        )


class FakeSession:
    def __init__(self, usuario):
        self.usuario = usuario

    def get(self, _model, usuario_id):
        return self.usuario if self.usuario.id == usuario_id else None

    def commit(self):
        pass


def create_usuario_service():
    usuario = SimpleNamespace(
        id=42,
        nome="Paulo",
        email="paulo@example.com",
        senha_hash=get_password_hash("current-password"),
        token_version=3,
    )
    refresh_tokens = FakeRefreshTokenRepository()
    service = UsuarioService(FakeUsuarioRepository(usuario), refresh_tokens)
    return service, usuario, refresh_tokens


@pytest.mark.parametrize(
    "fields",
    [
        {"senha": "new-password"},
        {"email": "novo@example.com"},
    ],
)
def test_credential_updates_require_current_password(fields):
    with pytest.raises(ValidationError):
        UsuarioUpdate(**fields)


def test_create_user_rejects_duplicate_email():
    service, usuario, _refresh_tokens = create_usuario_service()

    with pytest.raises(ConflictException, match="Já existe um usuário"):
        service.create_usuario(
            UsuarioCreate(
                nome="Outra pessoa",
                email=usuario.email,
                senha="new-password",
            )
        )


def test_wrong_current_password_does_not_change_credentials_or_sessions():
    service, usuario, refresh_tokens = create_usuario_service()
    update = UsuarioUpdate(
        senha="new-password",
        senha_atual="incorrect-password",
    )

    with pytest.raises(HTTPException) as error:
        service.update_usuario(usuario.id, update)

    assert error.value.status_code == 401
    assert usuario.token_version == 3
    assert verify_password("current-password", usuario.senha_hash)
    assert refresh_tokens.revoked_user_ids == []


def test_password_change_invalidates_access_and_refresh_sessions():
    service, usuario, refresh_tokens = create_usuario_service()
    update = UsuarioUpdate(
        email="novo@example.com",
        senha="new-password",
        senha_atual="current-password",
    )

    updated = service.update_usuario(usuario.id, update)

    assert updated.token_version == 4
    assert updated.email == "novo@example.com"
    assert verify_password("new-password", updated.senha_hash)
    assert refresh_tokens.revoked_user_ids == [usuario.id]


def test_non_credential_profile_update_does_not_revoke_sessions():
    service, usuario, refresh_tokens = create_usuario_service()

    updated = service.update_usuario(usuario.id, UsuarioUpdate(nome="Novo nome"))

    assert updated.nome == "Novo nome"
    assert updated.token_version == 3
    assert refresh_tokens.revoked_user_ids == []


def test_password_change_invalidates_existing_access_and_refresh_tokens():
    usuario = SimpleNamespace(
        id=42,
        nome="Paulo",
        email="paulo@example.com",
        senha_hash=get_password_hash("current-password"),
        token_version=3,
    )
    usuario_repository = FakeUsuarioRepository(usuario)
    refresh_tokens = SharedRefreshTokenRepository()
    session = FakeSession(usuario)
    auth_service = AuthService(usuario_repository, refresh_tokens, session)
    old_tokens = auth_service._emitir_tokens(usuario, "existing-family")

    usuario_service = UsuarioService(usuario_repository, refresh_tokens)
    usuario_service.update_usuario(
        usuario.id,
        UsuarioUpdate(
            senha="new-password",
            senha_atual="current-password",
        ),
    )

    assert usuario.token_version == 4
    assert decode_access_token(old_tokens["access_token"])["tv"] == 3
    credentials = HTTPAuthorizationCredentials(
        scheme="Bearer", credentials=old_tokens["access_token"]
    )
    with pytest.raises(HTTPException) as access_error:
        get_current_usuario(credentials, session, refresh_tokens)
    with pytest.raises(HTTPException) as refresh_error:
        auth_service.refresh(old_tokens["refresh_token"])

    assert access_error.value.status_code == 401
    assert refresh_error.value.status_code == 401
    assert all(
        registro.revogado_em is not None for registro in refresh_tokens.records.values()
    )
