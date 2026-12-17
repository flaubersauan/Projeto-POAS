"""add profile about and favorite genres

Revision ID: 5b73a1e2c6d4
Revises: d92c907b5b91
Create Date: 2026-12-17 19:54:00.000000

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "5b73a1e2c6d4"
down_revision: Union[str, Sequence[str], None] = "d92c907b5b91"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


GENEROS_PERFIL = (
    ("acao", "Ação"),
    ("aventura", "Aventura"),
    ("animacao", "Animação"),
    ("comedia", "Comédia"),
    ("crime", "Crime"),
    ("documentario", "Documentário"),
    ("drama", "Drama"),
    ("familia", "Família"),
    ("fantasia", "Fantasia"),
    ("ficcao_cientifica", "Ficção científica"),
    ("faroeste", "Faroeste"),
    ("guerra", "Guerra"),
    ("historia", "História"),
    ("mecha", "Mecha"),
    ("misterio", "Mistério"),
    ("musica", "Música"),
    ("psicologico", "Psicológico"),
    ("romance", "Romance"),
    ("slice_of_life", "Slice of life"),
    ("sobrenatural", "Sobrenatural"),
    ("esportes", "Esportes"),
    ("suspense", "Suspense"),
    ("terror", "Terror"),
)


def upgrade() -> None:
    op.add_column("usuario", sa.Column("sobre_mim", sa.String(length=500)))
    op.create_table(
        "genero_perfil",
        sa.Column("id", sa.String(length=40), nullable=False),
        sa.Column("nome", sa.String(length=80), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("nome"),
    )
    generos = sa.table(
        "genero_perfil",
        sa.column("id", sa.String(length=40)),
        sa.column("nome", sa.String(length=80)),
    )
    op.bulk_insert(
        generos,
        [{"id": id, "nome": nome} for id, nome in GENEROS_PERFIL],
    )
    op.create_table(
        "usuario_genero",
        sa.Column("usuario_id", sa.BigInteger(), nullable=False),
        sa.Column("genero_id", sa.String(length=40), nullable=False),
        sa.ForeignKeyConstraint(
            ["genero_id"],
            ["genero_perfil.id"],
            name="fk_usuario_genero_genero_perfil",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["usuario_id"],
            ["usuario.id"],
            name="fk_usuario_genero_usuario",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("usuario_id", "genero_id"),
    )


def downgrade() -> None:
    op.drop_table("usuario_genero")
    op.drop_table("genero_perfil")
    op.drop_column("usuario", "sobre_mim")
