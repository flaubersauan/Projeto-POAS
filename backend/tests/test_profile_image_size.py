import base64
from io import BytesIO
from pathlib import Path

import pytest
from fastapi import HTTPException, UploadFile

import services.usuario as usuario_service
from exceptions import UnsupportedMediaTypeException
from services.usuario import MAX_IMAGEM_PERFIL_BYTES, salvar_imagem


def test_profile_image_larger_than_limit_returns_413():
    imagem = UploadFile(
        filename="perfil.png",
        file=BytesIO(b"x" * (MAX_IMAGEM_PERFIL_BYTES + 1)),
    )

    with pytest.raises(HTTPException) as error:
        salvar_imagem(imagem)

    assert error.value.status_code == 413


def test_profile_image_accepts_and_saves_valid_png(monkeypatch, tmp_path):
    png = base64.b64decode(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/rZkAAAAASUVORK5CYII="
    )
    monkeypatch.setattr(usuario_service, "STORAGE", str(tmp_path))
    imagem = UploadFile(filename="perfil.png", file=BytesIO(png))

    path = Path(salvar_imagem(imagem))

    assert path.is_file()
    assert path.read_bytes() == png


def test_profile_image_rejects_unsupported_media_type():
    imagem = UploadFile(filename="perfil.png", file=BytesIO(b"not an image"))

    with pytest.raises(UnsupportedMediaTypeException):
        salvar_imagem(imagem)
