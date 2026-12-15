# Deployment Report

## Source

- Worktree: `P:\tlms-security-upgrade`.
- Branch: `production/final-readiness`.
- Commit: `3e10d142924c2161f76bb04aa79086c53c0ffa06`.
- `origin/main` truoc rollout: `e5c95c2f85e2c88caeff8aef83ddd1c045b4d6db`.
- `origin/main` sau fast-forward: `3e10d142924c2161f76bb04aa79086c53c0ffa06`.
- GitHub Actions production run `#29`: SUCCESS.

## Vercel

- Final preview: `dpl_5m9hTyKPccMYwfCHxk2dvbDwffLU`.
- Preview URL: `https://tlms-production-os4xodloo-doxzjc.vercel.app`.
- Production deployment: `dpl_CUMNE1qWJMuxsEiKEPMnjL5xV1ee`.
- Production deployment URL: `https://tlms-production-j078a6nb5-doxzjc.vercel.app`.
- Public alias da xac minh: `https://tlms-production.vercel.app`.
- Trang thai: `READY`; `/login` tra HTTP 200.

## Render

- Public service: `srv-dbgv22bbc2fs73bmgjj0` / `https://tlms-api.onrender.com`.
- Workspace: `tea-dbgufl9srm7s73eqdqe0`.
- Previous live deploy: `dep-dc5egau1egvs73bldq8g`, commit `ed199be`.
- New live deploy: `dep-dcgm4pl9fdbs73c1pc9g`, commit `3e10d14`.
- Trigger: manual API deploy after GitHub CI success.
- Build/start: Docker build PASS, database readiness PASS, Alembic transactional PASS, application startup PASS.
- Health hien tai: HTTP 200, database `available`.
- OpenAPI hien tai: 137 routes; co `/api/v1/cups/weekly/preview/start` va `/api/v1/cups/weekly/preview/submit`.
- Error-level log sau startup khong co application exception. S4H Auth ngoai he thong tra HTTP 520 trong mot request sai mat khau, TLMS tra 401 va khong phat sinh HTTP 5xx.

Bay bien moi duoc cap nhat rieng le qua Render API: bon bien Cup preview va ba bien database pool. Danh sach environment cu khong bi thay the; gia tri secret khong duoc ghi vao repo hay bao cao.

## Custom domain

- Vercel da gan alias `quangphuc.id.vn`, nhung public DNS van tro toi Microsoft IIS `13.67.69.121` va tra 404.
- `api.quangphuc.id.vn` khong ton tai trong DNS.
- Can sua DNS truoc khi dung hai custom domain; hien tai su dung `tlms-production.vercel.app` va `tlms-api.onrender.com`.

## Buoc con lai

1. Dang nhap `member@gmail.com` va chay mot Cup preview de xac nhan UI allowlist tren production; isolated API va Playwright da PASS.
2. Cap nhat DNS custom domain neu muon dung `quangphuc.id.vn`.
3. Kiem tra LHU live khi co VPN/noi bo.
