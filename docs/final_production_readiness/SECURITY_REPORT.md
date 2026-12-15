# Security Report

- Next.js: 16.5.1.
- `eslint-config-next`: 16.5.1.
- `npm audit`: 0 info/low/moderate/high/critical trên 467 dependency nodes.
- Không dùng `npm audit fix --force`.
- Backend chạy non-root trong container.
- Security headers và HSTS production được giữ nguyên.
- Preview secret không nằm trong source; Render Blueprint dùng generated value.
- Preview giới hạn email, token ngắn hạn và không làm yếu auth/RBAC.
- Không log token, password, database URL hoặc API key trong báo cáo.

Giới hạn: npm audit không chứng minh an toàn tuyệt đối; live infrastructure logs vẫn phải kiểm tra sau deploy.

