# Deployment Report

## Source

- Worktree: `P:\tlms-security-upgrade`.
- Branch: `production/final-readiness`.
- Base commit: `66f1162dd03e87a946e44ef9d9ab2128d3283113`.
- Origin main trước deploy: `e5c95c2f85e2c88caeff8aef83ddd1c045b4d6db`.
- Branch là fast-forward descendant của origin/main.

## Preview

- Vercel deployment: `dpl_CzBqwfAo5FFCbL4BiG98aDBdV4Se`.
- URL: `https://tlms-production-koxmkeu0u-doxzjc.vercel.app`.
- Target: preview.
- State: Ready.
- Protection: Vercel Authentication.

Một project tạm tên `frontend` do CLI tạo nhầm đã được xóa ngay; không có domain TLMS nào trỏ vào project đó.

## Production sequence

1. Commit và push branch checkpoint.
2. Đăng nhập lại Render CLI, xác nhận workspace/service.
3. Deploy backend additive trước; theo dõi build/start/migration logs và `/health`.
4. Test old frontend với new backend.
5. Promote/deploy frontend production.
6. Test auth, dashboard, Daily Quest, Schedule fallback và Cup preview.
7. Đo production-after cùng phương pháp baseline.

Tại checkpoint: production chưa deploy.

