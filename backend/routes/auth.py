from fastapi import APIRouter, Request

from auth import CurrentUsuarioDep
from schemas.auth import LoginInput, RefreshTokenInput, TokenResponse
from schemas.usuario import UsuarioRead
from services import AuthServiceDep

auth_router = APIRouter(prefix="/auth", tags=["auth"])


@auth_router.post("/login", response_model=TokenResponse)
def login(dados: LoginInput, request: Request, auth_service: AuthServiceDep):
    """
    Autentica o usuário com email e senha.
    Retorna os JWTs de acesso e refresh em caso de sucesso.
    """
    ip_address = request.client.host if request.client else "unknown"
    tokens = auth_service.autenticar(dados, ip_address)
    return TokenResponse(**tokens)


@auth_router.post("/refresh", response_model=TokenResponse)
def refresh(dados: RefreshTokenInput, auth_service: AuthServiceDep):
    """Renova o access token usando um refresh token válido."""
    return TokenResponse(**auth_service.refresh(dados.refresh_token))


@auth_router.post("/logout")
def logout(dados: RefreshTokenInput, auth_service: AuthServiceDep):
    """Revoga a família associada ao refresh token informado."""
    auth_service.logout(dados.refresh_token)
    return {"detail": "Logout realizado com sucesso"}


@auth_router.get("/me", response_model=UsuarioRead)
def me(usuario_atual: CurrentUsuarioDep):
    """Retorna os dados do usuário autenticado."""
    return usuario_atual
