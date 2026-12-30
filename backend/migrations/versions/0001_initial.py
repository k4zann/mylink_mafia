"""initial

Revision ID: 0001
Revises:
Create Date: 2026-12-30 08:15:05.935533

"""

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0001"
down_revision: str | None = None
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "employees",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("salary", sa.BigInteger(), nullable=False),
        sa.Column("advance_percent", sa.Integer(), nullable=False),
        sa.CheckConstraint(
            "advance_percent BETWEEN 0 AND 100", name=op.f("ck_employees_advance_percent_range")
        ),
        sa.CheckConstraint("salary > 0", name=op.f("ck_employees_salary_positive")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_employees")),
    )
    op.create_table(
        "cards",
        sa.Column("employee_id", sa.Uuid(), nullable=False),
        sa.Column("last4", sa.String(length=4), nullable=False),
        sa.Column("in_wallet", sa.Boolean(), nullable=False),
        sa.CheckConstraint("last4 ~ '^[0-9]{4}$'", name=op.f("ck_cards_last4_digits")),
        sa.ForeignKeyConstraint(
            ["employee_id"], ["employees.id"], name=op.f("fk_cards_employee_id_employees")
        ),
        sa.PrimaryKeyConstraint("employee_id", name=op.f("pk_cards")),
    )
    op.create_table(
        "shifts",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("employee_id", sa.Uuid(), nullable=False),
        sa.Column("start", sa.DateTime(timezone=True), nullable=False),
        sa.Column("end", sa.DateTime(timezone=True), nullable=False),
        sa.Column("break_start", sa.DateTime(timezone=True), nullable=False),
        sa.Column("break_end", sa.DateTime(timezone=True), nullable=False),
        sa.Column("check_in", sa.DateTime(timezone=True), nullable=True),
        sa.Column("check_out", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint('"start" < "end"', name=op.f("ck_shifts_start_before_end")),
        sa.CheckConstraint(
            '"start" <= break_start AND break_start <= break_end AND break_end <= "end"',
            name=op.f("ck_shifts_break_inside_shift"),
        ),
        sa.CheckConstraint(
            "check_out IS NULL OR (check_in IS NOT NULL AND check_in <= check_out)",
            name=op.f("ck_shifts_check_out_after_check_in"),
        ),
        sa.ForeignKeyConstraint(
            ["employee_id"], ["employees.id"], name=op.f("fk_shifts_employee_id_employees")
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_shifts")),
        sa.UniqueConstraint("employee_id", "start", name=op.f("uq_shifts_employee_id")),
    )
    op.create_table(
        "withdrawals",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("employee_id", sa.Uuid(), nullable=False),
        sa.Column("idempotency_key", sa.String(length=255), nullable=False),
        sa.Column("amount", sa.BigInteger(), nullable=False),
        sa.Column(
            "destination",
            sa.Enum(
                "mylink_card",
                "bank_card",
                name="destination",
                native_enum=False,
                create_constraint=True,
                length=20,
            ),
            nullable=False,
        ),
        sa.Column(
            "status",
            sa.Enum(
                "completed", name="status", native_enum=False, create_constraint=True, length=20
            ),
            nullable=False,
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("amount > 0", name=op.f("ck_withdrawals_amount_positive")),
        sa.ForeignKeyConstraint(
            ["employee_id"], ["employees.id"], name=op.f("fk_withdrawals_employee_id_employees")
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_withdrawals")),
        sa.UniqueConstraint(
            "employee_id", "idempotency_key", name=op.f("uq_withdrawals_employee_id")
        ),
    )


def downgrade() -> None:
    op.drop_table("withdrawals")
    op.drop_table("shifts")
    op.drop_table("cards")
    op.drop_table("employees")
