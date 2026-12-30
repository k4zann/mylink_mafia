"""grading and the shared links ledger

Revision ID: 0011
Revises: 0010
Create Date: 2026-12-30 17:46:07.144625

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '0011'
down_revision: Union[str, Sequence[str], None] = '0010'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

CONSTRAINTS = ("pk_{}", "uq_{}_key", "ck_{}_amount_not_zero", "ck_{}_one_owner")
INDEXES = ("ix_{}_team_id", "ix_{}_user_id", "ix_{}_goal_id")


def _rename_ledger(old: str, new: str) -> None:
    op.rename_table(old, new)
    op.execute(f"ALTER SEQUENCE {old}_id_seq RENAME TO {new}_id_seq")
    for name in CONSTRAINTS:
        op.execute(f"ALTER TABLE {new} RENAME CONSTRAINT {name.format(old)} TO {name.format(new)}")
    for name in INDEXES:
        op.execute(f"ALTER INDEX {name.format(old)} RENAME TO {name.format(new)}")
    goal = "fk_{}_goal_id_city_company_goals"
    op.execute(f"ALTER TABLE {new} RENAME CONSTRAINT {goal.format(old)} TO {goal.format(new)}")


def upgrade() -> None:
    """Upgrade schema."""
    # The ledger moves from the city to core: same rows, owners are users and teams.
    op.drop_constraint('fk_city_links_team_id_city_teams', 'city_links', type_='foreignkey')
    op.drop_constraint('fk_city_links_user_id_city_employees', 'city_links', type_='foreignkey')
    _rename_ledger('city_links', 'links')
    op.create_foreign_key(op.f('fk_links_team_id_teams'), 'links', 'teams', ['team_id'], ['id'])
    op.create_foreign_key(op.f('fk_links_user_id_users'), 'links', 'users', ['user_id'], ['id'])

    op.create_table('grading_grades',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('position_id', sa.Integer(), nullable=False),
    sa.Column('rank', sa.Integer(), nullable=False),
    sa.Column('name', sa.String(length=100), nullable=False),
    sa.ForeignKeyConstraint(['position_id'], ['positions.id'], name=op.f('fk_grading_grades_position_id_positions')),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_grading_grades')),
    sa.UniqueConstraint('position_id', 'rank', name=op.f('uq_grading_grades_position_id'))
    )
    op.create_table('grading_grade_tasks',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('grade_id', sa.Integer(), nullable=False),
    sa.Column('title', sa.String(length=200), nullable=False),
    sa.Column('description', sa.String(length=2000), nullable=False),
    sa.Column('type', sa.Enum('learning', 'practice', name='type', native_enum=False, create_constraint=True, length=20), nullable=False),
    sa.Column('size', sa.Enum('small', 'medium', 'large', name='size', native_enum=False, create_constraint=True, length=20), nullable=False),
    sa.ForeignKeyConstraint(['grade_id'], ['grading_grades.id'], name=op.f('fk_grading_grade_tasks_grade_id_grading_grades')),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_grading_grade_tasks'))
    )
    op.create_index(op.f('ix_grading_grade_tasks_grade_id'), 'grading_grade_tasks', ['grade_id'], unique=False)
    op.create_table('grading_tasks',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('user_id', sa.Integer(), nullable=False),
    sa.Column('grade_id', sa.Integer(), nullable=True),
    sa.Column('title', sa.String(length=200), nullable=False),
    sa.Column('description', sa.String(length=2000), nullable=False),
    sa.Column('type', sa.Enum('learning', 'practice', name='type', native_enum=False, create_constraint=True, length=20), nullable=False),
    sa.Column('size', sa.Enum('small', 'medium', 'large', name='size', native_enum=False, create_constraint=True, length=20), nullable=False),
    sa.Column('status', sa.Enum('open', 'submitted', 'approved', name='status', native_enum=False, create_constraint=True, length=20), nullable=False),
    sa.Column('comment', sa.String(length=2000), nullable=False),
    sa.Column('review_comment', sa.String(length=2000), nullable=False),
    sa.ForeignKeyConstraint(['grade_id'], ['grading_grades.id'], name=op.f('fk_grading_tasks_grade_id_grading_grades')),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_grading_tasks_user_id_users')),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_grading_tasks'))
    )
    op.create_index(op.f('ix_grading_tasks_user_id'), 'grading_tasks', ['user_id'], unique=False)
    op.create_table('grading_user_grades',
    sa.Column('user_id', sa.Integer(), nullable=False),
    sa.Column('grade_id', sa.Integer(), nullable=False),
    sa.ForeignKeyConstraint(['grade_id'], ['grading_grades.id'], name=op.f('fk_grading_user_grades_grade_id_grading_grades')),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_grading_user_grades_user_id_users')),
    sa.PrimaryKeyConstraint('user_id', name=op.f('pk_grading_user_grades'))
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table('grading_user_grades')
    op.drop_index(op.f('ix_grading_tasks_user_id'), table_name='grading_tasks')
    op.drop_table('grading_tasks')
    op.drop_index(op.f('ix_grading_grade_tasks_grade_id'), table_name='grading_grade_tasks')
    op.drop_table('grading_grade_tasks')
    op.drop_table('grading_grades')

    # Fails while the ledger holds links of someone outside the city: delete those entries first.
    op.drop_constraint(op.f('fk_links_user_id_users'), 'links', type_='foreignkey')
    op.drop_constraint(op.f('fk_links_team_id_teams'), 'links', type_='foreignkey')
    _rename_ledger('links', 'city_links')
    op.create_foreign_key('fk_city_links_team_id_city_teams', 'city_links', 'city_teams', ['team_id'], ['team_id'])
    op.create_foreign_key('fk_city_links_user_id_city_employees', 'city_links', 'city_employees', ['user_id'], ['user_id'])
