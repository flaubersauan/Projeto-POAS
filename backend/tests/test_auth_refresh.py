from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from threading import Barrier, Lock
from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from jose import jwt

from auth import decode_access_token, decode_refresh_token, get_password_hash
from auth.dependencies import get_current_usuario
from auth.jwt import REFRESH_SECRET_KEY
from exceptions import EntityNotFoundException
from services.auth import AuthService
from schemas.auth import LoginInput
from utils import get_now_datetime_utc


class SharedRefreshTokens:
    def __init__(self):
        self.records = {}
        self.locks = {}
        self.guard = Lock()

    def lock_for(self, jti):
        with self.guard:
            return self.locks.setdefault(jti, Lock())


class FakeSession:
    def __init__(self):
        self.held_locks = []

    def hold(self, lock):
        if lock not in self.held_locks:
            self.held_locks.append(lock)

    def commit(self):
        while self.held_locks:
            self.held_locks.pop().release()


class FakeRefreshTokenRepository:
    def __init__(self, shared, session):
        self.shared = shared
        self.session = session

    def criar(self, registro):
        self.shared.records[registro.jti] = registro
        return registro

    def buscar_por_jti(self, jti):
        lock = self.shared.lock_for(jti)
        lock.acquire()
        self.session.hold(lock)
        return self.shared.records.get(jti)

    def revogar(self, registro, substituido_por_jti=None):
        registro.revogado_em = get_now_datetime_utc()
        registro.substituido_por_jti = substituido_por_jti

    def revogar_familia(self, familia_id):
        for registro in self.shared.records.values():
            if registro.familia_id == familia_id and registro.revogado_em is None:
                registro.revogado_em = get_now_datetime_utc()

    def familia_ativa(self, familia_id, usuario_id):
        return any(
            registro.familia_id == familia_id
            and registro.usuario_id == usuario_id
            and registro.revogado_em is None
            and registro.expira_em > get_now_datetime_utc()
            for registro in self.shared.records.values()
        )


class FakeUsuarioRepository:
    def __init__(self, usuario):
        self.usuario = usuario

    def get_usuario(self, usuario_id):
        return self.usuario if self.usuario.id == usuario_id else None

    def get_usuario_by_email(self, email):
        return self.usuario if self.usuario.email == email else None


def create_service(shared, usuario):
    session = FakeSession()
    repository = FakeRefreshTokenRepository(shared, session)
    service = AuthService(FakeUsuarioRepository(usuario), repository, session)
    return service, session


def create_refresh_family():
    shared = SharedRefreshTokens()
    usuario = SimpleNamespace(id=42, token_version=0)
    service, session = create_service(shared, usuario)
    tokens = service._emitir_tokens(usuario, "test-family")
    session.commit()
    return shared, usuario, tokens


def test_login_issues_access_and_refresh_tokens():
    shared = SharedRefreshTokens()
    usuario = SimpleNamespace(
        id=42,
        email="login@example.com",
        senha_hash=get_password_hash("valid-password"),
        token_version=0,
    )
    service, _session = create_service(shared, usuario)

    tokens = service.autenticar(
        LoginInput(email=usuario.email, senha="valid-password"),
        "192.0.2.1",
    )

    assert decode_access_token(tokens["access_token"])["sub"] == str(usuario.id)
    assert decode_refresh_token(tokens["refresh_token"])["sub"] == str(usuario.id)
    assert len(shared.records) == 1


def refresh_and_commit(service, session, token):
    try:
        return service.refresh(token)
    finally:
        session.commit()


def test_parallel_refreshes_reuse_the_single_active_successor():
    shared, usuario, tokens = create_refresh_family()
    worker_count = 8
    barrier = Barrier(worker_count)

    def refresh_once(_):
        service, session = create_service(shared, usuario)
        barrier.wait()
        return refresh_and_commit(service, session, tokens["refresh_token"])

    with ThreadPoolExecutor(max_workers=worker_count) as executor:
        responses = list(executor.map(refresh_once, range(worker_count)))

    payloads = [decode_refresh_token(item["refresh_token"]) for item in responses]
    assert len({payload["jti"] for payload in payloads}) == 1
    assert all(item["access_token"] for item in responses)
    assert (
        sum(registro.revogado_em is None for registro in shared.records.values()) == 1
    )


def test_reuse_outside_grace_revokes_the_family():
    shared, usuario, tokens = create_refresh_family()
    service, session = create_service(shared, usuario)
    service.refresh(tokens["refresh_token"])
    session.commit()

    payload = decode_refresh_token(tokens["refresh_token"])
    shared.records[payload["jti"]].revogado_em = get_now_datetime_utc() - timedelta(
        seconds=11
    )
    service, session = create_service(shared, usuario)

    with pytest.raises(HTTPException) as error:
        refresh_and_commit(service, session, tokens["refresh_token"])

    assert error.value.status_code == 401
    assert all(registro.revogado_em is not None for registro in shared.records.values())


def test_naive_revocation_timestamp_is_normalized_to_utc():
    shared, usuario, tokens = create_refresh_family()
    service, session = create_service(shared, usuario)
    first = service.refresh(tokens["refresh_token"])
    session.commit()

    payload = decode_refresh_token(tokens["refresh_token"])
    registro = shared.records[payload["jti"]]
    registro.revogado_em = registro.revogado_em.replace(tzinfo=None)
    service, session = create_service(shared, usuario)
    second = refresh_and_commit(service, session, tokens["refresh_token"])

    assert (
        decode_refresh_token(first["refresh_token"])["jti"]
        == decode_refresh_token(second["refresh_token"])["jti"]
    )
    assert (
        sum(registro.revogado_em is None for registro in shared.records.values()) == 1
    )


def test_logout_revocation_is_not_tolerated():
    shared, usuario, tokens = create_refresh_family()
    service, session = create_service(shared, usuario)
    service.logout(tokens["refresh_token"])
    session.commit()
    service, session = create_service(shared, usuario)

    with pytest.raises(HTTPException) as error:
        refresh_and_commit(service, session, tokens["refresh_token"])

    assert error.value.status_code == 401
    assert all(registro.revogado_em is not None for registro in shared.records.values())


def test_logout_invalidates_access_token_for_its_family_immediately():
    shared, usuario, tokens = create_refresh_family()
    payload = decode_access_token(tokens["access_token"])
    credentials = SimpleNamespace(
        credentials=tokens["access_token"],
        scheme="Bearer",
    )
    user_session = SimpleNamespace(get=lambda model, user_id: usuario)
    repository = FakeRefreshTokenRepository(shared, FakeSession())

    assert get_current_usuario(credentials, user_session, repository) is usuario

    service, session = create_service(shared, usuario)
    service.logout(tokens["refresh_token"])
    session.commit()

    assert payload["fam"] == "test-family"
    with pytest.raises(HTTPException) as error:
        get_current_usuario(credentials, user_session, repository)

    assert error.value.status_code == 401


@pytest.mark.parametrize("invalid_kind", ["malformed", "expired", "other_user"])
def test_invalid_expired_and_mismatched_refresh_tokens_return_401(invalid_kind):
    shared, usuario, tokens = create_refresh_family()
    payload = decode_refresh_token(tokens["refresh_token"])
    if invalid_kind == "malformed":
        token = "not-a-jwt"
    else:
        if invalid_kind == "expired":
            payload["exp"] = int(datetime.now(timezone.utc).timestamp()) - 1
        else:
            payload["sub"] = "999"
        token = jwt.encode(payload, REFRESH_SECRET_KEY, algorithm="HS256")

    service, session = create_service(shared, usuario)
    with pytest.raises(HTTPException) as error:
        refresh_and_commit(service, session, token)

    assert error.value.status_code == 401
    assert (
        sum(registro.revogado_em is None for registro in shared.records.values()) == 1
    )


def test_concurrent_response_rebuilds_expiration_of_successor():
    shared, usuario, tokens = create_refresh_family()
    service, session = create_service(shared, usuario)
    first = service.refresh(tokens["refresh_token"])
    session.commit()

    service, session = create_service(shared, usuario)
    second = refresh_and_commit(service, session, tokens["refresh_token"])
    first_payload = decode_refresh_token(first["refresh_token"])
    second_payload = decode_refresh_token(second["refresh_token"])

    assert first_payload["jti"] == second_payload["jti"]
    assert first_payload["exp"] == second_payload["exp"]
