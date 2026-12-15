# Business Logic Audit

## Authentication và RBAC

- Local login, JWT và `/auth/me`: 200.
- Candidate/Member gọi Admin status: 403.
- Mentor gọi manager summary: 200; gọi Admin status: 403.
- Admin gọi Admin status và manager summary: 200.
- Wrong password, token hết hạn và fallback auth tiếp tục được bao phủ bởi test hiện có.

## Daily Quest, Baseline và Development

- Mẫu số Daily Quest dùng giới hạn 5 và không giảm khi hoàn thành.
- Development lấy dữ liệu Daily Quest thật và roadmap 8 tuần.
- Baseline giữ mẫu số ổn định, không trả feedback/đáp án trước submission.
- Không thay đổi thuật toán Adaptive V1/V2, công thức XP hoặc research logging.

## Schedule LHU

- Response cũ không ghi đè response mới nhờ request sequence.
- Có phân biệt sync, cache và không có dữ liệu.
- Attendance/stats không còn chờ LHU sync.
- Live LHU/VPN chưa truy cập được: BLOCKED, không ghi PASS giả.

## Cup

- Luật chính thức vẫn là thứ Sáu, 20 câu, chuyên cần tối thiểu 80%.
- Hòa điểm xếp theo thời gian, sau đó thời điểm nộp.
- Backend bắt buộc đủ 20 đáp án và chỉ chấp nhận option hợp lệ.
- Start dùng PostgreSQL `ON CONFLICT DO NOTHING`; submit dùng conditional update để chống double-click.
- Preview không ghi DB và không tham gia award/leaderboard.

