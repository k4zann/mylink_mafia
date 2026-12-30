"""queued and rejected job statuses

Revision ID: 0005
Revises: 0004
"""
from alembic import op

revision = '0005'
down_revision = '0004'
branch_labels = None
depends_on = None

OLD = "status IN ('producing', 'review', 'published', 'failed')"
NEW = "status IN ('queued', 'producing', 'review', 'published', 'rejected', 'failed')"


def upgrade() -> None:
    op.drop_constraint(op.f('ck_production_jobs_status'), 'production_jobs', type_='check')
    op.create_check_constraint(op.f('ck_production_jobs_status'), 'production_jobs', NEW)


def downgrade() -> None:
    op.drop_constraint(op.f('ck_production_jobs_status'), 'production_jobs', type_='check')
    op.create_check_constraint(op.f('ck_production_jobs_status'), 'production_jobs', OLD)
