# Performance Before/After

## Production before

Moi URL duoc goi tuan tu 20 lan ngay 15/12/2026. Timeout la 25 giay.

| URL | Ket qua | Median | P95 | Max |
| --- | --- | ---: | ---: | ---: |
| Render `/health` | 18 x 200, 2 x timeout | 329 ms | 25,004 ms | 25,006 ms |
| Render `/docs` | 20 x 200 | 302 ms | 359 ms | 460 ms |
| Vercel `/login` | 20 x 200 | 227 ms | 504 ms | 1,168 ms |
| Vercel `/` | 20 x 200 | 238 ms | 256 ms | 566 ms |

`/docs` on dinh trong khi `/health` co timeout cho thay readiness/database path va free-tier cold start can duoc theo doi rieng.

## Isolated after

30 request/endpoint tren backend moi, PostgreSQL 16 co lap, scheduler tat.

| Endpoint | Ket qua | Median | P95 | Max |
| --- | --- | ---: | ---: | ---: |
| `/health` | 30 x 200 | 9.4 ms | 13.6 ms | 30.1 ms |
| `/auth/me` | 30 x 200 | 9.6 ms | 28.4 ms | 39.4 ms |
| `/development/me` | 30 x 200 | 43.5 ms | 159.9 ms | 184.9 ms |
| `/quests/daily/limit` | 30 x 200 | 22.6 ms | 36.8 ms | 40.6 ms |
| `/cups/weekly` | 30 x 200 | 23.8 ms | 43.4 ms | 55.9 ms |

Day la so local co lap, khong duoc dien giai la production-after.

## Frontend production after

Deployment: `dpl_CUMNE1qWJMuxsEiKEPMnjL5xV1ee`.

### Lighthouse desktop login

| Moi truong | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Production before | 79 | - | - | - | 1,236 ms | 1,236 ms | 328 ms | 0 |
| Production after | 98 | 100 | 100 | 100 | 592 ms | 592 ms | 114 ms | 0 |

### Sequential curl

Luot dau ngay sau rollout:

| URL | Ket qua | Median | P95 | Max |
| --- | --- | ---: | ---: | ---: |
| Vercel `/login` | 20 x 200 | 644 ms | 7,154 ms | 7,827 ms |
| Vercel `/` | 20 x 200 | 261 ms | 1,456 ms | 1,883 ms |
| Render `/health` | 20 x 200 | 1,439 ms | 4,095 ms | 7,856 ms |

Luot warm thu hai:

| URL | Ket qua | Median | P95 | Max |
| --- | --- | ---: | ---: | ---: |
| Vercel `/login` | 19 x 200, 1 x client timeout | 497 ms | 2,232 ms | 30,016 ms |
| Render `/health` | 20 x 200 | 838 ms | 1,594 ms | 1,652 ms |

Mot client timeout tai Vercel khong xuat hien trong Lighthouse hay functional smoke. Vi mau curl chiu anh huong DNS/TLS/mang may do va Render free tier, bao cao khong tuyen bo latency production duoc cai thien dong nhat. Ket qua render tren trinh duyet cai thien ro, nhung tail latency can tiep tuc monitor.

## Thay doi co can cu

- Dashboard: Development, Daily Quest limit va Research progress tu waterfall sang `Promise.allSettled`.
- Schedule: attendance/stats bat dau ngay, khong cho LHU sync/timeout.
- PostgreSQL: `pool_pre_ping`, recycle 300 giay, pool 5 + overflow 5 cho mot web worker.
- Cup: bo truy van catalog/count lap va tai su dung event da chuan bi.
- Khong them index vi EXPLAIN da dung `ix_weekly_cup_attempts_event_id`, execution 0.280 ms.

## Backend production after

Deployment: `dep-dcgm4pl9fdbs73c1pc9g`.

| URL | Ket qua | Median | P95 | Max |
| --- | --- | ---: | ---: | ---: |
| Render `/health` | 20 x 200 | 443 ms | 2,317 ms | 3,312 ms |
| Render `/docs` | 20 x 200 | 320 ms | 2,001 ms | 3,251 ms |
| Vercel `/login` | 20 x 200 | 182 ms | 782 ms | 1,199 ms |
| Vercel `/cups` | 20 x 200 | 182 ms | 1,791 ms | 3,297 ms |

Sau deploy, `/health` khong con timeout 25 giay trong mau 20 request va frontend median duoi 200 ms. P95 cua Render van dao dong do free-tier/Neon va khong duoc dien giai la SLA.
