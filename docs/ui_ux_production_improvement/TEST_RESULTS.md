# Kết quả kiểm thử

Ngày kiểm thử: 2026-12-11, Asia/Saigon.

## Baseline

- Backend targeted trước thay đổi: 18 passed.
- Frontend lint trước thay đổi: 0 errors, 80 warnings.

## Backend

- Targeted regression sau thay đổi: 33 passed.
- Toàn bộ suite: **133 passed**, 54 warnings.
- Warnings: Pydantic class Config, `datetime.utcnow()` và pytest cache permission; không có failure.
- Unit coverage mới: Daily Quest 0/5, 1/5, 3/5, 5/5, không có quest; Baseline mẫu số ổn định, deduplicate answer; public payload không lộ feedback.

Lệnh toàn bộ suite:

```powershell
docker compose exec -T -e PYTHONPATH=/app backend sh -lc "cd /app && pytest -q"
```

## Frontend

- ESLint: 0 errors, 78 warnings; giảm 2 warning so với baseline.
- TypeScript: `npx tsc --noEmit` thành công.
- Next build: compile, type-check và static generation thành công ở lần chạy lại.
- Build lần đầu dừng ở cảnh báo bảo mật Next.js 16.4.3; không tự nâng framework.

## Playwright

- Bộ responsive/smoke: 8 passed.
- Result UI mock không ghi database: 1 passed.
- Viewport: 1440x1000, 1920x1080, 768x1024, 390x844, 360x800.
- Assertions: không horizontal overflow, không console error mới, không HTTP 5xx.
- Browser: Microsoft Edge channel, headless.

## Dependency audit

- Playwright đã nâng từ 1.51.1 lên 1.55.1 để loại advisory mức cao.
- `npm audit --omit=dev` còn 1 nhóm mức moderate thuộc Next.js 16.4.3.
- Bản vá audit đề xuất Next 16.5.1, nằm ngoài range hiện tại; chưa tự động áp dụng.

## Giới hạn và side effect local

- Không gọi được LHU thật một cách ổn định ngoài mạng/VPN nội bộ; các trạng thái upstream thực cần smoke lại trong môi trường có quyền truy cập.
- Khi backend container được rebuild, entrypoint hiện hữu tự chạy Alembic và áp dụng migration pending `037 -> 038_daily_quest_multiple_choice` trên **database local**.
- Scheduler local sau đó expire 25 quest và tạo 25 quest fallback cho 5 user vì local không có AI key. Đây là side effect ngoài ý muốn, không phải thay đổi production và không được che giấu.
- Các GET question trong UI smoke có thể tạo operational served-decision logs nếu tài khoản test thuộc study; không ghi đè answer/benchmark lịch sử.
- Không thực hiện deploy production.

