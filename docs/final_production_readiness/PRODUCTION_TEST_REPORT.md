# Production Test Report

## Automated

| Hang muc | Ket qua |
| --- | --- |
| Backend | 137 passed, 54 warning deprecation |
| ESLint | 0 error, 78 warning cu |
| TypeScript | PASS |
| Next build | PASS, 32 routes |
| Playwright | 10/10 PASS, 39.1 giay |
| npm audit | 0 vulnerability |
| GitHub Actions run #29 | SUCCESS |
| git diff check | PASS |

## Browser va responsive

Schedule, Development, Questions, Focus Mode, objective result va Cup da duoc kiem tra trong isolated E2E. Test bat HTTP >=500, console error va horizontal overflow.

Viewport: 360x800, 390x844, 768x1024, 1440x1000, 1920x1080.

Anh nam trong `Screenshots/`, gom hai anh login truc tiep tu production moi:

- `production-login-desktop.png`
- `production-login-mobile.png`

## Production smoke

- Vercel deployment `dpl_CUMNE1qWJMuxsEiKEPMnjL5xV1ee`: `READY`.
- `https://tlms-production.vercel.app/login`: HTTP 200.
- Backend `https://tlms-api.onrender.com/health`: HTTP 200.
- Security headers: HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, Referrer Policy va Permissions Policy co mat.
- Email khong ton tai: HTTP 404, thong bao yeu cau dang ky.
- Email ton tai + sai mat khau: HTTP 401, `invalid_credentials`.
- Lighthouse desktop: 98/100 Performance, 100/100 Accessibility, Best Practices va SEO.

## Phan chua xac minh production

- Backend moi khong duoc deploy: OpenAPI van 126 routes va khong co endpoint Cup preview.
- Cup preview production: BLOCKED.
- LHU live qua VPN/noi bo: BLOCKED.
- Custom domain `quangphuc.id.vn` va `api.quangphuc.id.vn`: BLOCKED boi DNS.

Khong danh dau cac muc tren la PASS.
