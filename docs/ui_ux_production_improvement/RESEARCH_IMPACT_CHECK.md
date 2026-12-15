# Kiểm tra ảnh hưởng nghiên cứu

## Không thay đổi

- Adaptive V1/V2 selection policy.
- Skill profile/mastery update formula.
- Baseline scoring formula.
- Difficulty assignment.
- PRE/TRAIN/POST protocol.
- Research export, simulator, frozen evidence và benchmark assets.
- XP/Level của dữ liệu production.

## Thay đổi liên quan câu hỏi

- Chỉ bổ sung API progress và tổ chức lại trình bày.
- `get_baseline_progress` đọc tập câu hiện hữu và answer hiện hữu; không thay đổi thứ tự/chính sách chọn câu.
- Public schema bỏ `feedback` để ngăn lộ lời giải trước submission.
- Breakdown sau nộp bổ sung lựa chọn của người học và đáp án đúng để UI trình bày kết quả có nguồn.

## Artifact nghiên cứu

Các thư mục/ZIP research đang untracked trước công việc này được giữ nguyên và không chỉnh sửa.

## Sự kiện local cần lưu ý

Rebuild container đã kích hoạt migration pending và scheduler trên database local như mô tả trong `TEST_RESULTS.md`. Không có thao tác hoàn tác dữ liệu mù. Nếu local DB là nguồn nghiên cứu cần bảo toàn, phải phục hồi từ snapshot trước lần rebuild thay vì chỉnh tay.

## Kết luận

Source change không sửa thuật toán hay historical research records. Tuy nhiên database local sau rebuild không còn là snapshot trước kiểm thử; không dùng snapshot local hiện tại làm bằng chứng lịch sử nếu chưa đối chiếu backup.

