# Sẵn sàng triển khai

Trạng thái: **CONDITIONAL / CHƯA DEPLOY**.

## Đã đạt

- Backend 133/133 test pass.
- Frontend lint không có error.
- TypeScript pass.
- Next production build pass khi chạy lại.
- UI smoke và responsive pass.
- Backend health local trả `healthy`, database `available`.
- Source không thay đổi Adaptive/XP/Level/research benchmark.

## Điều kiện còn lại trước production

1. Nâng Next.js khỏi dải 16.0.0-16.4.4 trong worktree riêng, build và regression lại.
2. Smoke `/schedule` trong mạng/VPN truy cập được LHU, gồm success, cache failure và empty week.
3. Xác nhận environment production không bật các cờ research pilot ngoài ý muốn.
4. Backup database production trước deploy; kiểm tra Alembic head và migration plan riêng.
5. Không lấy database local đã chạy scheduler trong đợt test làm nguồn seed production.

## Rollback

- Rollback application bằng revision trước commit triển khai.
- Không rollback database bằng sửa tay. Nếu migration production được duyệt riêng, dùng backup/plan migration đã kiểm chứng.
- Theo dõi 5xx, auth, schedule sync và question submit ngay sau deploy.

## Quyết định

Không tự deploy trong gói công việc này. Source đủ điều kiện bước vào staging sau khi xử lý advisory Next và kiểm thử LHU thực.

