from app.schemas.question import QuestionResponse
from datetime import datetime
from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest

from app.models.development import QuestionStatus
from app.services.question import BASELINE_QUESTIONS, QuestionService, score_text_answer


def test_entry_assessment_has_exactly_five_objective_questions():
    assert len(BASELINE_QUESTIONS) == 5
    for question in BASELINE_QUESTIONS:
        assert set(question["options"]) == {"A", "B", "C", "D"}
        assert question["correct_option"] in question["options"]
        assert question["points"] == 20


def test_entry_assessment_uses_clear_accented_vietnamese():
    expected_titles = [
        "Tư duy 1 - Phân tích lỗi",
        "Tư duy 2 - Dữ liệu đầy đủ",
        "Tư duy 3 - Điều kiện phân quyền",
        "Tư duy 4 - Dữ liệu bất đồng bộ",
        "Tư duy 5 - Nhận diện quy luật",
    ]

    assert [question["title"] for question in BASELINE_QUESTIONS] == expected_titles
    assert all("Đánh giá" in question["learning_objective"] for question in BASELINE_QUESTIONS)


def test_public_question_schema_does_not_expose_answer_key():
    assert "options" in QuestionResponse.model_fields
    assert "correct_option" not in QuestionResponse.model_fields
    assert "expected_answer" not in QuestionResponse.model_fields
    assert "accepted_concepts" not in QuestionResponse.model_fields


def test_semantic_fallback_accepts_equivalent_wording():
    concepts = [
        ["khoa chinh dinh danh duy nhat", "primary key unique identifier"],
        ["khoa ngoai tham chieu", "foreign key reference"],
        ["toan ven tham chieu", "referential integrity"],
    ]
    close_score, _, _, _ = score_text_answer(
        "Primary key nhan dien duy nhat tung dong, con foreign key reference sang bang lien quan de giu referential integrity.",
        accepted_concepts=concepts,
    )
    wrong_score, _, _, _ = score_text_answer(
        "Toi se khoi dong lai may chu va thu lai sau.",
        accepted_concepts=concepts,
    )

    assert close_score >= 70
    assert wrong_score < 50


def test_adaptive_selection_returns_five_nearest_high_ability_questions():
    now = datetime.utcnow()
    baseline = [
        SimpleNamespace(
            id=uuid4(),
            is_baseline=True,
            category="baseline",
            skill_key="problem_solving",
            numeric_difficulty=3.0,
            created_at=now,
        )
        for _ in range(5)
    ]
    adaptive = [
        SimpleNamespace(
            id=uuid4(),
            is_baseline=False,
            category="adaptive",
            skill_key="database",
            numeric_difficulty=difficulty,
            created_at=now,
        )
        for difficulty in [2.0, 3.0, 4.0, 5.0, 6.0, 7.5, 8.0]
    ]
    answers = [
        SimpleNamespace(question_id=question.id, final_score=100.0, ai_score=100.0)
        for question in baseline
    ]

    selected = QuestionService()._sort_questions_for_user(baseline + adaptive, answers, [])

    assert len(selected) == 5
    assert selected[0].numeric_difficulty == 7.5
    assert all(question.category == "adaptive" for question in selected)


def test_deep_assessment_fallback_has_three_clear_vietnamese_scenarios():
    questions = QuestionService()._fallback_deep_questions(6.0)

    assert len(questions) == 3
    assert {question["skill_key"] for question in questions} == {"database", "backend", "frontend"}
    assert all(question["question"] and question["rubric"] for question in questions)
    assert "đặt trùng ghế" in questions[0]["title"].lower()


def test_deep_assessment_rejects_an_incomplete_ai_payload():
    with pytest.raises(ValueError, match="exactly three"):
        QuestionService()._normalize_deep_questions([], 5.0)


@pytest.mark.asyncio
async def test_deep_assessment_submission_bypasses_adaptive_and_research_flow(monkeypatch):
    service = QuestionService()
    question = SimpleNamespace(
        id=uuid4(),
        status=QuestionStatus.ACTIVE,
        category="ai_deep_assessment",
    )
    expected = SimpleNamespace(id=uuid4())
    monkeypatch.setattr(service, "get_question_by_id", AsyncMock(return_value=question))
    deep_submit = AsyncMock(return_value=expected)
    monkeypatch.setattr(service, "_submit_deep_assessment_answer", deep_submit)
    research_lookup = AsyncMock(side_effect=AssertionError("research flow must not run"))
    monkeypatch.setattr(service, "_research_participation", research_lookup)

    result = await service.submit_answer(
        AsyncMock(),
        SimpleNamespace(id=uuid4()),
        question.id,
        "Tôi sẽ dùng transaction và ràng buộc duy nhất.",
    )

    assert result is expected
    deep_submit.assert_awaited_once()
    research_lookup.assert_not_awaited()
