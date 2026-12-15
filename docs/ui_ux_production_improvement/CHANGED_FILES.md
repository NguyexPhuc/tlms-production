# Danh sách file thay đổi

## Backend

- `backend/Dockerfile`: bỏ cờ S3/research pilot hardcode khi startup.
- `backend/app/api/routes/questions.py`: trả Baseline progress.
- `backend/app/api/routes/schedules.py`: contract nguồn/trạng thái sync lịch.
- `backend/app/schemas/development.py`: schema Daily Quest progress.
- `backend/app/schemas/question.py`: schema progress và ẩn feedback public.
- `backend/app/schemas/schedule.py`: schema sync/source/timestamp.
- `backend/app/services/development.py`: tổng hợp Daily Quest theo ngày.
- `backend/app/services/question.py`: tổng hợp Baseline và breakdown sau nộp.
- `backend/tests/test_production_progress.py`: regression tests mới.

## Frontend

- `frontend/src/app/candidate/page.tsx`: phát tín hiệu refresh Daily Quest.
- `frontend/src/app/candidate/questions/page.tsx`: assessment center, focus mode và result UI.
- `frontend/src/app/member/development/page.tsx`: Daily Goal và Development UI.
- `frontend/src/app/schedule/page.tsx`: state machine sync/cache và responsive schedule.
- `frontend/src/lib/api.ts`: typed schedule API.
- `frontend/src/types/development.ts`: Daily Quest progress type.
- `frontend/src/types/question.ts`: Baseline progress/result breakdown type.
- `frontend/src/types/schedule.ts`: sync/source types.
- `frontend/package.json`, `frontend/package-lock.json`: Playwright 1.55.1.
- `frontend/playwright.config.ts`: cấu hình Edge headless.
- `frontend/tests/production-ui.spec.ts`: smoke, responsive và evidence tests.

## Tài liệu

- `docs/ui_ux_production_improvement/`: báo cáo và ảnh Before/After.

Không xóa model, migration, API, research asset hoặc dữ liệu người dùng.

