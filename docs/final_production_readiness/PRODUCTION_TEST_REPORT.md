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
- Backend deploy `dep-dcgm4pl9fdbs73c1pc9g`: `live`, commit `3e10d14`.
- OpenAPI: 137 routes va co du hai endpoint Cup preview.
- Security headers: HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, Referrer Policy va Permissions Policy co mat.
- Email khong ton tai: HTTP 404, thong bao yeu cau dang ky.
- Email ton tai + sai mat khau: HTTP 401, `invalid_credentials`.
- Cup preview khong auth: HTTP 401.
- Backend health va docs: moi endpoint 20/20 HTTP 200; khong co HTTP 5xx trong log smoke.
- Lighthouse desktop: 98/100 Performance, 100/100 Accessibility, Best Practices va SEO.

## Phan chua xac minh production

- Authenticated Cup preview production: can mot lan thao tac bang `member@gmail.com`; isolated API va Playwright da PASS.
- LHU live qua VPN/noi bo: BLOCKED.
- Custom domain `quangphuc.id.vn` va `api.quangphuc.id.vn`: BLOCKED boi DNS.
- S4H Auth ngoai he thong: HTTP 520 trong request sai mat khau; TLMS fallback/error mapping van tra 401.

Khong danh dau cac muc tren la PASS.
