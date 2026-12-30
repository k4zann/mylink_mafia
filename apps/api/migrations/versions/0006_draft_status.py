"""draft job status

Revision ID: 0006
Revises: 0005
"""
from alembic import op

revision = '0006'
down_revision = '0005'
branch_labels = None
depends_on = None

OLD = "status IN ('queued', 'producing', 'review', 'published', 'rejected', 'failed')"
NEW = "status IN ('queued', 'producing', 'draft', 'review', 'published', 'rejected', 'failed')"


def upgrade() -> None:
    op.drop_constraint(op.f('ck_production_jobs_status'), 'production_jobs', type_='check')
    op.create_check_constraint(op.f('ck_production_jobs_status'), 'production_jobs', NEW)


def downgrade() -> None:
    op.drop_constraint(op.f('ck_production_jobs_status'), 'production_jobs', type_='check')
    op.create_check_constraint(op.f('ck_production_jobs_status'), 'production_jobs', OLD)
