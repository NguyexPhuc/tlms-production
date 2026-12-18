from datetime import datetime, timedelta
from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest

from app.models.quest import DailyQuestStatus, DailyQuestType
from app.schemas.quest import DailyQuestResponse
from app.services.quest import DailyQuestService


def test_ai_multiple_choice_item_is_normalized_for_server_grading():
    service = DailyQuestService()
    normalized = service._normalize_items(
        [{
            "title": "Backend: chống đặt trùng ghế A10",
            "topic": "backend_concurrency",
            "question": "Hai request API cùng đặt ghế A10 và đều đọc thấy ghế còn trống. Cách xử lý nào an toàn nhất?",
            "options": {
                "A": "Chỉ khóa nút frontend",
                "B": "Dùng transaction và UNIQUE constraint",
                "C": "Chờ 500 ms",
                "D": "Tạo cả hai booking",
            },
            "correct_option": "B",
            "code_snippet": "",
            "image_key": "seat_booking",
            "difficulty": "medium",
            "xp_reward": 40,
        }],
        user_level=4,
    )

    assert len(normalized) == 1
    assert normalized[0]["format"] == "multiple_choice"
    assert normalized[0]["options"]["B"] == "Dùng transaction và UNIQUE constraint"
    assert normalized[0]["correct_option"] == "B"
    assert normalized[0]["question_image_url"] == "/daily-quest/seat-booking-race.png"


@pytest.mark.parametrize(
    "payload",
    [
        {"options": {"A": "a", "B": "b", "C": "c"}, "correct_option": "B"},
        {"options": {"A": "a", "B": "b", "C": "c", "D": "d"}, "correct_option": "X"},
    ],
)
def test_malformed_multiple_choice_item_is_rejected(payload):
    service = DailyQuestService()
    item = {
        "title": "Database: chọn transaction phù hợp",
        "topic": "database_transaction",
        "question": "Nhiều request đồng thời cập nhật cùng một bản ghi trong PostgreSQL. Cách nào an toàn nhất?",
        "difficulty": "medium",
        "xp_reward": 20,
        **payload,
    }

    assert service._normalize_items([item], user_level=3) == []


@pytest.mark.parametrize("level", [2, 5, 8])
def test_fallback_contains_five_gradeable_multiple_choice_questions(level):
    service = DailyQuestService()
    items = service._fallback_items(SimpleNamespace(level=level), {}, 5)

    assert len(items) == 5
    assert len({item["title"] for item in items}) == 5
    assert all(item["format"] == "multiple_choice" for item in items)
    assert all(set(item["options"]) == {"A", "B", "C", "D"} for item in items)
    assert all(item["correct_option"] in item["options"] for item in items)
    assert any(item.get("code_snippet") for item in items)


def test_fallback_difficulty_and_topics_change_with_member_level():
    service = DailyQuestService()
    beginner = service._fallback_items(SimpleNamespace(level=2), {}, 5)
    advanced = service._fallback_items(SimpleNamespace(level=8), {}, 5)

    assert beginner[0]["title"] == "Backend: hai người cùng đặt ghế A10"
    assert advanced[0]["title"] == "Backend: giữ một ghế trên nhiều API instance"
    assert advanced[3]["title"] == "Code: phát hiện lỗi LRU Cache"


def test_selected_set_keeps_a_code_question_and_an_illustrated_question():
    service = DailyQuestService()
    fallback = service._fallback_items(SimpleNamespace(level=5), {}, 5)
    ai_items = [
        {
            "title": f"Backend: câu hỏi AI số {index}",
            "topic": f"ai_topic_{index}",
            "description": "Một câu hỏi kỹ thuật cụ thể.",
            "format": "multiple_choice",
            "options": {"A": "a", "B": "b", "C": "c", "D": "d"},
            "correct_option": "A",
            "code_snippet": None,
            "question_image_url": None,
            "difficulty": fallback[0]["difficulty"],
            "xp_reward": 20,
        }
        for index in range(5)
    ]

    selected = service._select_quest_mix(ai_items, fallback, 5)

    assert any(item.get("code_snippet") for item in selected)
    assert any(item.get("question_image_url") for item in selected)


def test_daily_quest_response_does_not_expose_correct_option():
    assert "correct_option" not in DailyQuestResponse.model_fields


def _answer_test_objects():
    service = DailyQuestService()
    service._expire_old_quests = AsyncMock(return_value=0)
    service._refresh_member_progress = AsyncMock()
    quest = SimpleNamespace(
        id=uuid4(),
        user_id=uuid4(),
        quest_type=DailyQuestType.DAILY,
        status=DailyQuestStatus.PENDING,
        expires_at=service._now() + timedelta(hours=2),
        question_format="single_choice",
        question_options={"A": "Sai", "B": "Đúng", "C": "Sai", "D": "Sai"},
        correct_option="B",
        selected_option=None,
        answer_attempt_count=0,
        submitted_at=None,
        reviewed_at=None,
        ai_score=None,
        ai_feedback=None,
        completed_at=None,
        xp_reward=30,
    )
    user = SimpleNamespace(
        id=quest.user_id,
        current_xp=100,
        level=2,
        has_role=lambda role: role == "member",
        calculate_level=lambda: 2,
    )
    db = SimpleNamespace(
        execute=AsyncMock(return_value=SimpleNamespace(scalar_one_or_none=lambda: quest)),
        commit=AsyncMock(),
        refresh=AsyncMock(),
    )
    return service, quest, user, db


@pytest.mark.asyncio
async def test_correct_answer_completes_quest_and_awards_xp_once():
    service, quest, user, db = _answer_test_objects()
    result = await service.submit_daily_answer(db, quest.id, user, "b")

    assert result["correct"] is True
    assert result["attempt_count"] == 1
    assert quest.status == DailyQuestStatus.COMPLETED
    assert quest.ai_score == 100.0
    assert user.current_xp == 130
    service._refresh_member_progress.assert_awaited_once()


@pytest.mark.asyncio
async def test_wrong_answer_can_be_retried_without_xp():
    service, quest, user, db = _answer_test_objects()
    result = await service.submit_daily_answer(db, quest.id, user, "A")

    assert result["correct"] is False
    assert quest.status == DailyQuestStatus.REJECTED
    assert quest.answer_attempt_count == 1
    assert user.current_xp == 100
    service._refresh_member_progress.assert_not_awaited()


@pytest.mark.asyncio
async def test_current_daily_quest_window_is_trimmed_to_five_active_quests():
    service = DailyQuestService()
    created_at = datetime(2026, 11, 27, 7, 0, 0)
    quests = [
        SimpleNamespace(
            id=uuid4(),
            status=DailyQuestStatus.PENDING,
            created_at=created_at + timedelta(minutes=index),
            proof_text=None,
            proof_link=None,
            proof_image_url=None,
            submitted_at=None,
            reviewed_at=None,
        )
        for index in range(10)
    ]
    service._get_current_window_quests = AsyncMock(return_value=quests)
    db = SimpleNamespace(flush=AsyncMock())

    retained = await service._enforce_current_window_limit(
        db, uuid4(), created_at, created_at + timedelta(days=1), 5
    )

    assert retained == quests[:5]
    assert all(quest.status == DailyQuestStatus.PENDING for quest in quests[:5])
    assert all(quest.status == DailyQuestStatus.EXPIRED for quest in quests[5:])
    db.flush.assert_awaited_once()


@pytest.mark.asyncio
async def test_configured_daily_quest_limit_cannot_exceed_five():
    service = DailyQuestService()
    result = SimpleNamespace(scalar_one_or_none=lambda: SimpleNamespace(quest_limit=10))
    db = SimpleNamespace(execute=AsyncMock(return_value=result))
    user = SimpleNamespace(level=9, roles=["member"])

    assert await service.resolve_quest_limit(db, user) == 5
