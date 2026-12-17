from typing import Annotated
from sqlalchemy import select
from fastapi import Depends

from database import SessionDep
from models import GeneroPerfil, Usuario


class UsuarioRepository:
    def __init__(self, session: SessionDep):
        self.session = session

    def get_usuario(self, id: int) -> Usuario | None:
        usuario = self.session.get(Usuario, id)
        return usuario

    def get_usuario_by_email(self, email: str) -> Usuario | None:
        usuario = self.session.scalar(select(Usuario).where(Usuario.email == email))
        return usuario

    def get_generos_perfil(self, genero_ids: list[str]) -> list[GeneroPerfil]:
        if not genero_ids:
            return []
        return self.session.scalars(
            select(GeneroPerfil).where(GeneroPerfil.id.in_(genero_ids))
        ).all()

    def create_usuario(self, usuario: Usuario):
        self.session.add(usuario)
        self.session.flush()
        return usuario

    def delete_usuario(self, usuario: Usuario):
        self.session.delete(usuario)
        self.session.flush()

    def update_usuario(self, usuario: Usuario):
        self.session.flush()
        return usuario

    def update_foto_perfil(self, usuario: Usuario) -> Usuario:
        self.session.flush()
        return usuario

    def list_usuarios(
        self, last_id: int, limit: int, busca: str | None
    ) -> tuple[list[Usuario], bool]:
        "Retorna a lista de usuários e um booleano indicando se existem mais usuários"
        statement = select(Usuario).where(Usuario.id > last_id)
        if busca is not None:
            statement = statement.where(
                Usuario.nome.icontains(busca, autoescape=True, escape="\\")
            )
        usuarios = self.session.scalars(
            statement.order_by(Usuario.id).limit(limit + 1)
        ).all()
        has_more = len(usuarios) > limit

        return (usuarios[:limit] if has_more else usuarios), has_more


UsuarioRepositoryDep = Annotated[UsuarioRepository, Depends(UsuarioRepository)]
