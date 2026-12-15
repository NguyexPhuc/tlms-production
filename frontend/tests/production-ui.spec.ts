import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';

const token = process.env.TLMS_TEST_TOKEN;
const beforeBaseUrl = process.env.TLMS_BEFORE_BASE_URL || 'http://localhost:3000';
const afterBaseUrl = process.env.TLMS_AFTER_BASE_URL || 'http://localhost:3001';
const screenshotRoot = process.env.TLMS_SCREENSHOT_ROOT
  ? path.resolve(process.env.TLMS_SCREENSHOT_ROOT)
  : path.resolve(
      __dirname,
      '../../docs/ui_ux_production_improvement/BEFORE_AFTER_SCREENSHOTS'
    );

async function authenticate(page: Page) {
  if (!token) throw new Error('TLMS_TEST_TOKEN is required');
  await page.context().addCookies([
    {
      name: 'accessToken',
      value: token,
      domain: 'localhost',
      path: '/',
      httpOnly: false,
      secure: false,
      sameSite: 'Lax',
      expires: Math.floor(Date.now() / 1000) + 3600,
    },
  ]);
}

async function assertHealthyPage(page: Page, url: string) {
  const serverErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on('response', (response) => {
    if (response.status() >= 500) serverErrors.push(`${response.status()} ${response.url()}`);
  });
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  await page.goto(url, { waitUntil: 'networkidle' });
  await expect(page.locator('body')).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(2);
  expect(serverErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
}

test.describe('TLMS production UI evidence', () => {
  test.beforeEach(async ({ page }) => authenticate(page));

  for (const target of [
    { slug: 'schedule', path: '/schedule' },
    { slug: 'development', path: '/member/development' },
    { slug: 'questions', path: '/candidate/questions' },
  ]) {
    test(`${target.slug} before and after desktop`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 1000 });
      await assertHealthyPage(page, `${beforeBaseUrl}${target.path}`);
      await page.screenshot({ path: path.join(screenshotRoot, `before-${target.slug}-1440.png`), fullPage: true });

      await assertHealthyPage(page, `${afterBaseUrl}${target.path}`);
      await page.screenshot({ path: path.join(screenshotRoot, `after-${target.slug}-1440.png`), fullPage: true });
    });
  }

  test('question focus mode before and after', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await assertHealthyPage(page, `${beforeBaseUrl}/candidate/questions`);
    await page.getByRole('button', { name: /Trả lời|Cập nhật answer|Bắt đầu|Tiếp tục/i }).first().click();
    await page.screenshot({ path: path.join(screenshotRoot, 'before-question-focus-1440.png'), fullPage: true });

    await assertHealthyPage(page, `${afterBaseUrl}/candidate/questions`);
    await page.getByRole('button', { name: /Bắt đầu|Tiếp tục/i }).first().click();
    await expect(page.getByRole('button', { name: /Xác nhận câu trả lời/i })).toBeVisible();
    await page.screenshot({ path: path.join(screenshotRoot, 'after-question-focus-1440.png'), fullPage: true });
  });

  test('question result before and after without writing database', async ({ page }) => {
    const question = {
      id: '11111111-1111-4111-8111-111111111111',
      title: 'Backend: chống đặt trùng ghế',
      question: 'Hai người cùng đặt ghế A10 trong cùng một thời điểm. Backend nên bảo vệ dữ liệu bằng cách nào?',
      description: null,
      difficulty: 'medium',
      category: 'baseline',
      topic: 'concurrency',
      skill_key: 'backend',
      question_type: 'multiple_choice',
      numeric_difficulty: 4,
      source: 'system',
      learning_objective: 'Đánh giá khả năng xử lý tranh chấp dữ liệu.',
      is_baseline: true,
      points: 20,
      expected_duration_minutes: 5,
      target_member_level: 'diligent',
      creator_type: 'system',
      options: {
        A: 'Chỉ khóa nút đặt ghế trên frontend',
        B: 'Dùng transaction và ràng buộc UNIQUE trong database',
        C: 'Thêm độ trễ 500 ms trước khi lưu',
        D: 'Cho phép cả hai booking rồi sửa thủ công',
      },
      status: 'active',
      created_at: '2026-12-09T08:00:00',
      updated_at: '2026-12-09T08:00:00',
    };
    let submitted = false;

    await page.route(/\/api\/v1\/questions\/answers(?:\?.*)?$/, async (route) => {
      if (route.request().method() === 'GET') await route.fulfill({ json: [] });
      else await route.continue();
    });
    await page.route(/\/api\/v1\/questions\/[^/]+\/answer$/, async (route) => {
      submitted = true;
      await route.fulfill({
        json: {
          id: '22222222-2222-4222-8222-222222222222',
          user_id: '33333333-3333-4333-8333-333333333333',
          question_id: question.id,
          question,
          answer: `B. ${question.options.B}`,
          ai_score: 100,
          ai_feedback: 'Đáp án chính xác. Transaction và UNIQUE constraint ngăn hai booking cùng giữ một ghế.',
          ai_confidence: 1,
          ai_breakdown: { grading_mode: 'objective', selected_option: 'B', correct_option: 'B' },
          final_score: 100,
          points_awarded: 20,
          status: 'ai_reviewed',
          submitted_at: '2026-12-09T08:05:00',
          created_at: '2026-12-09T08:05:00',
          updated_at: '2026-12-09T08:05:00',
        },
      });
    });
    await page.route(/\/api\/v1\/questions(?:\?.*)?$/, async (route) => {
      const progress = submitted
        ? { assigned_total: 1, submitted: 1, correct: 1, remaining: 0, visible_now: 1, completion_percent: 100 }
        : { assigned_total: 1, submitted: 0, correct: 0, remaining: 1, visible_now: 1, completion_percent: 0 };
      await route.fulfill({ json: { questions: [question], total: 1, baseline_progress: progress } });
    });

    for (const target of [
      { name: 'before', base: beforeBaseUrl },
      { name: 'after', base: afterBaseUrl },
    ]) {
      submitted = false;
      await page.goto(`${target.base}/candidate/questions`, { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: /Trả lời|Bắt đầu/i }).first().click();
      await page.getByRole('radio', { name: /B\s+/i }).click();
      await page.getByRole('button', { name: /Nộp đáp án|Xác nhận câu trả lời/i }).click();
      await expect(page.getByText(/Trả lời chính xác|Kết quả vừa chấm/i).first()).toBeVisible();
      await page.screenshot({ path: path.join(screenshotRoot, `${target.name}-question-result-1440.png`), fullPage: true });
    }
  });

  test('weekly cup preview is isolated from the official ranking', async ({ page }) => {
    const questions = Array.from({ length: 20 }, (_, index) => ({
      id: `q${String(index + 1).padStart(2, '0')}`,
      question: `Câu hỏi kiểm thử Cup ${index + 1}`,
      options: ['A', 'B', 'C', 'D'].map((id) => ({ id, text: `Lựa chọn ${id}` })),
    }));
    const cups = Array.from({ length: 8 }, (_, index) => ({
      id: `11111111-1111-4111-8111-11111111111${index}`,
      code: `cup_${index + 1}`,
      title: `Cup ${index + 1}`,
      description: 'Cup kiểm thử giao diện.',
      icon: `C${index + 1}`,
      color: '#f59e0b',
      sort_order: (index + 1) * 10,
      is_active: true,
      is_awarded: false,
    }));
    const dashboard = {
      event: {
        id: '22222222-2222-4222-8222-222222222222',
        week_start: '2026-12-18',
        opens_at: '2026-12-17T17:00:00',
        closes_at: '2026-12-18T17:00:00',
        status: 'scheduled',
        cup: cups[0],
        questions: [],
      },
      cups,
      leaderboard: [],
      my_eligibility: {
        eligible: true,
        reason: null,
        discipline_score: 100,
        min_discipline_score: 80,
        my_rank: null,
        can_start: false,
        can_submit: false,
      },
      my_attempt: null,
      remaining_cups: 8,
      min_discipline_score: 80,
      next_event_at: '2026-12-17T17:00:00',
      updated_at: '2026-12-15T08:00:00',
      preview: { available: true, reason: null, affects_official_ranking: false },
    };

    await page.route(/\/api\/v1\/cups\/weekly$/, async (route) => route.fulfill({ json: dashboard }));
    await page.route(/\/api\/v1\/cups\/weekly\/preview\/start$/, async (route) => route.fulfill({
      json: {
        message: 'Đã mở bài thi thử. Kết quả không tính vào giải chính thức.',
        preview_token: 'preview-token',
        questions,
        started_at: '2026-12-15T08:00:00',
        expires_at: '2099-12-15T09:00:00',
        affects_official_ranking: false,
      },
    }));
    await page.route(/\/api\/v1\/cups\/weekly\/preview\/submit$/, async (route) => {
      const payload = route.request().postDataJSON() as { preview_token: string; answers: Record<string, string> };
      expect(payload.preview_token).toBe('preview-token');
      expect(Object.keys(payload.answers)).toHaveLength(20);
      await route.fulfill({
        json: {
          message: 'Đã chấm bài thi thử. Kết quả không được lưu và không tính vào bảng xếp hạng.',
          score: 20,
          total_questions: 20,
          duration_seconds: 42,
          affects_official_ranking: false,
        },
      });
    });

    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(`${afterBaseUrl}/cups`, { waitUntil: 'networkidle' });
    await expect(page.getByText(/không được lưu, không trao cup/i)).toBeVisible();
    await page.getByRole('button', { name: 'Thi thử ngay' }).click();
    const radios = page.locator('input[type="radio"]');
    for (let index = 0; index < 20; index += 1) {
      await radios.nth(index * 4).check();
    }
    await page.getByRole('button', { name: 'Nộp bài kiểm tra' }).click();
    await expect(page.getByText(/Điểm: 20\/20/i)).toBeVisible();
    await expect(page.getByText(/không tính vào bảng xếp hạng/i)).toBeVisible();
    await page.screenshot({ path: path.join(screenshotRoot, 'after-cup-preview-1440.png'), fullPage: true });
  });

  for (const viewport of [
    { name: 'desktop-1920', width: 1920, height: 1080 },
    { name: 'tablet-768', width: 768, height: 1024 },
    { name: 'mobile-390', width: 390, height: 844 },
    { name: 'mobile-360', width: 360, height: 800 },
  ]) {
    test(`responsive after ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      for (const target of [
        { slug: 'schedule', path: '/schedule' },
        { slug: 'development', path: '/member/development' },
        { slug: 'questions', path: '/candidate/questions' },
        { slug: 'cups', path: '/cups' },
      ]) {
        await assertHealthyPage(page, `${afterBaseUrl}${target.path}`);
        await page.screenshot({
          path: path.join(screenshotRoot, `after-${target.slug}-${viewport.name}.png`),
          fullPage: true,
        });
      }
    });
  }
});
