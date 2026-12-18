import magic
import os
from typing import Annotated
from fastapi import Depends, HTTPException, UploadFile, status
from pathlib import Path
from uuid import uuid4

from auth import get_password_hash, verify_password
from constants import STORAGE
from models import Usuario
from schemas.usuario import UsuarioCreate, UsuarioUpdate
from schemas.pagination.cursor import CursorPagination
from repositories import RefreshTokenRepositoryDep, UsuarioRepositoryDep
from exceptions import (
    EntityNotFoundException,
    ConflictException,
    UnsupportedMediaTypeException,
)

MAX_IMAGEM_PERFIL_BYTES = 5 * 1024 * 1024


def salvar_imagem(imagem: UploadFile) -> str:
    "Salva a imagem no storage e retorna o caminho para ela"
    TIPOS_PERMITIDOS = ["image/png", "image/jpeg", "image/webp"]
    EXTENSOES_PERMITIDAS = [".jpg", ".jpeg", ".png", ".webp"]

    try:
        conteudo = imagem.file.read(MAX_IMAGEM_PERFIL_BYTES + 1)
    except OSError as exc:
        raise RuntimeError("Não foi possível ler a imagem enviada") from exc

    if len(conteudo) > MAX_IMAGEM_PERFIL_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail="A imagem deve ter no máximo 5 MiB",
        )

    mime_type = magic.from_buffer(conteudo[:2048], mime=True)
    if mime_type not in TIPOS_PERMITIDOS:
        raise UnsupportedMediaTypeException(
            f"Tipo {mime_type} não suportado, use JPEG, PNG ou WebP"
        )

    extensao = Path(imagem.filename or "").suffix.lower()
    if extensao not in EXTENSOES_PERMITIDAS:
        raise UnsupportedMediaTypeException(
            f"Extensão {extensao} não suportada, use .jpg, .jpeg, .png ou .webp"
        )

    caminho = Path(STORAGE)
    nome_arquivo = uuid4().hex + extensao

    caminho_arquivo = caminho.joinpath(Path(nome_arquivo))

    try:
        with open(caminho_arquivo, "wb") as arquivo:
            arquivo.write(conteudo)
    except OSError as exc:
        deletar_imagem(str(caminho_arquivo))
        raise RuntimeError("Não foi possível salvar a imagem") from exc

    return str(caminho_arquivo)


def deletar_imagem(path: str):
    if path and os.path.exists(path):
        try:
            os.remove(path)
        except FileNotFoundError:
            print(f"Arquivo não encontrado: {path}")
        except OSError:
            print("Erro ao deletar imagem no caminho:", path)


class UsuarioService:
    def __init__(
        self,
        usuario_repository: UsuarioRepositoryDep,
        refresh_token_repository: RefreshTokenRepositoryDep,
    ):
        self.usuario_repository = usuario_repository
        self.refresh_token_repository = refresh_token_repository

    def get_usuario(self, id: int) -> Usuario:
        usuario = self.usuario_repository.get_usuario(id)
        if not usuario:
            raise EntityNotFoundException("Usuário", id)

        return usuario

    def get_usuario_by_email(self, email: str) -> Usuario | None:
        usuario = self.usuario_repository.get_usuario_by_email(email)

        return usuario

    def create_usuario(self, usuario_data: UsuarioCreate) -> Usuario:
        if self.usuario_repository.get_usuario_by_email(usuario_data.email):
            raise ConflictException("Já existe um usuário cadastrado com esse email")

        usuario = Usuario(
            nome=usuario_data.nome,
            email=usuario_data.email,
            senha_hash=get_password_hash(usuario_data.senha),
        )

        return self.usuario_repository.create_usuario(usuario)

    def delete_usuario(self, id: int):
        usuario = self.usuario_repository.get_usuario(id)
        caminho_foto = usuario.foto_perfil_path

        self.usuario_repository.delete_usuario(usuario)

        try:
            deletar_imagem(caminho_foto)
        except Exception:
            raise

    def update_usuario(self, id: int, usuario_data: UsuarioUpdate) -> Usuario:
        usuario = self.get_usuario(id)
        email_novo = usuario_data.email
        senha_nova = usuario_data.senha
        alterar_senha = senha_nova is not None
        alterar_credenciais = email_novo is not None or alterar_senha

        if alterar_credenciais and not verify_password(
            usuario_data.senha_atual or "", usuario.senha_hash
        ):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Senha atual incorreta",
                headers={"WWW-Authenticate": "Bearer"},
            )

        alterar_email = False
        if email_novo is not None and email_novo != usuario.email:
            if self.get_usuario_by_email(email_novo):
                raise ConflictException(
                    "Já existe um usuário cadastrado com esse email"
                )
            usuario.email = email_novo
            alterar_email = True
        if usuario_data.nome:
            usuario.nome = usuario_data.nome
        if senha_nova is not None:
            usuario.senha_hash = get_password_hash(senha_nova)
        if "sobre_mim" in usuario_data.model_fields_set:
            usuario.sobre_mim = usuario_data.sobre_mim
        if "generos_favoritos" in usuario_data.model_fields_set:
            genero_ids = usuario_data.generos_favoritos or []
            generos = self.usuario_repository.get_generos_perfil(genero_ids)
            generos_por_id = {genero.id: genero for genero in generos}
            if len(generos_por_id) != len(genero_ids):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Um ou mais gêneros favoritos são inválidos",
                )
            usuario.generos_favoritos = [
                generos_por_id[genero_id] for genero_id in genero_ids
            ]

        if alterar_email or alterar_senha:
            usuario.token_version += 1
            self.refresh_token_repository.revogar_todos_usuario(usuario.id)

        return self.usuario_repository.update_usuario(usuario)

    def update_foto_perfil(self, id: int, foto_perfil: UploadFile) -> Usuario:
        usuario = self.get_usuario(id)

        caminho_foto_antiga = usuario.foto_perfil_path
        caminho_foto_nova = salvar_imagem(foto_perfil)

        usuario.foto_perfil_path = caminho_foto_nova

        try:
            usuario = self.usuario_repository.update_foto_perfil(usuario)
        except Exception:
            deletar_imagem(caminho_foto_nova)
            raise
        deletar_imagem(caminho_foto_antiga)

        return usuario

    def list_usuarios(
        self, last_id: int, limit: int, busca: str | None
    ) -> tuple[list[Usuario], CursorPagination]:
        busca_normalizada = busca.strip() if busca else None
        usuarios, has_more = self.usuario_repository.list_usuarios(
            last_id, limit, busca_normalizada
        )

        cursor = usuarios[-1].id if usuarios else None

        paging = CursorPagination(cursor=cursor, has_more=has_more)

        return usuarios, paging


UsuarioServiceDep = Annotated[UsuarioService, Depends(UsuarioService)]
