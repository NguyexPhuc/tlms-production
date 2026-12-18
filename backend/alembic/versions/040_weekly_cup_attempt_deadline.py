"""add a per-user deadline to weekly cup attempts

Revision ID: 040_weekly_cup_attempt_deadline
Revises: 039_weekly_cup_unawarded_retry
Create Date: 2026-12-18 10:30:00.000000
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op


revision: str = "040_weekly_cup_attempt_deadline"
down_revision: Union[str, None] = "039_weekly_cup_unawarded_retry"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "weekly_cup_attempts",
        sa.Column("expires_at", sa.DateTime(), nullable=True),
    )
    # Give in-progress legacy attempts a fresh 20-minute transition window.
    op.execute(
        """
        UPDATE weekly_cup_attempts AS attempt
        SET expires_at = LEAST(
            event.closes_at,
            (CURRENT_TIMESTAMP AT TIME ZONE 'UTC') + INTERVAL '20 minutes'
        )
        FROM weekly_cup_events AS event
        WHERE attempt.event_id = event.id
          AND attempt.submitted_at IS NULL
          AND attempt.expires_at IS NULL
        """
    )
    op.execute(
        """
        UPDATE weekly_cup_attempts AS attempt
        SET expires_at = LEAST(
            event.closes_at,
            attempt.started_at + INTERVAL '20 minutes'
        )
        FROM weekly_cup_events AS event
        WHERE attempt.event_id = event.id
          AND attempt.submitted_at IS NOT NULL
          AND attempt.expires_at IS NULL
        """
    )


def downgrade() -> None:
    op.drop_column("weekly_cup_attempts", "expires_at")
