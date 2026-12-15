# TLMS Final Production Readiness

Ngày kiểm tra: 15/12/2026 (Asia/Ho_Chi_Minh)

## Phạm vi đã hoàn thành

- Bảo toàn checkout chính tại `P:\tlms`; toàn bộ thay đổi nằm trong worktree `P:\tlms-security-upgrade`, branch `production/final-readiness`.
- Nâng Next.js và `eslint-config-next` lên 16.5.1; `npm audit` còn 0 advisory.
- Sửa waterfall ở Dashboard và Schedule bằng cách chạy song song các request độc lập.
- Bổ sung pool pre-ping/recycle cho PostgreSQL để giảm lỗi connection cũ sau thời gian idle.
- Tối ưu Cup dashboard, bỏ truy vấn catalog/count lặp và chống nộp đồng thời bằng conditional update.
- Thêm Cup preview cho allowlist: token ngắn hạn, không ghi attempt, không trao cup, không thay đổi bảng xếp hạng.
- Preview Vercel đã build và trả HTTP 200.

## Bằng chứng

- Backend: 137 passed, gồm 133 test hiện có và 4 test Cup mới.
- ESLint: 0 error, 78 warning cũ.
- TypeScript: PASS.
- Next production build: PASS, 32 routes.
- Playwright: 10/10 PASS, gồm test Cup mới.
- Responsive: 360, 390, 768, 1440 và 1920 px.
- Cup preview API thật trên DB cô lập: `weekly_cup_attempts` giữ nguyên `0 -> 0`.
- RBAC smoke: Candidate, Member, Mentor và Admin cho kết quả 200/403 đúng quyền.

## Trạng thái hiện tại

Frontend preview: `https://tlms-production-koxmkeu0u-doxzjc.vercel.app` (Vercel Authentication).

Production chưa được thay đổi tại thời điểm checkpoint này. Render CLI cần đăng nhập lại trước khi tạo backend deployment và theo dõi logs. Chỉ cập nhật trạng thái SUCCESS sau khi backend và frontend production cùng được xác minh.

| Hạng mục | Trạng thái |
| --- | --- |
| FRONTEND PERFORMANCE | PASS trên isolated/preview; chờ production-after |
| BACKEND PERFORMANCE | PASS trên isolated; chờ production-after |
| BUSINESS LOGIC | PASS |
| DATABASE SAFETY | PASS |
| SECURITY | PASS |
| DAILY QUEST | PASS |
| BASELINE | PASS |
| DEVELOPMENT | PASS |
| ADAPTIVE QUESTIONS | PASS |
| LHU SCHEDULE | BLOCKED cho live VPN; fallback PASS |
| CUP FEATURE | OPEN trong preview allowlist sau backend deploy |
| CUP FUNCTIONAL TEST | PASS |
| PRODUCTION DEPLOYMENT | PENDING |
| READY FOR VIDEO DEMO | NO cho đến khi production smoke hoàn tất |

