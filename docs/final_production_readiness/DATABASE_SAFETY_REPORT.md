# Database Safety Report

## Cách ly

- Không đọc hoặc dùng production `DATABASE_URL`.
- Test dùng network `tlms-final-net`, volume `tlms-final-postgres`, database `tlms_final_test`.
- `RUN_SCHEDULER=false`, `AUTO_CREATE_SCHEMA=false`, AI/Zalo/pilot auto setup tắt.
- Alembic chỉ chạy trên database rỗng cô lập, lên head `038_daily_quest_multiple_choice`.

## Migration

Thay đổi cuối không tạo migration. Cup preview stateless nên production database không cần bảng/column mới.

## Integrity

- Unique `(event_id, user_id)` của official Cup được giữ nguyên.
- Start dùng upsert no-op khi trùng.
- Submit chỉ update khi `submitted_at IS NULL`.
- Preview test chứng minh attempt rows `0 -> 0`.
- EXPLAIN dùng index event, execution 0.280 ms trên DB cô lập.

Không reset, seed hoặc xóa dữ liệu production.

