from datetime import date, datetime, timedelta
from types import SimpleNamespace
from uuid import uuid4

import pytest

from app.schemas.question import QuestionResponse
from app.services.development import DevelopmentService
from app.models.quest import DailyQuestStatus, DailyQuestType
from app.models.task import TaskStatus
from app.services.question import QuestionService


def _quest(status: DailyQuestStatus, minute: int):
    created_at = datetime(2026, 12, 9, 8, minute)
    return SimpleNamespace(
        status=status,
        created_at=created_at,
        submitted_at=None,
        reviewed_at=None,
        completed_at=created_at + timedelta(minutes=5)
        if status == DailyQuestStatus.COMPLETED
        else None,
    )


@pytest.mark.parametrize(
    ("completed", "expected_percent"),
    [(0, 0.0), (1, 20.0), (3, 60.0), (5, 100.0)],
)
def test_daily_quest_progress_keeps_total_and_completed_counts(
    completed, expected_percent
):
    quests = [
        _quest(
            DailyQuestStatus.COMPLETED
            if index < completed
            else DailyQuestStatus.PENDING,
            index,
        )
        for index in range(5)
    ]

    progress = DevelopmentService.summarize_daily_quest_progress(
        quests, date(2026, 12, 9), assigned_task_remaining=2
    )

    assert progress["daily_total"] == 5
    assert progress["daily_completed"] == completed
    assert progress["daily_remaining"] == 5 - completed
    assert progress["daily_completion_percent"] == expected_percent
    assert progress["assigned_task_remaining"] == 2


def test_daily_quest_progress_distinguishes_no_assignment_from_zero_of_five():
    progress = DevelopmentService.summarize_daily_quest_progress(
        [], date(2026, 12, 9), assigned_task_remaining=0
    )

    assert progress["daily_total"] == 0
    assert progress["daily_remaining"] == 0
    assert progress["updated_at"] is None


def test_member_activity_counts_approved_tasks_and_completed_daily_quests():
    tasks = [
        SimpleNamespace(
            status=TaskStatus.APPROVED,
            final_score=90.0,
            manager_score=None,
            ai_score=None,
            created_at=datetime(2026, 12, 17, 8, 0),
        ),
        SimpleNamespace(
            status=TaskStatus.IN_PROGRESS,
            final_score=None,
            manager_score=None,
            ai_score=None,
            created_at=datetime(2026, 12, 18, 8, 0),
        ),
    ]
    quests = [
        SimpleNamespace(
            status=DailyQuestStatus.COMPLETED,
            quest_type=DailyQuestType.DAILY,
            ai_score=100.0,
            created_at=datetime(2026, 12, 18, 9, 0),
            completed_at=datetime(2026, 12, 18, 9, 5),
        ),
        SimpleNamespace(
            status=DailyQuestStatus.PENDING,
            quest_type=DailyQuestType.DAILY,
            ai_score=None,
            created_at=datetime(2026, 12, 18, 9, 0),
            completed_at=None,
        ),
    ]

    metrics = DevelopmentService.summarize_member_activity(tasks, quests, [])

    assert metrics["task_completion_rate"] == 50.0
    assert metrics["task_quality_score"] == 95.0
    assert metrics["attendance_score"] == 50.0
    assert metrics["activity_score"] == 20.0


def test_member_activity_prefers_reconciled_daily_reports_for_attendance():
    reports = [
        SimpleNamespace(report_date=date(2026, 12, 17), assigned_count=5, completion_rate=80.0),
        SimpleNamespace(report_date=date(2026, 12, 18), assigned_count=5, completion_rate=100.0),
    ]

    metrics = DevelopmentService.summarize_member_activity([], [], reports)

    assert metrics["attendance_score"] == 90.0


def test_member_score_uses_actual_daily_completions_without_a_report():
    quests = [
        SimpleNamespace(**vars(_quest(status, minute)), quest_type=DailyQuestType.DAILY,
                        ai_score=100.0 if status == DailyQuestStatus.COMPLETED else None)
        for minute, status in enumerate([DailyQuestStatus.COMPLETED] * 4 + [DailyQuestStatus.PENDING])
    ]
    reports = [SimpleNamespace(report_date=date(2026, 12, 9), assigned_count=0, completion_rate=0.0)]
    metrics = DevelopmentService.summarize_member_activity([], quests, reports)

    assert metrics["task_completion_rate"] == 80.0
    assert metrics["attendance_score"] == 80.0
    assert DevelopmentService._calculate_member_score(SimpleNamespace(discipline_score=100.0), metrics) == 88.0


def test_promotion_does_not_display_complete_below_a_required_threshold():
    assert DevelopmentService()._calculate_promotion_progress(79.99, 80.0, 70.0) == 99.9


def test_baseline_progress_denominator_does_not_shrink_with_visible_list():
    ids = [uuid4() for _ in range(5)]
    answers = [
        SimpleNamespace(question_id=ids[0], final_score=100.0, ai_score=100.0),
        SimpleNamespace(question_id=ids[1], final_score=0.0, ai_score=0.0),
    ]
    visible = [SimpleNamespace(id=value, is_baseline=True) for value in ids[2:]]

    progress = QuestionService.summarize_baseline_progress(
        set(ids), answers, visible
    )

    assert progress == {
        "assigned_total": 5,
        "submitted": 2,
        "correct": 1,
        "remaining": 3,
        "visible_now": 3,
        "completion_percent": 40.0,
    }


def test_baseline_progress_counts_each_question_once():
    question_id = uuid4()
    duplicate_attempts = [
        SimpleNamespace(question_id=question_id, final_score=0.0, ai_score=0.0),
        SimpleNamespace(question_id=question_id, final_score=100.0, ai_score=100.0),
    ]

    progress = QuestionService.summarize_baseline_progress(
        {question_id}, duplicate_attempts, []
    )

    assert progress["submitted"] == 1
    assert progress["correct"] == 1
    assert progress["remaining"] == 0


def test_regular_assessment_is_complete_only_after_all_baseline_questions_are_answered():
    ids = [uuid4() for _ in range(5)]
    questions = [SimpleNamespace(id=value, is_baseline=True) for value in ids]
    four_answers = [SimpleNamespace(question_id=value) for value in ids[:4]]
    five_answers = [SimpleNamespace(question_id=value) for value in ids]

    assert QuestionService.has_completed_baseline(questions, four_answers) is False
    assert QuestionService.has_completed_baseline(questions, five_answers) is True


def test_regular_assessment_without_baseline_bank_is_not_marked_complete():
    questions = [SimpleNamespace(id=uuid4(), is_baseline=False)]

    assert QuestionService.has_completed_baseline(questions, []) is False


def test_public_question_payload_hides_explanation_until_submission():
    assert "feedback" not in QuestionResponse.model_fields
