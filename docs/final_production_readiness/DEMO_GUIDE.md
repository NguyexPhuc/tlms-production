# Demo Guide

## Link hien tai

- Web: `https://tlms-production.vercel.app`
- API docs: `https://tlms-api.onrender.com/docs`
- Official Cup: `https://tlms-production.vercel.app/cups`

Khong dung `quangphuc.id.vn` cho buoi demo cho den khi DNS duoc sua.

## Kich ban demo an toan

1. Dang nhap bang tai khoan demo da duoc cap san.
2. Mo Dashboard va gioi thieu level, XP, ky luat va role.
3. Mo Development de xem lo trinh tam tuan va tien do.
4. Mo Questions/Focus Mode va mot ket qua danh gia.
5. Mo Daily Quest va Limit Quest.
6. Mo Schedule; neu LHU live khong co VPN, noi ro la integration dang BLOCKED va chi demo fallback.
7. Mo trang Cup de trinh bay the le official Friday Cup.

Cup preview stateless chua live tren backend production, khong dua vao kich ban demo production. Co the demo preview tren moi truong isolated da test neu can trinh bay co che an toan.

## Du phong

- Neu Render free tier dang cold start, mo `/health` truoc va doi toi khi HTTP 200.
- Neu public alias Vercel gap loi, dung deployment URL `https://tlms-production-j078a6nb5-doxzjc.vercel.app` neu quyen truy cap cho phep.
- Khong seed, reset, sua role hay chay migration trong luc demo.
