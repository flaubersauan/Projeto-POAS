from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError
from typing import Annotated

from database import SessionDep
from models import Usuario
from repositories import RefreshTokenRepositoryDep
from .jwt import decode_access_token

# Esquema Bearer — extrai o token do header "Authorization: Bearer <token>"
bearer_scheme = HTTPBearer()


def get_current_usuario(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(bearer_scheme)],
    session: SessionDep,
    refresh_token_repository: RefreshTokenRepositoryDep,
) -> Usuario:
    """
    Dependência que valida o JWT e retorna o usuário autenticado.
    Levanta HTTP 401 em caso de token inválido/expirado ou usuário inexistente.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Credenciais inválidas ou expiradas",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = decode_access_token(credentials.credentials)
        usuario_id: str | None = payload.get("sub")
        if usuario_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception from None

    try:
        usuario_id_int = int(usuario_id)
    except (TypeError, ValueError):
        raise credentials_exception from None

    usuario = session.get(Usuario, usuario_id_int)
    if usuario is None or payload.get("tv") != usuario.token_version:
        raise credentials_exception

    familia_id = payload.get("fam")
    # Access tokens issued before family tracking remain valid until their short expiry.
    if familia_id is not None and (
        not isinstance(familia_id, str)
        or not refresh_token_repository.familia_ativa(familia_id, usuario.id)
    ):
        raise credentials_exception

    return usuario


# Tipo anotado para injetar nas rotas protegidas
CurrentUsuarioDep = Annotated[Usuario, Depends(get_current_usuario)]
