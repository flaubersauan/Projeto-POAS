import pytest
from fastapi import HTTPException

from auth.login_limiter import LoginAttemptLimiter
from schemas.auth import LoginInput
from services.auth import AuthService


def test_login_limit_is_applied_per_normalized_email():
    limiter = LoginAttemptLimiter(
        max_attempts_per_email=2,
        max_attempts_per_ip=10,
        window_seconds=60,
    )

    limiter.check_and_record("192.0.2.1", "USER@example.com")
    limiter.check_and_record("192.0.2.2", "user@example.com")

    with pytest.raises(HTTPException) as error:
        limiter.check_and_record("192.0.2.3", "user@example.com")

    assert error.value.status_code == 429
    assert int(error.value.headers["Retry-After"]) > 0


def test_login_limit_is_applied_per_ip_across_different_emails():
    limiter = LoginAttemptLimiter(
        max_attempts_per_email=10,
        max_attempts_per_ip=2,
        window_seconds=60,
    )

    limiter.check_and_record("192.0.2.1", "one@example.com")
    limiter.check_and_record("192.0.2.1", "two@example.com")

    with pytest.raises(HTTPException) as error:
        limiter.check_and_record("192.0.2.1", "three@example.com")

    assert error.value.status_code == 429


def test_auth_service_enforces_login_limiter(monkeypatch):
    import importlib

    auth_module = importlib.import_module("services.auth")
    monkeypatch.setattr(
        auth_module,
        "login_attempt_limiter",
        LoginAttemptLimiter(
            max_attempts_per_email=1,
            max_attempts_per_ip=10,
            window_seconds=60,
        ),
    )

    class UsuarioRepository:
        def get_usuario_by_email(self, _email):
            return None

    service = AuthService(UsuarioRepository(), object(), object())
    dados = LoginInput(email="missing@example.com", senha="password123")

    with pytest.raises(HTTPException) as invalid_credentials:
        service.autenticar(dados, "192.0.2.1")
    with pytest.raises(HTTPException) as rate_limited:
        service.autenticar(dados, "192.0.2.1")

    assert invalid_credentials.value.status_code == 401
    assert rate_limited.value.status_code == 429
