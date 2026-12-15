# Cup Feature Report

## Nguyên nhân đang khóa

Module chính thức chỉ mở khi event status là `open`, được tính theo thứ Sáu và múi giờ `Asia/Ho_Chi_Minh`. Đây là luật đúng, không phải lỗi cần đổi ngày.

## Cơ chế demo an toàn

- Feature flag: `WEEKLY_CUP_PREVIEW_ENABLED`.
- Allowlist: `WEEKLY_CUP_PREVIEW_EMAILS`.
- Secret riêng tối thiểu 32 ký tự: `WEEKLY_CUP_PREVIEW_SECRET`.
- Token HS256 gắn `user_id`, loại token, thời điểm bắt đầu và hạn dùng.
- Preview mặc định 60 phút.
- Không có tham số `db` trong start/submit preview; không tạo event attempt, award, XP hay rank.

Production Blueprint hiện cấu hình allowlist `member@gmail.com`. Secret dùng `generateValue`, không hardcode.

## Kiểm thử

- 4 unit test: chấm đủ, thiếu đáp án, token khác user, secret yếu.
- API thật: 20 câu, score được tính; `weekly_cup_attempts` trước/sau đều bằng 0.
- Playwright: mở preview, chọn 20 đáp án, submit, thấy 20/20 và nhãn không tính giải.
- Responsive Cup: 360/390/768/1440/1920.

URL dự kiến sau production deploy: `https://tlms-production.vercel.app/cups`.

