# Performance Before/After

## Production before

Mỗi URL được gọi tuần tự 20 lần ngày 15/12/2026. Timeout là 25 giây.

| URL | Kết quả | Median | P95 | Max |
| --- | --- | ---: | ---: | ---: |
| Render `/health` | 18 x 200, 2 x timeout | 329 ms | 25,004 ms | 25,006 ms |
| Render `/docs` | 20 x 200 | 302 ms | 359 ms | 460 ms |
| Vercel `/login` | 20 x 200 | 227 ms | 504 ms | 1,168 ms |
| Vercel `/` | 20 x 200 | 238 ms | 256 ms | 566 ms |

`/docs` ổn định trong khi `/health` có hai timeout cho thấy vấn đề tập trung ở readiness/database path, không phải toàn bộ HTTP service. Render free-tier cold start vẫn là giới hạn hạ tầng và không thể cam kết loại bỏ bằng code.

## Isolated after

30 request/endpoint trên backend mới, PostgreSQL 16 cô lập, scheduler tắt.

| Endpoint | Kết quả | Median | P95 | Max |
| --- | --- | ---: | ---: | ---: |
| `/health` | 30 x 200 | 9.4 ms | 13.6 ms | 30.1 ms |
| `/auth/me` | 30 x 200 | 9.6 ms | 28.4 ms | 39.4 ms |
| `/development/me` | 30 x 200 | 43.5 ms | 159.9 ms | 184.9 ms |
| `/quests/daily/limit` | 30 x 200 | 22.6 ms | 36.8 ms | 40.6 ms |
| `/cups/weekly` | 30 x 200 | 23.8 ms | 43.4 ms | 55.9 ms |

Đây là số local cô lập, không được diễn giải là production-after.

## Lighthouse desktop login

| Môi trường | Performance | FCP | LCP | TBT | CLS |
| --- | ---: | ---: | ---: | ---: | ---: |
| Production before | 79 | 1,236 ms | 1,236 ms | 328 ms | 0 |
| Isolated after | 87 | 918 ms | 918 ms | 280 ms | 0 |

Hai môi trường khác hạ tầng; bảng chỉ dùng làm smoke, không phải kiểm định nhân quả.

## Thay đổi có căn cứ

- Dashboard: Development, Daily Quest limit và Research progress từ waterfall sang `Promise.allSettled`.
- Schedule: attendance/stats bắt đầu ngay, không chờ LHU sync/timeout.
- PostgreSQL: `pool_pre_ping`, pool recycle 300 giây, giới hạn pool 5 + overflow 5 cho một web worker.
- Cup: bỏ một lần ensure catalog, bỏ query `COUNT(user_cups)`, tái sử dụng event đã chuẩn bị.
- Không thêm index vì EXPLAIN trên schema cô lập đã dùng `ix_weekly_cup_attempts_event_id`, execution 0.280 ms; dữ liệu hiện tại chưa chứng minh cần migration mới.

Production-after phải được bổ sung sau deploy bằng cùng script 20 mẫu.

