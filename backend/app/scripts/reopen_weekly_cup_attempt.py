"""Inspect or reopen one empty, expired Cup attempt. Dry-run by default."""
import argparse
import asyncio
import json
from datetime import datetime, timedelta, timezone
from uuid import UUID

from sqlalchemy import func, or_, select

from app.core.database import AsyncSessionLocal
from app.models.cup import UserCup, WeeklyCupAttempt, WeeklyCupEvent, WeeklyCupEventStatus
from app.models.user import User, UserStatus
from app.services.cup import SUBMISSION_GRACE_SECONDS, weekly_cup_service
from app.services.notification import notification_service


def retry_blocker(user, event, attempt, now, awarded):
    if user.status != UserStatus.ACTIVE or not weekly_cup_service._is_eligible_user(user)[0]:
        return "Account is not eligible for the Cup."
    if (event is None or event.status != WeeklyCupEventStatus.OPEN.value
            or not event.opens_at <= now < event.closes_at):
        return "No currently open Cup event."
    if awarded or event.awarded_at is not None or event.winner_user_id is not None:
        return "This Cup has already been awarded."
    if attempt is None:
        return "No attempt to reopen."
    if attempt.submitted_at is not None or attempt.score is not None or attempt.answers:
        return "Attempt contains answers or a result; it will not be changed."
    expires_at = weekly_cup_service._attempt_expires_at(attempt, event)
    if now <= expires_at + timedelta(seconds=SUBMISSION_GRACE_SECONDS):
        return "Attempt has not expired beyond the submission grace period."
    return None


async def run(email: str, attempt_id: UUID | None) -> int:
    async with AsyncSessionLocal() as db:
        user = (await db.scalars(select(User).where(func.lower(User.email) == email.strip().lower()))).one_or_none()
        if user is None:
            print("Account not found. No changes made.")
            return 2

        now = datetime.now(timezone.utc).replace(tzinfo=None)
        event_query = select(WeeklyCupEvent).where(
            WeeklyCupEvent.week_start == weekly_cup_service._target_event_date(),
            WeeklyCupEvent.opens_at <= now,
            WeeklyCupEvent.closes_at > now,
        )
        if attempt_id is not None:
            event_query = event_query.with_for_update()
        event = (await db.scalars(event_query)).one_or_none()
        attempt = None
        awarded = False
        if event is not None:
            attempt_query = select(WeeklyCupAttempt).where(
                WeeklyCupAttempt.event_id == event.id, WeeklyCupAttempt.user_id == user.id,
            )
            if attempt_id is not None:
                attempt_query = attempt_query.with_for_update()
            attempt = (await db.scalars(attempt_query)).one_or_none()
            awarded = (await db.scalar(select(UserCup.id).where(or_(
                UserCup.event_id == event.id, UserCup.cup_id == event.cup_id,
            )).limit(1))) is not None

        now = datetime.now(timezone.utc).replace(tzinfo=None)
        blocker = retry_blocker(user, event, attempt, now, awarded)
        snapshot = {
            "user_id": str(user.id),
            "event_id": str(event.id) if event else None,
            "attempt_id": str(attempt.id) if attempt else None,
            "previous_started_at_utc": attempt.started_at.isoformat() if attempt else None,
            "previous_expires_at_utc": weekly_cup_service._attempt_expires_at(attempt, event).isoformat() if attempt else None,
        }
        print(json.dumps({**snapshot, "blocker": blocker, "dry_run": attempt_id is None}))
        if blocker:
            return 2
        if attempt_id is None:
            return 0
        if attempt.id != attempt_id:
            print("Attempt ID changed. No changes made.")
            return 2

        # Audit the empty attempt before releasing its unique (event, user) slot.
        # The next Start request creates a new timer; no clock starts here.
        await notification_service.create_notification(
            db, user_id=user.id, event_type="WEEKLY_CUP_ATTEMPT_REOPENED",
            title="Đã mở lại lượt thi Cup",
            message="Bạn có thể bắt đầu lại trong thời gian giải còn mở.",
            payload=snapshot,
        )
        await db.delete(attempt)
        await db.commit()
        print("Reopened. The timer starts on the member's next Start request.")
        return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--email", required=True)
    parser.add_argument("--confirm-attempt-id", type=UUID, help="Exact attempt ID from the dry run")
    args = parser.parse_args()
    raise SystemExit(asyncio.run(run(args.email, args.confirm_attempt_id)))
