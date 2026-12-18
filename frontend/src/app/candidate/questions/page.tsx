'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  Clock3,
  ListChecks,
  LoaderCircle,
  RotateCcw,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { MemberLevel } from '@/types';
import { BaselineProgress, DeepAssessment, Question, QuestionAnswer } from '@/types/question';
import { TaskCreatorType, TaskDifficulty } from '@/types/task';

const levelLabels: Record<MemberLevel, string> = {
  new: 'Thành viên mới',
  diligent: 'Thành viên chuyên cần',
  official: 'Thành viên chính thức',
};

const difficultyLabels: Record<string, string> = {
  easy: 'Cơ bản',
  medium: 'Trung bình',
  hard: 'Nâng cao',
  advanced: 'Chuyên sâu',
  expert: 'Thử thách',
};

const skillLabels: Record<string, string> = {
  database: 'Cơ sở dữ liệu',
  backend: 'Phát triển Backend',
  frontend: 'Phát triển giao diện',
  problem_solving: 'Giải quyết vấn đề',
  api: 'Thiết kế API',
  debugging: 'Gỡ lỗi',
};

function skillLabel(value?: string | null) {
  if (!value) return 'Tư duy công nghệ';
  return skillLabels[value] || value.replaceAll('_', ' ');
}

function questionSourceLabel(question: Question) {
  if (question.source !== 'ai') return 'Cơ chế dự phòng TLMS';
  if (question.source_name?.toLowerCase().includes('gemini')) return 'AI (Gemini)';
  return question.source_name ? `AI (${question.source_name.replace(/\s+AI$/i, '')})` : 'AI';
}

export default function QuestionsPage() {
  const router = useRouter();
  const { user, isLoading, refreshUser } = useAuth();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<QuestionAnswer[]>([]);
  const [pendingAnswers, setPendingAnswers] = useState<QuestionAnswer[]>([]);
  const [baselineProgress, setBaselineProgress] = useState<BaselineProgress>({
    assigned_total: 0,
    submitted: 0,
    correct: 0,
    remaining: 0,
    visible_now: 0,
    completion_percent: 0,
  });
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);
  const [answerText, setAnswerText] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState('');
  const [lastGradedAnswer, setLastGradedAnswer] = useState<QuestionAnswer | null>(null);
  const [deepAssessment, setDeepAssessment] = useState<DeepAssessment | null>(null);
  const [deepGenerating, setDeepGenerating] = useState(false);
  const [deepError, setDeepError] = useState('');
  const [createForm, setCreateForm] = useState({
    title: '',
    question: '',
    description: '',
    difficulty: 'medium' as TaskDifficulty,
    category: '',
    points: 10,
    expected_duration_minutes: 30,
    target_member_level: 'new' as MemberLevel,
    creator_type: 'manager' as TaskCreatorType,
    topic: '',
    skill_key: '',
    numeric_difficulty: 3,
    learning_objective: '',
    expected_answer: '',
  });

  const canManage = user?.roles?.includes('mentor') || user?.roles?.includes('admin');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [questionData, answerData] = await Promise.all([
        apiClient.listQuestions(),
        apiClient.listQuestionAnswers(false),
      ]);
      setQuestions(questionData.questions);
      setBaselineProgress(questionData.baseline_progress);
      setAnswers(answerData);

      const baselineIsComplete = questionData.baseline_progress.assigned_total > 0
        && questionData.baseline_progress.remaining === 0;
      if (baselineIsComplete) {
        try {
          setDeepAssessment(await apiClient.getDeepAssessment());
          setDeepError('');
        } catch (error) {
          console.error('Failed to load deep assessment:', error);
          setDeepError('Chưa thể tải đánh giá chuyên sâu. Bài đánh giá đầu vào của bạn vẫn được giữ nguyên.');
        }
      } else {
        setDeepAssessment(null);
      }

      if (canManage) {
        const pending = await apiClient.listQuestionAnswers(true);
        setPendingAnswers(pending);
      }
    } catch (error) {
      console.error('Failed to load questions:', error);
    } finally {
      setLoading(false);
    }
  }, [canManage]);

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login');
      return;
    }
    if (user) void loadData();
  }, [isLoading, user, router, loadData]);

  useEffect(() => {
    if (!selectedQuestion || selectedQuestion.question_type !== 'multiple_choice') return;
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toUpperCase();
      if (!submitting && ['A', 'B', 'C', 'D'].includes(key) && selectedQuestion.options?.[key]) {
        setAnswerText(key);
        setSubmissionError('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedQuestion, submitting]);

  const submitAnswer = async () => {
    if (!selectedQuestion || !answerText.trim()) return;
    try {
      setSubmitting(true);
      setSubmissionError('');
      const gradedAnswer = await apiClient.submitQuestionAnswer(selectedQuestion.id, answerText.trim());
      const isDeepAssessment = selectedQuestion.category === 'ai_deep_assessment';
      setLastGradedAnswer(gradedAnswer);
      setSelectedQuestion(null);
      setAnswerText('');
      if (!isDeepAssessment) {
        void refreshUser();
        window.dispatchEvent(new CustomEvent('tlms:assessment-updated'));
      }
      await loadData();
    } catch (error: any) {
      setSubmissionError(error.response?.data?.detail || 'Không thể nộp câu trả lời. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const generateDeepAssessment = async () => {
    try {
      setDeepGenerating(true);
      setDeepError('');
      setDeepAssessment(await apiClient.generateDeepAssessment());
    } catch (error: any) {
      setDeepError(error.response?.data?.detail || 'Không thể tạo câu hỏi lúc này. Vui lòng thử lại.');
    } finally {
      setDeepGenerating(false);
    }
  };

  const createQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await apiClient.createQuestion({
        ...createForm,
        category: createForm.category || undefined,
        description: createForm.description || undefined,
        expected_answer: createForm.expected_answer || undefined,
      });
      setCreateForm({
        title: '',
        question: '',
        description: '',
        difficulty: 'medium',
        category: '',
        points: 10,
        expected_duration_minutes: 30,
        target_member_level: 'new',
        creator_type: 'manager' as TaskCreatorType,
        topic: '',
        skill_key: '',
        numeric_difficulty: 3,
        learning_objective: '',
        expected_answer: '',
      });
      await loadData();
    } catch (error: any) {
      alert(error.response?.data?.detail || 'Không thể tạo question');
    } finally {
      setSubmitting(false);
    }
  };

  const reviewAnswer = async (answerId: string, approved: boolean) => {
    try {
      await apiClient.reviewQuestionAnswer(answerId, {
        status: approved ? 'approved' : 'rejected',
        manager_score: approved ? 90 : 40,
        feedback: approved ? 'Đạt yêu cầu.' : 'Cần bổ sung thêm nội dung.',
      });
      await loadData();
    } catch (error: any) {
      alert(error.response?.data?.detail || 'Không thể review answer');
    }
  };

  if (isLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-gray-300 border-t-[#1E90FF] rounded-full animate-spin" />
      </div>
    );
  }

  const answerByQuestionId = new Map(answers.map((answer) => [answer.question_id, answer]));
  const baselineInProgress = baselineProgress.assigned_total > 0 && baselineProgress.remaining > 0;
  const baselineComplete = baselineProgress.assigned_total > 0 && baselineProgress.remaining === 0;
  const assessedSkills = Array.from(
    new Set(
      [...questions, ...answers.map((answer) => answer.question).filter((question): question is Question => Boolean(question))]
        .map((question) => question.skill_key)
        .filter(Boolean)
    )
  ) as string[];
  const deepAnswers = deepAssessment?.answers ?? [];
  const deepAnswerByQuestionId = new Map(deepAnswers.map((answer) => [answer.question_id, answer]));
  const deepScoredAnswers = deepAnswers.filter(
    (answer) => answer.ai_score !== null && answer.ai_score !== undefined
  );
  const deepTotalScore = deepScoredAnswers.length > 0
    ? deepScoredAnswers.reduce((sum, answer) => sum + Number(answer.ai_score ?? 0), 0) / deepScoredAnswers.length
    : null;
  const deepCriteria = ['correctness', 'understanding', 'reasoning', 'application'].map((key) => {
    const scores = deepScoredAnswers
      .map((answer) => answer.ai_breakdown?.[key])
      .filter((value): value is number => typeof value === 'number');
    return {
      key,
      score: scores.length > 0 ? scores.reduce((sum, value) => sum + value, 0) / scores.length : null,
    };
  });
  const scoreBreakdownLabels: Record<string, string> = {
    correctness: 'Tính chính xác',
    understanding: 'Mức độ hiểu kiến thức',
    reasoning: 'Khả năng suy luận',
    application: 'Khả năng vận dụng',
  };

  const renderAiResult = (answer: QuestionAnswer, elevated = false) => {
    if (answer.ai_score === null || answer.ai_score === undefined) return null;

    const breakdown = answer.ai_breakdown ?? {};
    const isObjective = breakdown.grading_mode === 'objective' || answer.question?.question_type === 'multiple_choice';
    const isCorrect = isObjective ? answer.ai_score === 100 : answer.ai_score >= 70;
    const selectedOption = typeof breakdown.selected_option === 'string'
      ? breakdown.selected_option
      : answer.answer.trim().charAt(0).toUpperCase();
    const feedbackCorrectOption = answer.ai_feedback?.match(/(?:Correct option|Đáp án đúng):\s*([A-D])/i)?.[1]?.toUpperCase();
    const correctOption = typeof breakdown.correct_option === 'string'
      ? breakdown.correct_option
      : feedbackCorrectOption;
    const selectedText = answer.question?.options?.[selectedOption] || answer.answer;
    const correctText = correctOption ? answer.question?.options?.[correctOption] : undefined;
    const numericBreakdown = Object.entries(breakdown).filter(
      (entry): entry is [string, number] => !isObjective && typeof entry[1] === 'number'
    );
    const strengths = Array.isArray(breakdown.strengths)
      ? breakdown.strengths.filter((item): item is string => typeof item === 'string')
      : [];
    const missing = Array.isArray(breakdown.missing)
      ? breakdown.missing.filter((item): item is string => typeof item === 'string')
      : [];
    const scoreColor = isCorrect ? 'text-emerald-700' : 'text-amber-700';
    const cardClass = elevated
      ? 'rounded-lg border border-slate-200 bg-white p-5 shadow-sm'
      : 'mt-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm';
    const isDeepAssessment = answer.question?.category === 'ai_deep_assessment';
    const gradingSource = breakdown.grading_mode === 'ai'
      ? `AI${typeof breakdown.ai_provider === 'string' ? ` (${breakdown.ai_provider === 'gemini' ? 'Gemini' : breakdown.ai_provider})` : ''}`
      : 'Cơ chế dự phòng TLMS';

    return (
      <div className={cardClass}>
        <div className="flex items-start gap-3">
          {isCorrect ? <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-600" size={26} /> : <XCircle className="mt-0.5 shrink-0 text-amber-600" size={26} />}
          <div className="min-w-0 flex-1">
            <h3 className={`text-lg font-bold ${scoreColor}`}>
              {isCorrect ? 'Trả lời chính xác' : 'Chưa chính xác, cùng xem lại nhé'}
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              {isObjective ? 'Chấm tự động theo đáp án của ngân hàng câu hỏi.' : 'Kết quả đã được đánh giá theo nội dung câu trả lời.'}
            </p>
          </div>
        </div>

        <div className={`mt-4 grid grid-cols-2 gap-3 ${isDeepAssessment ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
          <ResultMetric label="Điểm" value={`${answer.ai_score.toFixed(0)}/100`} />
          {!isDeepAssessment && <ResultMetric label="XP thực nhận" value={`+${answer.points_awarded}`} />}
          <ResultMetric label="Kỹ năng" value={skillLabel(answer.question?.skill_key)} />
        </div>

        {!isObjective && (
          <p className="mt-3 text-xs font-medium text-slate-500">Nguồn chấm điểm: {gradingSource}</p>
        )}

        {isObjective && (
          <div className="mt-4 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
            <p><span className="font-semibold text-slate-700">Bạn đã chọn:</span> {selectedOption}. {selectedText}</p>
            {correctOption && <p><span className="font-semibold text-slate-700">Đáp án đúng:</span> {correctOption}. {correctText || 'Nội dung đáp án không có sẵn.'}</p>}
            {answer.ai_feedback && (
              <p className="border-t border-slate-200 pt-2 text-slate-600">{answer.ai_feedback.replace(/^(Correct answer\.|Correct option:\s*[A-D]\.|Đáp án chính xác\.|Đáp án đúng:\s*[A-D]\.)\s*/i, '') || 'Ngân hàng câu hỏi chưa có phần giải thích chi tiết.'}</p>
            )}
          </div>
        )}

        {!isObjective && answer.ai_feedback && (
          <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
            <p className="text-xs font-semibold text-slate-500">Nhận xét</p>
            <p className="mt-1">{answer.ai_feedback}</p>
          </div>
        )}

        {numericBreakdown.length > 0 && (
          <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
            {numericBreakdown.map(([key, value]) => (
              <div key={key} className="rounded-lg bg-white/80 p-2">
                <div className="flex items-center justify-between text-[11px] text-gray-500">
                  <span>{scoreBreakdownLabels[key] || key}</span>
                  <span>{value.toFixed(0)}</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-gray-100">
                  <div
                    className="h-1.5 rounded-full bg-gradient-to-r from-[#1E90FF] to-[#9333ea]"
                    style={{ width: `${Math.min(Math.max(value, 0), 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {(strengths.length > 0 || missing.length > 0) && (
          <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
            {strengths.length > 0 && (
              <div className="rounded-lg bg-white/80 p-2">
                <p className="text-xs font-semibold text-[#32CD32]">Điểm mạnh</p>
                <p className="mt-1 text-xs text-gray-600">{strengths.join(', ')}</p>
              </div>
            )}
            {missing.length > 0 && (
              <div className="rounded-lg bg-white/80 p-2">
                <p className="text-xs font-semibold text-[#FFA500]">Điểm cần cải thiện</p>
                <p className="mt-1 text-xs text-gray-600">{missing.join(', ')}</p>
              </div>
            )}
          </div>
        )}

        {!isObjective && answer.ai_confidence !== null && answer.ai_confidence !== undefined && (
          <p className="mt-4 text-xs text-slate-500">
            Độ tin cậy của kết quả chấm: <strong>{(answer.ai_confidence * 100).toFixed(0)}%</strong>. Chỉ số này không phải phần trăm năng lực của người học.
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase text-indigo-600">Trung tâm đánh giá TLMS</p>
              <h1 className="text-xl font-bold text-slate-900">Đánh giá năng lực công nghệ</h1>
            </div>
            <Link href="/member/development" className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-700">
              <ArrowLeft size={18} /> Quay lại tiến độ
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <section className="overflow-hidden rounded-lg bg-indigo-600 p-6 text-white shadow-sm">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <div className="flex items-center gap-2 text-sm font-medium text-indigo-100"><Target size={17} /> {user?.member_level ? levelLabels[user.member_level] : 'Thành viên'}</div>
              <h2 className="mt-2 text-2xl font-bold">
                {baselineComplete ? 'Đã hoàn thành đánh giá đầu vào' : 'Bài đánh giá đầu vào'}
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-indigo-100">
                {baselineComplete
                  ? 'Kết quả 5 câu trắc nghiệm đã được ghi nhận để cá nhân hóa lộ trình của bạn.'
                  : 'Hoàn thành 5 câu trắc nghiệm nền tảng để hệ thống đánh giá năng lực ban đầu.'}
              </p>
            </div>
            <div className="rounded-lg bg-white/15 px-4 py-3 text-sm">
              <span className="block text-indigo-100">Trạng thái</span>
              <strong>{baselineComplete ? 'Đã hoàn thành' : baselineInProgress ? 'Đang đánh giá' : 'Sẵn sàng'}</strong>
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="grid gap-4 sm:grid-cols-3">
            <OverviewMetric icon={<ListChecks size={19} />} label="Tổng số câu đầu vào" value={String(baselineProgress.assigned_total)} />
            <OverviewMetric icon={<BookOpenCheck size={19} />} label="Đã trả lời" value={String(baselineProgress.submitted)} />
            <OverviewMetric icon={<CircleHelp size={19} />} label="Còn lại" value={String(baselineProgress.remaining)} />
          </div>
          <div className="mt-5 flex items-center justify-between text-sm">
            <span className="font-semibold">Tiến độ đánh giá đầu vào</span>
            <span className="font-bold text-indigo-700">{baselineProgress.submitted}/{baselineProgress.assigned_total}</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100" aria-label={`Tiến độ ${baselineProgress.completion_percent}%`}>
            <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${baselineProgress.completion_percent}%` }} />
          </div>
          {assessedSkills.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {assessedSkills.map((skill) => <span key={skill} className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">{skillLabel(skill)}</span>)}
            </div>
          )}
        </section>
        {lastGradedAnswer && (
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-gray-900">
                  {lastGradedAnswer.question?.question_type === 'multiple_choice' ? 'Kết quả vừa chấm' : 'Kết quả AI vừa chấm'}
                </h2>
                <p className="text-sm text-gray-500 mt-0.5">
                  {lastGradedAnswer.question?.title || 'Câu trả lời mới nhất'}
                </p>
              </div>
              <button
                onClick={() => setLastGradedAnswer(null)}
                className="rounded-lg px-3 py-1.5 text-sm text-gray-500 hover:bg-gray-100"
              >
                Ẩn
              </button>
            </div>
            {renderAiResult(lastGradedAnswer, true)}
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => setLastGradedAnswer(null)} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
                Câu tiếp theo <ArrowRight size={16} />
              </button>
              <button onClick={() => setLastGradedAnswer(null)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                <RotateCcw size={16} /> Quay lại danh sách
              </button>
              <Link href="/member/development" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Về trang tổng quan</Link>
            </div>
          </section>
        )}

        {canManage && (
          <section className="bg-white rounded-xl border border-gray-200 shadow-sm">
            <div className="px-5 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">Tạo Question</h2>
            </div>
            <form onSubmit={createQuestion} className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-4">
              <input
                required
                value={createForm.title}
                onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                placeholder="Tiêu đề"
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
              <select
                value={createForm.target_member_level}
                onChange={(e) => setCreateForm({ ...createForm, target_member_level: e.target.value as MemberLevel })}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
              >
                {Object.entries(levelLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              <textarea
                required
                value={createForm.question}
                onChange={(e) => setCreateForm({ ...createForm, question: e.target.value })}
                placeholder="Nội dung câu hỏi"
                className="lg:col-span-2 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                rows={3}
              />
              <input
                value={createForm.category}
                onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                placeholder="Category"
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
              <input
                value={createForm.skill_key}
                onChange={(e) => setCreateForm({ ...createForm, skill_key: e.target.value })}
                placeholder="Skill key: backend, database, frontend..."
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
              <input
                value={createForm.topic}
                onChange={(e) => setCreateForm({ ...createForm, topic: e.target.value })}
                placeholder="Topic"
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
              <select
                value={createForm.difficulty}
                onChange={(e) => setCreateForm({ ...createForm, difficulty: e.target.value as TaskDifficulty })}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
                <option value="advanced">Advanced</option>
                <option value="expert">Expert</option>
              </select>
              <input
                type="number"
                min={1}
                max={10}
                step={0.5}
                value={createForm.numeric_difficulty}
                onChange={(e) => setCreateForm({ ...createForm, numeric_difficulty: Number(e.target.value) })}
                placeholder="Độ khó 1-10"
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
              <textarea
                value={createForm.learning_objective}
                onChange={(e) => setCreateForm({ ...createForm, learning_objective: e.target.value })}
                placeholder="Learning objective"
                className="lg:col-span-2 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                rows={2}
              />
              <textarea
                value={createForm.expected_answer}
                onChange={(e) => setCreateForm({ ...createForm, expected_answer: e.target.value })}
                placeholder="Đáp án kỳ vọng"
                className="lg:col-span-2 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                rows={3}
              />
              <button
                disabled={submitting}
                className="lg:col-span-2 px-4 py-2 bg-[#1E90FF] text-white rounded-lg hover:bg-[#1a7de0] text-sm font-medium disabled:opacity-50"
              >
                {submitting ? 'Đang lưu' : 'Tạo Question'}
              </button>
            </form>
          </section>
        )}

        {baselineComplete ? (
          <>
          <section className="rounded-lg border border-emerald-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <CheckCircle2 size={24} />
                </span>
                <div>
                  <h2 className="font-semibold text-slate-900">Hoàn thành 5/5 câu trắc nghiệm</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Bạn đã hoàn tất bài đánh giá đầu vào. Không còn câu hỏi nào trong lượt này.
                  </p>
                  <p className="mt-2 text-sm font-medium text-emerald-700">
                    {baselineProgress.correct}/{baselineProgress.assigned_total} câu đạt yêu cầu
                  </p>
                </div>
              </div>
              <Link
                href="/member/development"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Xem tiến độ <ArrowRight size={16} />
              </Link>
            </div>
          </section>
          <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-indigo-700">
                    <Sparkles size={17} /> Đánh giá bổ sung, không bắt buộc
                  </div>
                  <h2 className="mt-2 text-xl font-bold text-slate-900">Đánh giá chuyên sâu bằng AI</h2>
                  <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
                    Ba tình huống được chọn theo kết quả đầu vào của bạn. Hãy trả lời theo cách bạn hiểu; phần này không cộng XP và không thay đổi lộ trình.
                  </p>
                </div>
                {deepAssessment?.questions.length ? (
                  <span className="w-fit rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                    Đã chấm {deepScoredAnswers.length}/3 câu
                  </span>
                ) : null}
              </div>
            </div>

            {!deepAssessment?.questions.length ? (
              <div className="px-5 py-8 text-center sm:px-6">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-700">
                  <Sparkles size={24} />
                </span>
                <h3 className="mt-3 font-semibold text-slate-900">Sẵn sàng tạo bài đánh giá riêng cho bạn</h3>
                <p className="mx-auto mt-1 max-w-xl text-sm text-slate-600">
                  Hệ thống ưu tiên Gemini. Nếu AI tạm thời không khả dụng, TLMS sẽ dùng ba tình huống dự phòng và ghi rõ nguồn.
                </p>
                {deepError && <p className="mx-auto mt-3 max-w-xl rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{deepError}</p>}
                <button
                  onClick={generateDeepAssessment}
                  disabled={deepGenerating}
                  className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {deepGenerating ? <LoaderCircle size={17} className="animate-spin" /> : <Sparkles size={17} />}
                  {deepGenerating ? 'AI đang tạo câu hỏi...' : 'Tạo 3 câu hỏi bằng AI'}
                </button>
              </div>
            ) : (
              <div className="p-5 sm:p-6">
                {deepTotalScore !== null && (
                  <div className="mb-5 rounded-lg bg-slate-50 p-4">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-xs font-semibold uppercase text-slate-500">Điểm tổng hiện tại</p>
                        <p className="mt-1 text-3xl font-bold text-indigo-700">{deepTotalScore.toFixed(0)}<span className="text-base text-slate-500">/100</span></p>
                      </div>
                      <div className="grid flex-1 grid-cols-2 gap-2 lg:max-w-3xl lg:grid-cols-4">
                        {deepCriteria.map(({ key, score }) => (
                          <div key={key} className="rounded-md bg-white px-3 py-2">
                            <p className="text-xs text-slate-500">{scoreBreakdownLabels[key]}</p>
                            <p className="mt-1 font-bold text-slate-900">{score === null ? '--' : score.toFixed(0)}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  {deepAssessment.questions.map((question, index) => {
                    const answer = deepAnswerByQuestionId.get(question.id);
                    return (
                      <article key={question.id} className="rounded-lg border border-slate-200 p-4 sm:p-5">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-50 text-xs font-bold text-indigo-700">{index + 1}</span>
                              <span className="rounded bg-violet-50 px-2 py-1 text-xs font-medium text-violet-700">{skillLabel(question.skill_key)}</span>
                              {answer && <span className="rounded bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">Đã được chấm</span>}
                            </div>
                            <h3 className="mt-3 font-semibold text-slate-900">{question.title}</h3>
                            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{question.question}</p>
                            <p className="mt-3 text-xs font-medium text-slate-500">Nguồn tạo câu hỏi: {questionSourceLabel(question)}</p>
                          </div>
                          <button
                            onClick={() => {
                              setSelectedQuestion(question);
                              setAnswerText(answer?.answer || '');
                              setSubmissionError('');
                            }}
                            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                          >
                            {answer ? 'Xem và chấm lại' : 'Trả lời'} <ChevronRight size={16} />
                          </button>
                        </div>
                        {answer && renderAiResult(answer)}
                      </article>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
          </>
        ) : (
        <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="px-5 py-4 border-b border-gray-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-semibold text-gray-900">
                  Câu hỏi trắc nghiệm đầu vào
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  Chọn một đáp án A, B, C hoặc D cho mỗi câu hỏi. Trả lời sai vẫn được tính là đã nộp.
                </p>
              </div>
              {baselineProgress.assigned_total > 0 && (
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                  Đã làm {baselineProgress.submitted}/{baselineProgress.assigned_total}
                </span>
              )}
            </div>
          </div>
          <div className="divide-y divide-gray-100">
            {questions.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500">Chưa có câu hỏi phù hợp.</div>
            ) : (
              questions.map((question, index) => {
                const answer = answerByQuestionId.get(question.id);
                return (
                  <article key={question.id} className="p-5 transition-colors hover:bg-slate-50/70">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                      <div className="flex min-w-0 gap-4">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-indigo-50 text-sm font-bold text-indigo-700">{index + 1}</span>
                        <div className="min-w-0">
                        <div className="flex flex-wrap gap-2 mb-2">
                          {question.is_baseline && (
                            <span className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">Đánh giá đầu vào</span>
                          )}
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">{difficultyLabels[question.difficulty] || question.difficulty}</span>
                          {question.skill_key && (
                            <span className="rounded bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700">{skillLabel(question.skill_key)}</span>
                          )}
                          <span className="px-2 py-0.5 text-xs font-medium rounded bg-gray-100 text-gray-700">Độ khó {question.numeric_difficulty}/10</span>
                          <span className="px-2 py-0.5 text-xs font-medium rounded bg-emerald-100 text-emerald-700">+{question.points} điểm</span>
                          {answer && (
                            <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">Đã đánh giá</span>
                          )}
                        </div>
                        <h3 className="font-medium text-gray-900">{question.title}</h3>
                        {question.learning_objective && (
                          <p className="text-xs text-gray-500 mt-1">{question.learning_objective}</p>
                        )}
                        <p className="text-sm text-gray-600 mt-1 whitespace-pre-wrap">{question.question}</p>
                        {answer && renderAiResult(answer)}
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedQuestion(question);
                          setAnswerText(
                            question.question_type === 'multiple_choice'
                              ? answer?.answer?.trim().charAt(0).toUpperCase() || ''
                              : answer?.answer || ''
                          );
                          setSubmissionError('');
                        }}
                        disabled={Boolean(answer && question.is_baseline)}
                        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                      >
                        {answer && question.is_baseline ? 'Đã nộp' : answer ? 'Tiếp tục' : 'Bắt đầu'} <ChevronRight size={16} />
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>
        )}

        {canManage && pendingAnswers.length > 0 && (
          <section className="bg-white rounded-xl border border-gray-200 shadow-sm">
            <div className="px-5 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">Answer chờ review</h2>
            </div>
            <div className="divide-y divide-gray-100">
              {pendingAnswers.map((answer) => (
                <div key={answer.id} className="p-5">
                  <p className="font-medium text-gray-900">{answer.question?.title || answer.question_id}</p>
                  <p className="text-sm text-gray-600 mt-2 whitespace-pre-wrap">{answer.answer}</p>
                  {answer.ai_score !== null && answer.ai_score !== undefined && (
                    <p className="text-sm text-violet-700 mt-2">AI score: {answer.ai_score.toFixed(1)}/100</p>
                  )}
                  <div className="flex gap-2 mt-3">
                    <button onClick={() => reviewAnswer(answer.id, true)} className="px-4 py-2 bg-[#32CD32] text-white rounded-lg text-sm font-medium">
                      Duyệt
                    </button>
                    <button onClick={() => reviewAnswer(answer.id, false)} className="px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-medium">
                      Từ chối
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {selectedQuestion && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/50 p-3 sm:p-6">
          <div className="mx-auto min-h-full max-w-3xl rounded-lg bg-white shadow-2xl">
            <div className="sticky top-0 z-10 border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
              <div className="flex items-center justify-between gap-3">
                <button onClick={() => setSelectedQuestion(null)} className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">
                  <ArrowLeft size={18} /> Danh sách câu hỏi
                </button>
                <span className="text-sm font-semibold text-indigo-700">
                  {selectedQuestion.category === 'ai_deep_assessment'
                    ? `${deepScoredAnswers.length}/3 đã chấm`
                    : `${baselineProgress.submitted}/${baselineProgress.assigned_total}`}
                </span>
              </div>
              {selectedQuestion.category !== 'ai_deep_assessment' && (
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-indigo-600" style={{ width: `${baselineProgress.completion_percent}%` }} />
                </div>
              )}
            </div>
            <div className="px-5 py-6 sm:px-8 sm:py-8">
              <div className="flex flex-wrap gap-2">
                {selectedQuestion.is_baseline && <span className="rounded bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-700">Đánh giá đầu vào</span>}
                {selectedQuestion.category === 'ai_deep_assessment' && <span className="rounded bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-700">Đánh giá chuyên sâu bằng AI</span>}
                {selectedQuestion.skill_key && (
                  <span className="rounded bg-violet-50 px-2 py-1 text-xs font-semibold text-violet-700">{skillLabel(selectedQuestion.skill_key)}</span>
                )}
                <span className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                  {difficultyLabels[selectedQuestion.difficulty] || selectedQuestion.difficulty} · {selectedQuestion.numeric_difficulty}/10
                </span>
                {selectedQuestion.category !== 'ai_deep_assessment' && (
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                    <Sparkles size={13} /> +{selectedQuestion.points} XP
                  </span>
                )}
              </div>
              <h2 className="mt-5 text-2xl font-bold text-slate-900">{selectedQuestion.title}</h2>
              <p className="mt-3 whitespace-pre-wrap text-base leading-7 text-slate-700">{selectedQuestion.question}</p>
              {selectedQuestion.category === 'ai_deep_assessment' && (
                <p className="mt-3 text-xs font-medium text-slate-500">
                  Nguồn tạo câu hỏi: {questionSourceLabel(selectedQuestion)}
                </p>
              )}
              {selectedQuestion.expected_duration_minutes && (
                <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-slate-500"><Clock3 size={16} /> Khoảng {selectedQuestion.expected_duration_minutes} phút</p>
              )}
              <div className="mt-7">
              {selectedQuestion.question_type === 'multiple_choice' && selectedQuestion.options ? (
                <div className="grid gap-3" role="radiogroup" aria-label="Chọn đáp án">
                  {Object.entries(selectedQuestion.options).map(([key, value]) => {
                    const selected = answerText === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          setAnswerText(key);
                          setSubmissionError('');
                        }}
                        className={`flex min-h-16 items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                          selected
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-950 ring-1 ring-indigo-500'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50'
                        }`}
                      >
                        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-semibold ${selected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
                          {key}
                        </span>
                        <span>{value}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <textarea
                  value={answerText}
                  onChange={(e) => {
                    setAnswerText(e.target.value);
                    setSubmissionError('');
                  }}
                  rows={8}
                  placeholder="Nhập câu trả lời bằng cách diễn đạt của bạn. Bạn có thể nêu từng bước xử lý và ví dụ ngắn."
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500"
                />
              )}
              {submissionError && (
                <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                  {submissionError}
                </p>
              )}
              <div className="mt-6 flex flex-col-reverse justify-end gap-2 sm:flex-row">
                <button onClick={() => setSelectedQuestion(null)} disabled={submitting} className="min-h-11 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                  Quay lại
                </button>
                <button onClick={submitAnswer} disabled={submitting || !answerText.trim()} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
                  {submitting && <LoaderCircle size={16} className="animate-spin" />}
                  {submitting
                    ? 'Đang gửi...'
                    : selectedQuestion.category === 'ai_deep_assessment'
                      ? 'Gửi AI đánh giá'
                      : 'Xác nhận câu trả lời'}
                </button>
              </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function OverviewMetric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-3">
      <span className="flex h-9 w-9 items-center justify-center rounded-md bg-indigo-50 text-indigo-700">{icon}</span>
      <div>
        <p className="text-xs text-slate-500">{label}</p>
        <p className="font-bold text-slate-900">{value}</p>
      </div>
    </div>
  );
}

function ResultMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-slate-50 px-3 py-2">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-0.5 font-bold text-slate-900">{value}</p>
    </div>
  );
}
