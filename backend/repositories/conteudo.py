from typing import Annotated

from fastapi import Depends
from sqlalchemy import select

from database import SessionDep
from models import Conteudo
from models.conteudo import ApiFonte, TipoConteudo


class ConteudoRepository:
    def __init__(self, session: SessionDep):
        self.session = session

    def get_conteudo(self, id: int) -> Conteudo | None:
        return self.session.get(Conteudo, id)

    def get_conteudo_by_id_externo_and_tipo(
        self, id_externo: int, tipo: TipoConteudo
    ) -> Conteudo | None:
        return self.session.scalar(
            select(Conteudo).where(
                Conteudo.id_externo == id_externo, Conteudo.tipo == tipo
            )
        )

    def get_conteudo_by_id_externo_and_api_fonte_and_tipo(
        self, id_externo: int, api_fonte: ApiFonte, tipo: TipoConteudo
    ) -> Conteudo | None:
        return self.session.scalar(
            select(Conteudo).where(
                Conteudo.id_externo == id_externo,
                Conteudo.api_fonte == api_fonte,
                Conteudo.tipo == tipo,
            )
        )

    def create_conteudo(self, conteudo: Conteudo) -> Conteudo:
        self.session.add(conteudo)
        self.session.flush()
        return conteudo

    def get_or_create_conteudo(
        self, id_externo: int, api_fonte: ApiFonte, tipo: TipoConteudo
    ) -> Conteudo:
        """Obtém a identidade externa usada nas relações locais, não seus metadados."""
        conteudo = self.get_conteudo_by_id_externo_and_api_fonte_and_tipo(
            id_externo, api_fonte, tipo
        )
        if conteudo:
            return conteudo

        conteudo = Conteudo(id_externo=id_externo, api_fonte=api_fonte, tipo=tipo)
        return self.create_conteudo(conteudo)


ConteudoRepositoryDep = Annotated[ConteudoRepository, Depends(ConteudoRepository)]
