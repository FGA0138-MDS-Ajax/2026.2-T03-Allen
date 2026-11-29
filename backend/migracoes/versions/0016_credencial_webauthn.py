"""tblUsuario: credencial WebAuthn (RF02)

Revision ID: 0016
Revises: 0015
Create Date: 2026-11-29
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0016"
down_revision: str | None = "0015"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    colunas = {
        coluna["name"] for coluna in sa.inspect(op.get_bind()).get_columns("tblUsuario")
    }
    if "credencialWebAuthn" not in colunas:
        op.add_column(
            "tblUsuario", sa.Column("credencialWebAuthn", sa.Text(), nullable=True)
        )


def downgrade() -> None:
    op.drop_column("tblUsuario", "credencialWebAuthn")
