'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api';
import { ArrowLeft, ChevronLeft, ChevronRight, LoaderCircle, RefreshCw } from 'lucide-react';
import {
  Schedule,
  Shift,
  SHIFT_LABELS,
  Attendance,
  AttendanceStats,
  ClassSchedule,
  WeekScheduleResponse,
} from '@/types/schedule';

type SyncNotice = {
  type: 'success' | 'warning' | 'error' | 'info';
  text: string;
};

export default function SchedulePage() {
  const { user, refreshUser } = useAuth();
  const router = useRouter();
  
  const [weekStart, setWeekStart] = useState<Date>(getMonday(new Date()));
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [, setAttendances] = useState<Attendance[]>([]);
  const [stats, setStats] = useState<AttendanceStats | null>(null);
  const [, setLoading] = useState(true);
  const [classSchedules, setClassSchedules] = useState<ClassSchedule[]>([]);
  const [showStudentIdModal, setShowStudentIdModal] = useState(false);
  const [inputStudentId, setInputStudentId] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [savingStudentId, setSavingStudentId] = useState(false);
  const [syncMessage, setSyncMessage] = useState<SyncNotice | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [dataSource, setDataSource] = useState<'cache' | 'lhu' | 'none'>('none');
  const syncedWeeks = useRef<Set<string>>(new Set());
  const requestSequence = useRef(0);
  const normalizedStudentId = inputStudentId.trim();
  const studentIdIsValid = /^\d{9}$/.test(normalizedStudentId);
  const studentIdError = normalizedStudentId.length === 0
    ? ''
    : !/^\d+$/.test(normalizedStudentId)
      ? 'MSSV chỉ được chứa chữ số.'
      : normalizedStudentId.length < 9
        ? `MSSV còn thiếu ${9 - normalizedStudentId.length} số.`
        : normalizedStudentId.length > 9
          ? 'MSSV không được vượt quá 9 số.'
          : '';
  
  function getMonday(date: Date): Date {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  }
  
  function formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function openStudentIdModal() {
    setInputStudentId(user?.student_id || '');
    setSyncMessage(null);
    setShowStudentIdModal(true);
  }
  
  function getWeekDates(): Date[] {
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + i);
      dates.push(date);
    }
    return dates;
  }

  const applyWeekData = useCallback((payload: WeekScheduleResponse, source?: 'cache' | 'lhu' | 'none') => {
    setSchedules(payload.schedules || []);
    setClassSchedules(payload.class_schedules || []);
    setLastSyncedAt(payload.last_synced_at || null);
    setDataSource(source || payload.data_source || 'none');
  }, []);
  
  const loadData = useCallback(async () => {
    const requestId = ++requestSequence.current;
    setLoading(true);
    try {
      const currentDate = new Date();
      const weekStartStr = formatDate(weekStart);
      const currentWeekStartStr = formatDate(getMonday(currentDate));
      const isCurrentWeek = weekStartStr === currentWeekStartStr;
      const todayStr = formatDate(currentDate);
      const syncKey = `lhu_synced_${weekStartStr}`;
      const lastSyncedToday = typeof window !== 'undefined' && localStorage.getItem(syncKey) === todayStr;
      const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
      const attendancePromise = Promise.allSettled([
        apiClient.getMyAttendances({
          start_date: formatDate(monthStart),
          end_date: formatDate(monthEnd),
        }),
        apiClient.getAttendanceStats({
          start_date: formatDate(monthStart),
          end_date: formatDate(monthEnd),
        }),
      ]);

      const schedulesRes = await apiClient.getWeekSchedules(weekStartStr);
      if (requestId !== requestSequence.current) return;
      applyWeekData(schedulesRes);

      const hasNoData = !schedulesRes.class_schedules?.length;
      // Auto-sync if: no data at all, OR it's the current week and hasn't been synced today
      const shouldAutoSync = user?.student_id &&
          !syncedWeeks.current.has(weekStartStr) &&
          !lastSyncedToday &&
          (hasNoData || isCurrentWeek);

      if (shouldAutoSync) {
          syncedWeeks.current.add(weekStartStr);
          setSyncing(true);
          setSyncMessage({ type: 'info', text: 'Đang kiểm tra lịch mới từ LHU...' });
          try {
            // Force fetch from LHU when current week has stale cached data
            const forceUpdate = !hasNoData && isCurrentWeek && !lastSyncedToday;
            const syncResult = await apiClient.syncStudentSchedule(weekStartStr, forceUpdate);
            if (requestId !== requestSequence.current) return;
            if (isCurrentWeek && typeof window !== 'undefined') {
              localStorage.setItem(syncKey, todayStr);
            }
            const res = await apiClient.getWeekSchedules(weekStartStr);
            if (requestId !== requestSequence.current) return;
            applyWeekData(res, syncResult.source);
            setLastSyncedAt(syncResult.synced_at || res.last_synced_at || null);
            setSyncMessage({
              type: syncResult.status === 'cached' ? 'info' : 'success',
              text: syncResult.message,
            });
          } catch (err: any) {
            if (requestId !== requestSequence.current) return;
            console.warn('Auto sync failed (student schedule may not be available):', err);
            setSyncMessage({
              type: hasNoData ? 'error' : 'warning',
              text: hasNoData
                ? (err.response?.data?.detail || 'LHU chưa phản hồi và chưa có lịch đã lưu cho tuần này.')
                : 'Đang hiển thị lịch đã lưu. Chưa thể cập nhật lịch mới từ LHU.',
            });
            setDataSource(hasNoData ? 'none' : 'cache');
          } finally {
            if (requestId === requestSequence.current) setSyncing(false);
          }
      }
      
      const [attendancesResult, statsResult] = await attendancePromise;
      if (requestId !== requestSequence.current) return;
      if (attendancesResult.status === 'fulfilled') {
        setAttendances(attendancesResult.value || []);
      }
      if (statsResult.status === 'fulfilled') {
        setStats(statsResult.value);
      }
      
    } catch (error) {
      console.error('Failed to load schedule data:', error);
    } finally {
      setLoading(false);
    }
  }, [applyWeekData, user?.student_id, weekStart]);

  useEffect(() => {
    if (user) void loadData();
  }, [user, loadData]);

  async function handleSyncSchedule() {
    if (!user?.student_id) {
      openStudentIdModal();
      return;
    }
    const requestId = ++requestSequence.current;
    const hadCachedData = classSchedules.length > 0;
    setSyncing(true);
    setSyncMessage(null);
    try {
      const weekStartStr = formatDate(weekStart);
      const syncResult = await apiClient.syncStudentSchedule(weekStartStr, true);
      if (requestId !== requestSequence.current) return;
      if (typeof window !== 'undefined') {
        localStorage.setItem(`lhu_synced_${weekStartStr}`, formatDate(new Date()));
      }
      syncedWeeks.current.add(weekStartStr);
      const refreshed = await apiClient.getWeekSchedules(weekStartStr);
      if (requestId !== requestSequence.current) return;
      applyWeekData(refreshed, syncResult.source);
      setLastSyncedAt(syncResult.synced_at || refreshed.last_synced_at || null);
      setSyncMessage({ type: 'success', text: syncResult.message });
    } catch (error: any) {
      if (requestId !== requestSequence.current) return;
      console.error('Failed to sync schedule:', error);

      if (error.response?.data?.detail?.includes('Student ID') ||
          error.response?.data?.detail?.includes('Mã sinh viên')) {
        openStudentIdModal();
      } else {
        setSyncMessage({
          type: hadCachedData ? 'warning' : 'error',
          text: hadCachedData
            ? 'Đang hiển thị lịch đã lưu. Chưa thể cập nhật lịch mới từ LHU.'
            : (error.response?.data?.detail || 'LHU chưa phản hồi và chưa có lịch đã lưu cho tuần này.'),
        });
        setDataSource(hadCachedData ? 'cache' : 'none');
      }
    } finally {
      if (requestId === requestSequence.current) setSyncing(false);
    }
  }

  async function handleUpdateStudentId() {
    if (!studentIdIsValid) {
      setSyncMessage({ type: 'error', text: studentIdError || 'MSSV phải gồm đúng 9 chữ số.' });
      return;
    }
    const requestId = ++requestSequence.current;
    setSavingStudentId(true);
    setSyncMessage(null);
    try {
      await apiClient.updateStudentId(normalizedStudentId);
      if (requestId !== requestSequence.current) return;
      await refreshUser();
      setShowStudentIdModal(false);

      const weekStartStr = formatDate(weekStart);
      try {
        setSavingStudentId(false);
        setSyncing(true);
        const syncResult = await apiClient.syncStudentSchedule(weekStartStr, true);
        if (requestId !== requestSequence.current) return;
        if (typeof window !== 'undefined') {
          localStorage.setItem(`lhu_synced_${weekStartStr}`, formatDate(new Date()));
        }
        syncedWeeks.current.add(weekStartStr);
        const refreshed = await apiClient.getWeekSchedules(weekStartStr);
        if (requestId !== requestSequence.current) return;
        applyWeekData(refreshed, syncResult.source);
        setLastSyncedAt(syncResult.synced_at || refreshed.last_synced_at || null);
        setSyncMessage({ type: 'success', text: 'Đã lưu MSSV và cập nhật lịch học từ LHU.' });
      } catch (syncError: any) {
        if (requestId !== requestSequence.current) return;
        const cached = await apiClient.getWeekSchedules(weekStartStr).catch(() => null);
        if (cached && requestId === requestSequence.current) applyWeekData(cached);
        const hasCache = Boolean(cached?.class_schedules?.length);
        setSyncMessage({
          type: hasCache ? 'warning' : 'error',
          text: hasCache
            ? 'Đã lưu MSSV. Đang hiển thị lịch đã lưu vì LHU chưa phản hồi.'
            : `Đã lưu MSSV nhưng LHU chưa phản hồi: ${syncError.response?.data?.detail || 'vui lòng thử lại sau.'}`,
        });
      }
    } catch (error: any) {
      console.error('Failed to update student ID:', error);
      setSyncMessage({
        type: 'error',
        text: error.response?.data?.detail || 'Không thể lưu MSSV.',
      });
    } finally {
      if (requestId === requestSequence.current) {
        setSavingStudentId(false);
        setSyncing(false);
      }
    }
  }

  function getClassForSlot(dateStr: string, shift: Shift): ClassSchedule | undefined {
    return classSchedules.find(cs => {
      if (cs.is_cancelled) return false;

      const start = new Date(cs.start_datetime);
      const csDateStr = formatDate(start);
      
      if (csDateStr !== dateStr) return false;
      
      const hour = start.getHours();
      
      if (shift === Shift.MORNING && hour >= 6 && hour < 12) return true;
      if (shift === Shift.AFTERNOON && hour >= 12 && hour < 17) return true;
      if (shift === Shift.EVENING && hour >= 17 && hour < 22) return true;
      
      return false;
    });
  }
  
  function previousWeek() {
    const newWeekStart = new Date(weekStart);
    newWeekStart.setDate(weekStart.getDate() - 7);
    setWeekStart(newWeekStart);
  }
  
  function nextWeek() {
    const newWeekStart = new Date(weekStart);
    newWeekStart.setDate(weekStart.getDate() + 7);
    setWeekStart(newWeekStart);
  }
  
  function isShiftScheduled(dateStr: string, shift: Shift): boolean {
    return schedules.some(s => s.work_date === dateStr && s.shift === shift && !s.is_cancelled);
  }
  
  async function handleCancelSchedule(scheduleId: string) {
    const reason = prompt('Nhập lý do hủy lịch:');
    if (!reason) return;
    
    try {
      await apiClient.cancelSchedule(scheduleId, reason);
      await loadData();
      alert('Đã hủy lịch');
    } catch (error: any) {
      console.error('Failed to cancel schedule:', error);
      alert(error.response?.data?.detail || 'Hủy lịch thất bại');
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-gray-300 border-t-[#1E90FF] rounded-full animate-spin"></div>
      </div>
    );
  }
  
  const weekDates = getWeekDates();
  const today = formatDate(new Date());
  const currentWeekStart = formatDate(getMonday(new Date()));
  const noticeClasses = {
    success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    warning: 'border-amber-200 bg-amber-50 text-amber-800',
    error: 'border-red-200 bg-red-50 text-red-700',
    info: 'border-blue-200 bg-blue-50 text-blue-800',
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-semibold text-gray-900 truncate">Lịch học & làm việc</h1>
              {user?.student_id && (
                <p className="text-sm text-gray-500 mt-0.5">
                  MSSV: {user.student_id}
                  <button 
                    onClick={openStudentIdModal}
                    className="ml-2 text-[#1E90FF] hover:text-[#1a7de0]"
                  >
                    Đổi
                  </button>
                </p>
              )}
            </div>
            <button
              onClick={() => router.push('/dashboard')}
              className="ml-4 inline-flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-blue-50 hover:text-blue-700"
            >
              <ArrowLeft size={18} /> Quay lại
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {syncMessage && (
          <div
            role="status"
            className={`flex flex-col gap-2 rounded-lg border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between ${noticeClasses[syncMessage.type]}`}
          >
            <span>{syncMessage.text}</span>
            {(syncMessage.type === 'warning' || syncMessage.type === 'error') && user.student_id && (
              <button onClick={handleSyncSchedule} disabled={syncing} className="inline-flex items-center gap-1.5 font-semibold underline underline-offset-2 disabled:opacity-50">
                <RefreshCw size={14} /> Thử lại
              </button>
            )}
          </div>
        )}
        {!user.student_id && (
          <div className="flex flex-col gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800 sm:flex-row sm:items-center sm:justify-between">
            <span>Thêm MSSV gồm 9 chữ số để đồng bộ lịch học từ LHU.</span>
            <button onClick={openStudentIdModal} className="font-semibold underline underline-offset-2">Cập nhật MSSV</button>
          </div>
        )}
        {/* Stats Grid */}
        {stats && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Tỷ lệ tham dự</p>
              <p className="text-2xl font-semibold text-[#1E90FF] mt-1">{stats.attendance_rate}%</p>
              <p className="text-xs text-gray-500 mt-1">{stats.total_attended}/{stats.total_scheduled} ca</p>
            </div>
            
            <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Điểm kỷ luật</p>
              <p className={`text-2xl font-semibold mt-1 ${stats.discipline_points_total >= 0 ? 'text-[#32CD32]' : 'text-red-600'}`}>
                {stats.discipline_points_total > 0 ? '+' : ''}{stats.discipline_points_total}
              </p>
              <p className="text-xs text-gray-500 mt-1">Tháng này</p>
            </div>
            
            <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Điểm thưởng</p>
              <p className="text-2xl font-semibold text-[#9333ea] mt-1">+{stats.bonus_points_total}</p>
              <p className="text-xs text-gray-500 mt-1">{stats.total_extra} ca làm thêm</p>
            </div>
            
            <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Vắng mặt</p>
              <p className="text-2xl font-semibold text-red-600 mt-1">{stats.total_absent}</p>
              <p className="text-xs text-gray-500 mt-1">{stats.total_late} lần đi muộn</p>
            </div>
          </div>
        )}

        {/* Weekly Schedule */}
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
          <div className="p-4 lg:p-6 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-base font-semibold text-gray-900">Lịch tuần</h2>
                <button 
                  onClick={handleSyncSchedule}
                  disabled={syncing}
                  className="inline-flex items-center gap-1.5 rounded-md bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                >
                  {syncing ? <LoaderCircle size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                  {syncing ? 'Đang cập nhật...' : 'Cập nhật từ LHU'}
                </button>
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Nguồn: {dataSource === 'lhu' ? 'LHU' : dataSource === 'cache' ? 'lịch đã lưu' : 'chưa có dữ liệu'}
                  {lastSyncedAt && ` · Cập nhật gần nhất ${new Date(lastSyncedAt).toLocaleString('vi-VN')}`}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button onClick={previousWeek} title="Tuần trước" className="rounded-lg p-2 hover:bg-gray-100">
                  <ChevronLeft size={20} className="text-gray-600" />
                </button>
                <span className="text-sm font-medium text-gray-700 min-w-[140px] text-center">
                  {formatDate(weekDates[0])} - {formatDate(weekDates[6])}
                </span>
                <button onClick={nextWeek} title="Tuần sau" className="rounded-lg p-2 hover:bg-gray-100">
                  <ChevronRight size={20} className="text-gray-600" />
                </button>
                {formatDate(weekStart) !== currentWeekStart && (
                  <button onClick={() => setWeekStart(getMonday(new Date()))} className="rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700">
                    Tuần này
                  </button>
                )}
              </div>
            </div>
          </div>
          
          {/* Calendar Grid */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide w-24">Ca</th>
                  {weekDates.map((date, idx) => (
                    <th key={idx} className={`px-2 py-3 text-center text-xs font-medium uppercase tracking-wide ${formatDate(date) === today ? 'bg-[#1E90FF]/10 text-[#1E90FF]' : 'text-gray-500'}`}>
                      <div>{['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][date.getDay()]}</div>
                      <div className="font-semibold text-sm mt-0.5">{date.getDate()}/{date.getMonth() + 1}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {[Shift.MORNING, Shift.AFTERNOON, Shift.EVENING].map(shift => (
                  <tr key={shift}>
                    <td className="px-3 py-4 text-sm font-medium text-gray-700 bg-gray-50">
                      {SHIFT_LABELS[shift]}
                    </td>
                    {weekDates.map((date, idx) => {
                      const dateStr = formatDate(date);
                      const isScheduled = isShiftScheduled(dateStr, shift);
                      const isPast = dateStr < today;
                      const schedule = schedules.find(s => s.work_date === dateStr && s.shift === shift);
                      const classSchedule = getClassForSlot(dateStr, shift);
                      const isSunday = date.getDay() === 0;
                      const isToday = dateStr === today;
                      
                      return (
                        <td key={idx} className={`px-2 py-3 text-center ${isToday ? 'bg-[#1E90FF]/5' : ''} ${classSchedule ? 'bg-[#FFA500]/10' : isSunday ? 'bg-gray-100' : ''}`}>
                          {classSchedule ? (
                            <div className="text-xs">
                              <span className="inline-block px-2 py-1 bg-[#FFA500]/20 text-[#c2410c] rounded font-medium">Học</span>
                              <p className="mx-auto mt-1 max-w-[100px] truncate text-gray-700" title={`${classSchedule.subject_name}${classSchedule.room ? ` · Phòng ${classSchedule.room}` : ''}`}>
                                {classSchedule.subject_name}
                              </p>
                            </div>
                          ) : isSunday ? (
                            <span className="text-xs text-gray-400">Nghỉ</span>
                          ) : isScheduled ? (
                            <div className="text-xs">
                              <span className="inline-block px-2 py-1 rounded font-medium bg-[#32CD32]/10 text-[#22c55e]">
                                Làm
                              </span>
                              {!isPast && (
                                <button
                                  onClick={() => handleCancelSchedule(schedule!.id)}
                                  className="block mx-auto mt-1 text-red-600 hover:text-red-700"
                                >
                                  Hủy
                                </button>
                              )}
                            </div>
                          ) : (
                            <span className="text-gray-300">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-4 border-t border-slate-100 px-4 py-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded bg-amber-200" /> Lịch học LHU</span>
            <span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded bg-emerald-200" /> Lịch làm việc</span>
            <span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded bg-blue-100 ring-1 ring-blue-300" /> Hôm nay</span>
            <span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded bg-slate-200" /> Ngày nghỉ</span>
          </div>
        </div>

        {/* Student ID Modal */}
        {showStudentIdModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Cập nhật Mã số sinh viên</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Để đồng bộ lịch học từ hệ thống LHU, bạn cần cung cấp MSSV của mình.
                </p>
                <input
                  type="text"
                  value={inputStudentId}
                  onChange={(e) => setInputStudentId(e.target.value)}
                  inputMode="numeric"
                  autoComplete="off"
                  aria-invalid={Boolean(studentIdError)}
                  aria-describedby="student-id-help"
                  placeholder="Ví dụ: 123000529"
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-[#1E90FF] focus:border-[#1E90FF] ${studentIdError ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}
                  autoFocus
                />
                <p id="student-id-help" className={`mt-2 text-xs ${studentIdError ? 'text-red-600' : 'text-gray-500'}`}>
                  {studentIdError || 'MSSV phải gồm đúng 9 chữ số.'}
                </p>
              </div>
              <div className="px-6 py-4 bg-gray-50 rounded-b-lg flex justify-end gap-3">
                <button
                  onClick={() => setShowStudentIdModal(false)}
                  disabled={syncing || savingStudentId}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
                >
                  Hủy
                </button>
                <button
                  onClick={handleUpdateStudentId}
                  disabled={!studentIdIsValid || syncing || savingStudentId}
                  className="px-4 py-2 bg-[#1E90FF] text-white rounded-lg hover:bg-[#1a7de0] disabled:opacity-50 transition-colors shadow-sm"
                >
                  {savingStudentId ? 'Đang lưu...' : syncing ? 'Đang đồng bộ...' : 'Lưu & Đồng bộ'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
