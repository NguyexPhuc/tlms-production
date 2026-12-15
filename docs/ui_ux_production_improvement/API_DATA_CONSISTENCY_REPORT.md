# Nhất quán API và dữ liệu

## Development dashboard

Nguồn chuẩn cho tiến độ ngày là `daily_quest_progress` do backend tổng hợp. Frontend không tự cộng từ danh sách còn lại.

| Trường | Ý nghĩa |
| --- | --- |
| `daily_total` | Tổng Daily Quest được tạo trong ngày nghiệp vụ |
| `daily_completed` | Số quest ở trạng thái completed |
| `daily_remaining` | `max(total - completed, 0)` |
| `daily_completion_percent` | Tỷ lệ 0-100, bằng 0 khi chưa có quest |
| `assigned_task_remaining` | Task khác đang cần xử lý, không gộp Daily Quest |
| `business_date` | Ngày Asia/Ho_Chi_Minh |
| `updated_at` | Thời điểm tổng hợp response |

## Baseline progress

`assigned_total` ổn định theo tập câu của phiên. `submitted` và `correct` đếm question duy nhất, vì vậy retry hoặc answer trùng không làm tăng tiến độ hai lần.

## Schedule

- `data_source=cache`: response lấy từ dữ liệu đã lưu.
- `data_source=none`: không có lịch đã lưu.
- `last_synced_at`: lấy từ timestamp thực của bản ghi, không tự tạo cho GET.
- Sync response phân biệt `success`, `cached`, `empty`, `partial`; hiện backend chỉ phát trạng thái có thể chứng minh từ service.

## Bảo mật payload câu hỏi

- Public question payload không chứa `feedback`, đáp án đúng hay lời giải.
- `selected_option` và `correct_option` chỉ xuất hiện trong breakdown của answer response sau khi nộp.

## Tương thích

- Các field mới là bổ sung; không đổi enum, FK, scoring formula hay dữ liệu đã lưu.
- Không cần Alembic migration cho các thay đổi trong gói này.

