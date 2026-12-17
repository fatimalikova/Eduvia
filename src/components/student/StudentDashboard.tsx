import React from "react";
import {
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  KeyRound,
  Play,
} from "lucide-react";
import {
  ExamItem,
  ExamSubmission,
  StudentView,
  UserProfile,
} from "../../types";

interface StudentDashboardProps {
  user: UserProfile;
  exams: ExamItem[];
  submissions: ExamSubmission[];
  showAllExamsOnly?: boolean;
  onNavigate: (view: StudentView) => void;
  onJoinExam: () => void;
  onStartExam: (exam: ExamItem) => void;
  onViewSubmission: (submissionId: string) => void;
}

export function StudentDashboard({
  user,
  exams,
  submissions,
  showAllExamsOnly = false,
  onNavigate,
  onJoinExam,
  onStartExam,
  onViewSubmission,
}: StudentDashboardProps) {
  const mySubmissions = submissions.filter(
    (s) => s.studentId === user.id || s.studentName === user.fullName
  );
  const completedExamIds = new Set(mySubmissions.map((s) => s.examId));

  const activeExams = exams.filter(
    (e) => e.status === "active" && !completedExamIds.has(e.id)
  );
  const upcomingExams = exams.filter((e) => e.status === "scheduled");

  const statusText = (exam: ExamItem, submission?: ExamSubmission) => {
    if (submission?.status === "Xaric edilib") {
      return { label: "Xaric edilib", cls: "text-[#B34D52]" };
    }
    if (submission) {
      return { label: "Tamamlanıb", cls: "text-[#47765D]" };
    }
    if (exam.status === "active") {
      return { label: "Aktiv", cls: "text-[#47765D]" };
    }
    if (exam.status === "scheduled") {
      return { label: "Qarşıdakı", cls: "text-[#B47B35]" };
    }
    return { label: "Bitib", cls: "text-[#81777A]" };
  };

  const visibleExams = exams.filter((e) => e.status !== "draft");

  return (
    <div className="flex flex-col gap-8">
      {/* Header / Join Exam CTA */}
      {!showAllExamsOnly ? (
        <section className="rounded-2xl bg-[#552C3A] text-[#FFFFFF] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col gap-2 max-w-xl">
            <p className="text-xs text-[#F2E7E8]/80">
              {user.institution} · {user.departmentOrGrade}
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              Salam, {user.fullName}
            </h1>
            <p className="text-sm text-[#F2E7E8]/85 leading-relaxed">
              Müəlliminiz tərəfindən verilmiş imtahan kodunu daxil edərək imtahana qoşula və ya aktiv imtahanlarınıza başlaya bilərsiniz.
            </p>
          </div>
          <button
            type="button"
            onClick={onJoinExam}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#FFFFFF] text-[#552C3A] hover:bg-[#F2E7E8] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <KeyRound className="w-4 h-4" />
            <span>İmtahana qoşul</span>
          </button>
        </section>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#343033] tracking-tight">
              İmtahanlarım
            </h1>
            <p className="text-sm text-[#81777A] mt-1">
              Sizə təyin edilmiş aktiv, qarşıdakı və tamamlanmış imtahanlar.
            </p>
          </div>
          <button
            type="button"
            onClick={onJoinExam}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#552C3A] hover:bg-[#43222D] text-[#FFFFFF] text-sm font-medium whitespace-nowrap self-start"
          >
            <KeyRound className="w-4 h-4" />
            <span>İmtahana qoşul</span>
          </button>
        </div>
      )}

      {/* 4 Student Dashboard Cards */}
      {!showAllExamsOnly && (
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)]">
            <div className="flex items-center justify-between text-xs text-[#81777A] mb-2">
              <span>Aktiv imtahanlar</span>
              <Clock className="w-4 h-4 text-[#47765D]" />
            </div>
            <p className="text-3xl font-semibold text-[#552C3A] tabular-nums">
              {activeExams.length}
            </p>
          </div>

          <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)]">
            <div className="flex items-center justify-between text-xs text-[#81777A] mb-2">
              <span>Qarşıdakı imtahanlar</span>
              <Calendar className="w-4 h-4 text-[#B47B35]" />
            </div>
            <p className="text-3xl font-semibold text-[#343033] tabular-nums">
              {upcomingExams.length}
            </p>
          </div>

          <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)]">
            <div className="flex items-center justify-between text-xs text-[#81777A] mb-2">
              <span>Tamamlanmış imtahanlar</span>
              <CheckCircle2 className="w-4 h-4 text-[#47765D]" />
            </div>
            <p className="text-3xl font-semibold text-[#343033] tabular-nums">
              {mySubmissions.length}
            </p>
          </div>

          <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)]">
            <div className="flex items-center justify-between text-xs text-[#81777A] mb-2">
              <span>Son nəticələr</span>
              <Award className="w-4 h-4 text-[#552C3A]" />
            </div>
            <p
              className={`text-3xl font-semibold tabular-nums ${
                mySubmissions[0]?.status === "Xaric edilib"
                  ? "text-[#B34D52]"
                  : "text-[#47765D]"
              }`}
            >
              {mySubmissions[0] ? `${mySubmissions[0].percentage}%` : "—"}
            </p>
            {mySubmissions[0]?.status === "Xaric edilib" ? (
              <p className="text-xs text-[#B34D52] mt-1 font-medium">
                Qayda pozuntusu səbəbindən ləğv edilib
              </p>
            ) : (
              mySubmissions[0]?.answers.some((a) => a.needsManualGrading) && (
                <p className="text-xs text-[#B47B35] mt-1 font-medium">
                  Açıq sual balı gözləmədədir
                </p>
              )
            )}
          </div>
        </section>
      )}

      {/* Exam Cards */}
      <section className="flex flex-col gap-4">
        {!showAllExamsOnly && (
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#343033]">
              Mövcud imtahanlar
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("exams")}
              className="inline-flex items-center gap-1 text-sm font-medium text-[#552C3A] hover:underline"
            >
              <span>Hamısına bax</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visibleExams.map((exam) => {
            const alreadySubmitted = mySubmissions.find(
              (s) => s.examId === exam.id
            );
            const st = statusText(exam, alreadySubmitted);
            const canStart = exam.status === "active" && !alreadySubmitted;

            return (
              <article
                key={exam.id}
                className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col justify-between gap-5"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#81777A]">
                      {exam.subject} · Müəllim: {exam.teacherName}
                    </span>
                    <span className={`font-semibold ${st.cls}`}>
                      {st.label}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-[#343033]">
                    {exam.title}
                  </h3>
                  <p className="text-sm text-[#81777A] line-clamp-2">
                    {exam.description}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3 py-3 border-y border-[#E8E1DB] text-xs">
                  <div>
                    <span className="text-[#81777A] block">Başlama vaxtı</span>
                    <span className="font-medium text-[#343033] tabular-nums">
                      {exam.startDate} · {exam.startTime}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#81777A] block">Müddət</span>
                    <span className="font-medium text-[#343033] tabular-nums">
                      {exam.durationMinutes} dəqiqə
                    </span>
                  </div>
                  <div>
                    <span className="text-[#81777A] block">Sual sayı</span>
                    <span className="font-medium text-[#343033] tabular-nums">
                      {exam.questions.length} sual
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  {alreadySubmitted ? (
                    <button
                      type="button"
                      onClick={() => onViewSubmission(alreadySubmitted.id)}
                      className={`w-full py-2.5 px-4 rounded-lg border text-sm font-medium transition-colors ${
                        alreadySubmitted.status === "Xaric edilib"
                          ? "border-[#B34D52]/30 bg-[#F8EDEE] hover:bg-[#F2E7E8] text-[#B34D52]"
                          : "border-[#E8E1DB] bg-[#FAF8F5] hover:bg-[#F2E7E8] text-[#552C3A]"
                      }`}
                    >
                      {alreadySubmitted.status === "Xaric edilib"
                        ? "Nəticəyə bax (Xaric edilib · 0 bal)"
                        : `Nəticəyə bax (${alreadySubmitted.percentage}%${
                            alreadySubmitted.answers.some(
                              (a) => a.needsManualGrading
                            )
                              ? " · Gözləmədə"
                              : ""
                          })`}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canStart}
                      onClick={() => onStartExam(exam)}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#552C3A] hover:bg-[#43222D] disabled:bg-[#E8E1DB] disabled:text-[#81777A] text-[#FFFFFF] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Play className="w-4 h-4" />
                      <span>
                        {canStart
                          ? "İmtahana başla"
                          : exam.status === "scheduled"
                          ? "Hələ başlamayıb"
                          : "Müddət bitib"}
                      </span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
