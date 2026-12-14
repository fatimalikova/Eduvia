import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  MessageSquare,
} from "lucide-react";
import {
  ExamItem,
  ExamSubmission,
  QuestionItem,
  StudentQuestionAnswer,
} from "../../types";

interface OpenQuestionGradingViewProps {
  exams: ExamItem[];
  submissions: ExamSubmission[];
  onUpdateSubmission: (updated: ExamSubmission) => void;
  onViewFullSubmission: (submissionId: string) => void;
}

interface OpenAnswerEntry {
  key: string;
  submission: ExamSubmission;
  exam?: ExamItem;
  question?: QuestionItem;
  answer: StudentQuestionAnswer;
  indexInExam: number;
}

export function OpenQuestionGradingView({
  exams,
  submissions,
  onUpdateSubmission,
  onViewFullSubmission,
}: OpenQuestionGradingViewProps) {
  const [statusFilter, setStatusFilter] = useState<
    "pending" | "graded" | "all"
  >("pending");
  const [examFilter, setExamFilter] = useState<string>("all");
  const [draftScores, setDraftScores] = useState<Record<string, string>>({});
  const [draftFeedbacks, setDraftFeedbacks] = useState<Record<string, string>>(
    {}
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const openEntries = useMemo<OpenAnswerEntry[]>(() => {
    const list: OpenAnswerEntry[] = [];
    for (const sub of submissions) {
      const exam = exams.find((e) => e.id === sub.examId);
      sub.answers.forEach((ans, idx) => {
        const q = exam?.questions.find((qq) => qq.id === ans.questionId);
        if (q?.type === "open" || ans.needsManualGrading) {
          list.push({
            key: `${sub.id}::${ans.questionId}`,
            submission: sub,
            exam,
            question: q,
            answer: ans,
            indexInExam: idx,
          });
        }
      });
    }
    return list;
  }, [exams, submissions]);

  const pendingCount = openEntries.filter(
    (item) => item.answer.needsManualGrading
  ).length;
  const gradedCount = openEntries.length - pendingCount;

  const filteredEntries = openEntries.filter((item) => {
    if (examFilter !== "all" && item.submission.examId !== examFilter) {
      return false;
    }
    if (statusFilter === "pending") {
      return Boolean(item.answer.needsManualGrading);
    }
    if (statusFilter === "graded") {
      return !item.answer.needsManualGrading;
    }
    return true;
  });

  const handleConfirmScore = (entry: OpenAnswerEntry) => {
    const { key, submission, answer } = entry;
    const rawScore =
      draftScores[key] !== undefined
        ? Number(draftScores[key])
        : answer.earnedPoints;
    const clampedScore = Number.isFinite(rawScore)
      ? Math.min(answer.maxPoints, Math.max(0, Math.round(rawScore)))
      : 0;

    const feedbackVal =
      draftFeedbacks[key] !== undefined
        ? draftFeedbacks[key].trim()
        : answer.teacherFeedback || "";

    const updatedAnswers = submission.answers.map((a) =>
      a.questionId === answer.questionId
        ? {
            ...a,
            earnedPoints: clampedScore,
            teacherFeedback: feedbackVal || undefined,
            isCorrect: clampedScore >= Math.ceil(a.maxPoints * 0.5),
            needsManualGrading: false,
          }
        : a
    );

    const newTotalScore = updatedAnswers.reduce(
      (sum, a) => sum + a.earnedPoints,
      0
    );
    const maxScore =
      submission.maxScore ||
      updatedAnswers.reduce((sum, a) => sum + a.maxPoints, 0);
    const newPercentage =
      maxScore > 0 ? Math.round((newTotalScore / maxScore) * 100) : 0;
    const stillPending = updatedAnswers.some((a) => a.needsManualGrading);

    onUpdateSubmission({
      ...submission,
      answers: updatedAnswers,
      totalScore: newTotalScore,
      percentage: newPercentage,
      status: stillPending ? "Yoxlanılır" : "Təhvil verilib",
    });

    setToastMessage(
      `${submission.studentName} üçün ${clampedScore} bal təsdiqləndi — ümumi nəticə: ${newTotalScore} / ${maxScore} (${newPercentage}%).`
    );
    window.setTimeout(() => setToastMessage(null), 4000);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#343033] tracking-tight">
            Açıq sualların yoxlanması
          </h1>
          <p className="text-sm text-[#81777A] mt-1 max-w-2xl">
            Şagirdlərin açıq suallara verdiyi cavabları yoxlayın və bal təyin edin. Təsdiqlənən bal dərhal şagirdin ümumi imtahan balının üzərinə əlavə olunur.
          </p>
        </div>

        <select
          value={examFilter}
          onChange={(e) => setExamFilter(e.target.value)}
          aria-label="İmtahan üzrə filtr"
          className="px-3.5 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm text-[#343033] self-start lg:self-auto"
        >
          <option value="all">Bütün imtahanlar</option>
          {exams.map((ex) => (
            <option key={ex.id} value={ex.id}>
              {ex.title}
            </option>
          ))}
        </select>
      </div>

      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-5 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex items-center justify-between">
          <div>
            <span className="text-xs text-[#81777A] block">
              Gözləmədə olan cavablar
            </span>
            <span className="text-2xl font-semibold text-[#B47B35] tabular-nums mt-1 block">
              {pendingCount}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#F9F3EA] text-[#B47B35] flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-5 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex items-center justify-between">
          <div>
            <span className="text-xs text-[#81777A] block">
              Yoxlanılmış cavablar
            </span>
            <span className="text-2xl font-semibold text-[#47765D] tabular-nums mt-1 block">
              {gradedCount}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#EBF3EE] text-[#47765D] flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-5 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex items-center justify-between">
          <div>
            <span className="text-xs text-[#81777A] block">
              Ümumi açıq sual cavabı
            </span>
            <span className="text-2xl font-semibold text-[#552C3A] tabular-nums mt-1 block">
              {openEntries.length}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#F2E7E8] text-[#552C3A] flex items-center justify-center">
            <ClipboardCheck className="w-5 h-5" />
          </div>
        </div>
      </section>

      {toastMessage && (
        <div className="p-4 rounded-xl bg-[#EBF3EE] border border-[#47765D]/30 text-sm text-[#47765D] flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#FFFFFF] border border-[#E8E1DB] rounded-xl self-start">
        {(
          [
            { id: "pending", label: `Gözləmədə (${pendingCount})` },
            { id: "graded", label: `Yoxlanılıb (${gradedCount})` },
            { id: "all", label: `Hamısı (${openEntries.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              statusFilter === tab.id
                ? "bg-[#552C3A] text-[#FFFFFF]"
                : "text-[#81777A] hover:text-[#343033]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Open Question Cards */}
      {filteredEntries.length === 0 ? (
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-12 text-center flex flex-col items-center gap-2">
          <CheckCircle2 className="w-8 h-8 text-[#47765D]" />
          <p className="text-base font-medium text-[#343033]">
            {statusFilter === "pending"
              ? "Hazırda yoxlama gözləyən açıq sual yoxdur"
              : "Bu kateqoriyada açıq sual cavabı tapılmadı"}
          </p>
          <p className="text-sm text-[#81777A]">
            Şagirdlər açıq sual olan imtahanları təhvil verdikdə burada görünəcək.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {filteredEntries.map((entry) => {
            const { key, submission, question, answer, indexInExam } = entry;
            const isPending = Boolean(answer.needsManualGrading);

            const scoreInputStr =
              draftScores[key] !== undefined
                ? draftScores[key]
                : isPending
                ? ""
                : String(answer.earnedPoints);

            const parsedPreview =
              scoreInputStr.trim() === ""
                ? answer.earnedPoints
                : Math.min(
                    answer.maxPoints,
                    Math.max(0, Math.round(Number(scoreInputStr) || 0))
                  );

            const baseTotalWithoutThis =
              submission.totalScore - answer.earnedPoints;
            const projectedTotal = baseTotalWithoutThis + parsedPreview;
            const projectedPct =
              submission.maxScore > 0
                ? Math.round((projectedTotal / submission.maxScore) * 100)
                : 0;

            const feedbackValue =
              draftFeedbacks[key] !== undefined
                ? draftFeedbacks[key]
                : answer.teacherFeedback || "";

            return (
              <article
                key={key}
                className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-5"
              >
                {/* Card Top Meta */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E8E1DB]">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#552C3A]">
                        {submission.studentName}
                      </span>
                      <span className="text-[#81777A]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#81777A]">
                        {submission.studentGrade}
                      </span>
                      <span className="text-[#81777A]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#81777A]">
                        {submission.submittedAt}
                      </span>
                    </div>
                    <h2 className="text-base font-semibold text-[#343033] mt-1">
                      {submission.examTitle} — Sual #{question?.number || indexInExam + 1}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        isPending ? "text-[#B47B35]" : "text-[#47765D]"
                      }`}
                    >
                      {isPending ? (
                        <Clock className="w-3.5 h-3.5" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isPending
                          ? `Gözləmədə (maks. ${answer.maxPoints} bal)`
                          : `Qiymətləndirilib: ${answer.earnedPoints} / ${answer.maxPoints} bal`}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onViewFullSubmission(submission.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#552C3A] hover:underline"
                    >
                      <span>Tam işə bax</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Question Prompt */}
                <div className="text-sm font-medium text-[#343033] leading-relaxed">
                  {question?.text || "Açıq sual"}
                </div>

                {/* Student Answer vs Expected Answer & Rubric */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-sm">
                  <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E8E1DB] flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-[#81777A]">
                      Şagirdin yazdığı cavab
                    </span>
                    <p
                      className={`whitespace-pre-line leading-relaxed ${
                        answer.answer
                          ? "text-[#343033]"
                          : "text-[#81777A] italic"
                      }`}
                    >
                      {answer.answer || "Cavab verilməyib"}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#EBF3EE]/60 border border-[#47765D]/25 flex flex-col gap-2">
                    <span className="text-xs font-medium text-[#47765D]">
                      Gözlənilən cavab və qiymətləndirmə meyarı
                    </span>
                    <p className="text-[#343033] leading-relaxed">
                      {question?.expectedAnswer ||
                        question?.correctAnswer ||
                        "—"}
                    </p>
                    {question?.gradingCriteria && (
                      <p className="text-xs text-[#504447] pt-2 border-t border-[#47765D]/15">
                        <strong>Meyar:</strong> {question.gradingCriteria}
                      </p>
                    )}
                  </div>
                </div>

                {/* Grading Controls & Live Total Preview */}
                <div className="pt-4 border-t border-[#E8E1DB] flex flex-col gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-3 flex flex-col gap-1.5">
                      <label
                        htmlFor={`score-${key}`}
                        className="text-xs font-medium text-[#343033]"
                      >
                        Açıq sual balı (0–{answer.maxPoints})
                      </label>
                      <input
                        id={`score-${key}`}
                        type="number"
                        min={0}
                        max={answer.maxPoints}
                        placeholder={`0 - ${answer.maxPoints}`}
                        value={scoreInputStr}
                        onChange={(e) =>
                          setDraftScores((prev) => ({
                            ...prev,
                            [key]: e.target.value,
                          }))
                        }
                        className="px-3.5 py-2.5 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] focus:border-[#552C3A] focus:outline-none text-sm font-semibold text-[#552C3A] tabular-nums"
                      />
                    </div>

                    <div className="sm:col-span-6 flex flex-col gap-1.5">
                      <label
                        htmlFor={`fb-${key}`}
                        className="text-xs font-medium text-[#343033] flex items-center gap-1"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-[#81777A]" />
                        <span>Müəllim rəyi (istəyə bağlı)</span>
                      </label>
                      <input
                        id={`fb-${key}`}
                        type="text"
                        value={feedbackValue}
                        onChange={(e) =>
                          setDraftFeedbacks((prev) => ({
                            ...prev,
                            [key]: e.target.value,
                          }))
                        }
                        placeholder="Şagird üçün qısa rəy və ya izah yazın..."
                        className="px-3.5 py-2.5 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] focus:border-[#552C3A] focus:outline-none text-sm text-[#343033]"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <button
                        type="button"
                        onClick={() => handleConfirmScore(entry)}
                        disabled={isPending && scoreInputStr.trim() === ""}
                        className="w-full min-h-[42px] px-4 py-2.5 rounded-lg bg-[#552C3A] hover:bg-[#43222D] disabled:opacity-45 disabled:cursor-not-allowed text-[#FFFFFF] text-sm font-medium transition-colors whitespace-nowrap"
                      >
                        {isPending ? "Balı təsdiqlə" : "Balı yenilə"}
                      </button>
                    </div>
                  </div>

                  {/* Quick score presets & live total preview */}
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#81777A]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span>Sürətli bal:</span>
                      {[
                        0,
                        Math.round(answer.maxPoints * 0.5),
                        Math.round(answer.maxPoints * 0.8),
                        answer.maxPoints,
                      ]
                        .filter((v, i, arr) => arr.indexOf(v) === i)
                        .map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() =>
                              setDraftScores((prev) => ({
                                ...prev,
                                [key]: String(preset),
                              }))
                            }
                            className="px-2.5 py-1 rounded-md border border-[#E8E1DB] bg-[#FAF8F5] hover:bg-[#F2E7E8] hover:border-[#B58A91] text-[#343033] font-medium tabular-nums transition-colors"
                          >
                            {preset} bal
                          </button>
                        ))}
                    </div>

                    <div className="tabular-nums">
                      <span>Cari ümumi bal: </span>
                      <strong className="text-[#343033]">
                        {submission.totalScore} / {submission.maxScore}
                      </strong>
                      {scoreInputStr.trim() !== "" && (
                        <>
                          <span className="mx-1.5">→</span>
                          <span className="text-[#47765D] font-semibold">
                            Yeni cəm: {projectedTotal} / {submission.maxScore} (
                            {projectedPct}%)
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
