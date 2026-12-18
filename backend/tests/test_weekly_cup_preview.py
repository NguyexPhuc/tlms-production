import uuid
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

import pytest
from sqlalchemy.dialects import postgresql

from app.core.exceptions import BadRequestException, ForbiddenException
from app.models.user import User, UserRole, UserStatus
from app.scripts.reopen_weekly_cup_attempt import retry_blocker
from app.services.cup import IT_QUIZ_QUESTIONS, WeeklyCupService


def _user(email: str = "member@gmail.com") -> User:
    return User(
        id=uuid.uuid4(),
        s4h_user_id=f"test-{uuid.uuid4()}",
        email=email,
        roles=[UserRole.MEMBER.value],
        status=UserStatus.ACTIVE,
        discipline_score=100,
        current_xp=0,
    )


def _enable_preview(service: WeeklyCupService, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(service.settings, "WEEKLY_CUP_PREVIEW_ENABLED", True)
    monkeypatch.setattr(service.settings, "WEEKLY_CUP_PREVIEW_EMAILS", "member@gmail.com")
    monkeypatch.setattr(service.settings, "WEEKLY_CUP_PREVIEW_SECRET", "test-only-secret-with-at-least-32-characters")
    monkeypatch.setattr(service.settings, "WEEKLY_CUP_PREVIEW_DURATION_MINUTES", 60)


@pytest.mark.parametrize("state", ["expired", "active", "grace", "submitted", "answered", "closed", "awarded"])
def test_retry_only_releases_an_empty_expired_attempt_in_an_open_cup(state):
    now = datetime(2026, 12, 18, 4)
    event = SimpleNamespace(
        status="open", opens_at=now - timedelta(hours=1),
        closes_at=now + timedelta(hours=1), awarded_at=None, winner_user_id=None,
    )
    attempt = SimpleNamespace(
        started_at=now - timedelta(minutes=22), expires_at=now - timedelta(minutes=2),
        submitted_at=None, score=None, answers={},
    )
    if state == "active":
        attempt.expires_at = now + timedelta(minutes=1)
    elif state == "grace":
        attempt.expires_at = now - timedelta(seconds=1)
    elif state == "submitted":
        attempt.submitted_at = now - timedelta(minutes=3)
    elif state == "answered":
        attempt.answers = {"q01": "A"}
    elif state == "closed":
        event.closes_at = now

    assert (retry_blocker(_user(), event, attempt, now, state == "awarded") is None) == (state == "expired")


def test_preview_scores_complete_answers_without_official_side_effects(monkeypatch: pytest.MonkeyPatch):
    service = WeeklyCupService()
    _enable_preview(service, monkeypatch)
    user = _user()

    started = service.start_preview(user)
    answers = {question["id"]: question["answer"] for question in IT_QUIZ_QUESTIONS}
    result = service.submit_preview(user, started["preview_token"], answers)

    assert result["score"] == len(IT_QUIZ_QUESTIONS)
    assert result["total_questions"] == 20
    assert result["affects_official_ranking"] is False
    assert "dashboard" not in result
    assert "award" not in result


def test_preview_rejects_incomplete_answers(monkeypatch: pytest.MonkeyPatch):
    service = WeeklyCupService()
    _enable_preview(service, monkeypatch)
    user = _user()
    started = service.start_preview(user)

    with pytest.raises(BadRequestException):
        service.submit_preview(user, started["preview_token"], {"q01": "A"})


def test_preview_token_is_bound_to_allowlisted_user(monkeypatch: pytest.MonkeyPatch):
    service = WeeklyCupService()
    _enable_preview(service, monkeypatch)
    owner = _user()
    started = service.start_preview(owner)
    other = _user("other@example.com")

    with pytest.raises(ForbiddenException):
        service.submit_preview(other, started["preview_token"], {})


def test_preview_requires_safe_secret(monkeypatch: pytest.MonkeyPatch):
    service = WeeklyCupService()
    _enable_preview(service, monkeypatch)
    monkeypatch.setattr(service.settings, "WEEKLY_CUP_PREVIEW_SECRET", "short")

    with pytest.raises(ForbiddenException):
        service.start_preview(_user())


@pytest.mark.asyncio
async def test_available_cup_excludes_awarded_cups_not_scheduled_events():
    service = WeeklyCupService()
    db = AsyncMock()
    result = MagicMock()
    result.scalar_one_or_none.return_value = None
    db.execute.return_value = result

    await service._get_available_cup(db)

    statement = db.execute.await_args.args[0]
    sql = str(statement.compile(dialect=postgresql.dialect()))
    assert "user_cups" in sql
    assert "weekly_cup_events" not in sql


def test_official_attempt_deadline_is_twenty_minutes(monkeypatch: pytest.MonkeyPatch):
    service = WeeklyCupService()
    monkeypatch.setattr(service.settings, "WEEKLY_CUP_ATTEMPT_DURATION_MINUTES", 20)
    started_at = datetime(2026, 12, 18, 1, 0, 0)
    attempt = SimpleNamespace(started_at=started_at, expires_at=None)
    event = SimpleNamespace(closes_at=started_at + timedelta(hours=8))

    assert service._attempt_expires_at(attempt, event) == started_at + timedelta(minutes=20)


def test_attempt_deadline_never_exceeds_event_close(monkeypatch: pytest.MonkeyPatch):
    service = WeeklyCupService()
    monkeypatch.setattr(service.settings, "WEEKLY_CUP_ATTEMPT_DURATION_MINUTES", 20)
    started_at = datetime(2026, 12, 18, 16, 50, 0)
    attempt = SimpleNamespace(started_at=started_at, expires_at=None)
    event = SimpleNamespace(closes_at=started_at + timedelta(minutes=10))

    assert service._attempt_expires_at(attempt, event) == event.closes_at


def test_timeout_submission_can_score_partial_valid_answers():
    service = WeeklyCupService()

    service._validate_answers(IT_QUIZ_QUESTIONS, {"q01": "A"}, require_complete=False)

    with pytest.raises(BadRequestException):
        service._validate_answers(IT_QUIZ_QUESTIONS, {"q01": "invalid"}, require_complete=False)


def test_cup_api_timestamps_are_explicit_utc():
    service = WeeklyCupService()
    value = datetime(2026, 12, 18, 1, 0, 0)

    assert service._utc_aware(value).tzinfo == timezone.utc
