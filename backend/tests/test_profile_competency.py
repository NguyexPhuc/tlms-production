from app.schemas.profile import CompetencyOverview, ProfileResponse, ProfileStats, UserBasicInfo
from app.services.profile import ProfileService


def test_proficiency_labels_follow_mastery_thresholds():
    assert ProfileService._proficiency_label(95, 0) == "Chưa đánh giá"
    assert ProfileService._proficiency_label(40, 3) == "Cần củng cố"
    assert ProfileService._proficiency_label(50, 3) == "Cơ bản"
    assert ProfileService._proficiency_label(70, 3) == "Khá"
    assert ProfileService._proficiency_label(85, 3) == "Nâng cao"


def test_profile_response_keeps_backward_compatible_competency_defaults():
    response = ProfileResponse(
        user=UserBasicInfo(
            id="00000000-0000-0000-0000-000000000001",
            email="member@example.com",
            full_name="Member",
            roles=["member"],
            primary_role="member",
        ),
        stats=ProfileStats(
            work_schedule={},
            tasks={},
            achievements={},
        ),
        evidence=[],
        recent_tasks=[],
        upcoming_schedules=[],
    )

    assert response.competency == CompetencyOverview()
    assert response.roadmap is None
