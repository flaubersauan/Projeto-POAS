import importlib.util
from datetime import datetime, timezone
from pathlib import Path
from types import SimpleNamespace

import pytest
from pydantic import ValidationError

from catalogos import GENEROS_PERFIL
from schemas.usuario import UsuarioPublicoRead, UsuarioUpdate
from services.usuario import UsuarioService


class FakeUsuarioRepository:
    def __init__(self, usuario):
        self.usuario = usuario
        self.generos = {
            id: SimpleNamespace(id=id, nome=nome) for id, nome in GENEROS_PERFIL
        }

    def get_usuario(self, usuario_id):
        return self.usuario if self.usuario.id == usuario_id else None

    def get_usuario_by_email(self, _email):
        return None

    def get_generos_perfil(self, genero_ids):
        return [self.generos[id] for id in genero_ids if id in self.generos]

    def update_usuario(self, usuario):
        return usuario


class FakeRefreshTokenRepository:
    def revogar_todos_usuario(self, _usuario_id):
        raise AssertionError("Profile-only updates must not revoke sessions")


def create_usuario_service():
    usuario = SimpleNamespace(
        id=1,
        nome="Ana",
        email="ana@example.com",
        senha_hash="password-hash",
        token_version=0,
        sobre_mim=None,
        generos_favoritos=[],
    )
    repository = FakeUsuarioRepository(usuario)
    return UsuarioService(repository, FakeRefreshTokenRepository()), usuario


def test_profile_update_persists_about_and_canonical_genres():
    service, usuario = create_usuario_service()

    updated = service.update_usuario(
        usuario.id,
        UsuarioUpdate(
            sobre_mim="  Gosto de cinema  ",
            generos_favoritos=["drama", "ficcao_cientifica"],
        ),
    )

    assert updated.sobre_mim == "Gosto de cinema"
    assert [genero.id for genero in updated.generos_favoritos] == [
        "drama",
        "ficcao_cientifica",
    ]


def test_profile_update_can_clear_about_and_favorite_genres():
    service, usuario = create_usuario_service()
    usuario.sobre_mim = "Texto anterior"
    usuario.generos_favoritos = [SimpleNamespace(id="drama", nome="Drama")]

    updated = service.update_usuario(
        usuario.id,
        UsuarioUpdate(sobre_mim=None, generos_favoritos=[]),
    )

    assert updated.sobre_mim is None
    assert updated.generos_favoritos == []


def test_profile_schema_enforces_about_length_genre_count_and_catalog():
    with pytest.raises(ValidationError):
        UsuarioUpdate(sobre_mim="x" * 501)
    with pytest.raises(ValidationError):
        UsuarioUpdate(generos_favoritos=[id for id, _ in GENEROS_PERFIL[:11]])
    with pytest.raises(ValidationError):
        UsuarioUpdate(generos_favoritos=["drama", "drama"])
    with pytest.raises(ValidationError):
        UsuarioUpdate(generos_favoritos=["not-a-genre"])

    update = UsuarioUpdate(
        sobre_mim="  ",
        generos_favoritos=["drama"],
    )
    assert update.sobre_mim is None


def test_public_user_schema_includes_profile_but_not_private_email():
    usuario = SimpleNamespace(
        id=1,
        nome="Ana",
        foto_perfil_path=None,
        data_criacao=datetime.now(timezone.utc),
        sobre_mim="Gosto de cinema",
        generos_favoritos=[SimpleNamespace(id="drama", nome="Drama")],
    )

    response = UsuarioPublicoRead.model_validate(usuario)

    assert response.sobre_mim == "Gosto de cinema"
    assert response.generos_favoritos[0].id == "drama"
    assert "email" not in UsuarioPublicoRead.model_fields


def test_profile_genre_migration_seeds_the_validated_catalog():
    migration_path = (
        Path(__file__).parents[1]
        / "alembic"
        / "versions"
        / "5b73a1e2c6d4_add_profile_about_and_favorite_genres.py"
    )
    spec = importlib.util.spec_from_file_location(
        "profile_genre_migration", migration_path
    )
    if spec is None or spec.loader is None:
        raise RuntimeError("Unable to load the profile genre migration")
    migration = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(migration)

    assert migration.GENEROS_PERFIL == GENEROS_PERFIL
