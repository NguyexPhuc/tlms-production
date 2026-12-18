"""One-time production maintenance for the Friday 2026-12-18 Cup."""
import asyncio
from datetime import date, datetime, timezone
from hashlib import sha256
from os import getenv
from uuid import UUID

from sqlalchemy import or_, select, text

from app.core.database import AsyncSessionLocal, engine
from app.models.cup import UserCup, WeeklyCupAttempt, WeeklyCupEvent
from app.models.development import Notification
from app.models.user import User
from app.scripts.reopen_weekly_cup_attempt import retry_blocker, weekly_cup_service
from app.services.notification import notification_service


EVENT_DATE = date(2026, 12, 18)
TARGET_USER_ID = UUID("dbdd4e62-9ad5-4f08-9224-f2ca57ec43ad")
TARGET_EMAIL_HASH = "329dc8b336e384ed524b3c31281daaa200b236e52c59971885f9d93c0ea5db53"
PRODUCTION_SERVICE_ID = "srv-dbgv22bbc2fs73bmgjj0"
NOTIFICATION_TYPE = "WEEKLY_CUP_ATTEMPT_REOPENED"


async def reopen_once() -> str:
    async with AsyncSessionLocal() as db:
        await db.execute(text("SET LOCAL lock_timeout = '3s'"))
        user = await db.get(User, TARGET_USER_ID, with_for_update=True)
        if user is None or sha256(user.email.strip().lower().encode("utf-8")).hexdigest() != TARGET_EMAIL_HASH:
            return "blocked: target account did not match"

        event = (await db.scalars(select(WeeklyCupEvent).where(
            WeeklyCupEvent.week_start == EVENT_DATE,
        ).with_for_update())).one_or_none()
        if event is None:
            return "blocked: target event not found"

        attempt = (await db.scalars(select(WeeklyCupAttempt).where(
            WeeklyCupAttempt.event_id == event.id, WeeklyCupAttempt.user_id == user.id,
        ).with_for_update())).one_or_none()
        awarded = (await db.scalar(select(UserCup.id).where(or_(
            UserCup.event_id == event.id, UserCup.cup_id == event.cup_id,
        )).limit(1))) is not None
        now = datetime.now(timezone.utc).replace(tzinfo=None)
        blocker = retry_blocker(user, event, attempt, now, awarded)
        if blocker and attempt is None and blocker == "No attempt to reopen.":
            return "ready: no existing attempt; the account can start"
        if blocker:
            return f"blocked: {blocker}"

        prior_grant = await db.scalar(select(Notification.id).where(
            Notification.user_id == user.id, Notification.event_type == NOTIFICATION_TYPE,
            Notification.payload["event_id"].as_string() == str(event.id),
        ).limit(1))
        if prior_grant is not None:
            return "blocked: a retry was already granted for this event"

        await notification_service.create_notification(
            db, user_id=user.id, event_type=NOTIFICATION_TYPE,
            title="\u0110\u00e3 m\u1edf l\u1ea1i l\u01b0\u1ee3t thi Cup",
            message="B\u1ea1n c\u00f3 th\u1ec3 b\u1eaft \u0111\u1ea7u l\u1ea1i khi gi\u1ea3i c\u00f2n m\u1edf.",
            payload={
                "user_id": str(user.id),
                "event_id": str(event.id),
                "attempt_id": str(attempt.id),
                "previous_started_at_utc": attempt.started_at.isoformat(),
                "previous_expires_at_utc": weekly_cup_service._attempt_expires_at(attempt, event).isoformat(),
            },
        )
        await db.delete(attempt)
        await db.commit()
        return "committed: one expired attempt released; timer starts on Start"


async def main() -> None:
    if getenv("RENDER") != "true" or getenv("RENDER_SERVICE_ID") != PRODUCTION_SERVICE_ID:
        print("CUP_RETRY_RELEASE skipped: not the target Render service")
        return
    try:
        result = await asyncio.wait_for(reopen_once(), timeout=20)
        print(f"CUP_RETRY_RELEASE {result}")
    except Exception as error:
        print(f"CUP_RETRY_RELEASE not verified: {type(error).__name__}")
        raise SystemExit(1) from None
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
