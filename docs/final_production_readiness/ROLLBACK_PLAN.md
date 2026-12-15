# Rollback Plan

## Mốc rollback

- Frontend production hiện tại: deployment `dpl_FLccru1GH14aPVbbcp46LghwWakQ`.
- Git production trước rollout: `origin/main` tại `e5c95c2f85e2c88caeff8aef83ddd1c045b4d6db`.

## Khi nào rollback

- Login/register có HTTP 5xx lặp lại sau khi backend warm.
- Sai RBAC, cộng XP trùng, Daily Quest sai mẫu số.
- Cup preview ghi vào official attempt/award/rank.
- Health không ổn định hơn baseline hoặc lỗi migration.

## Thực hiện

1. Dừng promote frontend nếu backend smoke chưa đạt.
2. Render: rollback về deploy trước bằng Dashboard/CLI sau khi xác nhận service id.
3. Vercel: promote lại deployment `dpl_FLccru1GH14aPVbbcp46LghwWakQ`.
4. Nếu chỉ lỗi preview Cup, đặt `WEEKLY_CUP_PREVIEW_ENABLED=false` và redeploy/restart; không cần đổi schema.
5. Xác minh `/health`, `/login`, auth và dashboard.

Không chạy downgrade Alembic vì rollout này không có migration mới.

