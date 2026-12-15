# Báo cáo sửa lỗi

## Lịch LHU

- API tuần trả thêm `data_source` và `last_synced_at`.
- API sync trả object có kiểu gồm `status`, `source`, `message`, `synced_at`, số bản ghi và dữ liệu lịch.
- Frontend dùng request sequence để response cũ không ghi đè request mới.
- Lỗi upstream có cache được biểu diễn bằng cảnh báo vàng; lỗi không có cache là cảnh báo đỏ.
- Trạng thái lưu MSSV và đồng bộ lịch được tách riêng.
- Thêm thử lại, loading spinner, điều hướng tuần, về tuần hiện tại, ngày hiện tại, chú giải và tooltip tên môn.
- Trạng thái `partial` có trong contract nhưng chưa được backend suy đoán khi upstream không trả bằng chứng rõ ràng.

## Daily Quest trong Development

- Backend tổng hợp Daily Quest theo ngày nghiệp vụ Asia/Ho_Chi_Minh.
- Response mới: `daily_total`, `daily_completed`, `daily_remaining`, `daily_completion_percent`, `assigned_task_remaining`, `business_date`, `updated_at`.
- Tổng Daily Quest giữ cả quest đã hoàn thành; task quản lý giao được đếm riêng.
- Frontend hiển thị empty state rõ nghĩa thay cho 0/0.
- Candidate phát sự kiện cập nhật sau khi nộp đáp án/minh chứng; Development refetch khi focus, visibility thay đổi, event nội bộ hoặc storage event.

## Baseline

- Backend trả `baseline_progress` gồm `assigned_total`, `submitted`, `correct`, `remaining`, `visible_now`, `completion_percent`.
- Mẫu số lấy từ tập Baseline được giao, không lấy từ số câu còn lại trong response.
- Nhiều answer cho cùng một question chỉ tính một lần trong tiến độ.
- Frontend không hardcode 5 và hiển thị đúng số phiên thực tế.

## Kết quả chấm

- Trắc nghiệm hiển thị đúng/sai, điểm, XP thực nhận, kỹ năng, lựa chọn đã nộp, đáp án đúng và giải thích có thật.
- Chấm đối chiếu đáp án cố định được ghi là chấm tự động, không gắn nhãn AI.
- Confidence chỉ nằm trong phần chi tiết cho loại câu có sử dụng đánh giá AI; không được trình bày như năng lực người học.
- Không hiển thị rubric giả cho trắc nghiệm.

## Container

- Loại bỏ việc hardcode S3 và research pilot flags trong Docker `CMD`.
- Không thay đổi entrypoint hoặc quy trình migration hiện hữu.

