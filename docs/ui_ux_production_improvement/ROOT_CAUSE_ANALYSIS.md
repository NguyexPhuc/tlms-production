# Phân tích nguyên nhân gốc

Baseline source: commit `66f1162dd03e87a946e44ef9d9ab2128d3283113`.

## BUG01 - Trạng thái đồng bộ lịch LHU không nhất quán

- Hiện tượng: giao diện có thể tải lịch đã lưu nhưng vẫn hiển thị thông báo lỗi như thể không có dữ liệu.
- Nguyên nhân gốc: API tuần chỉ trả danh sách lịch, không mô tả nguồn dữ liệu hay thời điểm đồng bộ. Frontend dùng nhiều request bất đồng bộ nhưng không ngăn response cũ ghi đè trạng thái mới; lỗi đồng bộ và dữ liệu cache bị biểu diễn bằng cùng một trạng thái.
- File liên quan: `backend/app/api/routes/schedules.py`, `backend/app/schemas/schedule.py`, `frontend/src/app/schedule/page.tsx`, `frontend/src/lib/api.ts`.
- Rủi ro cũ: người dùng hiểu sai lịch cache là lịch vừa đồng bộ thành công; thông báo lỗi cũ tồn tại sau request mới.
- Giới hạn điều tra: API LHU nội bộ không khả dụng ổn định trong môi trường kiểm thử. Không thể xác nhận trạng thái "partial" nếu upstream không cung cấp metadata đáng tin cậy.

## BUG02 - Development hiển thị Daily Quest 0/0

- Hiện tượng: Candidate đã làm Daily Quest nhưng Development lấy bộ đếm từ `UserTask`, dẫn tới 0/0 hoặc số liệu của task do quản lý giao.
- Nguyên nhân gốc: hai nghiệp vụ khác nhau bị dùng chung nguồn tổng hợp. Daily Quest nằm ở model riêng và có vòng đời theo ngày; UserTask là task được giao/nhận.
- File liên quan: `backend/app/services/development.py`, `backend/app/schemas/development.py`, `frontend/src/app/member/development/page.tsx`, `frontend/src/app/candidate/page.tsx`.
- Rủi ro cũ: quest đã hoàn thành bị bỏ khỏi tổng; tổng số thay đổi theo số còn lại; timezone ngày nghiệp vụ có thể lệch UTC.

## BUG03 - Mẫu số Baseline giảm dần

- Hiện tượng: bộ đếm dùng danh sách câu hiện còn hiển thị làm tổng số phiên, nên 0/4 có thể thành 0/3 sau khi nộp.
- Nguyên nhân gốc: API danh sách không trả snapshot tiến độ ổn định; frontend tự suy diễn từ độ dài response.
- File liên quan: `backend/app/services/question.py`, `backend/app/api/routes/questions.py`, `backend/app/schemas/question.py`, `frontend/src/app/candidate/questions/page.tsx`.
- Rủi ro cũ: không phân biệt số được giao, đã nộp, đúng, còn lại và đang hiển thị.

## Rò rỉ nội dung đánh giá

- `QuestionResponse` công khai từng có trường `feedback`; trường này có thể chứa giải thích trước khi người dùng nộp.
- Khắc phục bằng cách loại `feedback` khỏi public response. Đáp án và giải thích chỉ được đưa vào response chấm điểm sau submission.

## Khởi động container

- Dockerfile cũ ép `STORAGE_BACKEND=s3` và bật ba cờ research pilot trong `CMD` ở mọi lần khởi động.
- Đây là nguyên nhân container local cố chạy backup/setup/smoke ngoài ý muốn.
- Dockerfile mới chỉ gọi `/app/entrypoint.sh`; các cờ vẫn tồn tại và phải được bật chủ động bằng environment khi thực sự cần.

