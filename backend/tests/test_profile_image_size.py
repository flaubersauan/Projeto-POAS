from io import BytesIO

import pytest
from fastapi import HTTPException, UploadFile

from services.usuario import MAX_IMAGEM_PERFIL_BYTES, salvar_imagem


def test_profile_image_larger_than_limit_returns_413():
    imagem = UploadFile(
        filename="perfil.png",
        file=BytesIO(b"x" * (MAX_IMAGEM_PERFIL_BYTES + 1)),
    )

    with pytest.raises(HTTPException) as error:
        salvar_imagem(imagem)

    assert error.value.status_code == 413
