"""add multiple-choice fields to daily quests

Revision ID: 038_daily_quest_multiple_choice
Revises: 037_research_participant_survey
Create Date: 2026-11-28 09:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "038_daily_quest_multiple_choice"
down_revision: Union[str, None] = "037_research_participant_survey"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "daily_quests",
        sa.Column("question_format", sa.String(length=30), nullable=False, server_default="legacy"),
    )
    op.add_column("daily_quests", sa.Column("topic", sa.String(length=100), nullable=True))
    op.add_column(
        "daily_quests",
        sa.Column("question_options", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
    )
    op.add_column("daily_quests", sa.Column("correct_option", sa.String(length=1), nullable=True))
    op.add_column("daily_quests", sa.Column("selected_option", sa.String(length=1), nullable=True))
    op.add_column("daily_quests", sa.Column("code_snippet", sa.Text(), nullable=True))
    op.add_column("daily_quests", sa.Column("question_image_url", sa.String(length=500), nullable=True))
    op.add_column(
        "daily_quests",
        sa.Column("answer_attempt_count", sa.Integer(), nullable=False, server_default="0"),
    )
    op.create_check_constraint(
        "ck_daily_quests_correct_option",
        "daily_quests",
        "correct_option IS NULL OR correct_option IN ('A', 'B', 'C', 'D')",
    )
    op.create_check_constraint(
        "ck_daily_quests_selected_option",
        "daily_quests",
        "selected_option IS NULL OR selected_option IN ('A', 'B', 'C', 'D')",
    )


def downgrade() -> None:
    op.drop_constraint("ck_daily_quests_selected_option", "daily_quests", type_="check")
    op.drop_constraint("ck_daily_quests_correct_option", "daily_quests", type_="check")
    op.drop_column("daily_quests", "answer_attempt_count")
    op.drop_column("daily_quests", "question_image_url")
    op.drop_column("daily_quests", "code_snippet")
    op.drop_column("daily_quests", "selected_option")
    op.drop_column("daily_quests", "correct_option")
    op.drop_column("daily_quests", "question_options")
    op.drop_column("daily_quests", "topic")
    op.drop_column("daily_quests", "question_format")
