# Rollback Plan

## Moc rollback

- Frontend production moi: `dpl_CUMNE1qWJMuxsEiKEPMnjL5xV1ee`.
- Frontend production truoc rollout: `dpl_FLccru1GH14aPVbbcp46LghwWakQ`.
- Git `origin/main` hien tai: `3e10d142924c2161f76bb04aa79086c53c0ffa06`.
- Git rollback target: `e5c95c2f85e2c88caeff8aef83ddd1c045b4d6db`.
- Backend van dang chay ban cu; chua co backend deploy moi de rollback.

## Khi nao rollback frontend

- Login/register co HTTP 5xx lap lai sau khi backend warm.
- Sai RBAC, route khong truy cap duoc hoac UI regression nghiem trong.
- Security headers bi mat hoac API proxy sai dich.

## Thuc hien

1. Vercel: promote lai deployment `dpl_FLccru1GH14aPVbbcp46LghwWakQ`.
2. Xac minh `https://tlms-production.vercel.app/login`, API proxy va dashboard.
3. Neu backend moi duoc deploy sau khi cap quyen Render va co loi, rollback bang deploy artifact truoc trong Dashboard/CLI.
4. Neu chi loi Cup preview, dat `WEEKLY_CUP_PREVIEW_ENABLED=false` va redeploy/restart; khong can doi schema.

Khong downgrade Alembic vi thay doi nay khong co migration moi. Khong force-push Git trong quy trinh rollback van hanh; dung revert commit hoac deploy artifact cu sau khi duoc phe duyet.
