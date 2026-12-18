import React from "react";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  FileText,
  ShieldAlert,
  Sparkles,
  Upload,
  Users,
} from "lucide-react";
import {
  ExamItem,
  ExamSubmission,
  TeacherNotification,
  TeacherView,
  UserProfile,
} from "../../types";
import { exportResultsToExcel } from "../../utils/exportResultsExcel";

interface TeacherDashboardProps {
  user: UserProfile;
  exams: ExamItem[];
  submissions: ExamSubmission[];
  notifications?: TeacherNotification[];
  onNavigate: (view: TeacherView) => void;
  onSelectExamForSettings: (examId: string) => void;
  onSelectSubmission: (submissionId: string) => void;
  onOpenNotification?: (notification: TeacherNotification) => void;
  onMarkNotificationRead?: (notificationId: string) => void;
}

export function TeacherDashboard({
  user,
  exams,
  submissions,
  notifications = [],
  onNavigate,
  onSelectExamForSettings,
  onSelectSubmission,
  onOpenNotification,
  onMarkNotificationRead,
}: TeacherDashboardProps) {
  const totalTests = exams.length;
  const activeTests = exams.filter((e) => e.status === "active").length;
  const uniqueStudents = new Set(submissions.map((s) => s.studentName)).size;
  const completedExamsCount = submissions.length;
  const pendingOpenCount = submissions.reduce(
    (sum, s) => sum + s.answers.filter((a) => a.needsManualGrading).length,
    0
  );
  const unreadCheatingNotifications = notifications.filter((n) => !n.isRead);

  const upcomingExams = exams.filter(
    (e) => e.status === "scheduled" || e.status === "active"
  );

  const statusLabel = (status: ExamItem["status"]) => {
    switch (status) {
      case "active":
        return { text: "Aktiv", cls: "text-[#47765D]" };
      case "scheduled":
        return { text: "Planlaşdırılıb", cls: "text-[#B47B35]" };
      case "completed":
        return { text: "Tamamlanıb", cls: "text-[#81777A]" };
      case "draft":
        return { text: "Qaralama", cls: "text-[#81777A]" };
    }
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Welcome Banner */}
      <section className="rounded-2xl bg-[#552C3A] text-[#FFFFFF] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex flex-col gap-2 max-w-2xl">
          <p className="text-xs font-medium text-[#F2E7E8]/80">
            {user.institution} · {user.departmentOrGrade}
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-balance">
            Xoş gəlmisiniz, {user.fullName}
          </h1>
          <p className="text-sm text-[#F2E7E8]/85 leading-relaxed">
            Hazırda {activeTests} aktiv imtahan sessiyası davam edir. Yeni dərs materialı əlavə edə və ya süni intellekt vasitəsilə sual bazası yarada bilərsiniz.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate("ai-generator")}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FFFFFF] text-[#552C3A] hover:bg-[#F2E7E8] text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            <span>Yeni test yarat</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate("materials")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#FFFFFF]/25 text-[#FFFFFF] hover:bg-[#FFFFFF]/10 text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            <span>Material yüklə</span>
          </button>
        </div>
      </section>

      {unreadCheatingNotifications.length > 0 && (
        <section className="rounded-2xl bg-[#F8EDEE] border border-[#B34D52]/35 p-5 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFFFFF] border border-[#B34D52]/25 text-[#B34D52] flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#B34D52]">
                Qayda pozuntusu xəbərdarlığı ({unreadCheatingNotifications.length} yeni bildiriş)
              </p>
              <p className="text-xs text-[#504447] mt-0.5">
                İmtahan zamanı qayda pozuntusu qeydə alınan şagirdlər dərhal sessiyadan xaric edilib.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {unreadCheatingNotifications.slice(0, 3).map((n) => (
              <div
                key={n.id}
                className="bg-[#FFFFFF] rounded-xl border border-[#B34D52]/20 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#343033]">
                    {n.studentName}{" "}
                    <span className="text-xs font-normal text-[#81777A]">
                      ({n.studentGrade}) · {n.examTitle}
                    </span>
                  </p>
                  <p className="text-xs text-[#B34D52] mt-0.5">{n.reason}</p>
                  <p className="text-[11px] text-[#81777A] mt-0.5 tabular-nums">
                    {n.timestamp}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {onMarkNotificationRead && (
                    <button
                      type="button"
                      onClick={() => onMarkNotificationRead(n.id)}
                      className="px-3 py-1.5 rounded-lg border border-[#E8E1DB] text-xs font-medium text-[#343033] hover:bg-[#FAF8F5]"
                    >
                      Oxunmuş et
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onOpenNotification
                        ? onOpenNotification(n)
                        : onSelectSubmission(n.submissionId)
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#B34D52] hover:bg-[#993E43] text-[#FFFFFF] text-xs font-medium"
                  >
                    Hesabata bax
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {pendingOpenCount > 0 && (
        <section className="rounded-2xl bg-[#F9F3EA] border border-[#B47B35]/35 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFFFFF] border border-[#B47B35]/25 text-[#B47B35] flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#343033]">
                Yoxlama gözləyən {pendingOpenCount} açıq sual cavabı var
              </p>
              <p className="text-xs text-[#81777A] mt-0.5">
                Şagirdlərin açıq suallarını qiymətləndirin — verilən bal dərhal ümumi nəticəyə əlavə olunacaq.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("open-grading")}
            className="px-4 py-2.5 rounded-lg bg-[#552C3A] hover:bg-[#43222D] text-[#FFFFFF] text-xs font-medium whitespace-nowrap self-start sm:self-auto"
          >
            Açıq sualları yoxla
          </button>
        </section>
      )}

      {/* 4 Overview Metric Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-[#81777A]">
            <span className="text-sm font-medium">Ümumi test sayı</span>
            <FileText className="w-4 h-4 text-[#552C3A]" />
          </div>
          <div>
            <p className="text-3xl font-semibold text-[#343033] tabular-nums">
              {totalTests}
            </p>
            <p className="text-xs text-[#81777A] mt-1">
              Platformada saxlanılan testlər
            </p>
          </div>
        </div>

        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-[#81777A]">
            <span className="text-sm font-medium">Aktiv testlər</span>
            <Clock className="w-4 h-4 text-[#47765D]" />
          </div>
          <div>
            <p className="text-3xl font-semibold text-[#552C3A] tabular-nums">
              {activeTests}
            </p>
            <p className="text-xs text-[#47765D] mt-1">
              Hal-hazırda girişə açıqdır
            </p>
          </div>
        </div>

        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-[#81777A]">
            <span className="text-sm font-medium">İştirak edən şagirdlər</span>
            <Users className="w-4 h-4 text-[#552C3A]" />
          </div>
          <div>
            <p className="text-3xl font-semibold text-[#343033] tabular-nums">
              {uniqueStudents}
            </p>
            <p className="text-xs text-[#81777A] mt-1">
              Qiymətləndirilmiş iştirakçı
            </p>
          </div>
        </div>

        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-[#81777A]">
            <span className="text-sm font-medium">Tamamlanmış imtahanlar</span>
            <CheckCircle2 className="w-4 h-4 text-[#47765D]" />
          </div>
          <div>
            <p className="text-3xl font-semibold text-[#343033] tabular-nums">
              {completedExamsCount}
            </p>
            <p className="text-xs text-[#81777A] mt-1">
              Təhvil verilmiş işlər
            </p>
          </div>
        </div>
      </section>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Recent Tests Table (8 cols) */}
        <section className="lg:col-span-8 bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)]">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-lg font-semibold text-[#343033]">
                Son testlər
              </h2>
              <p className="text-xs text-[#81777A] mt-0.5">
                Yaradılmış və dərc edilmiş imtahanların siyahısı
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("exams")}
              className="inline-flex items-center gap-1 text-sm font-medium text-[#552C3A] hover:underline whitespace-nowrap"
            >
              <span>Hamısı</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E1DB] text-xs font-medium text-[#81777A]">
                  <th className="py-3 pr-4">İmtahanın adı</th>
                  <th className="py-3 px-3">Fənn / Sinif</th>
                  <th className="py-3 px-3 text-right">Sual</th>
                  <th className="py-3 px-3">Kod</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 pl-3 text-right">Parametr</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E1DB]/70 text-sm">
                {exams.slice(0, 5).map((exam) => {
                  const st = statusLabel(exam.status);
                  return (
                    <tr
                      key={exam.id}
                      className="hover:bg-[#FAF8F5] transition-colors"
                    >
                      <td className="py-3.5 pr-4 font-medium text-[#343033]">
                        {exam.title}
                      </td>
                      <td className="py-3.5 px-3 text-[#81777A] whitespace-nowrap">
                        {exam.subject} · {exam.grade}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-[#343033]">
                        {exam.questions.length}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs text-[#552C3A] whitespace-nowrap">
                        {exam.code}
                      </td>
                      <td className={`py-3.5 px-3 font-medium whitespace-nowrap ${st.cls}`}>
                        {st.text}
                      </td>
                      <td className="py-3.5 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => onSelectExamForSettings(exam.id)}
                          className="text-xs font-medium text-[#552C3A] hover:underline whitespace-nowrap"
                        >
                          Redaktə
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right Column: Upcoming Exams & Recent Student Activity (4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          {/* Upcoming Exams */}
          <section className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)]">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-[#343033]">
                Qarşıdakı və aktiv imtahanlar
              </h2>
              <Calendar className="w-4 h-4 text-[#B58A91]" />
            </div>

            {upcomingExams.length === 0 ? (
              <p className="text-sm text-[#81777A]">
                Planlaşdırılmış imtahan yoxdur.
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-[#E8E1DB]/70">
                {upcomingExams.slice(0, 3).map((exam) => (
                  <div
                    key={exam.id}
                    className="py-3 first:pt-0 last:pb-0 flex flex-col gap-1"
                  >
                    <p className="text-sm font-medium text-[#343033]">
                      {exam.title}
                    </p>
                    <p className="text-xs text-[#81777A] tabular-nums">
                      {exam.startDate} · {exam.startTime} · {exam.durationMinutes} dəq
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recent Student Activity */}
          <section className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)]">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-semibold text-[#343033]">
                Son şagird fəaliyyəti
              </h2>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  disabled={submissions.length === 0}
                  onClick={() => exportResultsToExcel(submissions, exams)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#552C3A] hover:underline disabled:opacity-40"
                  title="Nəticələri Excel (.xlsx) kimi yüklə"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Excel</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("results")}
                  className="text-xs font-medium text-[#552C3A] hover:underline"
                >
                  Nəticələrə bax
                </button>
              </div>
            </div>

            <div className="flex flex-col divide-y divide-[#E8E1DB]/70">
              {submissions.slice(0, 4).map((sub) => {
                const hasPending = sub.answers.some(
                  (a) => a.needsManualGrading
                );
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => onSelectSubmission(sub.id)}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-left hover:bg-[#FAF8F5] -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#343033] truncate">
                        {sub.studentName}
                      </p>
                      <p className="text-xs text-[#81777A] truncate">
                        {sub.examTitle}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold text-[#552C3A] tabular-nums">
                        {sub.totalScore}/{sub.maxScore}
                      </p>
                      <p
                        className={`text-xs tabular-nums ${
                          sub.status === "Xaric edilib"
                            ? "text-[#B34D52] font-medium"
                            : hasPending
                            ? "text-[#B47B35] font-medium"
                            : "text-[#81777A]"
                        }`}
                      >
                        {sub.status === "Xaric edilib"
                          ? "Xaric edilib"
                          : hasPending
                          ? "Gözləmədə"
                          : `${sub.percentage}%`}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
