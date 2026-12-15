# Production Test Report

## Automated

| Hạng mục | Kết quả |
| --- | --- |
| Backend | 137 passed, 54 warnings deprecation |
| ESLint | 0 error, 78 warning cũ |
| TypeScript | PASS |
| Next build | PASS, 32 routes |
| Playwright | 10/10 PASS, 39.1 giây |
| npm audit | 0 vulnerability |
| git diff check | PASS |

## Browser

Schedule, Development, Questions, Focus Mode, objective result và Cup được kiểm tra. Test bắt HTTP >=500, console error và horizontal overflow.

Viewport: 360x800, 390x844, 768x1024, 1440x1000, 1920x1080.

Ảnh nằm trong `Screenshots/`.

## Production hiện tại

- Existing frontend production `/`, `/login`: 200.
- Existing backend `/docs`: 20/20 trả 200.
- Existing backend `/health`: 18/20 trả 200, 2 timeout 25 giây.
- Preview Vercel mới `/login`: 200, khoảng 0.98 giây.

Production functional smoke của code mới: PENDING cho đến khi backend deploy.

