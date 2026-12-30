"""the whole look of a character

Revision ID: 0012
Revises: 0011
Create Date: 2026-12-30 23:10:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '0012'
down_revision: Union[str, Sequence[str], None] = '0011'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# The old colours and the nearest ones of the new lists.
SKINS = {'#f3cfae': '#f3cdaa', '#e8b98f': '#eabb92', '#cf9668': '#dca57a', '#a56f48': '#c98d63', '#7a4c31': '#8d5a3c'}
HAIR = {'#6b4226': '#5b3d2a', '#a8452c': '#b4513a', '#c98d4b': '#8a5a35', '#e6c36a': '#d8b06a', '#9aa0a8': '#6e6a68', '#4aa79b': '#5b6fd6'}
TOPS = {'blue': '#5b8fc7', 'green': '#6fae7a', 'coral': '#e58a5f', 'purple': '#8c7ac4', 'yellow': '#d9b24c'}


def _swap(value: str, colours: dict[str, str], back: bool) -> str:
    """SQL that replaces the colours of one list and leaves any other value as it is."""
    pairs = [(new, old) if back else (old, new) for old, new in colours.items()]
    return f"CASE {value} " + " ".join(f"WHEN '{a}' THEN '{b}'" for a, b in pairs) + f" ELSE {value} END"


def _recolour(back: bool) -> None:
    skin, hair = _swap("appearance->>'skin'", SKINS, back), _swap("appearance->>'hair_color'", HAIR, back)
    op.execute(
        "UPDATE city_employees SET "
        f"appearance = appearance || jsonb_build_object('skin', {skin}, 'hair_color', {hair}), "
        f"color = {_swap('color', TOPS, back)}"
    )


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('city_employees', sa.Column('accessories', postgresql.JSONB(astext_type=sa.Text()), nullable=True))
    op.add_column('city_employees', sa.Column('pants', sa.String(length=7), server_default='#3b4654', nullable=False))
    op.alter_column('city_employees', 'pants', server_default=None)
    op.execute(
        "UPDATE city_employees SET "
        "accessories = CASE accessory WHEN 'none' THEN '[]'::jsonb ELSE jsonb_build_array(accessory) END, "
        """appearance = appearance || '{"face": "smile", "scarf_color": "#5fa8a0"}'::jsonb"""
    )
    _recolour(back=False)
    op.alter_column('city_employees', 'accessories', nullable=False)
    op.drop_column('city_employees', 'accessory')


def downgrade() -> None:
    """Downgrade schema. The new hair styles, clothes and all accessories but the first are lost."""
    op.add_column('city_employees', sa.Column('accessory', sa.String(length=30), server_default='none', nullable=False))
    op.alter_column('city_employees', 'accessory', server_default=None)
    _recolour(back=True)
    op.execute(
        "UPDATE city_employees SET "
        "accessory = CASE WHEN accessories->>0 IN ('cap', 'headphones', 'glasses', 'medal', 'graduation_cap') "
        "THEN accessories->>0 ELSE 'none' END, "
        "appearance = jsonb_set(appearance - 'face' - 'scarf_color', '{hair}', "
        """CASE WHEN appearance->>'hair' IN ('side', 'scarf') THEN '"short"' ELSE appearance->'hair' END), """
        "color = CASE WHEN color LIKE '#%' THEN 'blue' ELSE color END"
    )
    op.drop_column('city_employees', 'pants')
    op.drop_column('city_employees', 'accessories')
