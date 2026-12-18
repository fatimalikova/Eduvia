import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Download,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { ExamItem, ExamSubmission } from "../../types";
import { formatCorrectAnswerDisplay } from "../../utils/examGrading";
import {
  exportResultsToExcel,
  exportSingleSubmissionToExcel,
} from "../../utils/exportResultsExcel";

interface ResultsAnalyticsViewProps {
  exams: ExamItem[];
  submissions: ExamSubmission[];
  selectedSubmissionId: string | null;
  onSelectSubmission: (id: string | null) => void;
  onUpdateSubmission: (updated: ExamSubmission) => void;
}

export function ResultsAnalyticsView({
  exams,
  submissions,
  selectedSubmissionId,
  onSelectSubmission,
  onUpdateSubmission,
}: ResultsAnalyticsViewProps) {
  const [examFilter, setExamFilter] = useState<string>("all");
  const [gradeEdits, setGradeEdits] = useState<Record<string, number>>({});
  const [feedbackEdits, setFeedbackEdits] = useState<Record<string, string>>(
    {}
  );
  const [generalFeedbackInput, setGeneralFeedbackInput] = useState("");
  const [savedToast, setSavedToast] = useState<string | null>(null);

  useEffect(() => {
    setGradeEdits({});
    setFeedbackEdits({});
    setGeneralFeedbackInput("");
  }, [selectedSubmissionId]);

  const selectedSubmission = submissions.find(
    (s) => s.id === selectedSubmissionId
  );

  // Individual Student Result Detail View
  if (selectedSubmission) {
    const exam = exams.find((e) => e.id === selectedSubmission.examId);
    const questions = exam?.questions || [];

    const handleSaveGrading = () => {
      const updatedAnswers = selectedSubmission.answers.map((ans) => {
        const nextPoints =
          gradeEdits[ans.questionId] !== undefined
            ? Math.min(ans.maxPoints, Math.max(0, gradeEdits[ans.questionId]))
            : ans.earnedPoints;
        const nextFeedback =
          feedbackEdits[ans.questionId] !== undefined
            ? feedbackEdits[ans.questionId]
            : ans.teacherFeedback;
        const isManualOrEdited =
          ans.needsManualGrading || gradeEdits[ans.questionId] !== undefined;
        return {
          ...ans,
          earnedPoints: nextPoints,
          teacherFeedback: nextFeedback,
          isCorrect: isManualOrEdited
            ? nextPoints >= Math.ceil(ans.maxPoints * 0.5)
            : ans.isCorrect,
          needsManualGrading: false,
        };
      });

      const totalScore = updatedAnswers.reduce(
        (acc, a) => acc + a.earnedPoints,
        0
      );
      const maxScore =
        selectedSubmission.maxScore ||
        updatedAnswers.reduce((acc, a) => acc + a.maxPoints, 0);
      const percentage =
        maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;

      onUpdateSubmission({
        ...selectedSubmission,
        answers: updatedAnswers,
        totalScore,
        percentage,
        status:
          selectedSubmission.status === "Xaric edilib" &&
          Object.keys(gradeEdits).length === 0
            ? "Xaric edilib"
            : "Təhvil verilib",
        generalFeedback:
          generalFeedbackInput.trim() || selectedSubmission.generalFeedback,
      });

      setSavedToast("Qiymətləndirmə və müəllim rəyi yadda saxlanıldı.");
      setTimeout(() => setSavedToast(null), 3000);
    };

    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectSubmission(null)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#552C3A] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Ümumi nəticələrə qayıt</span>
          </button>

          <button
            type="button"
            onClick={() =>
              exportSingleSubmissionToExcel(selectedSubmission, exams)
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] hover:bg-[#FAF8F5] text-sm font-medium text-[#552C3A] transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Excel yüklə</span>
          </button>
        </div>

        {savedToast && (
          <div className="p-4 rounded-xl bg-[#EBF3EE] border border-[#47765D]/30 text-sm text-[#47765D] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{savedToast}</span>
          </div>
        )}

        {/* Student Header Summary */}
        <section className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="text-xs text-[#81777A]">
              {selectedSubmission.examTitle} · {selectedSubmission.studentGrade}
            </p>
            <h1 className="text-2xl font-semibold text-[#343033] mt-1">
              {selectedSubmission.studentName}
            </h1>
            <p className="text-xs text-[#81777A] mt-1 tabular-nums">
              Təhvil tarixi: {selectedSubmission.submittedAt} · İstifadə olunan vaxt:{" "}
              {selectedSubmission.durationUsedMinutes} dəq · Status:{" "}
              {selectedSubmission.status}
            </p>
          </div>

          <div className="flex items-center gap-6 shrink-0">
            <div className="text-right">
              <span className="text-xs text-[#81777A] block">Ümumi bal</span>
              <span className="text-2xl font-semibold text-[#552C3A] tabular-nums">
                {selectedSubmission.totalScore} / {selectedSubmission.maxScore}
              </span>
            </div>
            <div className="text-right">
              <span className="text-xs text-[#81777A] block">Faiz</span>
              <span className="text-2xl font-semibold text-[#343033] tabular-nums">
                {selectedSubmission.percentage}%
              </span>
            </div>
          </div>
        </section>

        {/* Terminated for Cheating Alert */}
        {selectedSubmission.status === "Xaric edilib" && (
          <section className="bg-[#F8EDEE] rounded-2xl border border-[#B34D52]/35 p-5 flex items-start gap-3 text-sm text-[#B34D52]">
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
              <p className="font-semibold">
                Şagird qayda pozuntusu səbəbindən imtahandan xaric edilib və nəticə ləğv olunub (0 bal)
              </p>
              {selectedSubmission.terminationReason && (
                <p className="text-xs text-[#504447]">
                  <strong>Aşkarlanan pozuntu:</strong>{" "}
                  {selectedSubmission.terminationReason}
                </p>
              )}
            </div>
          </section>
        )}

        {/* Security Event History */}
        <section className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)]">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-[#343033] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#552C3A]" />
              <span>Təhlükəsizlik hadisələri tarixçəsi</span>
            </h2>
            <span className="text-xs text-[#81777A] tabular-nums">
              {selectedSubmission.securityEvents.length} qeyd
            </span>
          </div>

          {selectedSubmission.securityEvents.length === 0 ? (
            <p className="text-sm text-[#47765D]">
              İmtahan müddətində heç bir səhifə çıxışı və ya qayda pozuntusu qeydə alınmayıb.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-[#E8E1DB]">
              {selectedSubmission.securityEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="py-2.5 flex items-center justify-between gap-4 text-sm"
                >
                  <span className="flex items-center gap-2 text-[#B34D52]">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{ev.message}</span>
                  </span>
                  <span className="font-mono text-xs text-[#81777A] tabular-nums shrink-0">
                    {ev.timestamp}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Questions Breakdown & Open Question Grading */}
        <section className="flex flex-col gap-4">
          {selectedSubmission.answers.map((ans, idx) => {
            const q = questions.find((item) => item.id === ans.questionId);
            const currentPts =
              gradeEdits[ans.questionId] !== undefined
                ? gradeEdits[ans.questionId]
                : ans.earnedPoints;
            const currentFb =
              feedbackEdits[ans.questionId] !== undefined
                ? feedbackEdits[ans.questionId]
                : ans.teacherFeedback || "";

            return (
              <div
                key={ans.questionId}
                className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E8E1DB]">
                  <span className="text-xs font-semibold text-[#552C3A] tabular-nums">
                    Sual #{q?.number || idx + 1} · {q?.difficulty || "Orta"}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${
                      ans.needsManualGrading
                        ? "text-[#B47B35]"
                        : ans.isCorrect
                        ? "text-[#47765D]"
                        : "text-[#B34D52]"
                    }`}
                  >
                    {ans.needsManualGrading && <Clock className="w-3.5 h-3.5" />}
                    <span>
                      {ans.needsManualGrading
                        ? `Gözləmədə (maks. ${ans.maxPoints} bal)`
                        : `${currentPts} / ${ans.maxPoints} bal`}
                    </span>
                  </span>
                </div>

                <p className="text-sm font-medium text-[#343033]">
                  {q?.text || "Sual mətni"}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E8E1DB]">
                    <span className="text-xs text-[#81777A] block mb-1">
                      Şagirdin cavabı
                    </span>
                    <p className="text-[#343033] whitespace-pre-line">
                      {ans.answer || "Cavab verilməyib"}
                    </p>
                    {ans.calculationWork && (
                      <p className="text-xs text-[#504447] mt-2 pt-2 border-t border-[#E8E1DB]/80 whitespace-pre-line">
                        <strong className="text-[#343033]">Həll gedişatı:</strong>{" "}
                        {ans.calculationWork}
                      </p>
                    )}
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#EBF3EE]/60 border border-[#47765D]/25">
                    <span className="text-xs text-[#47765D] block mb-1">
                      Düzgün cavab
                    </span>
                    <p className="text-[#343033] whitespace-pre-line">
                      {formatCorrectAnswerDisplay(q)}
                    </p>
                  </div>
                </div>

                {q?.explanation && (
                  <p className="text-xs text-[#81777A]">
                    <strong className="text-[#343033]">İzah:</strong>{" "}
                    {q.explanation}
                  </p>
                )}

                {/* Manual Grading & Feedback */}
                <div className="pt-3 border-t border-[#E8E1DB] grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-[#343033]">
                      Bal (maks. {ans.maxPoints})
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={ans.maxPoints}
                      value={currentPts}
                      onChange={(e) =>
                        setGradeEdits((prev) => ({
                          ...prev,
                          [ans.questionId]: Number(e.target.value),
                        }))
                      }
                      className="px-3 py-2 rounded-lg border border-[#E8E1DB] text-sm tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-3 flex flex-col gap-1">
                    <label className="text-xs font-medium text-[#343033]">
                      Bu suala müəllim rəyi
                    </label>
                    <input
                      type="text"
                      value={currentFb}
                      onChange={(e) =>
                        setFeedbackEdits((prev) => ({
                          ...prev,
                          [ans.questionId]: e.target.value,
                        }))
                      }
                      placeholder="Şagird üçün qısa izah və ya qeyd yazın..."
                      className="px-3 py-2 rounded-lg border border-[#E8E1DB] text-sm"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* General Feedback & Save */}
        <section className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-4">
          <label className="text-sm font-semibold text-[#343033]">
            Ümumi müəllim rəyi
          </label>
          <textarea
            rows={2}
            value={
              generalFeedbackInput || selectedSubmission.generalFeedback || ""
            }
            onChange={(e) => setGeneralFeedbackInput(e.target.value)}
            placeholder="Şagirdin ümumi imtahan nəticəsi barədə rəy yazın..."
            className="w-full p-3 rounded-lg border border-[#E8E1DB] text-sm"
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSaveGrading}
              className="px-5 py-2.5 rounded-lg bg-[#552C3A] hover:bg-[#43222D] text-[#FFFFFF] text-sm font-medium"
            >
              Qiyməti və rəyi yadda saxla
            </button>
          </div>
        </section>
      </div>
    );
  }

  // Overview Analytics Mode
  const filteredSubs = submissions.filter((s) =>
    examFilter === "all" ? true : s.examId === examFilter
  );

  const avgPct =
    filteredSubs.length > 0
      ? (
          filteredSubs.reduce((acc, s) => acc + s.percentage, 0) /
          filteredSubs.length
        ).toFixed(1)
      : "0.0";
  const highest =
    filteredSubs.length > 0
      ? Math.max(...filteredSubs.map((s) => s.percentage))
      : 0;
  const lowest =
    filteredSubs.length > 0
      ? Math.min(...filteredSubs.map((s) => s.percentage))
      : 0;
  const passCount = filteredSubs.filter((s) => s.percentage >= 50).length;
  const passRate =
    filteredSubs.length > 0
      ? Math.round((passCount / filteredSubs.length) * 100)
      : 0;

  // Chart 1: Score distribution buckets
  const buckets = [
    {
      label: "86–100% (Əla)",
      count: filteredSubs.filter((s) => s.percentage >= 86).length,
      color: "bg-[#47765D]",
    },
    {
      label: "71–85% (Yaxşı)",
      count: filteredSubs.filter(
        (s) => s.percentage >= 71 && s.percentage <= 85
      ).length,
      color: "bg-[#552C3A]",
    },
    {
      label: "51–70% (Kafi)",
      count: filteredSubs.filter(
        (s) => s.percentage >= 51 && s.percentage <= 70
      ).length,
      color: "bg-[#B47B35]",
    },
    {
      label: "0–50% (Qeyri-kafi)",
      count: filteredSubs.filter((s) => s.percentage <= 50).length,
      color: "bg-[#B34D52]",
    },
  ];

  // Chart 2: Correct vs Incorrect answers (excluding ungraded manual answers)
  const allAnswers = filteredSubs
    .flatMap((s) => s.answers)
    .filter((a) => !a.needsManualGrading);
  const correctAnswersCount = allAnswers.filter((a) => a.isCorrect === true).length;
  const incorrectAnswersCount = allAnswers.length - correctAnswersCount;
  const correctRatio =
    allAnswers.length > 0
      ? Math.round((correctAnswersCount / allAnswers.length) * 100)
      : 0;

  // Chart 3: Performance by difficulty
  const difficultyStats = (["Asan", "Orta", "Çətin"] as const).map((level) => {
    let total = 0;
    let correct = 0;
    for (const sub of filteredSubs) {
      const ex = exams.find((e) => e.id === sub.examId);
      for (const ans of sub.answers) {
        const q = ex?.questions.find((qq) => qq.id === ans.questionId);
        if (q?.difficulty === level) {
          total += 1;
          if (ans.isCorrect) correct += 1;
        }
      }
    }
    const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
    return { level, pct, total };
  });

  // Chart 4: Question-level analysis (using active exam or first matching exam)
  const targetExam =
    exams.find((e) => e.id === examFilter) || exams[0];
  const questionStats = (targetExam?.questions || []).map((q) => {
    const relevant = filteredSubs
      .filter((s) => s.examId === targetExam.id)
      .flatMap((s) => s.answers)
      .filter((a) => a.questionId === q.id);
    const ok = relevant.filter((a) => a.isCorrect).length;
    const pct = relevant.length > 0 ? Math.round((ok / relevant.length) * 100) : 0;
    return {
      number: q.number,
      text: q.text,
      difficulty: q.difficulty,
      pct,
      attempts: relevant.length,
    };
  });

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#343033] tracking-tight">
            Nəticələr və analitika
          </h1>
          <p className="text-sm text-[#81777A] mt-1">
            Sinif göstəriciləri, sual səviyyəli təhlil və şagirdlərin fərdi imtahan nəticələri.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <select
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value)}
            aria-label="İmtahan üzrə filtr"
            className="px-3.5 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm text-[#343033]"
          >
            <option value="all">Bütün imtahanlar</option>
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={filteredSubs.length === 0}
            onClick={() => {
              const selectedExamTitle =
                examFilter === "all"
                  ? "Bütün imtahanlar"
                  : exams.find((e) => e.id === examFilter)?.title;
              exportResultsToExcel(filteredSubs, exams, selectedExamTitle);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#552C3A] hover:bg-[#43222D] disabled:bg-[#E8E1DB] disabled:text-[#81777A] text-[#FFFFFF] text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Excel yüklə</span>
          </button>
        </div>
      </div>

      {/* 4 Analytics Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)]">
          <div className="flex items-center justify-between text-xs text-[#81777A] mb-2">
            <span>Sinif üzrə orta bal</span>
            <TrendingUp className="w-4 h-4 text-[#552C3A]" />
          </div>
          <p className="text-3xl font-semibold text-[#343033] tabular-nums">
            {avgPct}%
          </p>
        </div>

        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)]">
          <div className="flex items-center justify-between text-xs text-[#81777A] mb-2">
            <span>Ən yüksək nəticə</span>
            <Award className="w-4 h-4 text-[#47765D]" />
          </div>
          <p className="text-3xl font-semibold text-[#47765D] tabular-nums">
            {highest}%
          </p>
        </div>

        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)]">
          <div className="flex items-center justify-between text-xs text-[#81777A] mb-2">
            <span>Ən aşağı nəticə</span>
            <TrendingDown className="w-4 h-4 text-[#B34D52]" />
          </div>
          <p className="text-3xl font-semibold text-[#B34D52] tabular-nums">
            {lowest}%
          </p>
        </div>

        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)]">
          <div className="flex items-center justify-between text-xs text-[#81777A] mb-2">
            <span>Müvəffəqiyyət faizi</span>
            <CheckCircle2 className="w-4 h-4 text-[#47765D]" />
          </div>
          <p className="text-3xl font-semibold text-[#552C3A] tabular-nums">
            {passRate}%
          </p>
        </div>
      </section>

      {/* 4 Charts Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Score Distribution */}
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-4">
          <h2 className="text-base font-semibold text-[#343033]">
            Bal paylanması
          </h2>
          <div className="flex flex-col gap-3">
            {buckets.map((b) => {
              const widthPct =
                filteredSubs.length > 0
                  ? Math.round((b.count / filteredSubs.length) * 100)
                  : 0;
              return (
                <div key={b.label} className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#343033]">{b.label}</span>
                    <span className="text-[#81777A] tabular-nums">
                      {b.count} şagird ({widthPct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#F4EFE8] overflow-hidden">
                    <div
                      className={`h-full ${b.color}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chart 2: Correct vs Incorrect Answers */}
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col justify-between gap-4">
          <h2 className="text-base font-semibold text-[#343033]">
            Düzgün və səhv cavabların nisbəti
          </h2>
          <div className="flex flex-col gap-4">
            <div className="w-full h-6 rounded-xl bg-[#F8EDEE] overflow-hidden flex">
              <div
                className="h-full bg-[#47765D]"
                style={{ width: `${correctRatio}%` }}
              />
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#47765D]" />
                <span className="text-[#343033]">
                  Düzgün cavablar:{" "}
                  <strong className="tabular-nums">
                    {correctAnswersCount}
                  </strong>{" "}
                  ({correctRatio}%)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <XCircle className="w-4 h-4 text-[#B34D52]" />
                <span className="text-[#343033]">
                  Səhv cavablar:{" "}
                  <strong className="tabular-nums">
                    {incorrectAnswersCount}
                  </strong>{" "}
                  ({100 - correctRatio}%)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Chart 3: Performance by Difficulty */}
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-4">
          <h2 className="text-base font-semibold text-[#343033]">
            Çətinlik səviyyəsi üzrə performans
          </h2>
          <div className="grid grid-cols-3 gap-4 pt-2">
            {difficultyStats.map((st) => (
              <div
                key={st.level}
                className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E8E1DB] flex flex-col items-center text-center gap-2"
              >
                <span className="text-xs font-medium text-[#81777A]">
                  {st.level}
                </span>
                <span className="text-2xl font-semibold text-[#552C3A] tabular-nums">
                  {st.pct}%
                </span>
                <span className="text-xs text-[#81777A] tabular-nums">
                  {st.total} cavab
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Chart 4: Question-Level Analysis */}
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-4">
          <h2 className="text-base font-semibold text-[#343033]">
            Sual səviyyəli təhlil ({targetExam?.subject})
          </h2>
          <div className="flex flex-col gap-2.5">
            {questionStats.slice(0, 5).map((qs) => (
              <div key={qs.number} className="flex items-center gap-3 text-xs">
                <span className="font-mono font-semibold text-[#552C3A] w-10 shrink-0 tabular-nums">
                  S#{qs.number}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between mb-1">
                    <span className="truncate text-[#343033] pr-2">
                      {qs.text}
                    </span>
                    <span className="font-medium text-[#343033] tabular-nums shrink-0">
                      {qs.pct}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#F4EFE8] overflow-hidden">
                    <div
                      className="h-full bg-[#552C3A]"
                      style={{ width: `${qs.pct}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Results Table */}
      <section className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-lg font-semibold text-[#343033]">
            Şagird nəticələri cədvəli
          </h2>
          <button
            type="button"
            disabled={filteredSubs.length === 0}
            onClick={() => {
              const selectedExamTitle =
                examFilter === "all"
                  ? "Bütün imtahanlar"
                  : exams.find((e) => e.id === examFilter)?.title;
              exportResultsToExcel(filteredSubs, exams, selectedExamTitle);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#E8E1DB] bg-[#FAF8F5] hover:bg-[#F2E7E8] disabled:opacity-50 text-xs font-medium text-[#552C3A] transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Excel (.xlsx)</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E8E1DB] text-xs font-medium text-[#81777A]">
                <th className="py-3 pr-4">Şagirdin adı</th>
                <th className="py-3 px-3">İmtahanın adı</th>
                <th className="py-3 px-3 text-right">Bal</th>
                <th className="py-3 px-3 text-right">Faiz</th>
                <th className="py-3 px-3">Tamamlama vaxtı</th>
                <th className="py-3 px-3">Təhvil statusu</th>
                <th className="py-3 pl-3 text-right">Fərdi nəticə</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E1DB]/70 text-sm">
              {filteredSubs.map((sub) => {
                const pendingCount = sub.answers.filter(
                  (a) => a.needsManualGrading
                ).length;
                return (
                  <tr
                    key={sub.id}
                    className="hover:bg-[#FAF8F5] transition-colors"
                  >
                    <td className="py-3.5 pr-4 font-medium text-[#343033] whitespace-nowrap">
                      {sub.studentName}
                    </td>
                    <td className="py-3.5 px-3 text-[#504447]">
                      {sub.examTitle}
                    </td>
                    <td className="py-3.5 px-3 text-right font-semibold text-[#552C3A] tabular-nums whitespace-nowrap">
                      {sub.totalScore} / {sub.maxScore}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap">
                      {sub.percentage}%
                    </td>
                    <td className="py-3.5 px-3 text-[#81777A] tabular-nums whitespace-nowrap">
                      {sub.durationUsedMinutes} dəq
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span
                        className={`text-xs font-medium ${
                          sub.status === "Xaric edilib"
                            ? "text-[#B34D52]"
                            : pendingCount > 0 || sub.securityEvents.length > 0
                            ? "text-[#B47B35]"
                            : "text-[#47765D]"
                        }`}
                      >
                        {sub.status === "Xaric edilib"
                          ? "Xaric edilib"
                          : pendingCount > 0
                          ? `Gözləmədə (${pendingCount} açıq sual)`
                          : sub.status}
                        {sub.securityEvents.length > 0
                          ? ` · ${sub.securityEvents.length} pozuntu`
                          : ""}
                      </span>
                    </td>
                    <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectSubmission(sub.id)}
                        className="text-xs font-medium text-[#552C3A] hover:underline"
                      >
                        {pendingCount > 0 ? "Yoxla" : "Ətraflı bax"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
