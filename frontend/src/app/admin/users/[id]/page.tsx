'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Gauge,
  Target,
  UserRound,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient } from '@/lib/api';
import { User } from '@/types';
import { ProfileResponse } from '@/types/profile';

const formatNumber = (value: number) => new Intl.NumberFormat('vi-VN', {
  maximumFractionDigits: 1,
}).format(value);

const formatDate = (value?: string | null) => value
  ? new Date(value).toLocaleDateString('vi-VN')
  : 'Chưa có';

const scoreTone = (value: number) => {
  if (value >= 80) return 'text-emerald-700 bg-emerald-50';
  if (value >= 60) return 'text-blue-700 bg-blue-50';
  if (value >= 40) return 'text-amber-700 bg-amber-50';
  return 'text-red-700 bg-red-50';
};

export default function AdminMemberCapabilityPage() {
  const params = useParams();
  const router = useRouter();
  const { user: currentUser, isLoading: authLoading } = useAuth();
  const userId = params.id as string;
  const [member, setMember] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [userData, profileData] = await Promise.all([
        apiClient.getUser(userId),
        apiClient.getUserProfile(userId),
      ]);
      setMember(userData);
      setProfile(profileData);
    } catch (requestError: unknown) {
      const detail = requestError && typeof requestError === 'object' && 'response' in requestError
        ? (requestError as { response?: { data?: { detail?: string } } }).response?.data?.detail
        : undefined;
      setError(detail || 'Không thể tải hồ sơ năng lực thành viên.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!authLoading && !currentUser) {
      router.replace('/login');
      return;
    }
    if (currentUser && !currentUser.roles.includes('admin')) {
      router.replace('/dashboard');
      return;
    }
    if (currentUser?.roles.includes('admin')) {
      void loadData();
    }
  }, [authLoading, currentUser, loadData, router]);

  if (authLoading || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
      </div>
    );
  }

  if (error || !member || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="w-full max-w-md rounded-lg border border-red-200 bg-white p-6 text-center">
          <p className="font-semibold text-red-700">{error || 'Không tìm thấy thành viên.'}</p>
          <Link href="/admin/users" className="mt-4 inline-flex text-sm font-medium text-blue-600 hover:text-blue-700">
            Quay lại danh sách
          </Link>
        </div>
      </div>
    );
  }

  const { stats, competency, roadmap } = profile;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Link href="/admin/users" title="Quay lại" className="mt-0.5 rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50">
              <ArrowLeft size={18} />
            </Link>
            <div>
              <p className="text-xs font-semibold uppercase text-blue-600">Hồ sơ năng lực</p>
              <h1 className="text-2xl font-bold">{member.full_name || member.email}</h1>
              <p className="mt-1 text-sm text-slate-500">
                {member.student_id ? `MSSV ${member.student_id} · ` : ''}{member.email}
              </p>
            </div>
          </div>
          <Link
            href={`/mentor/tasks/create?assignee=${member.id}`}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <ClipboardList size={17} />
            Giao nhiệm vụ hoặc Quest
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6">
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-6">
          {[
            { label: 'Trình độ', value: competency.proficiency_level, icon: Gauge },
            { label: 'Level', value: member.level, icon: UserRound },
            { label: 'Tổng XP', value: member.current_xp, icon: Target },
            { label: 'Mastery TB', value: `${formatNumber(competency.average_mastery)}%`, icon: BookOpenCheck },
            { label: 'Tỷ lệ đúng', value: `${formatNumber(competency.overall_accuracy)}%`, icon: CheckCircle2 },
            { label: 'Chuyên cần', value: `${formatNumber(stats.work_schedule.attendance_rate)}%`, icon: CalendarDays },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-semibold uppercase">{label}</span>
                <Icon size={17} />
              </div>
              <p className="mt-2 text-xl font-bold text-slate-900">{value}</p>
            </div>
          ))}
        </section>

        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="flex flex-col gap-2 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-bold">Năng lực theo kỹ năng</h2>
              <p className="text-sm text-slate-500">Dữ liệu từ câu trả lời và bộ máy câu hỏi thích ứng.</p>
            </div>
            <p className="text-sm text-slate-600">{competency.evaluated_skills} kỹ năng · {competency.total_attempts} lượt làm</p>
          </div>
          {competency.skills.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">Chưa đủ lượt làm để đánh giá kỹ năng.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Kỹ năng</th>
                    <th className="px-5 py-3">Mức thành thạo</th>
                    <th className="px-5 py-3">Độ tin cậy</th>
                    <th className="px-5 py-3">Độ khó hiện tại</th>
                    <th className="px-5 py-3">Kết quả</th>
                    <th className="px-5 py-3">Chủ đề</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {competency.skills.map((skill) => (
                    <tr key={skill.skill_key}>
                      <td className="px-5 py-4 font-semibold text-slate-900">{skill.skill_key}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-100">
                            <div className="h-full rounded-full bg-blue-600" style={{ width: `${Math.min(100, Math.max(0, skill.mastery_score))}%` }} />
                          </div>
                          <span className={`rounded px-2 py-1 text-xs font-semibold ${scoreTone(skill.mastery_score)}`}>
                            {formatNumber(skill.mastery_score)}%
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4">{formatNumber(skill.confidence * 100)}%</td>
                      <td className="px-5 py-4">{formatNumber(skill.current_difficulty)}/10</td>
                      <td className="px-5 py-4">
                        <p className="font-medium">{skill.correct_count}/{skill.attempts_count} đúng</p>
                        <p className="text-xs text-slate-500">Điểm gần nhất: {skill.last_score ?? '—'}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-xs text-emerald-700">Mạnh: {skill.strong_topics.join(', ') || 'Chưa xác định'}</p>
                        <p className="mt-1 text-xs text-amber-700">Cần ôn: {skill.weak_topics.join(', ') || 'Chưa xác định'}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="font-bold">Lịch sử đánh giá gần đây</h2>
              <p className="text-sm text-slate-500">Điểm, tốc độ trả lời và mức độ đúng của từng câu.</p>
            </div>
            {competency.recent_question_attempts.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-slate-500">Chưa có lịch sử câu hỏi.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {competency.recent_question_attempts.map((attempt) => (
                  <div key={attempt.id} className="grid gap-2 px-5 py-4 sm:grid-cols-[1fr_auto]">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{attempt.question_title}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {attempt.skill_key || 'Chưa phân loại'} · {attempt.topic || 'Chưa có chủ đề'} · Lần {attempt.attempt_number}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className={`font-bold ${attempt.is_correct === true ? 'text-emerald-600' : attempt.is_correct === false ? 'text-red-600' : 'text-slate-700'}`}>
                        {attempt.score != null ? `${formatNumber(attempt.score)} điểm` : 'Chờ chấm'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {attempt.response_time_seconds != null ? `${formatNumber(attempt.response_time_seconds)} giây` : 'Chưa đo thời gian'} · {formatDate(attempt.created_at)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <h2 className="font-bold">Tiến độ lộ trình</h2>
              {roadmap ? (
                <div className="mt-4 space-y-3">
                  <div className="flex items-end justify-between">
                    <p className="text-2xl font-bold">Tuần {roadmap.current_week}/{roadmap.total_weeks}</p>
                    <p className="text-sm font-semibold text-blue-600">{formatNumber(roadmap.progress_percentage)}%</p>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-blue-600" style={{ width: `${Math.min(100, roadmap.progress_percentage)}%` }} />
                  </div>
                  <p className="text-sm font-medium">{roadmap.current_week_title || roadmap.current_stage}</p>
                  <p className="text-sm text-slate-500">Ngày {roadmap.current_day}/{roadmap.total_days}</p>
                  <div className="flex flex-wrap gap-2">
                    {roadmap.current_skill_targets.map((skill) => (
                      <span key={skill} className="rounded bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700">{skill}</span>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-500">Thành viên chưa có lộ trình.</p>
              )}
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <h2 className="font-bold">Hiệu suất công việc</h2>
              <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
                <div><dt className="text-slate-500">Task hoàn thành</dt><dd className="mt-1 text-lg font-bold">{stats.tasks.total_tasks_completed}</dd></div>
                <div><dt className="text-slate-500">Core Task</dt><dd className="mt-1 text-lg font-bold">{stats.tasks.core_tasks_completed}</dd></div>
                <div><dt className="text-slate-500">Bounty Task</dt><dd className="mt-1 text-lg font-bold">{stats.tasks.bounty_tasks_completed}</dd></div>
                <div><dt className="text-slate-500">Tiến độ Core</dt><dd className="mt-1 text-lg font-bold">{formatNumber(stats.tasks.core_task_progress)}%</dd></div>
                <div><dt className="text-slate-500">Kỷ luật</dt><dd className="mt-1 text-lg font-bold">{formatNumber(stats.achievements.discipline_score)}</dd></div>
                <div><dt className="text-slate-500">Đủ điều kiện thăng cấp</dt><dd className="mt-1 text-lg font-bold">{stats.achievements.is_ready_to_promote ? 'Có' : 'Chưa'}</dd></div>
              </dl>
            </div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="font-bold">Task gần đây</h2>
            <div className="mt-4 divide-y divide-slate-100">
              {profile.recent_tasks.length ? profile.recent_tasks.map((task) => (
                <div key={`${task.task_id}-${task.submitted_at}`} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <div><p className="font-medium">{task.title}</p><p className="text-xs text-slate-500">{task.status} · {formatDate(task.submitted_at)}</p></div>
                  <span className="font-semibold text-emerald-600">+{task.xp_earned} XP</span>
                </div>
              )) : <p className="py-6 text-center text-sm text-slate-500">Chưa có task hoàn thành.</p>}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="font-bold">Minh chứng năng lực</h2>
            <div className="mt-4 divide-y divide-slate-100">
              {profile.evidence.length ? profile.evidence.slice(0, 6).map((item) => (
                <div key={item.id} className="py-3 text-sm">
                  <div className="flex items-center justify-between gap-3"><p className="font-medium">{item.title}</p><span className="text-xs uppercase text-slate-500">{item.status}</span></div>
                  <p className="mt-1 text-xs text-slate-500">{item.tags.join(', ') || 'Chưa gắn kỹ năng'} · {formatDate(item.created_at)}</p>
                </div>
              )) : <p className="py-6 text-center text-sm text-slate-500">Chưa có minh chứng.</p>}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
