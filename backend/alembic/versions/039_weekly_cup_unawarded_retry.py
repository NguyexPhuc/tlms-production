"""allow an unawarded cup to return in a later weekly event

Revision ID: 039_weekly_cup_unawarded_retry
Revises: 038_daily_quest_multiple_choice
Create Date: 2026-12-18 09:00:00.000000
"""
from typing import Sequence, Union

from alembic import op


revision: str = "039_weekly_cup_unawarded_retry"
down_revision: Union[str, None] = "038_daily_quest_multiple_choice"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.drop_constraint(
        "uq_weekly_cup_events_cup_id",
        "weekly_cup_events",
        type_="unique",
    )


def downgrade() -> None:
    op.create_unique_constraint(
        "uq_weekly_cup_events_cup_id",
        "weekly_cup_events",
        ["cup_id"],
    )
