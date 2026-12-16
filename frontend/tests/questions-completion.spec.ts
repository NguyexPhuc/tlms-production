import { expect, test } from '@playwright/test';

const baseUrl = process.env.TLMS_AFTER_BASE_URL || 'http://localhost:3001';

test('completed entry assessment hides stale questions and shows the final state', async ({ page }) => {
  await page.context().addCookies([
    {
      name: 'accessToken',
      value: 'test-token',
      domain: 'localhost',
      path: '/',
      httpOnly: false,
      secure: false,
      sameSite: 'Lax',
    },
  ]);

  await page.route(/\/api\/v1\/users\/me$/, async (route) => {
    await route.fulfill({
      json: {
        id: '33333333-3333-4333-8333-333333333333',
        s4h_user_id: 'test-member',
        email: 'member@example.com',
        full_name: 'Thành viên kiểm thử',
        roles: ['member'],
        primary_role: 'member',
        status: 'active',
        current_xp: 100,
        discipline_score: 100,
        member_level: 'new',
        level: 2,
        created_at: '2026-12-16T00:00:00Z',
        updated_at: '2026-12-16T00:00:00Z',
      },
    });
  });
  await page.route(/\/api\/v1\/questions\/answers(?:\?.*)?$/, async (route) => {
    await route.fulfill({ json: [] });
  });
  await page.route(/\/api\/v1\/questions(?:\?.*)?$/, async (route) => {
    await route.fulfill({
      json: {
        questions: [
          {
            id: '11111111-1111-4111-8111-111111111111',
            title: 'Câu hỏi cũ không được hiển thị',
            question: 'Dữ liệu stale từ API',
            difficulty: 'medium',
            category: 'adaptive',
            skill_key: 'backend',
            question_type: 'short_answer',
            numeric_difficulty: 5,
            source: 'system',
            is_baseline: false,
            points: 20,
            target_member_level: 'new',
            creator_type: 'system',
            status: 'active',
            created_at: '2026-12-16T00:00:00Z',
            updated_at: '2026-12-16T00:00:00Z',
          },
        ],
        total: 1,
        baseline_progress: {
          assigned_total: 5,
          submitted: 5,
          correct: 4,
          remaining: 0,
          visible_now: 0,
          completion_percent: 100,
        },
      },
    });
  });

  await page.goto(`${baseUrl}/candidate/questions`, { waitUntil: 'networkidle' });

  await expect(page.getByText('Đã hoàn thành đánh giá đầu vào')).toBeVisible();
  await expect(page.getByText('Hoàn thành 5/5 câu trắc nghiệm')).toBeVisible();
  await expect(page.getByText('Đã hoàn thành', { exact: true })).toBeVisible();
  await expect(page.getByText('Câu hỏi cũ không được hiển thị')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Bắt đầu/i })).toHaveCount(0);
  await expect(page.getByText('Đang phát triển', { exact: true })).toHaveCount(0);
});
