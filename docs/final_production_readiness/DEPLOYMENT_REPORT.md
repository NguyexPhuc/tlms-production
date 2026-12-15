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
- Health hien tai: HTTP 200.
- OpenAPI hien tai: 126 routes, chua co `/api/v1/cups/weekly/preview/start` va `/api/v1/cups/weekly/preview/submit`.
- Tai khoan CLI: `nguyenphuc123bh1@gmail.com`.
- Workspace truy cap duoc: `tea-dcggid6c6qcc73es3f4g`, khong co service.
- Workspace so huu service cu: `tea-dbgufl9srm7s73eqdqe0`, tai khoan hien tai bi 403/404.
- Sau khi `main` va CI success, OpenAPI duoc theo doi 30 lan trong 10 phut va van la ban cu. Auto-deploy khong xay ra.

Backend production deployment duoc danh dau `BLOCKED`, khong phai `PASS`. Frontend moi tuong thich nguoc voi backend cu, nen rollout frontend duoc giu lai.

## Custom domain

- Vercel da gan alias `quangphuc.id.vn`, nhung public DNS van tro toi Microsoft IIS `13.67.69.121` va tra 404.
- `api.quangphuc.id.vn` khong ton tai trong DNS.
- Can sua DNS truoc khi dung hai custom domain; hien tai su dung `tlms-production.vercel.app` va `tlms-api.onrender.com`.

## Buoc con lai

1. Dang nhap Render bang tai khoan so huu `srv-dbgv22bbc2fs73bmgjj0`, hoac moi `nguyenphuc123bh1@gmail.com` vao workspace cu.
2. Xac minh deploy dang live va bien production hien tai.
3. Cap nhat cac bien `WEEKLY_CUP_PREVIEW_*` theo Blueprint, khong thay secret bang gia tri hardcode.
4. Deploy commit `3e10d14`, theo doi build/start logs va `/health` den trang thai `live`.
5. Xac minh OpenAPI, Cup preview isolation, auth va RBAC.
6. Cap nhat DNS custom domain neu muon dung `quangphuc.id.vn`.
