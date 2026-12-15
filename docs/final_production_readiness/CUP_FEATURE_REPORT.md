# Cup Feature Report

## Official Friday Cup

- Mo thu Sau theo gio Viet Nam.
- Yeu cau chuyen can toi thieu theo cau hinh, mac dinh 80%.
- Bai thi 20 cau; xep hang theo diem, sau do thoi gian hoan thanh.
- Chi co tam cup official duoc trao.
- Backend yeu cau du 20 dap an va kiem tra option ID.
- Start dung `INSERT ... ON CONFLICT DO NOTHING`; submit dung conditional `UPDATE ... WHERE submitted_at IS NULL RETURNING` de tranh race condition.

## Safe preview

- Feature flag va allowlist rieng.
- Token HS256 ngan han, gan voi user ID; secret toi thieu 32 ky tu.
- Khong co tham so `db` trong start/submit preview.
- Khong tao official event, attempt, award, XP hay rank.
- UI hien ro: khong luu, khong trao cup, khong doi bang xep hang.
- Frontend giu token preview trong `sessionStorage`, khong hardcode secret.

## Bang chung

- 4 backend test moi PASS.
- Isolated API: 20 cau, cham diem dung, `weekly_cup_attempts` giu `0 -> 0`.
- Playwright: mo preview, chon 20 dap an, submit, thay 20/20 va nhan khong tinh giai.

## Production status

- Official Cup hien co van truy cap tai `https://tlms-production.vercel.app/cups`.
- Frontend va backend moi da live.
- Backend OpenAPI co hai endpoint preview; request khong auth bi chan HTTP 401.
- Preview duoc bat rieng cho `member@gmail.com`, thoi han 60 phut.
- Secret 48 byte duoc sinh ngau nhien va luu trong Render; khong hardcode hay commit.
- Isolated test va Playwright chung minh preview khong ghi official attempt/award. Mot authenticated production click-through van can thuc hien bang tai khoan allowlist.
